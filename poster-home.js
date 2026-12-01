(() => {
  const menu = document.querySelector('.actions');
  menu.querySelector('.explore strong').textContent = posterResources.exploreLabel;
  const arTemplate = menu.querySelector('[data-action="flow-ar"]').cloneNode(true);
  const available = posterResources.actions.filter(action => action.type === 'ar' && action.href);
  const existing = new Map([...menu.querySelectorAll('[data-action]')].map(link => [link.dataset.action, link]));
  for (const action of available) {
    const link = existing.get(action.id) || arTemplate.cloneNode(true);
    link.dataset.action = action.id;
    link.href = action.href;
    const label = link.querySelector('strong');
    if (label.textContent !== action.label) label.textContent = action.label;
    link.querySelector('small').textContent = action.note;
    menu.append(link);
    existing.delete(action.id);
  }
  for (const stale of existing.values()) stale.remove();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const background = document.querySelector('.flow-background');
  const dots = document.createDocumentFragment();
  const columns = 12;
  const rows = 12;
  for (let index = 0; index < columns * rows; index++) {
    const x = (Math.floor(index / rows) + Math.random()) / columns;
    const y = ((index + Math.floor(index / rows)) % rows + Math.random()) / rows;
    const before = Math.min(x, y) + .018;
    const after = Math.min(1 - x, 1 - y) + .018;
    const crossingTime = 40 + Math.random() * 25;
    const dot = document.createElement('span');
    dot.style.cssText = `
      --x: ${x * 100}%; --y: ${y * 100}%;
      --start-x: ${-before * 100}vw; --start-y: ${-before * 100}vh;
      --end-x: ${after * 100}vw; --end-y: ${after * 100}vh;
      --duration: ${(before + after) * crossingTime}s;
      --delay: ${-before * crossingTime}s;
      --size: ${1.1 + Math.random() * 1.5}px;
      --opacity: ${.26 + Math.random() * .38};
    `;
    dots.append(dot);
  }
  background.append(dots);
  const panel = document.querySelector('.equation');
  if (location.hash === "#poster" || motion.matches || !panel.animate || window.scrollY > 0) return;

  const { top, width, height } = panel.getBoundingClientRect();
  const offset = window.innerHeight / 2 - top - height / 2;
  const size = Math.min(110, width, height);
  const centered = `translateY(${offset}px)`;
  const square = (side, radius) =>
    `inset(${(height - side) / 2}px ${(width - side) / 2}px round ${radius}px)`;
  const radius = parseFloat(getComputedStyle(panel).borderTopLeftRadius);
  const full = `inset(0px 0px round ${radius}px)`;
  const profile = panel.querySelector('.profile');
  const header = document.querySelector('.poster header');
  const buttons = [...document.querySelectorAll('.action')];
  const skip = document.querySelector('.skip-intro');
  const animations = [];
  const ease = 'cubic-bezier(.22, .72, .24, 1)';

  function play(element, frames, duration, delay = 0, easing = ease) {
    const animation = element.animate(frames, { duration, delay, easing, fill: 'both' });
    animations.push(animation);
    return animation;
  }

  const panelDuration = 4860;
  play(panel, [
    { offset: 0, clipPath: square(8, 4), transform: centered, opacity: 0, easing: ease },
    { offset: 624 / panelDuration, clipPath: square(size, radius), transform: centered, opacity: 1, easing: ease },
    { offset: 1300 / panelDuration, clipPath: full, transform: centered, opacity: 1 },
    { offset: 3840 / panelDuration, clipPath: full, transform: centered, opacity: 1, easing: ease },
    { offset: 1, clipPath: full, transform: 'translateY(0)', opacity: 1 }
  ], panelDuration, 0, 'linear');
  play(panel.querySelector('.intro-fill'), [{ opacity: 1 }, { opacity: 0 }], 520, 1300);
  // Clip the curve from the left edge so no segment can appear before the reveal.
  play(profile, [
    { clipPath: 'inset(0 100% 0 0)', visibility: 'hidden' },
    { clipPath: 'inset(0 0% 0 0)', visibility: 'visible' }
  ], 1950, 1740);
  play(header, [{ opacity: 0 }, { opacity: 1 }], 620, 4150);
  const reveal = [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }];
  const buttonAnimations = buttons.map((button, index) =>
    play(button, reveal, 460, panelDuration + (index === buttons.length - 1 ? 440 : 0)));
  buttons.forEach(button => { button.inert = true; });
  skip.hidden = false;

  function finish() {
    const focusWasOnSkip = document.activeElement === skip;
    animations.forEach(animation => animation.cancel());
    buttons.forEach(button => { button.inert = false; });
    if (focusWasOnSkip) buttons[0].focus();
    skip.hidden = true;
    window.removeEventListener('resize', finish);
    motion.removeEventListener('change', finish);
  }

  buttonAnimations.forEach((animation, index) => {
    animation.finished.then(() => { buttons[index].inert = false; }, () => {});
  });
  buttonAnimations.at(-1).finished.then(finish, () => {});
  skip.addEventListener('click', finish, { once: true });
  document.querySelector('.skip-link').addEventListener('click', finish, { once: true });
  window.addEventListener('resize', finish, { once: true });
  motion.addEventListener('change', finish, { once: true });
})();
