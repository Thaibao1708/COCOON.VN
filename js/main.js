const initOffersAutoplay = () => {
  const track = document.querySelector('.offers__track');
  if (!track) return;

  const cards = Array.from(track.children);
  if (cards.length < 2) return;

  const INTERVAL = 5000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer = null;
  let paused = false;

  const spacer = document.createElement('div');
  spacer.setAttribute('aria-hidden', 'true');
  track.append(spacer);

  const updateEndSpace = () => {
    const lastCard = cards[cards.length - 1];
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const space = Math.max(0, track.clientWidth - lastCard.offsetWidth - gap);
    spacer.style.flex = `0 0 ${space}px`;
    spacer.hidden = space === 0;
  };

  const cardOffset = (card) => card.offsetLeft - cards[0].offsetLeft;

  const currentIndex = () => {
    const scroll = track.scrollLeft;
    let nearest = 0;
    cards.forEach((card, i) => {
      if (Math.abs(cardOffset(card) - scroll) < Math.abs(cardOffset(cards[nearest]) - scroll)) {
        nearest = i;
      }
    });
    return nearest;
  };

  const next = () => {
    const index = (currentIndex() + 1) % cards.length;
    track.scrollTo({ left: cardOffset(cards[index]), behavior: 'smooth' });
  };

  const stop = () => {
    clearInterval(timer);
    timer = null;
  };

  const start = () => {
    stop();
    if (paused || reduceMotion.matches || document.hidden) return;
    timer = setInterval(next, INTERVAL);
  };

  const pause = () => {
    paused = true;
    stop();
  };

  const resume = () => {
    paused = false;
    start();
  };

  cards.forEach((card) => {
    const actions = card.querySelector('.offer-card__actions');
    actions.addEventListener('mouseenter', pause);
    actions.addEventListener('mouseleave', resume);
  });
  track.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible')) pause();
  });
  track.addEventListener('focusout', resume);
  track.addEventListener('touchstart', pause, { passive: true });
  track.addEventListener('touchend', resume);
  document.addEventListener('visibilitychange', start);
  reduceMotion.addEventListener('change', start);
  window.addEventListener('resize', updateEndSpace);

  updateEndSpace();
  start();
};

initOffersAutoplay();

const initScrollProgress = () => {
  const track = document.querySelector('.new-products__track');
  const bar = document.querySelector('.new-products__progress-bar');
  if (!track || !bar) return;

  const update = () => {
    const { scrollLeft, scrollWidth, clientWidth } = track;
    const ratio = scrollWidth > 0 ? Math.min(1, clientWidth / scrollWidth) : 1;
    bar.style.width = `${ratio * 100}%`;
    bar.style.transform = `translateX(${(scrollLeft / clientWidth) * 100}%)`;
  };

  let startX = 0;
  let startScroll = 0;
  let dragging = false;
  let moved = false;

  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startScroll = track.scrollLeft;
  });

  window.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const delta = event.clientX - startX;
    if (!moved && Math.abs(delta) > 5) {
      moved = true;
      track.style.scrollSnapType = 'none';
      track.style.cursor = 'grabbing';
    }
    if (moved) track.scrollLeft = startScroll - delta;
  });

  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    if (!moved) return;
    const left = track.scrollLeft;
    track.style.scrollSnapType = '';
    track.style.cursor = '';
    track.scrollLeft = left;
    const cards = Array.from(track.children);
    const nearest = cards.reduce((best, card) => (
      Math.abs(card.offsetLeft - cards[0].offsetLeft - left) < Math.abs(best.offsetLeft - cards[0].offsetLeft - left) ? card : best
    ), cards[0]);
    track.scrollTo({ left: nearest.offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
  });

  track.addEventListener('click', (event) => {
    if (moved) {
      event.preventDefault();
      event.stopPropagation();
      moved = false;
    }
  }, true);

  track.addEventListener('dragstart', (event) => event.preventDefault());
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
};

initScrollProgress();

const initFilterChips = () => {
  const chips = document.querySelector('.plp-filters__chips');
  const clear = document.querySelector('.plp-filters__clear');
  const divider = document.querySelector('.plp-filters__divider');
  if (!chips || !clear) return;

  const sync = () => {
    const empty = chips.children.length === 0;
    chips.hidden = empty;
    clear.hidden = empty;
    if (divider) divider.hidden = empty;
  };

  chips.addEventListener('click', (event) => {
    const chip = event.target.closest('.filter-chip');
    if (!chip) return;
    chip.closest('li').remove();
    sync();
  });

  clear.addEventListener('click', () => {
    chips.replaceChildren();
    sync();
  });

  sync();
};

initFilterChips();

const initLoadMore = () => {
  const list = document.querySelector('.plp-grid__list');
  const button = document.querySelector('.plp-grid__more-btn');
  if (!list || !button) return;

  button.addEventListener('click', () => {
    list.classList.add('plp-grid__list--expanded');
  });
};

initLoadMore();

const formatPrice = (value) => `${value.toLocaleString('vi-VN')}đ`;

const initQuantity = () => {
  document.querySelectorAll('.qty').forEach((qty) => {
    const input = qty.querySelector('.qty__input');
    const buttons = qty.querySelectorAll('.qty__btn');
    if (!input) return;

    const min = Number(input.min) || 1;
    const max = Number(input.max) || 99;

    const set = (value) => {
      const next = Math.min(max, Math.max(min, Number.isNaN(value) ? min : value));
      input.value = next;
      buttons.forEach((button) => {
        const step = Number(button.dataset.qtyStep);
        button.disabled = (step < 0 && next <= min) || (step > 0 && next >= max);
      });
      input.dispatchEvent(new Event('qtychange', { bubbles: true }));
    };

    buttons.forEach((button) => {
      button.addEventListener('click', () => set(Number(input.value) + Number(button.dataset.qtyStep)));
    });

    input.addEventListener('change', () => set(parseInt(input.value, 10)));
    set(Number(input.value));
  });
};

initQuantity();

const initProductPurchase = () => {
  const variants = document.querySelector('.pdp-variants');
  if (!variants) return;

  const price = document.querySelector('[data-pdp-price]');
  const old = document.querySelector('[data-pdp-old-price]');
  const oldValue = document.querySelector('[data-pdp-old-value]');
  const total = document.querySelector('[data-pdp-total]');
  const qtyInput = document.querySelector('.pdp-buy__qty .qty__input');

  const update = () => {
    const selected = variants.querySelector('.pdp-variant__input:checked');
    if (!selected) return;
    const unit = Number(selected.dataset.price);
    const oldPrice = Number(selected.dataset.oldPrice);
    const quantity = qtyInput ? Number(qtyInput.value) : 1;

    price.textContent = formatPrice(unit);
    old.hidden = !oldPrice;
    if (oldPrice) oldValue.textContent = formatPrice(oldPrice);
    if (total) total.textContent = formatPrice(unit * quantity);
  };

  variants.addEventListener('change', update);
  if (qtyInput) qtyInput.addEventListener('qtychange', update);
  update();
};

initProductPurchase();

const initProductDetails = () => {
  const desktop = window.matchMedia('(min-width: 768px)');

  document.querySelectorAll('.pdp-details__trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (desktop.matches) return;
      const item = trigger.closest('.pdp-details__item');
      const open = item.classList.toggle('pdp-details__item--open');
      trigger.setAttribute('aria-expanded', String(open));
    });
  });
};

initProductDetails();

const initRestockNotify = () => {
  const form = document.querySelector('.pdp-notify');
  if (!form) return;

  const input = form.querySelector('.pdp-notify__input');
  const status = form.querySelector('.pdp-notify__status');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const valid = input.checkValidity();
    input.setAttribute('aria-invalid', String(!valid));
    status.classList.toggle('pdp-notify__status--error', !valid);

    if (!valid) {
      status.textContent = input.value ? 'Email chưa đúng định dạng, bạn kiểm tra lại giúp Cocoon nhé.' : 'Bạn hãy nhập email để nhận thông báo.';
      input.focus();
      return;
    }

    status.textContent = `Cocoon sẽ gửi thông báo tới ${input.value} khi sản phẩm có hàng trở lại.`;
    form.reset();
  });
};

initRestockNotify();
const FREE_SHIPPING = 299000;

const createCart = () => {
  const STORAGE_KEY = 'cocoon-cart';
  const MAX_QTY = 99;
  const SEED = [
    { id: 'Tinh chất bí đao N7|140ml', name: 'Tinh chất bí đao N7', variant: '140ml', price: 295000, qty: 1, image: 'assets/images/cart-winter-melon-serum-n7.jpg' },
    { id: 'Sữa chống nắng vô cơ Sen Hậu Giang|140ml', name: 'Sữa chống nắng vô cơ Sen Hậu Giang', variant: '140ml', price: 340000, qty: 2, image: 'assets/images/cart-lotus-sunscreen.jpg' },
    { id: 'Dầu gội bưởi không sulfate|5g', name: 'Dầu gội bưởi không sulfate', variant: '5g', price: 59000, qty: 1, image: 'assets/images/cart-pomelo-shampoo.jpg' },
  ];

  const load = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(saved)) return saved;
    } catch (error) {
      return SEED.map((item) => ({ ...item }));
    }
    return SEED.map((item) => ({ ...item }));
  };

  let items = load();
  const listeners = new Set();

  const commit = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      listeners.forEach((listener) => listener(items));
      return;
    }
    listeners.forEach((listener) => listener(items));
  };

  return {
    MAX_QTY,
    items: () => items,
    find: (id) => items.find((item) => item.id === id),
    subscribe: (listener) => {
      listeners.add(listener);
      listener(items);
    },
    add: (product) => {
      const id = `${product.name}|${product.variant}`;
      const existing = items.find((item) => item.id === id);
      if (existing) {
        existing.qty = Math.min(MAX_QTY, existing.qty + product.qty);
      } else {
        items = [{ id, ...product }, ...items];
      }
      commit();
    },
    setQty: (id, value) => {
      if (value < 1) {
        items = items.filter((item) => item.id !== id);
      } else {
        items = items.map((item) => (item.id === id ? { ...item, qty: Math.min(MAX_QTY, value) } : item));
      }
      commit();
    },
    remove: (id) => {
      items = items.filter((item) => item.id !== id);
      commit();
    },
    clear: () => {
      items = [];
      commit();
    },
    totals: () => ({
      quantity: items.reduce((sum, item) => sum + item.qty, 0),
      subtotal: items.reduce((sum, item) => sum + item.price * item.qty, 0),
    }),
  };
};

const cart = createCart();

const shippingMessage = (subtotal) => {
  const remaining = FREE_SHIPPING - subtotal;
  return remaining > 0 ? `Mua thêm ${formatPrice(remaining)} để được miễn phí vận chuyển` : 'Đơn hàng được miễn phí vận chuyển';
};

const syncList = (list, items, build, sync) => {
  const lines = new Map(Array.from(list.children).map((line) => [line.dataset.id, line]));

  lines.forEach((line, id) => {
    if (!items.some((item) => item.id === id)) line.remove();
  });

  items.forEach((item, index) => {
    const line = lines.get(item.id) || build(item);
    sync(line, item);
    if (list.children[index] !== line) list.insertBefore(line, list.children[index] || null);
  });
};

const bindQuantityList = (list, lineSelector, onFocusLost) => {
  const update = (line, value) => {
    const removing = value < 1;
    const hadFocus = line.contains(document.activeElement);
    cart.setQty(line.dataset.id, value);
    if (removing && hadFocus) onFocusLost();
  };

  list.addEventListener('click', (event) => {
    const step = event.target.closest('.qty__btn');
    if (!step) return;
    const line = step.closest(lineSelector);
    const item = cart.find(line.dataset.id);
    if (item) update(line, item.qty + Number(step.dataset.qtyStep));
  });

  list.addEventListener('change', (event) => {
    const input = event.target.closest('.qty__input');
    if (!input) return;
    const value = parseInt(input.value, 10);
    update(input.closest(lineSelector), Number.isNaN(value) ? 1 : Math.max(1, value));
  });
};

const syncQuantity = (line, item, removeAtOne) => {
  const [minus, plus] = line.querySelectorAll('.qty__btn');
  const input = line.querySelector('.qty__input');
  if (Number(input.value) !== item.qty) input.value = item.qty;
  input.setAttribute('aria-label', `Số lượng ${item.name}`);
  plus.setAttribute('aria-label', `Tăng số lượng ${item.name}`);
  plus.disabled = item.qty >= cart.MAX_QTY;
  if (removeAtOne) {
    minus.setAttribute('aria-label', item.qty > 1 ? `Giảm số lượng ${item.name}` : `Xóa ${item.name} khỏi giỏ hàng`);
  } else {
    minus.setAttribute('aria-label', `Giảm số lượng ${item.name}`);
    minus.disabled = item.qty <= 1;
  }
};

const initMiniCart = () => {
  const root = document.querySelector('[data-mini-cart]');
  if (!root) return;

  const panel = root.querySelector('.mini-cart__panel');
  const list = root.querySelector('[data-mini-cart-list]');
  const template = root.querySelector('[data-mini-cart-template]');
  const count = root.querySelector('[data-mini-cart-count]');
  const subtotal = root.querySelector('[data-mini-cart-subtotal]');
  const message = root.querySelector('[data-mini-cart-message]');
  const progress = root.querySelector('[data-mini-cart-progress]');
  const bar = root.querySelector('[data-mini-cart-bar]');
  const offer = root.querySelector('[data-mini-cart-offer]');
  const empty = root.querySelector('[data-mini-cart-empty]');
  const foot = root.querySelector('[data-mini-cart-foot]');
  let lastFocus = null;

  const build = (item) => {
    const line = template.content.firstElementChild.cloneNode(true);
    line.dataset.id = item.id;
    line.querySelector('.cart-line__img').src = item.image;
    line.querySelector('.cart-line__name').textContent = item.name;
    const variant = line.querySelector('.cart-line__variant');
    variant.textContent = item.variant;
    variant.hidden = !item.variant;
    return line;
  };

  const sync = (line, item) => {
    syncQuantity(line, item, true);
    line.querySelector('.cart-line__price').textContent = formatPrice(item.price * item.qty);
  };

  const render = (items) => {
    const { quantity, subtotal: total } = cart.totals();
    const ratio = Math.min(1, total / FREE_SHIPPING);
    const isEmpty = items.length === 0;

    syncList(list, items, build, sync);
    count.textContent = quantity;
    subtotal.textContent = formatPrice(total);
    message.textContent = shippingMessage(total);
    bar.style.transform = `scaleX(${ratio})`;
    progress.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    empty.hidden = !isEmpty;
    offer.hidden = isEmpty;
    foot.hidden = isEmpty;
  };

  const focusables = () => Array.from(panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])'))
    .filter((element) => !element.closest('[hidden]'));

  const open = (trigger) => {
    lastFocus = trigger || document.activeElement;
    root.classList.add('mini-cart--open');
    document.body.classList.add('scroll-lock');
    panel.focus();
  };

  const close = () => {
    if (!root.classList.contains('mini-cart--open')) return;
    root.classList.remove('mini-cart--open');
    document.body.classList.remove('scroll-lock');
    if (lastFocus) lastFocus.focus();
  };

  const parsePrice = (text) => Number(text.replace(/\D/g, '')) || 0;

  const fromCard = (card) => {
    const fullName = card.querySelector('.product-card__name').textContent.trim();
    const match = fullName.match(/^(.*?)\s+(\d+(?:[.,]\d+)?\s?(?:ml|g|l))$/i);
    return {
      name: match ? match[1] : fullName,
      variant: match ? match[2] : '',
      price: parsePrice(card.querySelector('.product-card__price').textContent),
      qty: 1,
      image: card.querySelector('.product-card__img').getAttribute('src'),
    };
  };

  const fromDetail = () => {
    const selected = document.querySelector('.pdp-variant__input:checked');
    const qtyInput = document.querySelector('.pdp-buy__qty .qty__input');
    return {
      name: document.querySelector('.pdp-info__title').textContent.trim(),
      variant: selected ? selected.value : '',
      price: selected ? Number(selected.dataset.price) : 0,
      qty: qtyInput ? Number(qtyInput.value) || 1 : 1,
      image: document.querySelector('.pdp-gallery__img').getAttribute('src'),
    };
  };

  const fromOrder = () => Array.from(document.querySelectorAll('[data-reorder-item]'), (item) => ({
    name: item.dataset.name,
    variant: item.dataset.variant,
    price: Number(item.dataset.price),
    qty: Number(item.dataset.qty),
    image: item.querySelector('img').getAttribute('src'),
  }));

  const add = (product, trigger) => {
    cart.add(product);
    open(trigger);
  };

  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-mini-cart-open]');
    if (opener) {
      open(opener);
      return;
    }

    const cardButton = event.target.closest('.product-card__cart');
    if (cardButton) {
      add(fromCard(cardButton.closest('.product-card')), cardButton);
      return;
    }

    const detailButton = event.target.closest('[data-cart-add]');
    if (detailButton) {
      add(fromDetail(), detailButton);
      return;
    }

    const addAllButton = event.target.closest('[data-cart-add-all]');
    if (addAllButton) {
      Array.from(document.querySelectorAll('[data-wishlist-list] .product-card'), fromCard).reverse().forEach((product) => cart.add(product));
      open(addAllButton);
      return;
    }

    const reorderButton = event.target.closest('[data-reorder]');
    if (reorderButton) {
      fromOrder().reverse().forEach((product) => cart.add(product));
      open(reorderButton);
    }
  });

  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-mini-cart-close]')) close();
  });

  bindQuantityList(list, '.cart-line', () => panel.focus());

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      close();
      return;
    }

    if (event.key !== 'Tab') return;
    const elements = focusables();
    if (elements.length === 0) {
      event.preventDefault();
      return;
    }
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  cart.subscribe(render);
};

initMiniCart();

const initCartPage = () => {
  const page = document.querySelector('[data-cart-page]');
  if (!page) return;

  const list = page.querySelector('[data-cart-list]');
  const template = page.querySelector('[data-cart-template]');
  const lines = page.querySelector('[data-cart-lines]');
  const empty = page.querySelector('[data-cart-empty]');
  const columns = page.querySelector('.cart__columns');
  const summary = page.querySelector('[data-cart-summary]');
  const subtotal = page.querySelector('[data-cart-subtotal]');
  const fee = page.querySelector('[data-cart-shipping-fee]');
  const total = page.querySelector('[data-cart-total]');
  const shipping = document.querySelector('[data-cart-shipping]');
  const message = document.querySelector('[data-cart-shipping-message]');
  const heading = document.querySelector('#cart-summary-title');

  const build = (item) => {
    const line = template.content.firstElementChild.cloneNode(true);
    line.dataset.id = item.id;
    line.querySelector('.cart-item__img').src = item.image;
    line.querySelector('.cart-item__name').textContent = item.name;
    line.querySelector('.cart-item__price').textContent = formatPrice(item.price);
    const variant = line.querySelector('.cart-item__variant');
    variant.textContent = item.variant;
    variant.hidden = !item.variant;
    line.querySelector('.cart-item__remove').setAttribute('aria-label', `Xóa ${item.name} khỏi giỏ hàng`);
    return line;
  };

  const sync = (line, item) => {
    syncQuantity(line, item, false);
    line.querySelector('.cart-item__total').textContent = formatPrice(item.price * item.qty);
  };

  const render = (items) => {
    const { subtotal: value } = cart.totals();
    const isEmpty = items.length === 0;
    const free = value >= FREE_SHIPPING;

    syncList(list, items, build, sync);
    lines.textContent = items.length;
    subtotal.textContent = formatPrice(value);
    fee.textContent = free ? 'Miễn phí' : 'Tính khi thanh toán';
    total.textContent = formatPrice(value);
    if (message) message.textContent = shippingMessage(value);
    empty.hidden = !isEmpty;
    columns.hidden = isEmpty;
    summary.hidden = isEmpty;
    if (shipping) shipping.hidden = isEmpty;
  };

  heading.setAttribute('tabindex', '-1');

  const focusAfterRemove = (line) => {
    const next = line.nextElementSibling || line.previousElementSibling;
    return next ? next.querySelector('.cart-item__remove') : page.querySelector('.cart__continue');
  };

  list.addEventListener('click', (event) => {
    const button = event.target.closest('.cart-item__remove');
    if (!button) return;
    const line = button.closest('.cart-item');
    const target = focusAfterRemove(line);
    cart.remove(line.dataset.id);
    target.focus();
  });

  bindQuantityList(list, '.cart-item', () => heading.focus());

  cart.subscribe(render);
};

initCartPage();

const initCoupon = () => {
  const form = document.querySelector('[data-coupon]');
  if (!form) return;

  const input = form.querySelector('.coupon__input');
  const status = form.querySelector('.coupon__status');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = input.value.trim();
    input.setAttribute('aria-invalid', 'true');
    status.classList.add('coupon__status--error');
    status.textContent = code ? `Mã "${code}" không hợp lệ hoặc đã hết hạn.` : 'Bạn hãy nhập mã giảm giá.';
    input.focus();
  });

  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  });
};

initCoupon();

const ORDER_KEY = 'cocoon-last-order';

const saveOrder = (order) => {
  try {
    sessionStorage.setItem(ORDER_KEY, JSON.stringify(order));
  } catch (error) {
    return false;
  }
  return true;
};

const loadOrder = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(ORDER_KEY));
    if (saved && Array.isArray(saved.items)) return saved;
  } catch (error) {
    return null;
  }
  return null;
};

const LOCATIONS = {
  'TP. Hồ Chí Minh': ['Phường Sài Gòn', 'Phường Bến Thành', 'Phường Tân Định', 'Phường Xuân Hòa', 'Phường Bàn Cờ', 'Phường Chợ Lớn', 'Phường Thủ Đức'],
  'Hà Nội': ['Phường Hoàn Kiếm', 'Phường Cửa Nam', 'Phường Ba Đình', 'Phường Ngọc Hà', 'Phường Đống Đa', 'Phường Cầu Giấy', 'Phường Tây Hồ'],
  'Đà Nẵng': ['Phường Hải Châu', 'Phường Hòa Cường', 'Phường Thanh Khê', 'Phường Sơn Trà', 'Phường Ngũ Hành Sơn'],
  'Cần Thơ': ['Phường Ninh Kiều', 'Phường Cái Khế', 'Phường Tân An', 'Phường Bình Thủy', 'Phường Cái Răng'],
  'Hải Phòng': ['Phường Hồng Bàng', 'Phường Lê Chân', 'Phường Ngô Quyền', 'Phường Hải An', 'Phường Kiến An'],
  'Khánh Hòa': ['Phường Nha Trang', 'Phường Bắc Nha Trang', 'Phường Tây Nha Trang', 'Phường Cam Ranh'],
  'Lâm Đồng': ['Phường Xuân Hương - Đà Lạt', 'Phường Cam Ly - Đà Lạt', 'Phường Lâm Viên - Đà Lạt', 'Phường Bảo Lộc 1'],
};

const fillOptions = (select, values) => {
  select.length = 1;
  values.forEach((name) => select.add(new Option(name, name)));
};

const initCheckout = () => {
  const page = document.querySelector('[data-checkout]');
  if (!page) return;

  const SHIPPING_FEES = { standard: 20000, express: 30000 };

  const form = page.querySelector('[data-checkout-form]');
  const list = page.querySelector('[data-order-list]');
  const template = page.querySelector('[data-order-template]');
  const subtotal = page.querySelector('[data-order-subtotal]');
  const shippingValue = page.querySelector('[data-order-shipping]');
  const total = page.querySelector('[data-order-total]');
  const province = page.querySelector('[data-checkout-province]');
  const ward = page.querySelector('[data-checkout-ward]');
  const standardFee = page.querySelector('[data-checkout-fee="standard"]');

  const feeFor = (method, value) => (method === 'standard' && value >= FREE_SHIPPING ? 0 : SHIPPING_FEES[method]);
  const feeLabel = (fee) => (fee === 0 ? 'Miễn phí' : formatPrice(fee));

  const build = (item) => {
    const line = template.content.firstElementChild.cloneNode(true);
    line.dataset.id = item.id;
    line.querySelector('.order-item__img').src = item.image;
    line.querySelector('.order-item__name').textContent = item.name;
    const variant = line.querySelector('.order-item__variant');
    variant.textContent = item.variant;
    variant.hidden = !item.variant;
    return line;
  };

  const sync = (line, item) => {
    line.querySelector('.order-item__qty').textContent = `Số lượng ${item.qty}`;
    line.querySelector('.order-item__price').textContent = formatPrice(item.price * item.qty);
  };

  let placing = false;

  const render = (items) => {
    if (placing) return;
    if (items.length === 0) {
      window.location.replace('cart.html');
      return;
    }

    const { subtotal: value } = cart.totals();
    const method = form.elements.shipping.value;
    const fee = feeFor(method, value);
    const standard = feeFor('standard', value);

    syncList(list, items, build, sync);
    subtotal.textContent = formatPrice(value);
    shippingValue.textContent = feeLabel(fee);
    shippingValue.classList.toggle('order-summary__value--free', fee === 0);
    standardFee.textContent = feeLabel(standard);
    standardFee.classList.toggle('checkout-option__fee--free', standard === 0);
    total.textContent = formatPrice(value + fee);
  };

  fillOptions(province, Object.keys(LOCATIONS));

  province.addEventListener('change', () => {
    fillOptions(ward, LOCATIONS[province.value] || []);
    ward.disabled = !province.value;
  });

  const PAYMENT_LABELS = {
    cod: 'COD - Khi nhận hàng',
    'bank-transfer': 'Chuyển khoản ngân hàng (QR)',
    'e-wallet': 'Ví điện tử',
    card: 'Thẻ ATM / Visa / Mastercard',
  };

  const placeOrder = () => {
    const value = (name) => form.elements[name].value.trim();
    const { subtotal: amount } = cart.totals();
    const method = form.elements.shipping.value;
    const payment = form.elements.payment.value;
    const now = new Date();
    const stamp = [now.getFullYear() % 100, now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('');
    const serial = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    saveOrder({
      id: `CC-${stamp}-${serial}`,
      name: value('name'),
      phone: value('phone'),
      email: value('email'),
      address: `${value('street')}, ${value('ward')}, ${value('province')}`,
      payment: PAYMENT_LABELS[payment],
      method: payment,
      shipping: method,
      items: cart.items(),
      total: amount + feeFor(method, amount),
      placedAt: Date.now(),
    });
    placing = true;
    cart.clear();
    window.location.href = payment === 'bank-transfer' ? form.dataset.transferUrl : form.dataset.successUrl;
  };

  const rules = {
    name: (value) => (value ? '' : 'Bạn hãy nhập họ và tên người nhận.'),
    phone: (value) => {
      if (!value) return 'Bạn hãy nhập số điện thoại.';
      return /^(0|\+84)\d{9}$/.test(value.replace(/[\s.-]/g, '')) ? '' : 'Số điện thoại chưa đúng, ví dụ 0912345678.';
    },
    email: (value) => {
      if (!value) return 'Bạn hãy nhập email để nhận xác nhận đơn hàng.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Email chưa đúng định dạng, ví dụ ten@email.com.';
    },
    province: (value) => (value ? '' : 'Bạn hãy chọn tỉnh / thành phố.'),
    ward: (value) => (value ? '' : 'Bạn hãy chọn phường / xã.'),
    street: (value) => (value ? '' : 'Bạn hãy nhập số nhà, tên đường.'),
  };

  const showError = (field, message) => {
    const error = page.querySelector(`#${field.getAttribute('aria-describedby')}`);
    error.textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  };

  const check = (field) => {
    const message = rules[field.name](field.value.trim());
    showError(field, message);
    return message === '';
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalid = Object.keys(rules).map((name) => form.elements[name]).filter((field) => !check(field));
    if (invalid.length > 0) {
      invalid[0].focus();
      return;
    }
    placeOrder();
  });

  form.addEventListener('input', (event) => {
    const field = event.target;
    if (rules[field.name] && field.hasAttribute('aria-invalid')) check(field);
  });

  form.addEventListener('change', (event) => {
    const field = event.target;
    if (field.name === 'province' && ward.hasAttribute('aria-invalid')) showError(ward, '');
    if (rules[field.name] && field.hasAttribute('aria-invalid')) check(field);
    if (field.name === 'shipping') render(cart.items());
  });

  cart.subscribe(render);
};

initCheckout();

const initOrderConfirmation = () => {
  const page = document.querySelector('[data-order-done]');
  if (!page) return;

  const DAY = 24 * 60 * 60 * 1000;
  const DEMO = {
    name: 'Nguyễn Minh Anh',
    phone: '0901234567',
    email: 'minhanh@email.com',
    address: '12 Nguyễn Huệ, Phường Sài Gòn, TP. Hồ Chí Minh',
    payment: 'COD - Khi nhận hàng',
    shipping: 'standard',
    items: [
      { id: 'n7', name: 'Tinh chất bí đao N7', variant: '140ml', price: 295000, qty: 1, image: 'assets/images/cart-winter-melon-serum-n7.jpg' },
      { id: 'sunscreen', name: 'Sữa chống nắng vô cơ Sen Hậu Giang', variant: '140ml', price: 340000, qty: 2, image: 'assets/images/cart-lotus-sunscreen.jpg' },
      { id: 'shampoo', name: 'Dầu gội bưởi không sulfate', variant: '5g', price: 59000, qty: 1, image: 'assets/images/cart-pomelo-shampoo.jpg' },
    ],
    total: 1034000,
    placedAt: Date.now(),
  };

  const order = loadOrder() || DEMO;
  const template = page.querySelector('[data-order-item-template]');
  const list = page.querySelector('[data-order-items]');
  const set = (selector, text) => {
    page.querySelector(selector).textContent = text;
  };

  const pad = (number) => String(number).padStart(2, '0');
  const day = (offset) => new Date(order.placedAt + offset * DAY);
  const short = (date) => `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
  const range = (from, to) => (from.getMonth() === to.getMonth() ? `${from.getDate()}–${short(to)}` : `${short(from)}–${short(to)}`);
  const express = order.shipping === 'express';

  set('[data-order-title]', `Cảm ơn bạn, ${order.name}`);
  set('[data-order-desc]', `Cocoon đang chuẩn bị gói hàng cho bạn. Email xác nhận đã được gửi tới ${order.email}.`);
  set('[data-order-step="placed"]', short(day(0)));
  set('[data-order-step="packed"]', short(day(express ? 0 : 1)));
  set('[data-order-step="shipped"]', short(day(express ? 1 : 2)));
  set('[data-order-step="delivered"]', express ? range(day(1), day(2)) : range(day(2), day(4)));
  set('[data-order-recipient]', `${order.name}  –  ${order.phone}`);
  set('[data-order-address]', order.address);
  set('[data-order-payment]', order.payment);
  set('[data-order-amount]', formatPrice(order.total));

  order.items.forEach((item) => {
    const line = template.content.firstElementChild.cloneNode(true);
    line.querySelector('.order-line__img').src = item.image;
    line.querySelector('.order-line__name').textContent = item.name;
    const variant = line.querySelector('.order-line__variant');
    variant.textContent = item.variant;
    variant.hidden = !item.variant;
    line.querySelector('.order-line__qty').textContent = `Số lượng ${item.qty}`;
    line.querySelector('.order-line__price').textContent = formatPrice(item.price * item.qty);
    list.append(line);
  });
};

initOrderConfirmation();

const copyText = async (value) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const field = document.createElement('textarea');
  field.value = value;
  field.setAttribute('readonly', '');
  field.className = 'visually-hidden';
  document.body.append(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (!copied) throw new Error('copy failed');
};

const initCopy = () => {
  const status = document.querySelector('[data-copy-status]');
  const buttons = document.querySelectorAll('[data-copy]');
  if (!status || buttons.length === 0) return;

  buttons.forEach((button) => {
    const label = button.querySelector('[data-copy-text]');
    const original = label ? label.textContent : '';
    const icon = button.querySelector('[data-copy-icon]');
    const iconSrc = icon ? icon.getAttribute('src') : '';
    let timer = null;

    button.addEventListener('click', async () => {
      const value = button.dataset.copy;
      const name = button.dataset.copyName || value;
      try {
        await copyText(value);
        status.textContent = `Đã sao chép ${name}`;
        if (label) label.textContent = 'Đã sao chép';
        if (icon) icon.src = icon.dataset.copiedSrc;
      } catch (error) {
        status.textContent = `Không sao chép được, ${name} là ${value}`;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        status.textContent = '';
        if (label) label.textContent = original;
        if (icon) icon.src = iconSrc;
      }, 2000);
    });
  });
};

const initTransfer = () => {
  const page = document.querySelector('[data-transfer]');
  if (!page) return;

  const WINDOW = 15 * 60 * 1000;
  const order = loadOrder() || { id: 'CC-241205-0131', total: 1034000, placedAt: Date.now() };
  const content = order.id.replace(/-/g, '').replace(/^(\w{8})/, '$1 ');
  const deadline = order.placedAt + WINDOW;
  const timer = page.querySelector('[data-transfer-timer]');
  const countdown = page.querySelector('[data-transfer-countdown]');

  page.querySelector('[data-transfer-order]').textContent = `Đơn hàng #${order.id}`;
  page.querySelector('[data-transfer-amount]').textContent = formatPrice(order.total);
  page.querySelector('[data-transfer-content]').textContent = content;
  page.querySelector('[data-transfer-copy-content]').dataset.copy = content.replace(' ', '');

  const tick = () => {
    const left = Math.max(0, deadline - Date.now());
    if (left === 0) {
      countdown.textContent = 'Mã QR đã hết hạn, vui lòng đặt lại đơn';
      timer.classList.add('transfer-qr__timer--expired');
      return;
    }
    const seconds = Math.ceil(left / 1000);
    countdown.textContent = `Còn ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} để hoàn tất`;
    setTimeout(tick, 1000 - (left % 1000));
  };

  tick();
};

initTransfer();
initCopy();

const initPasswordToggles = () => {
  document.querySelectorAll('[data-password-toggle]').forEach((toggle) => {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(show));
      toggle.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
  });
};

initPasswordToggles();

const initAuthTabs = () => {
  const page = document.querySelector('[data-auth]');
  if (!page) return;

  const tabs = Array.from(page.querySelectorAll('[data-auth-tab]'));
  const forms = Array.from(page.querySelectorAll('[data-auth-tab-panel]'));

  const select = (name, focus) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.authTab === name;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    forms.forEach((form) => {
      form.hidden = form.dataset.authTabPanel !== name;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      select(tab.dataset.authTab, false);
      const url = new URL(window.location.href);
      url.hash = tab.dataset.authTab === 'register' ? 'register' : '';
      window.history.replaceState(null, '', url);
    });
    tab.addEventListener('keydown', (event) => {
      const keys = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index };
      if (!(event.key in keys)) return;
      event.preventDefault();
      const next = tabs[(index + keys[event.key] + tabs.length) % tabs.length];
      select(next.dataset.authTab, true);
    });
  });

  select(window.location.hash === '#register' ? 'register' : 'login', false);
};

const authHandlers = {};

const PASSWORD_RULES = {
  length: (value) => value.length >= 8,
  case: (value) => /[a-z]/.test(value) && /[A-Z]/.test(value),
  digit: (value) => /\d/.test(value),
  special: (value) => /[^A-Za-z0-9\s]/.test(value),
};

const initAuth = () => {
  const forms = Array.from(document.querySelectorAll('[data-auth-form]'));
  if (forms.length === 0) return;

  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const rules = {
    name: (field) => (field.value.trim() ? '' : 'Bạn hãy nhập họ và tên.'),
    email: (field) => {
      const value = field.value.trim();
      if (!value) return 'Bạn hãy nhập email.';
      return EMAIL.test(value) ? '' : 'Email chưa đúng định dạng, ví dụ ten@email.com.';
    },
    password: (field) => {
      if (!field.value) return 'Bạn hãy nhập mật khẩu.';
      return field.value.length >= (Number(field.getAttribute('minlength')) || 1) ? '' : `Mật khẩu cần tối thiểu ${field.getAttribute('minlength')} ký tự.`;
    },
    terms: (field) => (field.checked ? '' : 'Bạn cần đồng ý với điều khoản để tạo tài khoản.'),
    'current-password': (field) => (field.value ? '' : 'Bạn hãy nhập mật khẩu hiện tại.'),
    'new-password': (field) => {
      if (!field.value) return 'Bạn hãy nhập mật khẩu mới.';
      const current = field.form.elements['current-password'];
      if (current && current.value === field.value) return 'Mật khẩu mới cần khác mật khẩu hiện tại.';
      const passed = Object.values(PASSWORD_RULES).every((rule) => rule(field.value));
      return passed ? '' : 'Mật khẩu chưa đáp ứng đủ các điều kiện bên dưới.';
    },
    'confirm-password': (field) => {
      if (!field.value) return 'Bạn hãy nhập lại mật khẩu mới.';
      return field.value === field.form.elements['new-password'].value ? '' : 'Mật khẩu nhập lại chưa khớp.';
    },
  };

  const check = (field) => {
    const message = rules[field.name](field);
    const error = document.getElementById(field.getAttribute('aria-describedby'));
    error.textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return message === '';
  };

  forms.forEach((form) => {
    const fields = () => Array.from(form.elements).filter((field) => rules[field.name] && field.hasAttribute('aria-describedby'));

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const invalid = fields().filter((field) => !check(field));
      if (invalid.length > 0) {
        invalid[0].focus();
        return;
      }
      const handler = authHandlers[form.dataset.authForm];
      if (handler) handler(form);
      else window.location.href = form.getAttribute('action');
    });

    form.addEventListener('input', () => {
      fields().filter((field) => field.hasAttribute('aria-invalid')).forEach(check);
    });

    form.addEventListener('change', (event) => {
      if (event.target.type === 'checkbox' && rules[event.target.name] && event.target.hasAttribute('aria-invalid')) check(event.target);
    });
  });
};

const initRecover = () => {
  const page = document.querySelector('[data-recover]');
  if (!page) return;

  const COOLDOWN = 45;
  const formStep = page.querySelector('[data-recover-step="form"]');
  const sentStep = page.querySelector('[data-recover-step="sent"]');
  const resend = page.querySelector('[data-recover-resend]');
  const status = page.querySelector('[data-recover-status]');
  let timer;

  const startCooldown = () => {
    let left = COOLDOWN;
    resend.disabled = true;
    clearInterval(timer);
    const render = () => {
      resend.textContent = `Gửi lại sau 00:${String(left).padStart(2, '0')}`;
    };
    render();
    timer = setInterval(() => {
      left -= 1;
      if (left > 0) {
        render();
        return;
      }
      clearInterval(timer);
      resend.disabled = false;
      resend.textContent = 'Gửi lại';
    }, 1000);
  };

  authHandlers.forgot = (form) => {
    page.querySelector('[data-recover-email]').textContent = form.elements.email.value.trim();
    formStep.hidden = true;
    sentStep.hidden = false;
    page.querySelector('[data-recover-heading]').focus();
    startCooldown();
  };

  resend.addEventListener('click', () => {
    status.textContent = 'Đã gửi lại email đặt lại mật khẩu.';
    startCooldown();
    resend.focus();
    setTimeout(() => {
      status.textContent = '';
    }, 3000);
  });
};

const bindPasswordRules = (scope) => {
  const password = scope.querySelector('#new-password');
  const items = Array.from(scope.querySelectorAll('[data-password-rule]'));

  const update = () => {
    items.forEach((item) => {
      const met = PASSWORD_RULES[item.dataset.passwordRule](password.value);
      item.classList.toggle('password-rules__item--met', met);
      item.querySelector('[data-password-rule-state]').textContent = met ? ': đã đạt' : ': chưa đạt';
    });
  };

  password.addEventListener('input', update);
  update();
  return update;
};

const initReset = () => {
  const page = document.querySelector('[data-reset]');
  if (!page) return;

  bindPasswordRules(page);

  authHandlers.reset = () => {
    page.querySelector('[data-reset-step="form"]').hidden = true;
    page.querySelector('[data-reset-step="done"]').hidden = false;
    page.querySelector('[data-reset-heading]').focus();
  };
};

const initChangePassword = () => {
  const page = document.querySelector('[data-password-page]');
  if (!page) return;

  const form = page.querySelector('[data-auth-form="change"]');
  const status = page.querySelector('[data-password-status]');
  const updateRules = bindPasswordRules(page);
  let timer;

  const clear = () => {
    Array.from(form.querySelectorAll('.form-field__input')).forEach((field) => showFieldError(field, ''));
    form.querySelectorAll('[data-password-toggle][aria-pressed="true"]').forEach((toggle) => toggle.click());
    updateRules();
  };

  form.addEventListener('reset', () => {
    status.textContent = '';
    setTimeout(clear);
  });

  authHandlers.change = () => {
    form.reset();
    setTimeout(() => {
      status.textContent = 'Đã cập nhật mật khẩu.';
      clearTimeout(timer);
      timer = setTimeout(() => {
        status.textContent = '';
      }, 3000);
    });
  };
};

initAuthTabs();
initRecover();
initReset();
initAuth();

const PROFILE_KEY = 'cocoon-profile';
const ADDRESS_KEY = 'cocoon-addresses';
const PHONE = /^(0|\+84)\d{9}$/;

const readStore = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
};

const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
};

const showFieldError = (field, message) => {
  const error = document.getElementById(field.getAttribute('aria-describedby'));
  if (error) error.textContent = message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
  return message === '';
};

const validateFields = (fields, rules) => {
  const invalid = fields.filter((field) => !showFieldError(field, rules[field.name](field.value.trim())));
  if (invalid.length > 0) invalid[0].focus();
  return invalid.length === 0;
};

const isValidBirthday = (value) => {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;
  const [, day, month, year] = match.map(Number);
  const date = new Date(year, month - 1, day);
  return date.getDate() === day && date.getMonth() === month - 1 && date <= new Date() && year >= 1900;
};

const initAccount = () => {
  const page = document.querySelector('[data-account]');
  if (!page) return;

  const form = page.querySelector('[data-profile-form]');
  const status = page.querySelector('[data-profile-status]');
  const nameLabel = page.querySelector('[data-account-name]');
  const PROFILE_FIELDS = ['name', 'phone', 'birthday', 'gender', 'skin'];
  let statusTimer;

  const announce = (message) => {
    status.textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      status.textContent = '';
    }, 3000);
  };

  const fillProfile = (profile) => {
    PROFILE_FIELDS.forEach((key) => {
      if (profile[key] !== undefined) form.elements[key].value = profile[key];
    });
    nameLabel.textContent = form.elements.name.value;
  };

  const profileRules = {
    name: (value) => (value ? '' : 'Bạn hãy nhập họ và tên.'),
    phone: (value) => {
      if (!value) return 'Bạn hãy nhập số điện thoại.';
      return PHONE.test(value.replace(/[\s.]/g, '')) ? '' : 'Số điện thoại chưa đúng, ví dụ 0768 686 868.';
    },
    birthday: (value) => (!value || isValidBirthday(value) ? '' : 'Ngày sinh chưa đúng, ví dụ 12/08/1996.'),
  };
  const profileFields = Object.keys(profileRules).map((key) => form.elements[key]);

  fillProfile(readStore(PROFILE_KEY, {}));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateFields(profileFields, profileRules)) return;
    const profile = Object.fromEntries(PROFILE_FIELDS.map((key) => [key, form.elements[key].value.trim()]));
    writeStore(PROFILE_KEY, profile);
    nameLabel.textContent = profile.name;
    announce('Đã lưu thay đổi.');
  });

  form.addEventListener('reset', () => {
    setTimeout(() => {
      fillProfile(readStore(PROFILE_KEY, {}));
      profileFields.forEach((field) => showFieldError(field, ''));
      announce('Đã hủy các thay đổi chưa lưu.');
    });
  });

  form.addEventListener('input', (event) => {
    const field = event.target;
    if (profileRules[field.name] && field.hasAttribute('aria-invalid')) {
      showFieldError(field, profileRules[field.name](field.value.trim()));
    }
  });

  const list = page.querySelector('[data-address-list]');
  const template = page.querySelector('[data-address-template]');
  const dialog = document.querySelector('[data-address-dialog]');
  const dialogForm = dialog.querySelector('[data-address-form]');
  const dialogTitle = dialog.querySelector('[data-address-dialog-title]');
  const province = dialogForm.elements.province;
  const ward = dialogForm.elements.ward;
  let editingId = null;

  let addresses = readStore(ADDRESS_KEY, [
    { id: 'home', label: 'Nhà riêng', name: 'Trần Thái Bảo', phone: '0768 686 868', province: 'TP. Hồ Chí Minh', ward: 'Phường Sài Gòn', street: '12 Nguyễn Huệ', isDefault: true },
    { id: 'office', label: 'Văn phòng', name: 'Trần Thái Bảo', phone: '0768 686 868', province: 'TP. Hồ Chí Minh', ward: 'Phường Bến Thành', street: '45 Lê Lợi', isDefault: false },
  ]);

  const save = () => writeStore(ADDRESS_KEY, addresses);

  const render = () => {
    list.replaceChildren(...addresses.map((address) => {
      const card = template.content.firstElementChild.cloneNode(true);
      card.dataset.id = address.id;
      card.classList.toggle('address-card--default', address.isDefault);
      card.querySelector('[data-address-label]').textContent = address.label;
      card.querySelector('[data-address-badge]').hidden = !address.isDefault;
      card.querySelector('[data-address-contact]').textContent = `${address.name}  –  ${address.phone}`;
      card.querySelector('[data-address-text]').textContent = `${address.street}, ${address.ward}, ${address.province}, Việt Nam.`;
      card.querySelector('[data-address-action="default"]').hidden = address.isDefault;
      card.querySelectorAll('[data-address-action]').forEach((button) => {
        button.setAttribute('aria-label', `${button.textContent} địa chỉ ${address.label}`);
      });
      return card;
    }));
  };

  const setDefault = (id) => {
    addresses = addresses.map((address) => ({ ...address, isDefault: address.id === id }));
  };

  fillOptions(province, Object.keys(LOCATIONS));

  const syncWards = (value = '') => {
    fillOptions(ward, LOCATIONS[province.value] || []);
    ward.disabled = !province.value;
    ward.value = value;
  };

  province.addEventListener('change', () => syncWards());

  const addressRules = {
    name: (value) => (value ? '' : 'Bạn hãy nhập họ và tên.'),
    phone: (value) => {
      if (!value) return 'Bạn hãy nhập số điện thoại.';
      return PHONE.test(value.replace(/[\s.]/g, '')) ? '' : 'Số điện thoại chưa đúng, ví dụ 0768 686 868.';
    },
    province: (value) => (value ? '' : 'Bạn hãy chọn tỉnh / thành phố.'),
    ward: (value) => (value ? '' : 'Bạn hãy chọn phường / xã.'),
    street: (value) => (value ? '' : 'Bạn hãy nhập số nhà, tên đường.'),
  };
  const addressFields = Object.keys(addressRules).map((key) => dialogForm.elements[key]);

  const openDialog = (address) => {
    editingId = address ? address.id : null;
    dialogTitle.textContent = address ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới';
    dialogForm.reset();
    addressFields.forEach((field) => showFieldError(field, ''));
    const data = address || { name: form.elements.name.value, phone: form.elements.phone.value };
    ['name', 'phone', 'street'].forEach((key) => {
      dialogForm.elements[key].value = data[key] || '';
    });
    province.value = data.province || '';
    syncWards(data.ward || '');
    dialogForm.elements.isDefault.checked = address ? address.isDefault : addresses.length === 0;
    dialog.showModal();
  };

  page.querySelector('[data-address-add]').addEventListener('click', () => openDialog(null));

  dialog.querySelectorAll('[data-address-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialogForm.addEventListener('input', (event) => {
    const field = event.target;
    if (addressRules[field.name] && field.hasAttribute('aria-invalid')) {
      showFieldError(field, addressRules[field.name](field.value.trim()));
    }
  });

  dialogForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateFields(addressFields, addressRules)) return;
    const values = Object.fromEntries(addressFields.map((field) => [field.name, field.value.trim()]));
    const makeDefault = dialogForm.elements.isDefault.checked || addresses.length === 0;
    let id = editingId;
    if (id) {
      addresses = addresses.map((address) => (address.id === id ? { ...address, ...values } : address));
    } else {
      id = `address-${Date.now()}`;
      const label = addresses.length === 0 ? 'Nhà riêng' : `Địa chỉ ${addresses.length + 1}`;
      addresses = [...addresses, { id, label, ...values, isDefault: false }];
    }
    if (makeDefault) setDefault(id);
    save();
    render();
    dialog.close();
    announce(editingId ? 'Đã cập nhật địa chỉ.' : 'Đã thêm địa chỉ mới.');
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-address-action]');
    if (!button) return;
    const id = button.closest('[data-id]').dataset.id;
    const address = addresses.find((item) => item.id === id);
    const action = button.dataset.addressAction;

    if (action === 'edit') {
      openDialog(address);
      return;
    }
    if (action === 'default') {
      setDefault(id);
      announce(`Đã đặt ${address.label} làm địa chỉ mặc định.`);
    }
    if (action === 'delete') {
      if (!window.confirm(`Xóa địa chỉ ${address.label}?`)) return;
      addresses = addresses.filter((item) => item.id !== id);
      if (address.isDefault && addresses.length > 0) setDefault(addresses[0].id);
      announce(`Đã xóa địa chỉ ${address.label}.`);
    }
    save();
    render();
    const focusTarget = list.querySelector(`[data-id="${id}"] [data-address-action="edit"]`) || page.querySelector('[data-address-add]');
    focusTarget.focus();
  });

  render();
};

initAccount();

const RATING_LABELS = { 1: 'Tệ', 2: 'Chưa tốt', 3: 'Bình thường', 4: 'Khá', 5: 'Tốt' };

const fillAccountName = (page) => {
  const profile = readStore(PROFILE_KEY, null);
  if (profile && profile.name) page.querySelector('[data-account-name]').textContent = profile.name;
};

const initOrders = () => {
  const page = document.querySelector('[data-orders]');
  if (!page) return;

  fillAccountName(page);

  const filters = [...page.querySelectorAll('[data-order-filter]')];
  const orders = [...page.querySelectorAll('[data-order-status]')];

  filters.forEach((filter) => {
    filter.addEventListener('click', () => {
      const status = filter.dataset.orderFilter;
      filters.forEach((item) => item.setAttribute('aria-pressed', String(item === filter)));
      orders.forEach((order) => {
        order.hidden = status !== 'all' && order.dataset.orderStatus !== status;
      });
    });
  });

  const dialog = document.querySelector('[data-review-dialog]');
  const thanks = document.querySelector('[data-thanks-dialog]');
  const form = dialog.querySelector('[data-review-form]');
  const ratingText = form.querySelector('[data-review-rating-text]');
  const stars = [...form.querySelectorAll('input[name="rating"]')];
  const photos = [...form.querySelectorAll('.review-photo')];
  let trigger;

  const paintStars = () => {
    const rating = Number(form.elements.rating.value);
    stars.forEach((star) => star.parentElement.classList.toggle('review-stars__item--off', Number(star.value) > rating));
    ratingText.textContent = RATING_LABELS[rating];
  };

  const showPhoto = (slot, file) => {
    const preview = slot.querySelector('.review-photo__preview');
    if (preview.src) URL.revokeObjectURL(preview.src);
    if (file) preview.src = URL.createObjectURL(file);
    else preview.removeAttribute('src');
    preview.hidden = !file;
  };

  form.addEventListener('change', (event) => {
    if (event.target.name === 'rating') paintStars();
    if (event.target.type === 'file') showPhoto(event.target.parentElement, event.target.files[0]);
  });

  page.addEventListener('click', (event) => {
    const button = event.target.closest('[data-review-open]');
    if (!button) return;
    trigger = button;
    form.reset();
    photos.forEach((slot) => showPhoto(slot));
    paintStars();
    const { reviewName, reviewSize, reviewCode, reviewImage } = button.dataset;
    form.querySelector('[data-review-product-name]').textContent = reviewName;
    form.querySelector('[data-review-product-size]').textContent = reviewSize;
    form.querySelector('[data-review-product-code]').textContent = `#${reviewCode}`;
    form.querySelector('[data-review-product-image]').src = reviewImage;
    dialog.showModal();
  });

  dialog.querySelectorAll('[data-review-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    dialog.close();
    trigger.textContent = 'Đã đánh giá';
    trigger.disabled = true;
    thanks.showModal();
  });

  thanks.querySelector('[data-thanks-close]').addEventListener('click', () => thanks.close());

  thanks.addEventListener('close', () => {
    trigger.closest('[data-order-status]').querySelector('.order-card__detail').focus();
  });
};

initOrders();

const initOrderDetail = () => {
  const page = document.querySelector('[data-order-detail]');
  if (!page) return;

  fillAccountName(page);

  const dialog = document.querySelector('[data-cancel-dialog]');
  const openButton = page.querySelector('[data-cancel-open]');
  const status = page.querySelector('[data-detail-status]');

  openButton.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('[data-cancel-close]').addEventListener('click', () => dialog.close());

  dialog.querySelector('[data-cancel-confirm]').addEventListener('click', () => {
    status.textContent = 'Đã hủy';
    status.classList.replace('order-status--processing', 'order-status--cancelled');
    page.querySelector('[data-detail-track]').hidden = true;
    openButton.hidden = true;
    dialog.close();
    page.querySelector('[data-reorder]').focus();
  });
};

initOrderDetail();

initChangePassword();

const initPasswordPageName = () => {
  const page = document.querySelector('[data-password-page]');
  if (page) fillAccountName(page);
};

initPasswordPageName();

const initWishlist = () => {
  const page = document.querySelector('[data-wishlist]');
  if (!page) return;

  fillAccountName(page);

  const list = page.querySelector('[data-wishlist-list]');
  const count = page.querySelector('[data-wishlist-count]');
  const empty = page.querySelector('[data-wishlist-empty]');
  const addAll = page.querySelector('[data-cart-add-all]');

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-wishlist-remove]');
    if (!button) return;

    const item = button.closest('li');
    const next = item.nextElementSibling || item.previousElementSibling;
    item.remove();

    const total = list.children.length;
    count.textContent = `Bạn đã lưu ${total} sản phẩm`;
    empty.hidden = total > 0;
    addAll.hidden = total === 0;
    if (next) next.querySelector('[data-wishlist-remove]').focus();
    else empty.querySelector('a').focus();
  });
};

initWishlist();

const QUIZ_KEY = 'cocoon-quiz';
const SKIN_KEY = 'cocoon-skin';

const SKIN_PROFILES = {
  combo: ['Da hỗn hợp thiên dầu', 'Vùng chữ T tiết dầu nhiều trong khi hai bên má dễ khô. Routine nên cân bằng dầu mà vẫn giữ ẩm, ưu tiên kết cấu nhẹ.', 'Tiết dầu nhiều', 'Hơi khô, thiếu ẩm', 'Làm sạch dịu, cấp ẩm nhẹ'],
  oily: ['Da dầu', 'Da tiết nhiều dầu ở cả trán, mũi và hai má. Routine nên làm sạch kỹ nhưng không làm khô da, ưu tiên kết cấu mỏng nhẹ.', 'Tiết dầu nhiều', 'Bóng dầu', 'Kiểm soát dầu, làm sạch sâu'],
  dry: ['Da khô thiếu ẩm', 'Da dễ căng và bong tróc nhẹ. Routine nên làm sạch dịu, cấp ẩm nhiều lớp và khóa ẩm sau cùng.', 'Ít dầu', 'Khô, bong tróc nhẹ', 'Cấp ẩm, phục hồi'],
  sensitive: ['Da nhạy cảm', 'Da dễ đỏ và châm chích. Routine nên tối giản, chọn công thức dịu nhẹ và thử trên một vùng nhỏ trước.', 'Dễ ửng đỏ', 'Dễ châm chích', 'Làm dịu, củng cố hàng rào da'],
  normal: ['Da thường', 'Da khá cân bằng và ít gặp vấn đề. Routine chỉ cần làm sạch, cấp ẩm và chống nắng đều đặn.', 'Cân bằng', 'Mềm, ít khô', 'Duy trì độ ẩm, chống nắng'],
};

const SENSITIVITY_LABELS = { low: 'Thấp', medium: 'Trung bình', high: 'Cao' };

const CONCERN_NEEDS = {
  acne: 'Dịu mụn & kiểm soát dầu',
  dull: 'Làm sáng & đều màu',
  dryness: 'Cấp ẩm & phục hồi',
  pores: 'Làm sạch lỗ chân lông',
  aging: 'Chống lão hóa',
  uv: 'Chống nắng hằng ngày',
};

const initQuiz = () => {
  const page = document.querySelector('[data-quiz]');
  if (!page) return;

  const form = page.querySelector('.quiz-form');
  const views = Array.from(page.querySelectorAll('[data-quiz-view]'));
  const steps = Array.from(form.querySelectorAll('[data-question]'));
  const bars = form.querySelectorAll('[data-quiz-bar]');
  const breadcrumb = page.querySelector('[data-quiz-breadcrumb]');
  const error = form.querySelector('[data-quiz-error]');
  const count = form.querySelector('[data-quiz-count]');
  const saved = page.querySelector('[data-quiz-saved]');
  const resultStep = steps.length + 1;

  let answers = {};
  try {
    answers = JSON.parse(sessionStorage.getItem(QUIZ_KEY)) || {};
  } catch (e) {
    answers = {};
  }

  const picked = (step) => answers[step.dataset.question] || [];

  const readStep = () => {
    if (location.hash === '#ket-qua') return resultStep;
    const match = location.hash.match(/^#cau-(\d)$/);
    return match ? Number(match[1]) : 0;
  };

  const hashFor = (step) => {
    if (step === 0) return '';
    return step === resultStep ? '#ket-qua' : `#cau-${step}`;
  };

  const goTo = (step) => {
    location.hash = hashFor(step);
  };

  const syncChoices = (step) => {
    const boxes = Array.from(step.querySelectorAll('input[type="checkbox"]'));
    const total = boxes.filter((box) => box.checked).length;
    boxes.forEach((box) => {
      box.disabled = !box.checked && total >= 3;
    });
    count.textContent = boxes.length ? `Đã chọn ${total}/3` : '';
  };

  const fillResult = () => {
    const first = (key) => (answers[key] || [])[0];
    const [title, summary, zone, cheek, priority] = SKIN_PROFILES[first('skin')] || SKIN_PROFILES.combo;
    const facts = { title, summary, zone, cheek, priority, sensitivity: SENSITIVITY_LABELS[first('sensitivity')] || 'Thấp' };

    page.querySelectorAll('[data-quiz-fact]').forEach((node) => {
      node.textContent = facts[node.dataset.quizFact];
    });

    const needs = new Set((answers.concerns || []).map((key) => CONCERN_NEEDS[key]).filter(Boolean));
    needs.add(CONCERN_NEEDS.uv);
    page.querySelector('[data-quiz-needs]').replaceChildren(...Array.from(needs, (need) => {
      const item = document.createElement('li');
      item.className = 'quiz-result__need';
      item.textContent = need;
      return item;
    }));
  };

  const render = (moveFocus) => {
    let step = readStep();
    const missing = steps.findIndex((item) => picked(item).length === 0);
    const limit = missing === -1 ? resultStep : missing + 1;
    if (step > limit) {
      step = limit;
      history.replaceState(null, '', location.pathname + hashFor(step));
    }

    const view = step === 0 ? 'intro' : step === resultStep ? 'result' : 'question';
    views.forEach((node) => {
      node.hidden = node.dataset.quizView !== view;
    });
    breadcrumb.classList.toggle('quiz-breadcrumb--question', view === 'question');
    breadcrumb.classList.toggle('quiz-breadcrumb--result', view === 'result');

    error.textContent = '';
    saved.textContent = '';
    let target = page.querySelector('#quiz-title');

    if (view === 'question') {
      steps.forEach((item, index) => {
        item.hidden = index !== step - 1;
      });
      bars.forEach((bar, index) => bar.classList.toggle('quiz-progress__bar--done', index < step));
      form.querySelector('[data-quiz-progress]').textContent = `Câu ${step}/${steps.length}`;
      form.querySelector('[data-quiz-next]').textContent = step === steps.length ? 'Xem kết quả' : 'Tiếp tục';
      syncChoices(steps[step - 1]);
      target = steps[step - 1].querySelector('legend');
    }

    if (view === 'result') {
      fillResult();
      target = page.querySelector('#quiz-result-title');
    }

    if (moveFocus) {
      window.scrollTo(0, 0);
      target.focus({ preventScroll: true });
    }
  };

  steps.forEach((step) => {
    step.querySelectorAll('input').forEach((input) => {
      input.checked = picked(step).includes(input.value);
    });
  });

  form.addEventListener('change', (event) => {
    const step = event.target.closest('[data-question]');
    answers[step.dataset.question] = Array.from(step.querySelectorAll('input:checked'), (input) => input.value);
    sessionStorage.setItem(QUIZ_KEY, JSON.stringify(answers));
    error.textContent = '';
    syncChoices(step);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const step = readStep();
    if (picked(steps[step - 1]).length === 0) {
      error.textContent = 'Vui lòng chọn một đáp án để tiếp tục.';
      return;
    }
    goTo(step + 1);
  });

  form.querySelector('[data-quiz-back]').addEventListener('click', () => goTo(readStep() - 1));
  page.querySelector('[data-quiz-start]').addEventListener('click', () => goTo(1));

  page.querySelector('[data-quiz-restart]').addEventListener('click', () => {
    answers = {};
    sessionStorage.removeItem(QUIZ_KEY);
    form.reset();
    goTo(1);
  });

  page.querySelector('[data-quiz-save]').addEventListener('click', () => {
    writeStore(SKIN_KEY, answers);
    saved.textContent = 'Đã lưu kết quả trên trình duyệt này.';
  });

  page.querySelectorAll('[data-quiz-fav]').forEach((button) => {
    button.addEventListener('click', () => {
      const pressed = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(pressed));
      button.querySelector('img').src = `assets/icons/${pressed ? 'heart-filled-20' : 'heart'}.svg`;
    });
  });

  window.addEventListener('hashchange', () => render(true));
  render(false);
};

initQuiz();

const plainText = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/gi, 'd').toLowerCase();

const initFaq = () => {
  const search = document.querySelector('[data-faq-search]');
  if (!search) return;

  const items = Array.from(document.querySelectorAll('[data-faq-item]'));
  const chips = Array.from(document.querySelectorAll('[data-faq-filter]'));
  const empty = document.querySelector('[data-faq-empty]');
  let topic = 'order';

  const apply = () => {
    const query = plainText(search.value.trim());
    items.forEach((item) => {
      item.hidden = query
        ? !plainText(item.textContent).includes(query)
        : !item.dataset.faqItem.split(' ').includes(topic);
    });
    chips.forEach((chip) => chip.setAttribute('aria-pressed', String(!query && chip.dataset.faqFilter === topic)));
    empty.textContent = items.every((item) => item.hidden) ? 'Không tìm thấy câu hỏi phù hợp.' : '';
  };

  chips.forEach((chip) => chip.addEventListener('click', () => {
    topic = chip.dataset.faqFilter;
    search.value = '';
    apply();
  }));
  search.addEventListener('input', apply);
};

const initPolicyTabs = () => {
  const tabs = Array.from(document.querySelectorAll('[data-support] [role="tab"]'));
  if (tabs.length === 0) return;

  const select = (tab) => {
    tabs.forEach((item) => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.setAttribute('aria-pressed', String(active));
      item.tabIndex = active ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = tabs[(index + offset + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });
};

const CONTACT_RULES = {
  name: (value) => (value ? '' : 'Vui lòng nhập họ và tên'),
  phone: (value) => (PHONE.test(value.replace(/\s/g, '')) ? '' : 'Vui lòng nhập số điện thoại hợp lệ'),
  email: (value) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Vui lòng nhập email hợp lệ'),
  message: (value) => (value ? '' : 'Vui lòng nhập nội dung cần hỗ trợ'),
};

const initContact = () => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;

  const fields = Array.from(form.querySelectorAll('[required]'));
  const status = form.querySelector('[data-contact-status]');

  form.addEventListener('input', (event) => {
    if (event.target.hasAttribute('aria-invalid')) showFieldError(event.target, '');
    status.textContent = '';
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.textContent = '';
    if (!validateFields(fields, CONTACT_RULES)) return;
    form.reset();
    status.textContent = 'Cảm ơn bạn, Cocoon sẽ phản hồi sớm nhất.';
  });
};

initFaq();
initPolicyTabs();
initContact();

const initReveal = () => {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targets = [...document.querySelectorAll('[data-reveal]')];
  document.querySelectorAll('[data-reveal-group]').forEach((group) => targets.push(...group.children));
  if (targets.length === 0) return;

  const show = (element, order) => {
    element.style.setProperty('--reveal-delay', `${Math.min(order, 5) * 120}ms`);
    element.classList.replace('reveal', 'reveal--visible');

    const finish = (event) => {
      if (event.target !== element) return;
      element.classList.remove('reveal--visible');
      element.style.removeProperty('--reveal-delay');
      element.removeEventListener('animationend', finish);
    };
    element.addEventListener('animationend', finish);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, order) => {
      observer.unobserve(entry.target);
      show(entry.target, order);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  targets.forEach((element) => {
    element.classList.add('reveal');
    observer.observe(element);
  });
};

initReveal();

const initIngredients = () => {
  const page = document.querySelector('[data-ingredients]');
  if (!page) return;

  const search = page.querySelector('[data-ingredient-search]');
  const tabs = Array.from(page.querySelectorAll('[data-ingredient-filter]'));
  const items = Array.from(page.querySelectorAll('[data-ingredient]'));
  const empty = page.querySelector('[data-ingredient-empty]');
  let group = 'all';

  const apply = () => {
    const query = plainText(search.value.trim());
    items.forEach((item) => {
      const inGroup = group === 'all' || item.dataset.ingredient === group;
      item.hidden = !inGroup || !plainText(item.textContent).includes(query);
    });
    empty.textContent = items.every((item) => item.hidden) ? 'Không tìm thấy nguyên liệu phù hợp.' : '';
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    group = tab.dataset.ingredientFilter;
    tabs.forEach((item) => item.setAttribute('aria-pressed', String(item === tab)));
    apply();
  }));
  search.addEventListener('input', apply);
};

initIngredients();
