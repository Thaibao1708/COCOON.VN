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

  track.addEventListener('mouseenter', pause);
  track.addEventListener('mouseleave', resume);
  track.addEventListener('focusin', pause);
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

  const STORAGE_KEY = 'cocoon-cart';
  const FREE_SHIPPING = 299000;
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
  let lastFocus = null;

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      return;
    }
  };

  const syncLine = (line, item) => {
    const [minus, plus] = line.querySelectorAll('.qty__btn');
    line.querySelector('.qty__input').value = item.qty;
    line.querySelector('.cart-line__price').textContent = formatPrice(item.price * item.qty);
    minus.setAttribute('aria-label', item.qty > 1 ? `Giảm số lượng ${item.name}` : `Xóa ${item.name} khỏi giỏ hàng`);
    plus.disabled = item.qty >= MAX_QTY;
  };

  const buildLine = (item) => {
    const line = template.content.firstElementChild.cloneNode(true);
    const [, plus] = line.querySelectorAll('.qty__btn');
    line.dataset.id = item.id;
    line.querySelector('.cart-line__img').src = item.image;
    line.querySelector('.cart-line__name').textContent = item.name;
    const variant = line.querySelector('.cart-line__variant');
    variant.textContent = item.variant;
    variant.hidden = !item.variant;
    line.querySelector('.qty__input').setAttribute('aria-label', `Số lượng ${item.name}`);
    plus.setAttribute('aria-label', `Tăng số lượng ${item.name}`);
    syncLine(line, item);
    return line;
  };

  const updateTotals = () => {
    const quantity = items.reduce((sum, item) => sum + item.qty, 0);
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const remaining = FREE_SHIPPING - total;
    const ratio = Math.min(1, total / FREE_SHIPPING);
    const isEmpty = items.length === 0;

    count.textContent = quantity;
    subtotal.textContent = formatPrice(total);
    message.textContent = remaining > 0 ? `Mua thêm ${formatPrice(remaining)} để được miễn phí vận chuyển` : 'Đơn hàng được miễn phí vận chuyển';
    bar.style.transform = `scaleX(${ratio})`;
    progress.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    empty.hidden = !isEmpty;
    offer.hidden = isEmpty;
    foot.hidden = isEmpty;
  };

  const render = () => {
    list.replaceChildren(...items.map(buildLine));
    updateTotals();
  };

  const setQty = (line, value) => {
    const item = items.find((entry) => entry.id === line.dataset.id);
    if (!item) return;

    if (value < 1) {
      items = items.filter((entry) => entry !== item);
      line.remove();
      panel.focus();
    } else {
      item.qty = Math.min(MAX_QTY, value);
      syncLine(line, item);
    }

    save();
    updateTotals();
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

  const add = (product, trigger) => {
    const id = `${product.name}|${product.variant}`;
    const existing = items.find((item) => item.id === id);
    if (existing) {
      existing.qty = Math.min(MAX_QTY, existing.qty + product.qty);
    } else {
      items.unshift({ id, ...product });
    }
    save();
    render();
    open(trigger);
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
    if (detailButton) add(fromDetail(), detailButton);
  });

  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-mini-cart-close]')) {
      close();
      return;
    }

    const step = event.target.closest('.qty__btn');
    if (!step) return;
    const line = step.closest('.cart-line');
    const input = line.querySelector('.qty__input');
    setQty(line, Number(input.value) + Number(step.dataset.qtyStep));
  });

  list.addEventListener('change', (event) => {
    const input = event.target.closest('.qty__input');
    if (!input) return;
    const value = parseInt(input.value, 10);
    setQty(input.closest('.cart-line'), Number.isNaN(value) ? 1 : value);
  });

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

  render();
};

initMiniCart();
