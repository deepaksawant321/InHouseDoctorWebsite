import { paymentsApi } from '@/services/api';
import { apiErrorMessage } from '@/utils/apiError';

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

interface CheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
}

let loading: Promise<void> | null = null;

/** Loads Razorpay's script only when someone pays, so other pages never contact Razorpay. */
const loadCheckout = (): Promise<void> => {
  if ((window as RazorpayWindow).Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SRC;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      loading = null;
      reject(new Error('Razorpay could not be loaded'));
    };
    document.body.appendChild(script);
  });
  return loading;
};

export type RazorpayResult =
  | { status: 'paid' }
  | { status: 'closed' }
  /** Money may have been taken but is not confirmed yet: the patient must not pay again. */
  | { status: 'unconfirmed' }
  | { status: 'error'; message: string };

/** Pays for an existing booking. The API decides the amount and confirms the payment with Razorpay. */
export async function payWithRazorpay(bookingId: string): Promise<RazorpayResult> {
  let order;
  try {
    order = (await paymentsApi.createRazorpayOrder(bookingId)).data.data;
    if (order.alreadyPaid) return { status: 'paid' };
    await loadCheckout();
  } catch (error) {
    return { status: 'error', message: apiErrorMessage(error, 'The payment window could not be opened. Check your connection and try again.') };
  }

  const Razorpay = (window as RazorpayWindow).Razorpay;
  if (!Razorpay) return { status: 'error', message: 'The payment window could not be opened. Please try again.' };

  const response = await new Promise<CheckoutResponse | null>((resolve) => {
    new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: 'Doctor Doorstep',
      description: `Booking ${order.bookingNo}`, // no medical details leave the site
      prefill: order.prefill,
      theme: { color: '#0A5CB8' },
      handler: (r: CheckoutResponse) => resolve(r),
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
  if (!response) return { status: 'closed' };

  try {
    await paymentsApi.verifyRazorpayPayment({
      bookingId,
      razorpayOrderId: response.razorpay_order_id,
      razorpayPaymentId: response.razorpay_payment_id,
      razorpaySignature: response.razorpay_signature,
    });
    return { status: 'paid' };
  } catch {
    return { status: 'unconfirmed' };
  }
}

export const UNCONFIRMED_MESSAGE =
  'Your payment is being confirmed. Please do not pay again. Check My Bookings in a few minutes, or contact support if it still shows as unpaid.';
