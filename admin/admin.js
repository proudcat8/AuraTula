/* Aura Tula admin — password gate, product/settings editing, GitHub publish. */
(function () {
  "use strict";
  var S = window.AuraStore;
  var SESSION_KEY = "aura_admin_session";
  var data = S.loadData();
  var editingImageDataUrl = null; // from an uploaded file, if chosen

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 3000);
  }
  function money(n) { return S.inr(n); }
  function isDirty() {
    try { return JSON.stringify(data) !== JSON.stringify(S.defaults()); } catch (e) { return false; }
  }
  function persist(msg) {
    S.saveData(data);
    $("dirtyAlert").hidden = !isDirty();
    if (msg) toast(msg);
  }

  /* -------- Auth gate -------- */
  function unlocked() { return sessionStorage.getItem(SESSION_KEY) === data.settings.adminHash; }
  function showPanel() {
    $("loginView").hidden = true; $("panelView").hidden = false;
    fillSettings(); renderAll();
  }
  function showLogin() {
    $("panelView").hidden = true; $("loginView").hidden = false;
    $("pw").value = ""; $("loginErr").hidden = true;
    setTimeout(function () { $("pw").focus(); }, 50);
  }
  $("loginForm").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var v = $("pw").value;
    if (!v) { $("loginErr").hidden = false; return; }
    var h = await S.sha256(v);
    if (h === data.settings.adminHash) {
      sessionStorage.setItem(SESSION_KEY, h);
      showPanel(); toast("Welcome back \u2014 admin unlocked.");
    } else {
      $("loginErr").hidden = false;
    }
  });
  $("lockBtn").addEventListener("click", function () {
    sessionStorage.removeItem(SESSION_KEY); showLogin();
  });

  /* -------- Tabs -------- */
  function goTab(name) {
    document.querySelectorAll("[data-tab]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === name); });
    document.querySelectorAll("[data-pane]").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== name; });
    if (name === "orders") renderOrders();
    if (name === "dash") renderDash();
  }
  document.querySelectorAll("[data-tab]").forEach(function (b) {
    b.addEventListener("click", function () { goTab(b.getAttribute("data-tab")); });
  });
  document.querySelectorAll("[data-goto]").forEach(function (b) {
    b.addEventListener("click", function () { goTab(b.getAttribute("data-goto")); });
  });

  /* -------- Dashboard -------- */
  function renderDash() {
    var ps = data.products || [], act = ps.filter(function (p) { return p.active !== false; });
    var out = ps.filter(function (p) { return p.stock <= 0; });
    var low = ps.filter(function (p) { return p.stock > 0 && p.stock <= 5; });
    var inv = ps.reduce(function (s, p) { return s + p.price * (p.stock || 0); }, 0);
    var orders = S.loadOrders();
    $("statGrid").innerHTML =
      stat(ps.length, "Total products") + stat(act.length, "Live on shop") +
      stat(out.length, "Out of stock", out.length > 0) + stat(low.length, "Low stock (1\u20135)", low.length > 0) +
      stat(money(inv), "Inventory value (at selling price)") +
      stat(orders.length, "Orders logged on this device");
    function stat(v, label, warn) {
      return '<div class="stat' + (warn ? " warnstat" : "") + '"><b>' + esc(v) + "</b><span>" + esc(label) + "</span></div>";
    }
    var attn = out.concat(low);
    $("attentionList").innerHTML = attn.length
      ? attn.map(function (p) {
          return '<div class="attn-row"><span><b>' + esc(p.name) + "</b> \u00b7 " + esc(p.category) + '</span><span style="font-weight:800;color:' + (p.stock <= 0 ? "var(--danger)" : "var(--clay)") + '">' + (p.stock <= 0 ? "Out of stock" : "Only " + p.stock + " left") + "</span></div>";
        }).join("")
      : '<p class="muted">All stocked up. Nothing is out of stock or running low.</p>';
    var hasUpi = !!String(data.settings.upiId || "").trim();
    var checks = [
      [hasUpi, "Set your UPI ID in Settings & UPI (customers can\u2019t pay until this is done)"],
      [true, "Products added with prices & stock"],
      [!isDirty(), "Export & upload your latest changes (Export & upload tab) so customers see them"],
      [!!String(data.settings.whatsapp || "").trim(), "WhatsApp help number set (" + data.settings.whatsapp + ")"]
    ];
    $("checklist").innerHTML = checks.map(function (c) {
      return '<li class="' + (c[0] ? "done" : "") + '">' + (c[0] ? "\u2713 " : "") + esc(c[1]) + "</li>";
    }).join("");
  }

  /* -------- Products -------- */
  function renderProducts() {
    var q = ($("adminSearch").value || "").toLowerCase();
    var list = data.products.filter(function (p) {
      return !q || (p.name + " " + p.category).toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      $("productList").innerHTML = '<div class="cardbox"><p class="muted">No products match. Add your first product above.</p></div>';
      return;
    }
    $("productList").innerHTML = list.map(function (p) {
      var thumb = p.image
        ? '<img class="prow-img" src="' + esc(S.resolveImg(p.image)) + '" alt="" onerror="this.outerHTML=\'<span class=prow-img-fb>A</span>\'">'
        : '<span class="prow-img-fb">' + esc((p.name || "A").charAt(0)) + "</span>";
      var pills = (p.active === false ? '<span class="pill off">Hidden</span>' : '<span class="pill">Live</span>') +
        (p.stock <= 0 ? '<span class="pill off">Out of stock</span>' : p.stock <= 5 ? '<span class="pill low">Low stock</span>' : "");
      return '<div class="prow">' + thumb +
        '<div class="prow-info"><b>' + esc(p.name) + "</b>" + pills +
        "<span>" + esc(p.category) + " \u00b7 " + esc(p.unit || "") + (p.badge ? " \u00b7 " + esc(p.badge) : "") + "</span></div>" +
        '<div class="prow-meta"><b>' + money(p.price) + "</b>" + (p.mrp && p.mrp > p.price ? ' <s>' + money(p.mrp) + "</s>" : "") + "<br>" +
        '<span class="stockctl"><button type="button" data-stockdec="' + esc(p.id) + '" aria-label="Decrease stock">\u2212</button><output>' + p.stock + '</output><button type="button" data-stockinc="' + esc(p.id) + '" aria-label="Increase stock">+</button></span> in stock</div>' +
        '<div class="prow-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-edit="' + esc(p.id) + '">Edit</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-dup="' + esc(p.id) + '">Duplicate</button>' +
          '<button type="button" class="btn btn-danger-ghost btn-sm" data-del="' + esc(p.id) + '">Remove</button>' +
        "</div></div>";
    }).join("");
    document.querySelectorAll("[data-edit]").forEach(function (b) { b.addEventListener("click", function () { openProductForm(b.getAttribute("data-edit")); }); });
    document.querySelectorAll("[data-dup]").forEach(function (b) { b.addEventListener("click", function () { duplicateProduct(b.getAttribute("data-dup")); }); });
    document.querySelectorAll("[data-del]").forEach(function (b) { b.addEventListener("click", function () { deleteProduct(b.getAttribute("data-del")); }); });
    document.querySelectorAll("[data-stockinc]").forEach(function (b) { b.addEventListener("click", function () { bumpStock(b.getAttribute("data-stockinc"), 1); }); });
    document.querySelectorAll("[data-stockdec]").forEach(function (b) { b.addEventListener("click", function () { bumpStock(b.getAttribute("data-stockdec"), -1); }); });
  }
  function bumpStock(id, d) {
    var p = S.productById(data, id); if (!p) return;
    p.stock = Math.max(0, (p.stock || 0) + d);
    persist(p.name + ": stock now " + p.stock + ". Export & upload to update the live shop.");
    renderProducts(); renderDash();
  }
  function duplicateProduct(id) {
    var p = S.productById(data, id); if (!p) return;
    var copy = S.clone(p);
    copy.id = S.slugify(copy.name + " copy") + "-" + Date.now().toString(36);
    copy.name = copy.name + " (copy)"; copy.stock = 0; copy.active = false;
    data.products.push(copy);
    persist("Duplicated as a hidden draft \u2014 edit it, set stock, then export & upload.");
    renderProducts(); renderDash();
  }
  function deleteProduct(id) {
    var p = S.productById(data, id); if (!p) return;
    if (!confirm("Remove \u201c" + p.name + "\u201d from the shop?\n\nThis takes effect on the live site after you export & upload. You can re-add it any time.")) return;
    data.products = data.products.filter(function (x) { return x.id !== id; });
    persist(p.name + " removed. Export & upload to take it off the live shop.");
    renderProducts(); renderDash();
  }

  function openProductForm(id) {
    editingImageDataUrl = null; $("pf-file").value = "";
    $("productErr").hidden = true;
    var form = $("productForm");
    if (!id) {
      $("productFormTitle").textContent = "Add new product";
      ["id", "name", "category", "price", "mrp", "stock", "unit", "badge", "short", "description", "ingredients", "image"].forEach(function (k) { $("pf-" + k).value = ""; });
      $("pf-active").checked = true;
    } else {
      var p = S.productById(data, id); if (!p) return;
      $("productFormTitle").textContent = "Edit: " + p.name;
      $("pf-id").value = p.id; $("pf-name").value = p.name || ""; $("pf-category").value = p.category || "";
      $("pf-price").value = p.price; $("pf-mrp").value = p.mrp || ""; $("pf-stock").value = p.stock;
      $("pf-unit").value = p.unit || ""; $("pf-badge").value = p.badge || "";
      $("pf-short").value = p.short || ""; $("pf-description").value = p.description || "";
      $("pf-ingredients").value = p.ingredients || "";
      /* Long data-URL photos don\u2019t belong in the URL box; keep them untouched. */
      $("pf-image").value = (p.image && !String(p.image).startsWith("data:")) ? p.image : "";
      if (p.image && String(p.image).startsWith("data:")) $("fileNote").textContent = "This product currently uses an uploaded photo. Upload a new file to replace it, or leave the file empty to keep it.";
      else $("fileNote").textContent = "Uploads are resized & compressed automatically. Leave blank to show a letter tile instead.";
      $("pf-active").checked = p.active !== false;
    }
    form.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    $("pf-name").focus();
  }
  $("newProductBtn").addEventListener("click", function () { openProductForm(null); });
  $("cancelProduct").addEventListener("click", function () { $("productForm").hidden = true; });
  $("adminSearch").addEventListener("input", renderProducts);

  /* Resize an uploaded photo so it stays light enough to publish to GitHub. */
  $("pf-file").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) { editingImageDataUrl = null; return; }
    var img = new Image();
    img.onload = function () {
      var max = 900, scale = Math.min(1, max / Math.max(img.width, img.height));
      var c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      editingImageDataUrl = c.toDataURL("image/jpeg", 0.82);
      $("fileNote").textContent = "Photo ready (" + Math.round(editingImageDataUrl.length / 1024) + " KB after compression). Save the product to use it.";
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  });

  $("productForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = $("pf-name").value.trim(), price = Number($("pf-price").value), stock = Number($("pf-stock").value);
    var err = $("productErr");
    function fail(m) { err.textContent = m; err.hidden = false; }
    if (!name) return fail("Please enter a product name.");
    if (!(price > 0)) return fail("Enter a selling price above \u20B90.");
    if (!(stock >= 0) || isNaN(stock)) return fail("Enter stock quantity (0 if sold out).");
    var id = $("pf-id").value;
    var existing = id ? S.productById(data, id) : null;
    var mrp = Number($("pf-mrp").value) || 0;
    if (mrp && mrp < price) return fail("MRP must be at least the selling price (leave MRP blank if none).");
    var image;
    if (editingImageDataUrl) image = editingImageDataUrl;
    else if ($("pf-image").value.trim()) image = $("pf-image").value.trim();
    else if (existing && existing.image && String(existing.image).startsWith("data:")) image = existing.image;
    else image = "";
    var obj = {
      name: name, category: $("pf-category").value.trim() || "General",
      price: Math.round(price), mrp: Math.round(mrp), stock: Math.round(stock),
      unit: $("pf-unit").value.trim(), badge: $("pf-badge").value.trim(),
      short: $("pf-short").value.trim(), description: $("pf-description").value.trim(),
      ingredients: $("pf-ingredients").value.trim(), image: image,
      active: $("pf-active").checked
    };
    if (existing) {
      Object.assign(existing, obj);
      persist("\u201c" + name + "\u201d updated. Export & upload to make it live.");
    } else {
      obj.id = S.slugify(name) + "-" + Date.now().toString(36);
      data.products.push(obj);
      persist("\u201c" + name + "\u201d added. Export & upload to put it on the live shop.");
    }
    $("productForm").hidden = true;
    renderProducts(); renderDash();
  });

  /* -------- Settings -------- */
  function fillSettings() {
    var s = data.settings;
    $("st-upiId").value = s.upiId || ""; $("st-upiName").value = s.upiName || "";
    $("st-whatsapp").value = s.whatsapp || ""; $("st-email").value = s.email || "";
    $("st-shippingFee").value = s.shippingFee; $("st-freeOver").value = s.freeShippingOver;
    $("st-businessName").value = s.businessName || ""; $("st-tagline").value = s.tagline || "";
    $("st-announcement").value = s.announcement || "";
    $("st-showAnnouncement").checked = s.showAnnouncement !== false;
  }
  $("settingsForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var s = data.settings;
    s.upiId = $("st-upiId").value.trim(); s.upiName = $("st-upiName").value.trim() || "AURA TULA";
    s.whatsapp = $("st-whatsapp").value.replace(/\D/g, "") || s.whatsapp;
    s.email = $("st-email").value.trim();
    s.shippingFee = Math.max(0, Math.round(Number($("st-shippingFee").value) || 0));
    s.freeShippingOver = Math.max(0, Math.round(Number($("st-freeOver").value) || 0));
    s.businessName = $("st-businessName").value.trim() || "AURA TULA";
    s.tagline = $("st-tagline").value.trim();
    s.announcement = $("st-announcement").value.trim();
    s.showAnnouncement = $("st-showAnnouncement").checked;
    persist(s.upiId ? "Settings saved \u2014 UPI ID active in this browser. Export & upload to make it live." : "Settings saved (UPI ID still blank \u2014 customers can\u2019t pay online yet).");
  });
  $("passwordForm").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var a = $("pw-new").value, b = $("pw-confirm").value, err = $("pwErr");
    err.hidden = true;
    if (a.length < 6) { err.textContent = "New password must be at least 6 characters."; err.hidden = false; return; }
    if (a !== b) { err.textContent = "Passwords do not match."; err.hidden = false; return; }
    data.settings.adminHash = await S.sha256(a);
    sessionStorage.setItem(SESSION_KEY, data.settings.adminHash);
    persist("Password changed in this browser. Export & upload so the new password works everywhere.");
    $("pw-new").value = $("pw-confirm").value = "";
  });

  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/javascript" }));
    a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 800);
  }
  $("dlJs").addEventListener("click", function () {
    download("store-data.js", S.serializeDataFile(data));
    toast("Downloaded. Replace assets/store-data.js in your repo and commit it.");
  });
  $("dlJson").addEventListener("click", function () {
    download("aura-tula-backup.json", JSON.stringify(data, null, 2), "application/json");
    toast("Backup downloaded.");
  });
  $("importFile").addEventListener("change", function () {
    var f = this.files && this.files[0]; if (!f) return;
    f.text().then(function (txt) {
      try {
        var parsed = JSON.parse(txt);
        if (!parsed.settings || !Array.isArray(parsed.products)) throw new Error("badfile");
        data = parsed;
        sessionStorage.setItem(SESSION_KEY, data.settings.adminHash || SESSION_KEY);
        persist("Backup imported in this browser. Export & upload to make it live.");
        fillSettings(); renderProducts(); renderDash();
      } catch (e) { toast("That file isn\u2019t a valid Aura Tula backup."); }
    });
    this.value = "";
  });
  $("resetBtn").addEventListener("click", function () {
    if (!confirm("Reset the shop in this browser back to the original sample products?\n\nYour current edits stay here until you export & upload \u2014 download a backup first if you want to keep them.")) return;
    data = S.resetData();
    sessionStorage.setItem(SESSION_KEY, data.settings.adminHash);
    fillSettings(); persist("Reset to original products in this browser. Export & upload to apply everywhere.");
    renderProducts(); renderDash();
  });

  /* -------- Orders (this device only) -------- */
  function renderOrders() {
    var orders = S.loadOrders();
    $("ordersList").innerHTML = orders.length
      ? orders.map(function (o) {
          var pnote = o.paymentNote || S.paymentNote(o);
          return '<div class="order-card"><div class="oh"><b>' + esc(o.id) + '</b><span>' + esc(new Date(o.placedAt).toLocaleString("en-IN")) + ' \u00b7 <b>' + money(o.total) + "</b></span></div>" +
            o.lines.map(function (l) { return "<div>\u2022 " + esc(l.name) + " \u00d7 " + l.qty + " \u2014 " + money(l.lineTotal) + "</div>"; }).join("") +
            '<p class="muted" style="margin-top:8px"><b>Payment note:</b> ' + esc(pnote) + "<br>" + esc(o.customer.name) + " \u00b7 " + esc(o.customer.phone) + "<br>" + esc(o.customer.address) + ", " + esc(o.customer.city) + ", " + esc(o.customer.state) + " \u2014 " + esc(o.customer.pin) + (o.paymentRef ? "<br>UPI ref: " + esc(o.paymentRef) : "") + "</p></div>";
        }).join("")
      : '<div class="cardbox"><p class="muted">No orders have been placed from this browser yet. Real orders are matched from the payment note (order number + items + amount) in your UPI app\u2019s payment history \u2014 use that as the source of truth, then adjust stock here.</p></div>';
  }

  function renderAll() {
    $("dirtyAlert").hidden = !isDirty();
    renderDash(); renderProducts(); renderOrders();
  }

  if (unlocked()) showPanel(); else showLogin();
})();
