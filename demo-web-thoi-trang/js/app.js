/* Cửu Thiên Shop – tương tác giao diện (vanilla JS) */
(function () {
  'use strict';

  const CATALOG_EDITS = window.CATALOG_EDITS || {};
  const CATEGORY_LABELS = window.CATEGORY_LABELS || {};

  function applyCatalogEdit(product) {
    if (!product || !product.id) return product;
    const edit = CATALOG_EDITS[product.id];
    if (!edit || typeof edit !== 'object') return product;
    const next = Object.assign({}, product);
    if (edit.name) next.name = String(edit.name);
    if (Number(edit.price) > 0) {
      next.price = Math.round(Number(edit.price));
      if (Number(next.originalPrice) > next.price) {
        next.discount = Math.round((1 - next.price / Number(next.originalPrice)) * 100);
      } else {
        next.originalPrice = next.price;
        next.discount = 0;
      }
    }
    if (edit.img) {
      next.img = String(edit.img);
      next.gallery = [String(edit.img)];
    }
    if (edit.hidden) next.hidden = true;
    return next;
  }

  const PRODUCTS = (window.PRODUCTS || []).map(applyCatalogEdit).filter((product) => !product.hidden);
  const CART_KEY = 'ct_cart_v1';
  const WISH_KEY = 'ct_wish_v1';
  const UPLOAD_KEY = 'ct_uploads_v1';
  const ORDER_KEY = 'ct_orders_v1';
  const NEWSLETTER_KEY = 'ct_newsletters_v1';
  const CONTACT_KEY = 'ct_contacts_v1';
  const CUSTOMER_KEY = 'ct_customer_v1';
  const UPLOAD_LIMIT = 1000;
  const BULK_UPLOAD_LIMIT = 100;
  const PRICE_TIERS = {
    A: { min: 100000, max: 200000, label: '100.000 – 200.000 ₫' },
    B: { min: 200000, max: 300000, label: '200.000 – 300.000 ₫' },
    C: { min: 300000, max: 400000, label: '300.000 – 400.000 ₫' },
    D: { min: 400000, max: 700000, label: '400.000 – 700.000 ₫' },
    E: { min: 700000, max: 2000000, label: '700.000 – 2.000.000 ₫' }
  };
  const SHIPPING_FEE = 30000;
  const FREE_SHIPPING_FROM = 500000;
  const COUPONS = {
    WELCOME10: {
      type: 'percent',
      value: 10,
      maxDiscount: 50000,
      minSubtotal: 200000,
      label: 'Giảm 10% tối đa 50.000 ₫'
    },
    FREESHIP: {
      type: 'shipping',
      minSubtotal: 300000,
      label: 'Miễn phí vận chuyển'
    }
  };
  const COUPON_HINT = 'WELCOME10: giảm 10% (tối đa 50.000 ₫) cho đơn từ 200.000 ₫. FREESHIP: miễn phí vận chuyển cho đơn từ 300.000 ₫.';

  const ORDER_STATUS_LABELS = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    shipping: 'Đang giao',
    completed: 'Hoàn tất',
    cancelled: 'Đã hủy'
  };
  const PAYMENT_STATUS_LABELS = {
    unpaid: 'Chưa thanh toán',
    pending_verification: 'Chờ xác nhận chuyển khoản',
    paid: 'Đã thanh toán',
    refunded: 'Đã hoàn tiền'
  };
  const PAYMENT_METHOD_LABELS = {
    cod: 'Thanh toán khi nhận hàng (COD)',
    bank: 'Chuyển khoản ngân hàng',
    card: 'Thẻ tín dụng / ghi nợ'
  };
  const ORDER_STATUSES = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];
  const PAYMENT_STATUSES = ['unpaid', 'pending_verification', 'paid', 'refunded'];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = (n) => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';
  function computeCoupon(rawCode, subtotal, baseShipping) {
    const code = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      return { ok: true, code: '', label: '', discount: 0, shippingFee: baseShipping, total: subtotal + baseShipping };
    }
    const coupon = COUPONS[code];
    if (!coupon) return { ok: false, error: 'Mã giảm giá không tồn tại. Thử WELCOME10 hoặc FREESHIP.' };
    if (subtotal < coupon.minSubtotal) {
      return { ok: false, error: 'Mã ' + code + ' chỉ áp dụng cho đơn từ ' + money(coupon.minSubtotal) + '.' };
    }
    let discount = 0;
    let shippingFee = baseShipping;
    if (coupon.type === 'percent') {
      discount = Math.min(Math.round(subtotal * coupon.value / 100), coupon.maxDiscount || Infinity);
    } else if (coupon.type === 'shipping') {
      shippingFee = 0;
    }
    return {
      ok: true,
      code,
      label: coupon.label,
      discount,
      shippingFee,
      total: Math.max(0, subtotal - discount + shippingFee)
    };
  }
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normalize = (s) =>
    String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const param = (key) => new URLSearchParams(location.search).get(key) || '';

  function readJSON(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  const UPLOAD_API = 'api/uploads';
  const ORDER_API = 'api/orders';
  const INVENTORY_API = 'api/inventory';
  const CATALOG_API = 'api/catalog';
  const ADMIN_EDIT_KEY = 'ct_admin_edit_v1';

  let adminSession = { authenticated: false, user: null, expiresAt: 0, checked: false };
  let adminEditMode = readSessionFlag(ADMIN_EDIT_KEY, true);

  function readSessionFlag(key, fallback) {
    try {
      const value = sessionStorage.getItem(key);
      return value == null ? fallback : value === '1';
    } catch (e) {
      return fallback;
    }
  }
  function writeSessionFlag(key, value) {
    try { sessionStorage.setItem(key, value ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function normalizeUploads(list) {
    return Array.isArray(list)
      ? list
          .filter((item) => item && item.photo && item.name)
          .map((item) => Object.assign({}, item, {
            publishTarget: item.publishTarget === 'floor' ? 'floor' : 'both',
            shoulder: Number(item.shoulder) || 0,
            sleeve: Number(item.sleeve) || 0,
            fit: String(item.fit || 'Regular')
          }))
      : [];
  }
  function getLocalUploads() {
    return normalizeUploads(readJSON(UPLOAD_KEY, []));
  }
  function saveLocalUploads(list) {
    try { localStorage.setItem(UPLOAD_KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }

  let uploadsCache = null;
  let uploadsSource = 'local';
  let inventoryCache = {};
  let inventoryLoaded = false;
  function setUploadsCache(list, source) {
    uploadsCache = normalizeUploads(list);
    uploadsSource = source;
    return uploadsCache;
  }
  function normalizeInventory(data) {
    const source = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    const result = {};
    Object.keys(source).forEach((id) => {
      const entry = source[id];
      if (!entry || typeof entry !== 'object') return;
      if (entry.status !== 'reserved' && entry.status !== 'sold') return;
      result[id] = Object.assign({}, entry, {
        status: entry.status,
        orderId: String(entry.orderId || ''),
        name: String(entry.name || ''),
        img: String(entry.img || ''),
        price: Number(entry.price) || 0,
        updatedAt: Number(entry.updatedAt) || 0
      });
    });
    return result;
  }
  async function loadInventory(force) {
    if (inventoryLoaded && !force) return inventoryCache;
    if (canUseUploadApi()) {
      try {
        const response = await fetch(INVENTORY_API + '?t=' + Date.now(), { cache: 'no-store' });
        if (response.ok) {
          const data = await response.json();
          inventoryCache = normalizeInventory(data.items);
          inventoryLoaded = true;
          return inventoryCache;
        }
      } catch (e) { /* server chưa bật */ }
    }
    inventoryCache = {};
    inventoryLoaded = true;
    return inventoryCache;
  }
  function inventoryFor(id) {
    return inventoryCache[id] || null;
  }
  function isProductHidden(id) {
    const edit = CATALOG_EDITS[id];
    if (edit && edit.hidden) return true;
    const entry = inventoryCache[id];
    return !!entry && (entry.status === 'reserved' || entry.status === 'sold');
  }
  function canUseUploadApi() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }

  function updateStorageNote() {
    const badge = $('#storageBadge');
    const note = $('#storageNote');
    const server = uploadsSource === 'server';
    if (badge) badge.textContent = server ? 'Cửu Thiên · lưu máy chủ' : 'Cửu Thiên · lưu máy này';
    if (note) {
      note.textContent = server
        ? 'Ảnh và thông tin lưu trên máy chủ của Cửu Thiên Shop – mọi thiết bị cùng WiFi xem được.'
        : 'Chưa kết nối máy chủ – ảnh chỉ lưu tạm trên trình duyệt này.';
    }
  }

  async function loadUploads(force) {
    const inventoryPromise = loadInventory(force);
    if (uploadsCache && !force) {
      await inventoryPromise;
      return uploadsCache;
    }
    if (canUseUploadApi()) {
      try {
        const response = await fetch(UPLOAD_API + '?t=' + Date.now(), { cache: 'no-store' });
        if (response.ok) {
          const data = await response.json();
          const list = setUploadsCache(data.items, 'server');
          await inventoryPromise;
          return list;
        }
      } catch (e) { /* server chưa bật – dùng bản lưu trên máy */ }
    }
    const local = setUploadsCache(getLocalUploads(), 'local');
    await inventoryPromise;
    return local;
  }

  async function createUpload(item) {
    if (canUseUploadApi()) {
      try {
        const response = await fetch(UPLOAD_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item)
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok && data.item) {
          setUploadsCache(data.items || (uploadsCache || []).concat(data.item), 'server');
          return { ok: true, item: data.item, source: 'server' };
        }
        if (response.status === 401) {
          goAdminLogin();
          return { ok: false, error: data.error || 'Phiên đăng nhập đã hết hạn.' };
        }
        if (response.status === 400 || response.status === 409 || response.status === 413) {
          return { ok: false, error: data.error || 'Không đăng được món đồ.' };
        }
      } catch (e) { /* server chưa bật – lưu tạm trên máy */ }
    }
    const uploads = getLocalUploads();
    if (uploads.length >= UPLOAD_LIMIT) {
      return { ok: false, error: 'Web tối đa ' + UPLOAD_LIMIT + ' món – gỡ bớt để đăng thêm.' };
    }
    const localItem = Object.assign({}, item, { id: 'up-' + Date.now(), createdAt: Date.now() });
    const next = uploads.concat(localItem);
    if (!saveLocalUploads(next)) {
      return { ok: false, error: 'Bộ nhớ trình duyệt đã đầy – gỡ bớt món đã đăng rồi thử lại.' };
    }
    setUploadsCache(next, 'local');
    return { ok: true, item: localItem, source: 'local' };
  }

  async function createBulkUpload(payload) {
    if (!canUseUploadApi()) {
      return { ok: false, error: 'Cần chạy server để đăng lô hàng. Mở web qua http://localhost:5500.' };
    }
    try {
      const response = await fetch(UPLOAD_API + '/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.items) {
        setUploadsCache(data.items, 'server');
        return { ok: true, created: data.created || [], items: data.items, source: 'server' };
      }
      if (response.status === 401) goAdminLogin();
      return { ok: false, error: data.error || 'Không đăng được lô hàng.' };
    } catch (e) {
      return { ok: false, error: 'Không kết nối được máy chủ. Kiểm tra server rồi thử lại.' };
    }
  }

  async function deleteUpload(id) {
    if (canUseUploadApi() && uploadsSource === 'server') {
      try {
        const response = await fetch(UPLOAD_API + '/' + encodeURIComponent(id), { method: 'DELETE' });
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          setUploadsCache(data.items || (uploadsCache || []).filter((item) => item.id !== id), 'server');
          return { ok: true, source: 'server' };
        }
        if (response.status === 401) {
          goAdminLogin();
          return { ok: false, error: data.error || 'Phiên đăng nhập đã hết hạn.' };
        }
        return { ok: false, error: data.error || 'Không gỡ được món đồ.' };
      } catch (e) {
        return { ok: false, error: 'Không kết nối được server để gỡ món.' };
      }
    }
    const uploads = getLocalUploads();
    const next = uploads.filter((item) => item.id !== id);
    if (next.length === uploads.length) return { ok: false, error: 'Không tìm thấy món cần gỡ.' };
    saveLocalUploads(next);
    setUploadsCache(next, 'local');
    return { ok: true, source: 'local' };
  }

  /* ---------------- Toast ---------------- */
  let toastEl = null;
  let toastTimer = null;
  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* ---------------- Info modal ---------------- */
  let infoModalEl = null;

  function ensureInfoModal() {
    if (infoModalEl) return infoModalEl;
    const wrapper = document.createElement('div');
    wrapper.innerHTML =
      '<div class="info-backdrop" id="infoBackdrop"></div>' +
      '<section class="info-modal" id="infoModal" role="dialog" aria-modal="true" aria-labelledby="infoTitle">' +
      '  <div class="info-modal-head">' +
      '    <h3 id="infoTitle"></h3>' +
      '    <button type="button" id="infoClose" aria-label="Đóng"><svg class="icon"><use href="#i-close"></use></svg></button>' +
      '  </div>' +
      '  <div class="info-modal-body" id="infoBody"></div>' +
      '</section>';
    document.body.appendChild(wrapper);
    infoModalEl = $('#infoModal');
    $('#infoClose').addEventListener('click', closeInfo);
    $('#infoBackdrop').addEventListener('click', closeInfo);
    $('#infoBody').addEventListener('click', (event) => {
      if (event.target.closest('[data-info-close]')) {
        closeInfo();
        return;
      }
      handleInfoAction(event).catch((error) => {
        console.error(error);
        toast('Không tải được thông tin. Thử lại nhé.');
      });
    });
    return infoModalEl;
  }

  function openInfo(title, html, options) {
    ensureInfoModal();
    $('#infoTitle').textContent = title;
    $('#infoBody').innerHTML = html;
    infoModalEl.classList.toggle('wide', !!(options && options.wide));
    $('#infoBackdrop').classList.add('open');
    infoModalEl.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeInfo() {
    if (!infoModalEl) return;
    $('#infoBackdrop').classList.remove('open');
    infoModalEl.classList.remove('open');
    if (!$('#cartDrawer') || !$('#cartDrawer').classList.contains('open')) document.body.style.overflow = '';
  }

  function formatTime(ts) {
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      }).format(new Date(ts));
    } catch (e) {
      return '';
    }
  }

  function getOrders() {
    const list = readJSON(ORDER_KEY, []);
    return Array.isArray(list) ? list.filter((order) => order && order.id) : [];
  }

  function saveLocalOrders(list) {
    writeJSON(ORDER_KEY, (Array.isArray(list) ? list : []).slice(0, 60));
  }

  function makeCustomerId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return 'kh-' + window.crypto.randomUUID();
    }
    return 'kh-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function getCustomer() {
    let customer = readJSON(CUSTOMER_KEY, null);
    if (!customer || typeof customer !== 'object' || !customer.id) {
      customer = {
        id: makeCustomerId(),
        name: '',
        phone: '',
        email: '',
        address: '',
        signedIn: false
      };
      writeJSON(CUSTOMER_KEY, customer);
    }
    if (typeof customer.signedIn !== 'boolean') customer.signedIn = false;
    return customer;
  }

  function saveCustomer(patch) {
    const customer = Object.assign(getCustomer(), patch || {});
    writeJSON(CUSTOMER_KEY, customer);
    return customer;
  }

  function canUseOrderApi() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }

  function apiUnavailable(error) {
    return !error || !error.status || [404, 405, 501].includes(error.status);
  }

  async function orderRequest(path, options) {
    const response = await fetch(ORDER_API + path, options || {});
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) goAdminLogin();
      const error = new Error(data.error || 'Máy chủ đơn hàng trả lỗi.');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  let orderCache = {};

  function cacheOrders(list) {
    (Array.isArray(list) ? list : []).forEach((order) => {
      if (order && order.id) orderCache[order.id] = order;
    });
  }

  function getCachedOrder(id) {
    return orderCache[id] || null;
  }

  async function fetchOrders() {
    const customerId = getCustomer().id;
    if (canUseOrderApi()) {
      try {
        const data = await orderRequest('?customerId=' + encodeURIComponent(customerId), { cache: 'no-store' });
        const orders = Array.isArray(data.orders) ? data.orders : [];
        cacheOrders(orders);
        return { orders, source: 'server' };
      } catch (e) { /* server chưa bật – dùng đơn lưu trên máy */ }
    }
    const orders = getOrders().slice().sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    cacheOrders(orders);
    return { orders, source: 'local' };
  }

  async function fetchAdminOrders() {
    if (!canUseOrderApi()) {
      const orders = getOrders().slice().sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
      cacheOrders(orders);
      return { orders, source: 'local' };
    }
    const data = await orderRequest('?admin=1', { cache: 'no-store' });
    const orders = Array.isArray(data.orders) ? data.orders : [];
    cacheOrders(orders);
    return { orders, source: 'server' };
  }

  function buildLocalOrder(payload) {
    const items = (Array.isArray(payload.items) ? payload.items : []).map((item) => ({
      id: String(item.id || ''),
      name: String(item.name || ''),
      img: String(item.img || ''),
      size: String(item.size || ''),
      qty: Math.max(1, Number(item.qty) || 1),
      price: Math.max(0, Number(item.price) || 0)
    })).filter((item) => item.name && item.price > 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const baseShipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    const coupon = computeCoupon(payload.couponCode, subtotal, baseShipping);
    const now = Date.now();
    const date = String(new Date().getFullYear()).slice(-2) +
      String(new Date().getMonth() + 1).padStart(2, '0') +
      String(new Date().getDate()).padStart(2, '0');
    return {
      id: 'DH-' + date + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      customerId: payload.customerId,
      customer: payload.customer,
      items,
      subtotal,
      shippingFee: coupon.shippingFee,
      discount: coupon.discount,
      couponCode: coupon.code,
      couponLabel: coupon.label,
      total: coupon.total,
      paymentMethod: payload.paymentMethod || 'cod',
      paymentStatus: 'unpaid',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      history: [{ status: 'pending', at: now, note: 'Đơn hàng được tạo' }]
    };
  }

  async function createOrder(payload) {
    const precheck = totalsFor(Array.isArray(payload.items) ? payload.items : [], payload.couponCode);
    if (precheck.couponError) return { ok: false, error: precheck.couponError };
    if (canUseOrderApi()) {
      try {
        const data = await orderRequest('', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (data.order) {
          cacheOrders([data.order]);
          await loadInventory(true);
          return { ok: true, order: data.order, source: 'server' };
        }
      } catch (e) {
        if (!apiUnavailable(e)) return { ok: false, error: e.message };
      }
    }
    const order = buildLocalOrder(payload);
    const orders = getOrders();
    orders.unshift(order);
    saveLocalOrders(orders);
    cacheOrders([order]);
    return { ok: true, order, source: 'local' };
  }

  function localOrderAction(id, updater) {
    const orders = getOrders();
    const order = orders.find((entry) => entry.id === id);
    if (!order) return { ok: false, error: 'Không tìm thấy đơn hàng trên máy này.' };
    updater(order);
    saveLocalOrders(orders);
    cacheOrders([order]);
    return { ok: true, order };
  }

  async function payOrder(order, method, details) {
    const payload = Object.assign({ customerId: getCustomer().id, method }, details || {});
    if (canUseOrderApi()) {
      try {
        const data = await orderRequest('/' + encodeURIComponent(order.id) + '/pay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (data.order) {
          cacheOrders([data.order]);
          return { ok: true, order: data.order, message: data.message || '', source: 'server' };
        }
      } catch (e) {
        if (!apiUnavailable(e)) return { ok: false, error: e.message };
      }
    }
    try {
      return localOrderAction(order.id, (entry) => {
        const now = Date.now();
        if (entry.status === 'cancelled') throw new Error('Đơn đã hủy, không thể thanh toán.');
        if (entry.paymentStatus === 'paid') return;
        if (method === 'card') {
          const last4 = String((details && details.last4) || '').replace(/\D/g, '').slice(-4);
          if (!/^\d{4}$/.test(last4)) throw new Error('Thông tin thẻ chưa hợp lệ.');
          entry.paymentMethod = 'card';
          entry.paymentStatus = 'paid';
          entry.paymentLast4 = last4;
          entry.paidAt = now;
          if (entry.status === 'pending') entry.status = 'confirmed';
          entry.history = (entry.history || []).concat({ status: 'confirmed', at: now, note: 'Thanh toán thẻ thành công (•••• ' + last4 + ')' });
        } else if (method === 'bank') {
          entry.paymentMethod = 'bank';
          entry.paymentStatus = 'pending_verification';
          entry.history = (entry.history || []).concat({ status: entry.status, at: now, note: 'Khách báo đã chuyển khoản – chờ Cửu Thiên xác nhận' });
        } else {
          throw new Error('Phương thức thanh toán không hợp lệ.');
        }
        entry.updatedAt = now;
      });
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  async function cancelOrder(order, reason) {
    const payload = { action: 'cancel', customerId: getCustomer().id, reason: reason || 'Khách hủy đơn' };
    if (canUseOrderApi()) {
      try {
        const data = await orderRequest('/' + encodeURIComponent(order.id), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (data.order) {
          cacheOrders([data.order]);
          await loadInventory(true);
          return { ok: true, order: data.order, source: 'server' };
        }
      } catch (e) {
        if (!apiUnavailable(e)) return { ok: false, error: e.message };
      }
    }
    const orders = getOrders();
    const entry = orders.find((item) => item.id === order.id);
    if (!entry) return { ok: false, error: 'Không tìm thấy đơn hàng trên máy này.' };
    if (!['pending', 'confirmed'].includes(entry.status)) {
      return { ok: false, error: 'Đơn đang giao hoặc đã hoàn tất, không thể hủy.' };
    }
    const now = Date.now();
    entry.status = 'cancelled';
    if (entry.paymentStatus === 'paid' || entry.paymentStatus === 'pending_verification') entry.paymentStatus = 'refunded';
    entry.cancelledAt = now;
    entry.cancelReason = payload.reason;
    entry.updatedAt = now;
    entry.history = (entry.history || []).concat({ status: 'cancelled', at: now, note: payload.reason });
    saveLocalOrders(orders);
    cacheOrders([entry]);
    return { ok: true, order: entry, source: 'local' };
  }

  async function adminUpdateOrder(order, patch) {
    const payload = Object.assign({ admin: true }, patch || {});
    if (canUseOrderApi()) {
      try {
        const data = await orderRequest('/' + encodeURIComponent(order.id), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (data.order) {
          cacheOrders([data.order]);
          await loadInventory(true);
          return { ok: true, order: data.order, source: 'server' };
        }
      } catch (e) {
        if (!apiUnavailable(e)) return { ok: false, error: e.message };
      }
    }
    const orders = getOrders();
    const entry = orders.find((item) => item.id === order.id);
    if (!entry) return { ok: false, error: 'Không tìm thấy đơn hàng trên máy này.' };
    const now = Date.now();
    let changed = false;
    if (patch.status && ORDER_STATUSES.includes(patch.status)) {
      entry.status = patch.status;
      if (patch.status === 'cancelled' && (entry.paymentStatus === 'paid' || entry.paymentStatus === 'pending_verification')) {
        entry.paymentStatus = 'refunded';
      }
      entry.history = (entry.history || []).concat({ status: patch.status, at: now, note: patch.note || 'Cửu Thiên cập nhật trạng thái' });
      changed = true;
    }
    if (patch.paymentStatus && PAYMENT_STATUSES.includes(patch.paymentStatus)) {
      entry.paymentStatus = patch.paymentStatus;
      if (patch.paymentStatus === 'paid') entry.paidAt = now;
      entry.history = (entry.history || []).concat({ status: entry.status, at: now, note: 'Cửu Thiên cập nhật thanh toán: ' + patch.paymentStatus });
      changed = true;
    }
    if (!changed) return { ok: false, error: 'Không có thay đổi hợp lệ.' };
    entry.updatedAt = now;
    saveLocalOrders(orders);
    cacheOrders([entry]);
    return { ok: true, order: entry, source: 'local' };
  }

  function statusBadge(status) {
    return '<span class="status-badge st-' + esc(status) + '">' + esc(ORDER_STATUS_LABELS[status] || status || '—') + '</span>';
  }

  function paymentBadge(order) {
    const status = order.paymentStatus || 'unpaid';
    return '<span class="pay-badge pay-' + esc(status) + '">' + esc(PAYMENT_STATUS_LABELS[status] || status) + '</span>';
  }

  function paymentMethodLabel(method) {
    return PAYMENT_METHOD_LABELS[method] || 'Thanh toán khi nhận hàng (COD)';
  }

  function canCancelOrder(order) {
    return order && ['pending', 'confirmed'].includes(order.status);
  }

  function orderLinesHTML(order) {
    return (order.items || [])
      .map(
        (line) =>
          '<div class="order-line">' +
          '<img src="' + esc(line.img || '') + '" alt="">' +
          '<div><b>' + esc(line.name) + '</b><span>Size ' + esc(line.size || '—') + ' · SL ' + (Number(line.qty) || 1) + '</span></div>' +
          '<strong>' + money(Number(line.price) * (Number(line.qty) || 1)) + '</strong>' +
          '</div>'
      )
      .join('');
  }

  function orderTotalsHTML(order) {
    const discount = Number(order.discount) || 0;
    return (
      '<div class="order-money">' +
      '<div><span>Tạm tính</span><b>' + money(Number(order.subtotal) || 0) + '</b></div>' +
      '<div><span>Phí vận chuyển</span><b>' + (Number(order.shippingFee) ? money(Number(order.shippingFee)) : 'Miễn phí') + '</b></div>' +
      (order.couponCode
        ? '<div class="order-discount"><span>Mã ' + esc(order.couponCode) + '</span><b>' +
          (discount ? '-' + money(discount) : 'Đã áp dụng') + '</b></div>'
        : '') +
      '<div class="order-total"><span>Tổng cộng</span><b>' + money(Number(order.total) || 0) + '</b></div>' +
      '</div>'
    );
  }

  async function openAccount() {
    const customer = getCustomer();
    if (!customer.signedIn) {
      openAuthModal('customer');
      return;
    }
    openInfo('Tài khoản & đơn hàng', '<p class="info-note">Đang tải đơn hàng…</p>');
    const [result] = await Promise.all([fetchOrders(), loadUploads()]);
    const wished = getWish().map(findProductById).filter(Boolean).slice(0, 5);
    const orders = result.orders || [];
    const spent = orders
      .filter((order) => order.status !== 'cancelled')
      .reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const latest = orders.slice(0, 10);
    const html =
      '<div class="account-card">' +
      '  <div class="account-avatar"><svg class="icon"><use href="#i-user"></use></svg></div>' +
      '  <div><b>' + esc(customer.name || 'Khách') + '</b><span>' +
      (customer.phone ? esc(customer.phone) + ' · ' : '') +
      (customer.address ? esc(customer.address) : 'Thông tin nhận hàng sẽ được lưu sau lần đặt hàng đầu tiên.') +
      '</span></div>' +
      '</div>' +
      '<div class="account-grid">' +
      '  <div><b>' + cartCount() + '</b><span>món trong giỏ</span></div>' +
      '  <div><b>' + getWish().length + '</b><span>món yêu thích</span></div>' +
      '  <div><b>' + orders.length + '</b><span>đơn hàng</span></div>' +
      '  <div><b>' + money(spent) + '</b><span>tổng chi (trừ đơn hủy)</span></div>' +
      '</div>' +
      '<h4>Đơn hàng của tôi</h4>' +
      (latest.length
        ? '<div class="account-orders">' + latest
            .map(
              (order) =>
                '<button class="account-order" type="button" data-order-view="' + esc(order.id) + '">' +
                '<div><b>#' + esc(order.id) + '</b><span>' + formatTime(order.createdAt) + ' · ' + (order.items || []).length + ' món · ' + esc(paymentMethodLabel(order.paymentMethod)) + '</span>' + statusBadge(order.status) + '</div>' +
                '<div class="account-order-right"><strong>' + money(Number(order.total) || 0) + '</strong>' + paymentBadge(order) + '</div>' +
                '</button>'
            )
            .join('') + '</div>'
        : '<p class="info-note">Chưa có đơn hàng. Thêm món vào giỏ rồi bấm “Đặt hàng” để bắt đầu.</p>') +
      '<h4>Món yêu thích</h4>' +
      (wished.length
        ? wished
            .map(
              (product) =>
                '<a class="account-wish" href="product.html?id=' + product.id + '">' +
                '<img src="' + product.img + '" alt="">' +
                '<div><b>' + esc(product.name) + '</b><span>Size ' + esc(product.sizes.join('/')) + ' · ' + esc(product.condition) + '</span></div>' +
                '<strong>' + money(product.price) + '</strong>' +
                '</a>'
            )
            .join('')
        : '<p class="info-note">Chưa có món yêu thích. Bấm biểu tượng trái tim trên thẻ sản phẩm để lưu.</p>') +
      '<div class="info-actions">' +
      '  <a class="btn sm" href="category.html">Tiếp tục mua sắm</a>' +
      '  <button class="btn ghost sm" type="button" data-notify>Thông báo</button>' +
      '  <button class="btn ghost sm" type="button" data-account-logout>Đăng xuất</button>' +
      '  <button class="btn ghost sm" type="button" data-account-clear>Xóa dữ liệu trên máy</button>' +
      '</div>' +
      '<p class="info-note">' +
      (result.source === 'server'
        ? 'Đơn hàng được lưu trên máy chủ và gắn với trình duyệt này. Bạn có thể theo dõi trạng thái ngay tại đây.'
        : 'Chưa kết nối máy chủ – đơn hàng chỉ lưu trên trình duyệt này. Chạy server để đơn được lưu tập trung.') +
      ' Mọi thông tin thanh toán đều được bảo mật.</p>';
    openInfo('Tài khoản & đơn hàng', html);

    const logoutButton = $('#infoBody [data-account-logout]');
    if (logoutButton) {
      logoutButton.addEventListener('click', () => {
        customerLogout();
        closeInfo();
      });
    }

    const clearButton = $('#infoBody [data-account-clear]');
    if (clearButton) {
      clearButton.addEventListener('click', () => {
        [CART_KEY, WISH_KEY, ORDER_KEY, NEWSLETTER_KEY, CONTACT_KEY].forEach((key) => {
          try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
        });
        updateCartBadge();
        renderCart();
        toast('Đã xóa giỏ hàng và dữ liệu lưu trên trình duyệt này.');
        openAccount();
      });
    }
  }

  async function openNotifications() {
    const [orderResult] = await Promise.all([fetchOrders(), loadUploads()]);
    const orders = (orderResult.orders || []).slice(0, 5);
    const uploads = (uploadsCache || []).slice(0, 3);
    const rows = [];
    orders.forEach((order) => {
      rows.push(
        '<div class="notify-row">' +
        '<span class="notify-icon"><svg class="icon"><use href="#i-bag"></use></svg></span>' +
        '<div><b>Đơn #' + esc(order.id) + ' · ' + esc(ORDER_STATUS_LABELS[order.status] || order.status) + '</b>' +
        '<span>' + formatTime(order.updatedAt || order.createdAt) + ' · ' + money(Number(order.total) || 0) + ' · ' + esc(PAYMENT_STATUS_LABELS[order.paymentStatus] || '') + '</span></div>' +
        '</div>'
      );
    });
    uploads.forEach((upload) => {
      rows.push(
        '<div class="notify-row">' +
        '<span class="notify-icon"><svg class="icon"><use href="#i-camera"></use></svg></span>' +
        '<div><b>Món mới: “' + esc(upload.name) + '” vừa lên kệ</b>' +
        '<span>' + formatTime(upload.createdAt) + ' · ' + money(Number(upload.price) || 0) + '</span></div>' +
        '</div>'
      );
    });
    if (!rows.length) {
      rows.push(
        '<div class="notify-row">' +
        '<span class="notify-icon"><svg class="icon"><use href="#i-spark"></use></svg></span>' +
        '<div><b>Chào mừng bạn đến với Cửu Thiên Shop</b><span>Đơn hàng và sản phẩm mới sẽ xuất hiện tại đây.</span></div>' +
        '</div>'
      );
    }
    openInfo(
      'Thông báo',
      '<div class="notify-list">' + rows.join('') + '</div>' +
      '<p class="info-note">Thông báo được tổng hợp từ đơn hàng và sản phẩm mới.</p>'
    );
  }


  function getWish() {
    const list = readJSON(WISH_KEY, []);
    return Array.isArray(list) ? list : [];
  }
  function isWished(id) { return getWish().includes(id); }
  function toggleWish(id) {
    const list = getWish();
    const index = list.indexOf(id);
    if (index >= 0) { list.splice(index, 1); toast('Đã bỏ khỏi danh sách yêu thích'); }
    else { list.push(id); toast('Đã lưu vào danh sách yêu thích'); }
    writeJSON(WISH_KEY, list);
    $$('[data-wish="' + id + '"]').forEach((btn) => btn.classList.toggle('active', isWished(id)));
  }

  function uploadToProduct(upload) {
    const category = ['shirt2h', 'quan', 'ao', 'brand'].includes(upload.category) ? upload.category : 'ao';
    const price = Number(upload.price) || 0;
    return {
      id: upload.id,
      code: upload.code || '',
      name: upload.name,
      brand: upload.brand || 'Cửu Thiên Shop',
      price,
      originalPrice: price,
      discount: 0,
      img: upload.photo,
      gallery: [upload.photo],
      sizes: [upload.size || 'Freesize'],
      colors: [upload.color || 'Đang cập nhật'],
      material: upload.material || 'Đang cập nhật',
      fit: upload.fit || 'Regular',
      width: Number(upload.width) || 0,
      length: Number(upload.length) || 0,
      shoulder: Number(upload.shoulder) || 0,
      sleeve: Number(upload.sleeve) || 0,
      origin: 'Cửu Thiên tuyển chọn',
      condition: upload.condition || 'Like new',
      authenticated: category === 'brand',
      adminUpload: true,
      publishTarget: upload.publishTarget === 'floor' ? 'floor' : 'both',
      createdAt: Number(upload.createdAt) || 0,
      desc: upload.desc || 'Món đồ đã được Cửu Thiên kiểm tra form và đo kích thước trước khi lên kệ.',
      measurementsKnown: !!(Number(upload.shoulder) || Number(upload.width) || Number(upload.length) || Number(upload.sleeve)),
      sold: 0,
      rating: 5,
      reviews: 0,
      cats: [category]
    };
  }

  function catalogProducts() {
    return PRODUCTS.concat((uploadsCache || getLocalUploads()).map(uploadToProduct))
      .filter((product) => !isProductHidden(product.id));
  }

  function sizeMeasurements(size) {
    const table = {
      S: { shoulder: 43, width: 50, length: 69, sleeve: 60 },
      M: { shoulder: 45, width: 53, length: 71, sleeve: 61 },
      L: { shoulder: 47, width: 56, length: 73, sleeve: 62 },
      XL: { shoulder: 49, width: 59, length: 75, sleeve: 63 },
      XXL: { shoulder: 51, width: 62, length: 77, sleeve: 64 },
      '29': { shoulder: 0, width: 38, length: 96, sleeve: 0 },
      '30': { shoulder: 0, width: 40, length: 98, sleeve: 0 },
      '31': { shoulder: 0, width: 42, length: 100, sleeve: 0 },
      '32': { shoulder: 0, width: 44, length: 102, sleeve: 0 },
      '34': { shoulder: 0, width: 46, length: 104, sleeve: 0 }
    };
    return table[String(size || '').toUpperCase()] || table.M;
  }

  function productMeasurements(product) {
    if (product.adminUpload && !product.measurementsKnown) {
      return { shoulder: 0, width: 0, length: 0, sleeve: 0 };
    }
    const base = sizeMeasurements((product.sizes && product.sizes[0]) || 'M');
    return {
      shoulder: Number(product.shoulder) || base.shoulder,
      width: Number(product.width) || base.width,
      length: Number(product.length) || base.length,
      sleeve: Number(product.sleeve) || base.sleeve
    };
  }

  function getUploadProduct(id) {
    const list = (uploadsCache || getLocalUploads()).filter((item) => item && item.id === id);
    return list.length ? uploadToProduct(list[0]) : null;
  }

  function findProductById(id) {
    if (isProductHidden(id)) return null;
    const product = PRODUCTS.find((item) => item.id === id);
    return product || getUploadProduct(id);
  }

  function resolveCartProduct(line) {
    const product = findProductById(line.id);
    if (product) return product;
    return {
      id: line.id,
      name: line.name || 'Sản phẩm',
      brand: line.brand || 'Cửu Thiên',
      price: Number(line.price) || 0,
      originalPrice: Number(line.price) || 0,
      discount: 0,
      img: line.img || '',
      gallery: [line.img || ''],
      sizes: [line.size || '—'],
      colors: [],
      material: '',
      origin: 'Cửu Thiên Shop',
      condition: line.condition || 'Like new',
      authenticated: false,
      desc: '',
      sold: 0,
      rating: 5,
      reviews: 0,
      cats: ['ao']
    };
  }

  /* ---------------- Cart ---------------- */
  function getCart() {
    const list = readJSON(CART_KEY, []);
    return Array.isArray(list) ? list.filter((l) => l && l.id) : [];
  }
  function saveCart(cart) {
    writeJSON(CART_KEY, cart);
    updateCartBadge();
    renderCart();
  }
  function cartCount() {
    return getCart().reduce((sum, line) => sum + (Number(line.qty) || 1), 0);
  }
  function updateCartBadge() {
    const count = cartCount();
    $$('[data-cart-count]').forEach((el) => {
      el.textContent = count;
      el.style.display = count > 0 ? 'grid' : 'none';
      const trigger = el.closest('[data-cart-open]');
      if (trigger) trigger.setAttribute('aria-label', count > 0 ? 'Giỏ hàng, ' + count + ' sản phẩm' : 'Giỏ hàng');
    });
  }
  function addToCart(id, size, qty, options) {
    const product = (options && options.product) || findProductById(id);
    if (!product) {
      toast('Không tìm thấy sản phẩm – thử tải lại trang.');
      return;
    }
    const cart = getCart();
    const amount = Math.max(1, Number(qty) || 1);
    const existing = cart.find((line) => line.id === id && line.size === size);
    const snapshot = {
      name: product.name,
      img: product.img,
      price: Number(product.price) || 0,
      condition: product.condition || 'Like new'
    };
    if (existing) {
      existing.qty = Math.min(9, (Number(existing.qty) || 1) + amount);
      Object.assign(existing, snapshot);
    } else {
      cart.push(Object.assign({ id, size, qty: Math.min(9, amount) }, snapshot));
    }
    saveCart(cart);
    toast('Đã thêm vào giỏ hàng');
    if (options && options.checkout) openCheckout();
    else if (!options || !options.silent) openCart();
  }
  function openCart() {
    renderCart();
    const drawer = $('#cartDrawer');
    const backdrop = $('#cartBackdrop');
    if (drawer) drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    const drawer = $('#cartDrawer');
    const backdrop = $('#cartBackdrop');
    if (drawer) drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  function injectDrawer() {
    if ($('#cartDrawer')) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML =
      '<div class="drawer-backdrop" id="cartBackdrop"></div>' +
      '<aside class="drawer" id="cartDrawer" aria-label="Giỏ hàng">' +
      '  <div class="drawer-head">' +
      '    <h3>Giỏ hàng (<span id="cartDrawerCount">0</span>)</h3>' +
      '    <button type="button" id="cartClose" aria-label="Đóng giỏ hàng"><svg class="icon"><use href="#i-close"></use></svg></button>' +
      '  </div>' +
      '  <div class="drawer-body" id="cartItems"></div>' +
      '  <div class="drawer-foot">' +
      '    <div class="cart-total"><span>Tạm tính</span><b id="cartTotal">0 ₫</b></div>' +
      '    <button class="btn block" type="button" id="checkoutBtn">Đặt hàng</button>' +
      '    <div class="drawer-note">COD, chuyển khoản hoặc thẻ · phí ship 30.000 ₫, miễn phí từ 500.000 ₫ · có mã giảm giá ở bước đặt hàng.</div>' +
      '  </div>' +
      '</aside>';
    document.body.appendChild(wrapper);

    $('#cartClose').addEventListener('click', closeCart);
    $('#cartBackdrop').addEventListener('click', closeCart);
    $('#checkoutBtn').addEventListener('click', openCheckout);
    $('#cartItems').addEventListener('click', (event) => {
      const button = event.target.closest('[data-cart-action]');
      if (!button) return;
      const index = Number(button.dataset.index);
      const cart = getCart();
      if (!cart[index]) return;
      const action = button.dataset.cartAction;
      if (action === 'inc') cart[index].qty = Math.min(9, (Number(cart[index].qty) || 1) + 1);
      if (action === 'dec') cart[index].qty = Math.max(1, (Number(cart[index].qty) || 1) - 1);
      if (action === 'remove') cart.splice(index, 1);
      saveCart(cart);
    });
  }

  function renderCart() {
    const itemsEl = $('#cartItems');
    if (!itemsEl) return;
    const cart = getCart();
    const checkoutBtn = $('#checkoutBtn');
    if (checkoutBtn) checkoutBtn.disabled = !cart.length;
    const countEl = $('#cartDrawerCount');
    if (countEl) countEl.textContent = cart.reduce((sum, line) => sum + (Number(line.qty) || 1), 0);
    if (!cart.length) {
      itemsEl.innerHTML =
        '<div class="drawer-empty">' +
        '<svg class="icon"><use href="#i-bag"></use></svg>' +
        '<p>Giỏ hàng đang trống.</p>' +
        '<a class="btn sm" href="category.html">Xem sản phẩm</a>' +
        '</div>';
      const totalEl = $('#cartTotal');
      if (totalEl) totalEl.textContent = money(0);
      return;
    }
    let total = 0;
    itemsEl.innerHTML = cart
      .map((line, index) => {
        const product = resolveCartProduct(line);
        const qty = Number(line.qty) || 1;
        total += product.price * qty;
        return (
          '<div class="cart-line">' +
          '  <img src="' + esc(product.img) + '" alt="' + esc(product.name) + '">' +
          '  <div>' +
          '    <div class="cl-name">' + esc(product.name) + '</div>' +
          '    <div class="cl-meta">Size ' + esc(line.size) + ' · ' + esc(product.condition) + '</div>' +
          '    <div class="cl-price">' + money(product.price) + '</div>' +
          '    <div class="cl-qty">' +
          '      <button type="button" data-cart-action="dec" data-index="' + index + '" aria-label="Giảm">−</button>' +
          '      <span>' + qty + '</span>' +
          '      <button type="button" data-cart-action="inc" data-index="' + index + '" aria-label="Tăng">+</button>' +
          '    </div>' +
          '  </div>' +
          '  <button class="cl-remove" type="button" data-cart-action="remove" data-index="' + index + '" aria-label="Xóa">' +
          '    <svg class="icon icon-sm"><use href="#i-close"></use></svg>' +
          '  </button>' +
          '</div>'
        );
      })
      .join('');
    const totalEl = $('#cartTotal');
    if (totalEl) totalEl.textContent = money(total);
  }

  function cartCheckoutItems() {
    return getCart()
      .map((line) => {
        const product = resolveCartProduct(line);
        const qty = Number(line.qty) || 1;
        return {
          id: product.id,
          name: product.name,
          img: product.img,
          size: line.size,
          qty,
          price: Number(product.price) || 0,
          lineTotal: (Number(product.price) || 0) * qty
        };
      })
      .filter((item) => item.name && item.price > 0);
  }

  function totalsFor(items, couponCode) {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const baseShipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    const coupon = computeCoupon(couponCode, subtotal, baseShipping);
    if (!coupon.ok) {
      return {
        subtotal,
        shippingFee: baseShipping,
        discount: 0,
        total: subtotal + baseShipping,
        couponCode: '',
        couponLabel: '',
        couponError: coupon.error
      };
    }
    return {
      subtotal,
      shippingFee: coupon.shippingFee,
      discount: coupon.discount,
      total: coupon.total,
      couponCode: coupon.code,
      couponLabel: coupon.label,
      couponError: ''
    };
  }

  function markField(input, invalid) {
    if (!input) return;
    const field = input.closest('.field');
    if (field) field.classList.toggle('invalid', !!invalid);
  }

  function bindCardFormatting(root) {
    const number = $('[data-card-number]', root);
    if (number) {
      number.addEventListener('input', () => {
        number.value = number.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
      });
    }
    const expiry = $('[data-card-expiry]', root);
    if (expiry) {
      expiry.addEventListener('input', () => {
        const digits = expiry.value.replace(/\D/g, '').slice(0, 4);
        expiry.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
      });
    }
    const cvv = $('[data-card-cvv]', root);
    if (cvv) {
      cvv.addEventListener('input', () => {
        cvv.value = cvv.value.replace(/\D/g, '').slice(0, 4);
      });
    }
  }

  function isValidExpiry(value) {
    const match = String(value || '').match(/^(\d{2})\/(\d{2})$/);
    if (!match) return false;
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) return false;
    return new Date(year, month, 1) > new Date();
  }

  function bankInstructionsHTML(order) {
    return (
      '<div class="bank-box">' +
      '<b>Thông tin chuyển khoản</b>' +
      '<div><span>Ngân hàng</span><b>Cửu Thiên Bank</b></div>' +
      '<div><span>Số tài khoản</span><b>0123 4567 890</b></div>' +
      '<div><span>Chủ tài khoản</span><b>Cửu Thiên Shop</b></div>' +
      '<div><span>Số tiền</span><b>' + money(Number(order.total) || 0) + '</b></div>' +
      '<div><span>Nội dung</span><b>' + esc(order.id) + '</b></div>' +
      '<p class="info-note">Sau khi chuyển khoản, bấm xác nhận để đơn chuyển sang “Chờ xác nhận chuyển khoản”. Cửu Thiên sẽ kiểm tra và xác nhận thanh toán.</p>' +
      '</div>'
    );
  }

  function checkoutMoneyHTML(totals) {
    return (
      '<div><span>Tạm tính</span><b>' + money(totals.subtotal) + '</b></div>' +
      '<div><span>Phí vận chuyển</span><b>' + (totals.shippingFee ? money(totals.shippingFee) : 'Miễn phí') + '</b></div>' +
      (totals.couponCode
        ? '<div class="order-discount"><span>Mã ' + esc(totals.couponCode) + '</span><b>' +
          (totals.discount ? '-' + money(totals.discount) : 'Đã áp dụng') + '</b></div>'
        : '') +
      '<div class="order-total"><span>Tổng cộng</span><b>' + money(totals.total) + '</b></div>'
    );
  }

  function openCheckout() {
    const items = cartCheckoutItems();
    if (!items.length) {
      toast('Giỏ hàng đang trống – thêm món trước khi đặt hàng.');
      return;
    }
    const totals = totalsFor(items);
    const customer = getCustomer();
    closeCart();
    const miniLines = items
      .map(
        (item) =>
          '<div class="checkout-line">' +
          '<img src="' + esc(item.img) + '" alt="">' +
          '<div><b>' + esc(item.name) + '</b><span>Size ' + esc(item.size) + ' · SL ' + item.qty + '</span></div>' +
          '<strong>' + money(item.lineTotal) + '</strong>' +
          '</div>'
      )
      .join('');
    const payOption = (value, title, desc, checked) =>
      '<label class="pay-method">' +
      '<input type="radio" name="paymentMethod" value="' + value + '"' + (checked ? ' checked' : '') + '>' +
      '<span><b>' + title + '</b><small>' + desc + '</small></span>' +
      '</label>';
    const html =
      '<div class="checkout">' +
      '  <div class="checkout-summary">' +
      '    <h4>Đơn hàng của bạn</h4>' +
      '    <div class="checkout-lines">' + miniLines + '</div>' +
      '    <div class="coupon-box">' +
      '      <label for="coCoupon">Mã giảm giá</label>' +
      '      <div class="coupon-row">' +
      '        <input id="coCoupon" type="text" maxlength="24" autocomplete="off" placeholder="WELCOME10">' +
      '        <button class="btn ghost sm" type="button" id="applyCouponBtn">Áp dụng</button>' +
      '      </div>' +
      '      <p class="coupon-msg" id="couponMsg"></p>' +
      '      <p class="coupon-hint">' + COUPON_HINT + '</p>' +
      '    </div>' +
      '    <div class="order-money" id="checkoutMoney">' + checkoutMoneyHTML(totals) + '</div>' +
      '    <p class="info-note">Miễn phí vận chuyển cho đơn từ ' + money(FREE_SHIPPING_FROM) + '.</p>' +
      '  </div>' +
      '  <form class="checkout-form" id="checkoutForm" novalidate>' +
      '    <input type="hidden" id="coCouponCode" name="couponCode" value="">' +
      '    <h4>Thông tin nhận hàng</h4>' +
      '    <div class="field-grid">' +
      '      <div class="field"><label for="coName">Họ tên người nhận <span class="req">*</span></label>' +
      '        <input id="coName" name="name" type="text" maxlength="80" autocomplete="name" placeholder="Nguyễn Văn A" value="' + esc(customer.name) + '">' +
      '        <small class="field-error">Nhập họ tên người nhận.</small></div>' +
      '      <div class="field"><label for="coPhone">Số điện thoại <span class="req">*</span></label>' +
      '        <input id="coPhone" name="phone" type="tel" inputmode="tel" maxlength="24" autocomplete="tel" placeholder="0900 000 000" value="' + esc(customer.phone) + '">' +
      '        <small class="field-error">Số điện thoại cần ít nhất 8 chữ số.</small></div>' +
      '      <div class="field full"><label for="coEmail">Email (không bắt buộc)</label>' +
      '        <input id="coEmail" name="email" type="email" maxlength="90" autocomplete="email" placeholder="ban@email.com" value="' + esc(customer.email) + '">' +
      '        <small class="field-error">Email chưa hợp lệ.</small></div>' +
      '      <div class="field full"><label for="coAddress">Địa chỉ nhận hàng <span class="req">*</span></label>' +
      '        <input id="coAddress" name="address" type="text" maxlength="220" autocomplete="street-address" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" value="' + esc(customer.address) + '">' +
      '        <small class="field-error">Nhập địa chỉ nhận hàng.</small></div>' +
      '      <div class="field full"><label for="coNote">Ghi chú cho shop</label>' +
      '        <textarea id="coNote" name="note" rows="2" maxlength="300" placeholder="Ví dụ: giao buổi chiều, gọi trước khi giao…"></textarea></div>' +
      '    </div>' +
      '    <h4>Phương thức thanh toán</h4>' +
      '    <div class="pay-methods">' +
      payOption('cod', 'COD', 'Thanh toán khi nhận hàng', true) +
      payOption('bank', 'Chuyển khoản', 'Chuyển khoản ngân hàng', false) +
      payOption('card', 'Thẻ', 'Visa / Mastercard mô phỏng', false) +
      '    </div>' +
      '    <div class="pay-bank-note" id="checkoutBankNote" hidden>' +
      '      <p>Đơn sẽ hiển thị thông tin tài khoản sau khi đặt. Cửu Thiên sẽ xác nhận khi nhận được chuyển khoản.</p>' +
      '    </div>' +
      '    <div class="pay-fields" id="checkoutCardFields" hidden>' +
      '      <div class="field full"><label for="coCardNumber">Số thẻ</label>' +
      '        <input id="coCardNumber" data-card-number type="text" inputmode="numeric" maxlength="23" placeholder="4242 4242 4242 4242" autocomplete="cc-number">' +
      '        <small class="field-error">Nhập số thẻ (13–16 chữ số).</small></div>' +
      '      <div class="field"><label for="coCardExpiry">Hết hạn</label>' +
      '        <input id="coCardExpiry" data-card-expiry type="text" inputmode="numeric" maxlength="5" placeholder="MM/YY" autocomplete="cc-exp">' +
      '        <small class="field-error">Nhập ngày hết hạn MM/YY.</small></div>' +
      '      <div class="field"><label for="coCardCvv">CVV</label>' +
      '        <input id="coCardCvv" data-card-cvv type="password" inputmode="numeric" maxlength="4" placeholder="123" autocomplete="cc-csc">' +
      '        <small class="field-error">CVV gồm 3–4 chữ số.</small></div>' +
      '      <p class="info-note full">Thẻ chỉ dùng để mô phỏng. Không nhập thông tin thẻ thật; hệ thống chỉ lưu 4 số cuối.</p>' +
      '    </div>' +
      '    <button class="btn block" type="submit" id="placeOrderBtn">Đặt hàng – ' + money(totals.total) + '</button>' +
      '    <p class="info-note">bản chính thức: đơn hàng được lưu trên máy chủ (hoặc trình duyệt nếu chưa bật server). Không có giao dịch thật.</p>' +
      '  </form>' +
      '</div>';
    openInfo('Đặt hàng', html, { wide: true });
    const form = $('#checkoutForm');
    if (!form) return;
    bindCardFormatting(form);
    let appliedCoupon = '';
    const couponInput = $('#coCoupon');
    const couponMessage = $('#couponMsg');
    const couponHidden = $('#coCouponCode', form);
    const placeOrderBtn = $('#placeOrderBtn', form);
    const setCouponMessage = (text, type) => {
      if (!couponMessage) return;
      couponMessage.textContent = text || '';
      couponMessage.className = 'coupon-msg' + (type ? ' ' + type : '');
    };
    const refreshCheckoutTotals = () => {
      const nextTotals = totalsFor(items, appliedCoupon);
      const moneyBox = $('#checkoutMoney');
      if (moneyBox) moneyBox.innerHTML = checkoutMoneyHTML(nextTotals);
      if (placeOrderBtn) placeOrderBtn.textContent = 'Đặt hàng – ' + money(nextTotals.total);
      if (couponHidden) couponHidden.value = appliedCoupon;
      return nextTotals;
    };
    const applyCoupon = () => {
      const raw = couponInput ? couponInput.value.trim().toUpperCase() : '';
      if (!raw) {
        appliedCoupon = '';
        setCouponMessage('Nhập mã giảm giá rồi bấm Áp dụng.', 'error');
        refreshCheckoutTotals();
        return;
      }
      const result = totalsFor(items, raw);
      if (result.couponError) {
        appliedCoupon = '';
        setCouponMessage(result.couponError, 'error');
        refreshCheckoutTotals();
        return;
      }
      appliedCoupon = result.couponCode;
      if (couponInput) couponInput.value = appliedCoupon;
      setCouponMessage('Đã áp dụng ' + appliedCoupon + ' – ' + result.couponLabel + '.', 'ok');
      refreshCheckoutTotals();
    };
    const applyButton = $('#applyCouponBtn');
    if (applyButton) applyButton.addEventListener('click', applyCoupon);
    if (couponInput) {
      couponInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          applyCoupon();
        }
      });
      couponInput.addEventListener('input', () => {
        if (!appliedCoupon) return;
        if (couponInput.value.trim().toUpperCase() === appliedCoupon) return;
        appliedCoupon = '';
        setCouponMessage('Bấm Áp dụng để kiểm tra mã mới.', '');
        refreshCheckoutTotals();
      });
    }
    form.addEventListener('change', (event) => {
      if (!event.target.matches('input[name="paymentMethod"]')) return;
      const method = event.target.value;
      const cardFields = $('#checkoutCardFields');
      const bankNote = $('#checkoutBankNote');
      if (cardFields) cardFields.hidden = method !== 'card';
      if (bankNote) bankNote.hidden = method !== 'bank';
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitCheckout(form);
    });
  }

  async function submitCheckout(form) {
    const nameInput = $('#coName', form);
    const phoneInput = $('#coPhone', form);
    const emailInput = $('#coEmail', form);
    const addressInput = $('#coAddress', form);
    const noteInput = $('#coNote', form);
    const method = (form.querySelector('input[name="paymentMethod"]:checked') || {}).value || 'cod';
    const name = nameInput ? nameInput.value.trim() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const address = addressInput ? addressInput.value.trim() : '';
    const note = noteInput ? noteInput.value.trim() : '';
    let firstInvalid = null;
    const fail = (input) => {
      markField(input, true);
      if (!firstInvalid) firstInvalid = input;
    };
    [nameInput, phoneInput, emailInput, addressInput].forEach((input) => markField(input, false));
    if (name.length < 2) fail(nameInput);
    if (phone.replace(/\D/g, '').length < 8) fail(phoneInput);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(emailInput);
    if (address.length < 5) fail(addressInput);

    let last4 = '';
    if (method === 'card') {
      const numberInput = $('#coCardNumber', form);
      const expiryInput = $('#coCardExpiry', form);
      const cvvInput = $('#coCardCvv', form);
      const digits = numberInput ? numberInput.value.replace(/\D/g, '') : '';
      [numberInput, expiryInput, cvvInput].forEach((input) => markField(input, false));
      if (digits.length < 13 || digits.length > 16) fail(numberInput);
      if (!isValidExpiry(expiryInput ? expiryInput.value : '')) fail(expiryInput);
      if (!/^\d{3,4}$/.test(cvvInput ? cvvInput.value : '')) fail(cvvInput);
      last4 = digits.slice(-4);
    }

    if (firstInvalid) {
      toast('Kiểm tra lại thông tin nhận hàng và thanh toán.');
      if (firstInvalid.focus) firstInvalid.focus();
      if (firstInvalid.scrollIntoView) firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const items = cartCheckoutItems();
    if (!items.length) {
      toast('Giỏ hàng đang trống – thêm món trước khi đặt hàng.');
      return;
    }
    const customer = saveCustomer({ name, phone, email, address });
    const couponCode = String(($('#coCouponCode', form) || {}).value || '').trim().toUpperCase();
    const payload = {
      customerId: customer.id,
      customer: { name, phone, email, address, note },
      paymentMethod: method,
      couponCode,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        img: item.img,
        size: item.size,
        qty: item.qty,
        price: item.price
      }))
    };
    const button = $('#placeOrderBtn', form);
    if (button) {
      button.disabled = true;
      button.textContent = 'Đang đặt hàng…';
    }
    let result;
    try {
      result = await createOrder(payload);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = 'Đặt hàng – ' + money(totalsFor(items, couponCode).total);
      }
    }
    if (!result || !result.ok) {
      toast((result && result.error) || 'Không đặt được hàng. Thử lại nhé.');
      return;
    }

    saveCart([]);
    let order = result.order;
    let cardError = '';
    if (method === 'card') {
      const paid = await payOrder(order, 'card', { last4 });
      if (paid.ok) order = paid.order;
      else cardError = paid.error || 'Chưa thanh toán được bằng thẻ.';
    }
    toast('Đã tạo đơn #' + order.id);
    document.dispatchEvent(new CustomEvent('orders:changed'));
    openOrderPlaced(order, { cardError, source: result.source });
  }

  function openOrderPlaced(order, options) {
    const opts = options || {};
    const isBank = order.paymentMethod === 'bank';
    const cardError = opts.cardError || '';
    const html =
      '<div class="order-success">' +
      '  <span class="order-check">✓</span><b>Đặt hàng thành công</b>' +
      '  <p>Mã đơn <strong>#' + esc(order.id) + '</strong> · ' + formatTime(order.createdAt) + '</p>' +
      '</div>' +
      '<div class="order-badges center">' + statusBadge(order.status) + paymentBadge(order) + '</div>' +
      '<div class="order-box">' + orderLinesHTML(order) + orderTotalsHTML(order) + '</div>' +
      '<div class="order-columns">' +
      '  <div class="order-info-block"><h4>Người nhận</h4>' +
      '    <p><b>' + esc(order.customer && order.customer.name) + '</b><br>' +
      esc(order.customer && order.customer.phone) + '<br>' +
      esc(order.customer && order.customer.address) + '</p>' +
      (order.customer && order.customer.note ? '<p class="info-note">Ghi chú: ' + esc(order.customer.note) + '</p>' : '') +
      '  </div>' +
      '  <div class="order-info-block"><h4>Thanh toán</h4>' +
      '    <p><b>' + esc(paymentMethodLabel(order.paymentMethod)) + '</b><br>' + paymentBadge(order) + '</p>' +
      (order.paymentLast4 ? '<p class="info-note">Thẻ •••• ' + esc(order.paymentLast4) + '</p>' : '') +
      '  </div>' +
      '</div>' +
      (isBank ? bankInstructionsHTML(order) : '') +
      (cardError ? '<p class="order-warning">' + esc(cardError) + ' Bạn có thể thanh toán lại trong chi tiết đơn.</p>' : '') +
      (isBank && order.paymentStatus === 'unpaid'
        ? '<div class="info-actions"><button class="btn sm" type="button" data-bank-confirm="' + esc(order.id) + '">Tôi đã chuyển khoản</button>' +
          '<button class="btn ghost sm" type="button" data-order-view="' + esc(order.id) + '">Xem chi tiết đơn</button></div>'
        : '<div class="info-actions"><button class="btn sm" type="button" data-order-view="' + esc(order.id) + '">Xem chi tiết đơn</button>' +
          '<a class="btn ghost sm" href="category.html">Mua tiếp</a></div>') +
      '<p class="info-note">Đơn hàng được lưu trên ' + (opts.source === 'local' ? 'trình duyệt này' : 'máy chủ') + '. Thanh toán và vận chuyển là mô phỏng.</p>';
    openInfo('Đặt hàng thành công', html, { wide: true });
  }

  function orderHistoryHTML(order) {
    const history = (order.history || []).slice().sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0));
    if (!history.length) return '<p class="info-note">Chưa có cập nhật trạng thái.</p>';
    return (
      '<div class="order-history">' +
      history
        .map(
          (entry) =>
            '<div class="history-row">' +
            '<span class="history-dot"></span>' +
            '<div><b>' + esc(ORDER_STATUS_LABELS[entry.status] || entry.status) + '</b>' +
            '<span>' + formatTime(entry.at) + (entry.note ? ' · ' + esc(entry.note) : '') + '</span></div>' +
            '</div>'
        )
        .join('') +
      '</div>'
    );
  }

  function openOrderDetail(order, options) {
    if (!order) {
      toast('Không tìm thấy đơn hàng.');
      return;
    }
    const admin = !!(options && options.admin);
    const customer = order.customer || {};
    const isCancelled = order.status === 'cancelled';
    const canPay = order.paymentStatus === 'unpaid' && order.paymentMethod !== 'cod' && !isCancelled;
    const controls = admin
      ? '<div class="admin-order-controls">' +
        '<h4>Cập nhật đơn (admin)</h4>' +
        '<div class="field-grid">' +
        '  <div class="field"><label for="adminOrderStatus">Trạng thái đơn</label><select id="adminOrderStatus">' +
        ORDER_STATUSES.map((status) => '<option value="' + status + '"' + (order.status === status ? ' selected' : '') + '>' + ORDER_STATUS_LABELS[status] + '</option>').join('') +
        '  </select></div>' +
        '  <div class="field"><label for="adminOrderPayment">Thanh toán</label><select id="adminOrderPayment">' +
        PAYMENT_STATUSES.map((status) => '<option value="' + status + '"' + (order.paymentStatus === status ? ' selected' : '') + '>' + PAYMENT_STATUS_LABELS[status] + '</option>').join('') +
        '  </select></div>' +
        '  <div class="field full"><label for="adminOrderNote">Ghi chú cập nhật</label><input id="adminOrderNote" maxlength="160" placeholder="Ví dụ: đã gọi xác nhận với khách"></div>' +
        '</div>' +
        '<div class="admin-order-actions">' +
        '  <button class="btn sm" type="button" data-admin-order-save="' + esc(order.id) + '">Lưu cập nhật</button>' +
        '  <button class="btn ghost sm" type="button" data-admin-order-status="confirmed" data-order-id="' + esc(order.id) + '">Xác nhận</button>' +
        '  <button class="btn ghost sm" type="button" data-admin-order-status="shipping" data-order-id="' + esc(order.id) + '">Đang giao</button>' +
        '  <button class="btn sm" type="button" data-admin-delivery="completed" data-order-id="' + esc(order.id) + '">Giao thành công</button>' +
        '  <button class="btn ghost sm danger" type="button" data-admin-delivery="cancelled" data-order-id="' + esc(order.id) + '">Giao thất bại</button>' +
        '</div>' +
        '<p class="admin-order-hint">Giao thành công: món chuyển sang “Đã bán” và gỡ khỏi sàn. Giao thất bại: món được trả lại sàn để bán tiếp.</p></div>'
      : '';
    const customerActions =
      '<div class="info-actions order-actions">' +
      (canCancelOrder(order) ? '<button class="btn ghost sm" type="button" data-order-cancel="' + esc(order.id) + '">Hủy đơn</button>' : '') +
      (canPay ? '<button class="btn sm" type="button" data-order-pay="' + esc(order.id) + '">Thanh toán ngay</button>' : '') +
      '<a class="btn ghost sm" href="category.html">Mua tiếp</a>' +
      '</div>';
    const html =
      '<div class="order-detail">' +
      '  <div class="order-detail-head">' +
      '    <div><b>#' + esc(order.id) + '</b><span>' + formatTime(order.createdAt) + '</span></div>' +
      '    <div class="order-badges">' + statusBadge(order.status) + paymentBadge(order) + '</div>' +
      '  </div>' +
      (isCancelled && order.cancelReason ? '<p class="order-warning">Đơn đã hủy: ' + esc(order.cancelReason) + '</p>' : '') +
      '  <div class="order-box">' + orderLinesHTML(order) + orderTotalsHTML(order) + '</div>' +
      '  <div class="order-columns">' +
      '    <div class="order-info-block"><h4>Người nhận</h4><p><b>' + esc(customer.name) + '</b><br>' +
      esc(customer.phone) + '<br>' + esc(customer.address) + '</p>' +
      (customer.email ? '<p class="info-note">' + esc(customer.email) + '</p>' : '') +
      (customer.note ? '<p class="info-note">Ghi chú: ' + esc(customer.note) + '</p>' : '') + '</div>' +
      '    <div class="order-info-block"><h4>Thanh toán</h4><p><b>' + esc(paymentMethodLabel(order.paymentMethod)) + '</b><br>' +
      esc(PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus) + '</p>' +
      (order.paymentLast4 ? '<p class="info-note">Thẻ •••• ' + esc(order.paymentLast4) + '</p>' : '') +
      (order.paymentStatus === 'pending_verification' ? '<p class="info-note">Shop sẽ kiểm tra chuyển khoản và xác nhận thanh toán.</p>' : '') +
      '</div>' +
      '  </div>' +
      '  <h4>Lịch sử đơn hàng</h4>' + orderHistoryHTML(order) +
      controls +
      (admin ? '' : customerActions) +
      (admin ? '<p class="info-note">Cập nhật trạng thái ở đây sẽ hiển thị ngay trong tài khoản khách (cùng máy chủ).</p>' : '') +
      '</div>';
    openInfo('Chi tiết đơn #' + order.id, html, { wide: true });
  }

  function openCancelOrder(order) {
    if (!order || !canCancelOrder(order)) {
      toast('Đơn này không thể hủy.');
      return;
    }
    const reasons = [
      'Đổi ý, không muốn mua nữa',
      'Đặt nhầm sản phẩm hoặc số lượng',
      'Muốn đổi sang món khác',
      'Thời gian giao hàng quá lâu',
      'Lý do khác'
    ];
    const html =
      '<p>Bạn đang hủy đơn <b>#' + esc(order.id) + '</b> · ' + money(Number(order.total) || 0) + '.</p>' +
      (order.paymentStatus === 'paid' ? '<p class="order-warning">Đơn đã thanh toán – khi hủy, trạng thái thanh toán sẽ chuyển thành “Đã hoàn tiền”.</p>' : '') +
      '<form id="cancelOrderForm" data-order-id="' + esc(order.id) + '">' +
      '  <div class="field"><label for="cancelReason">Lý do hủy</label><select id="cancelReason">' +
      reasons.map((reason) => '<option>' + esc(reason) + '</option>').join('') +
      '  </select></div>' +
      '  <div class="field" style="margin-top:10px"><label for="cancelNote">Ghi chú thêm (không bắt buộc)</label>' +
      '  <textarea id="cancelNote" rows="2" maxlength="160" placeholder="Cho shop biết thêm lý do…"></textarea></div>' +
      '  <div class="info-actions"><button class="btn ghost sm" type="button" data-info-close>Giữ đơn</button>' +
      '  <button class="btn sm" type="submit">Xác nhận hủy đơn</button></div>' +
      '</form>';
    openInfo('Hủy đơn #' + order.id, html);
    bindInfoForm('#cancelOrderForm');
  }

  function openPayment(order) {
    if (!order) {
      toast('Không tìm thấy đơn hàng.');
      return;
    }
    if (order.status === 'cancelled' || order.paymentStatus === 'paid') {
      openOrderDetail(order);
      return;
    }
    if (order.paymentMethod === 'cod') {
      openInfo(
        'Thanh toán đơn #' + order.id,
        '<p>Đơn này chọn <b>thanh toán khi nhận hàng (COD)</b>. Bạn thanh toán cho đơn vị vận chuyển khi nhận hàng. bản chính thức không thu tiền thật.</p>' +
        '<div class="info-actions"><button class="btn sm" type="button" data-order-view="' + esc(order.id) + '">Xem chi tiết đơn</button></div>'
      );
      return;
    }
    if (order.paymentMethod === 'bank') {
      openInfo(
        'Thanh toán chuyển khoản',
        bankInstructionsHTML(order) +
        '<div class="info-actions"><button class="btn sm" type="button" data-bank-confirm="' + esc(order.id) + '">Tôi đã chuyển khoản</button>' +
        '<button class="btn ghost sm" type="button" data-order-view="' + esc(order.id) + '">Quay lại đơn</button></div>'
      );
      return;
    }
    openInfo(
      'Thanh toán bằng thẻ',
      '<p>Đơn <b>#' + esc(order.id) + '</b> · ' + money(Number(order.total) || 0) + '. Nhập thông tin thẻ mô phỏng – không dùng thẻ thật.</p>' +
      '<form id="paymentForm" data-order-id="' + esc(order.id) + '">' +
      '  <div class="field full"><label for="payCardNumber">Số thẻ</label>' +
      '    <input id="payCardNumber" data-card-number type="text" inputmode="numeric" maxlength="23" placeholder="4242 4242 4242 4242" autocomplete="cc-number">' +
      '    <small class="field-error">Nhập số thẻ (13–16 chữ số).</small></div>' +
      '  <div class="field-grid" style="margin-top:10px">' +
      '    <div class="field"><label for="payCardExpiry">Hết hạn</label><input id="payCardExpiry" data-card-expiry type="text" inputmode="numeric" maxlength="5" placeholder="MM/YY"><small class="field-error">Nhập MM/YY.</small></div>' +
      '    <div class="field"><label for="payCardCvv">CVV</label><input id="payCardCvv" data-card-cvv type="password" inputmode="numeric" maxlength="4" placeholder="123"><small class="field-error">CVV 3–4 chữ số.</small></div>' +
      '  </div>' +
      '  <div class="info-actions"><button class="btn ghost sm" type="button" data-order-view="' + esc(order.id) + '">Quay lại</button>' +
      '  <button class="btn sm" type="submit">Thanh toán ' + money(Number(order.total) || 0) + '</button></div>' +
      '</form>',
      { wide: true }
    );
    const form = $('#paymentForm');
    if (form) {
      bindCardFormatting(form);
      bindInfoForm('#paymentForm');
    }
  }

  function bindInfoForm(selector) {
    const form = $(selector);
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (form.id === 'paymentForm') submitCardPayment(form);
      else if (form.id === 'cancelOrderForm') submitCancelOrder(form);
    });
  }

  async function submitCardPayment(form) {
    const order = getCachedOrder(form.dataset.orderId);
    if (!order) {
      toast('Không tìm thấy đơn hàng.');
      return;
    }
    const numberInput = $('#payCardNumber', form);
    const expiryInput = $('#payCardExpiry', form);
    const cvvInput = $('#payCardCvv', form);
    [numberInput, expiryInput, cvvInput].forEach((input) => markField(input, false));
    const digits = numberInput ? numberInput.value.replace(/\D/g, '') : '';
    if (digits.length < 13 || digits.length > 16 || !isValidExpiry(expiryInput ? expiryInput.value : '') || !/^\d{3,4}$/.test(cvvInput ? cvvInput.value : '')) {
      if (digits.length < 13 || digits.length > 16) markField(numberInput, true);
      if (!isValidExpiry(expiryInput ? expiryInput.value : '')) markField(expiryInput, true);
      if (!/^\d{3,4}$/.test(cvvInput ? cvvInput.value : '')) markField(cvvInput, true);
      toast('Kiểm tra lại thông tin thẻ.');
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    const result = await payOrder(order, 'card', { last4: digits.slice(-4) });
    if (button) button.disabled = false;
    if (!result.ok) {
      toast(result.error || 'Thanh toán thẻ thất bại.');
      return;
    }
    toast('Đã thanh toán thẻ thành công.');
    document.dispatchEvent(new CustomEvent('orders:changed'));
    openOrderDetail(result.order);
  }

  async function submitCancelOrder(form) {
    const order = getCachedOrder(form.dataset.orderId);
    if (!order) {
      toast('Không tìm thấy đơn hàng.');
      return;
    }
    const reasonSelect = $('#cancelReason', form);
    const noteInput = $('#cancelNote', form);
    const reason = (reasonSelect ? reasonSelect.value : 'Khách hủy đơn') +
      (noteInput && noteInput.value.trim() ? ' – ' + noteInput.value.trim() : '');
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    const result = await cancelOrder(order, reason);
    if (button) button.disabled = false;
    if (!result.ok) {
      toast(result.error || 'Không hủy được đơn.');
      return;
    }
    toast('Đã hủy đơn #' + result.order.id);
    document.dispatchEvent(new CustomEvent('orders:changed'));
    openOrderDetail(result.order);
  }

  async function confirmBankTransfer(order) {
    const result = await payOrder(order, 'bank');
    if (!result.ok) {
      toast(result.error || 'Chưa ghi nhận được chuyển khoản.');
      return;
    }
    toast('Đã báo chuyển khoản – chờ Cửu Thiên xác nhận.');
    document.dispatchEvent(new CustomEvent('orders:changed'));
    openOrderDetail(result.order);
  }

  async function findOrderForDetail(id) {
    let order = getCachedOrder(id);
    if (order) return order;
    const result = $('#adminOrderList') ? await fetchAdminOrders() : await fetchOrders();
    return (result.orders || []).find((entry) => entry.id === id) || null;
  }

  async function handleInfoAction(event) {
    const view = event.target.closest('[data-order-view]');
    if (view) {
      event.preventDefault();
      const order = await findOrderForDetail(view.dataset.orderView);
      if (!order) {
        toast('Không tìm thấy đơn hàng.');
        return;
      }
      openOrderDetail(order, { admin: $('#adminOrderList') ? true : false });
      return;
    }

    const payButton = event.target.closest('[data-order-pay]');
    if (payButton) {
      event.preventDefault();
      const order = await findOrderForDetail(payButton.dataset.orderPay);
      if (order) openPayment(order);
      return;
    }

    const cancelButton = event.target.closest('[data-order-cancel]');
    if (cancelButton) {
      event.preventDefault();
      const order = await findOrderForDetail(cancelButton.dataset.orderCancel);
      if (order) openCancelOrder(order);
      return;
    }

    const bankButton = event.target.closest('[data-bank-confirm]');
    if (bankButton) {
      event.preventDefault();
      if (bankButton.dataset.busy === '1') return;
      bankButton.dataset.busy = '1';
      bankButton.disabled = true;
      const order = await findOrderForDetail(bankButton.dataset.bankConfirm);
      if (!order) {
        toast('Không tìm thấy đơn hàng.');
        return;
      }
      await confirmBankTransfer(order);
      bankButton.disabled = false;
      return;
    }

    const saveButton = event.target.closest('[data-admin-order-save]');
    if (saveButton) {
      event.preventDefault();
      const order = await findOrderForDetail(saveButton.dataset.adminOrderSave);
      if (!order) {
        toast('Không tìm thấy đơn hàng.');
        return;
      }
      const statusSelect = $('#adminOrderStatus');
      const paymentSelect = $('#adminOrderPayment');
      const noteInput = $('#adminOrderNote');
      const patch = {};
      if (statusSelect && statusSelect.value !== order.status) patch.status = statusSelect.value;
      if (paymentSelect && paymentSelect.value !== order.paymentStatus) patch.paymentStatus = paymentSelect.value;
      if (!patch.status && !patch.paymentStatus) {
        toast('Chưa có thay đổi để lưu.');
        return;
      }
      patch.note = noteInput && noteInput.value.trim() ? noteInput.value.trim() : 'Cửu Thiên cập nhật đơn';
      saveButton.disabled = true;
      const result = await adminUpdateOrder(order, patch);
      saveButton.disabled = false;
      if (!result.ok) {
        toast(result.error || 'Không cập nhật được đơn.');
        return;
      }
      toast('Đã cập nhật đơn #' + result.order.id);
      renderMyRack(uploadsCache);
      document.dispatchEvent(new CustomEvent('orders:changed'));
      openOrderDetail(result.order, { admin: true });
      return;
    }

    const deliveryButton = event.target.closest('[data-admin-delivery]');
    if (deliveryButton) {
      event.preventDefault();
      if (deliveryButton.dataset.busy === '1') return;
      const order = await findOrderForDetail(deliveryButton.dataset.orderId);
      if (!order) {
        toast('Không tìm thấy đơn hàng.');
        return;
      }
      const nextStatus = deliveryButton.dataset.adminDelivery;
      if (order.status === nextStatus) {
        toast(nextStatus === 'completed' ? 'Đơn đã giao thành công.' : 'Đơn đã ở trạng thái hủy.');
        return;
      }
      if (order.status === 'completed' && nextStatus === 'cancelled') {
        toast('Đơn đã giao thành công – không thể đánh dấu thất bại.');
        return;
      }
      deliveryButton.dataset.busy = '1';
      deliveryButton.disabled = true;
      const result = await adminUpdateOrder(order, {
        status: nextStatus,
        note: nextStatus === 'completed'
          ? 'Giao thành công – đã bán, gỡ món khỏi sàn.'
          : 'Giao thất bại – trả món về sàn.'
      });
      deliveryButton.disabled = false;
      deliveryButton.dataset.busy = '';
      if (!result.ok) {
        toast(result.error || 'Không cập nhật được đơn.');
        return;
      }
      await loadInventory(true);
      renderMyRack(uploadsCache);
      document.dispatchEvent(new CustomEvent('orders:changed'));
      openOrderDetail(result.order, { admin: true });
      toast(nextStatus === 'completed'
        ? 'Giao thành công – món đã chuyển sang Đã bán và gỡ khỏi sàn.'
        : 'Giao thất bại – món đã được trả lại sàn.');
      return;
    }

    const quickButton = event.target.closest('[data-admin-order-status]');
    if (quickButton) {
      event.preventDefault();
      const order = await findOrderForDetail(quickButton.dataset.orderId);
      if (!order) {
        toast('Không tìm thấy đơn hàng.');
        return;
      }
      const nextStatus = quickButton.dataset.adminOrderStatus;
      if (order.status === nextStatus) {
        toast('Đơn đang ở trạng thái này.');
        return;
      }
      quickButton.disabled = true;
      const result = await adminUpdateOrder(order, {
        status: nextStatus,
        note: 'Cửu Thiên cập nhật trạng thái: ' + (ORDER_STATUS_LABELS[nextStatus] || nextStatus)
      });
      quickButton.disabled = false;
      if (!result.ok) {
        toast(result.error || 'Không cập nhật được trạng thái.');
        return;
      }
      toast('Đơn #' + result.order.id + ' → ' + (ORDER_STATUS_LABELS[nextStatus] || nextStatus));
      renderMyRack(uploadsCache);
      document.dispatchEvent(new CustomEvent('orders:changed'));
      openOrderDetail(result.order, { admin: true });
    }
  }

  /* ---------------- Product card ---------------- */
  function productCard(product) {
    const liked = isWished(product.id);
    return (
      '<article class="product-card" data-product-id="' + esc(product.id) + '">' +
      '  <div class="p-img">' +
      '    <a href="product.html?id=' + product.id + '" aria-label="' + esc(product.name) + '">' +
      '      <img loading="lazy" src="' + product.img + '" alt="' + esc(product.name) + '">' +
      '    </a>' +
      adminEditButton(product.id) +
      '    <div class="badge-stack">' +
      '      <span class="badge condition">' + esc(product.condition) + '</span>' +
      (product.authenticated
        ? '<span class="badge auth"><svg class="icon"><use href="#i-shield"></use></svg> Đã xác thực</span>'
        : '') +
      '    </div>' +
      '    <button class="wish-btn ' + (liked ? 'active' : '') + '" type="button" data-wish="' + product.id + '" aria-label="Yêu thích">' +
      '      <svg class="icon icon-sm"><use href="#i-heart"></use></svg>' +
      '    </button>' +
      '  </div>' +
      '  <div class="p-body">' +
      '    <div class="p-brand">' + esc(product.brand) + '</div>' +
      '    <a class="p-name" href="product.html?id=' + product.id + '">' + esc(product.name) + '</a>' +
      '    <div class="p-meta">Size ' + esc(product.sizes.join(', ')) + ' · ' + esc(product.origin) + '</div>' +
      '    <div class="p-price">' +
      '      <span class="price">' + money(product.price) + '</span>' +
      '      <span class="price-old">' + money(product.originalPrice) + '</span>' +
      '      <span class="price-off">-' + product.discount + '%</span>' +
      '    </div>' +
      '    <div class="p-sold">Đã bán ' + product.sold + ' · ★ ' + Number(product.rating).toFixed(1) + '</div>' +
      '  </div>' +
      '</article>'
    );
  }

  function fillRow(selector, list) {
    const el = $(selector);
    if (!el) return;
    el.innerHTML = list.map(productCard).join('');
  }

  function pickUniqueImages(list, count) {
    const seen = new Set();
    const out = [];
    for (const product of list) {
      if (seen.has(product.img)) continue;
      seen.add(product.img);
      out.push(product);
      if (out.length >= count) break;
    }
    return out;
  }

  function matchQuery(product, query) {
    const q = normalize(query);
    if (!q) return true;
    return normalize(
      [
        product.name, product.brand, product.material, product.fit || '', product.condition, product.origin,
        product.desc || '', product.colors.join(' '), product.sizes.join(' '), product.cats.join(' ')
      ].join(' ')
    ).includes(q);
  }

  /* ---------------- Banner ---------------- */
  function initBanner() {
    const track = $('#bannerTrack');
    if (!track) return;
    const slides = $$('.banner-slide', track);
    const dots = $('#bannerDots');
    if (!slides.length || !dots) return;
    let index = 0;
    let timer = null;

    dots.innerHTML = slides
      .map((_, i) => '<button type="button" aria-label="Banner ' + (i + 1) + '" class="' + (i === 0 ? 'active' : '') + '"></button>')
      .join('');

    function go(next) {
      index = (next + slides.length) % slides.length;
      track.style.transform = 'translateX(-' + index * 100 + '%)';
      $$('button', dots).forEach((dot, i) => dot.classList.toggle('active', i === index));
      restart();
    }
    function restart() {
      clearInterval(timer);
      timer = setInterval(() => go(index + 1), 6000);
    }

    const prev = $('.banner-arrow.prev');
    const next = $('.banner-arrow.next');
    if (prev) prev.addEventListener('click', () => go(index - 1));
    if (next) next.addEventListener('click', () => go(index + 1));
    dots.addEventListener('click', (event) => {
      const dot = event.target.closest('button');
      if (!dot) return;
      go($$('button', dots).indexOf(dot));
    });
    const banner = $('.banner');
    if (banner) {
      banner.addEventListener('mouseenter', () => clearInterval(timer));
      banner.addEventListener('mouseleave', restart);
    }
    restart();
  }

  /* ---------------- Hàng đẹp mỗi ngày ---------------- */
  function rackUploadItem(upload, index, admin) {
    const dims = upload.shoulder && upload.width && upload.length
      ? 'Vai ' + upload.shoulder + ' · Ngang ' + upload.width + ' · Dài ' + upload.length + ' cm'
      : upload.width && upload.length
        ? 'Ngang ' + upload.width + ' · Dài ' + upload.length + ' cm'
        : upload.code
          ? 'Mã ' + upload.code
          : 'Chưa nhập số đo';
    const size = upload.size ? 'Size ' + upload.size + ' · ' : '';
    const target = upload.publishTarget === 'floor' ? 'floor' : 'both';
    const inventory = inventoryFor(upload.id);
    const inventoryStatus = admin && inventory ? inventory.status : '';
    const statusLabel = inventoryStatus === 'reserved' ? 'Trong kho' : inventoryStatus === 'sold' ? 'Đã bán' : '';
    const locked = !!statusLabel;
    return (
      '<article class="rack-item rack-user" role="listitem" data-upload-id="' + esc(upload.id) + '">' +
      (admin && !locked
        ? '<button class="rack-remove" type="button" data-remove-upload="' + esc(upload.id) + '" aria-label="Gỡ món khỏi web"><svg class="icon icon-sm"><use href="#i-close"></use></svg></button>'
        : '') +
      '<span class="rack-hook" aria-hidden="true"></span>' +
      '<div class="rack-card">' +
      '  <div class="rack-photo">' +
      '    <a class="rack-photo-link" href="product.html?id=' + encodeURIComponent(upload.id) + '" aria-label="' + esc(upload.name) + '">' +
      '      <img loading="lazy" src="' + esc(upload.photo) + '" alt="' + esc(upload.name) + '">' +
      '    </a>' +
      '    <span class="rack-rank hot">' + String(index + 1).padStart(2, '0') + '</span>' +
      '    <span class="rack-badge">' + (upload.code ? esc(upload.code) : 'Mới lên kệ') + '</span>' +
      (admin
        ? '<span class="rack-target ' + target + '">' + (target === 'floor' ? 'Chỉ danh mục' : 'Trang chủ + Danh mục') + '</span>'
        : '') +
      (admin && statusLabel
        ? '<span class="rack-target ' + inventoryStatus + '">' + statusLabel + '</span>'
        : '') +
      '  </div>' +
      '  <div class="rack-brand">' + (upload.brand ? esc(upload.brand) : 'Cửu Thiên') + '</div>' +
      '  <a class="rack-name" href="product.html?id=' + encodeURIComponent(upload.id) + '">' + esc(upload.name) + '</a>' +
      '  <div class="rack-meta">' + esc(size + dims) + '</div>' +
      '  <div class="rack-price"><b>' + money(Number(upload.price) || 0) + '</b>' +
      (locked
        ? '<span class="rack-status ' + inventoryStatus + '">' + statusLabel + '</span>'
        : '    <button class="rack-buy" type="button" data-add-upload="' + esc(upload.id) + '" aria-label="Thêm ' + esc(upload.name) + ' vào giỏ">' +
          '      <svg class="icon icon-sm"><use href="#i-bag"></use></svg>' +
          '    </button>') +
      '  </div>' +
      '</div>' +
      '</article>'
    );
  }

  function rackProductItem(product, index) {
    const href = 'product.html?id=' + encodeURIComponent(product.id);
    const size = product.sizes && product.sizes[0] ? 'Size ' + product.sizes[0] : '';
    const meta = [size, product.condition || ''].filter(Boolean).join(' · ');
    const original = product.originalPrice && product.originalPrice > product.price
      ? '<span class="rack-old">' + money(product.originalPrice) + '</span>'
      : '';
    return (
      '<article class="rack-item rack-user" role="listitem" data-product-id="' + esc(product.id) + '">' +
      '<span class="rack-hook" aria-hidden="true"></span>' +
      '<div class="rack-card">' +
      '  <div class="rack-photo">' +
      '    <a class="rack-photo-link" href="' + esc(href) + '" aria-label="' + esc(product.name) + '">' +
      '      <img loading="lazy" src="' + esc(product.img) + '" alt="' + esc(product.name) + '">' +
      '    </a>' +
      '    <span class="rack-rank hot">' + String(index + 1).padStart(2, '0') + '</span>' +
      '    <span class="rack-badge">Hàng đẹp</span>' +
      '  </div>' +
      '  <div class="rack-brand">' + esc(product.brand || 'Cửu Thiên') + '</div>' +
      '  <a class="rack-name" href="' + esc(href) + '">' + esc(product.name) + '</a>' +
      '  <div class="rack-meta">' + esc(meta) + '</div>' +
      '  <div class="rack-price"><b>' + money(Number(product.price) || 0) + '</b>' + original +
      '    <a class="rack-buy" href="' + esc(href) + '" aria-label="Xem ' + esc(product.name) + '">' +
      '      <svg class="icon icon-sm"><use href="#i-bag"></use></svg>' +
      '    </a>' +
      '  </div>' +
      '</div>' +
      '</article>'
    );
  }

  function ghostRackItem() {
    return (
      '<div class="rack-item ghost" aria-hidden="true">' +
      '<span class="rack-hook"></span>' +
      '<div class="rack-card ghost-card">' +
      '<div class="ghost-photo"></div>' +
      '<div class="ghost-line"></div>' +
      '<div class="ghost-line short"></div>' +
      '</div>' +
      '</div>'
    );
  }

  function initRackScroll() {
    const scroll = $('#rackScroll');
    if (!scroll) return;
    const prev = $('[data-rack-prev]');
    const next = $('[data-rack-next]');
    const step = () => {
      const item = $('.rack-item', scroll);
      const track = $('.rack', scroll);
      const gap = track ? parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 14 : 14;
      return (item ? item.getBoundingClientRect().width : 170) + gap;
    };
    const update = () => {
      const max = Math.max(0, scroll.scrollWidth - scroll.clientWidth);
      if (prev) prev.disabled = scroll.scrollLeft <= 2;
      if (next) next.disabled = scroll.scrollLeft >= max - 2;
    };
    if (scroll.dataset.rackBound !== '1') {
      scroll.dataset.rackBound = '1';
      if (prev) prev.addEventListener('click', () => scroll.scrollBy({ left: -step() * 2, behavior: 'smooth' }));
      if (next) next.addEventListener('click', () => scroll.scrollBy({ left: step() * 2, behavior: 'smooth' }));
      scroll.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
    }
    requestAnimationFrame(update);
  }

  function bestSellerItems(uploads) {
    const items = [];
    (uploads || [])
      .filter((upload) => upload.publishTarget !== 'floor' && !isProductHidden(upload.id))
      .slice()
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
      .forEach((upload) => {
        items.push({
          id: upload.id,
          kind: 'upload',
          name: upload.name,
          brand: upload.brand || 'Cửu Thiên',
          price: Number(upload.price) || 0,
          size: upload.size,
          color: upload.color,
          material: upload.material,
          dims: (upload.shoulder && upload.width && upload.length)
            ? 'Vai ' + upload.shoulder + ' · Ngang ' + upload.width + ' · Dài ' + upload.length + ' cm'
            : (upload.width && upload.length ? 'Ngang ' + upload.width + ' · Dài ' + upload.length + ' cm' : ''),
          front: upload.photo,
          back: null
        });
      });

    const catalog = catalogProducts();
    const top = catalog.slice().sort((a, b) => (Number(b.sold) || 0) - (Number(a.sold) || 0)).slice(0, 8);
    top.forEach((product) => {
      items.push({
        id: product.id,
        kind: 'product',
        name: product.name,
        brand: product.brand,
        price: Number(product.price) || 0,
        originalPrice: Number(product.originalPrice) || 0,
        size: (product.sizes && product.sizes[0]) || 'Freesize',
        color: (product.colors && product.colors[0]) || '',
        material: product.material,
        dims: '',
        front: product.img,
        back: (product.gallery && product.gallery[1]) ? product.gallery[1] : null
      });
    });

    const seen = new Set();
    const out = [];
    for (const item of items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
      if (out.length >= 12) break;
    }
    return out;
  }

  function rackBestItem(item, index) {
    const backAttr = item.back ? (' data-back="' + esc(item.back) + '"') : ' data-back=""';
    const original = item.originalPrice && item.originalPrice > item.price
      ? '<span class="rack-old">' + money(item.originalPrice) + '</span>' : '';
    const meta = [item.size ? ('Size ' + item.size) : '', item.color, item.material].filter(Boolean).join(' · ');
    return (
      '<article class="rack-item rack-best" role="listitem" data-best-id="' + esc(item.id) + '" data-kind="' + esc(item.kind) + '" data-front="' + esc(item.front) + '"' + backAttr + '>' +
      '<span class="rack-hook" aria-hidden="true"></span>' +
      '<div class="rack-card">' +
      '  <div class="rack-photo" data-flip>' +
      '    <div class="flip-inner">' +
      '      <div class="flip-face flip-front"><img loading="lazy" src="' + esc(item.front) + '" alt="' + esc(item.name) + '"></div>' +
      '      <div class="flip-face flip-back"><img loading="lazy" src="' + esc(item.back || item.front) + '" alt="' + esc(item.name) + ' (mặt sau)"' + (item.back ? '' : ' style="transform:scaleX(-1);filter:brightness(0.92)"') + '></div>' +
      '    </div>' +
      '    <span class="rack-rank hot">' + String(index + 1).padStart(2, '0') + '</span>' +
      '    <span class="rack-badge best">Bán chạy</span>' +
      adminEditButton(item.id, 'rack-admin-edit') +
      '  </div>' +
      '  <div class="rack-brand">' + esc(item.brand) + '</div>' +
      '  <button type="button" class="rack-name rack-open" data-open-best="' + esc(item.id) + '">' + esc(item.name) + '</button>' +
      '  <div class="rack-meta">' + esc(meta) + '</div>' +
      '  <div class="rack-price"><b>' + money(item.price) + '</b>' + original +
      '    <button class="rack-buy" type="button" data-add-best="' + esc(item.id) + '" aria-label="Thêm ' + esc(item.name) + ' vào giỏ">' +
      '      <svg class="icon icon-sm"><use href="#i-bag"></use></svg>' +
      '    </button>' +
      '  </div>' +
      '</div>' +
      '</article>'
    );
  }

  function openBestSellerModal(id) {
    const item = (window.__bestItems || []).find((entry) => entry.id === id);
    if (!item) return;
    const dims = item.dims ? '<p class="info-note">' + esc(item.dims) + '</p>' : '';
    const original = item.originalPrice && item.originalPrice > item.price ? ('<span class="price-old">' + money(item.originalPrice) + '</span>') : '';
    const html =
      '<div class="best-view">' +
      '  <div class="view360" id="bestView360">' +
      '    <div class="view360-inner" id="bestViewInner">' +
      '      <div class="view360-face view360-front"><img src="' + esc(item.front) + '" alt="' + esc(item.name) + ' (mặt trước)"></div>' +
      '      <div class="view360-face view360-back"><img src="' + esc(item.back || item.front) + '" alt="' + esc(item.name) + ' (mặt sau)"' + (item.back ? '' : ' style="transform:scaleX(-1);filter:brightness(0.92)"') + '></div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="best-view-actions">' +
      '    <button type="button" class="btn sm" id="bestFlip">Lật mặt sau</button>' +
      '    <button type="button" class="btn sm ghost" id="bestSpin">Xoay 360°</button>' +
      '  </div>' +
      '</div>' +
      '<div class="order-box">' +
      '  <div class="rack-brand" style="margin-bottom:6px">' + esc(item.brand) + '</div>' +
      '  <h3 style="margin:0 0 6px;font-family:Playfair Display,serif;font-size:20px">' + esc(item.name) + '</h3>' +
      '  <div class="rack-meta" style="margin-bottom:8px">' + esc([item.size ? ('Size ' + item.size) : '', item.color, item.material].filter(Boolean).join(' · ')) + '</div>' +
      dims +
      '  <div class="rack-price" style="font-size:18px;margin:10px 0"><b>' + money(item.price) + '</b> ' + original + '</div>' +
      '  <button type="button" class="btn block" id="bestAddCart">Thêm vào giỏ</button>' +
      '</div>';
    openInfo('Sản phẩm bán chạy', html, { wide: true });

    const flipBtn = $('#bestFlip');
    const spinBtn = $('#bestSpin');
    const inner = $('#bestViewInner');
    const view = $('#bestView360');
    let flipped = false;
    let spinning = false;
    if (flipBtn) {
      flipBtn.addEventListener('click', () => {
        flipped = !flipped;
        if (inner) inner.classList.toggle('flipped', flipped);
        flipBtn.textContent = flipped ? 'Lật mặt trước' : 'Lật mặt sau';
      });
    }
    if (spinBtn) {
      spinBtn.addEventListener('click', () => {
        spinning = !spinning;
        if (view) view.classList.toggle('spinning', spinning);
        spinBtn.textContent = spinning ? 'Dừng xoay' : 'Xoay 360°';
      });
    }
    const addBtn = $('#bestAddCart');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const product = findProductById(item.id) || getUploadProduct(item.id);
        if (!product) {
          toast('Món này vừa được giữ hoặc đã bán – chọn món khác nhé.');
          return;
        }
        addToCart(product.id, (product.sizes && product.sizes[0]) || 'Freesize', 1, { product });
        closeInfo();
      });
    }
  }

  async function renderHomeRack() {
    const rack = $('#bestRack');
    if (!rack) return;
    const stage = $('#rackStage');
    const scroll = $('#rackScroll');
    const empty = $('#rackEmpty');
    const total = $('#rackTotal');
    const uploads = await loadUploads(true);
    const list = bestSellerItems(uploads);

    if (total) total.textContent = list.length;
    if (!list.length) {
      rack.innerHTML = '';
      window.__bestItems = [];
      if (scroll) scroll.hidden = true;
      if (empty) empty.hidden = false;
      if (stage) stage.classList.add('is-empty');
      return;
    }

    if (scroll) scroll.hidden = false;
    if (empty) empty.hidden = true;
    if (stage) stage.classList.remove('is-empty');
    rack.innerHTML = list.map((item, index) => rackBestItem(item, index)).join('');
    window.__bestItems = list;
    initRackScroll();
  }

  function renderMyRack(uploads) {
    const rack = $('#myRack');
    if (!rack) return;
    const source = Array.isArray(uploads) ? uploads : uploadsCache || getLocalUploads();
    const list = source
      .slice()
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    const count = $('#myRackCount');
    if (count) {
      const rackCount = list.filter((item) => item.publishTarget !== 'floor').length;
      const reserved = list.filter((item) => {
        const entry = inventoryFor(item.id);
        return entry && entry.status === 'reserved';
      }).length;
      const sold = list.filter((item) => {
        const entry = inventoryFor(item.id);
        return entry && entry.status === 'sold';
      }).length;
      count.textContent = list.length
        ? 'Đã đăng ' + list.length + '/' + UPLOAD_LIMIT + ' món · Trang chủ: ' + rackCount +
          ' · Trong kho: ' + reserved + ' · Đã bán: ' + sold + '. Món mới nhất nằm đầu danh sách.'
        : 'Chưa có món nào. Chụp ảnh và đăng món đầu tiên lên web.';
    }
    rack.innerHTML = list.length
      ? list.map((upload, index) => rackUploadItem(upload, index, true)).join('')
      : Array.from({ length: 4 }, ghostRackItem).join('');
    updateStorageNote();
  }

  async function refreshMyRack(force) {
    const list = await loadUploads(force);
    renderMyRack(list);
    return list;
  }

  /* ---------------- Home ---------------- */
  async function initHome() {
    if (!$('#rowShirt')) return;

    await loadUploads(true);
    const catalog = catalogProducts();
    const shirts = catalog.filter((p) => p.cats.includes('shirt2h'));
    const newest = catalog.slice().sort((a, b) => {
      const adminNewest = (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
      return adminNewest || b.id.localeCompare(a.id);
    });
    const branded = catalog.filter((p) => p.authenticated);

    fillRow('#rowShirt', pickUniqueImages(shirts, 10));
    fillRow('#rowNew', pickUniqueImages(newest, 10));
    fillRow('#rowBrand', pickUniqueImages(branded, 10));
    renderHomeRack();

    renderCategoryTiles();
    renderBrandStrip();
    renderSuggestions();
  }

  function renderCategoryTiles() {
    const grid = $('#catGrid');
    if (!grid) return;
    const catalog = catalogProducts();
    const count = (predicate) => catalog.filter(predicate).length;
    const tiles = [
      { label: 'Áo Sơ Mi 2 Hand', img: 'shirt-01', href: 'category.html?cat=shirt2h', n: count((p) => p.cats.includes('shirt2h')) },
      { label: 'Quần Jeans', img: 'pants-01', href: 'category.html?q=jeans', n: count((p) => matchQuery(p, 'jeans')) },
      { label: 'Quần Kaki', img: 'pants-03', href: 'category.html?q=kaki', n: count((p) => matchQuery(p, 'kaki')) },
      { label: 'Áo Thun', img: 'tee-01', href: 'category.html?q=thun', n: count((p) => matchQuery(p, 'thun')) },
      { label: 'Áo Polo', img: 'polo-01', href: 'category.html?q=polo', n: count((p) => matchQuery(p, 'polo')) },
      { label: 'Áo Khoác', img: 'jacket-01', href: 'category.html?q=khoac', n: count((p) => matchQuery(p, 'khoac')) },
      { label: 'Áo Hoodie', img: 'hoodie-01', href: 'category.html?q=hoodie', n: count((p) => matchQuery(p, 'hoodie')) },
      { label: 'Hàng Hiệu', img: 'jacket-02', href: 'category.html?cat=brand', n: count((p) => p.authenticated), highlight: true }
    ];
    grid.innerHTML = tiles
      .map(
        (tile) =>
          '<a class="cat-tile ' + (tile.highlight ? 'highlight' : '') + '" href="' + tile.href + '">' +
          '<img loading="lazy" src="assets/img/' + tile.img + '.jpg" alt="' + esc(tile.label) + '">' +
          '<span class="cat-info"><b>' + esc(tile.label) + '</b><span>' + tile.n + ' sản phẩm</span></span>' +
          '</a>'
      )
      .join('');
  }

  function renderBrandStrip() {
    const strip = $('#brandStrip');
    if (!strip) return;
    const counts = {};
    catalogProducts().forEach((p) => { counts[p.brand] = (counts[p.brand] || 0) + 1; });
    const brands = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 14);
    strip.innerHTML = brands
      .map(
        ([brand, n]) =>
          '<a class="brand-chip" href="category.html?brand=' + encodeURIComponent(brand) + '">' +
          '<i>' + esc(brand.charAt(0).toUpperCase()) + '</i>' + esc(brand) +
          ' <span>' + n + '</span></a>'
      )
      .join('');
  }

  function renderSuggestions() {
    const grid = $('#gridSuggest');
    const more = $('#suggestMore');
    if (!grid) return;
    let shown = 12;
    const pool = pickUniqueImages(catalogProducts().sort((a, b) => b.discount - a.discount || b.sold - a.sold), Infinity);
    const draw = () => {
      grid.innerHTML = pool.slice(0, shown).map(productCard).join('');
      if (more) {
        if (shown >= pool.length) {
          more.textContent = 'Đã hiển thị tất cả';
          more.disabled = true;
          more.style.opacity = '0.55';
        } else {
          more.textContent = 'Xem thêm sản phẩm';
          more.disabled = false;
          more.style.opacity = '';
        }
      }
    };
    draw();
    if (more) {
      more.addEventListener('click', () => {
        shown += 12;
        draw();
      });
    }
  }

  /* ---------------- Category page ---------------- */
  async function initCategory() {
    const grid = $('#listingGrid');
    if (!grid) return;

    await loadUploads(true);
    const catalog = catalogProducts();

    const PRICE_RANGES = [
      { key: 'lt150', label: 'Dưới 150.000 ₫', min: 0, max: 149999 },
      { key: '150-300', label: '150.000 – 300.000 ₫', min: 150000, max: 300000 },
      { key: '300-500', label: '300.000 – 500.000 ₫', min: 300001, max: 500000 },
      { key: 'gt500', label: 'Trên 500.000 ₫', min: 500001, max: Number.MAX_SAFE_INTEGER }
    ];
    const SIZE_ORDER = ['S', 'M', 'L', 'XL', '29', '30', '31', '32', '34'];
    const CONDITIONS = ['Like new', 'Đã dùng tốt', 'Vintage'];
    const CATS = [
      ['all', 'Tất cả sản phẩm'],
      ['shirt2h', 'Áo Sơ Mi 2 Hand'],
      ['quan', 'Quần'],
      ['ao', 'Áo'],
      ['brand', 'Hàng Hiệu']
    ];
    const allSizes = Array.from(new Set(catalog.flatMap((p) => p.sizes))).sort(
      (a, b) => (SIZE_ORDER.indexOf(a) + 100) % 100 - ((SIZE_ORDER.indexOf(b) + 100) % 100)
    );
    const brandCounts = {};
    catalog.forEach((p) => { brandCounts[p.brand] = (brandCounts[p.brand] || 0) + 1; });
    const topBrands = Object.entries(brandCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);

    const state = {
      cat: param('cat') || 'all',
      q: param('q') || '',
      brand: param('brand') || '',
      sizes: [],
      conditions: [],
      price: null,
      sort: param('sort') || 'featured',
      page: 1,
      perPage: 24
    };
    if (!CATEGORY_LABELS[state.cat]) state.cat = 'all';

    function syncURL() {
      const params = new URLSearchParams();
      if (state.cat !== 'all') params.set('cat', state.cat);
      if (state.q) params.set('q', state.q);
      if (state.brand) params.set('brand', state.brand);
      if (state.sort !== 'featured') params.set('sort', state.sort);
      const query = params.toString();
      try {
        history.replaceState(null, '', 'category.html' + (query ? '?' + query : ''));
      } catch (e) { /* ignore */ }
    }

    function filteredProducts() {
      let list = catalog.slice();
      if (state.cat === 'brand') list = list.filter((p) => p.authenticated);
      else if (state.cat !== 'all') list = list.filter((p) => p.cats.includes(state.cat));
      if (state.q) list = list.filter((p) => matchQuery(p, state.q));
      if (state.brand) list = list.filter((p) => p.brand === state.brand);
      if (state.sizes.length) list = list.filter((p) => p.sizes.some((s) => state.sizes.includes(s)));
      if (state.conditions.length) list = list.filter((p) => state.conditions.includes(p.condition));
      if (state.price) {
        const range = PRICE_RANGES.find((r) => r.key === state.price);
        if (range) list = list.filter((p) => p.price >= range.min && p.price <= range.max);
      }
      if (state.sort === 'best') list.sort((a, b) => b.sold - a.sold);
      else if (state.sort === 'new') list.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0) || b.id.localeCompare(a.id));
      else if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
      else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
      else if (state.sort === 'discount') list.sort((a, b) => b.discount - a.discount);
      return list;
    }

    function chipButton(label, type, value) {
      return (
        '<button class="chip" type="button" data-chip="' + type + '" data-value="' + esc(value) + '">' +
        esc(label) + ' <span style="color:#aaa">×</span></button>'
      );
    }

    function renderFilters() {
      $('#catFilters').innerHTML = CATS.map(([key, label]) => {
        const n = key === 'all' ? catalog.length : key === 'brand' ? catalog.filter((p) => p.authenticated).length : catalog.filter((p) => p.cats.includes(key)).length;
        return '<button type="button" class="filter-link ' + (state.cat === key ? 'active' : '') + '" data-filter-cat="' + key + '">' + label + '<em>' + n + '</em></button>';
      }).join('');

      $('#sizeFilters').innerHTML = allSizes
        .map((size) => '<button type="button" class="size-btn ' + (state.sizes.includes(size) ? 'active' : '') + '" data-filter-size="' + size + '">' + size + '</button>')
        .join('');

      $('#conditionFilters').innerHTML = CONDITIONS.map(
        (condition) =>
          '<label class="check-row"><input type="checkbox" data-filter-cond value="' + esc(condition) + '" ' +
          (state.conditions.includes(condition) ? 'checked' : '') + '> ' + esc(condition) + '</label>'
      ).join('');

      $('#priceFilters').innerHTML = PRICE_RANGES.map(
        (range) =>
          '<button type="button" class="filter-link ' + (state.price === range.key ? 'active' : '') + '" data-filter-price="' + range.key + '">' +
          range.label + (state.price === range.key ? '<em>✓</em>' : '') + '</button>'
      ).join('');

      $('#brandFilters').innerHTML =
        topBrands.map(
          ([brand, n]) =>
            '<button type="button" class="filter-link ' + (state.brand === brand ? 'active' : '') + '" data-filter-brand="' + esc(brand) + '">' +
            esc(brand) + '<em>' + n + '</em></button>'
        ).join('') +
        (state.brand ? '<button type="button" class="filter-link" data-filter-brand="">Tất cả thương hiệu</button>' : '');
    }

    function renderChips() {
      const chips = [];
      if (state.q) chips.push(chipButton('“' + state.q + '”', 'q', state.q));
      if (state.brand) chips.push(chipButton(state.brand, 'brand', state.brand));
      state.sizes.forEach((size) => chips.push(chipButton('Size ' + size, 'size', size)));
      state.conditions.forEach((condition) => chips.push(chipButton(condition, 'condition', condition)));
      if (state.price) {
        const range = PRICE_RANGES.find((r) => r.key === state.price);
        if (range) chips.push(chipButton(range.label, 'price', state.price));
      }
      $('#activeChips').innerHTML = chips.join('');
    }

    function render() {
      const list = filteredProducts();
      let title = CATEGORY_LABELS[state.cat] || 'Tất cả sản phẩm';
      if (state.q) title = 'Kết quả cho “' + state.q + '”';
      if (state.brand) title = state.brand;
      $('#listingTitle').textContent = title;
      $('#crumbCat').textContent = state.q ? 'Tìm kiếm' : CATEGORY_LABELS[state.cat] || 'Sản phẩm';

      const descriptions = {
        all: catalog.length + ' sản phẩm: áo sơ mi 2 hand, quần, áo và hàng hiệu đã xác thực.',
        shirt2h: 'Tuyển chọn áo sơ mi 2 hand đã giặt hấp, kiểm tra form và đường may.',
        quan: 'Quần jeans, kaki, tây và short cho nam – dễ phối, bền form.',
        ao: 'Áo thun, polo, hoodie và áo khoác nam – chất liệu thoải mái.',
        brand: 'Các món hàng hiệu đã được kiểm tra tem mác và form dáng.'
      };
      $('#listingDesc').textContent = state.q
        ? 'Tìm thấy ' + list.length + ' sản phẩm phù hợp với từ khóa.'
        : descriptions[state.cat] || descriptions.all;

      $('#resultCount').textContent = list.length;
      const visible = list.slice(0, state.page * state.perPage);
      $('#listingGrid').innerHTML = visible.map(productCard).join('');
      $('#emptyState').classList.toggle('hidden', list.length > 0);
      const loadMore = $('#loadMore');
      if (list.length > visible.length) {
        loadMore.style.display = 'inline-flex';
      } else {
        loadMore.style.display = 'none';
      }
      $('#sortSelect').value = state.sort;
      renderFilters();
      renderChips();
    }

    function resetAll() {
      state.cat = 'all';
      state.q = '';
      state.brand = '';
      state.sizes = [];
      state.conditions = [];
      state.price = null;
      state.sort = 'featured';
      state.page = 1;
      $$('.search-form input').forEach((input) => { input.value = ''; });
      syncURL();
      render();
    }

    /* events */
    $('#filters').addEventListener('click', (event) => {
      const cat = event.target.closest('[data-filter-cat]');
      if (cat) {
        state.cat = cat.dataset.filterCat;
        state.page = 1;
        syncURL();
        render();
        return;
      }
      const size = event.target.closest('[data-filter-size]');
      if (size) {
        const value = size.dataset.filterSize;
        state.sizes = state.sizes.includes(value) ? state.sizes.filter((s) => s !== value) : state.sizes.concat(value);
        state.page = 1;
        render();
        return;
      }
      const price = event.target.closest('[data-filter-price]');
      if (price) {
        const key = price.dataset.filterPrice;
        state.price = state.price === key ? null : key;
        state.page = 1;
        render();
        return;
      }
      const brand = event.target.closest('[data-filter-brand]');
      if (brand) {
        const value = brand.dataset.filterBrand;
        state.brand = state.brand === value ? '' : value;
        state.page = 1;
        syncURL();
        render();
      }
    });

    $('#filters').addEventListener('change', (event) => {
      const condition = event.target.closest('[data-filter-cond]');
      if (!condition) return;
      const value = condition.value;
      state.conditions = condition.checked
        ? state.conditions.concat(value)
        : state.conditions.filter((c) => c !== value);
      state.page = 1;
      render();
    });

    $('#activeChips').addEventListener('click', (event) => {
      const button = event.target.closest('[data-chip]');
      if (!button) return;
      const type = button.dataset.chip;
      const value = button.dataset.value;
      if (type === 'q') state.q = '';
      else if (type === 'brand') state.brand = '';
      else if (type === 'size') state.sizes = state.sizes.filter((s) => s !== value);
      else if (type === 'condition') state.conditions = state.conditions.filter((c) => c !== value);
      else if (type === 'price') state.price = null;
      state.page = 1;
      syncURL();
      render();
    });

    const sortSelect = $('#sortSelect');
    sortSelect.value = state.sort;
    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      state.page = 1;
      syncURL();
      render();
    });

    $('#clearFilters').addEventListener('click', resetAll);
    $('#emptyReset').addEventListener('click', resetAll);
    $('#loadMore').addEventListener('click', () => {
      state.page += 1;
      render();
    });
    const filterToggle = $('#filterToggle');
    if (filterToggle) {
      filterToggle.addEventListener('click', () => $('#filters').classList.toggle('show'));
    }

    if (state.q) $$('.search-form input').forEach((input) => { input.value = state.q; });
    render();
  }

  /* ---------------- Product page ---------------- */
  function bindClothInteraction(scope) {
    const cloth = $('#pdCloth', scope);
    const img = $('#pdMainImage', scope);
    if (!cloth || !img) return;

    let raf = 0;
    let dragging = false;
    const target = { rx: 0, ry: 0, x: 0, y: 0, scale: 1 };
    const current = { rx: 0, ry: 0, x: 0, y: 0, scale: 1 };

    const apply = () => {
      const ease = 0.2;
      current.rx += (target.rx - current.rx) * ease;
      current.ry += (target.ry - current.ry) * ease;
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;
      current.scale += (target.scale - current.scale) * ease;
      img.style.setProperty('--cloth-rx', current.rx.toFixed(2) + 'deg');
      img.style.setProperty('--cloth-ry', current.ry.toFixed(2) + 'deg');
      img.style.setProperty('--cloth-x', current.x.toFixed(2) + 'px');
      img.style.setProperty('--cloth-y', current.y.toFixed(2) + 'px');
      img.style.setProperty('--cloth-scale', current.scale.toFixed(3));
      if (Math.abs(target.rx - current.rx) > 0.02 || Math.abs(target.ry - current.ry) > 0.02 ||
          Math.abs(target.x - current.x) > 0.05 || Math.abs(target.y - current.y) > 0.05 ||
          Math.abs(target.scale - current.scale) > 0.001) {
        raf = requestAnimationFrame(apply);
      } else {
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const setFromPointer = (event) => {
      const rect = cloth.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
      target.rx = -ny * 8;
      target.ry = nx * 12;
      target.x = nx * 8;
      target.y = ny * 5;
      target.scale = 1.04;
    };
    const reset = () => {
      target.rx = 0;
      target.ry = 0;
      target.x = 0;
      target.y = 0;
      target.scale = 1;
      kick();
    };

    cloth.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' && !dragging) return;
      setFromPointer(event);
      kick();
    });
    cloth.addEventListener('pointerdown', (event) => {
      dragging = true;
      cloth.classList.add('is-touching');
      try { cloth.setPointerCapture(event.pointerId); } catch (e) { /* ignore */ }
      setFromPointer(event);
      kick();
    });
    const endDrag = () => {
      dragging = false;
      cloth.classList.remove('is-touching');
      reset();
    };
    cloth.addEventListener('pointerup', endDrag);
    cloth.addEventListener('pointercancel', endDrag);
    cloth.addEventListener('pointerleave', () => {
      if (!dragging) reset();
    });
    cloth.addEventListener('click', () => {
      cloth.classList.remove('swing');
      void cloth.offsetWidth;
      cloth.classList.add('swing');
      window.setTimeout(() => cloth.classList.remove('swing'), 950);
    });
  }

  async function initProduct() {
    const root = $('#productDetail');
    if (!root) return;

    const id = param('id');
    await loadUploads(true);
    const catalog = catalogProducts();
    let product = catalog.find((p) => p.id === id);
    if (!product && id) {
      const entry = inventoryFor(id);
      if (entry) {
        const isSold = entry.status === 'sold';
        document.title = (isSold ? 'Món đã bán' : 'Món đang được giữ') + ' – Cửu Thiên Shop';
        const crumb = $('#breadcrumb');
        if (crumb) {
          crumb.innerHTML = '<a href="index.html">Trang chủ</a><span class="sep">/</span><span>' +
            (isSold ? 'Món đã bán' : 'Món đang được giữ') + '</span>';
        }
        root.innerHTML =
          '<div class="product-unavailable">' +
          '<span class="product-unavailable-icon"><svg class="icon"><use href="#i-' + (isSold ? 'shield' : 'bag') + '"></use></svg></span>' +
          '<h1>' + (isSold ? 'Món này đã được bán' : 'Món này đang được giữ cho khách') + '</h1>' +
          '<p>' + (isSold
            ? 'Cảm ơn bạn đã quan tâm. Cửu Thiên cập nhật hàng mới mỗi ngày – xem thêm các món khác nhé.'
            : 'Món đang nằm trong kho chờ giao cho khách. Nếu đơn không thành công, món sẽ trở lại sàn.') + '</p>' +
          '<div class="info-actions"><a class="btn" href="category.html">Xem món khác</a>' +
          '<a class="btn ghost" href="index.html#hang-dep">Hàng đẹp mỗi ngày</a></div>' +
          '</div>';
        return;
      }
    }
    if (!product) product = catalog[0];
    if (!product) return;
    if (!id || product.id !== id) {
      try { history.replaceState(null, '', 'product.html?id=' + product.id); } catch (e) { /* ignore */ }
    }

    const catKey = product.cats.includes('shirt2h') ? 'shirt2h' : product.cats.includes('quan') ? 'quan' : 'ao';
    const catLabel = CATEGORY_LABELS[catKey] || 'Sản phẩm';
    document.title = product.name + ' – Cửu Thiên Shop';
    $('#breadcrumb').innerHTML =
      '<a href="index.html">Trang chủ</a><span class="sep">/</span>' +
      '<a href="category.html?cat=' + catKey + '">' + catLabel + '</a><span class="sep">/</span>' +
      '<span>' + esc(product.name) + '</span>';

    const conditionNotes = {
      'Like new': 'Gần như mới, không lỗi, đã giặt hấp và kiểm tra kỹ.',
      'Đã dùng tốt': 'Đã sử dụng, còn form đẹp, đã kiểm tra lỗi và giặt hấp.',
      'Vintage': 'Đồ cũ theo thời gian, có nét phai tự nhiên, đã vệ sinh kỹ.'
    };

    const thumbs = product.gallery
      .map((src, i) =>
        '<button class="pd-thumb ' + (i === 0 ? 'active' : '') + '" type="button" data-thumb="' + src + '">' +
        '<img src="' + src + '" alt="' + esc(product.name) + ' - ảnh ' + (i + 1) + '"></button>'
      )
      .join('');

    const sizes = product.sizes
      .map((size, i) => '<button class="pd-option ' + (i === 0 ? 'active' : '') + '" type="button" data-size="' + size + '">' + size + '</button>')
      .join('');

    const measure = productMeasurements(product);
    const isPants = product.cats.includes('quan');
    const measureRows = isPants
      ? [
          ['Ngang hông', measure.width || '—'],
          ['Dài quần', measure.length || '—']
        ]
      : [
          ['Ngang vai', measure.shoulder || '—'],
          ['Ngang ngực', measure.width || '—'],
          ['Dài áo', measure.length || '—'],
          ['Dài tay', measure.sleeve || '—']
        ];

    root.innerHTML =
      '<div class="product-detail">' +
      '  <div class="pd-gallery">' +
      '    <div class="pd-thumbs">' + thumbs + '</div>' +
      '    <div class="pd-main" id="pdCloth" aria-label="Ảnh sản phẩm – chạm để xem chuyển động">' +
      '      <img id="pdMainImage" src="' + product.gallery[0] + '" alt="' + esc(product.name) + '">' +
      '      <span class="pd-cloth-hint"><svg class="icon icon-sm"><use href="#i-spark"></use></svg> Chạm vào món đồ để xem chuyển động</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="pd-info">' +
      '    <div class="pd-brand">' + esc(product.brand) + '</div>' +
      '    <h1 class="pd-name">' + esc(product.name) + '</h1>' +
      '    <div class="pd-rating">' +
      '      <span class="stars">★★★★★</span><b style="color:#333">' + Number(product.rating).toFixed(1) + '</b>' +
      '      <span>(' + product.reviews + ' đánh giá)</span><span class="sep">|</span><span>Đã bán ' + product.sold + '</span>' +
      '    </div>' +
      '    <div class="pd-badges">' +
      '      <span class="badge condition">' + esc(product.condition) + '</span>' +
      (product.authenticated
        ? '<span class="badge auth"><svg class="icon"><use href="#i-shield"></use></svg> Đã xác thực</span>'
        : '<span class="badge condition">Hàng thường</span>') +
      adminEditButton(product.id, 'pd-admin-edit') +
      '    </div>' +
      '    <div class="pd-price-box">' +
      '      <div class="pd-price"><span class="price">' + money(product.price) + '</span>' +
      '      <span class="price-old">' + money(product.originalPrice) + '</span>' +
      '      <span class="price-off">-' + product.discount + '%</span></div>' +
      '      <div class="pd-save">Tiết kiệm <b>' + money(product.originalPrice - product.price) + '</b> so với giá gốc</div>' +
      '    </div>' +
      '    <div class="pd-block">' +
      '      <div class="pd-label">Tình trạng &amp; nguồn gốc</div>' +
      '      <dl class="pd-condition">' +
      '        <div><dt>Tình trạng</dt><dd>' + esc(product.condition) + '</dd></div>' +
      '        <div><dt>Kích thước</dt><dd>' + esc(product.sizes.join(', ')) + '</dd></div>' +
      '        <div><dt>Màu</dt><dd>' + esc(product.colors.join(', ')) + '</dd></div>' +
      '        <div><dt>Chất liệu / vải</dt><dd>' + esc(product.material) + '</dd></div>' +
      '        <div><dt>Form dáng</dt><dd>' + esc(product.fit || 'Regular') + '</dd></div>' +
      '        <div><dt>Xuất xứ</dt><dd>' + esc(product.origin) + '</dd></div>' +
      '        <div><dt>Xác thực</dt><dd>' + (product.authenticated ? 'Đã kiểm tra' : 'Hàng thường') + '</dd></div>' +
      '      </dl>' +
      '      <p class="section-sub" style="margin:10px 0 0">' + (conditionNotes[product.condition] || '') + '</p>' +
      '    </div>' +
      '    <div class="pd-block">' +
      '      <div class="pd-label">Số đo chi tiết <span>đơn vị cm</span></div>' +
      '      <div class="pd-measure-grid">' +
      measureRows.map(([label, value]) =>
        '<div><span>' + label + '</span><b>' + value + (value === '—' ? '' : ' cm') + '</b></div>'
      ).join('') +
      '      </div>' +
      '      <p class="section-sub" style="margin:8px 0 0">Số đo  được đo phẳng trên mặt trước; sai số khoảng 0,5–1 cm.</p>' +
      '    </div>' +
      '    <div class="pd-block">' +
      '      <div class="pd-label">Chọn kích thước</div>' +
      '      <div class="pd-option-row" id="sizeOptions">' + sizes + '</div>' +
      '    </div>' +
      '    <div class="pd-block">' +
      '      <div class="pd-label">Số lượng</div>' +
      '      <div class="qty-row">' +
      '        <div class="qty"><button type="button" id="qtyMinus" aria-label="Giảm">−</button>' +
      '        <input id="qtyInput" value="1" readonly aria-label="Số lượng">' +
      '        <button type="button" id="qtyPlus" aria-label="Tăng">+</button></div>' +
      '        <span class="stock-note">Còn <b>1</b> chiếc · mỗi món 2 hand là duy nhất</span>' +
      '      </div>' +
      '    </div>' +
      '    <div class="pd-actions">' +
      '      <button class="btn outline" type="button" id="addCart">Thêm vào giỏ</button>' +
      '      <button class="btn" type="button" id="buyNow">Mua ngay</button>' +
      '    </div>' +
      '    <div class="trust-row">' +
      '      <div class="trust-item"><svg class="icon"><use href="#i-shield"></use></svg><div><b>Kiểm tra hàng</b><span>Form, tem mác, đường may</span></div></div>' +
      '      <div class="trust-item"><svg class="icon"><use href="#i-return"></use></svg><div><b>Đổi trả 7 ngày</b><span>Nếu sai mô tả ()</span></div></div>' +
      '      <div class="trust-item"><svg class="icon"><use href="#i-truck"></use></svg><div><b>Freeship </b><span>Đơn từ 500.000 ₫</span></div></div>' +
      '    </div>' +
      '  </div>' +
      '</div>' +
      '<div class="pd-accordion-wrap">' +
      '  <div class="pd-accordion">' +
      '    <details open><summary>Mô tả sản phẩm</summary><div class="acc-body">' + esc(product.desc) +
      '<br><br>Hình ảnh và thông tin sản phẩm thuộc website, không phải hàng bán thật.</div></details>' +
      '    <details><summary>Tình trạng &amp; xác thực</summary><div class="acc-body">' +
      'Sản phẩm được phân loại <b>' + esc(product.condition) + '</b>. ' +
      (product.authenticated ? 'Món này có badge “Đã xác thực” – tem mác và form dáng đã được kiểm tra trong bản chính thức.' : 'Món này là hàng thường, chưa qua bước xác thực hàng hiệu.') +
      '</div></details>' +
      '    <details><summary>Chính sách đổi trả</summary><div class="acc-body">Hỗ trợ đổi trả trong 7 ngày nếu sản phẩm sai mô tả. bản chính thức chưa có giao dịch thật; chính sách chính thức sẽ do cửa hàng cập nhật.</div></details>' +
      '    <details><summary>Hướng dẫn chọn size</summary><div class="acc-body">Đây là hàng 2 hand nên size có thể lệch nhẹ so với đồ mới. Bảng size tham khảo: S (1m55–1m65), M (1m65–1m72), L (1m72–1m78), XL (1m78–1m85). Nếu phân vân, hãy nhắn shop để được đo lại form.</div></details>' +
      '  </div>' +
      '</div>';

    let selectedSize = product.sizes[0];
    bindClothInteraction(root);

    $$('.pd-thumb', root).forEach((button) => {
      button.addEventListener('click', () => {
        $$('.pd-thumb', root).forEach((item) => item.classList.remove('active'));
        button.classList.add('active');
        const main = $('#pdMainImage');
        if (main) main.src = button.dataset.thumb;
      });
    });

    const sizeOptions = $('#sizeOptions');
    if (sizeOptions) {
      sizeOptions.addEventListener('click', (event) => {
        const button = event.target.closest('[data-size]');
        if (!button) return;
        $$('.pd-option', sizeOptions).forEach((item) => item.classList.remove('active'));
        button.classList.add('active');
        selectedSize = button.dataset.size;
      });
    }

    const addCart = $('#addCart');
    if (addCart) addCart.addEventListener('click', () => addToCart(product.id, selectedSize, 1, { product }));

    const buyNow = $('#buyNow');
    if (buyNow) {
      buyNow.addEventListener('click', () => {
        addToCart(product.id, selectedSize, 1, { product, checkout: true });
      });
    }

    const qtyPlus = $('#qtyPlus');
    if (qtyPlus) qtyPlus.addEventListener('click', () => toast('Mỗi món 2 hand chỉ có 1 chiếc – bản chính thức.'));
    const qtyMinus = $('#qtyMinus');
    if (qtyMinus) qtyMinus.addEventListener('click', () => toast('Số lượng tối thiểu là 1.'));

    const relatedPool = pickUniqueImages(
      catalog.filter(
        (item) => item.id !== product.id && item.img !== product.img && item.cats.some((cat) => product.cats.includes(cat))
      ),
      5
    );
    if (relatedPool.length < 5) {
      const seen = new Set(relatedPool.map((item) => item.img));
      for (const item of catalog) {
        if (relatedPool.length >= 5) break;
        if (item.id === product.id || seen.has(item.img)) continue;
        seen.add(item.img);
        relatedPool.push(item);
      }
    }
    const relatedGrid = $('#relatedGrid');
    if (relatedGrid) relatedGrid.innerHTML = relatedPool.slice(0, 5).map(productCard).join('');
  }

  /* ---------------- Up đồ ---------------- */
  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error || new Error('read-error'));
      reader.readAsDataURL(file);
    });
  }

  function compressImage(dataUrl) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } catch (e) {
          resolve(dataUrl);
        }
      };
      image.onerror = () => resolve(dataUrl);
      image.src = dataUrl;
    });
  }

  /*
   * Tự làm sạch ảnh sản phẩm: tách phông trắng bằng flood-fill từ viền,
   * cắt sát món đồ, đặt lên nền kem + đổ bóng mềm để ảnh đồng bộ, dễ nhìn.
   * Ảnh nền phức tạp sẽ được giữ nguyên và chỉ căn giữa lại.
   */
  function polishProductPhoto(dataUrl, options) {
    const opts = options || {};
    const maxSide = Math.max(360, Number(opts.maxSide) || 900);
    const quality = Math.min(0.94, Math.max(0.7, Number(opts.quality) || 0.86));
    const clean = opts.clean !== false;
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        try {
          const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
          const w = Math.max(1, Math.round(image.width * scale));
          const h = Math.max(1, Math.round(image.height * scale));
          const work = document.createElement('canvas');
          work.width = w;
          work.height = h;
          const context = work.getContext('2d', { willReadFrequently: true });
          context.drawImage(image, 0, 0, w, h);
          let pixels;
          try {
            pixels = context.getImageData(0, 0, w, h);
          } catch (e) {
            resolve(compressImage(dataUrl));
            return;
          }
          const data = pixels.data;

          /* Lấy màu nền từ 4 góc ảnh. */
          const patch = Math.max(4, Math.round(Math.min(w, h) * 0.08));
          let br = 0;
          let bg = 0;
          let bb = 0;
          let bn = 0;
          let lumSum = 0;
          let lumSq = 0;
          const sample = (x0, y0) => {
            for (let y = y0; y < Math.min(h, y0 + patch); y += 2) {
              for (let x = x0; x < Math.min(w, x0 + patch); x += 2) {
                const i = (y * w + x) * 4;
                if (data[i + 3] < 40) continue;
                br += data[i];
                bg += data[i + 1];
                bb += data[i + 2];
                const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                lumSum += lum;
                lumSq += lum * lum;
                bn++;
              }
            }
          };
          sample(0, 0);
          sample(w - patch, 0);
          sample(0, h - patch);
          sample(w - patch, h - patch);
          const bgR = bn ? br / bn : 255;
          const bgG = bn ? bg / bn : 255;
          const bgB = bn ? bb / bn : 255;
          const meanLum = bn ? lumSum / bn : 255;
          const stdLum = bn ? Math.sqrt(Math.max(0, lumSq / bn - meanLum * meanLum)) : 0;
          const maxBg = Math.max(bgR, bgG, bgB);
          const minBg = Math.min(bgR, bgG, bgB);
          const bgSat = maxBg ? (maxBg - minBg) / maxBg : 0;
          const lightBackground = meanLum > 196 && bgSat < 0.22 && stdLum < 30;

          let cleaned = false;
          let mask = null;
          if (clean && lightBackground && w * h > 900) {
            mask = new Uint8Array(w * h);
            const stack = [];
            const isBackground = (index) => {
              const i = index * 4;
              if (data[i + 3] < 36) return true;
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              const dr = r - bgR;
              const dg = g - bgG;
              const db = b - bgB;
              if (dr * dr + dg * dg + db * db < 56 * 56) return true;
              const max = Math.max(r, g, b);
              const min = Math.min(r, g, b);
              const sat = max ? (max - min) / max : 0;
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              return lum > 232 && sat < 0.09;
            };
            const push = (index) => {
              if (index >= 0 && index < mask.length && !mask[index]) stack.push(index);
            };
            for (let x = 0; x < w; x++) {
              push(x);
              push((h - 1) * w + x);
            }
            for (let y = 0; y < h; y++) {
              push(y * w);
              push(y * w + w - 1);
            }
            while (stack.length) {
              const index = stack.pop();
              if (mask[index] || !isBackground(index)) continue;
              mask[index] = 1;
              const x = index % w;
              const y = (index - x) / w;
              if (x > 0) push(index - 1);
              if (x < w - 1) push(index + 1);
              if (y > 0) push(index - w);
              if (y < h - 1) push(index + w);
            }

            let subject = 0;
            for (let i = 0; i < mask.length; i++) {
              if (!mask[i]) subject++;
            }
            const ratio = subject / mask.length;
            if (ratio >= 0.14 && ratio <= 0.995) {
              cleaned = true;
              const alpha = new Uint8ClampedArray(w * h);
              for (let i = 0; i < mask.length; i++) alpha[i] = mask[i] ? 0 : 255;
              /* Làm mềm viền để món đồ không bị cắt cứng. */
              for (let y = 1; y < h - 1; y++) {
                for (let x = 1; x < w - 1; x++) {
                  const index = y * w + x;
                  if (mask[index]) continue;
                  let sum = 0;
                  let count = 0;
                  let nearBackground = false;
                  for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                      const a = alpha[index + dy * w + dx];
                      sum += a;
                      count++;
                      if (a === 0) nearBackground = true;
                    }
                  }
                  if (nearBackground) alpha[index] = Math.round(sum / count);
                }
              }
              for (let i = 0; i < alpha.length; i++) data[i * 4 + 3] = alpha[i];
            }
          }

          context.putImageData(pixels, 0, 0);

          let source = work;
          let sx = 0;
          let sy = 0;
          let sw = w;
          let sh = h;
          if (cleaned) {
            let minX = w;
            let minY = h;
            let maxX = -1;
            let maxY = -1;
            for (let y = 0; y < h; y++) {
              for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] <= 24) continue;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
            if (maxX > minX && maxY > minY) {
              const pad = Math.max(2, Math.round(Math.min(w, h) * 0.015));
              sx = Math.max(0, minX - pad);
              sy = Math.max(0, minY - pad);
              sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
              sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
              const cropped = document.createElement('canvas');
              cropped.width = sw;
              cropped.height = sh;
              cropped.getContext('2d').drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
              source = cropped;
              sx = 0;
              sy = 0;
            } else {
              cleaned = false;
            }
          }

          const outW = Math.round(Math.min(1000, Math.max(480, Number(opts.outputWidth) || maxSide)));
          const outH = Math.round(outW * 1.25);
          const out = document.createElement('canvas');
          out.width = outW;
          out.height = outH;
          const ctx = out.getContext('2d');
          const backdrop = ctx.createLinearGradient(0, 0, 0, outH);
          backdrop.addColorStop(0, '#fffdf9');
          backdrop.addColorStop(0.62, '#f7f0e5');
          backdrop.addColorStop(1, '#eee4d6');
          ctx.fillStyle = backdrop;
          ctx.fillRect(0, 0, outW, outH);

          const glow = ctx.createRadialGradient(outW / 2, outH * 0.4, 8, outW / 2, outH * 0.4, outW * 0.68);
          glow.addColorStop(0, 'rgba(255,255,255,0.92)');
          glow.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, outW, outH);

          const fitW = outW * (cleaned ? 0.84 : 0.9);
          const fitH = outH * (cleaned ? 0.78 : 0.84);
          const ratio = Math.min(fitW / sw, fitH / sh);
          const dw = Math.max(1, Math.round(sw * ratio));
          const dh = Math.max(1, Math.round(sh * ratio));
          const dx = Math.round((outW - dw) / 2);
          const dy = Math.round(outH * 0.47 - dh / 2);

          if (cleaned) {
            const cx = outW / 2;
            const rx = Math.max(24, Math.min(dw * 0.44, outW * 0.4));
            const ry = Math.max(7, Math.min(dh * 0.04, 26));
            const cy = Math.min(outH * 0.94, dy + dh - ry * 0.15);
            const shadow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
            shadow.addColorStop(0, 'rgba(72,54,34,0.24)');
            shadow.addColorStop(0.55, 'rgba(72,54,34,0.1)');
            shadow.addColorStop(1, 'rgba(72,54,34,0)');
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1, ry / rx);
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, Math.PI * 2);
            ctx.fillStyle = shadow;
            ctx.fill();
            ctx.restore();
          }

          try {
            ctx.filter = 'saturate(1.04) contrast(1.03)';
          } catch (e) { /* trình duyệt cũ bỏ qua */ }
          ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
          ctx.filter = 'none';

          try {
            resolve(out.toDataURL('image/jpeg', quality));
          } catch (e) {
            resolve(compressImage(dataUrl));
          }
        } catch (e) {
          resolve(compressImage(dataUrl));
        }
      };
      image.onerror = () => resolve(dataUrl);
      image.src = dataUrl;
    });
  }

  /* AI: đọc ảnh, ước lượng màu và số đo, gợi ý thông tin món đồ. */
  const AI_COLORS = [
    ['Đen', 28, 28, 30],
    ['Xám', 128, 128, 130],
    ['Trắng', 244, 242, 236],
    ['Kem', 228, 216, 194],
    ['Be', 198, 176, 140],
    ['Kaki', 140, 126, 96],
    ['Nâu', 116, 82, 56],
    ['Đỏ', 178, 42, 48],
    ['Hồng', 214, 142, 154],
    ['Hồng nhạt', 240, 205, 220],
    ['Cam', 210, 116, 52],
    ['Vàng', 212, 188, 76],
    ['Xanh lá', 84, 130, 76],
    ['Xanh navy', 36, 56, 92],
    ['Xanh đậm', 42, 58, 78],
    ['Xanh dương', 68, 112, 174],
    ['Xanh nhạt', 150, 186, 210],
    ['Tím', 118, 82, 148]
  ];

  function hashString(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function readImageStats(dataUrl) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        const size = 72;
        const from = Math.floor(size * 0.32);
        const to = Math.ceil(size * 0.68);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, size, size);
        let pixels;
        try {
          pixels = context.getImageData(0, 0, size, size).data;
        } catch (e) {
          resolve({ ratio: image.height / Math.max(1, image.width), rgb: null, whiteRatio: 0, fingerprint: 0 });
          return;
        }
        const bins = new Map();
        let total = 0;
        let lightNeutral = 0;
        let fingerprint = 2166136261;
        for (let y = from; y < to; y++) {
          for (let x = from; x < to; x++) {
            const i = (y * size + x) * 4;
            const rr = pixels[i];
            const gg = pixels[i + 1];
            const bb = pixels[i + 2];
            if (pixels[i + 3] < 180) continue;
            if (i % 97 === 0) {
              fingerprint = (Math.imul(fingerprint, 31) + rr * 3 + gg * 5 + bb * 7 + 11) >>> 0;
            }
            const max = Math.max(rr, gg, bb);
            const min = Math.min(rr, gg, bb);
            const sat = max ? (max - min) / max : 0;
            const lum = 0.299 * rr + 0.587 * gg + 0.114 * bb;
            total++;
            if (lum > 205 && sat < 0.16) lightNeutral++;
            const key = Math.min(224, Math.round(rr / 32) * 32) + ',' +
              Math.min(224, Math.round(gg / 32) * 32) + ',' +
              Math.min(224, Math.round(bb / 32) * 32);
            const bucket = bins.get(key) || { n: 0, r: 0, g: 0, b: 0 };
            bucket.n++;
            bucket.r += rr;
            bucket.g += gg;
            bucket.b += bb;
            bins.set(key, bucket);
          }
        }
        const sorted = [...bins.values()].sort((a, b) => b.n - a.n);
        if (!sorted.length) {
          resolve({ ratio: image.height / Math.max(1, image.width), rgb: null, whiteRatio: 0, fingerprint: fingerprint >>> 0 });
          return;
        }
        const top = sorted[0];
        const topRgb = [top.r / top.n, top.g / top.n, top.b / top.n];
        let wr = 0;
        let wg = 0;
        let wb = 0;
        let weight = 0;
        sorted.slice(0, 6).forEach((bucket) => {
          const rgb = [bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n];
          const distance = Math.pow(rgb[0] - topRgb[0], 2) + Math.pow(rgb[1] - topRgb[1], 2) + Math.pow(rgb[2] - topRgb[2], 2);
          if (distance > 70 * 70) return;
          wr += bucket.r;
          wg += bucket.g;
          wb += bucket.b;
          weight += bucket.n;
        });
        resolve({
          ratio: image.height / Math.max(1, image.width),
          rgb: weight ? [wr / weight, wg / weight, wb / weight] : topRgb,
          whiteRatio: total ? lightNeutral / total : 0,
          fingerprint: fingerprint >>> 0
        });
      };
      image.onerror = () => resolve({ ratio: 1.33, rgb: null, whiteRatio: 0, fingerprint: 0 });
      image.src = dataUrl;
    });
  }

  function pickAiColor(stats) {
    if (!stats.rgb) return 'Trắng ngà';
    const [r, g, b] = stats.rgb;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max ? (max - min) / max : 0;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 210 && sat < 0.14) return 'Trắng';
    if (lum < 36 && sat < 0.25) return 'Đen';
    let best = 'Xám';
    let bestDistance = Infinity;
    AI_COLORS.forEach(([name, cr, cg, cb]) => {
      const distance = Math.pow(r - cr, 2) + Math.pow(g - cg, 2) + Math.pow(b - cb, 2);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = name;
      }
    });
    return best;
  }

  function buildAiSuggestion(stats, fileName) {
    const source = String(fileName || '').toLowerCase();
    const rand = seededRandom(hashString(source + '|' + stats.fingerprint + '|' + Math.round(stats.ratio * 100)));

    let category;
    if (/(quan|pant|jean|kaki|trouser)/.test(source)) category = 'quan';
    else if (/(shirt|somi|so-mi|oxford|poplin)/.test(source)) category = 'shirt2h';
    else if (/(^ao[-_. ]?)|(tee|thun|polo|hoodie|jacket|khoac)/.test(source)) category = 'ao';
    else if (stats.ratio >= 1.58) category = 'quan';
    else if (stats.ratio >= 1.16) category = 'shirt2h';
    else {
      const roll = rand();
      category = roll < 0.5 ? 'shirt2h' : roll < 0.78 ? 'ao' : 'quan';
    }

    const brandHints = [
      [/uniqlo/, 'Uniqlo'],
      [/zara/, 'Zara'],
      [/h&m|h-m/, 'H&M'],
      [/levi/, "Levi's"],
      [/gap/, 'GAP'],
      [/tommy/, 'Tommy Hilfiger'],
      [/ralph|lauren/, 'Ralph Lauren'],
      [/stussy/, 'Stussy'],
      [/dockers/, 'Dockers'],
      [/selected/, 'Selected Homme'],
      [/massimo/, 'Massimo Dutti']
    ];
    const brandMatch = brandHints.find(([pattern]) => pattern.test(source));
    const brandPool = ['Uniqlo', 'Zara', 'H&M', 'GAP', 'Muji', 'Local Brand'];
    const brand = brandMatch ? brandMatch[1] : brandPool[Math.floor(rand() * brandPool.length)];

    const options = {
      shirt2h: [
        ['Sơ Mi Oxford', 'Oxford'],
        ['Sơ Mi Linen', 'Linen'],
        ['Sơ Mi Poplin', 'Poplin'],
        ['Sơ Mi Denim', 'Denim'],
        ['Sơ Mi Cotton', 'Cotton']
      ],
      ao: [
        ['Áo Thun', 'Cotton'],
        ['Áo Polo', 'Cotton'],
        ['Áo Khoác', 'Poly'],
        ['Áo Hoodie', 'Nỉ']
      ],
      quan: [
        ['Quần Jeans', 'Denim'],
        ['Quần Kaki', 'Kaki'],
        ['Quần Tây', 'Cotton'],
        ['Quần Jogger', 'Cotton pha']
      ]
    };
    const choices = options[category] || options.shirt2h;
    const [prefix, material] = choices[Math.floor(rand() * choices.length)];

    let width;
    let length;
    let shoulder;
    let sleeve;
    let size;
    if (category === 'quan') {
      width = 38 + Math.floor(rand() * 5) * 2;
      length = 94 + Math.floor(rand() * 7) * 2;
      shoulder = 0;
      sleeve = 0;
      size = width <= 38 ? '29' : width <= 40 ? '30' : width <= 42 ? '31' : width <= 44 ? '32' : '34';
    } else {
      width = 48 + Math.floor(rand() * 8) * 2;
      length = (category === 'ao' ? 64 : 68) + Math.floor(rand() * 7) * 2;
      shoulder = Math.round(width * 0.86);
      const longSleeve = /khoác|hoodie|sơ mi|shirt/i.test(prefix);
      sleeve = longSleeve ? 58 + Math.floor(rand() * 4) * 2 : 22 + Math.floor(rand() * 3) * 2;
      if (category === 'shirt2h') {
        size = width <= 50 ? 'S' : width <= 54 ? 'M' : width <= 58 ? 'L' : 'XL';
      } else {
        size = width <= 50 ? 'M' : width <= 54 ? 'L' : width <= 58 ? 'XL' : 'XXL';
      }
    }

    const fitRoll = rand();
    const fit = category === 'quan'
      ? (fitRoll < 0.58 ? 'Regular' : 'Slim')
      : category === 'ao'
        ? (fitRoll < 0.42 ? 'Regular' : fitRoll < 0.76 ? 'Relaxed' : 'Oversized')
        : (fitRoll < 0.7 ? 'Regular' : 'Slim');

    const conditionRoll = rand();
    const condition = conditionRoll < 0.62 ? 'Like new' : conditionRoll < 0.92 ? 'Đã dùng tốt' : 'Vintage';

    const base = category === 'quan' ? 219000 : category === 'ao' ? 149000 : 179000;
    const spread = category === 'quan' ? 320000 : category === 'ao' ? 240000 : 260000;
    let price = Math.round((base + rand() * spread) / 10000) * 10000 - 1000;
    if (brand) price += 60000;
    price = Math.max(99000, Math.round(price / 1000) * 1000);

    const color = pickAiColor(stats);
    const productName = (brand ? prefix + ' ' + brand : prefix) + ' – ' + color;
    const measureText = category === 'quan'
      ? 'Ngang ' + width + ' cm – dài ' + length + ' cm.'
      : 'Vai ' + shoulder + ' cm – ngang ' + width + ' cm – dài ' + length + ' cm – tay ' + sleeve + ' cm.';
    const desc =
      (category === 'quan' ? 'Cạp vừa, form đứng, đã giặt hấp.' : 'Form chuẩn, đã giặt hấp, đường may sạch.') +
      ' ' + measureText + ' Chất liệu ' + material + ', form ' + fit + '.';

    return {
      category,
      condition,
      brand,
      size,
      color,
      material,
      fit,
      price,
      width,
      length,
      shoulder,
      sleeve,
      name: productName.slice(0, 80),
      desc
    };
  }

  function initUpload() {
    const form = $('#uploadForm');
    if (!form) return;

    const photoCamera = $('#photoCamera');
    const photoLibrary = $('#photoLibrary');
    const drop = $('#photoDrop');
    const preview = $('#photoPreview');
    const clear = $('#photoClear');
    const photoError = $('#photoError');
    const autoMeasure = $('#autoMeasure');
    const scanOverlay = $('#scanOverlay');
    const aiStatus = $('#aiStatus');
    const aiStatusText = $('#aiStatusText');
    let photoData = '';
    let photoName = '';
    let scanToken = 0;
    let fileToken = 0;

    const fields = {
      name: $('#upName'),
      category: $('#upCategory'),
      condition: $('#upCondition'),
      brand: $('#upBrand'),
      size: $('#upSize'),
      color: $('#upColor'),
      material: $('#upMaterial'),
      fit: $('#upFit'),
      price: $('#upPrice'),
      shoulder: $('#upShoulder'),
      width: $('#upWidth'),
      length: $('#upLength'),
      sleeve: $('#upSleeve'),
      desc: $('#upDesc')
    };

    function setInvalid(input, invalid) {
      const field = input ? input.closest('.field') : null;
      if (field) field.classList.toggle('invalid', invalid);
    }

    function updatePreview() {
      const previewName = $('#previewName');
      const previewDims = $('#previewDims');
      const previewPrice = $('#previewPrice');
      const previewPhoto = $('#previewPhoto');
      const previewTarget = $('#previewTarget');
      const targetInput = form.querySelector('input[name="publishTarget"]:checked');
      const publishTarget = targetInput ? targetInput.value : 'both';

      if (previewName) previewName.textContent = fields.name.value.trim() || 'Tên món đồ';
      if (previewTarget) {
        const isFloor = publishTarget === 'floor';
        previewTarget.innerHTML =
          '<svg class="icon icon-sm"><use href="#i-' + (isFloor ? 'bag' : 'hanger') + '"></use></svg> ' +
          (isFloor ? 'Chỉ đăng trong danh mục' : 'Đăng ở trang chủ và danh mục');
        previewTarget.classList.toggle('floor', isFloor);
      }
      if (previewDims) {
        previewDims.textContent =
          'Vai ' + (fields.shoulder.value.trim() || '–') +
          ' · Ngang ' + (fields.width.value.trim() || '–') +
          ' · Dài ' + (fields.length.value.trim() || '–') +
          ' · Tay ' + (fields.sleeve.value.trim() || '–') + ' cm';
      }
      if (previewPrice) {
        const price = Number(fields.price.value || 0);
        previewPrice.textContent = price > 0 ? money(price) : '0 ₫';
      }
      if (previewPhoto) {
        if (photoData) {
          previewPhoto.classList.add('has-photo');
          previewPhoto.style.backgroundImage = 'url("' + photoData + '")';
        } else {
          previewPhoto.classList.remove('has-photo');
          previewPhoto.style.backgroundImage = '';
        }
      }
    }

    function cancelScan() {
      scanToken += 1;
      if (scanOverlay) scanOverlay.hidden = true;
      if (autoMeasure) autoMeasure.disabled = false;
    }

    function markAiFields() {
      [
        fields.name, fields.category, fields.condition, fields.brand, fields.size, fields.color,
        fields.material, fields.fit, fields.price, fields.shoulder, fields.width, fields.length,
        fields.sleeve, fields.desc
      ].forEach((input) => {
        if (!input) return;
        const field = input.closest('.field');
        if (!field) return;
        field.classList.add('ai-filled');
        setTimeout(() => field.classList.remove('ai-filled'), 2400);
      });
    }

    function showAiStatus(suggestion) {
      if (!aiStatus || !aiStatusText) return;
      aiStatus.hidden = false;
      aiStatusText.textContent =
        'Đã điền từ ảnh: Vai ' + suggestion.shoulder + ' cm · Ngang ' + suggestion.width +
        ' cm · Dài ' + suggestion.length + ' cm · Tay ' + suggestion.sleeve + ' cm · Form ' +
        suggestion.fit + ' · Vải ' + suggestion.material + ' · Size ' + suggestion.size +
        ' · Màu ' + suggestion.color + ' · ' + money(suggestion.price) +
        '. Gợi ý AI – admin chỉnh lại trước khi đăng.';
    }

    function applySuggestion(suggestion) {
      [
        [fields.name, suggestion.name],
        [fields.category, suggestion.category],
        [fields.condition, suggestion.condition],
        [fields.brand, suggestion.brand || ''],
        [fields.size, suggestion.size],
        [fields.color, suggestion.color],
        [fields.material, suggestion.material],
        [fields.fit, suggestion.fit],
        [fields.price, suggestion.price],
        [fields.shoulder, suggestion.shoulder],
        [fields.width, suggestion.width],
        [fields.length, suggestion.length],
        [fields.sleeve, suggestion.sleeve],
        [fields.desc, suggestion.desc]
      ].forEach(([input, value]) => {
        if (!input) return;
        input.value = value;
        setInvalid(input, false);
      });
      markAiFields();
      updatePreview();
      showAiStatus(suggestion);
    }

    async function scanPhoto(manual) {
      if (!photoData) {
        if (manual) {
          toast('Chụp hoặc chọn ảnh trước, AI sẽ tự đo.');
          if (drop) {
            drop.classList.add('dragover');
            setTimeout(() => drop.classList.remove('dragover'), 900);
            if (drop.focus) drop.focus();
          }
        }
        return;
      }

      cancelScan();
      const token = scanToken;
      const dataUrl = photoData;
      const fileName = photoName;
      if (scanOverlay) scanOverlay.hidden = false;
      if (autoMeasure) autoMeasure.disabled = true;

      const statsPromise = readImageStats(dataUrl);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      if (token !== scanToken) return;
      const stats = await statsPromise;
      if (token !== scanToken) return;

      applySuggestion(buildAiSuggestion(stats, fileName));
      if (scanOverlay) scanOverlay.hidden = true;
      if (autoMeasure) autoMeasure.disabled = false;
      toast(
        manual
          ? 'AI đã đo lại và cập nhật thông tin món đồ.'
          : 'AI đã tự điền số đo & thông tin – admin kiểm tra lại.'
      );
    }

    async function handleFile(file) {
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        toast('Vui lòng chọn file ảnh.');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        toast('Ảnh quá lớn – chọn ảnh dưới 15MB.');
        return;
      }

      fileToken += 1;
      const token = fileToken;
      cancelScan();
      try {
        const raw = await fileToDataUrl(file);
        if (token !== fileToken) return;
        const compressed = await polishProductPhoto(raw, { maxSide: 900 });
        if (token !== fileToken) return;

        photoData = compressed;
        photoName = file.name || '';
        if (preview) {
          preview.src = photoData;
          preview.hidden = false;
        }
        if (drop) drop.classList.add('has-photo');
        if (clear) clear.classList.remove('hidden');
        if (photoError) photoError.classList.remove('show');
        if (aiStatus) aiStatus.hidden = true;
        updatePreview();
        scanPhoto(false);
      } catch (e) {
        toast('Không đọc được ảnh – thử ảnh khác nhé.');
      }
    }

    function resetPhoto() {
      fileToken += 1;
      cancelScan();
      photoData = '';
      photoName = '';
      if (preview) {
        preview.hidden = true;
        preview.removeAttribute('src');
      }
      if (drop) drop.classList.remove('has-photo');
      if (clear) clear.classList.add('hidden');
      if (photoCamera) photoCamera.value = '';
      if (photoLibrary) photoLibrary.value = '';
      if (aiStatus) aiStatus.hidden = true;
      $$('.field.ai-filled', form).forEach((field) => field.classList.remove('ai-filled'));
      updatePreview();
    }

    [photoCamera, photoLibrary].forEach((input) => {
      if (!input) return;
      input.addEventListener('change', () => {
        const file = input.files && input.files[0];
        input.value = '';
        handleFile(file);
      });
    });

    if (clear) {
      clear.addEventListener('click', (event) => {
        event.preventDefault();
        resetPhoto();
      });
    }

    if (autoMeasure) {
      autoMeasure.addEventListener('click', () => scanPhoto(true));
    }

    if (drop) {
      ['dragenter', 'dragover'].forEach((type) => {
        drop.addEventListener(type, (event) => {
          event.preventDefault();
          drop.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach((type) => {
        drop.addEventListener(type, (event) => {
          event.preventDefault();
          drop.classList.remove('dragover');
        });
      });
      drop.addEventListener('drop', (event) => {
        const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        handleFile(file);
      });
      drop.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (photoCamera) photoCamera.click();
        }
      });
    }

    Object.values(fields).forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        setInvalid(input, false);
        updatePreview();
      });
      input.addEventListener('change', updatePreview);
    });

    $$('input[name="publishTarget"]', form).forEach((input) => {
      input.addEventListener('change', () => {
        $$('.target-card', form).forEach((card) => {
          const radio = card.querySelector('input[name="publishTarget"]');
          card.classList.toggle('selected', !!(radio && radio.checked));
        });
        updatePreview();
      });
    });
    $$('.target-card', form).forEach((card) => {
      const radio = card.querySelector('input[name="publishTarget"]');
      card.classList.toggle('selected', !!(radio && radio.checked));
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (form.dataset.posting === '1') return;

      const name = fields.name.value.trim();
      const price = Number(fields.price.value);
      const width = Number(fields.width.value);
      const length = Number(fields.length.value);
      const shoulder = Number(fields.shoulder.value);
      const sleeve = Number(fields.sleeve.value);
      const category = fields.category.value;
      const targetInput = form.querySelector('input[name="publishTarget"]:checked');
      const publishTarget = targetInput ? targetInput.value : 'both';

      let firstInvalid = null;
      const fail = (input) => {
        setInvalid(input, true);
        if (!firstInvalid) firstInvalid = input;
      };

      if (!photoData) {
        if (photoError) photoError.classList.add('show');
        if (!firstInvalid) firstInvalid = drop;
      } else if (photoError) {
        photoError.classList.remove('show');
      }
      if (name.length < 3) fail(fields.name);
      if (!(price > 0)) fail(fields.price);
      if (!(width >= 10 && width <= 300)) fail(fields.width);
      if (!(length >= 10 && length <= 300)) fail(fields.length);
      if (category !== 'quan' && !(shoulder >= 10 && shoulder <= 300)) fail(fields.shoulder);
      if (category !== 'quan' && fields.sleeve.value.trim() && !(sleeve >= 10 && sleeve <= 300)) fail(fields.sleeve);
      if (!fields.brand.value.trim()) fail(fields.brand);
      if (!fields.material.value.trim()) fail(fields.material);
      if (!fields.fit.value.trim()) fail(fields.fit);
      if (!fields.size.value.trim()) fail(fields.size);
      if (!fields.color.value.trim()) fail(fields.color);

      if (firstInvalid) {
        toast('Kiểm tra lại ảnh và các ô còn thiếu nhé.');
        if (firstInvalid.focus) firstInvalid.focus();
        if (firstInvalid.scrollIntoView) firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const uploads = await loadUploads(true);
      if (uploads.length >= UPLOAD_LIMIT) {
        toast('Web tối đa ' + UPLOAD_LIMIT + ' món – gỡ bớt để đăng thêm.');
        return;
      }

      const item = {
        name,
        category,
        condition: fields.condition.value,
        brand: fields.brand.value.trim(),
        size: fields.size.value.trim(),
        color: fields.color.value.trim(),
        material: fields.material.value.trim(),
        fit: fields.fit.value.trim(),
        price,
        shoulder,
        width,
        length,
        sleeve,
        publishTarget,
        desc: fields.desc.value.trim(),
        photo: photoData
      };

      form.dataset.posting = '1';
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      let result;
      try {
        result = await createUpload(item);
      } finally {
        form.dataset.posting = '';
        if (submitBtn) submitBtn.disabled = false;
      }

      if (!result || !result.ok) {
        toast((result && result.error) || 'Không đăng được món đồ. Thử lại nhé.');
        return;
      }

      const saved = result.item || item;
      form.reset();
      resetPhoto();
      Object.values(fields).forEach((input) => { if (input) setInvalid(input, false); });
      if (photoError) photoError.classList.remove('show');
      updatePreview();
      renderMyRack(uploadsCache);
      const targetText = saved.publishTarget === 'floor'
        ? 'chỉ trong danh mục'
        : 'ở trang chủ và danh mục';
      toast(
        result.source === 'server'
          ? 'Đã đăng “' + saved.name + '” ' + targetText + '. Mở trang chủ hoặc danh mục để xem.'
          : 'Đã lưu “' + saved.name + '” ' + targetText + ' trên máy này. Bật server để đồng bộ sang thiết bị khác.'
      );

      const rack = $('#my-rack');
      if (rack) {
        setTimeout(() => rack.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
      }
    });

    updatePreview();
    refreshMyRack(true);
  }

  /* ---------------- Bulk upload ---------------- */
  function initBulkUpload() {
    const form = $('#bulkUploadForm');
    if (!form) return;

    const fileInput = $('#bulkFiles');
    const drop = $('#bulkDrop');
    const preview = $('#bulkPreview');
    const countEl = $('#bulkCount');
    const progress = $('#bulkProgress');
    const progressBar = $('#bulkProgressBar');
    const progressText = $('#bulkProgressText');
    const submit = $('#bulkSubmit');
    const clearButton = $('#bulkClear');
    const priceInput = $('#bulkPrice');
    const priceHint = $('#bulkPriceHint');
    const priceField = priceInput ? priceInput.closest('.field') : null;
    const tierInputs = $$('input[name="bulkCode"]', form);
    let files = [];

    function currentCode() {
      const checked = form.querySelector('input[name="bulkCode"]:checked');
      return checked ? checked.value : 'A';
    }

    function currentTier() {
      return PRICE_TIERS[currentCode()] || PRICE_TIERS.A;
    }

    function setProgress(done, total, text) {
      if (progressBar) progressBar.style.width = (total ? Math.round((done / total) * 100) : 0) + '%';
      if (progressText && text) progressText.textContent = text;
    }

    function updateCount() {
      if (countEl) countEl.textContent = files.length + '/' + BULK_UPLOAD_LIMIT + ' ảnh';
      if (submit) submit.disabled = !files.length || form.dataset.posting === '1';
    }

    function syncTier() {
      const code = currentCode();
      const tier = currentTier();
      if (priceInput) {
        priceInput.min = tier.min;
        priceInput.max = tier.max;
      }
      if (priceHint) priceHint.textContent = 'Mã ' + code + ': ' + tier.label + ' mỗi món.';
      if (priceField) priceField.classList.remove('invalid');
      $$('.bulk-tier', form).forEach((card) => {
        const radio = card.querySelector('input[name="bulkCode"]');
        card.classList.toggle('selected', !!(radio && radio.checked));
      });
    }

    function renderPreview() {
      if (!preview) {
        updateCount();
        return;
      }
      if (!files.length) {
        preview.hidden = true;
        preview.innerHTML = '';
        updateCount();
        return;
      }
      preview.hidden = false;
      preview.innerHTML = files
        .map(
          (entry, index) =>
            '<figure class="bulk-thumb">' +
            '<img src="' + entry.url + '" alt="Ảnh ' + (index + 1) + '">' +
            '<span class="bulk-thumb-index">' + String(index + 1).padStart(2, '0') + '</span>' +
            '<button type="button" data-bulk-remove="' + index + '" aria-label="Xoá ảnh ' + (index + 1) + '">' +
            '<svg class="icon icon-sm"><use href="#i-close"></use></svg></button>' +
            '</figure>'
        )
        .join('');
      updateCount();
    }

    function addFiles(list) {
      const incoming = Array.from(list || []).filter((file) => file && file.type && file.type.startsWith('image/'));
      if (!incoming.length) {
        toast('Chọn file ảnh JPG, PNG hoặc WEBP.');
        return;
      }
      const room = BULK_UPLOAD_LIMIT - files.length;
      if (room <= 0) {
        toast('Mỗi lô tối đa ' + BULK_UPLOAD_LIMIT + ' ảnh.');
        return;
      }
      if (incoming.length > room) {
        toast('Chỉ thêm ' + room + ' ảnh – mỗi lô tối đa ' + BULK_UPLOAD_LIMIT + ' ảnh.');
      }
      let skipped = 0;
      incoming.slice(0, room).forEach((file) => {
        if (file.size > 15 * 1024 * 1024) {
          skipped++;
          return;
        }
        files.push({ file, url: URL.createObjectURL(file) });
      });
      if (skipped) toast('Bỏ qua ' + skipped + ' ảnh lớn hơn 15MB.');
      renderPreview();
    }

    function clearFiles() {
      files.forEach((entry) => {
        try { URL.revokeObjectURL(entry.url); } catch (e) { /* ignore */ }
      });
      files = [];
      if (fileInput) fileInput.value = '';
      renderPreview();
      if (progress) progress.hidden = true;
      setProgress(0, 0, '');
    }

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        addFiles(fileInput.files);
        fileInput.value = '';
      });
    }

    if (drop) {
      ['dragenter', 'dragover'].forEach((type) => {
        drop.addEventListener(type, (event) => {
          event.preventDefault();
          drop.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach((type) => {
        drop.addEventListener(type, (event) => {
          event.preventDefault();
          drop.classList.remove('dragover');
        });
      });
      drop.addEventListener('drop', (event) => {
        addFiles(event.dataTransfer && event.dataTransfer.files);
      });
    }

    if (preview) {
      preview.addEventListener('click', (event) => {
        const button = event.target.closest('[data-bulk-remove]');
        if (!button) return;
        const index = Number(button.dataset.bulkRemove);
        const entry = files[index];
        if (entry) {
          try { URL.revokeObjectURL(entry.url); } catch (e) { /* ignore */ }
          files.splice(index, 1);
        }
        renderPreview();
      });
    }

    tierInputs.forEach((input) => input.addEventListener('change', syncTier));
    if (priceInput) {
      priceInput.addEventListener('input', () => {
        if (priceField) priceField.classList.remove('invalid');
      });
    }
    if (clearButton) clearButton.addEventListener('click', clearFiles);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (form.dataset.posting === '1') return;

      const code = currentCode();
      const tier = currentTier();
      const price = Math.round(Number(priceInput ? priceInput.value : 0) || 0);
      if (!(price >= tier.min && price <= tier.max)) {
        if (priceField) priceField.classList.add('invalid');
        toast('Giá mã ' + code + ' phải từ ' + tier.label + '.');
        if (priceInput) priceInput.focus();
        return;
      }
      if (!files.length) {
        toast('Chọn ít nhất một ảnh cho lô hàng.');
        return;
      }

      const payload = {
        code,
        price,
        category: $('#bulkCategory') ? $('#bulkCategory').value : 'ao',
        size: $('#bulkSize') ? $('#bulkSize').value.trim() : '',
        color: $('#bulkColor') ? $('#bulkColor').value.trim() : '',
        brand: $('#bulkBrand') ? $('#bulkBrand').value.trim() : '',
        material: $('#bulkMaterial') ? $('#bulkMaterial').value.trim() : '',
        fit: $('#bulkFit') ? $('#bulkFit').value : 'Regular',
        publishTarget: $('#bulkTarget') ? $('#bulkTarget').value : 'both',
        namePrefix: $('#bulkNamePrefix') ? $('#bulkNamePrefix').value.trim() : '',
        items: []
      };

      form.dataset.posting = '1';
      if (submit) {
        submit.disabled = true;
        submit.dataset.label = submit.innerHTML;
        submit.textContent = 'Đang xử lý…';
      }
      if (progress) progress.hidden = false;
      setProgress(0, files.length, 'Đang xử lý ảnh 0/' + files.length + '…');

      try {
        for (let index = 0; index < files.length; index++) {
          const raw = await fileToDataUrl(files[index].file);
          const polished = await polishProductPhoto(raw, {
            maxSide: 720,
            outputWidth: 720,
            quality: 0.85
          });
          payload.items.push({ photo: polished });
          setProgress(index + 1, files.length, 'Đang xử lý ảnh ' + (index + 1) + '/' + files.length + '…');
          await new Promise((resolve) => setTimeout(resolve, 0));
        }

        setProgress(files.length, files.length, 'Đang tải ' + files.length + ' ảnh lên máy chủ…');
        const result = await createBulkUpload(payload);
        if (!result || !result.ok) {
          toast((result && result.error) || 'Không đăng được lô hàng.');
          return;
        }
        const created = result.created || [];
        clearFiles();
        form.reset();
        syncTier();
        renderMyRack(uploadsCache);
        toast('Đã đăng ' + created.length + ' món mã ' + code + ' · ' + money(price) + '/món.');
        const rack = $('#my-rack');
        if (rack) {
          setTimeout(() => rack.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
        }
      } catch (e) {
        toast('Không xử lý được lô ảnh – thử lại với ít ảnh hơn.');
      } finally {
        form.dataset.posting = '';
        if (progress) progress.hidden = true;
        if (submit) {
          submit.innerHTML = submit.dataset.label || submit.innerHTML;
          delete submit.dataset.label;
        }
        updateCount();
      }
    });

    syncTier();
    renderPreview();
  }

  /* ---------------- Storefront auth & inline admin ---------------- */
  function accountFirstName(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : '';
  }

  function normalizePhone(value) {
    let phone = String(value || '').replace(/[^\d+]/g, '');
    if (phone.startsWith('+84')) phone = '0' + phone.slice(3);
    if (phone.startsWith('84') && phone.length > 10) phone = '0' + phone.slice(2);
    return phone;
  }

  function isValidPhone(phone) {
    return /^0\d{9,10}$/.test(String(phone || ''));
  }

  function safeNextPath(value) {
    const next = String(value || '').trim();
    if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '';
    return next;
  }

  function setAuthError(id, message) {
    const node = document.getElementById(id);
    if (!node) return;
    node.textContent = message || '';
    node.hidden = !message;
  }

  function updateAccountUI() {
    const customer = getCustomer();
    const label = adminSession.authenticated
      ? 'Quản trị viên'
      : customer.signedIn
        ? (accountFirstName(customer.name) || 'Tài khoản')
        : 'Đăng nhập';
    $$('.account-text b').forEach((node) => { node.textContent = label; });
    $$('.account').forEach((node) => {
      node.setAttribute('aria-label', adminSession.authenticated
        ? 'Tài khoản quản trị'
        : customer.signedIn ? 'Tài khoản ' + customer.name : 'Đăng nhập');
    });
  }

  function renderMemberBar() {
    const title = $('#memberTitle');
    const sub = $('#memberSub');
    const actions = $('#memberActions');
    if (!title || !sub || !actions) return;
    const customer = getCustomer();

    if (adminSession.authenticated) {
      title.textContent = 'Quản trị viên: ' + (adminSession.user || 'admin');
      sub.textContent = adminEditMode
        ? 'Chế độ chỉnh sửa đang bật – bấm bút chì trên sản phẩm để sửa giá, ảnh hoặc xóa.'
        : 'Đang xem cửa hàng như khách. Bật lại chỉnh sửa khi cần.';
      actions.innerHTML =
        '<a class="btn sm" href="dang-ban.html">Bảng điều khiển</a>' +
        '<button class="btn ghost sm" type="button" data-admin-preview>' + (adminEditMode ? 'Xem như khách' : 'Bật chỉnh sửa') + '</button>' +
        '<button class="btn ghost sm" type="button" data-admin-logout>Đăng xuất</button>';
      return;
    }

    if (customer.signedIn) {
      title.textContent = 'Xin chào, ' + (customer.name || 'bạn');
      sub.textContent = (customer.phone ? customer.phone + ' · ' : '') + 'Xem đơn hàng và thông tin nhận hàng của bạn.';
      actions.innerHTML =
        '<button class="btn sm" type="button" data-account-open>Tài khoản &amp; đơn hàng</button>' +
        '<button class="btn ghost sm" type="button" data-customer-logout>Đăng xuất</button>';
      return;
    }

    title.textContent = 'Đăng nhập để theo dõi đơn hàng';
    sub.textContent = 'Đăng nhập nhanh để điền sẵn thông tin giao hàng và xem đơn đã đặt.';
    actions.innerHTML =
      '<button class="btn sm" type="button" data-open-auth="customer">Khách hàng</button>' +
      '<button class="btn ghost sm" type="button" data-open-auth="admin">Quản trị</button>';
  }

  function customerLogout() {
    saveCustomer({ signedIn: false, signedInAt: 0 });
    updateAccountUI();
    renderMemberBar();
    toast('Đã đăng xuất tài khoản khách hàng.');
  }

  function openAccountOrAuth() {
    if (getCustomer().signedIn) openAccount();
    else openAuthModal('customer');
  }

  function authModalHTML(role) {
    const customer = getCustomer();
    const admin = adminSession;
    const adminPanel = admin.authenticated
      ? '<div class="auth-admin-state">' +
        '<span class="auth-badge">Đang đăng nhập</span>' +
        '<b>' + esc(admin.user || 'admin') + '</b>' +
        '<p class="auth-note">Bạn đang có quyền quản trị. Thanh chỉnh sửa đã bật trên cửa hàng.</p>' +
        '<div class="info-actions">' +
        '  <a class="btn sm" href="dang-ban.html">Bảng điều khiển</a>' +
        '  <button class="btn ghost sm" type="button" data-admin-logout>Đăng xuất</button>' +
        '</div>' +
        '</div>'
      : '<p class="auth-lead">Dành cho quản trị viên Cửu Thiên Shop.</p>' +
        '<form id="adminAuthForm" class="auth-form" novalidate>' +
        '  <div class="field"><label for="authAdminUser">Tên đăng nhập</label>' +
        '    <input id="authAdminUser" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="60" placeholder="Nhập tên đăng nhập" required></div>' +
        '  <div class="field"><label for="authAdminPass">Mật khẩu</label>' +
        '    <input id="authAdminPass" name="password" type="password" autocomplete="current-password" maxlength="200" placeholder="Nhập mật khẩu" required></div>' +
        '  <p class="auth-error" id="adminAuthError" hidden></p>' +
        '  <button class="btn block" type="submit" id="adminAuthSubmit">Đăng nhập quản trị</button>' +
        '</form>' +
        '<p class="auth-note">Phiên đăng nhập 12 giờ, cookie bảo mật HttpOnly.</p>';

    return (
      '<div class="auth-modal">' +
      '  <div class="auth-tabs" role="tablist" aria-label="Chọn loại đăng nhập">' +
      '    <button class="auth-tab ' + (role === 'admin' ? '' : 'active') + '" type="button" role="tab" aria-selected="' + (role === 'admin' ? 'false' : 'true') + '" data-auth-tab="customer">Khách hàng</button>' +
      '    <button class="auth-tab ' + (role === 'admin' ? 'active' : '') + '" type="button" role="tab" aria-selected="' + (role === 'admin' ? 'true' : 'false') + '" data-auth-tab="admin">Quản trị</button>' +
      '  </div>' +
      '  <div class="auth-panel" data-auth-panel="customer"' + (role === 'admin' ? ' hidden' : '') + '>' +
      '    <p class="auth-lead">Đăng nhập nhanh trên thiết bị này để xem đơn hàng và điền sẵn thông tin giao hàng.</p>' +
      '    <form id="customerAuthForm" class="auth-form" novalidate>' +
      '      <div class="field"><label for="authCustomerName">Họ tên <span class="req">*</span></label>' +
      '        <input id="authCustomerName" name="name" type="text" maxlength="80" autocomplete="name" placeholder="Nguyễn Văn A" value="' + esc(customer.name) + '" required></div>' +
      '      <div class="field"><label for="authCustomerPhone">Số điện thoại <span class="req">*</span></label>' +
      '        <input id="authCustomerPhone" name="phone" type="tel" maxlength="24" autocomplete="tel" placeholder="09xx xxx xxx" value="' + esc(customer.phone) + '" required></div>' +
      '      <p class="auth-error" id="customerAuthError" hidden></p>' +
      '      <button class="btn block" type="submit" id="customerAuthSubmit">Đăng nhập khách hàng</button>' +
      '    </form>' +
      '    <p class="auth-note">Phiên khách hàng lưu trên trình duyệt này. Đơn hàng được gắn với thiết bị hiện tại.</p>' +
      '  </div>' +
      '  <div class="auth-panel" data-auth-panel="admin"' + (role === 'customer' ? ' hidden' : '') + '>' + adminPanel + '</div>' +
      '</div>'
    );
  }

  function openAuthModal(role) {
    const tab = role === 'admin' ? 'admin' : 'customer';
    openInfo('Đăng nhập Cửu Thiên', authModalHTML(tab));
    bindAuthModal();
    const first = document.getElementById(tab === 'admin' ? 'authAdminUser' : 'authCustomerName');
    if (first) setTimeout(() => first.focus(), 80);
  }

  function bindAuthModal() {
    $$('.auth-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const role = tab.dataset.authTab === 'admin' ? 'admin' : 'customer';
        $$('.auth-tab').forEach((node) => {
          const active = node === tab;
          node.classList.toggle('active', active);
          node.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        $$('[data-auth-panel]').forEach((panel) => {
          panel.hidden = panel.dataset.authPanel !== role;
        });
        const first = document.getElementById(role === 'admin' ? 'authAdminUser' : 'authCustomerName');
        if (first) first.focus();
      });
    });

    const customerForm = $('#customerAuthForm');
    if (customerForm) {
      customerForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = String(($('#authCustomerName') || {}).value || '').trim();
        const phone = normalizePhone(($('#authCustomerPhone') || {}).value || '');
        if (name.length < 2) {
          setAuthError('customerAuthError', 'Vui lòng nhập họ tên ít nhất 2 ký tự.');
          return;
        }
        if (!isValidPhone(phone)) {
          setAuthError('customerAuthError', 'Số điện thoại chưa hợp lệ. Nhập số Việt Nam, ví dụ 0912345678.');
          return;
        }
        setAuthError('customerAuthError', '');
        saveCustomer({ name, phone, signedIn: true, signedInAt: Date.now() });
        closeInfo();
        updateAccountUI();
        renderMemberBar();
        toast('Xin chào ' + name + '!');
      });
    }

    const adminForm = $('#adminAuthForm');
    if (adminForm) {
      adminForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const username = String(($('#authAdminUser') || {}).value || '').trim();
        const password = String(($('#authAdminPass') || {}).value || '');
        if (!username || !password) {
          setAuthError('adminAuthError', 'Nhập đầy đủ tên đăng nhập và mật khẩu.');
          return;
        }
        const button = $('#adminAuthSubmit');
        if (button) button.disabled = true;
        setAuthError('adminAuthError', '');
        try {
          const response = await fetch('api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            setAuthError('adminAuthError', data.error || 'Đăng nhập quản trị không thành công.');
            return;
          }
          adminSession = {
            authenticated: true,
            user: data.user || username,
            expiresAt: Number(data.expiresAt) || 0,
            checked: true
          };
          applyAdminUI();
          closeInfo();
          toast('Đăng nhập quản trị thành công.');
          const next = safeNextPath(param('next'));
          if (next) location.assign(next);
        } catch (e) {
          setAuthError('adminAuthError', 'Không kết nối được máy chủ. Kiểm tra server rồi thử lại.');
        } finally {
          if (button) button.disabled = false;
        }
      });
    }
  }

  async function loadAdminSession(force) {
    if (!canUseUploadApi()) {
      adminSession = { authenticated: false, user: null, expiresAt: 0, checked: true };
      return adminSession;
    }
    if (adminSession.checked && !force) return adminSession;
    try {
      const response = await fetch('api/admin/session', { cache: 'no-store' });
      const data = await response.json().catch(() => ({}));
      adminSession = {
        authenticated: !!(response.ok && data.authenticated),
        user: data.user || null,
        expiresAt: Number(data.expiresAt) || 0,
        checked: true
      };
    } catch (e) {
      adminSession = { authenticated: false, user: null, expiresAt: 0, checked: true };
    }
    return adminSession;
  }

  function injectAdminToolbar() {
    let bar = $('.admin-toolbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'admin-toolbar';
      bar.innerHTML =
        '<span class="admin-toolbar-dot" aria-hidden="true"></span>' +
        '<b>Chế độ quản trị</b>' +
        '<span class="admin-toolbar-user">' + esc(adminSession.user || 'admin') + '</span>' +
        '<div class="admin-toolbar-actions">' +
        '  <a class="admin-toolbar-btn" href="dang-ban.html">Bảng điều khiển</a>' +
        '  <button class="admin-toolbar-btn" type="button" data-admin-preview>' + (adminEditMode ? 'Xem như khách' : 'Bật chỉnh sửa') + '</button>' +
        '  <button class="admin-toolbar-btn danger" type="button" data-admin-logout>Thoát</button>' +
        '</div>';
      document.body.appendChild(bar);
    }
    document.body.classList.add('has-admin-toolbar');
    const preview = $('.admin-toolbar [data-admin-preview]');
    if (preview) preview.textContent = adminEditMode ? 'Xem như khách' : 'Bật chỉnh sửa';
  }

  function removeAdminToolbar() {
    const bar = $('.admin-toolbar');
    if (bar) bar.remove();
    document.body.classList.remove('has-admin-toolbar');
  }

  function applyAdminUI() {
    const active = adminSession.authenticated && !isAdminPage();
    document.body.classList.toggle('admin-mode', active);
    document.body.classList.toggle('admin-edit', active && adminEditMode);
    if (active) injectAdminToolbar();
    else removeAdminToolbar();
    updateAccountUI();
    renderMemberBar();
  }

  function toggleAdminPreview() {
    adminEditMode = !adminEditMode;
    writeSessionFlag(ADMIN_EDIT_KEY, adminEditMode);
    applyAdminUI();
    toast(adminEditMode ? 'Đã bật chỉnh sửa trực tiếp.' : 'Đang xem cửa hàng như khách.');
  }

  async function adminLogout() {
    try { await fetch('api/admin/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
    adminSession = { authenticated: false, user: null, expiresAt: 0, checked: true };
    applyAdminUI();
    closeInfo();
    toast('Đã đăng xuất quản trị.');
    if (isAdminPage()) location.assign('index.html');
  }

  async function initStorefrontAuth() {
    await loadAdminSession(true);
    applyAdminUI();
    handleAuthHash();
  }

  function handleAuthHash() {
    if (location.hash === '#dang-nhap') openAuthModal('customer');
    else if (location.hash === '#dang-nhap-admin') openAuthModal('admin');
  }

  function adminEditButton(id, extraClass) {
    return (
      '<button class="admin-edit-btn admin-only' + (extraClass ? ' ' + extraClass : '') + '" type="button" data-edit-product="' + esc(id) + '" aria-label="Sửa sản phẩm" title="Sửa sản phẩm">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20h4l10-10-4-4L4 16v4Z"></path><path d="m13.5 6.5 4 4"></path></svg>' +
      '</button>'
    );
  }

  async function catalogRequest(id, options) {
    const response = await fetch(CATALOG_API + '/' + encodeURIComponent(id), options || {});
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'Không lưu được thay đổi.');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function productForEditor(id) {
    const product = findProductById(id);
    if (product) return product;
    const upload = (uploadsCache || getLocalUploads()).find((item) => item.id === id);
    return upload ? uploadToProduct(upload) : null;
  }

  function openProductEditor(id) {
    if (!adminSession.authenticated) {
      openAuthModal('admin');
      toast('Đăng nhập quản trị để sửa sản phẩm.');
      return;
    }
    const product = productForEditor(id);
    if (!product) {
      toast('Không tìm thấy sản phẩm để sửa.');
      return;
    }

    const html =
      '<div class="product-editor" data-edit-id="' + esc(product.id) + '">' +
      '  <div class="product-editor-preview"><img id="editPreview" src="' + esc(product.img) + '" alt="Ảnh xem trước"></div>' +
      '  <div class="product-editor-fields">' +
      '    <div class="field"><label for="editName">Tên sản phẩm <span class="req">*</span></label>' +
      '      <input id="editName" type="text" maxlength="80" value="' + esc(product.name) + '"></div>' +
      '    <div class="field"><label for="editPrice">Giá bán <span class="req">*</span></label>' +
      '      <input id="editPrice" type="number" min="1000" max="999999999" step="1000" inputmode="numeric" value="' + (Number(product.price) || 0) + '"></div>' +
      '    <div class="field"><label for="editPhoto">Ảnh mới</label>' +
      '      <input id="editPhoto" type="file" accept="image/jpeg,image/png,image/webp"></div>' +
      '    <p class="info-note">Ảnh JPG/PNG/WEBP, tối đa 8MB. Ảnh mới thay ảnh chính và gallery.</p>' +
      '    <p class="auth-error" id="editError" hidden></p>' +
      '  </div>' +
      '</div>' +
      '<div class="info-actions product-editor-actions">' +
      '  <button class="btn ghost sm" type="button" data-edit-cancel>Hủy</button>' +
      '  <button class="btn sm" type="button" id="editSave">Lưu thay đổi</button>' +
      '  <button class="btn danger sm" type="button" id="editDelete">Xóa sản phẩm</button>' +
      '</div>';

    openInfo('Sửa sản phẩm', html, { wide: true });
    let pendingPhoto = '';
    const fileInput = $('#editPhoto');
    const preview = $('#editPreview');
    const errorBox = $('#editError');

    const setError = (message) => {
      if (!errorBox) return;
      errorBox.textContent = message || '';
      errorBox.hidden = !message;
    };

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
          setError('Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.');
          fileInput.value = '';
          return;
        }
        if (file.size > 8 * 1024 * 1024) {
          setError('Ảnh quá lớn. Chọn ảnh nhỏ hơn 8MB.');
          fileInput.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          pendingPhoto = String(reader.result || '');
          if (preview && pendingPhoto) preview.src = pendingPhoto;
          setError('');
        };
        reader.onerror = () => setError('Không đọc được ảnh. Thử ảnh khác.');
        reader.readAsDataURL(file);
      });
    }

    const cancel = $('[data-edit-cancel]');
    if (cancel) cancel.addEventListener('click', closeInfo);

    const save = $('#editSave');
    if (save) {
      save.addEventListener('click', async () => {
        const name = String(($('#editName') || {}).value || '').trim();
        const price = Number(($('#editPrice') || {}).value || 0);
        if (name.length < 3) {
          setError('Tên sản phẩm cần ít nhất 3 ký tự.');
          return;
        }
        if (!Number.isFinite(price) || price < 1000 || price > 999999999) {
          setError('Giá bán phải từ 1.000 ₫ đến 999.999.999 ₫.');
          return;
        }
        const payload = { name, price: Math.round(price) };
        if (pendingPhoto) payload.photo = pendingPhoto;
        save.disabled = true;
        setError('');
        try {
          await catalogRequest(product.id, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          try { sessionStorage.setItem('ct_admin_notice', 'Đã lưu thay đổi cho “' + name + '”.'); } catch (e) { /* ignore */ }
          location.reload();
        } catch (error) {
          if (error.status === 401) {
            adminSession = { authenticated: false, user: null, expiresAt: 0, checked: true };
            applyAdminUI();
            closeInfo();
            openAuthModal('admin');
            toast('Phiên quản trị đã hết hạn, đăng nhập lại nhé.');
            return;
          }
          setError(error.message || 'Không lưu được thay đổi.');
        } finally {
          save.disabled = false;
        }
      });
    }

    const remove = $('#editDelete');
    if (remove) {
      remove.addEventListener('click', async () => {
        const ok = window.confirm('Xóa “' + product.name + '” khỏi cửa hàng?\n\nSản phẩm sẽ biến mất khỏi mọi trang. Đơn hàng cũ vẫn được giữ nguyên.');
        if (!ok) return;
        remove.disabled = true;
        setError('');
        try {
          await catalogRequest(product.id, { method: 'DELETE' });
          try { sessionStorage.setItem('ct_admin_notice', 'Đã xóa “' + product.name + '” khỏi cửa hàng.'); } catch (e) { /* ignore */ }
          location.reload();
        } catch (error) {
          if (error.status === 401) {
            adminSession = { authenticated: false, user: null, expiresAt: 0, checked: true };
            applyAdminUI();
            closeInfo();
            openAuthModal('admin');
            toast('Phiên quản trị đã hết hạn, đăng nhập lại nhé.');
            return;
          }
          setError(error.message || 'Không xóa được sản phẩm.');
          remove.disabled = false;
        }
      });
    }
  }

  function showAdminNotice() {
    try {
      const notice = sessionStorage.getItem('ct_admin_notice');
      if (!notice) return;
      sessionStorage.removeItem('ct_admin_notice');
      setTimeout(() => toast(notice), 350);
    } catch (e) { /* ignore */ }
  }

  /* ---------------- Admin auth ---------------- */
  function isAdminPage() {
    return !!(document.body && document.body.dataset.adminPage === 'true');
  }

  function goAdminLogin() {
    if (!isAdminPage()) return;
    const next = encodeURIComponent('/' + (location.pathname.split('/').pop() || 'dang-ban.html'));
    location.replace('index.html?next=' + next + '#dang-nhap-admin');
  }

  async function verifyAdminSession() {
    if (!isAdminPage()) return;
    try {
      const response = await fetch('api/admin/session', { cache: 'no-store' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.authenticated) goAdminLogin();
    } catch (e) {
      goAdminLogin();
    }
  }

  function initAdminAuth() {
    if (!isAdminPage()) return;
    verifyAdminSession();
    const logout = $('#adminLogout');
    if (logout) {
      logout.addEventListener('click', async () => {
        logout.disabled = true;
        try { await fetch('api/admin/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
        location.replace('index.html');
      });
    }
  }

  /* ---------------- Admin orders ---------------- */
  async function initAdminOrders() {
    const root = $('#adminOrderList');
    if (!root) return;
    const filter = $('#adminOrderFilter');
    const refresh = $('#adminOrderRefresh');
    const sourceNote = $('#adminOrderSource');
    let allOrders = [];
    let source = 'server';

    function renderStats() {
      const count = (status) => allOrders.filter((order) => order.status === status).length;
      const revenue = allOrders
        .filter((order) => order.status !== 'cancelled' && order.paymentStatus === 'paid')
        .reduce((sum, order) => sum + (Number(order.total) || 0), 0);
      const set = (id, value) => {
        const el = $(id);
        if (el) el.textContent = value;
      };
      set('#adminStatOrders', allOrders.length);
      set('#adminStatPending', count('pending'));
      set('#adminStatShipping', count('shipping'));
      set('#adminStatRevenue', money(revenue));
    }

    function render() {
      renderStats();
      if (sourceNote) {
        sourceNote.textContent = source === 'server'
          ? 'Đơn hàng lưu trên máy chủ – admin xem được đơn từ mọi thiết bị cùng WiFi.'
          : 'Chưa kết nối máy chủ – chỉ hiển thị đơn lưu trên trình duyệt này. Chạy node server.js để quản lý đơn toàn hệ thống.';
      }
      const status = filter ? filter.value : 'all';
      const list = status === 'all' ? allOrders : allOrders.filter((order) => order.status === status);
      if (!list.length) {
        root.innerHTML =
          '<div class="admin-order-empty">' +
          '<svg class="icon"><use href="#i-bag"></use></svg>' +
          '<b>Chưa có đơn hàng</b>' +
          '<span>Đơn khách đặt trên web sẽ xuất hiện tại đây.</span>' +
          '</div>';
        return;
      }
      root.innerHTML = list
        .map((order) => {
          const customer = order.customer || {};
          return (
            '<article class="admin-order">' +
            '<div class="admin-order-main">' +
            '  <div class="admin-order-id"><b>#' + esc(order.id) + '</b><span>' + formatTime(order.createdAt) + ' · ' + (order.items || []).length + ' món</span></div>' +
            '  <div class="admin-order-customer"><b>' + esc(customer.name || 'Khách') + '</b><span>' + esc(customer.phone || '—') + '</span></div>' +
            '  <div class="admin-order-total"><strong>' + money(Number(order.total) || 0) + '</strong><span>' + esc(paymentMethodLabel(order.paymentMethod)) + '</span></div>' +
            '  <div class="admin-order-badges">' + statusBadge(order.status) + paymentBadge(order) + '</div>' +
            '  <button class="btn ghost sm" type="button" data-order-view="' + esc(order.id) + '">Chi tiết</button>' +
            '</div>' +
            '</article>'
          );
        })
        .join('');
    }

    async function load() {
      if (refresh) refresh.disabled = true;
      try {
        const result = await fetchAdminOrders();
        allOrders = result.orders || [];
        source = result.source;
        render();
      } catch (e) {
        root.innerHTML = '<p class="order-warning">Không tải được đơn hàng: ' + esc(e.message) + '</p>';
      } finally {
        if (refresh) refresh.disabled = false;
      }
    }

    if (filter) filter.addEventListener('change', render);
    if (refresh) refresh.addEventListener('click', load);
    root.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-order-view]');
      if (!button) return;
      event.preventDefault();
      const order = await findOrderForDetail(button.dataset.orderView);
      if (!order) {
        toast('Không tìm thấy đơn hàng.');
        return;
      }
      openOrderDetail(order, { admin: true });
    });
    document.addEventListener('orders:changed', load);
    load();
  }


  function bindGlobalEvents() {
    document.addEventListener('click', async (event) => {
      const removeUpload = event.target.closest('[data-remove-upload]');
      if (removeUpload) {
        event.preventDefault();
        if (removeUpload.dataset.busy === '1') return;
        removeUpload.dataset.busy = '1';
        removeUpload.disabled = true;
        const result = await deleteUpload(removeUpload.dataset.removeUpload);
        removeUpload.dataset.busy = '';
        removeUpload.disabled = false;
        if (!result.ok) {
          toast(result.error || 'Không gỡ được món đồ.');
          return;
        }
        renderMyRack(uploadsCache);
        toast('Đã gỡ món khỏi web.');
        return;
      }
      const editProduct = event.target.closest('[data-edit-product]');
      if (editProduct) {
        event.preventDefault();
        event.stopPropagation();
        openProductEditor(editProduct.dataset.editProduct);
        return;
      }
      const openAuth = event.target.closest('[data-open-auth]');
      if (openAuth) {
        event.preventDefault();
        openAuthModal(openAuth.dataset.openAuth === 'admin' ? 'admin' : 'customer');
        return;
      }
      if (event.target.closest('[data-account-open]')) {
        event.preventDefault();
        openAccount();
        return;
      }
      if (event.target.closest('[data-customer-logout]')) {
        event.preventDefault();
        customerLogout();
        return;
      }
      if (event.target.closest('[data-admin-logout]')) {
        event.preventDefault();
        adminLogout();
        return;
      }
      if (event.target.closest('[data-admin-preview]')) {
        event.preventDefault();
        toggleAdminPreview();
        return;
      }
      const flipArea = event.target.closest('[data-flip]');
      if (flipArea && !event.target.closest('button, a')) {
        flipArea.classList.toggle('flipped');
        return;
      }
      const openBest = event.target.closest('[data-open-best]');
      if (openBest) {
        event.preventDefault();
        openBestSellerModal(openBest.dataset.openBest);
        return;
      }
      const addBest = event.target.closest('[data-add-best]');
      if (addBest) {
        event.preventDefault();
        const item = (window.__bestItems || []).find((entry) => entry.id === addBest.dataset.addBest);
        if (!item) {
          toast('Không tìm thấy món này – thử tải lại trang.');
          return;
        }
        addToCart(item.id, item.size || 'Freesize', 1, {
          product: {
            id: item.id,
            name: item.name,
            brand: item.brand,
            img: item.front,
            price: item.price,
            originalPrice: item.originalPrice || item.price,
            discount: 0,
            condition: 'Like new',
            sizes: [item.size || 'Freesize'],
            colors: item.color ? [item.color] : [],
            material: item.material,
            cats: [],
            authenticated: true,
            sold: 0,
            rating: 5,
            reviews: 0,
            desc: '',
            isNew: false,
            gallery: [item.front, item.back || item.front]
          }
        });
        toast('Đã thêm “' + item.name + '” vào giỏ.');
        return;
      }
      const addCatalog = event.target.closest('[data-add-catalog]');
      if (addCatalog) {
        const product = findProductById(addCatalog.dataset.addCatalog);
        if (!product) {
          toast('Món này vừa được giữ hoặc đã bán – chọn món khác nhé.');
          return;
        }
        addToCart(product.id, (product.sizes && product.sizes[0]) || 'Freesize', 1, { product: product });
        return;
      }
      const wishButton = event.target.closest('[data-wish]');
      if (wishButton) {
        event.preventDefault();
        toggleWish(wishButton.dataset.wish);
        return;
      }
      const addUpload = event.target.closest('[data-add-upload]');
      if (addUpload) {
        const upload = (uploadsCache || getLocalUploads()).find((item) => item.id === addUpload.dataset.addUpload);
        if (!upload) {
          toast('Không tìm thấy món này – thử tải lại trang.');
          return;
        }
        addToCart(upload.id, upload.size || 'Freesize', 1, { product: uploadToProduct(upload) });
        return;
      }
      if (event.target.closest('[data-account]')) {
        event.preventDefault();
        openAccount();
        return;
      }
      if (event.target.closest('[data-notify]')) {
        event.preventDefault();
        openNotifications();
        return;
      }
      if (event.target.closest('[data-cart-open]')) {
        event.preventDefault();
        openCart();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeInfo();
        closeCart();
      }
    });

    $$('.search-form').forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = form.querySelector('input');
        const query = input ? input.value.trim() : '';
        location.href = 'category.html' + (query ? '?q=' + encodeURIComponent(query) : '');
      });
    });

    $$('[data-newsletter]').forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = form.querySelector('input[type="email"], input');
        const email = input ? input.value.trim() : '';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          toast('Nhập email hợp lệ để đăng ký nhận tin .');
          if (input) input.focus();
          return;
        }
        const list = readJSON(NEWSLETTER_KEY, []);
        const saved = Array.isArray(list) ? list : [];
        if (!saved.some((entry) => entry && entry.email === email)) {
          saved.unshift({ email, createdAt: Date.now() });
          writeJSON(NEWSLETTER_KEY, saved.slice(0, 20));
        }
        form.reset();
        const button = form.querySelector('button');
        if (button) {
          const label = button.textContent;
          button.textContent = 'Đã đăng ký';
          button.disabled = true;
          setTimeout(() => { button.textContent = label; button.disabled = false; }, 2400);
        }
        toast('Đã lưu email đăng ký . bản chính thức không gửi thư thật.');
      });
    });

    $$('[data-contact]').forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const nameInput = form.querySelector('[name="name"]');
        const contactInput = form.querySelector('[name="contact"]');
        const messageInput = form.querySelector('[name="message"]');
        const name = nameInput ? nameInput.value.trim() : '';
        const contact = contactInput ? contactInput.value.trim() : '';
        const message = messageInput ? messageInput.value.trim() : '';
        if (name.length < 2 || !contact || message.length < 5) {
          toast('Điền tên, thông tin liên hệ và nội dung ít nhất 5 ký tự nhé.');
          return;
        }
        const list = readJSON(CONTACT_KEY, []);
        const saved = Array.isArray(list) ? list : [];
        saved.unshift({ name, contact, message, createdAt: Date.now() });
        writeJSON(CONTACT_KEY, saved.slice(0, 20));
        form.reset();
        toast('Đã ghi nhận liên hệ. Cửu Thiên sẽ phản hồi bạn trong thời gian sớm nhất.');
      });
    });
  }

  /* ---------------- Garment motion ---------------- */
  function initGarmentMotion() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const SELECTOR = '.p-img, .rack-photo, .preview-photo';
    let lastTarget = null;
    let lastEvent = null;
    let frame = 0;

    function visual(target) {
      return target && target.classList.contains('preview-photo') ? target : target.querySelector('img');
    }
    function tilt(target, event) {
      const node = visual(target);
      if (!node) return;
      const rect = target.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
      node.style.setProperty('--gm-x', (nx * 6).toFixed(2) + 'px');
      node.style.setProperty('--gm-y', (ny * 4).toFixed(2) + 'px');
      node.style.setProperty('--gm-r', (nx * 2.4).toFixed(2) + 'deg');
      node.style.setProperty('--gm-s', '1.05');
    }
    function settle(target) {
      const node = visual(target);
      if (!node) return;
      node.style.removeProperty('--gm-x');
      node.style.removeProperty('--gm-y');
      node.style.removeProperty('--gm-r');
      node.style.removeProperty('--gm-s');
    }

    function targetFrom(event) {
      return event.target && event.target.closest ? event.target.closest(SELECTOR) : null;
    }

    document.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const target = targetFrom(event);
      if (lastTarget && lastTarget !== target) settle(lastTarget);
      lastTarget = target;
      if (!target) return;
      lastEvent = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (lastTarget && lastEvent) tilt(lastTarget, lastEvent);
      });
    }, { passive: true });

    document.addEventListener('pointerdown', (event) => {
      const target = targetFrom(event);
      if (!target) return;
      tilt(target, event);
      const node = visual(target);
      if (!node) return;
      node.classList.remove('garment-swing');
      void node.offsetWidth;
      node.classList.add('garment-swing');
      window.setTimeout(() => node.classList.remove('garment-swing'), 900);
    }, { passive: true });

    const end = (event) => {
      const target = targetFrom(event);
      if (target) {
        lastTarget = null;
        settle(target);
      }
    };
    document.addEventListener('pointerup', end, { passive: true });
    document.addEventListener('pointercancel', end, { passive: true });
    document.addEventListener('pointerout', (event) => {
      const target = targetFrom(event);
      if (!target) return;
      if (event.relatedTarget && target.contains(event.relatedTarget)) return;
      if (lastTarget === target) lastTarget = null;
      settle(target);
    }, { passive: true });
  }

  /* ---------------- Init ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    injectDrawer();
    bindGlobalEvents();
    updateCartBadge();
    renderCart();
    initBanner();
    initHome();
    initCategory();
    initProduct();
    initAdminAuth();
    initUpload();
    initBulkUpload();
    initAdminOrders();
    initGarmentMotion();
    initStorefrontAuth();
    showAdminNotice();
    if (location.hash === '#cart') openCart();
  });
})();
