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
