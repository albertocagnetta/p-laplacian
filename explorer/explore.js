const proofSection = '3 · Two arcs, one match, one ratio';
const figures = {
  flow: {
    section: '1 · An equation with an indefinite weight', title: 'Weight and concentration',
    description: 'The concentration falls from the production region to the consumption region. At steady state the profile stays fixed while the solute flows to the right.',
    alt: 'The two-step weight changes sign at τ. Below it, the concentration decreases, first along a concave arc, then along a convex arc.',
    scan: 'Point your camera at the concentration figure on the printed poster.',
    preview: 'ar/preview.html'
  },
  periodic: {
    section: '2 · An open question', title: 'Neumann and periodic solutions',
    description: 'Follow the reflection of a Neumann solution across a turning point to build a full period.',
    alt: 'A periodic profile with matching endpoint values and slopes and two marked turning points.',
    image: 'periodic.webp?v=hd'
  },
  phase: {
    section: proofSection, title: 'Phase plane',
    description: 'Follow the two arcs to the matching point Z, where the weight changes sign at t = τ.',
    alt: 'The blue arc from α and the red arc to β join at Z in the phase plane.',
    scan: 'Point your camera at the phase-plane figure on the printed poster.',
    preview: 'ar/phase/preview.html'
  },
  quotient: {
    section: proofSection, title: 'Time-map quotient',
    description: 'A positive solution exists when the horizontal level τ/(T − τ) meets the graph of Q. Strict monotonicity makes this crossing unique.',
    alt: 'Graphs of the time-map quotient Q in multiplicative and logarithmic coordinates.'
  }
};

const byId = id => document.getElementById(id);
const compact = matchMedia('(max-width: 900px)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const buttons = new Map([...document.querySelectorAll('[data-key]')].map(button => [button.dataset.key, button]));
const root = new URL('../', document.baseURI);
const detail = byId('detail');
const media = byId('large');
const plot = byId('plot');
let activeKey = '';
let lastTrigger = null;
let mapY = null;

function actionsFor(key) {
  return posterResources.actions.filter(action => action.figure === key && action.href);
}

function actionLink(label, href, primary = false) {
  const link = document.createElement('a');
  link.href = new URL(href, root);
  link.textContent = label;
  link.className = primary ? 'action primary' : 'action';
  return link;
}

function youtubeId(url) {
  const id = url.hostname === 'youtu.be' ? url.pathname.slice(1)
    : ['www.youtube.com', 'youtube.com'].includes(url.hostname) && url.searchParams.get('v');
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

function showActions(key) {
  const commands = byId('commands');
  commands.replaceChildren();
  const item = figures[key];
  for (const action of actionsFor(key)) {
    const link = actionLink(action.label, action.href, !commands.childElementCount);
    if (action.type === 'video') {
      link.target = '_blank';
      link.rel = 'noopener';
      const id = action.embed && youtubeId(new URL(link.href));
      if (id) {
        const play = document.createElement('button');
        play.type = 'button';
        play.className = link.className;
        play.textContent = link.textContent;
        play.addEventListener('click', () => {
          const player = document.createElement('iframe');
          player.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1';
          player.title = item.title + ' · YouTube video';
          player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
          player.allowFullscreen = true;
          player.referrerPolicy = 'strict-origin-when-cross-origin';
          plot.hidden = true;
          media.append(player);
          play.hidden = true;
          player.focus();
        }, { once: true });
        commands.append(play);
        link.textContent = 'Watch on YouTube';
        link.className = 'action';
      }
    }
    commands.append(link);
    if (action.type === 'ar' && item.preview) {
      const note = document.createElement('p');
      note.className = 'command-note';
      note.textContent = item.scan;
      commands.append(note, actionLink('Open 3D preview', item.preview));
    }
  }
}

function selection() {
  const key = location.hash.slice(1);
  return buttons.has(key) && actionsFor(key).length ? key : '';
}

function render(focus = false) {
  const selected = selection();
  const key = selected || (!compact.matches && (actionsFor('phase').length ? 'phase' :
    [...buttons.keys()].find(k => actionsFor(k).length))) || '';
  const wasMobileDetail = document.body.classList.contains('show-detail');
  const mobileDetail = Boolean(selected && compact.matches);
  document.body.classList.toggle('show-detail', mobileDetail);
  if (mobileDetail && !wasMobileDetail) window.scrollTo(0, 0);
  detail.hidden = !key;
  for (const [name, button] of buttons) {
    if (key === name) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  if (activeKey !== key) {
    media.querySelector('iframe')?.remove();
    plot.hidden = false;
    activeKey = key;
    if (key) {
      const item = figures[key];
      plot.src = item.image || buttons.get(key).querySelector('img').src;
      plot.alt = item.alt;
      byId('sectionName').textContent = item.section;
      byId('detailTitle').textContent = item.title;
      byId('description').textContent = item.description;
      showActions(key);
      if (focus && !motion.matches) media.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 180 });
    }
  }
  if (selected) lastTrigger = buttons.get(selected);
  if (focus && selected) byId('detailTitle').focus({ preventScroll: true });
  if (!selected && lastTrigger && focus) {
    lastTrigger.focus({ preventScroll: true });
    if (compact.matches && mapY !== null) window.scrollTo(0, mapY);
    else lastTrigger.scrollIntoView({ block: 'nearest' });
    mapY = null;
  }
}

for (const [key, button] of buttons) {
  const actions = actionsFor(key);
  button.disabled = !actions.length;
  button.hidden = key === 'periodic' && !actions.length;
  button.setAttribute('aria-controls', 'detail');
  for (const type of new Set(actions.map(action => action.type))) {
    const badge = document.createElement('span');
    badge.className = 'badge ' + type;
    badge.textContent = type === 'ar' ? 'AR' : 'Video';
    button.querySelector('.badges').append(badge);
  }
  button.addEventListener('click', () => {
    if (compact.matches) mapY = window.scrollY;
    if (selection() !== key) {
      if (history.state?.posterFigure) history.replaceState({ posterFigure: true }, '', '#' + key);
      else history.pushState({ posterFigure: true }, '', '#' + key);
    }
    render(true);
  });
}

function backToMap() {
  if (history.state?.posterFigure) history.back();
  else {
    history.replaceState(null, '', location.pathname + location.search);
    render(true);
  }
}
byId('back').addEventListener('click', backToMap);
addEventListener('keydown', event => {
  if (event.key === 'Escape' && selection()) backToMap();
});
addEventListener('hashchange', () => render(true));
compact.addEventListener('change', () => render(true));
render();
