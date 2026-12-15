/* Aura Tula storefront */
(function () {
  "use strict";
  var S = window.AuraStore;
  var $ = function (id) { return document.getElementById(id); };
  var fx = initScrollFx();
  var data = S.loadData();
  var cart = S.loadCart();
  var activeCat = "All";
  var pendingOrder = null;
  var pvQty = 1, pvId = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }
  function hideToast() {
    var t = $("toast"); if (!t) return;
    t.classList.remove("show"); clearTimeout(t._h);
  }
  function money(n) { return S.inr(n); }
  function cats() {
    var seen = [], all = ["All"];
    data.products.filter(function (p) { return p.active !== false; }).forEach(function (p) {
      if (p.category && all.indexOf(p.category) < 0) all.push(p.category);
    });
    return all;
  }
  function visible() {
    var q = ($("search").value || "").toLowerCase().trim();
    var list = data.products.filter(function (p) {
      if (p.active === false) return false;
      if (activeCat !== "All" && p.category !== activeCat) return false;
      if (q && (p.name + " " + p.category + " " + (p.short || "")).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var sort = $("sort").value;
    if (sort === "price-asc") list.sort(function (a, b) { return a.price - b.price; });
    if (sort === "price-desc") list.sort(function (a, b) { return b.price - a.price; });
    if (sort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (sort === "discount") list.sort(function (a, b) {
      return ((b.mrp || b.price) - b.price) / (b.mrp || b.price) - ((a.mrp || a.price) - a.price) / (a.mrp || a.price);
    });
    return list;
  }
  function badgeClass(b) {
    var k = String(b || "").toLowerCase();
    if (k.indexOf("new") >= 0) return "badge new";
    if (k.indexOf("premium") >= 0) return "badge premium";
    return "badge";
  }
  function stockNote(p) {
    if (p.stock <= 0) return '<p class="stock-note out">Out of stock</p>';
    if (p.stock <= 5) return '<p class="stock-note low">Only ' + p.stock + ' left in stock</p>';
    return '<p class="stock-note ok">In stock</p>';
  }
  function imgHtml(p, cls) {
    var fb = '<div class="fallback" aria-hidden="true">' + esc((p.name || "A").charAt(0)) + "</div>";
    if (p.image) return fb + '<img class="' + (cls || "") + '" src="' + esc(S.resolveImg(p.image)) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.style.display=\'none\'">';
    return fb;
  }

  function qtyInCart(id) {
    var l = cart.find(function (x) { return x.id === id; });
    return l ? l.qty : 0;
  }
  function renderCats() {
    $("catChips").innerHTML = cats().map(function (c) {
      return '<button type="button" class="chip" data-cat="' + esc(c) + '" aria-pressed="' + (c === activeCat) + '">' + esc(c) + "</button>";
    }).join("");
    document.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () { activeCat = b.getAttribute("data-cat"); renderCats(); renderProducts(true); });
    });
  }
  function renderProducts(animateCards) {
    var list = visible();
    var animate = animateCards === true && fx.enabled;
    $("shopEmpty").hidden = list.length > 0;
    $("productGrid").innerHTML = list.map(function (p, i) {
      var off = p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
      var out = p.stock <= 0;
      var inCart = qtyInCart(p.id);
      var stepper = inCart > 0
        ? '<span class="qtycard" role="group" aria-label="' + esc(p.name) + ' quantity in cart">' +
            '<button type="button" data-dec="' + esc(p.id) + '" aria-label="Remove one ' + esc(p.name) + ' from cart">\u2212</button>' +
            '<output class="pop" aria-label="' + inCart + ' in cart">' + inCart + ' <span class="inc">in cart</span></output>' +
            '<button type="button" data-inc="' + esc(p.id) + '" aria-label="Add one more ' + esc(p.name) + ' to cart"' + (inCart >= p.stock ? ' disabled title="Only ' + p.stock + ' in stock"' : "") + ">+</button></span>"
        : "";
      var addBtn = out
        ? '<button type="button" class="btn btn-primary btn-sm" disabled>Out of stock</button>'
        : (inCart > 0 ? stepper : '<button type="button" class="btn btn-primary btn-sm" data-add="' + esc(p.id) + '">Add to cart</button>');
      var reveal = animate ? ' data-reveal="card" style="--rd:' + Math.min(i * 55, 330) + 'ms"' : "";
      return '<article class="card"' + reveal + '>' +
        '<div class="card-img" data-view="' + esc(p.id) + '" title="View details">' + imgHtml(p) +
          (p.badge ? '<span class="' + badgeClass(p.badge) + '">' + esc(p.badge) + "</span>" : "") +
          (off ? '<span class="off">' + off + "% off</span>" : "") +
        "</div>" +
        '<div class="card-body">' +
          '<span class="card-cat">' + esc(p.category || "") + "</span>" +
          "<h3>" + esc(p.name) + "</h3>" +
          '<p class="short">' + esc(p.short || "") + "</p>" +
          '<span class="unit">' + esc(p.unit || "") + " · Free shipping over " + money(data.settings.freeShippingOver || 0) + "</span>" +
          '<div class="price-row"><span class="price">' + money(p.price) + "</span>" +
            (p.mrp && p.mrp > p.price ? '<span class="mrp">' + money(p.mrp) + "</span>" : "") + "</div>" +
          stockNote(p) +
          '<div class="card-actions">' + addBtn +
            '<button type="button" class="btn btn-ghost btn-sm" data-view="' + esc(p.id) + '">Details</button>' +
          "</div>" +
        "</div></article>";
    }).join("");
    var grid = $("productGrid");
    function focusCard(id, dir) {
      var sel = dir > 0 ? '[data-inc="' + id + '"]' : (qtyInCart(id) > 0 ? '[data-dec="' + id + '"]' : '[data-add="' + id + '"]');
      var el = grid.querySelector(sel);
      if (el) el.focus({ preventScroll: true });
    }
    grid.querySelectorAll("[data-add]").forEach(function (b) {
      b.addEventListener("click", function () { var id = b.getAttribute("data-add"); addToCart(id, 1); focusCard(id, 1); });
    });
    grid.querySelectorAll("[data-inc]").forEach(function (b) {
      b.addEventListener("click", function () { var id = b.getAttribute("data-inc"); setQty(id, qtyInCart(id) + 1); focusCard(id, 1); });
    });
    grid.querySelectorAll("[data-dec]").forEach(function (b) {
      b.addEventListener("click", function () { var id = b.getAttribute("data-dec"); setQty(id, qtyInCart(id) - 1); focusCard(id, -1); });
    });
    grid.querySelectorAll("[data-view]").forEach(function (b) {
      b.addEventListener("click", function () { openProduct(b.getAttribute("data-view")); });
    });
    if (animate) fx.refresh(grid);
  }
  function addToCart(id, qty) {
    var p = S.productById(data, id);
    if (!p || p.stock <= 0) return;
    var line = cart.find(function (l) { return l.id === id; });
    var cur = line ? line.qty : 0;
    var next = Math.min(cur + (qty || 1), p.stock);
    if (next === cur && line) { toast("That\u2019s all the stock we have for " + p.name + " (" + p.stock + ")."); return; }
    if (line) line.qty = next; else cart.push({ id: id, qty: next });
    S.saveCart(cart); renderCart(); renderProducts();
    toast(next + " \u00d7 " + p.name + " in cart \u2014 total " + money(S.cartTotals(data, cart).total));
  }
  function setQty(id, qty) {
    var p = S.productById(data, id);
    if (!p) return;
    if (qty <= 0) cart = cart.filter(function (l) { return l.id !== id; });
    else cart = cart.map(function (l) { return l.id === id ? { id: id, qty: Math.min(qty, p.stock || qty) } : l; });
    S.saveCart(cart); renderCart(); renderProducts(); refreshPv();
  }

  /* -------- Cart drawer -------- */
  function renderCart() {
    var t = S.cartTotals(data, cart);
    var cc = $("cartCount");
    cc.textContent = t.count;
    cc.classList.remove("bump"); void cc.offsetWidth; cc.classList.add("bump");
    var bar = $("mobileCartBar");
    if (bar) {
      var hasItems = t.count > 0;
      bar.hidden = !hasItems;
      document.body.classList.toggle("has-cart", hasItems);
      if (hasItems) {
        $("mcbCount").textContent = t.count + (t.count === 1 ? " item" : " items");
        $("mcbTotal").textContent = money(t.total);
      }
    }
    if (!t.lines.length) {
      $("cartBody").innerHTML = '<div class="drawer-empty"><span class="big" aria-hidden="true">&#128722;</span><b style="font-family:var(--serif);font-size:20px;color:var(--ink)">Your cart is empty</b><br>Add a soap, cream or shampoo to get started.</div>';
      $("cartFoot").innerHTML = '<button type="button" class="btn btn-primary" style="width:100%" id="keepShopping">Continue shopping</button>';
      $("keepShopping").addEventListener("click", closeCart);
      return;
    }
    var freeOver = Number(data.settings.freeShippingOver) || 0;
    var toFree = freeOver - t.subtotal;
    $("cartBody").innerHTML =
      (freeOver > 0 ? '<p style="font-size:13.5px;font-weight:700;color:var(--ink2)">' +
        (toFree > 0 ? "Add " + money(toFree) + " more for FREE shipping" : "You\u2019ve unlocked FREE shipping") +
        '</p><div class="freebar"><i style="width:' + Math.min(100, Math.round(t.subtotal / freeOver * 100)) + '%"></i></div>' : "") +
      t.lines.map(function (l) {
        var p = l.product;
        var thumb = p.image
          ? '<img class="cline-thumb" src="' + esc(S.resolveImg(p.image)) + '" alt="" onerror="this.outerHTML=\'<span class=cline-thumb-fb>A</span>\'">'
          : '<span class="cline-thumb-fb">' + esc((p.name || "A").charAt(0)) + "</span>";
          var disAttr = l.qty >= p.stock ? ' disabled title="Only ' + p.stock + ' in stock"' : "";
        return '<div class="cline">' + thumb +
          '<div class="cline-info"><b>' + esc(p.name) + '</b><span>' + esc(p.unit || "") + " · " + money(p.price) + " each</span>" +
          '<div class="qty"><button type="button" data-dec="' + esc(p.id) + '" aria-label="Remove one ' + esc(p.name) + '">\u2212</button><output class="pop" aria-label="' + l.qty + ' in cart">' + l.qty + '</output><button type="button" data-inc="' + esc(p.id) + '" aria-label="Add one more ' + esc(p.name) + '"' + disAttr + '>+</button></div></div>' +
          '<div class="cline-right"><b>' + money(l.lineTotal) + '</b><button type="button" class="remove" data-remove="' + esc(p.id) + '">Remove</button></div></div>';
      }).join("");
    $("cartFoot").innerHTML =
      '<div class="totrow"><span>Subtotal</span><span>' + money(t.subtotal) + "</span></div>" +
      (t.savings > 0 ? '<div class="totrow"><span>You save</span><span style="color:var(--ok);font-weight:700">\u2212 ' + money(t.savings) + "</span></div>" : "") +
      '<div class="totrow"><span>Shipping</span><span>' + (t.shipping ? money(t.shipping) : "FREE") + "</span></div>" +
      '<div class="totrow grand"><span>Total to pay</span><span>' + money(t.total) + "</span></div>" +
      '<button type="button" class="btn btn-clay" style="width:100%;margin-top:12px" id="gotoCheckout">Checkout \u2014 ' + money(t.total) + "</button>" +
      '<p class="note-sm" style="margin-top:9px">You\u2019ll add your delivery details next, then pay the exact amount by UPI.</p>';
    var body = $("cartBody");
    body.querySelectorAll("[data-inc]").forEach(function (b) { b.addEventListener("click", function () { var id = b.getAttribute("data-inc"); setQty(id, qtyInCart(id) + 1); }); });
    body.querySelectorAll("[data-dec]").forEach(function (b) { b.addEventListener("click", function () { var id = b.getAttribute("data-dec"); setQty(id, qtyInCart(id) - 1); }); });
    body.querySelectorAll("[data-remove]").forEach(function (b) { b.addEventListener("click", function () { setQty(b.getAttribute("data-remove"), 0); }); });
    $("gotoCheckout").addEventListener("click", function () { closeCart(); openCheckoutDetails(); });
  }
  function openCart() { hideToast(); $("cartDrawer").hidden = false; requestAnimationFrame(function () { $("cartDrawer").classList.add("show"); $("scrim").classList.add("show"); }); }
  function closeCart() { $("cartDrawer").classList.remove("show"); $("scrim").classList.remove("show"); setTimeout(function () { $("cartDrawer").hidden = true; }, 260); }

  /* -------- Product modal -------- */
  function openProduct(id) {
    var p = S.productById(data, id); if (!p) return;
    hideToast();
    pvId = id; pvQty = 1;
    var off = p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
    $("productDetail").innerHTML =
      '<div class="pv-img" style="position:relative">' + imgHtml(p) + (p.badge ? '<span class="' + badgeClass(p.badge) + '">' + esc(p.badge) + "</span>" : "") + "</div>" +
      '<div class="pv-body"><span class="card-cat">' + esc(p.category || "") + "</span>" +
      "<h3>" + esc(p.name) + "</h3>" +
      '<div class="price-row"><span class="price" style="font-size:27px">' + money(p.price) + "</span>" +
      (p.mrp && p.mrp > p.price ? '<span class="mrp">' + money(p.mrp) + '</span><span class="off" style="position:static">' + off + "% off</span>" : "") + "</div>" +
      '<p class="unit" style="margin-top:4px">' + esc(p.unit || "") + "</p>" +
      '<p style="margin-top:13px;color:var(--ink2)">' + esc(p.description || p.short || "") + "</p>" +
      (p.ingredients ? '<div class="ing"><b>Ingredients</b>' + esc(p.ingredients) + "</div>" : "") +
      stockNote(p) +
      '<div style="display:flex;gap:10px;align-items:center;margin-top:18px;flex-wrap:wrap">' +
      '<span class="qty"><button type="button" id="pvDec" aria-label="Add one fewer">\u2212</button><output id="pvQtyOut" class="pop" aria-label="Quantity to add">1</output><button type="button" id="pvInc" aria-label="Add one more">+</button></span>' +
      '<button type="button" class="btn btn-primary" id="pvAdd">Add to cart</button></div>' +
      '<p id="pvInCart" class="stock-note ok" style="margin-top:10px"></p>' +
      '<p class="note-sm" style="text-align:left;margin-top:10px">Shipping ' + (data.settings.shippingFee ? money(data.settings.shippingFee) : "") + ", free over " + money(data.settings.freeShippingOver || 0) + ". Exact total shown in cart.</p></div>";
    $("productModal").classList.add("show");
    refreshPv();
    $("pvDec").addEventListener("click", function () { pvQty = Math.max(1, pvQty - 1); refreshPv(); });
    $("pvInc").addEventListener("click", function () { pvQty = pvQty + 1; refreshPv(); });
    $("pvAdd").addEventListener("click", function () { addToCart(pvId, pvQty); closeProduct(); openCart(); });
  }
  function closeProduct() { $("productModal").classList.remove("show"); }
  /* Keeps the popup's quantity/button in sync with the cart (also called by setQty). */
  function refreshPv() {
    if (!pvId || !$("pvQtyOut") || !$("pvAdd")) return;
    var p = S.productById(data, pvId); if (!p) return;
    var inCart = qtyInCart(pvId);
    var room = Math.max(0, p.stock - inCart);
    pvQty = Math.max(1, Math.min(pvQty, Math.max(1, room)));
    $("pvQtyOut").textContent = pvQty;
    if ($("pvInc")) $("pvInc").disabled = pvQty >= room;
    if ($("pvDec")) $("pvDec").disabled = pvQty <= 1 || room <= 0;
    var btn = $("pvAdd");
    if (p.stock <= 0) { btn.disabled = true; btn.textContent = "Out of stock"; }
    else if (room <= 0) { btn.disabled = true; btn.textContent = "All " + p.stock + " in your cart \u2713"; }
    else { btn.disabled = false; btn.textContent = "Add " + pvQty + " to cart \u2014 " + money(p.price * pvQty); }
    var note = $("pvInCart");
    if (note) {
      note.textContent = inCart > 0 ? inCart + " already in your cart" + (room > 0 ? " \u00b7 " + room + " more available" : "") : "";
      note.style.display = inCart > 0 ? "block" : "none";
    }
  }

  /* -------- Checkout -------- */
  function summaryHtml(t) {
    return '<div class="order-sum"><b style="font-family:var(--serif)">Order summary</b>' +
      t.lines.map(function (l) { return '<div style="display:flex;justify-content:space-between;gap:12px;padding:3px 0"><span>' + esc(l.product.name) + " \u00d7 " + l.qty + '</span><b>' + money(l.lineTotal) + "</b></div>"; }).join("") +
      '<div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--line);margin-top:8px"><span>Shipping</span><span>' + (t.shipping ? money(t.shipping) : '<b style="color:var(--ok)">FREE</b>') + "</span></div>" +
      '<div style="display:flex;justify-content:space-between;font-size:17px"><b>Total</b><b>' + money(t.total) + "</b></div></div>";
  }
  function field(label, id, type, attrs, ph) {
    return '<div class="field" id="f-' + id + '"><label for="co-' + id + '">' + label + '</label>' +
      (type === "textarea"
        ? '<textarea id="co-' + id + '" ' + (attrs || "") + ' placeholder="' + esc(ph || "") + '"></textarea>'
        : '<input id="co-' + id + '" type="' + type + '" ' + (attrs || "") + ' placeholder="' + esc(ph || "") + '">') +
      '<span class="err" id="e-' + id + '"></span></div>';
  }
  function vals() {
    var g = function (id) { var el = $("co-" + id); return el ? el.value.trim() : ""; };
    return { name: g("name"), phone: g("phone"), email: g("email"), address: g("address"), city: g("city"), state: g("state"), pin: g("pin"), note: g("note") };
  }
  function openCheckoutDetails() {
    var t = S.cartTotals(data, cart);
    if (!t.lines.length) { toast("Your cart is empty \u2014 add something first."); return; }
    hideToast();
    $("checkoutBody").innerHTML =
      '<div class="stepsbar"><span class="on">1 · Your details</span><span>2 · Pay by UPI</span></div>' +
      "<h3 id=\"coTitle\">Where should we send it?</h3><p class=\"sub\">Tell us your delivery details first \u2014 then you\u2019ll pay the exact total of <b>" + money(t.total) + "</b> by UPI. The amount and payment note are filled in for you.</p>" +
      summaryHtml(t) +
      '<form id="coForm" novalidate>' +
      field("Full name *", "name", "text", 'autocomplete="name"', "e.g. Priya Sharma") +
      '<div class="frow">' +
        field("Mobile number *", "phone", "tel", 'autocomplete="tel" inputmode="tel"', "10-digit mobile number") +
        field("Email (optional)", "email", "email", 'autocomplete="email"', "you@example.com") +
      "</div>" +
      field("Full delivery address *", "address", "textarea", 'autocomplete="street-address"', "House / flat no., street, area, landmark") +
      '<div class="frow">' +
        field("City *", "city", "text", 'autocomplete="address-level2"', "City") +
        field("State *", "state", "text", 'autocomplete="address-level1"', "State") +
      "</div>" +
      field("PIN code *", "pin", "text", 'autocomplete="postal-code" inputmode="numeric" maxlength="6"', "6-digit PIN") +
      field("Note for us (optional)", "note", "text", "", "Anything we should know?") +
      '<button type="submit" class="btn btn-clay" style="width:100%;margin-top:6px">Continue to payment \u2014 ' + money(t.total) + "</button>" +
      '<p class="note-sm" style="margin-top:10px">Nothing is stored on a server. Your details stay on this device and are only shared if you choose to send a delivery slip on WhatsApp after paying.</p>' +
      '</form>';
    $("checkoutModal").classList.add("show");
    $("checkoutModal").scrollTop = 0;
    $("coForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var c = vals(), errs = S.validateCustomer(c);
      ["name", "phone", "email", "address", "city", "state", "pin"].forEach(function (k) {
        var f = $("f-" + k), e = $("e-" + k);
        if (!f) return;
        if (errs[k]) { f.classList.add("invalid"); e.textContent = errs[k]; }
        else f.classList.remove("invalid");
      });
      var firstBad = document.querySelector(".field.invalid input, .field.invalid textarea");
      if (firstBad) { firstBad.focus(); return; }
      pendingOrder = buildOrder(c);
      openPaymentStep();
    });
    var first = $("co-name"); if (first) first.focus();
  }
  function buildOrder(customer) {
    var t = S.cartTotals(data, cart);
    var o = {
      id: S.orderId(), placedAt: new Date().toISOString(), customer: customer,
      lines: t.lines.map(function (l) { return { id: l.product.id, name: l.product.name, unit: l.product.unit || "", qty: l.qty, price: l.product.price, lineTotal: l.lineTotal }; }),
      subtotal: t.subtotal, shipping: t.shipping, total: t.total
    };
    o.paymentNote = S.paymentNote(o);
    return o;
  }
  function openPaymentStep() {
    var o = pendingOrder;
    var note = o.paymentNote || S.paymentNote(o);
    o.paymentNote = note;
    /* tn= carries order number + items + amount; tr= carries the order number as reference. */
    var upi = S.upiLink(data, o.total, note, o.id);
    var hasUpi = !!String(data.settings.upiId || "").trim();
    $("checkoutBody").innerHTML =
      '<div class="stepsbar"><span>1 \u00b7 Your details</span><span class="on">2 \u00b7 Pay by UPI</span></div>' +
      "<h3>Pay " + money(o.total) + " by UPI</h3>" +
      '<p class="sub">Order <b>' + esc(o.id) + "</b> for " + esc(o.customer.name) + ", " + esc(o.customer.city) + ". Tap pay and your UPI app opens with <b>" + money(o.total) + '</b> and a payment note already filled in \u2014 nothing to type and nothing to send afterwards.</p>' +
      '<div class="pay-total"><span>Total payable</span><b>' + money(o.total) + "</b></div>" +
      (hasUpi
        ? '<div class="pay-flow">' +
            '<div class="pay-note"><span class="pay-note-lbl">Payment note \u2014 filled in automatically</span>' +
              '<div class="pay-note-row"><code id="payNoteText">' + esc(note) + '</code><button type="button" class="btn btn-ghost btn-sm" id="copyNote">Copy note</button></div>' +
              '<span class="pay-note-help">Order number, items &amp; amount \u2014 this is what we see in our UPI payment history.</span></div>' +
            '<div class="pay-qr">' +
              '<div class="qrwrap" id="qrBox" aria-label="QR code to pay ' + money(o.total) + '"></div>' +
              '<div class="upi-id-chip"><span>Pay to UPI ID</span><code>' + esc(data.settings.upiId) + '</code><button type="button" class="btn btn-ghost btn-sm" id="copyUpi">Copy</button></div>' +
              '<p class="note-sm pay-qr-cap">On a computer or paying from another phone? Scan the QR code above with your UPI app.</p>' +
            "</div>" +
            '<div class="pay-actions">' +
              '<a class="btn btn-primary" href="' + esc(upi) + '">Pay ' + money(o.total) + " with UPI</a>" +
              '<button type="button" class="btn btn-clay" id="paidBtn">I\u2019ve paid \u2014 place my order</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" id="copyOrder">Copy order details</button>' +
            "</div>" +
          "</div>" +
          '<p class="note-sm" style="margin-top:12px">Keep the payment note unchanged \u2014 it tells us your order number &amp; items in our payment history, so there\u2019s no UTR number or WhatsApp confirmation to send.</p>'
        : '<div class="order-sum" style="border-color:var(--clay);background:#fdf3ee"><b>Online UPI payments are being set up.</b><br>Please message us on WhatsApp and we\u2019ll share payment details for your order of ' + money(o.total) + ".</div>" +
          '<div class="pay-actions"><a class="btn btn-clay" target="_blank" rel="noopener" href="' + esc(S.whatsappLink(data, S.orderMessage(o))) + '">Message us on WhatsApp to pay</a></div>') +
      '<button type="button" class="btn btn-ghost btn-sm" id="backDetails" style="margin-top:14px">\u2190 Edit my details</button>';
    $("checkoutModal").classList.add("show");
    $("checkoutModal").scrollTop = 0;
    if (hasUpi && window.QRCode) {
      try { new QRCode($("qrBox"), { text: upi, width: 210, height: 210, correctLevel: QRCode.CorrectLevel.M }); }
      catch (e) { $("qrBox").innerHTML = '<p class="note-sm">QR unavailable here \u2014 use the Pay button or copy the UPI ID + note.</p>'; }
    } else if (hasUpi) {
      $("qrBox").innerHTML = '<p class="note-sm">QR unavailable here \u2014 use the Pay button or copy the UPI ID + note.</p>';
    }
    $("copyUpi") && $("copyUpi").addEventListener("click", function () {
      navigator.clipboard && navigator.clipboard.writeText(data.settings.upiId);
      toast("UPI ID copied: " + data.settings.upiId);
    });
    $("copyNote") && $("copyNote").addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(note);
      toast("Payment note copied \u2014 paste it in the note field if you pay manually.");
    });
    $("backDetails").addEventListener("click", openCheckoutDetails);
    $("copyOrder") && $("copyOrder").addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(S.orderMessage(o));
      toast("Order details copied.");
    });
    $("paidBtn") && $("paidBtn").addEventListener("click", function () {
      /* The UPI payment note (order ID + items + amount) lets the shop match the payment
         straight from UPI history. No UTR / WhatsApp confirmation step is needed. */
      S.saveOrder(o);
      cart = []; S.saveCart(cart); renderCart(); renderProducts(false);
      showSuccess(o);
      pendingOrder = null;
    });
  }
  function showSuccess(o) {
    var first = (o.customer.name || "there").split(" ")[0];
    var wa = S.whatsappLink(data, S.orderMessage(o));
    $("checkoutBody").innerHTML =
      '<div style="text-align:center;padding:8px 2px 4px"><div class="success-ic" aria-hidden="true">&#10003;</div>' +
      "<h3>Order placed, " + esc(first) + "!</h3>" +
      '<p class="sub" style="margin-top:8px">Order <b>' + esc(o.id) + "</b> for <b>" + money(o.total) + "</b> is in. Your payment note carries your order number, items and amount, so we\u2019ll match it in our UPI history and pack it right away \u2014 no UTR or WhatsApp confirmation needed.</p>" +
      '<div class="order-sum" style="text-align:left">' +
        '<div style="display:flex;justify-content:space-between;gap:12px;align-items:center"><span>Order ID</span><b>' + esc(o.id) + "</b></div>" +
        '<div class="pay-note-mini"><span>Payment note</span><code>' + esc(o.paymentNote || S.paymentNote(o)) + "</code></div>" +
        o.lines.map(function (l) { return '<div style="display:flex;justify-content:space-between;gap:12px;padding:2px 0"><span>' + esc(l.name) + " \u00d7 " + l.qty + '</span><b>' + money(l.lineTotal) + "</b></div>"; }).join("") +
        '<div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--line);margin-top:8px"><span>Shipping</span><span>' + (o.shipping ? money(o.shipping) : '<b style="color:var(--ok)">FREE</b>') + "</span></div>" +
        '<div style="display:flex;justify-content:space-between;font-size:17px"><b>Total paid</b><b>' + money(o.total) + "</b></div>" +
      "</div>" +
      '<div class="pay-actions"><button type="button" class="btn btn-primary" id="doneBtn">Done \u2014 keep shopping</button>' +
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(wa) + '">Send delivery slip on WhatsApp (optional)</a></div>' +
      '<p class="note-sm" style="margin-top:12px">UPI doesn\u2019t share your address with us. Payment is already matched by the note above \u2014 sending the delivery slip just helps us ship to the right doorstep.</p></div>';
    $("checkoutModal").scrollTop = 0;
    $("doneBtn").addEventListener("click", closeCheckout);
  }
  function closeCheckout() { $("checkoutModal").classList.remove("show"); }

  /* -------- Static bits -------- */
  function renderStatic() {
    var s = data.settings;
    if (s.showAnnouncement !== false && s.announcement) { var a = $("announce"); a.textContent = s.announcement; a.hidden = false; }
    if (s.tagline) $("logoSub").textContent = s.tagline;
    $("freeShipFact").textContent = money(s.freeShippingOver || 0);
    var hero = data.products.find(function (p) { return p.id === "turmeric-glow-cream"; }) || data.products.find(function (p) { return p.badge === "Bestseller"; }) || data.products[0];
    if (hero) $("heroPrice").textContent = money(hero.price);
    $("faqShipping").textContent = "Shipping is " + money(s.shippingFee || 0) + " per order, and FREE on orders over " + money(s.freeShippingOver || 0) + " \u2014 you see the exact amount in your cart before you pay. Most orders are packed within 1\u20132 working days and reach Indian addresses in 3\u20137 working days.";
    $("footWa").href = S.whatsappLink(data, "Hi AURA TULA! I have a question about your products.");
    $("year").textContent = new Date().getFullYear();
  }

  /* -------- Scroll animations: progress, reveals, parallax, counters -------- */
  function initScrollFx() {
    var root = document.documentElement;
    var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var api = { enabled: false, refresh: function () {} };
    if (reduce || !("IntersectionObserver" in window)) return api;
    root.classList.add("fx");
    api.enabled = true;

    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        obs.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });

    function prepare(el) {
      if (!el || el.__fxReady) return;
      el.__fxReady = true;
      if (!el.style.getPropertyValue("--rd") && el.parentElement && el.parentElement.classList.contains("stagger")) {
        var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.hasAttribute("data-reveal"); });
        var idx = sibs.indexOf(el);
        if (idx > 0) el.style.setProperty("--rd", (Math.min(idx, 5) * 85) + "ms");
      }
      io.observe(el);
    }
    function refresh(scope) {
      var list = (scope || document).querySelectorAll("[data-reveal]:not(.in)");
      Array.prototype.forEach.call(list, prepare);
    }
    api.refresh = refresh;
    refresh(document);

    var progress = document.getElementById("scrollProgress");
    var header = document.getElementById("siteHeader");
    var parallaxEls = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var y = window.pageYOffset || doc.scrollTop || 0;
      var max = Math.max(1, (doc.scrollHeight || 0) - window.innerHeight);
      var p = Math.max(0, Math.min(1, y / max));
      if (progress) progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
      if (header) header.classList.toggle("scrolled", y > 8);
      if (parallaxEls.length) {
        var vh = window.innerHeight || 1;
        parallaxEls.forEach(function (el) {
          var box = el.parentElement || el;
          var rect = box.getBoundingClientRect();
          if (rect.bottom < -140 || rect.top > vh + 140) return;
          var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
          var mid = rect.top + rect.height / 2;
          var rel = (mid - vh / 2) / (vh / 2 + rect.height / 2);
          rel = Math.max(-1, Math.min(1, rel));
          el.style.setProperty("--py", (-rel * speed * rect.height).toFixed(2) + "px");
        });
      }
    }
    function requestTick() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", requestTick);
    update();

    Array.prototype.forEach.call(document.querySelectorAll("[data-count]"), function (el) {
      var target = parseFloat(el.getAttribute("data-count"));
      if (isNaN(target)) return;
      var suffix = el.getAttribute("data-suffix") || "";
      var t0 = null, dur = 1100;
      el.textContent = "0" + suffix;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.max(0, Math.min(1, (ts - t0) / dur));
        var eased = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (k < 1) window.requestAnimationFrame(step);
      }
      window.setTimeout(function () { window.requestAnimationFrame(step); }, 420);
    });
    return api;
  }

  function closeMenu() {
    var n = $("mainNav"), b = $("menuToggle");
    n.classList.remove("open");
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-label", "Open menu");
  }

  /* -------- Wiring -------- */
  $("cartOpen").addEventListener("click", openCart);
  $("cartClose").addEventListener("click", closeCart);
  $("scrim").addEventListener("click", closeCart);
  $("mobileCartBar").addEventListener("click", openCart);
  $("menuToggle").addEventListener("click", function () {
    var n = $("mainNav"), open = n.classList.toggle("open");
    this.setAttribute("aria-expanded", String(open));
    this.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  document.querySelectorAll("#mainNav a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("click", function (e) {
    var n = $("mainNav");
    if (!n.classList.contains("open")) return;
    if (e.target.closest("#mainNav") || e.target.closest("#menuToggle")) return;
    closeMenu();
  });
  document.querySelectorAll("[data-close-product]").forEach(function (b) { b.addEventListener("click", closeProduct); });
  document.querySelectorAll("[data-close-checkout]").forEach(function (b) { b.addEventListener("click", closeCheckout); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeCart(); closeProduct(); closeCheckout(); closeMenu(); }
  });
  $("search").addEventListener("input", function () { renderProducts(false); });
  $("sort").addEventListener("change", function () { renderProducts(true); });
  document.querySelectorAll("[data-catlink]").forEach(function (a) {
    a.addEventListener("click", function () { activeCat = a.getAttribute("data-catlink"); renderCats(); renderProducts(true); });
  });
  window.addEventListener("storage", function (e) {
    if (e.key === S.DATA_KEY) { data = S.loadData(); renderStatic(); renderCats(); renderProducts(false); renderCart(); }
  });

  renderStatic(); renderCats(); renderProducts(true); renderCart();
})();
