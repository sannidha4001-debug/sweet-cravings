/* Sweet Cravings - site logic. You do NOT need to edit this file. Edit data.js instead. */
(function () {
  'use strict';
  var S = window.SHOP, CATS = [], CAKES = [];
  var CART_KEY = 'sweetCravingsCart_gh1', cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); if (!Array.isArray(cart)) cart = []; } catch (e) { cart = []; }

  var WA_ICON = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/></svg>';
  var PH = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dfe3"/><stop offset="1" stop-color="#e3b7c1"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="200" y="215" font-size="90" text-anchor="middle">&#127874;</text></svg>');

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return S.currency + ' ' + Number(n || 0).toLocaleString('en-US'); }
  function priceText(p) { return p > 0 ? money(p) : 'Price on request'; }
  function waLink(t) { return 'https://wa.me/' + S.whatsapp + '?text=' + encodeURIComponent(t); }
  function cakeHref(c) { return 'cake.html?id=' + encodeURIComponent(c.id); }
  function cakeUrl(c) { return new URL(cakeHref(c), location.href).href; }
  function cats(c) { return [].concat(c.category || []); }
  function catName(key) { var m = CATS.filter(function (x) { return x.key === key; })[0]; return m ? m.name : key; }
  function byId(id) { return CAKES.filter(function (c) { return c.id === id; })[0]; }
  function cover(c) { return (c.images && c.images[0]) || ''; }
  function param(n) { return new URLSearchParams(location.search).get(n) || ''; }
  function toast(msg) { var t = $('scToast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2000); }

  /* photo that fails to load -> pink placeholder */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && !t.getAttribute('data-fb')) { t.setAttribute('data-fb', '1'); t.src = PH; }
  }, true);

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
      '<div><h4>Contact</h4><ul><li>WhatsApp: <a class="sc-phone" data-wa="hello" href="#" rel="noopener" target="_blank"></a></li><li>Call: <a class="sc-phone" data-tel="1" href="#"></a></li></ul></div>' +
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
    return '<article class="product-card">' +
      '<a class="product-photo" href="' + cakeHref(c) + '"><img loading="lazy" alt="' + esc(c.name) + '" src="' + esc(cover(c)) + '"><span class="badge">' + esc(first ? catName(first) : 'Freshly baked') + '</span></a>' +
      '<div class="product-info"><h3><a href="' + cakeHref(c) + '">' + esc(c.name) + '</a></h3>' +
      '<p>' + esc(c.description || 'Freshly baked and finished with love.') + '</p>' +
      '<div class="product-bottom"><div class="price">' + priceText(c.price) + '</div>' +
      '<div class="actions"><button class="add-btn" data-act="add" data-id="' + esc(c.id) + '" type="button">Add to cart</button>' +
      '<button class="wa-mini" data-act="quick" data-id="' + esc(c.id) + '" type="button">' + WA_ICON + 'Order</button></div></div></div></article>';
  }
  function home() {
    var cur = param('cat');
    var grid = $('catGrid');
    if (!CATS.length) { $('categories').style.display = 'none'; }
    else grid.innerHTML = CATS.map(function (c) {
      return '<a class="cat-card" href="index.html?cat=' + encodeURIComponent(c.key) + '#cakes">' + (c.img ? '<img loading="lazy" alt="' + esc(c.name) + '" src="' + esc(c.img) + '">' : '') + '<span>' + esc(c.name) + '<small>Explore</small></span></a>';
    }).join('');

    $('catTabs').innerHTML = CATS.length
      ? '<a href="index.html#cakes" class="' + (cur ? '' : 'on') + '">All</a>' + CATS.map(function (c) {
        return '<a href="index.html?cat=' + encodeURIComponent(c.key) + '#cakes" class="' + (c.key === cur ? 'on' : '') + '">' + esc(c.name) + '</a>';
      }).join('') : '';
    if (cur) $('cakesTitle').textContent = catName(cur);

    var list = CAKES.filter(function (c) { return !cur || cats(c).indexOf(cur) !== -1; });
    $('grid').innerHTML = list.length ? list.map(cardHtml).join('')
      : '<div class="empty-state"><b>No cakes here yet</b>New cakes are coming soon. <a href="index.html#cakes" style="text-decoration:underline">See all cakes</a></div>';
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
    function go(to) { i = to; track.style.transition = 'transform .6s cubic-bezier(.65,0,.35,1)'; track.style.transform = 'translateX(-' + (i * 100) + '%)'; mark(); }
    track.addEventListener('transitionend', function (e) {
      if (e.target !== track) return;
      if (i >= n) { track.style.transition = 'none'; i = 0; track.style.transform = 'translateX(0)'; mark(); }
    });
    function play() { stop(); timer = setInterval(function () { go(i + 1); }, 2100); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    frame.addEventListener('mouseenter', stop); frame.addEventListener('mouseleave', play);
    frame.querySelector('.hero-dots').addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) { go(Number(b.getAttribute('data-k'))); play(); } });
    var sx = null;
    frame.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; stop(); }, { passive: true });
    frame.addEventListener('touchend', function (e) { if (sx !== null) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(dx < 0 ? Math.min(i + 1, n) : Math.max(i - 1, 0)); sx = null; } play(); });
    mark(); play();
  }

  /* ---------- single cake page ---------- */
  var pdq = 1, current = null;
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
    box.innerHTML =
      '<a class="back-link" href="index.html#cakes">&#8592; All cakes</a>' +
      '<div class="pd"><div><div class="gal-main"><img id="galMain" alt="' + esc(c.name) + '" src="' + esc(imgs[0]) + '"></div>' +
      (imgs.length > 1 ? '<div class="gal-thumbs">' + imgs.map(function (s, i) { return '<img class="' + (i ? '' : 'on') + '" data-act="thumb" data-src="' + esc(s) + '" alt="" src="' + esc(s) + '">'; }).join('') + '</div>' : '') + '</div>' +
      '<aside class="pd-panel"><div class="eyebrow">' + esc(cats(c).map(catName).join(' / ') || 'Sweet Cravings Signature') + '</div>' +
      '<h1 class="pd-title">' + esc(c.name) + '</h1><div class="pd-price">' + priceText(c.price) + '</div>' + desc +
      (meta ? '<ul class="pd-meta">' + meta + '</ul>' : '') +
      '<span class="pd-field">Quantity</span><div class="stepper"><button data-act="qty-" type="button">&#8722;</button><b id="pdQty">1</b><button data-act="qty+" type="button">+</button></div>' +
      '<label class="pd-field" for="pdMsg">Message on cake (optional)</label><input class="pd-input" id="pdMsg" placeholder="e.g. Happy Birthday Rina!">' +
      '<label class="pd-field" for="pdDate">Delivery date (optional)</label><input class="pd-input" id="pdDate" type="date">' +
      '<div class="pd-actions"><button class="btn btn-wa btn-block" data-act="orderNow" type="button">' + WA_ICON + 'Order on WhatsApp</button>' +
      '<button class="btn btn-ghost btn-block" data-act="pdAdd" type="button">Add to cart</button></div>' +
      '<div class="pd-trust"><span>Order confirmed personally on WhatsApp</span><span>Custom size and design on request</span><span>Baked fresh for your date</span></div></aside></div>';
  }

  /* ---------- cart ---------- */
  function save() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { } render(); }
  function addItem(c, qty, msg) {
    msg = msg || ''; var key = c.id + '|' + msg;
    var it = cart.filter(function (x) { return x.key === key; })[0];
    if (it) it.qty += qty; else cart.push({ key: key, id: c.id, title: c.name, price: c.price || 0, url: cakeUrl(c), image: cover(c), qty: qty, msg: msg });
    save(); toast(c.name + ' added to cart');
  }
  function render() {
    var count = cart.reduce(function (s, x) { return s + x.qty; }, 0);
    var cc = $('cartCount'); if (cc) cc.textContent = count;
    var total = cart.reduce(function (s, x) { return s + x.price * x.qty; }, 0);
    var tn = $('cartTotal'); if (tn) tn.textContent = money(total);
    var box = $('cartItems'); if (!box) return;
    if (!cart.length) { box.innerHTML = '<div class="empty-cart"><b>Your cart is empty</b>Your favourite cake will look lovely here.</div>'; return; }
    box.innerHTML = cart.map(function (x, i) {
      return '<div class="cart-item"><img src="' + esc(x.image) + '" alt=""><div><h4>' + esc(x.title) + '</h4><small>' + esc(priceText(x.price)) + (x.msg ? ' &middot; "' + esc(x.msg) + '"' : '') + '</small>' +
        '<div class="qty"><button type="button" data-act="minus" data-index="' + i + '">&minus;</button><b>' + x.qty + '</b><button type="button" data-act="plus" data-index="' + i + '">+</button><button class="remove" type="button" data-act="remove" data-index="' + i + '">Remove</button></div></div>' +
        '<div class="cart-sum">' + (x.price > 0 ? money(x.price * x.qty) : '') + '</div></div>';
    }).join('');
  }
  function openCart() { $('cartDrawer').classList.add('open'); $('cartOverlay').classList.add('open'); document.body.style.overflow = 'hidden'; }
  function closeCart() { $('cartDrawer').classList.remove('open'); $('cartOverlay').classList.remove('open'); document.body.style.overflow = ''; }

  function itemLines(x, n) {
    var l = [n + '. ' + x.title, 'Quantity: ' + x.qty, 'Price: ' + priceText(x.price)];
    if (x.price > 0 && x.qty > 1) l.push('Subtotal: ' + money(x.price * x.qty));
    if (x.msg) l.push('Message on cake: ' + x.msg);
    l.push('Cake link: ' + x.url, '');
    return l;
  }
  function single(c, qty, msg, date) {
    var lines = ['Hello ' + S.name + '! I would like to order this cake:', ''].concat(itemLines({ title: c.name, qty: qty, price: c.price || 0, url: cakeUrl(c), msg: msg }, 1));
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
    else if (a === 'add' && c) addItem(c, 1, '');
    else if (a === 'quick' && c) single(c, 1, '', '');
    else if (a === 'checkout') checkout();
    else if (a === 'qty+' || a === 'qty-') { pdq = Math.max(1, pdq + (a === 'qty+' ? 1 : -1)); $('pdQty').textContent = pdq; }
    else if (a === 'pdAdd' && current) { addItem(current, pdq, $('pdMsg').value.trim()); openCart(); }
    else if (a === 'orderNow' && current) single(current, pdq, $('pdMsg').value.trim(), $('pdDate').value);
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
    var sb = window.supabase.createClient(S.supabaseUrl, S.supabaseKey);
    return Promise.all([
      sb.from('cakes').select('*').eq('published', true).order('created_at', { ascending: false }),
      sb.from('categories').select('*').order('created_at', { ascending: true })
    ]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (r[1].error) throw r[1].error;
      CAKES = (r[0].data || []).map(function (x) {
        return { id: x.id, name: x.name, price: x.price || 0, category: x.categories || [], images: x.images || [], description: x.description || '', details: x.details || [] };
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
  loadData().then(function () { if (isCake) cakePage(); else { home(); heroSlider(); } }).catch(showError);
})();
