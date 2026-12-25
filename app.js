/* Sweet Cravings - site logic. You do NOT need to edit this file. */
(function () {
  'use strict';
  var S = window.SHOP, CATS = [], CAKES = [];
  var CART_KEY = 'sweetCravingsCart_gh2', cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); if (!Array.isArray(cart)) cart = []; } catch (e) { cart = []; }

  var WA_ICON = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/></svg>';
  var PH = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dfe3"/><stop offset="1" stop-color="#e3b7c1"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="200" y="215" font-size="90" text-anchor="middle">&#127874;</text></svg>');

  var FB_URL = S.facebook || 'https://www.facebook.com/profile.php?id=61596563594958';
  var CAKE_ART = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe9ec"/><stop offset="1" stop-color="#ecc3cc"/></linearGradient></defs>' +
    '<rect width="400" height="400" fill="url(#b)"/><ellipse cx="200" cy="338" rx="135" ry="14" fill="#b76e79" opacity=".28"/>' +
    '<rect x="92" y="236" width="216" height="96" rx="14" fill="#fffaf5" stroke="#e9c3cb" stroke-width="3"/><rect x="92" y="236" width="216" height="28" rx="14" fill="#e9a9bb"/>' +
    '<g fill="#e9a9bb"><circle cx="112" cy="264" r="11"/><circle cx="150" cy="268" r="13"/><circle cx="192" cy="265" r="11"/><circle cx="232" cy="269" r="13"/><circle cx="272" cy="264" r="11"/></g>' +
    '<rect x="132" y="170" width="136" height="68" rx="12" fill="#fffaf5" stroke="#e9c3cb" stroke-width="3"/><rect x="132" y="170" width="136" height="24" rx="12" fill="#c98a9d"/>' +
    '<g fill="#c98a9d"><circle cx="150" cy="194" r="9"/><circle cx="186" cy="197" r="10"/><circle cx="222" cy="195" r="9"/><circle cx="252" cy="197" r="9"/></g>' +
    '<g fill="#c5a572"><rect x="176" y="128" width="8" height="42" rx="3"/><rect x="196" y="122" width="8" height="48" rx="3"/><rect x="216" y="128" width="8" height="42" rx="3"/></g>' +
    '<g fill="#f5b942"><ellipse cx="180" cy="120" rx="6" ry="10"/><ellipse cx="200" cy="114" rx="6" ry="10"/><ellipse cx="220" cy="120" rx="6" ry="10"/></g></svg>');
  var _sb = null;
  function client() {
    if (_sb) return _sb;
    if (!S.supabaseUrl || /YOUR_/.test(S.supabaseUrl) || !window.supabase) return null;
    _sb = window.supabase.createClient(S.supabaseUrl, S.supabaseKey); return _sb;
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return S.currency + ' ' + Number(n || 0).toLocaleString('en-US'); }
  function priceText(p) { return p > 0 ? money(p) : 'Price on request'; }
  function waLink(t) { return 'https://wa.me/' + S.whatsapp + '?text=' + encodeURIComponent(t); }
  function cakeHref(c) { return 'cake.html?id=' + encodeURIComponent(c.id); }
  function cakeUrl(c) { return new URL(cakeHref(c), location.href).href; }
  function catHref(key) { return 'index.html?cat=' + encodeURIComponent(key) + '#cakes'; }
  function cats(c) { return [].concat(c.category || []); }
  function catName(key) { var m = CATS.filter(function (x) { return x.key === key; })[0]; return m ? m.name : key; }
  function byId(id) { return CAKES.filter(function (c) { return c.id === id; })[0]; }
  function cover(c) { return (c.images && c.images[0]) || ''; }
  function param(n) { return new URLSearchParams(location.search).get(n) || ''; }
  function sizesOf(c) { return c.sizes || []; }
  function hasOptions(c) { return sizesOf(c).length > 0 || (c.extras || []).length > 0; }
  function priceLabel(c) {
    var s = sizesOf(c);
    if (s.length) { var m = Math.min.apply(null, s.map(function (x) { return x.price || 0; })); return m > 0 ? 'From ' + money(m) : 'Price on request'; }
    return priceText(c.price);
  }
  function toast(msg) { var t = $('scToast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2000); }

  /* photo that fails to load -> pink placeholder */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && !t.getAttribute('data-fb')) { t.setAttribute('data-fb', '1'); t.src = PH; }
  }, true);

  /* ---------- generic smooth slider ---------- */
  function slider(frame, slides, o) {
    o = o || {}; var n = slides.length; if (!n) return;
    function sl(h) { return '<div class="sl-slide">' + h + '</div>'; }
    frame.innerHTML = '<div class="sl-track">' + slides.map(sl).join('') + (n > 1 ? sl(slides[0]) : '') + '</div>' +
      (o.dots && n > 1 ? '<div class="sl-dots">' + slides.map(function (x, k) { return '<button type="button" aria-label="Slide ' + (k + 1) + '" data-k="' + k + '"></button>'; }).join('') + '</div>' : '');
    if (n < 2) return;
    var track = frame.firstChild, dots = frame.querySelectorAll('.sl-dots button'), i = 0, timer = null, speed = o.speed || 600;
    function mark() { dots.forEach(function (d, k) { d.classList.toggle('on', k === i % n); }); }
    function snap() { track.style.transition = 'none'; i = 0; track.style.transform = 'translateX(0)'; void track.offsetWidth; }
    function go(to) {
      if (i >= n) snap();
      i = to; track.style.transition = 'transform ' + speed + 'ms cubic-bezier(.65,0,.35,1)'; track.style.transform = 'translateX(-' + (i * 100) + '%)'; mark();
    }
    track.addEventListener('transitionend', function (e) { if (e.target === track && i >= n) { snap(); mark(); } });
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function play() { stop(); timer = setInterval(function () { if (!document.hidden) go(i + 1); }, o.interval || 2000); }
    frame.addEventListener('mouseenter', stop); frame.addEventListener('mouseleave', play);
    var db = frame.querySelector('.sl-dots');
    if (db) db.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) { go(Number(b.getAttribute('data-k'))); play(); } });
    mark(); setTimeout(play, o.delay || 0);
  }

  /* ---------- shared layout ---------- */
  function layout() {
    $('siteTop').innerHTML =
      '<div class="announce">FRESHLY BAKED WITH LOVE &#183; <b>ORDER ON WHATSAPP</b> &#183; <span class="sc-phone"></span></div>' +
      '<header class="header"><div class="wrap head-inner">' +
      '<button aria-label="Open menu" class="menu-btn" id="menuBtn" type="button">&#9776;</button>' +
      '<a class="brand" href="index.html">Sweet <em>Cravings</em><small>Artisan Cakes &amp; Desserts</small></a>' +
      '<nav class="nav" id="mainNav"><a href="index.html">Home</a><a href="index.html#categories">Categories</a><a href="index.html#cakes">Our Cakes</a><a href="index.html#story">Our Story</a><a href="index.html#order">How to Order</a><a href="#contact">Contact</a></nav>' +
      '<button class="cart-pill" data-act="openCart" type="button"><svg class="ic" viewBox="0 0 24 24"><path d="M6 7h12l1 13H5L6 7zm3 0a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span>Cart</span> <b id="cartCount">0</b></button>' +
      '</div></header>';

    $('siteBottom').innerHTML =
      '<footer class="footer" id="contact"><div class="wrap"><div class="footer-grid">' +
      '<div><div class="brand">Sweet <em>Cravings</em><small>Artisan Cakes &amp; Desserts</small></div><p style="margin-top:18px">Made with love, baked with passion. A little sweetness for every occasion.</p></div>' +
      '<div><h4>Explore</h4><ul><li><a href="index.html#categories">Categories</a></li><li><a href="index.html#cakes">Our Cakes</a></li><li><a href="index.html#story">Our Story</a></li><li><a href="index.html#order">How to Order</a></li></ul></div>' +
      '<div><h4>Contact</h4><ul><li>WhatsApp: <a class="sc-phone" data-wa="hello" href="#" rel="noopener" target="_blank"></a></li><li>Call: <a class="sc-phone" data-tel="1" href="#"></a></li><li>Facebook: <a href="' + FB_URL + '" rel="noopener" target="_blank">Visit our page</a></li></ul></div>' +
      '</div><div class="copy">&#169; <span id="year"></span> SWEET CRAVINGS. ALL RIGHTS RESERVED.</div></div></footer>' +
      '<a aria-label="Chat on WhatsApp" class="wa-float" data-wa="hello" href="#" rel="noopener" target="_blank"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/></svg></a>' +
      '<div class="cart-overlay" id="cartOverlay" data-act="closeCart"></div>' +
      '<aside aria-label="Shopping cart" aria-modal="true" class="cart-drawer" id="cartDrawer" role="dialog">' +
      '<div class="cart-head"><h2>Your Cart</h2><button aria-label="Close cart" class="close-cart" data-act="closeCart" type="button">&#215;</button></div>' +
      '<div class="cart-scroll" id="cartItems"></div>' +
      '<div class="cart-foot"><div class="total-line"><span>Total</span><b id="cartTotal">0</b></div>' +
      '<div class="form-grid">' +
      '<div><label for="customerName">Your name</label><input class="pd-input" id="customerName" placeholder="Full name"></div>' +
      '<div><label for="customerPhone">Phone</label><input class="pd-input" id="customerPhone" placeholder="01XXXXXXXXX" type="tel"></div>' +
      '<div class="full"><label for="customerAddress">Delivery address</label><input class="pd-input" id="customerAddress" placeholder="House, road, area"></div>' +
      '<div><label for="customerDate">Delivery date</label><input class="pd-input" id="customerDate" type="date"></div>' +
      '<div><label for="customerNote">Note (optional)</label><input class="pd-input" id="customerNote" placeholder="Message on cake..."></div>' +
      '</div><button class="btn btn-wa btn-block" data-act="checkout" style="margin-top:14px" type="button">' + WA_ICON + 'Checkout on WhatsApp</button>' +
      '<p class="cart-note">Your order opens in WhatsApp. Please press Send to place it. Delivery charges, if any, are confirmed separately.</p></div></aside>' +
      '<div class="toast" id="scToast"></div>';

    document.querySelectorAll('.sc-phone').forEach(function (n) { n.textContent = S.phone; });
    document.querySelectorAll('[data-tel]').forEach(function (n) { n.href = 'tel:+' + S.whatsapp; });
    document.querySelectorAll('[data-wa]').forEach(function (n) {
      var t = n.getAttribute('data-wa') === 'custom'
        ? 'Hello ' + S.name + '! I would like to order a custom cake.\n\nOccasion: \nSize / pounds: \nFlavour: \nDelivery date: \nDesign idea: '
        : 'Hello ' + S.name + '! I would like to know more about your cakes.';
      n.href = waLink(t);
    });
    $('year').textContent = new Date().getFullYear();
  }

  /* ---------- home page ---------- */
  function cardHtml(c) {
    var first = cats(c)[0];
    var actions = hasOptions(c)
      ? '<div class="actions"><a class="add-btn opt-btn" href="' + cakeHref(c) + '">Choose size &amp; order</a></div>'
      : '<div class="actions"><button class="add-btn" data-act="add" data-id="' + esc(c.id) + '" type="button">Add to cart</button>' +
        '<button class="wa-mini" data-act="quick" data-id="' + esc(c.id) + '" type="button">' + WA_ICON + 'Order</button></div>';
    return '<article class="product-card">' +
      '<a class="product-photo" href="' + cakeHref(c) + '"><img loading="lazy" alt="' + esc(c.name) + '" src="' + esc(cover(c)) + '"><span class="badge">' + esc(first ? catName(first) : 'Freshly baked') + '</span></a>' +
      '<div class="product-info"><h3><a href="' + cakeHref(c) + '">' + esc(c.name) + '</a></h3>' +
      '<p>' + esc(c.description || 'Freshly baked and finished with love.') + '</p>' +
      '<div class="product-bottom"><div class="price">' + priceLabel(c) + '</div>' + actions + '</div></div></article>';
  }
  function soonHtml(name) {
    var wa = waLink('Hello ' + S.name + '! I would like to order a customized cake.' + (name ? '\n\nCategory: ' + name : '') + '\n\nOccasion: \nSize / pounds: \nFlavour: \nDelivery date: \nDesign idea: ');
    return '<div class="soon"><div class="soon-art"><img alt="Customized cake" src="' + CAKE_ART + '"></div><div class="soon-text">' +
      '<span class="eyebrow">Coming soon</span><h3>' + (name ? esc(name) + ' are on their way' : 'Our cakes are on their way') + '</h3>' +
      '<p>We are preparing something special for this collection. Stay tuned with us and check back soon. New cakes appear here as soon as they are ready.</p>' +
      '<p>Meanwhile, we would love to bake a <b>customized cake</b> just for you. Tell us your idea and we will make it real.</p>' +
      '<div class="soon-btns"><a class="btn btn-wa" href="' + wa + '" rel="noopener" target="_blank">' + WA_ICON + 'Order a customized cake</a><a class="btn btn-ghost" href="index.html#categories">Other categories</a></div></div></div>';
  }
  function cakesOf(key) { return CAKES.filter(function (c) { return cats(c).indexOf(key) !== -1; }); }

  function banner() {
    var box = $('catBanner'); if (!box) return;
    if (!CATS.length) { box.style.display = 'none'; return; }
    var seq = [];
    /* round 1: every category with its own thumbnail (a new category shows up straight away) */
    CATS.forEach(function (c) {
      var cakes = cakesOf(c.key);
      seq.push({ cat: c, img: c.img || (cakes[0] ? cover(cakes[0]) : '') || CAKE_ART, line: cakes.length ? 'Explore the collection' : 'Coming soon &middot; customized cakes available' });
    });
    /* then the cakes inside each category, when there is room */
    for (var r = 0; r < 3; r++) CATS.forEach(function (c) {
      var cakes = cakesOf(c.key), k = r + (c.img ? 0 : 1);
      if (cakes[k]) seq.push({ cat: c, img: cover(cakes[k]) || CAKE_ART, line: esc(cakes[k].name) + ' &middot; ' + esc(priceLabel(cakes[k])) });
    });
    seq = seq.slice(0, 24);
    var slides = seq.map(function (x) {
      return '<a class="bn-slide" href="' + catHref(x.cat.key) + '"><div class="bn-text"><span class="eyebrow">Shop by category</span><b>' + esc(x.cat.name) + '</b>' +
        '<p>' + x.line + '</p><span class="bn-go">Explore &rarr;</span></div>' +
        '<div class="bn-photo"><img alt="' + esc(x.cat.name) + '" src="' + esc(x.img) + '"></div></a>';
    });
    box.style.display = 'block';
    slider($('bnFrame'), slides, { interval: 1000, speed: 450, dots: seq.length <= 12 });
  }

  function home() {
    var cur = param('cat');
    var grid = $('catGrid');
    if (!CATS.length) { $('categories').style.display = 'none'; }
    else {
      grid.innerHTML = CATS.map(function (c) {
        return '<a class="cat-card" href="' + catHref(c.key) + '"><div class="cat-media"></div><span>' + esc(c.name) + '<small>' + (cakesOf(c.key).length ? 'Explore' : 'Coming soon') + '</small></span></a>';
      }).join('');
      grid.querySelectorAll('.cat-card').forEach(function (card, idx) {
        var c = CATS[idx], slides = [];
        if (c.img) slides.push('<img alt="' + esc(c.name) + '" src="' + esc(c.img) + '">');
        cakesOf(c.key).slice(0, 6).forEach(function (k) { if (cover(k)) slides.push('<img alt="' + esc(k.name) + '" src="' + esc(cover(k)) + '">'); });
        var media = card.querySelector('.cat-media');
        if (!slides.length) { media.remove(); return; }
        slider(media, slides, { interval: 2200, speed: 700, delay: 600 + Math.round(Math.random() * 1600) });
      });
    }

    $('catTabs').innerHTML = CATS.length
      ? '<a href="index.html#cakes" class="' + (cur ? '' : 'on') + '">All</a>' + CATS.map(function (c) {
        return '<a href="' + catHref(c.key) + '" class="' + (c.key === cur ? 'on' : '') + '">' + esc(c.name) + '</a>';
      }).join('') : '';
    if (cur) $('cakesTitle').textContent = catName(cur);

    var list = CAKES.filter(function (c) { return !cur || cats(c).indexOf(cur) !== -1; });
    $('grid').innerHTML = list.length ? list.map(cardHtml).join('') : soonHtml(cur ? catName(cur) : '');
  }

  /* ---------- hero photo slider (all cake photos) ---------- */
  function heroSlider() {
    var frame = $('heroSlider'); if (!frame) return;
    var items = [];
    CAKES.forEach(function (c) { (c.images || []).forEach(function (u, i) { if (u) items.push({ src: u, id: c.id, name: c.name, cover: i === 0 }); }); });
    items = items.filter(function (x) { return x.cover; }).concat(items.filter(function (x) { return !x.cover; })).slice(0, 10);
    if (!items.length) return;
    function slide(x) { return '<a class="hero-slide" href="' + cakeHref({ id: x.id }) + '"><img alt="' + esc(x.name) + '" src="' + esc(x.src) + '"><span>' + esc(x.name) + '</span></a>'; }
    var n = items.length;
    frame.innerHTML = '<div class="hero-track" id="heroTrack">' + items.map(slide).join('') + (n > 1 ? slide(items[0]) : '') + '</div>' +
      (n > 1 ? '<div class="hero-dots">' + items.map(function (x, k) { return '<button type="button" aria-label="Photo ' + (k + 1) + '" data-k="' + k + '"></button>'; }).join('') + '</div>' : '');
    if (n < 2) return;
    var track = $('heroTrack'), dots = frame.querySelectorAll('.hero-dots button'), i = 0, timer = null;
    function mark() { dots.forEach(function (d, k) { d.classList.toggle('on', k === i % n); }); }
    function snap() { track.style.transition = 'none'; i = 0; track.style.transform = 'translateX(0)'; void track.offsetWidth; }
    function go(to) { if (i >= n) snap(); i = to; track.style.transition = 'transform .6s cubic-bezier(.65,0,.35,1)'; track.style.transform = 'translateX(-' + (i * 100) + '%)'; mark(); }
    track.addEventListener('transitionend', function (e) { if (e.target === track && i >= n) { snap(); mark(); } });
    function play() { stop(); timer = setInterval(function () { if (!document.hidden) go(i + 1); }, 2100); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    frame.addEventListener('mouseenter', stop); frame.addEventListener('mouseleave', play);
    frame.querySelector('.hero-dots').addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) { go(Number(b.getAttribute('data-k'))); play(); } });
    var sx = null;
    frame.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; stop(); }, { passive: true });
    frame.addEventListener('touchend', function (e) { if (sx !== null) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(dx < 0 ? Math.min(i + 1, n) : Math.max(i - 1, 0)); sx = null; } play(); });
    mark(); play();
  }

  /* ---------- single cake page ---------- */
  var pdq = 1, current = null, sel = { size: 0, extras: {} };
  function selection(c) {
    var sizes = sizesOf(c), sz = sizes.length ? sizes[sel.size] || sizes[0] : null;
    var ex = (c.extras || []).filter(function (e) { return sel.extras[e.name]; });
    var unit = (sz ? sz.price : c.price || 0) + ex.reduce(function (s, e) { return s + (e.price || 0); }, 0);
    return { size: sz ? sz.label : '', extras: ex, unit: unit };
  }
  function buildItem(c, qty, msg) {
    var s = selection(c);
    return { id: c.id, title: c.name, price: s.unit, size: s.size, extras: s.extras.map(function (e) { return { name: e.name, price: e.price || 0 }; }), url: cakeUrl(c), image: cover(c), qty: qty, msg: msg || '' };
  }
  function plainItem(c, qty) { return { id: c.id, title: c.name, price: c.price || 0, size: '', extras: [], url: cakeUrl(c), image: cover(c), qty: qty || 1, msg: '' }; }
  function updatePrice() {
    if (!current) return;
    var s = selection(current), q = $('pdQty'); if (q) q.textContent = pdq;
    var p = $('pdPrice'); if (p) p.textContent = priceText(s.unit);
    var t = $('pdTotal'); if (t) t.textContent = pdq > 1 && s.unit > 0 ? 'Total for ' + pdq + ': ' + money(s.unit * pdq) : '';
  }
  function cakePage() {
    var c = current = byId(param('id'));
    var box = $('cakePage');
    if (!c) { box.innerHTML = '<div class="notfound"><h1>Cake not found</h1><p>This cake may have been removed.</p><a class="btn" href="index.html#cakes">See all cakes</a></div>'; return; }
    document.title = c.name + ' | ' + S.name;
    var imgs = (c.images && c.images.length) ? c.images : [''];
    var desc = String(c.description || '').split(/\n+/).map(function (p) { return '<p class="pd-desc">' + esc(p) + '</p>'; }).join('');
    var meta = (c.details || []).map(function (d) {
      var i = d.indexOf(':');
      return '<li>' + (i > 0 ? '<b>' + esc(d.slice(0, i)) + ':</b>' + esc(d.slice(i + 1)) : esc(d)) + '</li>';
    }).join('');
    var sizes = sizesOf(c), ex = c.extras || [];
    var opts =
      (sizes.length ? '<span class="pd-field">Choose size</span><div class="opt-pills">' + sizes.map(function (s, i) {
        return '<button type="button" class="opt' + (i === 0 ? ' on' : '') + '" data-act="size" data-i="' + i + '">' + esc(s.label) + '<small>' + esc(priceText(s.price)) + '</small></button>';
      }).join('') + '</div>' : '') +
      (ex.length ? '<span class="pd-field">Add extras (optional)</span><div class="opt-extras">' + ex.map(function (e) {
        return '<label class="adm-check"><input type="checkbox" data-act="extra" data-name="' + esc(e.name) + '"> ' + esc(e.name) + ' <b>+' + money(e.price) + '</b></label>';
      }).join('') + '</div>' : '');
    sel = { size: 0, extras: {} }; pdq = 1;
    box.innerHTML =
      '<a class="back-link" href="index.html#cakes">&#8592; All cakes</a>' +
      '<div class="pd"><div><div class="gal-main"><img id="galMain" alt="' + esc(c.name) + '" src="' + esc(imgs[0]) + '"></div>' +
      (imgs.length > 1 ? '<div class="gal-thumbs">' + imgs.map(function (s, i) { return '<img class="' + (i ? '' : 'on') + '" data-act="thumb" data-src="' + esc(s) + '" alt="" src="' + esc(s) + '">'; }).join('') + '</div>' : '') + '</div>' +
      '<aside class="pd-panel"><div class="eyebrow">' + esc(cats(c).map(catName).join(' / ') || 'Sweet Cravings Signature') + '</div>' +
      '<h1 class="pd-title">' + esc(c.name) + '</h1><div class="pd-price" id="pdPrice"></div><div class="pd-total" id="pdTotal"></div>' + desc +
      (meta ? '<ul class="pd-meta">' + meta + '</ul>' : '') + opts +
      '<span class="pd-field">Quantity</span><div class="stepper"><button data-act="qty-" type="button">&#8722;</button><b id="pdQty">1</b><button data-act="qty+" type="button">+</button></div>' +
      '<label class="pd-field" for="pdMsg">Message on cake (optional)</label><input class="pd-input" id="pdMsg" placeholder="e.g. Happy Birthday Rina!">' +
      '<label class="pd-field" for="pdDate">Delivery date (optional)</label><input class="pd-input" id="pdDate" type="date">' +
      '<div class="pd-actions"><button class="btn btn-wa btn-block" data-act="orderNow" type="button">' + WA_ICON + 'Order on WhatsApp</button>' +
      '<button class="btn btn-ghost btn-block" data-act="pdAdd" type="button">Add to cart</button></div>' +
      '<div class="pd-trust"><span>Order confirmed personally on WhatsApp</span><span>Custom size and design on request</span><span>Baked fresh for your date</span></div></aside></div>';
    updatePrice();
  }

  /* ---------- cart ---------- */
  function save() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { } render(); }
  function addItem(it) {
    it.key = [it.id, it.size, it.extras.map(function (e) { return e.name; }).join('+'), it.msg].join('|');
    var f = cart.filter(function (x) { return x.key === it.key; })[0];
    if (f) f.qty += it.qty; else cart.push(it);
    save(); toast(it.title + ' added to cart');
  }
  function optText(x) {
    var p = [];
    if (x.size) p.push(esc(x.size));
    if (x.extras && x.extras.length) p.push('+ ' + esc(x.extras.map(function (e) { return e.name; }).join(', ')));
    if (x.msg) p.push('&quot;' + esc(x.msg) + '&quot;');
    return p.join(' &middot; ');
  }
  function render() {
    var count = cart.reduce(function (s, x) { return s + x.qty; }, 0);
    var cc = $('cartCount'); if (cc) cc.textContent = count;
    var total = cart.reduce(function (s, x) { return s + x.price * x.qty; }, 0);
    var tn = $('cartTotal'); if (tn) tn.textContent = money(total);
    var box = $('cartItems'); if (!box) return;
    if (!cart.length) { box.innerHTML = '<div class="empty-cart"><b>Your cart is empty</b>Your favourite cake will look lovely here.</div>'; return; }
    box.innerHTML = cart.map(function (x, i) {
      var o = optText(x);
      return '<div class="cart-item"><img src="' + esc(x.image) + '" alt=""><div><h4>' + esc(x.title) + '</h4><small>' + esc(priceText(x.price)) + ' each</small>' + (o ? '<small class="cart-opt">' + o + '</small>' : '') +
        '<div class="qty"><button type="button" data-act="minus" data-index="' + i + '">&minus;</button><b>' + x.qty + '</b><button type="button" data-act="plus" data-index="' + i + '">+</button><button class="remove" type="button" data-act="remove" data-index="' + i + '">Remove</button></div></div>' +
        '<div class="cart-sum">' + (x.price > 0 ? money(x.price * x.qty) : '') + '</div></div>';
    }).join('');
  }
  function openCart() { $('cartDrawer').classList.add('open'); $('cartOverlay').classList.add('open'); document.body.style.overflow = 'hidden'; }
  function closeCart() { $('cartDrawer').classList.remove('open'); $('cartOverlay').classList.remove('open'); document.body.style.overflow = ''; }

  function itemLines(x, n) {
    var l = [n + '. ' + x.title];
    if (x.size) l.push('Size: ' + x.size);
    if (x.extras && x.extras.length) l.push('Extras: ' + x.extras.map(function (e) { return e.name + (e.price > 0 ? ' (+' + money(e.price) + ')' : ''); }).join(', '));
    l.push('Quantity: ' + x.qty, 'Price: ' + priceText(x.price) + (x.qty > 1 ? ' each' : ''));
    if (x.price > 0 && x.qty > 1) l.push('Subtotal: ' + money(x.price * x.qty));
    if (x.msg) l.push('Message on cake: ' + x.msg);
    l.push('Cake link: ' + x.url, '');
    return l;
  }
  function single(it, date) {
    var lines = ['Hello ' + S.name + '! I would like to order this cake:', ''].concat(itemLines(it, 1));
    if (date) lines.push('Delivery date: ' + date);
    lines.push('Please confirm availability, size and delivery details. Thank you!');
    window.open(waLink(lines.join('\n')), '_blank');
  }
  function checkout() {
    if (!cart.length) { toast('Your cart is empty'); return; }
    var name = $('customerName').value.trim(), phone = $('customerPhone').value.trim(), address = $('customerAddress').value.trim(),
      date = $('customerDate').value, note = $('customerNote').value.trim();
    if (!name || !phone || !address) { alert('Please enter your name, phone number and delivery address.'); return; }
    var total = cart.reduce(function (s, x) { return s + x.price * x.qty; }, 0);
    var lines = ['Hello ' + S.name + '! I would like to place an order.', '', 'CUSTOMER', 'Name: ' + name, 'Phone: ' + phone, 'Address: ' + address];
    if (date) lines.push('Delivery date: ' + date);
    lines.push('', 'ORDER');
    cart.forEach(function (x, i) { lines = lines.concat(itemLines(x, i + 1)); });
    if (total > 0) lines.push('TOTAL: ' + money(total));
    if (note) lines.push('Note: ' + note);
    lines.push('', 'Please confirm availability and delivery details. Thank you!');
    window.open(waLink(lines.join('\n')), '_blank');
  }

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) { if (e.target.closest('#mainNav a')) $('mainNav').classList.remove('show'); return; }
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id'), c = id ? byId(id) : null;
    if (a === 'openCart') openCart();
    else if (a === 'closeCart') closeCart();
    else if (a === 'add' && c) addItem(plainItem(c, 1));
    else if (a === 'quick' && c) single(plainItem(c, 1), '');
    else if (a === 'checkout') checkout();
    else if (a === 'qty+' || a === 'qty-') { pdq = Math.max(1, pdq + (a === 'qty+' ? 1 : -1)); updatePrice(); }
    else if (a === 'size') {
      sel.size = Number(b.getAttribute('data-i'));
      document.querySelectorAll('.opt').forEach(function (o) { o.classList.remove('on'); }); b.classList.add('on'); updatePrice();
    }
    else if (a === 'extra') { sel.extras[b.getAttribute('data-name')] = b.checked; updatePrice(); }
    else if (a === 'pdAdd' && current) { addItem(buildItem(current, pdq, $('pdMsg').value.trim())); openCart(); }
    else if (a === 'orderNow' && current) single(buildItem(current, pdq, $('pdMsg').value.trim()), $('pdDate').value);
    else if (a === 'thumb') {
      $('galMain').src = b.getAttribute('data-src');
      document.querySelectorAll('.gal-thumbs img').forEach(function (i) { i.classList.remove('on'); });
      b.classList.add('on');
    } else if (a === 'plus' || a === 'minus' || a === 'remove') {
      var i = Number(b.getAttribute('data-index')); if (!cart[i]) return;
      if (a === 'plus') cart[i].qty++;
      if (a === 'minus') cart[i].qty--;
      if (a === 'remove' || cart[i].qty <= 0) cart.splice(i, 1);
      save();
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  /* ---------- load cakes from the database ---------- */
  function loadData() {
    if (!S.supabaseUrl || /YOUR_/.test(S.supabaseUrl)) return Promise.reject(new Error('notconfigured'));
    var sb = client();
    return Promise.all([
      sb.from('cakes').select('*').eq('published', true).order('created_at', { ascending: false }),
      sb.from('categories').select('*').order('created_at', { ascending: true }),
      sb.from('extras').select('*').order('created_at', { ascending: true })
    ]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (r[1].error) throw r[1].error;
      var extraList = r[2].error ? [] : (r[2].data || []);
      CAKES = (r[0].data || []).map(function (x) {
        var names = x.extras || [];
        return {
          id: x.id, name: x.name, price: x.price || 0, category: x.categories || [], images: x.images || [], description: x.description || '', details: x.details || [],
          sizes: Array.isArray(x.sizes) ? x.sizes.map(function (z) { return { label: String(z.label || ''), price: Number(z.price) || 0 }; }).filter(function (z) { return z.label; }) : [],
          extras: extraList.filter(function (e) { return names.indexOf(e.name) !== -1; }).map(function (e) { return { name: e.name, price: e.price || 0 }; })
        };
      });
      CATS = (r[1].data || []).map(function (x) { return { key: x.name, name: x.name, img: x.img || '' }; });
    });
  }
  function showError(err) {
    var msg = err && err.message === 'notconfigured'
      ? '<b>Shop is being set up</b>Please check back soon.'
      : '<b>Could not load cakes</b>Please refresh the page.';
    var html = '<div class="empty-state">' + msg + '</div>';
    if ($('grid')) $('grid').innerHTML = html;
    if ($('cakePage')) $('cakePage').innerHTML = html;
    if ($('categories')) $('categories').style.display = 'none';
  }

  /* ---------- start ---------- */
  layout();
  $('menuBtn').addEventListener('click', function () { $('mainNav').classList.toggle('show'); });
  render();
  var isCake = document.body.getAttribute('data-page') === 'cake';
  if ($('grid')) $('grid').innerHTML = '<div class="empty-state">Loading cakes...</div>';
  if ($('cakePage')) $('cakePage').innerHTML = '<div class="empty-state">Loading...</div>';
  loadData().then(function () { if (isCake) cakePage(); else { banner(); home(); heroSlider(); } }).catch(showError);
})();
