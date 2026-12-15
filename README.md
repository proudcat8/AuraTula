# AURA TULA — Online Store

All-natural soaps, creams, shampoo & conditioner. Two parts:

| Part | Address | Who uses it |
|---|---|---|
| **Customer shop** | `/` (repo root `index.html`) | Everyone |
| **Admin panel** | `/admin/` | Only you (password-gated) |

## Putting it on GitHub Pages (you do this yourself — nothing here uploads for you)

1. Create a new **public** repository on GitHub (e.g. named `aura-tula`).
2. Upload every file/folder from this project into the repo root (GitHub web UI: *Add file → Upload files*, or `git push` if you prefer).
3. In the repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)` → Save**.
4. Wait ~1 minute. Your shop is live at `https://<your-github-username>.github.io/aura-tula/`

## Admin panel

- URL: `https://<you>.github.io/aura-tula/admin/`
- Password: the one set when the shop was built for you. Change it immediately in **Settings & UPI → Change admin password**, then export & upload (below) so the new password works everywhere. *(Never write the admin password into any file in this repo — the repo is public.)*
- In the panel you can: add/remove/edit products (name, category, price, MRP, stock, size, badge, description, ingredients, photo), set your **UPI ID**, WhatsApp number, shipping fee & free-shipping threshold, announcement text, and change the admin password.

### How changes go live (important — read this)

GitHub Pages is a *static* site: there is no database. Edits you make in `/admin` are saved in **that browser** first. To make them live for every customer:

1. In the admin panel's **Export & upload** tab, click **Download `store-data.js`**.
2. On GitHub, open `assets/store-data.js` in your repo, use the edit/upload (pencil) icon, replace the contents with the downloaded file, and commit.
3. Wait ~1 minute for Pages to redeploy, then refresh the shop.

Keep using the same browser for admin edits — it remembers your latest changes locally, so each download includes everything. **Download backup (.json)** anytime; **Import** it back in the panel to restore.

### Honest security note

The `/admin` password is checked in the browser (stored only as a SHA-256 hash) because static hosting has no server login. It keeps casual visitors out and protects accidental edits, but anyone determined can read the site's files — so keep the password private and never commit it anywhere. For bank-grade protection you'd later move to a hosted backend (out of scope for this static v1).

## How customers order & pay

1. Add items to cart — totals, savings and shipping update live. Shipping is ₹79, **free above ₹499** (both editable in admin settings).
2. **Checkout asks delivery details first** (name, mobile, address, city, state, PIN — all validated), *before* payment.
3. Payment screen shows the **exact total pre-filled**: a UPI deep-link button (`upi://pay?pa=YOUR_UPI&am=TOTAL&cu=INR`) plus a QR code for desktop shoppers. **Customers never type the amount.**
4. Customer taps **"I've paid — send my order on WhatsApp"**, which opens WhatsApp to your number (`919953790988`, editable in admin) with the full order: items, total, name, phone, address, PIN, and the optional UPI ref they paste in.

Until you set your real UPI ID in the admin panel and upload the exported file, customers can still order on WhatsApp, but the one-tap UPI pay button + QR stays hidden.

Because Pages has no server, order records live in that WhatsApp message (that is your source of truth). Orders confirmed from the *same browser* as the admin also appear under **Admin → Orders (this device)** as a convenience log. After an order arrives, adjust stock in the admin, then export & upload again.

## Photos

Seed products use placeholder photography (verified unbranded stock) so nothing shows a competitor's label. Replace each with your real product photo in **Admin → Products → Edit → Upload photo** (auto-resized/compressed), then export & upload. The Aloe Vera Shampoo seed uses a monogram tile until you upload its photo. The hero/about images are `assets/img/hero.jpg` / `assets/img/about.jpg` — replace those files in your repo with your own photos whenever ready (same filenames).

## Run & test locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000 and /admin/
node tests/store.test.mjs     # cart math, UPI link, validation, export roundtrip
# optional: AURA_ADMIN_PW=<your admin password> node tests/store.test.mjs
```

## Project layout

```
index.html            customer shop
styles.css            shop styles
assets/store-data.js  PRODUCTS + SETTINGS (the file you export & upload)
assets/store.js       shared logic: cart math, UPI links, WhatsApp orders
assets/app.js         shop behaviour (cart drawer, checkout, payment)
assets/img/           seed photos
admin/                password-gated owner panel (index.html/css/js)
tests/store.test.mjs  logic tests
```
