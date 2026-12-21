# Plan: Safe Manual UPI Payments

Date: 15 December 2026. Status: **draft, waiting for approval**. No code has been changed.

Covers items 1.3 to 1.7 and 3.6 of [IMPROVEMENTS.md](IMPROVEMENTS.md), plus the payment check from 2.3.

## Goal

Razorpay was added separately (see [DESIGN-razorpay-payments.md](DESIGN-razorpay-payments.md)). Keep manual UPI payment as well, and make sure that:

- every payment has a booking behind it
- a UPI reference counts only once
- admins see every payment waiting for a check
- patients can fix a rejected payment themselves

Not included: a payment gateway, refunds, and online cancel or reschedule. Those stay in the improvement report.

## New flow

| Step | Who | What happens | Booking status | Payment status |
|---|---|---|---|---|
| 1 | Patient | Reviews the booking and clicks **Confirm & Pay** | `PaymentPending` | `Pending` |
| 2 | Patient | Sees the booking number, amount, UPI ID and QR code, then pays | `PaymentPending` | `Pending` |
| 3 | Patient | Enters the 12-digit reference and uploads the screenshot | `Pending` | `Pending Verification` |
| 4a | Admin | Approves | `PaymentVerified` | `Success` |
| 4b | Admin | Rejects, giving a reason | `PaymentPending` | `Rejected` |
| 5 | Patient | After a rejection, resubmits from My Bookings (back to step 3) | `Pending` | `Pending Verification` |
| 6 | Admin | Assigns a doctor, only after `PaymentVerified` | `DoctorAssigned` | `Success` |

All these statuses already exist, so old bookings keep working. If the patient closes the page after step 1, they can finish from My Bookings.

## Rules

1. **Price is fixed at booking.** It is saved in the existing, currently unused `Bookings.Amount` column. Today a price change between booking and proof would cause the proof to be refused.
2. **A UPI reference is exactly 12 digits**, checked by the API as well as the website.
3. **A reference can be used once**, across all payments waiting for a check or approved. A rejected payment frees its reference, so a patient can correct a mistake.
4. **Resubmitting replaces** the reference, screenshot and amount, and clears the old verification details. The old values go in the booking history.
5. **An approved payment can't be changed.** Only `Success` and `Rejected` are accepted, and a rejection needs a reason.
6. **No real UPI ID, no payment.** If no UPI ID is set, the patient can't confirm and is shown your support contact.
7. **Unpaid bookings are cancelled after 24 hours**, with an email to the patient. Bookings with a submitted or rejected proof are never cancelled automatically.

## Work in the API

| # | Task | Main files |
|---|---|---|
| A1 | Save the price and start bookings as `PaymentPending`. Send the admin "new booking" alert when proof arrives, not before. | `bookings.service.ts` |
| A2 | Fix proof upload: save the new reference on resubmission, apply rules 2 to 5, and move the booking to `Pending`. | `payments.service.ts` |
| A3 | Use one verification function for both admin endpoints. Save status, history, notification and audit log in one transaction. Never move a booking that already has a doctor, or is cancelled, back to `PaymentVerified`. | `payments.service.ts`, `admin.service.ts`, `verify-payment.dto.ts` |
| A4 | Add a database index that blocks duplicate references. First run a report of existing duplicates for you to review. | new script in `database-scripts/` |
| A5 | Remove the made-up UPI ID and phone numbers from both settings services. | `settings.service.ts`, `admin.service.ts` |
| A6 | Allow doctor assignment only when the payment is verified. | `admin.service.ts` |
| A7 | Cancel unpaid bookings after 24 hours. | new scheduled job |
| A8 | Show the service name and address in booking emails, instead of ID numbers. | `bookings.service.ts` |

## Work on the website

| # | Task | Main files |
|---|---|---|
| W1 | Split the payment step in two: **Confirm & Pay**, then pay and upload proof. Keep the booking ID so a refresh doesn't create a second booking. | `book/payment/page.tsx`, `BookingProvider.tsx` |
| W2 | Move the pay-and-upload part into a shared component. | new `features/booking/UpiPaymentForm.tsx` |
| W3 | My Bookings: add **Complete payment** and **Resubmit payment**, show the rejection reason, and use friendly status labels. | `dashboard/bookings/page.tsx` |
| W4 | Admin payments: add the `Pending Verification` filter and make it the default. Require a reason when rejecting. | `admin/(dashboard)/payments/page.tsx` |
| W5 | Admin dashboard and assignments: list only paid bookings as ready for a doctor. | `admin/(dashboard)/page.tsx`, `assignments/page.tsx` |

## Tests

Automated API tests, written with each task:

- a first proof is accepted, and a resubmission replaces the old reference
- a duplicate reference is refused, including two sent at the same moment
- a reference from a rejected payment can be used again
- wrong amounts, invalid references and other people's bookings are refused
- approving works once, and rejecting needs a reason
- a doctor can't be assigned before approval
- only unpaid bookings older than 24 hours are cancelled

Then a full browser run on the local database: book, close the page, return, pay, reject, resubmit, approve and assign. Emails go to a test inbox, never to real patients.

## Order and release

1. **API rules and tests:** A1 to A3, A5, A6, A8
2. **Website:** W1 to W5
3. **Database index:** A4, after you review any duplicates
4. **Automatic cancellation:** A7, last, once the new flow has proved stable

Release the API before the website. The current website will still work with it, because it creates the booking and uploads the proof straight after. Back up the database before A4. Each step can be undone by redeploying the previous version, and the index can be dropped.

**Before starting:** make the repositories private, and bring the API's `main` up to date with `production`, so the work starts from the live code.

## Please confirm

1. Is **24 hours** right for cancelling unpaid bookings?
2. Should doctor assignment be **blocked** until payment is verified, or may admins override it for urgent visits? The plan assumes it is blocked.
