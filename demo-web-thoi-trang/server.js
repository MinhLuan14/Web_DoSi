const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');

const ROOT = __dirname;
const UPLOAD_DIR = path.join(ROOT, 'uploads');
const UPLOAD_META = path.join(UPLOAD_DIR, 'uploads.json');
const STORE_DIR = path.join(ROOT, 'store');
const ORDER_META = path.join(STORE_DIR, 'orders.json');
const INVENTORY_META = path.join(STORE_DIR, 'inventory.json');
const CATALOG_EDITS_META = path.join(STORE_DIR, 'catalog-overrides.json');
const CATALOG_EDITS_JS = path.join(ROOT, 'data', 'catalog-edits.js');
const PORT = Number(process.env.PORT) || 5500;
const HOST = process.env.HOST || '0.0.0.0';
const UPLOAD_LIMIT = 1000;
const BULK_UPLOAD_LIMIT = 100;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const PRICE_TIERS = {
  A: { min: 100000, max: 200000, label: '100.000 – 200.000 ₫' },
  B: { min: 200000, max: 300000, label: '200.000 – 300.000 ₫' },
  C: { min: 300000, max: 400000, label: '300.000 – 400.000 ₫' },
  D: { min: 400000, max: 700000, label: '400.000 – 700.000 ₫' },
  E: { min: 700000, max: 2000000, label: '700.000 – 2.000.000 ₫' }
};
const ORDER_STATUSES = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];
const PAYMENT_STATUSES = ['unpaid', 'pending_verification', 'paid', 'refunded'];
const PAYMENT_METHODS = ['cod', 'bank', 'card'];
const SHIPPING_FEE = 30000;
const FREE_SHIPPING_FROM = 500000;

// Admin access. Override these with environment variables when deploying.
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'cuuthien2026';
const ADMIN_SECRET = process.env.ADMIN_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_COOKIE = 'ct_admin';
const ADMIN_SESSION_SECONDS = 12 * 60 * 60;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;
const loginFailures = new Map();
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

function readInventory() {
  const value = readJSONFile(INVENTORY_META, {});
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function writeInventory(value) {
  writeJSONFile(INVENTORY_META, value);
}

function readCatalogOverrides() {
  const value = readJSONFile(CATALOG_EDITS_META, {});
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function writeCatalogOverrides(value) {
  writeJSONFile(CATALOG_EDITS_META, value && typeof value === 'object' ? value : {});
}

let cachedBaseProductIds = null;
function baseProductIds() {
  if (cachedBaseProductIds) return cachedBaseProductIds;
  try {
    const sandbox = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data', 'products.js'), 'utf8'), sandbox, { timeout: 2000 });
    const list = Array.isArray(sandbox.window.PRODUCTS) ? sandbox.window.PRODUCTS : [];
    cachedBaseProductIds = new Set(list.map((product) => String(product.id || '')));
  } catch (e) {
    cachedBaseProductIds = new Set();
  }
  return cachedBaseProductIds;
}

function writeCatalogEditsFile() {
  const overrides = readCatalogOverrides();
  const publicEdits = {};
  Object.keys(overrides).forEach((id) => {
    const entry = overrides[id];
    if (!entry || typeof entry !== 'object') return;
    const clean = {};
    if (entry.name) clean.name = cleanText(entry.name, 80);
    if (Number(entry.price) > 0) clean.price = Math.round(Number(entry.price));
    if (entry.img) {
      const img = safeImagePath(entry.img);
      if (img) clean.img = img;
    }
    if (entry.hidden) clean.hidden = true;
    if (Object.keys(clean).length) publicEdits[id] = clean;
  });
  const body = '/* Generated by server.js – phần chỉnh sửa sản phẩm công khai. */\n' +
    'window.CATALOG_EDITS = ' + JSON.stringify(publicEdits, null, 2) + ';\n';
  try {
    fs.writeFileSync(CATALOG_EDITS_JS, body, 'utf8');
  } catch (e) {
    console.error('Không ghi được data/catalog-edits.js:', e.message);
  }
}

function inventorySnapshot(order, item, status) {
  return {
    status,
    orderId: order.id,
    name: cleanText(item.name, 120),
    img: safeImagePath(item.img),
    price: Math.round(Number(item.price) || 0),
    size: cleanText(item.size, 20),
    code: cleanText(item.code, 20),
    updatedAt: Date.now()
  };
}

function reserveOrderItems(order, inventory) {
  order.items.forEach((item) => {
    if (!item.id) return;
    inventory[item.id] = inventorySnapshot(order, item, 'reserved');
  });
}

function sellOrderItems(order, inventory) {
  order.items.forEach((item) => {
    if (!item.id) return;
    inventory[item.id] = inventorySnapshot(order, item, 'sold');
  });
}

function releaseOrderItems(order, inventory) {
  order.items.forEach((item) => {
    const entry = inventory[item.id];
    if (entry && entry.orderId === order.id) delete inventory[item.id];
  });
}

function syncOrderInventory(order, inventory) {
  if (order.status === 'completed') sellOrderItems(order, inventory);
  else if (order.status === 'cancelled') releaseOrderItems(order, inventory);
  else reserveOrderItems(order, inventory);
}

function isInventoryLocked(inventory, id) {
  const entry = inventory[id];
  return !!entry && (entry.status === 'reserved' || entry.status === 'sold');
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

/* ---------------- Admin auth ---------------- */

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const index = part.indexOf('=');
    if (index < 0) return;
    const key = part.slice(0, index).trim();
    const raw = part.slice(index + 1).trim();
    if (!key) return;
    try {
      cookies[key] = decodeURIComponent(raw);
    } catch (e) {
      cookies[key] = raw;
    }
  });
  return cookies;
}

function signAdminToken(payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto.createHmac('sha256', ADMIN_SECRET).update(body).digest('base64url');
  return body + '.' + signature;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  const expected = crypto.createHmac('sha256', ADMIN_SECRET).update(body).digest('base64url');
  const got = Buffer.from(signature);
  const want = Buffer.from(expected);
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || payload.u !== ADMIN_USER || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function getAdminSession(req) {
  return verifyAdminToken(parseCookies(req)[ADMIN_COOKIE]);
}

function isAdmin(req) {
  return !!getAdminSession(req);
}

function requireAdmin(req, res) {
  if (isAdmin(req)) return true;
  sendJSON(res, 401, { error: 'Phiên đăng nhập admin đã hết hạn. Vui lòng đăng nhập lại.' });
  return false;
}

function adminCookie(token, maxAge) {
  return ADMIN_COOKIE + '=' + encodeURIComponent(token) + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + maxAge;
}

function clientKey(req) {
  return req.socket.remoteAddress || 'unknown';
}

function tooManyLoginFailures(req) {
  const record = loginFailures.get(clientKey(req));
  if (!record) return false;
  if (Date.now() - record.first > LOGIN_WINDOW_MS) {
    loginFailures.delete(clientKey(req));
    return false;
  }
  return record.count >= LOGIN_MAX_FAILURES;
}

function recordLoginFailure(req) {
  const key = clientKey(req);
  const record = loginFailures.get(key);
  if (!record || Date.now() - record.first > LOGIN_WINDOW_MS) {
    loginFailures.set(key, { first: Date.now(), count: 1 });
    return;
  }
  record.count += 1;
}

function safeEqualText(a, b) {
  const left = crypto.createHash('sha256').update(String(a)).digest();
  const right = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

async function handleAdminApi(req, res, pathname) {
  if (pathname === '/api/admin/session' && req.method === 'GET') {
    const session = getAdminSession(req);
    return sendJSON(res, 200, {
      authenticated: !!session,
      user: session ? session.u : null,
      expiresAt: session ? session.exp : null
    });
  }

  if (pathname === '/api/admin/login' && req.method === 'POST') {
    if (tooManyLoginFailures(req)) {
      return sendJSON(res, 429, { error: 'Quá nhiều lần đăng nhập sai. Thử lại sau ít phút.' });
    }
    let payload;
    try {
      payload = JSON.parse(await readBody(req, 16 * 1024));
    } catch (e) {
      return sendJSON(res, e.statusCode || 400, { error: 'Dữ liệu đăng nhập không hợp lệ.' });
    }
    payload = payload && typeof payload === 'object' ? payload : {};
    const username = cleanText(payload.username, 60);
    const password = String(payload.password == null ? '' : payload.password).slice(0, 200);
    if (!safeEqualText(username, ADMIN_USER) || !safeEqualText(password, ADMIN_PASSWORD)) {
      recordLoginFailure(req);
      return sendJSON(res, 401, { error: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }
    loginFailures.delete(clientKey(req));
    const exp = Date.now() + ADMIN_SESSION_SECONDS * 1000;
    const token = signAdminToken({ u: ADMIN_USER, exp });
    res.setHeader('Set-Cookie', adminCookie(token, ADMIN_SESSION_SECONDS));
    return sendJSON(res, 200, { ok: true, user: ADMIN_USER, expiresAt: exp });
  }

  if (pathname === '/api/admin/logout' && req.method === 'POST') {
    res.setHeader('Set-Cookie', adminCookie('', 0));
    return sendJSON(res, 200, { ok: true });
  }

  return sendJSON(res, 404, { error: 'API admin không tồn tại.' });
}

function decodeImagePayload(photo) {
  const match = String(photo || '').match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  let image;
  try {
    image = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  } catch (e) {
    return null;
  }
  if (!image.length || image.length > MAX_IMAGE_BYTES) return null;
  const type = match[1].toLowerCase();
  const ext = type === 'png' ? 'png' : type === 'webp' ? 'webp' : 'jpg';
  return { image, ext };
}

function nextCodeSequence(uploads, code) {
  let max = 0;
  const pattern = new RegExp('^' + code + '-(\\d+)$', 'i');
  uploads.forEach((item) => {
    const match = String(item.code || '').match(pattern);
    if (match) max = Math.max(max, Number(match[1]) || 0);
  });
  return max + 1;
}

async function handleUploadsApi(req, res, pathname) {
  if (pathname === '/api/inventory' && req.method === 'GET') {
    return sendJSON(res, 200, { items: readInventory() });
  }

  if (pathname === '/api/uploads' && req.method === 'GET') {
    return sendJSON(res, 200, { items: readUploads(), limit: UPLOAD_LIMIT });
  }

  if (pathname === '/api/uploads' && req.method === 'POST') {
    if (!isAdmin(req)) return sendJSON(res, 401, { error: 'Chỉ admin mới được đăng sản phẩm.' });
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
      return sendJSON(res, 409, { error: 'Web đã đủ ' + UPLOAD_LIMIT + ' món. Gỡ bớt một món trước khi đăng thêm.' });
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

  if (pathname === '/api/uploads/bulk' && req.method === 'POST') {
    if (!isAdmin(req)) return sendJSON(res, 401, { error: 'Chỉ admin mới được đăng sản phẩm.' });
    let payload;
    try {
      const raw = await readBody(req, 48 * 1024 * 1024);
      payload = JSON.parse(raw);
    } catch (e) {
      const status = e.statusCode || 400;
      return sendJSON(res, status, {
        error: status === 413 ? 'Lô ảnh quá lớn. Giảm số ảnh hoặc chọn ảnh nhỏ hơn.' : 'Dữ liệu lô hàng không hợp lệ.'
      });
    }
    payload = payload && typeof payload === 'object' ? payload : {};
    const code = cleanText(payload.code, 1).toUpperCase();
    const tier = PRICE_TIERS[code];
    if (!tier) return sendJSON(res, 400, { error: 'Mã hàng phải là A, B, C, D hoặc E.' });
    const price = Math.round(Number(payload.price) || 0);
    if (!(price >= tier.min && price <= tier.max)) {
      return sendJSON(res, 400, { error: 'Giá của mã ' + code + ' phải từ ' + tier.label + '.' });
    }
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (!items.length) return sendJSON(res, 400, { error: 'Chưa chọn ảnh nào cho lô hàng.' });
    if (items.length > BULK_UPLOAD_LIMIT) {
      return sendJSON(res, 400, { error: 'Mỗi lô tối đa ' + BULK_UPLOAD_LIMIT + ' ảnh.' });
    }
    const uploads = readUploads();
    if (uploads.length + items.length > UPLOAD_LIMIT) {
      return sendJSON(res, 409, { error: 'Kho đã có ' + uploads.length + ' món, chỉ còn ' + Math.max(0, UPLOAD_LIMIT - uploads.length) + ' chỗ.' });
    }

    const category = ['shirt2h', 'quan', 'ao', 'brand'].includes(payload.category) ? payload.category : 'ao';
    const condition = ['Like new', 'Đã dùng tốt', 'Vintage'].includes(payload.condition) ? payload.condition : 'Like new';
    const size = cleanText(payload.size, 20) || 'Freesize';
    const color = cleanText(payload.color, 40) || 'Đang cập nhật';
    const material = cleanText(payload.material, 40) || 'Đang cập nhật';
    const fit = cleanText(payload.fit, 20) || 'Regular';
    const brand = cleanText(payload.brand, 40) || 'Cửu Thiên';
    const publishTarget = payload.publishTarget === 'floor' ? 'floor' : 'both';
    const namePrefix = cleanText(payload.namePrefix, 40) || 'Cửu Thiên';
    const desc = cleanText(payload.desc, 300);

    let sequence = nextCodeSequence(uploads, code);
    const created = [];
    const now = Date.now();
    for (let index = 0; index < items.length; index++) {
      const source = items[index] && typeof items[index] === 'object' ? items[index] : {};
      const decoded = decodeImagePayload(source.photo);
      if (!decoded) {
        return sendJSON(res, 400, { error: 'Ảnh thứ ' + (index + 1) + ' không hợp lệ hoặc quá lớn.' });
      }
      const itemCode = code + '-' + String(sequence).padStart(4, '0');
      sequence += 1;
      const id = 'up-' + now + '-' + index + '-' + Math.random().toString(36).slice(2, 6);
      const fileName = id + '.' + decoded.ext;
      fs.writeFileSync(path.join(UPLOAD_DIR, fileName), decoded.image);
      created.push({
        id,
        code: itemCode,
        name: (namePrefix + ' ' + itemCode).slice(0, 80),
        category,
        publishTarget,
        condition,
        brand,
        size,
        color,
        material,
        fit,
        price,
        shoulder: 0,
        width: 0,
        length: 0,
        sleeve: 0,
        desc: desc || ('Mã ' + itemCode + ' – hàng tuyển chọn Cửu Thiên.'),
        photo: 'uploads/' + fileName,
        createdAt: now + index
      });
    }

    uploads.push(...created);
    writeUploads(uploads);
    return sendJSON(res, 201, { created, items: uploads });
  }

  if (pathname.startsWith('/api/uploads/') && req.method === 'DELETE') {
    if (!isAdmin(req)) return sendJSON(res, 401, { error: 'Chỉ admin mới được gỡ sản phẩm.' });
    const id = decodeURIComponent(pathname.slice('/api/uploads/'.length));
    if (!/^up-[a-z0-9-]+$/i.test(id)) return sendJSON(res, 400, { error: 'Mã món đồ không hợp lệ.' });

    const uploads = readUploads();
    const item = uploads.find((entry) => entry.id === id);
    if (!item) return sendJSON(res, 404, { error: 'Không tìm thấy món đồ.' });

    const inventory = readInventory();
    if (isInventoryLocked(inventory, id)) {
      return sendJSON(res, 409, { error: 'Món này đang trong kho hoặc đã bán, không thể gỡ. Hãy xử lý đơn hàng trước.' });
    }

    const next = uploads.filter((entry) => entry.id !== id);
    writeUploads(next);

    if (inventory[id]) {
      delete inventory[id];
      writeInventory(inventory);
    }

    if (item.photo && item.photo.startsWith('uploads/')) {
      const filePath = path.join(UPLOAD_DIR, path.basename(item.photo));
      fs.unlink(filePath, () => {});
    }
    return sendJSON(res, 200, { ok: true, items: next });
  }

  return sendJSON(res, 404, { error: 'API không tồn tại.' });
}

function catalogImageFile(id, decoded) {
  const safeId = String(id || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 48) || 'product';
  const fileName = 'edit-' + safeId + '-' + Date.now() + '.' + decoded.ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, fileName), decoded.image);
  return 'uploads/' + fileName;
}

function removeCatalogImage(photo) {
  const value = String(photo || '');
  if (!value.startsWith('uploads/')) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(value)), () => {});
}

async function handleCatalogApi(req, res, pathname) {
  const match = pathname.match(/^\/api\/catalog\/([^/]+)$/);
  if (!match) return sendJSON(res, 404, { error: 'API sản phẩm không tồn tại.' });
  const id = decodeURIComponent(match[1]);
  if (!/^(sp\d{3}|up-[a-z0-9-]+)$/i.test(id)) {
    return sendJSON(res, 400, { error: 'Mã sản phẩm không hợp lệ.' });
  }

  if (req.method === 'PATCH') {
    if (!isAdmin(req)) return sendJSON(res, 401, { error: 'Phiên đăng nhập admin đã hết hạn. Vui lòng đăng nhập lại.' });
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
    payload = payload && typeof payload === 'object' ? payload : {};

    if (id.toLowerCase().startsWith('up-')) {
      const uploads = readUploads();
      const item = uploads.find((entry) => entry.id === id);
      if (!item) return sendJSON(res, 404, { error: 'Không tìm thấy món đồ.' });

      const name = payload.name != null ? cleanText(payload.name, 80) : cleanText(item.name, 80);
      if (name.length < 3) return sendJSON(res, 400, { error: 'Tên món đồ cần ít nhất 3 ký tự.' });
      const rawPrice = payload.price != null ? Number(payload.price) : Number(item.price);
      if (!Number.isFinite(rawPrice) || rawPrice < 1000 || rawPrice > 999999999) {
        return sendJSON(res, 400, { error: 'Giá bán chưa hợp lệ.' });
      }

      let photo = item.photo;
      if (payload.photo) {
        const decoded = decodeImagePayload(payload.photo);
        if (!decoded) return sendJSON(res, 400, { error: 'Ảnh không hợp lệ. Vui lòng chọn ảnh JPG/PNG/WEBP.' });
        photo = catalogImageFile(id, decoded);
        removeCatalogImage(item.photo);
      }

      Object.assign(item, {
        name,
        price: Math.round(rawPrice),
        photo,
        updatedAt: Date.now()
      });
      writeUploads(uploads);
      return sendJSON(res, 200, { ok: true, item });
    }

    if (!baseProductIds().has(id) && !/^sp\d{3}$/i.test(id)) {
      return sendJSON(res, 404, { error: 'Không tìm thấy sản phẩm.' });
    }

    const overrides = readCatalogOverrides();
    const current = overrides[id] && typeof overrides[id] === 'object' ? overrides[id] : {};
    const next = Object.assign({}, current);

    if (payload.name != null) {
      const name = cleanText(payload.name, 80);
      if (name.length < 3) return sendJSON(res, 400, { error: 'Tên sản phẩm cần ít nhất 3 ký tự.' });
      next.name = name;
    }
    if (payload.price != null) {
      const price = Number(payload.price);
      if (!Number.isFinite(price) || price < 1000 || price > 999999999) {
        return sendJSON(res, 400, { error: 'Giá bán chưa hợp lệ.' });
      }
      next.price = Math.round(price);
    }
    if (payload.photo) {
      const decoded = decodeImagePayload(payload.photo);
      if (!decoded) return sendJSON(res, 400, { error: 'Ảnh không hợp lệ. Vui lòng chọn ảnh JPG/PNG/WEBP.' });
      const img = catalogImageFile(id, decoded);
      next.img = img;
      next.gallery = [img];
    }

    next.updatedAt = Date.now();
    overrides[id] = next;
    writeCatalogOverrides(overrides);
    writeCatalogEditsFile();
    return sendJSON(res, 200, { ok: true, item: next });
  }

  if (req.method === 'DELETE') {
    if (!isAdmin(req)) return sendJSON(res, 401, { error: 'Phiên đăng nhập admin đã hết hạn. Vui lòng đăng nhập lại.' });

    if (id.toLowerCase().startsWith('up-')) {
      const uploads = readUploads();
      const item = uploads.find((entry) => entry.id === id);
      if (!item) return sendJSON(res, 404, { error: 'Không tìm thấy món đồ.' });

      const inventory = readInventory();
      if (isInventoryLocked(inventory, id)) {
        return sendJSON(res, 409, { error: 'Món này đang trong kho hoặc đã bán, không thể gỡ. Hãy xử lý đơn hàng trước.' });
      }

      writeUploads(uploads.filter((entry) => entry.id !== id));
      if (inventory[id]) {
        delete inventory[id];
        writeInventory(inventory);
      }
      removeCatalogImage(item.photo);
      return sendJSON(res, 200, { ok: true });
    }

    if (!baseProductIds().has(id) && !/^sp\d{3}$/i.test(id)) {
      return sendJSON(res, 404, { error: 'Không tìm thấy sản phẩm.' });
    }

    const overrides = readCatalogOverrides();
    const current = overrides[id] && typeof overrides[id] === 'object' ? overrides[id] : {};
    overrides[id] = Object.assign({}, current, { hidden: true, updatedAt: Date.now() });
    writeCatalogOverrides(overrides);
    writeCatalogEditsFile();
    return sendJSON(res, 200, { ok: true });
  }

  return sendJSON(res, 405, { error: 'Phương thức không được hỗ trợ.' });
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
    if (admin && !isAdmin(req)) {
      return sendJSON(res, 401, { error: 'Phiên đăng nhập admin đã hết hạn. Vui lòng đăng nhập lại.' });
    }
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
    if (items.some((item) => item.qty > 1)) {
      return sendJSON(res, 400, { error: 'Mỗi món 2 hand chỉ có 1 sản phẩm. Vui lòng giảm số lượng về 1.' });
    }
    const itemIds = items.map((item) => item.id).filter(Boolean);
    if (new Set(itemIds).size !== itemIds.length) {
      return sendJSON(res, 400, { error: 'Đơn hàng có sản phẩm trùng nhau.' });
    }
    const inventory = readInventory();
    const unavailable = items.filter((item) => item.id && isInventoryLocked(inventory, item.id));
    if (unavailable.length) {
      return sendJSON(res, 409, { error: 'Món “' + unavailable[0].name + '” đã có người mua hoặc đang trong kho. Vui lòng chọn món khác.' });
    }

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
    reserveOrderItems(order, inventory);
    writeInventory(inventory);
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
      if (!/^\d{4}$/.test(last4)) return sendJSON(res, 400, { error: 'Thông tin thẻ chưa hợp lệ.' });
      order.paymentMethod = 'card';
      order.paymentStatus = 'paid';
      order.paymentLast4 = last4;
      order.paidAt = now;
      if (order.status === 'pending') order.status = 'confirmed';
      order.updatedAt = now;
      order.history.push(orderHistoryEntry('confirmed', now, 'Thanh toán thẻ thành công (•••• ' + last4 + ')'));
      writeOrders(orders);
      return sendJSON(res, 200, { order, message: 'Thanh toán thẻ thành công.' });
    }
    if (method === 'bank') {
      order.paymentMethod = 'bank';
      order.paymentStatus = 'pending_verification';
      order.updatedAt = now;
      order.history.push(orderHistoryEntry(order.status, now, 'Khách báo đã chuyển khoản – chờ admin xác nhận'));
      writeOrders(orders);
      return sendJSON(res, 200, { order, message: 'Đã ghi nhận chuyển khoản, chờ admin xác nhận.' });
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
      const inventory = readInventory();
      releaseOrderItems(order, inventory);
      writeInventory(inventory);
      return sendJSON(res, 200, { order, message: 'Đã hủy đơn hàng.' });
    }

    if (payload.admin === true) {
      if (!isAdmin(req)) {
        return sendJSON(res, 401, { error: 'Phiên đăng nhập admin đã hết hạn. Vui lòng đăng nhập lại.' });
      }
      let changed = false;
      const previousStatus = order.status;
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
      if (order.status !== previousStatus) {
        const inventory = readInventory();
        syncOrderInventory(order, inventory);
        writeInventory(inventory);
      }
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
    const handler = pathname.startsWith('/api/admin/')
      ? handleAdminApi(req, res, pathname)
      : pathname === '/api/catalog' || pathname.startsWith('/api/catalog/')
        ? handleCatalogApi(req, res, pathname)
        : pathname === '/api/orders' || pathname.startsWith('/api/orders/')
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

  if (urlPath === '/dang-ban.html' && !isAdmin(req)) {
    res.writeHead(302, {
      Location: '/index.html?next=' + encodeURIComponent('/dang-ban.html') + '#dang-nhap-admin',
      'Cache-Control': 'no-store'
    });
    return res.end();
  }
  if (urlPath === '/admin-dang-nhap.html') {
    res.writeHead(302, {
      Location: isAdmin(req) ? '/dang-ban.html' : '/index.html#dang-nhap-admin',
      'Cache-Control': 'no-store'
    });
    return res.end();
  }
  if (/\.(md|txt|bat|json)$/i.test(urlPath)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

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

fs.mkdirSync(path.dirname(CATALOG_EDITS_JS), { recursive: true });
writeCatalogEditsFile();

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
