# Design: Razorpay alongside Manual UPI

Date: 15 December 2026. Status: **approved and built**, on `feature/razorpay-payments` in both repositories.

- Admins turn Manual UPI and Razorpay on or off in **Admin > Settings > Payment Methods**. At least one stays on.
- Razorpay keys are entered there. Secrets are encrypted in the database and never shown again.
- Razorpay bookings are saved as `PaymentPending` before payment, and become `PaymentVerified` once paid.
- The API sets the amount, checks the signature and confirms the payment with Razorpay. A webhook confirms it independently.
- Unpaid bookings can be paid from My Bookings while Razorpay is on.

Alternatives not chosen: hosted payment links (patients leave the site), and keys in a server file (not manageable from the admin).

Not included: refunds (use the Razorpay dashboard), and the [manual UPI plan](PLAN-manual-upi-payments.md), which is still separate.

## Going live

1. Back up the database, then run `database-scripts/2026-12-razorpay-payments.sql`.
2. Add `SETTINGS_ENCRYPTION_KEY` (32 or more random characters) to the API server and keep a copy.
3. Release the API, then the website.
4. In Razorpay, add a webhook with the URL shown on the settings screen and the events `payment.authorized`, `payment.captured` and `order.paid`.
5. Enter the keys and the webhook secret, test the connection, turn Razorpay on and make a test booking.
6. Replace the test keys and webhook with live ones when you are ready to take real money.
