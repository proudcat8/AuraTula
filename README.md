# AURA TULA — Online Store

All-natural soaps, creams, shampoo & conditioner. A fast, no-build static shop with a password-gated admin panel, hosted on GitHub Pages:

**Live site:** https://proudcat8.github.io/AuraTula/

| Part | Address | Who uses it |
|---|---|---|
| **Customer shop** | `/` (`index.html`) | Everyone |
| **Admin panel** | `/admin/` (`admin/index.html`) | Shop owner only |

Everything is plain HTML, CSS and JavaScript — no frameworks, no build step, no server. Data lives in `assets/store-data.js`, so it deploys anywhere as static files.

## How customers order & pay

1. Add items to cart — totals, savings and shipping update live. Shipping is ₹79, **free on orders of ₹600 or more** (both editable in admin settings).
2. **Checkout asks delivery details first** (name, mobile, address, city, state, PIN — all validated), *before* payment.
3. Payment screen shows the **exact total pre-filled** plus a **pre-written payment note** that goes into the UPI payment: order number (e.g. `AT-7K2QXM`), compact item list with quantities and the amount (kept under UPI's 50-character note limit, e.g. `AT-7K2QXM 2x Neem Soap, 1x Shea Cream Rs697`). It is sent as the `tn=` parameter and order ID as `tr=` in the UPI link (`upi://pay?...`) and in the QR code for desktop shoppers. **Customers never type the amount and never need to send a UTR or WhatsApp confirmation.**
4. Customer pays, then taps **"I've paid — place my order"** to see a confirmation screen with the order ID and payment note. The shop owner simply checks UPI payment history, sees the note with the order number, items and amount, and packs the order. Since UPI doesn't pass on a shipping address, the confirmation screen also offers an optional one-tap **"Send delivery slip on WhatsApp"** link (to `919953790988`, editable in admin) carrying the address, phone and order summary. A WhatsApp message is never needed to confirm payment.

## Features

- **Storefront:** warm, earthy design; brand logo in header, About and footer; animated hero with sun, leaves and counter; scroll progress bar; scroll-reveal + staggered cards; gentle parallax; all motion disabled for `prefers-reduced-motion` and content stays visible without JavaScript.
- **Shop:** category chips, search, sort, product quick-view modal, stock-aware Add to cart / quantity steppers.
- **Cart:** slide-out drawer with steppers, live subtotal, savings, free-shipping nudge, shipping fee and total. On phones, a sticky bottom cart bar shows item count + total and opens the cart.
- **Admin panel:** dashboard, add/edit/remove products, prices, MRP, stock, descriptions; UPI ID, WhatsApp number, shipping fee, free-shipping threshold, announcement bar, shop texts; password change; order log for orders placed on that device; backup/restore JSON.
- **Static-friendly publishing:** admin edits are saved in the browser (`localStorage` / `sessionStorage`) and go live only after you replace `assets/store-data.js` and push to GitHub.

## Admin panel

Open `/admin/` on the live site (or local server) and sign in with the shop password. The password is stored only as a SHA-256 hash in `assets/store-data.js` (`settings.adminHash`); it can be changed in **Settings → Change admin password**.

**Publishing changes:**

1. Edit products, prices, stock, UPI, shipping or texts in the admin.
2. Open the **Export & upload** tab.
3. Click **Download store-data.js (upload this to your repo)**.
4. Replace `assets/store-data.js` in this repo with the downloaded file, then commit and push (or upload the file through GitHub's web UI). GitHub Pages redeploys automatically.

Local changes stay in your browser until you do this — other visitors keep seeing the last published version.

## Logos & images

- `assets/img/logo.jpeg` — original AURA TULA logo, shown in the About card and footer.
- `assets/img/logo-mark.png` — transparent emblem crop, used in the site header and admin panel (256×256).
- `assets/img/favicon.png` (64×64) and `assets/img/apple-touch-icon.png` (180×180) — browser tab / home-screen icons, derived from the same logo.
- Product and hero photos live in `assets/img/` and are referenced with relative paths, so the site works from a GitHub Pages project subpath.

## Project structure

```
index.html            Customer shop
styles.css            Earthy design system + scroll/hero animations + responsive rules
assets/
  store.js            Shared logic: data loading, cart totals, payment note, UPI/WhatsApp links, helpers
  store-data.js       Published shop data (products + settings) — replace to publish
  app.js              Storefront UI, cart, checkout, scroll FX, mobile cart bar
  img/                Logo, icons and photos
admin/
  index.html          Admin panel
  admin.css           Admin styles
  admin.js            Admin logic, export/import
tests/
  store.test.mjs      Unit tests for cart, shipping, UPI & data helpers
.nojekyll             Tells GitHub Pages to serve files as-is
```

## Run locally

```bash
python3 -m http.server 8080
# Shop:  http://127.0.0.1:8080/
# Admin: http://127.0.0.1:8080/admin/
```

## Tests

```bash
AURA_ADMIN_PW=<admin password> node tests/store.test.mjs
```

Tests cover product data sanity, cart totals, free-shipping threshold and boundaries, order IDs, payment notes (order number + items + amount within 50 chars), UPI link generation (`tn`, `tr`, exact amount) and export-file format. The admin password is passed as an environment variable so it is never stored in the repo.

## Tech notes

- Brand palette: paper `#faf6ee`, cream `#fffdf7`, clay/terracotta accents, forest/leaf greens, subtle grain texture.
- Type: Fraunces (variable) for headings, DM Sans for body.
- Paths are relative (`admin/` pages use `../assets/...`) so the site works at `https://proudcat8.github.io/AuraTula/`.
