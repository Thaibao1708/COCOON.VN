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
