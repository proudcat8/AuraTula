import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const require = createRequire(import.meta.url);
// store-data.js sets globalThis.AURA_DEFAULT_DATA via its IIFE
require("../assets/store-data.js");
const S = require("../assets/store.js");
const data = S.loadData(); // no localStorage in Node -> defaults

// Seed sanity
assert.ok(data.products.length >= 6, "seed products present");
assert.ok(data.products.every((p) => p.price >= 0 && p.stock >= 0), "prices/stock sane");
assert.equal(data.settings.shippingFee, 79);
assert.equal(data.settings.freeShippingOver, 600);
assert.equal(data.settings.whatsapp, "919953790988");
assert.match(data.settings.upiId, /@/, "UPI ID configured");

// Cart math: 2 x Neem soap (149) = 298, +79 shipping = 377
let t = S.cartTotals(data, [{ id: "neem-tea-tree-soap", qty: 2 }]);
assert.equal(t.subtotal, 298);
assert.equal(t.shipping, 79);
assert.equal(t.total, 377);
assert.equal(t.count, 2);
assert.equal(t.savings, 2 * (199 - 149));

// Free shipping threshold (600): 4 x Neem (149) = 596 -> +79 shipping = 675
t = S.cartTotals(data, [{ id: "neem-tea-tree-soap", qty: 4 }]);
assert.equal(t.subtotal, 596);
assert.equal(t.shipping, 79);
assert.equal(t.total, 675);
// 5 x Neem = 745 -> above 600, free shipping
t = S.cartTotals(data, [{ id: "neem-tea-tree-soap", qty: 5 }]);
assert.equal(t.subtotal, 745);
assert.equal(t.shipping, 0);
assert.equal(t.total, 745);

// Free shipping over 600: 2 x Turmeric (399) = 798 -> shipping 0
t = S.cartTotals(data, [{ id: "turmeric-glow-cream", qty: 2 }]);
assert.equal(t.subtotal, 798);
assert.equal(t.shipping, 0);
assert.equal(t.total, 798);

// Qty capped at stock; unknown ids dropped
t = S.cartTotals(data, [{ id: "shea-body-cream", qty: 999 }, { id: "nope", qty: 3 }]);
assert.equal(t.lines.length, 1);
assert.equal(t.lines[0].qty, data.products.find((p) => p.id === "shea-body-cream").stock);

// UPI link auto-fills exact amount, URL-encoded, no commas
const withUpi = S.clone(data);
withUpi.settings.upiId = "9555000111@okaxis";
withUpi.settings.upiName = "AURA TULA TEST";
const link = S.upiLink(withUpi, 377, "Aura Tula order AT-TEST");
assert.ok(link.startsWith("upi://pay?pa=9555000111%40okaxis"), link);
assert.ok(link.includes("am=377.00"), link);
assert.ok(link.includes("pn=AURA%20TULA%20TEST"), link);
const noUpi = S.clone(data);
noUpi.settings.upiId = "";
assert.equal(S.upiLink(noUpi, 377), "", "blank UPI id -> no pay link (WhatsApp fallback)");

// Short order IDs (go into the 50-char UPI payment note)
const idSet = new Set();
for (let i = 0; i < 80; i++) {
  const oid = S.orderId();
  assert.match(oid, /^AT-[2-9A-HJ-NP-Z]{6}$/, "order id format: " + oid);
  idSet.add(oid);
}
assert.ok(idSet.size > 70, "order ids are random enough");

// Payment note: order number + compact items + amount, always <= 50 chars
const mkOrder = (id, lines, total) => ({ id, lines, total });
let note = S.paymentNote(mkOrder("AT-7K2QXM", [{ name: "Neem & Tea Tree Soap", qty: 2 }], 377));
assert.equal(note, "AT-7K2QXM 2x Neem Soap Rs377");
note = S.paymentNote(mkOrder("AT-7K2QXM", [{ name: "Turmeric Glow Face Cream", qty: 1 }], 399));
assert.equal(note, "AT-7K2QXM 1x Turmeric Cream Rs399");
note = S.paymentNote(mkOrder("AT-7K2QXM", [{ name: "Neem & Tea Tree Soap", qty: 2 }, { name: "Shea Butter Body Cream", qty: 1 }], 697));
assert.equal(note, "AT-7K2QXM 2x Neem Soap, 1x Shea Cream Rs697");
assert.ok(note.length <= 50);
// 3+ items switch to short names so order number, items and amount still fit
note = S.paymentNote(mkOrder("AT-7K2QXM", [
  { name: "Neem & Tea Tree Soap", qty: 2 },
  { name: "Shea Butter Body Cream", qty: 1 },
  { name: "Aloe Vera Gentle Shampoo", qty: 1 }
], 996));
assert.ok(note === "AT-7K2QXM 2x Neem, 1x Shea, 1x Aloe Rs996", note);
assert.ok(note.length <= 50);
// 4 single items omit "1x"
note = S.paymentNote(mkOrder("AT-7K2QXM", [
  { name: "Neem & Tea Tree Soap", qty: 1 }, { name: "Turmeric Glow Face Cream", qty: 1 },
  { name: "Aloe Vera Gentle Shampoo", qty: 1 }, { name: "Rose & Pink Clay Soap", qty: 1 }
], 1196));
assert.ok(note.length <= 50 && note.startsWith("AT-7K2QXM ") && note.includes("Neem") && note.includes("Rose") && note.endsWith("Rs1196"), note);
// Every seed product in one order still fits, with order id + amount preserved
note = S.paymentNote(mkOrder("AT-7K2QXM", data.products.map((p) => ({ name: p.name, qty: 1 })), 9999));
assert.ok(note.length <= 50, "note <= 50 for all 8 products: " + note);
assert.ok(note.startsWith("AT-7K2QXM ") && note.endsWith("Rs9999"), note);
assert.match(note, /more/);
// UPI link carries the payment note (tn) and order reference (tr)
const payNote = "AT-7K2QXM 2x Neem Soap Rs377";
const payLink = S.upiLink(withUpi, 377, payNote, "AT-7K2QXM");
const payQs = new URLSearchParams(payLink.split("?")[1]);
assert.equal(payQs.get("tn"), payNote);
assert.equal(payQs.get("tr"), "AT-7K2QXM");
assert.equal(payQs.get("am"), "377.00");

// Optional WhatsApp / delivery-slip message contains order, total, address & payment note
const order = {
  id: "AT-7K2QXM",
  lines: [{ name: "Neem & Tea Tree Soap", unit: "100 g bar", qty: 2, lineTotal: 298 }],
  subtotal: 298, shipping: 79, total: 377,
  customer: { name: "Priya Sharma", phone: "9876543210", email: "", address: "12 MG Road", city: "Pune", state: "Maharashtra", pin: "411001", note: "" }
};
const msg = S.orderMessage(order);
assert.match(msg, /Order ID: AT-7K2QXM/);
assert.match(msg, /Payment note: AT-7K2QXM 2x Neem Soap Rs377/);
assert.match(msg, /TOTAL: \u20B9377/);
assert.match(msg, /Priya Sharma/);
assert.match(msg, /411001/);
assert.ok(S.whatsappLink(data, msg).startsWith("https://wa.me/919953790988?text="));

// Customer validation
assert.deepEqual(S.validateCustomer(order.customer), {});
const bad = S.validateCustomer({ name: "", phone: "123", address: "", city: "", state: "", pin: "12" });
assert.ok(bad.name && bad.phone && bad.address && bad.pin, "validation catches bad fields");

// Serialize -> reload roundtrip (what the exported file contains)
const text = S.serializeDataFile(withUpi);
const ctx = { module: { exports: {} } };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(text, ctx);
assert.equal(ctx.module.exports.products.length, data.products.length);
assert.equal(ctx.module.exports.settings.upiId, "9555000111@okaxis");
assert.equal(ctx.AURA_DEFAULT_DATA.settings.upiId, "9555000111@okaxis");

// Admin password is stored only as a SHA-256 hash (never plaintext).
// Pass the real password via env to verify it matches: AURA_ADMIN_PW=... node tests/store.test.mjs
assert.match(data.settings.adminHash, /^[0-9a-f]{64}$/, "adminHash must be a sha256 hex digest");
if (process.env.AURA_ADMIN_PW) {
  const crypto = await import("node:crypto");
  const h = crypto.createHash("sha256").update(process.env.AURA_ADMIN_PW).digest("hex");
  assert.equal(data.settings.adminHash, h, "admin hash must match AURA_ADMIN_PW");
  assert.ok(!JSON.stringify(data).includes(process.env.AURA_ADMIN_PW), "plaintext password must not be stored");
  console.log("admin password hash verified via env");
} else {
  console.log("admin password check skipped (set AURA_ADMIN_PW to verify)");
}

console.log("ALL STORE TESTS PASSED");
