// Corti Models chat tile, ported from the corti.ai homepage (HomepagePromo.astro).
// Plays the thread as an endless chat: each question lands on the right, a short
// pause, then the answer lands on the left. Pauses on hover, focus, off screen,
// and never plays under reduced motion.
(function () {
  const panel = document.querySelector('.promo');
  const thread = panel && panel.querySelector('[data-promo-thread]');
  const track = thread && thread.querySelector('.promo__track');
  if (!panel || !thread || !track) return;

  panel.querySelectorAll('.promo__copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Copied'; }
      catch (e) { btn.textContent = btn.dataset.copy; }
      setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
    });
  });

  // Shrink each bubble to the narrowest width that keeps its line count.
  const hugBubble = (bubble) => {
    if (!bubble.getClientRects().length) return;
    bubble.style.width = '';
    const cs = getComputedStyle(bubble);
    const inset = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const range = document.createRange();
    range.selectNodeContents(bubble.querySelector('.promo__bubble-text') || bubble);
    const lines = () => range.getClientRects().length;
    const target = lines();
    if (!target) return;
    let lo = inset, hi = bubble.offsetWidth + 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) / 2;
      bubble.style.width = mid + 'px';
      if (lines() <= target) hi = mid; else lo = mid;
    }
    bubble.style.width = Math.ceil(hi) + 'px';
  };
  const hug = () => thread.querySelectorAll('.promo__bubble').forEach(hugBubble);
  hug();
  document.fonts && document.fonts.ready.then(hug);
  new ResizeObserver(hug).observe(thread);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let onScreen = true, hovered = false, focused = false, wake = null;
  const active = () => onScreen && !hovered && !focused && !reduce.matches;
  const whenActive = () => active() ? Promise.resolve() : new Promise((r) => { wake = r; });
  const wait = async (ms) => {
    for (let left = ms; left > 0; left -= 100) {
      await whenActive();
      await new Promise((r) => setTimeout(r, Math.min(left, 100)));
    }
  };
  const update = () => {
    const running = active();
    thread.getAnimations({ subtree: true }).forEach((a) => {
      if (!running && a.playState === 'running') a.pause();
      else if (running && a.playState === 'paused') a.play();
    });
    if (running && wake) wake();
  };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; update(); }).observe(thread);
  panel.addEventListener('pointerenter', () => { hovered = true; update(); });
  panel.addEventListener('pointerleave', () => { hovered = false; update(); });
  panel.addEventListener('focusin', () => { focused = true; update(); });
  panel.addEventListener('focusout', () => { focused = false; update(); });
  reduce.addEventListener('change', update);

  const queue = [...thread.querySelectorAll('.promo__msg')];

  const open = (msg) => {
    msg.classList.add('is-open', 'is-entering');
    hugBubble(msg.querySelector('.promo__bubble'));
    const h = msg.offsetHeight;
    track.style.transition = 'none';
    track.style.transform = 'translateY(' + h + 'px)';
    void track.offsetHeight;
    track.style.transition = '';
    track.style.transform = '';
    msg.classList.remove('is-entering');
  };

  const play = async () => {
    thread.classList.add('is-armed');
    await wait(900);
    for (let i = 0; ; i++) {
      const msg = queue[i % queue.length];
      if (msg.classList.contains('is-open')) {
        msg.classList.remove('is-open');
        track.append(msg);
      }
      if (msg.dataset.role === 'assistant') await wait(1100);
      await whenActive();
      open(msg);
      await wait(msg.dataset.role === 'assistant' ? 2800 : 700);
    }
  };

  let started = false;
  const start = () => { if (started || reduce.matches) return; started = true; play(); };
  start();
  reduce.addEventListener('change', start);
})();
