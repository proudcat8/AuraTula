# AURA TULA — Online Store

All-natural soaps, creams, shampoo & conditioner. Two parts:

| Part | Address | Who uses it |
|---|---|---|
| **Customer shop** | `/` (repo root `index.html`) | Everyone |

## How customers order & pay

1. Add items to cart — totals, savings and shipping update live. Shipping is ₹79, **free above ₹499** (both editable in admin settings).
2. **Checkout asks delivery details first** (name, mobile, address, city, state, PIN — all validated), *before* payment.
3. Payment screen shows the **exact total pre-filled**: a UPI deep-link button (`upi://pay?pa=YOUR_UPI&am=TOTAL&cu=INR`) plus a QR code for desktop shoppers. **Customers never type the amount.**
4. Customer taps **"I've paid — send my order on WhatsApp"**, which opens WhatsApp to your number (`919953790988`, editable in admin) with the full order: items, total, name, phone, address, PIN, and the optional UPI ref they paste in.

