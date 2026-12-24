/* Sweet Cravings admin panel. You do NOT need to edit this file. */
(function () {
  'use strict';
  var S = window.SHOP, root = document.getElementById('adm'), BUCKET = 'cake-photos';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  if (!S.supabaseUrl || /YOUR_/.test(S.supabaseUrl)) {
    root.innerHTML = '<div class="adm-login"><div class="adm-card"><h1>Not set up yet</h1><p>Open <b>config.js</b> and paste your Supabase URL and key first.</p></div></div>';
    return;
  }
  var sb = window.supabase.createClient(S.supabaseUrl, S.supabaseKey);
  var state = { tab: 'add', cakes: [], cats: [], extras: [], editing: null, photos: [], busy: false };

  /* ---------- helpers ---------- */
  function msg(text, ok) {
    var m = $('admMsg'); if (!m) return;
    m.textContent = text || ''; m.className = 'adm-msg ' + (text ? (ok ? 'ok' : 'err') : '');
    if (text && ok) setTimeout(function () { if (m.textContent === text) { m.textContent = ''; m.className = 'adm-msg'; } }, 3500);
  }
  function resize(file, max) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('Could not process this photo')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('This photo format is not supported. Please use JPG or PNG.')); };
      img.src = url;
    });
  }
  function upload(blob) {
    var path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    return sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }).then(function (r) {
      if (r.error) throw r.error;
      return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    });
  }
  function removeFiles(urls) {
    var paths = (urls || []).map(function (u) { var i = u.indexOf('/' + BUCKET + '/'); return i > -1 ? decodeURIComponent(u.slice(i + BUCKET.length + 2).split('?')[0]) : ''; }).filter(Boolean);
    if (paths.length) return sb.storage.from(BUCKET).remove(paths).catch(function () { });
    return Promise.resolve();
  }

  /* ---------- login ---------- */
  function showLogin(note) {
    root.innerHTML = '<div class="adm-login"><form class="adm-card" id="loginForm">' +
      '<div class="brand" style="text-align:center">Sweet <em>Cravings</em><small>Admin</small></div>' +
      '<label class="pd-field" for="lEmail">Email</label><input class="pd-input" id="lEmail" type="email" autocomplete="username" required>' +
      '<label class="pd-field" for="lPass">Password</label><input class="pd-input" id="lPass" type="password" autocomplete="current-password" required>' +
      '<div class="adm-msg err" id="lErr">' + esc(note || '') + '</div>' +
      '<button class="btn btn-block" type="submit" style="margin-top:8px">Log in</button></form></div>';
    $('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Logging in...';
      sb.auth.signInWithPassword({ email: $('lEmail').value.trim(), password: $('lPass').value }).then(function (r) {
        if (r.error) { b.disabled = false; b.textContent = 'Log in'; var m = String(r.error.message || '');
          $('lErr').textContent = /invalid login/i.test(m) ? 'Wrong email or password, or this user was not created in Supabase > Authentication > Users.'
            : /not confirmed/i.test(m) ? 'This user is not confirmed. In Supabase, recreate the user with "Auto Confirm User" ticked.'
            : 'Login problem: ' + m;
          return; }
        start();
      });
    });
  }

  /* ---------- data ---------- */
  function loadAll() {
    return Promise.all([
      sb.from('cakes').select('*').order('created_at', { ascending: false }),
      sb.from('categories').select('*').order('created_at', { ascending: true }),
      sb.from('extras').select('*').order('created_at', { ascending: true })
    ]).then(function (r) {
      if (r[0].error) throw r[0].error; if (r[1].error) throw r[1].error;
      state.cakes = r[0].data || []; state.cats = r[1].data || []; state.extras = r[2].error ? [] : (r[2].data || []);
    });
  }

  /* ---------- shell ---------- */
  function shell() {
    root.innerHTML = '<div class="adm-wrap">' +
      '<div class="adm-top"><div class="brand">Sweet <em>Cravings</em><small>Admin panel</small></div>' +
      '<div class="adm-top-r"><a class="btn btn-ghost" href="index.html" target="_blank">View website</a><button class="btn btn-ghost" id="logoutBtn" type="button">Log out</button></div></div>' +
      '<div class="adm-tabs" id="admTabs"></div><div class="adm-msg" id="admMsg"></div><div id="admBody"></div></div>';
    $('logoutBtn').addEventListener('click', function () { sb.auth.signOut().then(function () { showLogin(); }); });
    $('admTabs').addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]'); if (!t) return;
      if (t.getAttribute('data-tab') === 'add' && state.tab !== 'add') resetForm();
      go(t.getAttribute('data-tab'));
    });
  }
  function go(tab) {
    state.tab = tab;
    var tabs = [['add', state.editing ? 'Edit Cake' : 'Add Cake'], ['cakes', 'My Cakes (' + state.cakes.length + ')'], ['cats', 'Categories'], ['extras', 'Extras']];
    $('admTabs').innerHTML = tabs.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
    msg('');
    if (tab === 'add') renderForm(); else if (tab === 'cakes') renderCakes(); else if (tab === 'cats') renderCats(); else renderExtras();
  }
  function resetForm() { state.editing = null; state.photos = []; }

  /* ---------- add / edit cake ---------- */
  function renderForm() {
    var c = state.editing || { name: '', price: '', categories: [], description: '', details: [], published: true };
    var catBoxes = state.cats.length ? state.cats.map(function (k) {
      return '<label class="adm-check"><input type="checkbox" name="cat" value="' + esc(k.name) + '"' + ((c.categories || []).indexOf(k.name) > -1 ? ' checked' : '') + '> ' + esc(k.name) + '</label>';
    }).join('') : '<p class="adm-hint">No categories yet. Add some in the <b>Categories</b> tab first.</p>';
    var extraBoxes = state.extras.length ? state.extras.map(function (x) {
      return '<label class="adm-check"><input type="checkbox" name="ex" value="' + esc(x.name) + '"' + ((c.extras || []).indexOf(x.name) > -1 ? ' checked' : '') + '> ' + esc(x.name) + ' (+\u09F3 ' + Number(x.price || 0).toLocaleString('en-US') + ')</label>';
    }).join('') : '<p class="adm-hint">No extras yet. Add some (like Extra chocolate) in the <b>Extras</b> tab.</p>';
    $('admBody').innerHTML = '<form class="adm-card" id="cakeForm">' +
      '<h2>' + (state.editing ? 'Edit cake' : 'Add a new cake') + '</h2>' +
      '<label class="pd-field" for="fName">Cake name</label><input class="pd-input" id="fName" placeholder="e.g. Red Velvet Cake" value="' + esc(c.name) + '" required>' +
      '<label class="pd-field" for="fPrice">Price (taka). Used when you do not add sizes below</label><input class="pd-input" id="fPrice" type="number" min="0" inputmode="numeric" placeholder="1800" value="' + esc(c.price) + '">' +
      '<span class="pd-field">Category (tick one or more)</span><div class="adm-checks">' + catBoxes + '</div>' +
      '<label class="pd-field" for="fDesc">Description</label><textarea class="pd-input" id="fDesc" rows="4" placeholder="Soft sponge, creamy frosting...">' + esc(c.description) + '</textarea>' +
      '<label class="pd-field" for="fDet">Details (one per line)</label><textarea class="pd-input" id="fDet" rows="4" placeholder="Size: 1 pound&#10;Flavour: Red Velvet">' + esc((c.details || []).join('\n')) + '</textarea>' +
      '<span class="pd-field">Sizes &amp; prices (optional)</span>' +
      '<p class="adm-hint">Add one row per size, for example 1/2 pound = 900, 1 pound = 1800, 2 pound = 3400. Customers pick a size and the price changes.</p>' +
      '<div id="sizeRows"></div><datalist id="sizeList"><option value="1/2 pound"><option value="1 pound"><option value="1.5 pound"><option value="2 pound"><option value="3 pound"><option value="4 pound"><option value="5 pound"></datalist>' +
      '<div class="adm-actions" style="margin:6px 0 4px"><button class="btn btn-ghost" id="addSize" type="button">+ Add size</button><button class="btn btn-ghost" id="quickSize" type="button">Quick add: 1/2, 1, 2 pound</button></div>' +
      '<span class="pd-field">Extras customers can add (tick the ones for this cake)</span><div class="adm-checks">' + extraBoxes + '</div>' +
      '<span class="pd-field">Photos (first photo is the cover)</span>' +
      '<div class="adm-photos" id="photoList"></div>' +
      '<label class="btn btn-ghost adm-add-photo">+ Add photos<input id="fFiles" type="file" accept="image/*" multiple hidden></label>' +
      '<label class="adm-check" style="margin-top:18px"><input type="checkbox" id="fPub"' + (c.published !== false ? ' checked' : '') + '> Show this cake on the website</label>' +
      '<div class="adm-actions"><button class="btn" id="saveBtn" type="submit">' + (state.editing ? 'Save changes' : 'Publish cake') + '</button>' +
      (state.editing ? '<button class="btn btn-ghost" id="cancelEdit" type="button">Cancel</button>' : '') + '</div></form>';
    renderPhotos();
    (Array.isArray(c.sizes) ? c.sizes : []).forEach(function (z) { addSizeRow(z.label, z.price); });
    $('addSize').addEventListener('click', function () { addSizeRow('', ''); });
    $('quickSize').addEventListener('click', function () { ['1/2 pound', '1 pound', '2 pound'].forEach(function (l) { addSizeRow(l, ''); }); });
    $('sizeRows').addEventListener('click', function (e) { var b = e.target.closest('.adm-x'); if (b) b.parentNode.remove(); });
    $('fFiles').addEventListener('change', function (e) {
      Array.prototype.forEach.call(e.target.files, function (f) { state.photos.push({ file: f, preview: URL.createObjectURL(f) }); });
      e.target.value = ''; renderPhotos();
    });
    $('cakeForm').addEventListener('submit', function (e) { e.preventDefault(); saveCake(); });
    var ce = $('cancelEdit'); if (ce) ce.addEventListener('click', function () { resetForm(); go('cakes'); });
  }
  function addSizeRow(label, price) {
    var d = document.createElement('div'); d.className = 'adm-size';
    d.innerHTML = '<input class="pd-input sz-l" list="sizeList" placeholder="e.g. 1 pound" value="' + esc(label || '') + '">' +
      '<input class="pd-input sz-p" type="number" min="0" inputmode="numeric" placeholder="Price" value="' + esc(price == null ? '' : price) + '">' +
      '<button type="button" class="adm-x" aria-label="Remove size">&#10005;</button>';
    $('sizeRows').appendChild(d);
  }
  function renderPhotos() {
    var box = $('photoList'); if (!box) return;
    box.innerHTML = state.photos.length ? state.photos.map(function (p, i) {
      return '<div class="adm-ph"><img src="' + esc(p.url || p.preview) + '" alt="">' + (i === 0 ? '<span class="adm-cover">Cover</span>' : '<button type="button" data-ph="cover" data-i="' + i + '">Make cover</button>') +
        '<button type="button" class="x" data-ph="del" data-i="' + i + '">Remove</button></div>';
    }).join('') : '<p class="adm-hint">No photos yet.</p>';
    box.onclick = function (e) {
      var b = e.target.closest('[data-ph]'); if (!b) return; var i = Number(b.getAttribute('data-i'));
      if (b.getAttribute('data-ph') === 'del') state.photos.splice(i, 1);
      else state.photos.unshift(state.photos.splice(i, 1)[0]);
      renderPhotos();
    };
  }
  function saveCake() {
    if (state.busy) return;
    var name = $('fName').value.trim(); if (!name) { msg('Please enter the cake name.', false); return; }
    var removed = state.editing ? (state.editing.images || []).filter(function (u) { return !state.photos.some(function (p) { return p.url === u; }); }) : [];
    var btn = $('saveBtn'); state.busy = true; btn.disabled = true; btn.textContent = 'Uploading...';
    var urls = [];
    state.photos.reduce(function (chain, p) {
      return chain.then(function () {
        if (p.url) { urls.push(p.url); return; }
        return resize(p.file, 1400).then(upload).then(function (u) { urls.push(u); });
      });
    }, Promise.resolve()).then(function () {
      var row = {
        name: name, price: parseInt($('fPrice').value, 10) || 0,
        categories: Array.prototype.map.call(document.querySelectorAll('input[name=cat]:checked'), function (x) { return x.value; }),
        description: $('fDesc').value.trim(),
        details: $('fDet').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
        images: urls, published: $('fPub').checked,
        sizes: Array.prototype.map.call(document.querySelectorAll('#sizeRows .adm-size'), function (r) {
          return { label: r.querySelector('.sz-l').value.trim(), price: parseInt(r.querySelector('.sz-p').value, 10) || 0 };
        }).filter(function (z) { return z.label; }),
        extras: Array.prototype.map.call(document.querySelectorAll('input[name=ex]:checked'), function (x) { return x.value; })
      };
      return state.editing ? sb.from('cakes').update(row).eq('id', state.editing.id) : sb.from('cakes').insert(row);
    }).then(function (r) {
      if (r.error) throw r.error;
      var wasEdit = !!state.editing;
      return removeFiles(removed).then(function () { resetForm(); return loadAll(); }).then(function () { go('cakes'); msg(wasEdit ? 'Saved!' : 'Cake published! It is now on your website.', true); });
    }).catch(function (err) {
      msg('Could not save: ' + (err.message || err), false);
    }).then(function () { state.busy = false; var b = $('saveBtn'); if (b) { b.disabled = false; b.textContent = state.editing ? 'Save changes' : 'Publish cake'; } });
  }

  /* ---------- my cakes ---------- */
  function renderCakes() {
    $('admBody').innerHTML = state.cakes.length ? '<div class="adm-list">' + state.cakes.map(function (c) {
      return '<div class="adm-row"><img src="' + esc((c.images || [])[0] || '') + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="adm-row-t"><b>' + esc(c.name) + '</b><span>' + (Array.isArray(c.sizes) && c.sizes.length ? c.sizes.length + ' sizes' : (c.price ? '\u09F3 ' + Number(c.price).toLocaleString('en-US') : 'No price')) + ' &middot; ' + esc((c.categories || []).join(', ') || 'No category') + '</span>' +
        (c.published ? '' : '<em>Hidden from website</em>') + '</div>' +
        '<div class="adm-row-a"><button class="btn btn-ghost" data-a="edit" data-id="' + c.id + '" type="button">Edit</button>' +
        '<button class="btn btn-ghost" data-a="toggle" data-id="' + c.id + '" type="button">' + (c.published ? 'Hide' : 'Show') + '</button>' +
        '<button class="btn btn-ghost del" data-a="del" data-id="' + c.id + '" type="button">Delete</button></div></div>';
    }).join('') + '</div>' : '<div class="adm-card"><p>No cakes yet. Go to <b>Add Cake</b> to publish your first one.</p></div>';
    $('admBody').onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var c = state.cakes.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]; if (!c) return;
      var a = b.getAttribute('data-a');
      if (a === 'edit') { state.editing = c; state.photos = (c.images || []).map(function (u) { return { url: u }; }); go('add'); window.scrollTo(0, 0); }
      else if (a === 'toggle') sb.from('cakes').update({ published: !c.published }).eq('id', c.id).then(function (r) { if (r.error) return msg(r.error.message, false); loadAll().then(function () { go('cakes'); }); });
      else if (a === 'del' && confirm('Delete "' + c.name + '" permanently?')) {
        sb.from('cakes').delete().eq('id', c.id).then(function (r) {
          if (r.error) return msg(r.error.message, false);
          removeFiles(c.images).then(loadAll).then(function () { go('cakes'); msg('Deleted.', true); });
        });
      }
    };
  }

  /* ---------- categories ---------- */
  function renderCats() {
    $('admBody').innerHTML = '<form class="adm-card" id="catForm"><h2>Add a category</h2>' +
      '<label class="pd-field" for="cName">Category name</label><input class="pd-input" id="cName" placeholder="e.g. Birthday Cakes" required>' +
      '<label class="pd-field" for="cImg">Thumbnail photo (optional)</label><input class="pd-input" id="cImg" type="file" accept="image/*">' +
      '<div class="adm-actions"><button class="btn" id="catBtn" type="submit">Add category</button></div></form>' +
      '<div class="adm-list" style="margin-top:20px">' + (state.cats.length ? state.cats.map(function (k) {
        return '<div class="adm-row"><img src="' + esc(k.img || '') + '" alt="" onerror="this.style.visibility=\'hidden\'"><div class="adm-row-t"><b>' + esc(k.name) + '</b></div>' +
          '<div class="adm-row-a"><button class="btn btn-ghost del" data-name="' + esc(k.name) + '" type="button">Delete</button></div></div>';
      }).join('') : '<p class="adm-hint">No categories yet.</p>') + '</div>';
    $('catForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('cName').value.trim(), f = $('cImg').files[0], btn = $('catBtn'); if (!name) return;
      btn.disabled = true; btn.textContent = 'Saving...';
      (f ? resize(f, 900).then(upload) : Promise.resolve('')).then(function (img) {
        return sb.from('categories').insert({ name: name, img: img });
      }).then(function (r) { if (r.error) throw r.error; return loadAll(); })
        .then(function () { go('cats'); msg('Category added.', true); })
        .catch(function (err) { btn.disabled = false; btn.textContent = 'Add category'; msg('Could not save: ' + (err.message || err), false); });
    });
    $('admBody').onclick = function (e) {
      var b = e.target.closest('[data-name]'); if (!b) return; var n = b.getAttribute('data-name');
      if (!confirm('Delete category "' + n + '"? Cakes keep working, they just lose this tag.')) return;
      var k = state.cats.filter(function (x) { return x.name === n; })[0];
      sb.from('categories').delete().eq('name', n).then(function (r) {
        if (r.error) return msg(r.error.message, false);
        removeFiles(k && k.img ? [k.img] : []).then(loadAll).then(function () { go('cats'); });
      });
    };
  }

  /* ---------- extras ---------- */
  function renderExtras() {
    $('admBody').innerHTML = '<form class="adm-card" id="exForm"><h2>Add an extra</h2>' +
      '<p class="adm-hint">Things customers can add to a cake, with their own charge. Example: Extra chocolate = 100. Then tick them on each cake.</p>' +
      '<label class="pd-field" for="xName">Extra name</label><input class="pd-input" id="xName" placeholder="e.g. Extra chocolate" required>' +
      '<label class="pd-field" for="xPrice">Extra charge (taka)</label><input class="pd-input" id="xPrice" type="number" min="0" inputmode="numeric" placeholder="100" required>' +
      '<div class="adm-actions"><button class="btn" id="exBtn" type="submit">Add extra</button></div></form>' +
      '<div class="adm-list" style="margin-top:20px">' + (state.extras.length ? state.extras.map(function (x) {
        return '<div class="adm-xrow"><div><b>' + esc(x.name) + '</b></div><input class="pd-input" type="number" min="0" value="' + esc(x.price || 0) + '" data-price-for="' + esc(x.name) + '">' +
          '<div class="adm-row-a"><button class="btn btn-ghost" data-xsave="' + esc(x.name) + '" type="button">Save price</button><button class="btn btn-ghost del" data-xdel="' + esc(x.name) + '" type="button">Delete</button></div></div>';
      }).join('') : '<p class="adm-hint">No extras yet.</p>') + '</div>';
    $('exForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('exBtn'); btn.disabled = true; btn.textContent = 'Saving...';
      sb.from('extras').upsert({ name: $('xName').value.trim(), price: parseInt($('xPrice').value, 10) || 0 }).then(function (r) {
        if (r.error) throw r.error; return loadAll();
      }).then(function () { go('extras'); msg('Extra added.', true); })
        .catch(function (err) { btn.disabled = false; btn.textContent = 'Add extra'; msg('Could not save: ' + (err.message || err) + ' (Did you run update.sql in Supabase?)', false); });
    });
    $('admBody').onclick = function (e) {
      var s = e.target.closest('[data-xsave]'), d = e.target.closest('[data-xdel]');
      if (s) {
        var n = s.getAttribute('data-xsave'), inp = document.querySelector('[data-price-for="' + n.replace(/"/g, '\\"') + '"]');
        sb.from('extras').upsert({ name: n, price: parseInt(inp.value, 10) || 0 }).then(function (r) { if (r.error) return msg(r.error.message, false); loadAll().then(function () { go('extras'); msg('Price saved.', true); }); });
      } else if (d) {
        var dn = d.getAttribute('data-xdel');
        if (!confirm('Delete extra "' + dn + '"?')) return;
        sb.from('extras').delete().eq('name', dn).then(function (r) { if (r.error) return msg(r.error.message, false); loadAll().then(function () { go('extras'); }); });
      }
    };
  }

  /* ---------- start ---------- */
  function start() {
    shell();
    loadAll().then(function () { go('add'); }).catch(function (err) {
      sb.auth.signOut().then(function () { showLogin('Could not load data: ' + (err.message || err)); });
    });
  }
  sb.auth.getSession().then(function (r) { if (r.data && r.data.session) start(); else showLogin(); });
})();
