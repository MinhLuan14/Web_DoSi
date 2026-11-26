const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = __dirname;
const UPLOAD_DIR = path.join(ROOT, 'uploads');
const UPLOAD_META = path.join(UPLOAD_DIR, 'uploads.json');
const STORE_DIR = path.join(ROOT, 'store');
const ORDER_META = path.join(STORE_DIR, 'orders.json');
const PORT = Number(process.env.PORT) || 5500;
const HOST = process.env.HOST || '0.0.0.0';
const UPLOAD_LIMIT = 20;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ORDER_STATUSES = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];
const PAYMENT_STATUSES = ['unpaid', 'pending_verification', 'paid', 'refunded'];
const PAYMENT_METHODS = ['cod', 'bank', 'card'];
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
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(STORE_DIR, { recursive: true });

function readJSONFile(file, fallback) {
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    return value == null ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

function writeJSONFile(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
}

function readUploads() {
  const list = readJSONFile(UPLOAD_META, []);
  return Array.isArray(list) ? list : [];
}

function writeUploads(list) {
  writeJSONFile(UPLOAD_META, list);
}

function readOrders() {
  const list = readJSONFile(ORDER_META, []);
  return Array.isArray(list) ? list : [];
}

function writeOrders(list) {
  writeJSONFile(ORDER_META, list);
}

function sendJSON(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        chunks.length = 0;
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!tooLarge) resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

function cleanText(value, max) {
  return String(value == null ? '' : value).replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
}

function cleanNumber(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.min(max, Math.max(min, number));
}

async function handleUploadsApi(req, res, pathname) {
  if (pathname === '/api/uploads' && req.method === 'GET') {
    return sendJSON(res, 200, { items: readUploads(), limit: UPLOAD_LIMIT });
  }

  if (pathname === '/api/uploads' && req.method === 'POST') {
    let payload;
    try {
      const raw = await readBody(req, 12 * 1024 * 1024);
      payload = JSON.parse(raw);
    } catch (e) {
      const status = e.statusCode || 400;
      return sendJSON(res, status, {
        error: status === 413 ? 'Ảnh quá lớn. Chọn ảnh nhỏ hơn hoặc chụp lại.' : 'Dữ liệu gửi lên không hợp lệ.'
      });
    }

    const name = cleanText(payload.name, 80);
    const price = cleanNumber(payload.price, 1, 999999999);
    const width = cleanNumber(payload.width, 10, 300);
    const length = cleanNumber(payload.length, 10, 300);
    const category = ['shirt2h', 'quan', 'ao', 'brand'].includes(payload.category) ? payload.category : 'shirt2h';
    const brand = cleanText(payload.brand, 40);
    const size = cleanText(payload.size, 20);
    const color = cleanText(payload.color, 40);
    const material = cleanText(payload.material, 40);
    const fit = cleanText(payload.fit, 20) || 'Regular';
    const shoulder = Number(payload.shoulder) > 0 ? cleanNumber(payload.shoulder, 10, 300) : 0;
    const sleeve = Number(payload.sleeve) > 0 ? cleanNumber(payload.sleeve, 10, 300) : 0;
    const publishTarget = payload.publishTarget === 'floor' ? 'floor' : 'both';
    if (name.length < 3) return sendJSON(res, 400, { error: 'Tên món đồ cần ít nhất 3 ký tự.' });
    if (!price) return sendJSON(res, 400, { error: 'Giá bán chưa hợp lệ.' });
    if (!width || !length) return sendJSON(res, 400, { error: 'Số đo chiều ngang / chiều dài chưa hợp lệ.' });
    if (category !== 'quan' && !shoulder) return sendJSON(res, 400, { error: 'Áo cần nhập số đo ngang vai hợp lệ.' });
    if (!brand) return sendJSON(res, 400, { error: 'Thương hiệu chưa được nhập.' });
    if (!size) return sendJSON(res, 400, { error: 'Size chưa được nhập.' });
    if (!color) return sendJSON(res, 400, { error: 'Màu sắc chưa được nhập.' });
    if (!material) return sendJSON(res, 400, { error: 'Chất liệu chưa được nhập.' });

    const photo = String(payload.photo || '');
    const match = photo.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!match) return sendJSON(res, 400, { error: 'Ảnh không hợp lệ. Vui lòng chụp hoặc chọn ảnh JPG/PNG.' });
    let image;
    try {
      image = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
    } catch (e) {
      return sendJSON(res, 400, { error: 'Không đọc được ảnh.' });
    }
    if (!image.length) return sendJSON(res, 400, { error: 'Ảnh rỗng. Vui lòng chọn ảnh khác.' });
    if (image.length > MAX_IMAGE_BYTES) return sendJSON(res, 413, { error: 'Ảnh quá lớn. Vui lòng chụp lại.' });

    const uploads = readUploads();
    if (uploads.length >= UPLOAD_LIMIT) {
      return sendJSON(res, 409, { error: 'Web demo đã đủ ' + UPLOAD_LIMIT + ' món. Gỡ bớt một món trước khi đăng thêm.' });
    }

    const id = 'up-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    const type = match[1].toLowerCase();
    const ext = type === 'png' ? 'png' : type === 'webp' ? 'webp' : 'jpg';
    const fileName = id + '.' + ext;
    fs.writeFileSync(path.join(UPLOAD_DIR, fileName), image);

    const item = {
      id,
      name,
      category,
      publishTarget,
      condition: ['Like new', 'Đã dùng tốt', 'Vintage'].includes(payload.condition) ? payload.condition : 'Like new',
      brand,
      size,
      color,
      material,
      fit,
      price: Math.round(price),
      shoulder: Math.round(shoulder * 10) / 10,
      width: Math.round(width * 10) / 10,
      length: Math.round(length * 10) / 10,
      sleeve: Math.round(sleeve * 10) / 10,
      desc: cleanText(payload.desc, 300),
      photo: 'uploads/' + fileName,
      createdAt: Date.now()
    };

    uploads.push(item);
    writeUploads(uploads);
    return sendJSON(res, 201, { item, items: uploads });
  }

  if (pathname.startsWith('/api/uploads/') && req.method === 'DELETE') {
    const id = decodeURIComponent(pathname.slice('/api/uploads/'.length));
    if (!/^up-[a-z0-9-]+$/i.test(id)) return sendJSON(res, 400, { error: 'Mã món đồ không hợp lệ.' });

    const uploads = readUploads();
    const item = uploads.find((entry) => entry.id === id);
    if (!item) return sendJSON(res, 404, { error: 'Không tìm thấy món đồ.' });

    const next = uploads.filter((entry) => entry.id !== id);
    writeUploads(next);

    if (item.photo && item.photo.startsWith('uploads/')) {
      const filePath = path.join(UPLOAD_DIR, path.basename(item.photo));
      fs.unlink(filePath, () => {});
    }
    return sendJSON(res, 200, { ok: true, items: next });
  }

  return sendJSON(res, 404, { error: 'API không tồn tại.' });
}

function safeImagePath(value) {
  const text = cleanText(value, 220);
  return /^(assets\/img|uploads)\/[a-z0-9._-]+$/i.test(text) ? text : '';
}

function normalizeCustomer(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    name: cleanText(source.name, 80),
    phone: cleanText(source.phone, 24),
    email: cleanText(source.email, 90),
    address: cleanText(source.address, 220),
    note: cleanText(source.note, 300)
  };
}

function formatVnd(value) {
  return String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫';
}

function computeCoupon(rawCode, subtotal, baseShipping) {
  const code = cleanText(rawCode, 24).toUpperCase().replace(/\s+/g, '');
  if (!code) {
    return { ok: true, code: '', label: '', discount: 0, shippingFee: baseShipping, total: subtotal + baseShipping };
  }
  const coupon = COUPONS[code];
  if (!coupon) return { ok: false, error: 'Mã giảm giá không tồn tại. Thử WELCOME10 hoặc FREESHIP.' };
  if (subtotal < coupon.minSubtotal) {
    return { ok: false, error: 'Mã ' + code + ' chỉ áp dụng cho đơn từ ' + formatVnd(coupon.minSubtotal) + '.' };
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

function makeOrderId(orders) {
  const now = new Date();
  const date = String(now.getFullYear()).slice(-2) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0');
  let id;
  do {
    id = 'DH-' + date + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  } while (orders.some((order) => order.id === id));
  return id;
}

function orderHistoryEntry(status, at, note) {
  return { status, at, note: cleanText(note, 180) };
}

async function handleOrdersApi(req, res, pathname, url) {
  if (pathname === '/api/orders' && req.method === 'GET') {
    const admin = url.searchParams.get('admin') === '1';
    const customerId = cleanText(url.searchParams.get('customerId'), 90);
    if (!admin && !customerId) {
      return sendJSON(res, 400, { error: 'Thiếu mã khách hàng để tải đơn.' });
    }
    let orders = readOrders();
    if (!admin) orders = orders.filter((order) => order.customerId === customerId);
    orders = orders
      .slice()
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
      .slice(0, 200);
    return sendJSON(res, 200, { orders, count: orders.length });
  }

  if (pathname === '/api/orders' && req.method === 'POST') {
    let payload;
    try {
      const raw = await readBody(req, 512 * 1024);
      payload = JSON.parse(raw);
    } catch (e) {
      const status = e.statusCode || 400;
      return sendJSON(res, status, { error: status === 413 ? 'Đơn hàng quá lớn.' : 'Dữ liệu đơn hàng không hợp lệ.' });
    }

    const customerId = cleanText(payload.customerId, 90);
    if (!customerId) return sendJSON(res, 400, { error: 'Thiếu mã khách hàng.' });
    const customer = normalizeCustomer(payload.customer);
    if (customer.name.length < 2) return sendJSON(res, 400, { error: 'Vui lòng nhập tên người nhận.' });
    if (customer.phone.replace(/\D/g, '').length < 8) return sendJSON(res, 400, { error: 'Số điện thoại chưa hợp lệ.' });
    if (customer.address.length < 5) return sendJSON(res, 400, { error: 'Vui lòng nhập địa chỉ nhận hàng.' });

    const paymentMethod = PAYMENT_METHODS.includes(payload.paymentMethod) ? payload.paymentMethod : 'cod';
    const items = (Array.isArray(payload.items) ? payload.items : [])
      .slice(0, 40)
      .map((item) => {
        const source = item && typeof item === 'object' ? item : {};
        const qty = Math.floor(cleanNumber(source.qty, 1, 9) || 1);
        const price = Math.round(cleanNumber(source.price, 1, 999999999) || 0);
        return {
          id: cleanText(source.id, 80),
          name: cleanText(source.name, 120),
          img: safeImagePath(source.img),
          size: cleanText(source.size, 20),
          qty,
          price
        };
      })
      .filter((item) => item.name && item.price > 0);
    if (!items.length) return sendJSON(res, 400, { error: 'Đơn hàng chưa có sản phẩm hợp lệ.' });

    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const baseShipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    const coupon = computeCoupon(payload.couponCode, subtotal, baseShipping);
    if (!coupon.ok) return sendJSON(res, 400, { error: coupon.error });
    const shippingFee = coupon.shippingFee;
    const total = coupon.total;
    const now = Date.now();
    const orders = readOrders();
    const order = {
      id: makeOrderId(orders),
      customerId,
      customer,
      items,
      subtotal,
      shippingFee,
      discount: coupon.discount,
      couponCode: coupon.code,
      couponLabel: coupon.label,
      total,
      paymentMethod,
      paymentStatus: 'unpaid',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      history: [orderHistoryEntry('pending', now, 'Đơn hàng được tạo')]
    };
    orders.push(order);
    writeOrders(orders);
    return sendJSON(res, 201, { order });
  }

  if (pathname.startsWith('/api/orders/') && pathname.endsWith('/pay') && req.method === 'POST') {
    const id = decodeURIComponent(pathname.slice('/api/orders/'.length, -'/pay'.length));
    let payload;
    try {
      payload = JSON.parse(await readBody(req, 64 * 1024));
    } catch (e) {
      return sendJSON(res, e.statusCode || 400, { error: 'Dữ liệu thanh toán không hợp lệ.' });
    }
    const orders = readOrders();
    const order = orders.find((entry) => entry.id === id);
    if (!order) return sendJSON(res, 404, { error: 'Không tìm thấy đơn hàng.' });
    if (order.customerId !== cleanText(payload.customerId, 90)) {
      return sendJSON(res, 403, { error: 'Bạn không có quyền thanh toán đơn này.' });
    }
    if (order.status === 'cancelled') return sendJSON(res, 409, { error: 'Đơn đã hủy, không thể thanh toán.' });
    if (order.paymentStatus === 'paid') return sendJSON(res, 200, { order });

    const method = cleanText(payload.method, 20);
    const now = Date.now();
    if (method === 'card') {
      const last4 = cleanText(payload.last4, 4);
      if (!/^\d{4}$/.test(last4)) return sendJSON(res, 400, { error: 'Thông tin thẻ demo chưa hợp lệ.' });
      order.paymentMethod = 'card';
      order.paymentStatus = 'paid';
      order.paymentLast4 = last4;
      order.paidAt = now;
      if (order.status === 'pending') order.status = 'confirmed';
      order.updatedAt = now;
      order.history.push(orderHistoryEntry('confirmed', now, 'Thanh toán thẻ demo thành công (•••• ' + last4 + ')'));
      writeOrders(orders);
      return sendJSON(res, 200, { order, message: 'Thanh toán thẻ demo thành công.' });
    }
    if (method === 'bank') {
      order.paymentMethod = 'bank';
      order.paymentStatus = 'pending_verification';
      order.updatedAt = now;
      order.history.push(orderHistoryEntry(order.status, now, 'Khách báo đã chuyển khoản – chờ admin xác nhận'));
      writeOrders(orders);
      return sendJSON(res, 200, { order, message: 'Đã ghi nhận chuyển khoản demo, chờ admin xác nhận.' });
    }
    return sendJSON(res, 400, { error: 'Phương thức thanh toán không hợp lệ.' });
  }

  if (pathname.startsWith('/api/orders/') && req.method === 'PATCH') {
    const id = decodeURIComponent(pathname.slice('/api/orders/'.length));
    let payload;
    try {
      payload = JSON.parse(await readBody(req, 64 * 1024));
    } catch (e) {
      return sendJSON(res, e.statusCode || 400, { error: 'Dữ liệu cập nhật không hợp lệ.' });
    }
    const orders = readOrders();
    const order = orders.find((entry) => entry.id === id);
    if (!order) return sendJSON(res, 404, { error: 'Không tìm thấy đơn hàng.' });
    const now = Date.now();

    if (payload.action === 'cancel') {
      if (order.customerId !== cleanText(payload.customerId, 90)) {
        return sendJSON(res, 403, { error: 'Bạn không có quyền hủy đơn này.' });
      }
      if (!['pending', 'confirmed'].includes(order.status)) {
        return sendJSON(res, 409, { error: 'Đơn đang giao hoặc đã hoàn tất, không thể hủy.' });
      }
      const reason = cleanText(payload.reason, 200) || 'Khách hủy đơn';
      order.status = 'cancelled';
      if (order.paymentStatus === 'paid' || order.paymentStatus === 'pending_verification') order.paymentStatus = 'refunded';
      order.cancelledAt = now;
      order.cancelReason = reason;
      order.updatedAt = now;
      order.history.push(orderHistoryEntry('cancelled', now, reason));
      writeOrders(orders);
      return sendJSON(res, 200, { order, message: 'Đã hủy đơn hàng.' });
    }

    if (payload.admin === true) {
      let changed = false;
      if (payload.status && ORDER_STATUSES.includes(payload.status)) {
        order.status = payload.status;
        if (payload.status === 'cancelled' && (order.paymentStatus === 'paid' || order.paymentStatus === 'pending_verification')) {
          order.paymentStatus = 'refunded';
        }
        order.history.push(orderHistoryEntry(payload.status, now, cleanText(payload.note, 160) || 'Admin cập nhật trạng thái'));
        changed = true;
      }
      if (payload.paymentStatus && PAYMENT_STATUSES.includes(payload.paymentStatus)) {
        order.paymentStatus = payload.paymentStatus;
        if (payload.paymentStatus === 'paid') order.paidAt = now;
        order.history.push(orderHistoryEntry(order.status, now, 'Admin cập nhật thanh toán: ' + payload.paymentStatus));
        changed = true;
      }
      if (!changed) return sendJSON(res, 400, { error: 'Không có thay đổi hợp lệ.' });
      order.updatedAt = now;
      writeOrders(orders);
      return sendJSON(res, 200, { order, message: 'Đã cập nhật đơn hàng.' });
    }

    return sendJSON(res, 400, { error: 'Yêu cầu cập nhật không hợp lệ.' });
  }

  return sendJSON(res, 404, { error: 'API đơn hàng không tồn tại.' });
}

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url || '/', 'http://localhost');
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad request');
  }
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad request');
  }

  if (pathname.startsWith('/api/')) {
    const handler = pathname === '/api/orders' || pathname.startsWith('/api/orders/')
      ? handleOrdersApi(req, res, pathname, url)
      : handleUploadsApi(req, res, pathname);
    handler.catch((error) => {
      console.error(error);
      if (!res.headersSent) sendJSON(res, 500, { error: 'Server gặp lỗi, thử lại nhé.' });
    });
    return;
  }

  let urlPath = pathname;
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.resolve(ROOT, '.' + urlPath);
  const relative = path.relative(ROOT, filePath);
  if (
    relative.startsWith('..') ||
    path.isAbsolute(relative) ||
    relative === 'server.js' ||
    relative === 'store' ||
    relative.startsWith('store' + path.sep) ||
    relative === path.join('uploads', 'uploads.json')
  ) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Khong tim thay file: ' + urlPath);
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': filePath.startsWith(UPLOAD_DIR) ? 'public, max-age=60' : 'no-cache'
    });
    res.end(data);
  });
});

server.listen(PORT, HOST, () => {
  console.log('Cuu Thien Shop: http://localhost:' + PORT);
  const interfaces = os.networkInterfaces();
  const addresses = [];
  Object.values(interfaces).forEach((entries) => {
    (entries || []).forEach((entry) => {
      if (entry.family === 'IPv4' && !entry.internal) addresses.push(entry.address);
    });
  });
  addresses.forEach((address) => {
    console.log('Dien thoai cung WiFi: http://' + address + ':' + PORT);
  });
});
