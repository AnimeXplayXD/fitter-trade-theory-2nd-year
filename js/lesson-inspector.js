// Printed page numbers. The PDF has 16 pages of front matter.
const chapters = {
  1: {
    first: 1,
    pages: ['Fasteners and engagement', 'Heads, points and cutting screws', 'Studs, dowels and strength', 'Materials and nut classes'],
    models: [1, 2, 1, 2, 3, 3],
  },
  2: {
    first: 5,
    pages: ['Standard and Phillips drivers', 'Offset tools and sizes', 'Grip, fit and safety', 'Open and ring spanners', 'Special spanners', 'Power wrenches', 'Torque and preload', 'Storage and care'],
    models: [5, 5, 6, 6, 8, 8, 9, 9, 10, 9, 9, 5],
  },
  3: {
    first: 13,
    pages: ['Locking nuts and split pins', 'Pins, plates and washers'],
    models: [13,13,13,13,13,14,14,14,14,14,14],
  },
  4: {
    first: 15,
    pages: ['Feather keys and fits', 'Gib heads and Woodruff keys', 'Saddle and tangential keys', 'Sunk keys and splines', 'Serrations and key pullers', 'Table 1 · Key sizes', 'Key forms A–J', 'Tables 2–3 · Keyways', 'Tables 3–4 · Taper keys'],
    models: [18,18,16,15,19,16,16,17,17,18,18,19],
  },
  5: {
    first: 24,
    pages: ['Riffler to machine files', 'Body files to Swiss patterns'],
    models: [24,24,24,24,24,24,25,25,25,25,25],
  },
};

const book = new URL('../Fitter - 2nd Year - TT (2022) (1).pdf', import.meta.url);
export function installInspector(phase, viewer) {
  const hero = document.querySelector('.lesson-hero');
  const stage = hero.querySelector('.studio-stage');
  const { first, pages, models } = chapters[phase];
  const controls = document.createElement('div');
  controls.className = 'inspection';
  controls.innerHTML = `
    <div class="inspection-tools">
      <button type="button" class="seg-btn end-view" aria-pressed="false">End view</button>
      <label class="magnification">Zoom <input type="range" min="100" max="200" step="5" value="100"><output>1×</output></label>
      <label class="demo-seek" hidden>Motion <input type="range" min="0" max="100" value="0" aria-label="Demonstration position"></label>
      <button type="button" class="seg-btn compare" aria-expanded="false" aria-controls="book-panel"></button>
    </div>
    <section hidden id="book-panel" aria-label="Original textbook">
      <div class="book-tools">
        <select aria-label="Printed page"></select>
        <button class="seg-btn enlarge" type="button" aria-pressed="false">Enlarge</button>
        <a target="_blank" rel="noopener">Open PDF ↗</a>
      </div>
      <div class="book-scan" tabindex="0" role="region" aria-label="Scrollable original page"><img alt=""></div>
    </section>`;
  hero.append(controls);
  const find = selector => controls.querySelector(selector);
  const compare = find('.compare');
  const panel = find('#book-panel');
  const select = find('select');
  const scan = find('.book-scan');
  const img = find('img');
  const enlarge = find('.enlarge');
  const end = find('.end-view');
  const zoom = find('.magnification input');
  const seek = find('.demo-seek input');
  pages.forEach((title, i) => select.add(new Option(`p. ${first+i}  ·  ${title}`,first+i)));

  function loadPage() {
    const page = Number(select.value);
    compare.textContent = panel.hidden ? `View textbook · p. ${page}` : 'Close textbook';
    if (panel.hidden) return;
    find('a').href = `${book}#page=${page+16}`;
    img.alt = `NIMI, Fitter Trade Theory, printed page ${page}. ${pages[page-first]}`;
    img.src = new URL(`../assets/nimi/page-${String(page).padStart(2,'0')}.webp`, import.meta.url);
    scan.scrollTo(0,0);
  }
  function matchPage() {
    const buttons = [...hero.querySelectorAll('.model-picker button')];
    const index = buttons.findIndex(btn => btn.getAttribute('aria-pressed') === 'true');
    select.value = models[index] ?? first;
    loadPage();
  }
  compare.onclick = () => {
    panel.hidden = !panel.hidden;
    compare.setAttribute('aria-expanded', String(!panel.hidden));
    if (panel.hidden) matchPage();
    else loadPage();
  };
  select.onchange = loadPage;
  enlarge.onclick = () => enlarge.setAttribute('aria-pressed',String(scan.classList.toggle('is-large')));
  hero.querySelector('.model-picker').addEventListener('click', matchPage);
  matchPage();

  function updateCamera() {
    const scale = Number(zoom.value)/100;
    find('output').textContent = `${+scale.toFixed(2)}×`;
    viewer.inspect(scale,end.getAttribute('aria-pressed') === 'true');
  }
  end.onclick = () => {
    end.setAttribute('aria-pressed',String(end.getAttribute('aria-pressed') !== 'true'));
    updateCamera();
  };
  zoom.oninput = updateCamera;
  updateCamera();
  function reset() {
    end.setAttribute('aria-pressed','false');
    zoom.value = 100;
    updateCamera();
  }
  hero.querySelector('#fastener-reset, #view-reset').addEventListener('click', reset);
  stage.addEventListener('keydown', event => {
    if (event.key === 'Home') reset();
  });
  hero.querySelector('.model-picker').addEventListener('click',reset);
  seek.oninput = () => viewer.seek(Number(seek.value)/100);
  stage.addEventListener('studio-motion', ({detail}) => {
    seek.parentElement.hidden = !detail.available;
    if (detail.available) seek.value = Math.round(detail.progress*100);
  });
}
