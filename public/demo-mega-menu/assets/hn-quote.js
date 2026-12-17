/* =========================================================
   HÙNG NHI – Yêu cầu báo giá
   Dùng giỏ hàng gốc Haravan (/cart.js, /cart/add.js, /cart/change.js)
   để: thêm từ thẻ sản phẩm / trang chi tiết, mini cart, số đếm header,
   trang báo giá (/cart) và form gửi email (form contact Haravan).
   ========================================================= */
(function () {
  'use strict';
  if (window.HNQ && window.HNQ.__ready) return;

  var HNQ = window.HNQ = window.HNQ || {};
  HNQ.__ready = true;
  var MAX_QTY = 9999;
  var QUOTE_URL = '/cart';
  var cart = null;
  var cartPromise = null;

  /* ---------------- tiện ích ---------------- */
  function qs(s, el) { return (el || document).querySelector(s); }
  function qsa(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toInt(v) { var n = parseInt(String(v).replace(/[^\d]/g, ''), 10); return isNaN(n) ? 0 : n; }
  function isDefaultTitle(t) { return !t || /^default( title)?$/i.test(String(t).trim()); }
  function imgSize(url, size) {
    if (!url) return '';
    if(window.hnPreview)return url;
    if (/_(pico|icon|thumb|small|compact|medium|large|grande|master|\d+x\d*)\.(jpe?g|png|gif|webp)/i.test(url)) return url;
    return url.replace(/\.(jpe?g|png|gif|webp)(\?.*)?$/i, '_' + size + '.$1$2');
  }

  function request(url, body) {
    if(window.hnPreview) return window.hnPreview.request(url,body);
    var opts = {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json, text/javascript, */*', 'X-Requested-With': 'XMLHttpRequest' }
    };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8';
      opts.body = body;
    }
    return fetch(url, opts).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (e) { data = null; }
        if (!res.ok || !data || data.error) {
          var msg = (data && (data.description || data.message)) || 'Hệ thống chưa phản hồi, vui lòng thử lại.';
          if (/not found/i.test(msg)) msg = 'Sản phẩm/phiên bản này không còn tồn tại.';
          if (/inventory|stock|quantity|tồn/i.test(msg)) msg = 'Số lượng vượt quá tồn kho hiện có.';
          var err = new Error(msg); err.status = res.status; throw err;
        }
        return data;
      });
    });
  }

  /* ---------------- toast ---------------- */
  var toastEl, toastTimer;
  function toast(html, isError) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'hnq-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = '<div>' + html + '</div>';
    toastEl.classList.toggle('is-error', !!isError);
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, isError ? 5000 : 3600);
  }
  HNQ.toast = toast;

  /* ---------------- giỏ hàng ---------------- */
  function setCart(c) { cart = c; renderAll(); return c; }
  HNQ.getCart = function () {
    if (cartPromise) return cartPromise;
    cartPromise = request('/cart.js').then(setCart).finally(function () { cartPromise = null; });
    return cartPromise;
  };
  HNQ.add = function (variantId, qty) {
    return request('/cart/add.js', 'id=' + encodeURIComponent(variantId) + '&quantity=' + qty)
      .then(function (item) { return HNQ.getCart().then(function () { return item; }); });
  };
  HNQ.setQty = function (variantId, qty) {
    return request('/cart/change.js', 'id=' + encodeURIComponent(variantId) + '&quantity=' + qty).then(setCart);
  };
  HNQ.clear = function () { return request('/cart/clear.js', '').then(setCart); };

  function variantQtyInCart(variantId) {
    if (!cart) return 0;
    var q = 0;
    cart.items.forEach(function (it) { if (String(it.variant_id) === String(variantId)) q += it.quantity; });
    return q;
  }

  /* ---------------- render ---------------- */
  var ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6M14 11v6"/></svg>';
  var ICON_LIST = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 11h6M9 15h6"/></svg>';

  function lineHTML(it) {
    var vt = isDefaultTitle(it.variant_title) ? '' : it.variant_title;
    var meta = [it.vendor, it.sku].filter(Boolean).map(esc).join(' / ');
    return '<div class="hnq-line" data-hnq-line data-variant="' + it.variant_id + '">' +
      '<a class="hnq-line__img" href="' + esc(it.url) + '"><img loading="lazy" src="' + esc(imgSize(it.image, 'medium')) + '" alt="' + esc(it.product_title || it.title) + '"></a>' +
      '<div>' +
        (meta ? '<div class="hnq-line__meta">' + meta + '</div>' : '') +
        '<a class="hnq-line__title" href="' + esc(it.url) + '">' + esc(it.product_title || it.title) + '</a>' +
        (vt ? '<div class="hnq-line__variant">Quy cách: ' + esc(vt) + '</div>' : '') +
        '<div class="hnq-line__row">' +
          '<div class="hnq-qty">' +
            '<button type="button" data-hnq-step="-1" aria-label="Giảm số lượng">&minus;</button>' +
            '<input type="number" inputmode="numeric" min="1" max="' + MAX_QTY + '" value="' + it.quantity + '" data-hnq-qty data-hnq-line-qty aria-label="Số lượng">' +
            '<button type="button" data-hnq-step="1" aria-label="Tăng số lượng">+</button>' +
          '</div>' +
        '</div>' +
        '<div class="hnq-line__err" hidden></div>' +
      '</div>' +
      '<button type="button" class="hnq-line__rm" data-hnq-remove aria-label="Xóa sản phẩm">' + ICON_TRASH + '</button>' +
    '</div>';
  }

  function renderCounts() {
    var lines = cart ? cart.items.length : 0;
    qsa('[data-hnq-count]').forEach(function (el) {
      if (el.textContent !== String(lines) && lines > 0) {
        el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump');
      }
      el.textContent = lines;
    });
    qsa('[data-hnq-count-wrap]').forEach(function (el) { el.classList.toggle('hnq-has-items', lines > 0); });
    qsa('[data-hnq-lines]').forEach(function (el) { el.textContent = lines; });
    qsa('[data-hnq-total-qty]').forEach(function (el) { el.textContent = cart ? cart.item_count : 0; });
  }

  function renderButtons() {
    qsa('[data-hnq-item]').forEach(function (card) {
      var btn = qs('[data-hnq-add]', card);
      if (!btn) return;
      var vid = currentVariantId(card, btn);
      var inCart = vid && variantQtyInCart(vid) > 0;
      btn.classList.toggle('is-added', !!inCart);
      var txt = qs('.hnq-add__txt', btn);
      if (txt && !btn.disabled) txt.textContent = inCart ? (btn.getAttribute('data-added-text') || 'Đã thêm') : (btn.getAttribute('data-add-text') || 'Thêm vào báo giá');
    });
  }

  function renderList(container, emptyHTML) {
    if (!container || !cart) return;
    if (!cart.items.length) { container.innerHTML = emptyHTML; return; }
    container.innerHTML = cart.items.map(lineHTML).join('');
  }

  function renderMini() {
    var body = qs('[data-hnq-mini-body]');
    if (!body) return;
    renderList(body, '<div class="hnq-mini__empty">' + ICON_LIST + 'Bạn chưa chọn sản phẩm nào.<br>Hãy thêm sản phẩm từ danh mục để tạo yêu cầu báo giá.</div>');
  }

  function renderQuotePage() {
    var list = qs('[data-hnq-quote-list]');
    if (!list) return;
    var empty = qs('[data-hnq-quote-empty]');
    var has = cart && cart.items.length > 0;
    if (empty) empty.hidden = has;
    list.hidden = !has;
    renderList(list, '');
    var sum = qs('[data-hnq-form-summary]');
    if (sum) {
      sum.innerHTML = has
        ? 'Danh sách gửi kèm: <b>' + cart.items.length + '</b> dòng sản phẩm, tổng số lượng <b>' + cart.item_count + '</b>.'
        : 'Chưa có sản phẩm trong danh sách — bạn vẫn có thể gửi nhu cầu bằng mô tả bên dưới.';
    }
  }

  function renderAll() {
    renderCounts();
    renderButtons();
    renderMini();
    renderQuotePage();
  }

  /* ---------------- mini cart ---------------- */
  function buildMini() {
    if (qs('.hnq-mini')) return;
    var el = document.createElement('div');
    el.className = 'hnq-mini';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="hnq-mini__overlay" data-hnq-mini-close></div>' +
      '<aside class="hnq-mini__panel" role="dialog" aria-modal="true" aria-label="Danh sách yêu cầu báo giá">' +
        '<div class="hnq-mini__head"><h3>Danh sách báo giá<span data-hnq-lines>0</span></h3>' +
        '<button type="button" class="hnq-mini__close" data-hnq-mini-close aria-label="Đóng">&times;</button></div>' +
        '<div class="hnq-mini__body" data-hnq-mini-body></div>' +
        '<div class="hnq-mini__foot">' +
          '<div class="hnq-mini__sum"><span>Tổng số lượng</span><b data-hnq-total-qty>0</b></div>' +
          '<a class="hnq-btn" href="' + QUOTE_URL + '">Gửi yêu cầu báo giá</a>' +
          '<button type="button" class="hnq-btn hnq-btn--ghost" data-hnq-mini-close>Tiếp tục chọn sản phẩm</button>' +
        '</div>' +
      '</aside>';
    document.body.appendChild(el);
  }
  HNQ.openMini = function () {
    buildMini();
    var m = qs('.hnq-mini');
    renderAll();
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    HNQ.getCart();
  };
  HNQ.closeMini = function () {
    var m = qs('.hnq-mini');
    if (!m) return;
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
  };

  /* ---------------- thêm sản phẩm ---------------- */
  function productVariants() { return (window.HNQ_PRODUCT && window.HNQ_PRODUCT.variants) || []; }
  function currentVariantId(card, btn) {
    if (btn && btn.getAttribute('data-hnq-source') === 'product') {
      var sel = qs('#product-select');
      if (sel && sel.value) return sel.value;
      var vs = productVariants();
      return vs.length ? vs[0].id : null;
    }
    var v = qs('[data-hnq-variant]', card);
    return v ? v.value : null;
  }
  function qtyInputFor(card, btn) {
    if (btn && btn.getAttribute('data-hnq-source') === 'product') return qs('#quantity');
    return qs('[data-hnq-qty]', card);
  }
  function readQty(input) {
    var n = toInt(input ? input.value : 1);
    if (n < 1) n = 1;
    if (n > MAX_QTY) n = MAX_QTY;
    if (input) input.value = n;
    return n;
  }

  function onAdd(btn) {
    var card = btn.closest('[data-hnq-item]') || document;
    var vid = currentVariantId(card, btn);
    var input = qtyInputFor(card, btn);
    var qty = readQty(input);
    if (!vid) { toast('Vui lòng chọn quy cách sản phẩm trước khi thêm.', true); return; }
    if (btn.getAttribute('data-hnq-source') === 'product') {
      var v = productVariants().filter(function (x) { return String(x.id) === String(vid); })[0];
      if (v && v.available === false) { toast('Phiên bản này hiện đã hết hàng, vui lòng chọn quy cách khác.', true); return; }
    }
    btn.classList.add('is-loading');
    HNQ.add(vid, qty).then(function (item) {
      var name = item && (item.product_title || item.title) || 'Sản phẩm';
      var vt = item && !isDefaultTitle(item.variant_title) ? ' (' + esc(item.variant_title) + ')' : '';
      toast('Đã thêm <b>' + qty + '</b> × ' + esc(name.length > 60 ? name.slice(0, 60) + '…' : name) + vt + ' vào báo giá. <a href="' + QUOTE_URL + '">Xem danh sách</a>');
      if (input) input.value = 1;
    }).catch(function (err) {
      toast(esc(err.message), true);
    }).finally(function () {
      btn.classList.remove('is-loading');
      renderButtons();
    });
  }

  /* ---------------- sửa / xóa dòng ---------------- */
  var lineTimers = {};
  function commitLine(lineEl, qty) {
    var vid = lineEl.getAttribute('data-variant');
    clearTimeout(lineTimers[vid]);
    lineTimers[vid] = setTimeout(function () {
      qsa('[data-hnq-line][data-variant="' + vid + '"]').forEach(function (l) { l.classList.add('is-busy'); });
      HNQ.setQty(vid, qty).catch(function (err) {
        toast(esc(err.message), true);
        return HNQ.getCart();
      });
    }, qty === 0 ? 0 : 450);
  }

  /* ---------------- sự kiện chung ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var step = t.closest('[data-hnq-step]');
    if (step) {
      var box = step.closest('.hnq-qty');
      var inp = box && qs('[data-hnq-qty]', box);
      if (!inp) return;
      var n = toInt(inp.value) + parseInt(step.getAttribute('data-hnq-step'), 10);
      if (n < 1) n = 1; if (n > MAX_QTY) n = MAX_QTY;
      inp.value = n;
      box.classList.remove('is-invalid');
      var line = step.closest('[data-hnq-line]');
      if (line) commitLine(line, n);
      return;
    }
    var add = t.closest('[data-hnq-add]');
    if (add) { e.preventDefault(); if (!add.disabled) onAdd(add); return; }
    var rm = t.closest('[data-hnq-remove]');
    if (rm) { var l = rm.closest('[data-hnq-line]'); if (l) commitLine(l, 0); return; }
    var open = t.closest('[data-hnq-open-mini]');
    if (open) {
      if (location.pathname.replace(/\/$/, '') === QUOTE_URL) return; // đang ở trang báo giá: giữ link
      e.preventDefault(); HNQ.openMini(); return;
    }
    if (t.closest('[data-hnq-mini-close]')) { HNQ.closeMini(); return; }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches && t.matches('[data-hnq-qty]')) {
      var n = toInt(t.value);
      var box = t.closest('.hnq-qty');
      if (n < 1) { n = 1; }
      if (n > MAX_QTY) { n = MAX_QTY; toast('Số lượng tối đa mỗi lần là ' + MAX_QTY + '.', true); }
      t.value = n;
      if (box) box.classList.remove('is-invalid');
      var line = t.closest('[data-hnq-line]');
      if (line) commitLine(line, n);
    }
    if (t.matches && t.matches('select[data-hnq-variant]')) {
      var card = t.closest('[data-hnq-item]');
      var opt = t.options[t.selectedIndex];
      var sku = card && qs('[data-hnq-sku]', card);
      if (sku && opt) sku.textContent = opt.getAttribute('data-sku') || '';
      renderButtons();
    }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.matches && t.matches('[data-hnq-qty]')) {
      var cleaned = String(t.value).replace(/[^\d]/g, '');
      if (cleaned !== String(t.value)) t.value = cleaned;
      var box = t.closest('.hnq-qty');
      if (box) box.classList.toggle('is-invalid', toInt(cleaned) < 1);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') HNQ.closeMini();
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-hnq-qty]')) { e.preventDefault(); e.target.blur(); }
  });
  // đồng bộ khi quay lại tab / trang lấy từ bfcache
  document.addEventListener('visibilitychange', function () { if (!document.hidden) HNQ.getCart(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) HNQ.getCart(); });
  // trang chi tiết: đổi biến thể -> cập nhật trạng thái nút
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.select-swatch, .product-variants')) setTimeout(renderButtons, 80);
  });

  /* =========================================================
     TRANG NHÓM SẢN PHẨM: tìm theo tên/SKU, lọc thương hiệu,
     sắp xếp, phân trang trên dữ liệu Haravan
     ========================================================= */
  var SORTS = {
    'title-asc': { coll: 'title-ascending', search: '(title:product=asc)' },
    'title-desc': { coll: 'title-descending', search: '(title:product=desc)' },
    'created-desc': { coll: 'created-descending', search: '(created_at:product=desc)' },
    'created-asc': { coll: 'created-ascending', search: '(created_at:product=asc)' }
  };
  function cleanTerm(s) { return String(s || '').replace(/[()&|"'\\*]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }

  function initCollection() {
    var root = qs('[data-hnq-coll]');
    if (!root) return;
    var grid = qs('[data-hnq-grid]', root);
    var pager = qs('[data-hnq-pager]', root);
    var totalEl = qs('[data-hnq-total]', root);
    var chips = qs('[data-hnq-chips]', root);
    var form = qs('[data-hnq-search]', root);
    var input = form && qs('input', form);
    var fInputs = qsa('input[data-hnq-f]', root);
    var sortSel = qs('[data-hnq-sort]', root);
    var collId = root.getAttribute('data-collection-id');
    var collUrl = root.getAttribute('data-collection-url');
    var isAll = root.getAttribute('data-collection-handle') === 'all';
    var params = new URLSearchParams(location.search);
    var state = {
      q: cleanTerm(params.get('q')),
      f: {},
      sort: SORTS[params.get('sort')] ? params.get('sort') : '',
      page: Math.max(1, toInt(params.get('page')) || 1)
    };
    var reqId = 0;

    // Bộ lọc (Cài đặt 6.3): vendor / color / size / price – nhiều lựa chọn trong 1 nhóm = HOẶC, giữa các nhóm = VÀ
    var F_KEYS = ['vendor', 'color', 'size', 'price'];
    var F_EXPR = {
      vendor: function (v) { return '(vendor:product=' + cleanTerm(v) + ')'; },
      color: function (v) { return '(variant:product contains ' + cleanTerm(v) + ')'; },
      size: function (v) { return '(variant:product contains ' + cleanTerm(v) + ')'; }
    };
    var seenF = {};
    fInputs = fInputs.filter(function (i) {
      var k = i.getAttribute('data-hnq-f') + '|' + i.value.trim().toLowerCase();
      if (seenF[k]) { var li = i.closest('li'); if (li) li.parentNode.removeChild(li); return false; }
      seenF[k] = 1; return true;
    });
    // Sort existing vendor nodes so values, checked state and filter handlers stay intact.
    qsa('[data-hnq-fgroup="vendor"] .hnq-fgroup__list', root).forEach(function (list) {
      var collator = new Intl.Collator('vi', {sensitivity: 'base', numeric: true});
      Array.from(list.children).sort(function (a, b) {
        var av = qs('input[data-hnq-f="vendor"]', a), bv = qs('input[data-hnq-f="vendor"]', b);
        return collator.compare(av ? av.value.trim() : a.textContent.trim(), bv ? bv.value.trim() : b.textContent.trim());
      }).forEach(function (item) { list.appendChild(item); });
    });
    F_KEYS.forEach(function (key) {
      var wanted = params.getAll(key).join(',').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
      state.f[key] = fInputs.filter(function (i) {
        return i.getAttribute('data-hnq-f') === key && wanted.indexOf(i.value.trim().toLowerCase()) !== -1;
      }).map(function (i) { return i.value; });
    });
    qsa('[data-hnq-money]', root).forEach(function (el) {
      var n = toInt(el.getAttribute('data-hnq-money'));
      el.textContent = n.toLocaleString('vi-VN') + '₫';
    });
    qsa('[data-hnq-fgroup-toggle]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.closest('[data-hnq-fgroup]');
        g.classList.toggle('is-open');
        b.setAttribute('aria-expanded', g.classList.contains('is-open'));
      });
    });
    function fInput(key, val) {
      return fInputs.filter(function (i) { return i.getAttribute('data-hnq-f') === key && i.value === val; })[0];
    }
    function hasF() { return F_KEYS.some(function (k) { return state.f[k] && state.f[k].length; }); }

    // nhóm cha/con trong cột trái
    qsa('[data-hnq-cat-toggle]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var li = b.closest('li');
        li.classList.toggle('is-open');
        b.setAttribute('aria-expanded', li.classList.contains('is-open'));
      });
    });
    var sideHead = qs('[data-hnq-side-toggle]', root);
    if (sideHead) sideHead.addEventListener('click', function () {
      if (window.matchMedia('(max-width: 991px)').matches) qs('.hnq-side', root).classList.toggle('is-open');
    });

    function syncControls() {
      if (input) { input.value = state.q; form.classList.toggle('has-value', !!state.q); }
      fInputs.forEach(function (i) { i.checked = (state.f[i.getAttribute('data-hnq-f')] || []).indexOf(i.value) !== -1; });
      if (sortSel) sortSel.value = state.sort;
    }
    function filtered() { return !!(state.q || hasF() || state.sort); }

    function writeUrl() {
      var p = new URLSearchParams();
      if (state.q) p.set('q', state.q);
      F_KEYS.forEach(function (k) { if (state.f[k].length) p.set(k, state.f[k].join(',')); });
      if (state.sort) p.set('sort', state.sort);
      if (state.page > 1) p.set('page', state.page);
      var s = p.toString();
      history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
    }

    function buildUrl() {
      var sort = SORTS[state.sort];
      if (!state.q && !hasF()) {
        return collUrl + '?view=hnq&page=' + state.page + (sort ? '&sort_by=' + sort.coll : '');
      }
      var parts = [];
      if (!isAll && collId) parts.push('(collectionid:product=' + collId + ')');
      if (state.q) parts.push('((title:product contains ' + state.q + ')||(sku:product contains ' + state.q + '))');
      F_KEYS.forEach(function (k) {
        var ex = state.f[k].map(function (v) {
          if (k === 'price') { var i = fInput(k, v); return i ? i.getAttribute('data-expr') : ''; }
          return F_EXPR[k](v);
        }).filter(Boolean);
        if (ex.length) parts.push('(' + ex.join('||') + ')');
      });
      return '/search?q=filter=' + encodeURIComponent('(' + parts.join('&&') + ')') + '&view=hnq&page=' + state.page +
        (sort ? '&sortby=' + encodeURIComponent(sort.search) : '');
    }

    function renderChips() {
      if (!chips) return;
      var html = '';
      if (state.q) html += '<button type="button" class="hnq-chip" data-clear="q">Từ khóa: <b>' + esc(state.q) + '</b> &times;</button>';
      F_KEYS.forEach(function (k) {
        state.f[k].forEach(function (v) {
          var i = fInput(k, v), g = i && i.closest('[data-hnq-fgroup]');
          var title = g ? g.getAttribute('data-title') : k;
          var label = i ? (i.closest('label').textContent || v).trim() : v;
          html += '<button type="button" class="hnq-chip" data-clear="' + k + '" data-val="' + esc(v) + '">' + esc(title) + ': <b>' + esc(label) + '</b> &times;</button>';
        });
      });
      if (state.q || hasF()) html += '<button type="button" class="hnq-chip" data-clear="all">Xóa bộ lọc</button>';
      chips.innerHTML = html;
      chips.hidden = !html;
    }

    function pagerHTML(page, pages) {
      if (pages <= 1) return '';
      var out = [], from = Math.max(1, page - 2), to = Math.min(pages, page + 2);
      if (page > 1) out.push('<button type="button" data-page="' + (page - 1) + '" aria-label="Trang trước">&lsaquo;</button>');
      if (from > 1) { out.push('<button type="button" data-page="1">1</button>'); if (from > 2) out.push('<span class="is-gap">…</span>'); }
      for (var i = from; i <= to; i++) out.push(i === page ? '<span class="is-current">' + i + '</span>' : '<button type="button" data-page="' + i + '">' + i + '</button>');
      if (to < pages) { if (to < pages - 1) out.push('<span class="is-gap">…</span>'); out.push('<button type="button" data-page="' + pages + '">' + pages + '</button>'); }
      if (page < pages) out.push('<button type="button" data-page="' + (page + 1) + '" aria-label="Trang sau">&rsaquo;</button>');
      return out.join('');
    }

    function load(scroll) {
      writeUrl();
      renderChips();
      var my = ++reqId;
      grid.classList.add('is-loading');
      fetch(buildUrl(), { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (html) {
        if (my !== reqId) return;
        var tmp = document.createElement('div');
        tmp.innerHTML = html;
        var meta = qs('[data-hnq-meta]', tmp);
        var total = meta ? toInt(meta.getAttribute('data-total')) : 0;
        var pages = meta ? toInt(meta.getAttribute('data-pages')) : 1;
        if (meta) meta.parentNode.removeChild(meta);
        var cards = qsa('[data-hnq-item]', tmp);
        if (!cards.length && state.page > 1 && pages >= 1) { state.page = 1; return load(scroll); }
        if (totalEl) totalEl.textContent = total;
        grid.innerHTML = cards.length ? '' : emptyResultHTML();
        cards.forEach(function (c) { grid.appendChild(c); });
        if (pager) pager.innerHTML = pagerHTML(state.page, pages);
        renderButtons();
      }).catch(function () {
        if (my !== reqId) return;
        toast('Không tải được danh sách sản phẩm, vui lòng thử lại.', true);
      }).finally(function () {
        if (my === reqId) grid.classList.remove('is-loading');
        if (scroll) {
          var top = (qs('.hnq-toolbar', root) || grid).getBoundingClientRect().top + window.pageYOffset - 130;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      });
    }

    function emptyResultHTML() {
      return '<div class="hnq-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<h3>Không tìm thấy sản phẩm phù hợp</h3><p>Thử từ khóa khác, kiểm tra lại mã hàng hoặc gửi mô tả nhu cầu để Hùng Nhi hỗ trợ đối chiếu.</p>' +
        '<a class="hnq-btn" href="' + QUOTE_URL + '#hnq-form">Gửi nhu cầu báo giá</a></div>';
    }

    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      state.q = cleanTerm(input.value); state.page = 1;
      syncControls(); load(true);
    });
    var clearBtn = form && qs('.hnq-search__clear', form);
    if (clearBtn) clearBtn.addEventListener('click', function () {
      state.q = ''; state.page = 1; syncControls(); load(false);
    });
    if (input) input.addEventListener('input', function () { form.classList.toggle('has-value', !!input.value); });
    fInputs.forEach(function (i) {
      i.addEventListener('change', function () {
        var k = i.getAttribute('data-hnq-f');
        state.f[k] = fInputs.filter(function (x) { return x.getAttribute('data-hnq-f') === k && x.checked; }).map(function (x) { return x.value; });
        state.page = 1; load(true);
      });
    });
    if (sortSel) sortSel.addEventListener('change', function () { state.sort = sortSel.value; state.page = 1; load(false); });
    if (chips) chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-clear]'); if (!b) return;
      var k = b.getAttribute('data-clear');
      if (k === 'q' || k === 'all') state.q = '';
      if (k === 'all') F_KEYS.forEach(function (x) { state.f[x] = []; });
      else if (state.f[k]) { var val = b.getAttribute('data-val'); state.f[k] = state.f[k].filter(function (x) { return x !== val; }); }
      state.page = 1; syncControls(); load(false);
    });
    if (pager) pager.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-page]');
      if (!b || !filtered()) return;
      state.page = toInt(b.getAttribute('data-page')) || 1;
      load(true);
    });

    syncControls();
    renderChips();
    if (filtered()) load(false);
  }

  /* =========================================================
     TRANG BÁO GIÁ: form gửi email qua form liên hệ Haravan
     ========================================================= */
  var PENDING_KEY = 'hnq_pending', DRAFT_KEY = 'hnq_draft';
  function ss(k, v) {
    try {
      if (v === undefined) { var r = sessionStorage.getItem(k); return r ? JSON.parse(r) : null; }
      if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  function vnNow() {
    var d = new Date();
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        .formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) {
      var v = new Date(d.getTime() + (d.getTimezoneOffset() + 420) * 60000);
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      parts = { year: v.getFullYear(), month: pad(v.getMonth() + 1), day: pad(v.getDate()), hour: pad(v.getHours()), minute: pad(v.getMinutes()), second: pad(v.getSeconds()) };
    }
    if (parts.hour === '24') parts.hour = '00';
    return parts;
  }

  function initQuoteForm() {
    var wrap = qs('[data-hnq-form-wrap]');
    if (!wrap) return;
    var form = qs('form', wrap);
    var alertBox = qs('[data-hnq-form-alert]', wrap);
    var posted = qs('[data-hnq-posted]', wrap);
    var serverErr = qs('[data-hnq-server-error]', wrap);
    var F = function (n) { return form && form.querySelector('[name="' + n + '"]'); };

    // gửi thành công (máy chủ Haravan xác nhận)
    if (posted) {
      var pending = ss(PENDING_KEY);
      showSuccess(pending && pending.code);
      if (pending) {
        ss(PENDING_KEY, null); ss(DRAFT_KEY, null);
        HNQ.clear().catch(function () {});
      }
      return;
    }
    if (!form) return;
    form.noValidate = true; // dùng thông báo lỗi tiếng Việt bên dưới

    // lỗi phía máy chủ -> khôi phục dữ liệu đã nhập
    var draft = ss(DRAFT_KEY);
    if (draft) {
      ['contact[name]', 'hnq_company', 'contact[email]', 'contact[phone]', 'hnq_needs'].forEach(function (n) {
        var el = F(n); if (el && !el.value && draft[n]) el.value = draft[n];
      });
    }
    if (serverErr || (draft && ss(PENDING_KEY))) {
      ss(PENDING_KEY, null);
      if (serverErr && alertBox) { alertBox.hidden = false; }
    }
    // Haravan trả lỗi bằng cách chuyển về /cart?form_type=...&contact[...]=... ;
    // gửi lại từ URL dài này thì /contact trả 404 -> luôn dọn URL về /cart
    cleanUrl();
    function cleanUrl() {
      if (location.search && history.replaceState) history.replaceState(null, '', location.pathname + '#hnq-form');
    }

    function setInvalid(el, bad) {
      var f = el && el.closest('.hnq-field, .hnq-consent');
      if (f) f.classList.toggle('is-invalid', !!bad);
      return !bad;
    }
    function validate() {
      var ok = true, first = null;
      var name = F('contact[name]'), email = F('contact[email]'), phone = F('contact[phone]'), needs = F('hnq_needs'), agree = F('hnq_agree');
      var checks = [
        [name, name.value.trim().length < 2],
        [email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())],
        [phone, !/^(\+?84|0)\d{8,10}$/.test(phone.value.replace(/[\s.\-()]/g, ''))],
        [needs, needs.value.trim().length < 3],
        [agree, !agree.checked]
      ];
      checks.forEach(function (c) { if (!setInvalid(c[0], c[1])) { ok = false; if (!first) first = c[0]; } });
      if (first) { first.focus(); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return ok;
    }
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.hnq-field.is-invalid, .hnq-consent.is-invalid');
      if (f) f.classList.remove('is-invalid');
    });

    function composeBody(code, t) {
      var g = function (n) { var el = F(n); return el ? el.value.trim() : ''; };
      var L = [];
      L.push('[Hùng Nhi] Yêu cầu báo giá ' + code + ' – ' + g('contact[name]'));
      L.push('');
      L.push('Chào bộ phận kinh doanh Hùng Nhi,');
      L.push('Website vừa tiếp nhận một yêu cầu tư vấn và báo giá với thông tin sau:');
      L.push('');
      L.push('Mã yêu cầu: ' + code);
      L.push('Thời gian gửi: ' + t.day + '/' + t.month + '/' + t.year + ' lúc ' + t.hour + ' giờ ' + t.minute + ' (giờ Việt Nam)');
      L.push('Nguồn gửi: ' + location.origin + QUOTE_URL);
      L.push('');
      L.push('THÔNG TIN KHÁCH HÀNG');
      L.push('Họ và tên: ' + g('contact[name]'));
      L.push('Công ty / Đơn vị: ' + (g('hnq_company') || 'Không cung cấp'));
      L.push('Số điện thoại: ' + g('contact[phone]'));
      L.push('Email: ' + g('contact[email]'));
      L.push('');
      L.push('DANH SÁCH SẢN PHẨM YÊU CẦU BÁO GIÁ');
      var items = (cart && cart.items) || [];
      if (items.length) {
        L.push('STT | Mã sản phẩm | Tên sản phẩm | Quy cách | Đơn vị | Số lượng');
        items.forEach(function (it, i) {
          var spec = isDefaultTitle(it.variant_title) ? '-' : it.variant_title;
          L.push((i + 1) + ' | ' + (it.sku || '-') + ' | ' + (it.product_title || it.title) + ' | ' + spec + ' | ' + (it.unit || '-') + ' | ' + it.quantity);
        });
        L.push('Tổng số dòng sản phẩm: ' + items.length + ' (tổng số lượng: ' + cart.item_count + ')');
      } else {
        L.push('Khách chưa chọn sản phẩm trong danh mục. Vui lòng xem mô tả nhu cầu bên dưới.');
      }
      L.push('');
      L.push('NỘI DUNG VÀ YÊU CẦU CỦA KHÁCH');
      L.push(g('hnq_needs'));
      L.push('');
      L.push('Vui lòng liên hệ khách hàng để đối chiếu mã hàng, quy cách, số lượng, giá và phương án giao nhận trước khi xác nhận báo giá.');
      L.push('Email được gửi tự động từ biểu mẫu yêu cầu báo giá trên website Hùng Nhi.');
      return L.join('\n');
    }

    // chạy ở pha capture để kiểm tra trước script reCAPTCHA của Haravan
    document.addEventListener('submit', function (e) {
      if (e.target !== form) return;
      if (form.getAttribute('data-submitting') === '1' || !validate()) {
        e.preventDefault(); e.stopImmediatePropagation();
        return;
      }
      if (!cart || qs('[data-hnq-line].is-busy')) {
        e.preventDefault(); e.stopImmediatePropagation();
        HNQ.getCart();
        toast('Danh sách sản phẩm đang được cập nhật, vui lòng bấm gửi lại sau giây lát.', true);
        return;
      }
      var t = vnNow();
      var code = 'HN-BG-' + t.year + t.month + t.day + '-' + t.hour + t.minute + t.second;
      var body = F('contact[body]');
      if (body) body.value = composeBody(code, t);
      var d = {};
      ['contact[name]', 'hnq_company', 'contact[email]', 'contact[phone]', 'hnq_needs'].forEach(function (n) { var el = F(n); if (el) d[n] = el.value; });
      ss(DRAFT_KEY, d);
      ss(PENDING_KEY, { code: code, t: Date.now() });
      // Gửi ngầm (AJAX) để tự kiểm tra phản hồi của Haravan: chỉ báo thành công khi trang trả về
      // có dấu xác nhận; lỗi / bị chặn tạm (404) thì giữ nguyên form và báo tiếng Việt.
      e.preventDefault(); e.stopImmediatePropagation();
      form.setAttribute('data-submitting', '1');
      var btn = qs('[type="submit"]', form);
      setBusy(btn, true);
      if (alertBox) alertBox.hidden = true;
      cleanUrl();
      var done = false;
      var finish = function (ok, kind) {
        if (done) return; done = true;
        form.removeAttribute('data-submitting');
        setBusy(btn, false);
        if (ok) {
          ss(PENDING_KEY, null); ss(DRAFT_KEY, null);
          showSuccess(code);
          HNQ.clear().catch(function () {});
          return;
        }
        showError(kind);
      };
      setTimeout(function () { finish(false, 'network'); }, 45000);
      freshToken(function (token) {
        if (token) qsa('input[name="g-recaptcha-response"]', form).forEach(function (i) { i.value = token; });
        var data = [];
        qsa('input, textarea, select', form).forEach(function (el) {
          if (!el.name || el.disabled) return;
          if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
          data.push(encodeURIComponent(el.name) + '=' + encodeURIComponent(el.value));
        });
        fetch(form.getAttribute('action') || '/contact', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
          body: data.join('&')
        }).then(function (r) {
          return r.text().then(function (html) {
            if (r.ok && html.indexOf('data-hnq-posted') !== -1) return finish(true);
            finish(false, (r.status === 404 || r.status === 429) ? 'busy' : 'error');
          });
        }).catch(function () { finish(false, 'network'); });
      });
    }, true);

    function setBusy(btn, on) {
      if (!btn) return;
      btn.classList.toggle('is-loading', on);
      var s = qs('span', btn);
      if (s) s.textContent = on ? 'Đang gửi yêu cầu…' : 'Gửi yêu cầu báo giá';
    }
    function showError(kind) {
      if (!alertBox) return;
      alertBox.textContent = kind === 'busy'
        ? 'Hệ thống tạm thời chưa nhận thêm yêu cầu do có nhiều lần gửi liên tiếp. Thông tin và danh sách của bạn vẫn được giữ nguyên, vui lòng thử lại sau ít phút hoặc gọi 0911681900.'
        : kind === 'network'
          ? 'Không kết nối được tới hệ thống. Thông tin và danh sách của bạn vẫn được giữ nguyên, vui lòng kiểm tra mạng rồi bấm gửi lại.'
          : 'Chưa gửi được yêu cầu (hệ thống chưa xác nhận). Thông tin và danh sách của bạn vẫn được giữ nguyên, vui lòng bấm gửi lại.';
      alertBox.hidden = false;
      alertBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    // Haravan chỉ lấy token reCAPTCHA 1 lần lúc tải trang (hết hạn sau 2 phút): lấy token mới lúc gửi
    function freshToken(cb) {
      var key = recaptchaKey(), called = false;
      var once = function (t) { if (!called) { called = true; cb(t || ''); } };
      if (!key || !window.grecaptcha || typeof grecaptcha.execute !== 'function') return once('');
      setTimeout(function () { once(''); }, 8000);
      try {
        grecaptcha.ready(function () {
          grecaptcha.execute(key, { action: 'submit' }).then(once, function () { once(''); });
        });
      } catch (err) { once(''); }
    }
  }

  function showSuccess(code) {
    var wrap = qs('[data-hnq-form-wrap]');
    if (!wrap) return;
    var succ = qs('[data-hnq-success]', wrap);
    var form = qs('form', wrap);
    if (succ) {
      succ.hidden = false;
      var codeEl = qs('[data-hnq-success-code]', succ);
      if (codeEl) { if (code) codeEl.textContent = code; else codeEl.parentNode.hidden = true; }
    }
    if (form) form.hidden = true;
    if (history.replaceState) history.replaceState(null, '', location.pathname + '#hnq-form');
    (succ || wrap).scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function recaptchaKey() {
    var src = (window.shop && window.shop.recaptcha_url) || '';
    if (!/render=/.test(src)) {
      var s = qsa('script[src*="recaptcha"]').filter(function (x) { return /render=/.test(x.src); })[0];
      src = s ? s.src : '';
    }
    var m = src.match(/[?&]render=([^&]+)/);
    return m && m[1] !== 'explicit' ? decodeURIComponent(m[1]) : '';
  }

  /* ---------------- khởi động ---------------- */
  function boot() {
    buildMini();
    initCollection();
    initQuoteForm();
    HNQ.getCart().catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
