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
