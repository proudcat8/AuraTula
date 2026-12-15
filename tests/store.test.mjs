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

// WhatsApp order message contains total, items, address
const order = {
  id: "AT-20261215-TEST",
  lines: [{ name: "Neem & Tea Tree Soap", unit: "100 g bar", qty: 2, lineTotal: 298 }],
  subtotal: 298, shipping: 79, total: 377, paymentRef: "123456789012",
  customer: { name: "Priya Sharma", phone: "9876543210", email: "", address: "12 MG Road", city: "Pune", state: "Maharashtra", pin: "411001", note: "" }
};
const msg = S.orderMessage(order);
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
