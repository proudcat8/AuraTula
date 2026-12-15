/* Aura Tula — shared store logic (browser + Node tests). No secrets here. */
(function (global) {
  "use strict";
  var DATA_KEY = "aura_tula_data_v1";
  var CART_KEY = "aura_tula_cart_v1";
  var ORDERS_KEY = "aura_tula_orders_v1";

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function inr(n) {
    return "\u20B9" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(n) || 0);
  }
  function defaults() {
    if (global.AURA_DEFAULT_DATA) return clone(global.AURA_DEFAULT_DATA);
    return { settings: {}, products: [] };
  }
  function loadData() {
    try {
      var raw = global.localStorage && localStorage.getItem(DATA_KEY);
      if (raw) { var p = JSON.parse(raw); if (p && p.settings && Array.isArray(p.products)) return p; }
    } catch (e) { /* fall through */ }
    return defaults();
  }
  function saveData(d) {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); } catch (e) {}
  }
  function resetData() {
    try { localStorage.removeItem(DATA_KEY); } catch (e) {}
    return defaults();
  }
  function loadCart() {
    try { var c = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); return Array.isArray(c) ? c : []; }
    catch (e) { return []; }
  }
  function saveCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {} }
  function loadOrders() {
    try { var o = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); return Array.isArray(o) ? o : []; }
    catch (e) { return []; }
  }
  function saveOrder(o) {
    var all = loadOrders(); all.unshift(o);
    try { localStorage.setItem(ORDERS_KEY, JSON.stringify(all.slice(0, 100))); } catch (e) {}
  }

  function productById(data, id) {
    return (data.products || []).find(function (p) { return p.id === id; }) || null;
  }
  /* Cart lives against the CURRENT catalogue: prices/stock always re-read. */
  function cartLines(data, cart) {
    return cart.map(function (item) {
      var p = productById(data, item.id);
      if (!p) return null;
      var qty = Math.max(1, Math.min(item.qty || 1, p.stock > 0 ? p.stock : 1));
      return { product: p, qty: qty, lineTotal: p.price * qty };
    }).filter(Boolean);
  }
  function cartTotals(data, cart) {
    var lines = cartLines(data, cart);
    var subtotal = lines.reduce(function (s, l) { return s + l.lineTotal; }, 0);
    var mrpTotal = lines.reduce(function (s, l) { return s + (l.product.mrp || l.product.price) * l.qty; }, 0);
    var fee = Number(data.settings.shippingFee) || 0;
    var freeOver = Number(data.settings.freeShippingOver) || 0;
    var shipping = subtotal === 0 ? 0 : (freeOver > 0 && subtotal >= freeOver ? 0 : fee);
    return {
      lines: lines, subtotal: subtotal, mrpTotal: mrpTotal,
      savings: mrpTotal - subtotal, shipping: shipping, total: subtotal + shipping,
      count: lines.reduce(function (s, l) { return s + l.qty; }, 0)
    };
  }
  function slugify(name) {
    return String(name || "product").toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "product";
  }
  function orderId() {
    /* Short, easy-to-read code (AT-7K2QXM). It goes into the UPI payment note,
       which UPI apps cap at 50 characters, so a compact ID leaves room for items. */
    var abc = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    var out = "";
    var c = global.crypto;
    if (c && c.getRandomValues) {
      var buf = new Uint8Array(6);
      c.getRandomValues(buf);
      for (var i = 0; i < 6; i++) out += abc.charAt(buf[i] % abc.length);
    } else {
      for (var j = 0; j < 6; j++) out += abc.charAt(Math.floor(Math.random() * abc.length));
    }
    return "AT-" + out;
  }
  /* Compact item labels for the UPI payment note (max 50 chars, plain ASCII). */
  function compactName(name) {
    var words = String(name || "").replace(/[^A-Za-z0-9& ]+/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    var first = words[0] || "Item";
    var low = " " + words.join(" ").toLowerCase() + " ";
    var cat = "";
    if (/\bconditioner\b/.test(low)) cat = "Conditioner";
    else if (/\bshampoo\b/.test(low)) cat = "Shampoo";
    else if (/\bface pack\b|\bpack\b|\bmask\b/.test(low)) cat = "Pack";
    else if (/\boil\b/.test(low)) cat = "Oil";
    else if (/\bsoap\b|\bbar\b/.test(low)) cat = "Soap";
    else if (/\bcream\b|\blotion\b|\bbutter\b/.test(low)) cat = "Cream";
    else if (/\bserum\b/.test(low)) cat = "Serum";
    else if (/\bbalm\b/.test(low)) cat = "Balm";
    else if (/\bscrub\b/.test(low)) cat = "Scrub";
    return { short: cat ? first + " " + cat : first.slice(0, 14), tiny: first };
  }
  /* Payment note written into the UPI app (tn=): order number + items + amount.
     Always <= 50 chars, the UPI spec limit. Example:
       "AT-7K2QXM 2x Neem Soap, Shea Cream Rs547" */
  function paymentNote(order) {
    if (!order) return "";
    var id = String(order.id || "").trim();
    var amt = "Rs" + Math.round(Number(order.total) || 0);
    var lines = (order.lines || []).map(function (l) {
      var n = compactName(l.name);
      return { short: n.short, tiny: n.tiny, qty: Math.max(1, Math.round(Number(l.qty) || 1)) };
    });
    var LIMIT = 50;
    function compose(text) {
      if (id && text) return id + " " + text + " " + amt;
      if (id) return id + " " + amt;
      return text ? text + " " + amt : amt;
    }
    function list(useTiny, omitOne) {
      return lines.map(function (l) {
        var nm = useTiny ? l.tiny : l.short;
        if (omitOne && l.qty === 1) return nm;
        return l.qty + "x " + nm;
      }).join(", ");
    }
    var tiers = [[false, false], [false, true], [true, false], [true, true]];
    for (var i = 0; i < tiers.length; i++) {
      var text = list(tiers[i][0], tiers[i][1]);
      if (compose(text).length <= LIMIT) return compose(text);
    }
    if (!lines.length) return compose("");
    /* Many different items: keep as many short names as fit, then "+N more". */
    var kept = [];
    for (var k = 0; k < lines.length; k++) {
      var l = lines[k];
      var nm = l.qty === 1 ? l.tiny : l.qty + "x " + l.tiny;
      var rest = lines.length - (k + 1);
      var trial = kept.concat([nm]).join(", ") + (rest > 0 ? " +" + rest + " more" : "");
      if (compose(trial).length <= LIMIT) kept.push(nm);
      else break;
    }
    var remaining = lines.length - kept.length;
    if (!kept.length) {
      var fallback = remaining > 1 ? "+" + remaining + " items" : "1 item";
      return compose(compose(fallback).length <= LIMIT ? fallback : "");
    }
    var out = kept.join(", ") + (remaining > 0 ? " +" + remaining + " more" : "");
    if (compose(out).length > LIMIT) out = kept.join(", ");
    return compose(out);
  }
  function upiLink(data, total, note, ref) {
    var upi = String((data.settings && data.settings.upiId) || "").trim();
    if (!upi || !(total > 0)) return "";
    var params = [
      "pa=" + encodeURIComponent(upi),
      "pn=" + encodeURIComponent(data.settings.upiName || data.settings.businessName || "AURA TULA"),
      "am=" + Number(total).toFixed(2),
      "cu=INR"
    ];
    if (ref) params.push("tr=" + encodeURIComponent(String(ref).slice(0, 35)));
    params.push("tn=" + encodeURIComponent(String(note || "Aura Tula order").slice(0, 50)));
    return "upi://pay?" + params.join("&");
  }
  function cleanPhone(v) { return String(v || "").replace(/\D/g, ""); }
  function whatsappLink(data, message) {
    var num = cleanPhone(data.settings && data.settings.whatsapp) || "919953790988";
    if (num.length === 10) num = "91" + num;
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(message);
  }
  function orderMessage(order) {
    var L = [];
    L.push("Order details \u2014 AURA TULA");
    L.push("Order ID: " + order.id);
    L.push("Payment note: " + (order.paymentNote || paymentNote(order)));
    L.push("");
    order.lines.forEach(function (l) {
      L.push("\u2022 " + l.name + " (" + l.unit + ") x " + l.qty + " \u2014 " + inr(l.lineTotal));
    });
    L.push("");
    L.push("Subtotal: " + inr(order.subtotal));
    L.push("Shipping: " + (order.shipping ? inr(order.shipping) : "FREE"));
    L.push("TOTAL: " + inr(order.total));
    if (order.paymentRef) L.push("UPI ref: " + order.paymentRef);
    L.push("");
    L.push("Name: " + order.customer.name);
    L.push("Phone: " + order.customer.phone);
    if (order.customer.email) L.push("Email: " + order.customer.email);
    L.push("Address: " + order.customer.address + ", " + order.customer.city + ", " + order.customer.state + " \u2014 " + order.customer.pin);
    if (order.customer.note) L.push("Note: " + order.customer.note);
    return L.join("\n");
  }
  function validateCustomer(c) {
    var errs = {};
    if (!String(c.name || "").trim()) errs.name = "Please enter your full name.";
    var ph = cleanPhone(c.phone);
    if (ph.length < 10 || ph.length > 13) errs.phone = "Enter a valid mobile number (10 digits).";
    if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) errs.email = "That email looks incomplete.";
    if (!String(c.address || "").trim()) errs.address = "Please enter your full delivery address.";
    if (!String(c.city || "").trim()) errs.city = "Please enter your city.";
    if (!String(c.state || "").trim()) errs.state = "Please enter your state.";
    if (!/^\d{6}$/.test(String(c.pin || "").trim())) errs.pin = "PIN code must be 6 digits.";
    return errs;
  }
  /* Deterministic file text so the exported file uploads cleanly. */
  function serializeDataFile(data) {
    return "/* Aura Tula \u2014 store data. Edit in /admin, then Export & upload (see README.md). */\n"
      + "globalThis.AURA_DEFAULT_DATA = " + JSON.stringify(data, null, 2) + ";\n"
      + "if (typeof module !== \"undefined\" && module.exports) module.exports = globalThis.AURA_DEFAULT_DATA;\n";
  }
  /* Local seed photos live in assets/img/. The shop root uses "assets/img/x";
     the /admin page must use "../assets/img/x" (also correct on a GitHub
     Pages project subpath like username.github.io/aura-tula/). */
  function resolveImg(src) {
    if (!src || typeof src !== "string") return src || "";
    if (/^(https?:|data:|\.\.\/|\/)/i.test(src)) return src;
    var path = (typeof location !== "undefined" && location.pathname) || "";
    return /\/admin(\/|$)/.test(path) ? "../" + src : src;
  }
  async function sha256(text) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  var api = {
    DATA_KEY: DATA_KEY, CART_KEY: CART_KEY, ORDERS_KEY: ORDERS_KEY,
    clone: clone, inr: inr, defaults: defaults, loadData: loadData, saveData: saveData,
    resetData: resetData, loadCart: loadCart, saveCart: saveCart, loadOrders: loadOrders,
    saveOrder: saveOrder, productById: productById, cartLines: cartLines, cartTotals: cartTotals,
    slugify: slugify, orderId: orderId, paymentNote: paymentNote, compactName: compactName,
    upiLink: upiLink, whatsappLink: whatsappLink,
    orderMessage: orderMessage, validateCustomer: validateCustomer,
    serializeDataFile: serializeDataFile, sha256: sha256, resolveImg: resolveImg
  };
  global.AuraStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
