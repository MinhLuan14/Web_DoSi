/* Cửu Thiên Shop – dữ liệu mẫu: 72 sản phẩm mẫu. Hình ảnh: Pexels/Unsplash (minh họa). */
(function () {
  const range = (n, prefix) =>
    Array.from({ length: n }, (_, i) => `assets/img/${prefix}-${String(i + 1).padStart(2, '0')}.jpg`);

  const IMG = {
    shirt: range(12, 'shirt'),
    tee: range(6, 'tee'),
    polo: range(3, 'polo'),
    pants: range(8, 'pants'),
    hoodie: range(3, 'hoodie'),
    jacket: range(2, 'jacket'),
    store: range(4, 'store')
  };

  const CATEGORY_LABELS = {
    all: 'Tất cả sản phẩm',
    shirt2h: 'Áo Sơ Mi 2 Hand',
    quan: 'Quần',
    ao: 'Áo',
    brand: 'Hàng Hiệu Đã Xác Thực'
  };

  const DESC = {
    shirt2h:
      'Áo đã qua sử dụng, form chuẩn, vai vuông, chất vải dày dặn. Đã giặt hấp và kiểm tra kỹ, không ố, không rách. Phối đẹp với quần tây, jeans hoặc kaki.',
    quan:
      'Form chuẩn, cạp vừa, không co rút. Đã giặt hấp và kiểm tra kỹ trước khi đăng bán. Dễ phối với áo thun, sơ mi hoặc polo.',
    ao:
      'Chất vải mềm, thoáng, giữ form tốt. Đã giặt hấp, không lỗi. Phù hợp mặc hằng ngày, đi học hoặc đi chơi.'
  };

  const BRANDS = {
    'Ralph Lauren': { origin: 'Mỹ', auth: true, base: 299000 },
    'Tommy Hilfiger': { origin: 'Mỹ', auth: true, base: 259000 },
    Burberry: { origin: 'Anh', auth: true, base: 690000 },
    Lacoste: { origin: 'Pháp', auth: true, base: 249000 },
    'Massimo Dutti': { origin: 'Tây Ban Nha', auth: true, base: 219000 },
    'Calvin Klein': { origin: 'Mỹ', auth: true, base: 329000 },
    "Levi's": { origin: 'Mỹ', auth: false, base: 239000 },
    Carhartt: { origin: 'Mỹ', auth: false, base: 279000 },
    Dickies: { origin: 'Mỹ', auth: false, base: 189000 },
    GAP: { origin: 'Mỹ', auth: false, base: 159000 },
    Zara: { origin: 'Tây Ban Nha', auth: false, base: 179000 },
    Uniqlo: { origin: 'Nhật Bản', auth: false, base: 139000 },
    'H&M': { origin: 'Thụy Điển', auth: false, base: 119000 },
    Mango: { origin: 'Tây Ban Nha', auth: false, base: 149000 },
    'Old Navy': { origin: 'Mỹ', auth: false, base: 129000 },
    'Banana Republic': { origin: 'Mỹ', auth: false, base: 189000 },
    'Selected Homme': { origin: 'Đan Mạch', auth: false, base: 169000 },
    Dockers: { origin: 'Mỹ', auth: false, base: 179000 },
    Wrangler: { origin: 'Mỹ', auth: false, base: 249000 },
    Nike: { origin: 'Việt Nam', auth: false, base: 299000 },
    Adidas: { origin: 'Việt Nam', auth: false, base: 219000 },
    Champion: { origin: 'Mỹ', auth: false, base: 329000 },
    Stussy: { origin: 'Mỹ', auth: false, base: 269000 },
    'Cửu Thiên Label': { origin: 'Việt Nam', auth: false, base: 129000 }
  };

  const CONDITIONS = ['Like new', 'Đã dùng tốt', 'Like new', 'Vintage', 'Đã dùng tốt'];
  const SHIRT_SIZES = [['M', 'L'], ['S', 'M'], ['L', 'XL'], ['M', 'L', 'XL'], ['S', 'M', 'L'], ['M']];
  const PANT_SIZES = [['30', '31', '32'], ['30', '32'], ['31', '32'], ['32', '34'], ['M', 'L', 'XL'], ['29', '30']];
  const AO_SIZES = [['M', 'L', 'XL'], ['S', 'M'], ['L', 'XL'], ['M', 'L']];

  let seq = 0;
  const products = [];
  let priceTick = 0;

  function galleryFor(img) {
    const m = img.match(/assets\/img\/(.+)\.jpg$/);
    if (!m) return [img];
    return [img, `assets/img/${m[1]}-d1.jpg`, `assets/img/${m[1]}-d2.jpg`];
  }

  function nextPrice(brandName) {
    const base = BRANDS[brandName].base;
    const price = base + (priceTick % 4) * 10000;
    const multiplier = 2.6 + (priceTick % 3) * 0.2;
    const originalPrice = Math.round((price * multiplier) / 10000) * 10000;
    priceTick += 1;
    return { price, originalPrice };
  }

  function add(o) {
    const id = 'sp' + String(++seq).padStart(3, '0');
    const mainCat = o.cats.includes('shirt2h') ? 'shirt2h' : o.cats.includes('quan') ? 'quan' : 'ao';
    const pricing = nextPrice(o.brand);
    products.push({
      id,
      name: o.name,
      brand: o.brand,
      cats: o.cats,
      condition: o.condition,
      sizes: o.sizes,
      colors: [o.color],
      material: o.material,
      origin: BRANDS[o.brand].origin,
      price: pricing.price,
      originalPrice: pricing.originalPrice,
      discount: Math.round((1 - pricing.price / pricing.originalPrice) * 100),
      img: o.img,
      gallery: galleryFor(o.img),
      authenticated: BRANDS[o.brand].auth,
      sold: 35 + ((seq * 17) % 260),
      rating: 4.6 + ((seq * 3) % 4) / 10,
      reviews: 6 + ((seq * 11) % 90),
      desc: DESC[mainCat],
      isNew: seq >= 61
    });
  }

  /* ================= ÁO SƠ MI 2 HAND (36) ================= */
  const SHIRT_GROUPS = [
    { img: 0, name: 'Sơ Mi Denim', color: 'Xanh nhạt', material: 'Denim', brands: ["Levi's", 'GAP', 'Carhartt'] },
    { img: 1, name: 'Sơ Mi Công Sở', color: 'Trắng', material: 'Cotton', brands: ['Tommy Hilfiger', 'Ralph Lauren', 'Calvin Klein'] },
    { img: 2, name: 'Sơ Mi Oxford', color: 'Navy', material: 'Cotton Oxford', brands: ['Uniqlo', 'GAP', 'Ralph Lauren'] },
    { img: 3, name: 'Sơ Mi Poplin', color: 'Trắng', material: 'Cotton Poplin', brands: ['Uniqlo', 'Zara', 'H&M'] },
    { img: 4, name: 'Sơ Mi Oxford', color: 'Xanh dương', material: 'Cotton Oxford', brands: ['Tommy Hilfiger', 'Lacoste', 'Massimo Dutti'] },
    { img: 5, name: 'Sơ Mi Poplin', color: 'Hồng nhạt', material: 'Cotton Poplin', brands: ['Banana Republic', 'Uniqlo', 'Selected Homme'] },
    { img: 6, name: 'Sơ Mi Đen', color: 'Đen', material: 'Cotton', brands: ['H&M', 'Zara', 'Calvin Klein'] },
    { img: 7, name: 'Sơ Mi Sọc', color: 'Trắng xanh', material: 'Cotton', brands: ['Tommy Hilfiger', 'Selected Homme', 'Mango'] },
    { img: 8, name: 'Sơ Mi Navy', color: 'Navy', material: 'Cotton', brands: ['Massimo Dutti', 'Lacoste', 'GAP'] },
    { img: 9, name: 'Sơ Mi Thanh Lịch', color: 'Nhiều màu', material: 'Cotton', brands: ['Burberry', 'Zara', 'H&M'] },
    { img: 10, name: 'Sơ Mi Sọc', color: 'Đen trắng', material: 'Cotton', brands: ['Dickies', 'Carhartt', 'Selected Homme'] },
    { img: 11, name: 'Sơ Mi Cổ Đức', color: 'Trắng xanh', material: 'Cotton', brands: ['Uniqlo', 'Old Navy', 'Massimo Dutti'] }
  ];

  const SHIRT_ROUNDS = Math.max(...SHIRT_GROUPS.map((group) => group.brands.length));
  for (let round = 0; round < SHIRT_ROUNDS; round++) {
    SHIRT_GROUPS.forEach((group, gi) => {
      const brandName = group.brands[round];
      if (!brandName) return;
      add({
        name: `${group.name} ${brandName} – ${group.color}`,
        brand: brandName,
        cats: BRANDS[brandName].auth ? ['shirt2h', 'brand'] : ['shirt2h'],
        condition: CONDITIONS[(gi * 3 + round) % CONDITIONS.length],
        sizes: SHIRT_SIZES[(gi + round) % SHIRT_SIZES.length],
        color: group.color,
        material: group.material,
        img: IMG.shirt[group.img]
      });
    });
  }

  /* ================= QUẦN (20) ================= */
  const PANT_GROUPS = [
    { img: 0, name: 'Quần Jeans', color: 'Xanh đậm', material: 'Denim', brands: ["Levi's", 'Uniqlo', 'GAP'] },
    { img: 1, name: 'Quần Jeans Ripped', color: 'Xanh', material: 'Denim', brands: ['Cửu Thiên Label', 'Carhartt', 'Wrangler'] },
    { img: 2, name: 'Quần Kaki', color: 'Be', material: 'Kaki', brands: ['Dickies', 'Dockers', 'Massimo Dutti'] },
    { img: 3, name: 'Quần Jeans', color: 'Xanh nhạt', material: 'Denim', brands: ["Levi's", 'Uniqlo'] },
    { img: 4, name: 'Quần Jogger', color: 'Hồng', material: 'Cotton pha', brands: ['Nike', 'Adidas', 'Cửu Thiên Label'] },
    { img: 5, name: 'Quần Tây', color: 'Đen', material: 'Poly pha', brands: ['Zara', 'Calvin Klein', 'Ralph Lauren'] },
    { img: 6, name: 'Quần Jeans', color: 'Xanh', material: 'Denim', brands: ["Levi's", 'Wrangler'] },
    { img: 7, name: 'Quần Jeans Ống Suông', color: 'Xanh đậm', material: 'Denim', brands: ["Levi's"] }
  ];

  const PANT_ROUNDS = Math.max(...PANT_GROUPS.map((group) => group.brands.length));
  for (let round = 0; round < PANT_ROUNDS; round++) {
    PANT_GROUPS.forEach((group, gi) => {
      const brandName = group.brands[round];
      if (!brandName) return;
      add({
        name: `${group.name} ${brandName} – ${group.color}`,
        brand: brandName,
        cats: BRANDS[brandName].auth ? ['quan', 'brand'] : ['quan'],
        condition: CONDITIONS[(gi * 2 + round + 1) % CONDITIONS.length],
        sizes: PANT_SIZES[(gi + round) % PANT_SIZES.length],
        color: group.color,
        material: group.material,
        img: IMG.pants[group.img]
      });
    });
  }

  /* ================= ÁO (16) ================= */
  const AO_ITEMS = [
    { img: IMG.tee[0], name: 'Áo Thun Trơn', color: 'Trắng', material: 'Cotton', brand: 'Uniqlo' },
    { img: IMG.tee[1], name: 'Áo Thun Trơn', color: 'Đen', material: 'Cotton', brand: 'Cửu Thiên Label' },
    { img: IMG.tee[2], name: 'Áo Thun Graphic', color: 'Trắng', material: 'Cotton', brand: 'Stussy' },
    { img: IMG.tee[3], name: 'Áo Thun Graphic', color: 'Đen', material: 'Cotton', brand: 'H&M' },
    { img: IMG.tee[4], name: 'Áo Thun Tay Dài', color: 'Đen', material: 'Cotton', brand: 'Tommy Hilfiger' },
    { img: IMG.tee[5], name: 'Áo Thun Graphic', color: 'Trắng', material: 'Cotton', brand: 'Adidas' },
    { img: IMG.polo[0], name: 'Áo Polo', color: 'Đỏ', material: 'Cotton pique', brand: 'Ralph Lauren' },
    { img: IMG.polo[1], name: 'Áo Polo', color: 'Be', material: 'Cotton pique', brand: 'Lacoste' },
    { img: IMG.polo[2], name: 'Áo Polo', color: 'Xanh dương', material: 'Cotton pique', brand: 'Tommy Hilfiger' },
    { img: IMG.hoodie[0], name: 'Áo Hoodie', color: 'Xám', material: 'Cotton fleece', brand: 'Champion' },
    { img: IMG.hoodie[1], name: 'Áo Sweater', color: 'Trắng', material: 'Cotton fleece', brand: 'Uniqlo' },
    { img: IMG.hoodie[2], name: 'Áo Hoodie', color: 'Đen', material: 'Cotton fleece', brand: 'Nike' },
    { img: IMG.tee[1], name: 'Áo Thun Oversize', color: 'Đen', material: 'Cotton', brand: 'Cửu Thiên Label' },
    { img: IMG.tee[5], name: 'Áo Thun Relaxed', color: 'Trắng', material: 'Cotton', brand: 'H&M' },
    { img: IMG.jacket[0], name: 'Áo Khoác Bomber', color: 'Nâu', material: 'Poly', brand: "Levi's" },
    { img: IMG.jacket[1], name: 'Áo Khoác Da', color: 'Đen', material: 'Da', brand: 'Zara' }
  ];

  AO_ITEMS.forEach((item, i) => {
    add({
      name: `${item.name} ${item.brand} – ${item.color}`,
      brand: item.brand,
      cats: BRANDS[item.brand].auth ? ['ao', 'brand'] : ['ao'],
      condition: CONDITIONS[(i * 2 + 3) % CONDITIONS.length],
      sizes: AO_SIZES[i % AO_SIZES.length],
      color: item.color,
      material: item.material,
      img: item.img
    });
  });

  window.PRODUCTS = products;
  window.IMG = IMG;
  window.CATEGORY_LABELS = CATEGORY_LABELS;
})();
