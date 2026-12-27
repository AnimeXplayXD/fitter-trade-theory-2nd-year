import { createStudio3DViewer } from '../../js/studio3d.js';
import { GAUGES, FEELER_SET } from '../../js/gauge-models.js';
import { createHandwriter } from '../../js/handwriter.js';

const el = id => document.getElementById(id);
const embedded = window.self !== window.top;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motion.matches;
const getReducedMotion = () => reduced;
const getTheme = () => document.documentElement.dataset.theme;
const themeButton = el('local-theme-toggle');
let active = !embedded;
let writer;

const first = GAUGES[0];
const viewer = createStudio3DViewer(el('gauge-canvas'), {
  buildModel: first.build, initialSpin: -.29, initialPitch: .18, camDist: first.distance,
  getTheme, getReducedMotion,
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
  themeButton.textContent = getTheme() === 'light' ? 'Dark' : 'Light';
  viewer.refreshTheme();
}
setTheme(getTheme());
themeButton.addEventListener('click', () => {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('fitter-theme-v1', getTheme()); } catch {}
});

function setMotion(value) {
  reduced = value;
  if (reduced) {
    writer?.showAll();
    setSpin(false);
  }
  el('spin-toggle').hidden = reduced;
}
motion.addEventListener('change', e => setMotion(e.matches));
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== window.parent) return;
  const data = event.data;
  if (data?.type === 'fitter:theme') setTheme(data.theme);
  if (data?.type === 'fitter:reduced-motion') setMotion(data.value);
  if (data?.type === 'fitter:visibility') {
    active = data.visible;
    if (!active) writer?.pause();
    else showCalculation();
  }
});
if (embedded) {
  let lastPing = -Infinity;
  function notify(event) {
    if (event.type === 'wheel' && performance.now() - lastPing < 180) return;
    lastPing = performance.now();
    parent.postMessage({ type: 'fitter:page-interact' }, location.origin);
  }
  for (const type of ['pointerdown', 'focusin', 'wheel']) {
    window.addEventListener(type, notify, { passive:true });
  }
}

// Controls keep their DOM nodes so keyboard focus survives each redraw.
function choices(id, names, render) {
  const buttons = names.map((name, index) => {
    const button = document.createElement('button');
    button.className = 'seg-btn';
    button.textContent = name;
    button.addEventListener('click', () => select(index));
    el(id).append(button);
    return button;
  });
  function select(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
    render(index);
  }
  select(0);
}

function setSpin(on) {
  viewer.setSpinning(on);
  el('spin-toggle').setAttribute('aria-pressed', String(on));
}
setMotion(reduced);
el('spin-toggle').onclick = () => setSpin(!viewer.isSpinning());
el('view-reset').onclick = () => {
  setSpin(false);
  viewer.setView(-.29, .18);
};
choices('gauge-picker', GAUGES.map(tool => tool.name), index => {
  const tool = GAUGES[index];
  setSpin(false);
  viewer.setModel(tool.build, 'y', .18, tool.distance, tool.name);
  el('model-caption').textContent = tool.caption;
});

const path = (d, style='metal') => `<path class="${style}" d="${d}"/>`;
const label = (x,y,text) => `<text x="${x}" y="${y}">${text}</text>`;
const rect = (x,y,w,h,style='metal') => `<rect class="${style}" x="${x}" y="${y}" width="${w}" height="${h}" />`;
function read(id, text, fit) {
  el(id).textContent = text;
  el(id).dataset.fit = String(fit);
}

// The same contour forms the lower boundary of each template and the upper
// boundary of its workpiece. Sliding to the datum makes both edges coincide.
const profiles = [
  ['Angle', 'M54 126 H180 L248 194 H406', 'Check an inside bend or transfer the angle to another blank. Keep the reference edge flush.'],
  ['Corner', 'M54 130 H304 A66 66 0 0 1 370 196 H406', 'Compare the entire radiused corner of the bent plate. Contact at one end alone can hide a wrong curve.'],
  ['Rolled plate', 'M54 125 Q230 312 406 125', 'Place a wooden template across the inside of the rolled plate to reveal flat spots.'],
  ['Duct', 'M54 126 A202 202 0 0 0 406 126', 'Section through a duct. Slide the handled sheet-metal disc into the cylinder and check the full rim for clearance.'],
  ['Offset flat', 'M54 126 H174 L246 198 H406', 'Make 20 identical flats, 76 × 8 mm. Drill three Ø17.5 mm holes on the centres of the flats. Use the pattern to check the offset and hole positions.'],
];
let profile;
function drawProfile() {
  const travel = Number(el('approach').value);
  const [name,edge,note] = profiles[profile];
  const offset = (travel - 100) * .60;
  const drilling = profile === 4 ? [89,150,345].map((x,i) => path(`M${x} ${i === 2 ? 180 : 108}v65`,'datum')).join('') : '';
  el('template-art').innerHTML = path(edge + (profile === 4 ? 'v22H237L165 148H54Z' : 'V236H54Z')) +
    `<g transform="translate(0 ${offset})">${path(edge + 'V90H54Z','blade')}${path(edge,'edge')}${drilling}</g>` +
    label(230,19,name + ' · ' + (travel === 100 ? 'Seated' : 'Approaching'));
  el('travel').textContent = travel + '%';
  el('template-note').textContent = note;
  el('seat').textContent = travel === 100 ? 'Lift template' : 'Seat template';
}
el('approach').oninput = drawProfile;
el('seat').onclick = () => {
  const lowering = el('approach').value !== '100';
  const offset = (Number(el('approach').value) - 100) * .6;
  el('approach').value = lowering ? 100 : 0;
  drawProfile();
  if (!reduced) el('template-art').querySelector('g').animate([
    {transform:`translateY(${offset}px)`}, {transform:`translateY(${lowering ? 0 : -60}px)`},
  ], {duration:450, easing:'cubic-bezier(.22,1,.36,1)'});
};
choices('profile-types',profiles.map(p => p[0]), index => {
  profile = index;
  drawProfile();
});

const cowl = path('M192 253V163H52V54H122V93H338V54H408V163H268V253Z') +
  path('M52 163L122 93M338 93L408 163M192 163L230 125L268 163','detail') +
  path('M230 62V266M30 125H430M87 42V182M373 42V182','datum') +
  label(230,213,'A') + label(230,115,'B') + label(86,87,'C') + label(374,87,'C') +
  label(230,32,'350 mm    ·    350 mm') + label(230,282,'Ø250 mm');
const layout = [
  'M55 105 Q100 105 142 60 Q230 148 318 60 Q360 105 405 105 V236H55Z',
  'M55 85 Q100 85 142 42 Q230 128 318 42 Q360 85 405 85 V110 Q255 140 405 170 V195 Q360 195 318 238 Q230 152 142 238 Q100 195 55 195 V170 Q205 140 55 110Z',
  'M55 62H405V109 Q238 145 405 181 V231H55V181 Q222 145 55 109Z',
];
function development(i) {
  return path(layout[i]) + path('M142 40V247M230 40V247M318 40V247M37 145H423','datum') +
    path(i === 0 ? 'M55 95 Q100 95 142 50 Q230 138 318 50 Q360 95 405 95 M55 246H405' : 'M55 48V250M405 48V250','edge') +
    label(230,25,'πD / 4 per division') + label(230,278,['A · 480 mm','B · 700 mm','C · 500 mm'][i]);
}
const transition = path('M86 212L188 266L380 205L274 158Z') +
  path('M86 212L111 83H349L380 205L188 266Z') +
  '<ellipse class="metal" cx="230" cy="83" rx="119" ry="48"/>' +
  path('M111 83L188 266L349 83M86 212L270 128M380 205L190 128','detail') +
  label(230,24,'Ø860 mm') + label(290,278,'762 mm square');
const flat = path('M22 202L49 64L119 78L175 84H285L341 78L411 64L438 202L335 220H125Z') +
  path('M49 64L125 220L119 78M175 84L125 220L230 84L335 220L285 84M341 78L335 220L411 64M230 84V220','detail') +
  label(230,44,'225 mm divisions') + label(201,173,'461') + label(142,128,'482') +
  label(76,238,'381') + label(230,247,'762 mm') + label(230,283,'Half pattern · no allowances');
const patterns = [
  ['Cowl', 'Chimney smoke cowl', cowl, 'The riser A meets crosspiece B at the centre. Each upright C is 350 mm from the centreline. Both ends are 500 mm high, and the crosspiece centre is 480 mm above the base. All diameters are 250 mm.'],
  ['A','Riser',development(0),'Divide the circumference into quarters. Trace the mitre from the datum lines. The drawing shows 335 mm at the low point and 480 mm at the peak. Add a flange along the contour and a wiring allowance at the base.'],
  ['B','Crosspiece',development(1),'Lay out the 700 mm run. Repeat the curves at each end and transfer the intersection with A across the wrap seam.'],
  ['C','End uprights',development(2),'Use the same 500 mm development for each end. Mark the 250 mm opening across the datum and trace the two halves at the seam.'],
  ['Duct','Square to round',transition,'Connect a 762 mm square to an 860 mm diameter round duct. The ends are 458 mm apart and the sheet is 1.2 mm thick. The diagonals divide the transition into panels.'],
  ['Pattern','Half-template',flat,'Divide the curved edge into 225 mm segments. Mark the 762 mm base and 381 mm returns. Set the 461 mm centreline at 90° to the base and use the 482 mm construction length. Dimensions are in millimetres.'],
];
choices('patterns',patterns.map(p => p[0]), index => {
  const [,name,art,note] = patterns[index];
  el('pattern-title').textContent = name;
  el('pattern-art').innerHTML = `<g class="moving">${art}</g>`;
  el('pattern-note').textContent = note;
});

// Sample a 25 mm contact length. Seat the blade at first contact, without
// letting a mismatched blade pass through the thread flank.
function threadCurve(value) {
  const british = value > 10;
  const pitch = british ? 25.4 / value : value;
  const height = pitch * 16 / (2 * Math.tan((british ? 27.5 : 30) * Math.PI/180));
  return Array.from({length:1201}, (_,i) => {
    const phase = (i / 48) / pitch;
    const ramp = 2 * Math.abs(phase - Math.round(phase));
    // Show a simplified rounded Whitworth crest versus the metric flat.
    const rounded = x => x < .2 ? .1 + 2.5*x*x : x;
    const form = british ? (ramp > .5 ? 1-rounded(1-ramp) : rounded(ramp)) : Math.max(.125,Math.min(.75,ramp));
    return (form - .5) * height;
  });
}
let internal;
function drawThread() {
  const part = Number(el('thread').value);
  const pitch = Number(el('pitch').value);
  const thread = threadCurve(part);
  const blade = threadCurve(pitch);
  const lift = Math.max(...blade.map((value,i) => value-thread[i]));
  const line = (values,y) => values.map((v,i) => `${i ? 'L' : 'M'}${(30+i/3).toFixed(1)} ${(v+y).toFixed(2)}`).join('');
  const partShape = path(line(thread,150) + 'V222H30Z');
  const gaugeShape = path(line(blade,150-lift) + `V${92-lift}H30Z`,'blade');
  el('thread-art').innerHTML = label(230,28,internal ? 'Internal thread · section' : 'External thread · section') +
    (internal ? rect(30,46,400,24) : '') + partShape + gaugeShape +
    label(230,121-lift,pitch > 10 ? pitch + ' TPI · 55°' : pitch.toFixed(2) + ' mm · 60°') +
    label(230,202,internal ? 'Nut wall' : 'Screw') + label(230,250,'25 mm contact length');
  const match = part === pitch;
  const tip = (part > 10) !== (pitch > 10) ? 'The thread angles differ. Choose the same thread standard.' :
    'The teeth drift out of step. Try a different pitch.';
  read('pitch-result',match ? 'Full contact. The blade matches the thread form and spacing.' : tip,match);
}
choices('thread-types',['External','Internal'], i => { internal = Boolean(i); drawThread(); });
el('thread').onchange = el('pitch').onchange = drawThread;

let fillet;
function drawRadius() {
  const r = Number(el('radius').value);
  const target = 8;
  const unit = Math.min(9,138/r);
  // A tangent 90° arc recedes by r(1−1/√2) on each axis at its midpoint.
  const sign = fillet ? -1 : 1;
  const separation = sign * Math.max(0, sign * (r-target)) * unit * (1-Math.SQRT1_2);
  function contour(radius,offset,outer) {
    const x = 290+offset, y = 80-offset, s = radius * unit;
    return `M100 ${y}H${x-s}A${s} ${s} 0 0 1 ${x} ${y+s}V237` +
      (outer ? 'H380V30H100Z' : 'H100Z');
  }
  const matches = r === target;
  el('radius-art').innerHTML = path(contour(target,0,fillet)) + path(contour(r,separation,!fillet),'blade') +
    label(197,195,fillet ? `R${r} leaf` : 'R8 part') + label(203,Math.min(59,60-separation/2),fillet ? 'R8 part' : `R${r} leaf`);
  el('radius-value').textContent = `${r.toFixed(1)} mm`;
  read('radius-result',matches ? 'The two curves coincide. The radius is 8 mm.' :
    r > target ? 'The workpiece radius is smaller than the leaf. Try a smaller gauge.' :
      'The workpiece radius is larger than the leaf. Try a larger gauge.',matches);
}
choices('radius-types',['External round','Internal fillet'], i => { fillet = Boolean(i); drawRadius(); });
el('radius').oninput = drawRadius;

// Each physical leaf may be used only once. Descending totals prevent reuse.
function shortestStack(goal) {
  const best = new Map([[0, []]]);
  for (const leaf of FEELER_SET) {
    for (let total = goal; total >= leaf; total--) {
      const rest = best.get(total-leaf);
      if (rest && (!best.has(total) || rest.length+1 < best.get(total).length)) {
        best.set(total,[...rest,leaf]);
      }
    }
  }
  return best.get(goal);
}
const mm = n => (n/100).toFixed(2);
let selected = new Set([5, 20]);
const leaves = FEELER_SET.map(size => {
  const button = document.createElement('button');
  button.className = 'seg-btn';
  button.textContent = mm(size);
  button.onclick = () => {
    if (selected.has(size)) selected.delete(size);
    else selected.add(size);
    drawStack();
  };
  el('leaves').append(button);
  return button;
});

function stackCalculation() {
  const values = [...selected].sort((a,b) => b-a).map(mm);
  const total = mm([...selected].reduce((a,b) => a+b,0));
  const steps = [];
  for (let i = 0; i < values.length; i += 3) {
    steps.push({ text:(i ? '+ ' : 'T = ') + values.slice(i,i+3).join(' + ') });
  }
  steps.push({ text:`T = ${total} mm`, box:true, accent:true, pauseBefore:420 });
  return {
    steps,
    ariaSummary:`Stack thickness in millimetres. ${values.join(' plus ') || 'No leaves'}. Total ${total} mm.`,
    mathml:`<math><mrow><mi>T</mi><mo>=</mo>${values.length ? values.map(s => `<mn>${s}</mn>`).join('<mo>+</mo>')+'<mo>=</mo>' : ''}<mn>${total}</mn><mtext> mm</mtext></mrow></math>`,
    footerNote:'Total thickness of the selected leaves in millimetres',
  };
}
let boardVisible = false;
function showCalculation() {
  if (!writer && active && boardVisible) {
    writer = createHandwriter(el('stack-math'),{title:'Feeler stack · Total thickness', ...stackCalculation(), getReducedMotion});
  }
}
const watchBoard = new IntersectionObserver(([entry]) => {
  boardVisible = entry.isIntersecting;
  if (!boardVisible) writer?.pause();
  else showCalculation();
});
watchBoard.observe(el('stack-math'));
window.addEventListener('fitter:dispose', () => {
  watchBoard.disconnect();
  writer?.destroy();
});

function drawStack(leavesChanged = true) {
  const gap = Number(el('gap').value);
  const total = [...selected].reduce((a,b) => a+b,0);
  FEELER_SET.forEach((leaf,i) => leaves[i].setAttribute('aria-pressed',String(selected.has(leaf))));
  el('gap-value').textContent = mm(gap) + ' mm';
  const scale = 139 / Math.max(65,total,gap);
  const top = 193-gap*scale;
  let art = rect(200,26,226,top-26) + rect(200,193,226,48);
  let y = 193;
  for (const leaf of selected) {
    y -= scale*leaf;
    art += rect(20,y,total > gap ? 174 : 374,scale*leaf,'blade');
  }
  el('feeler-art').innerHTML = art + label(102,34,mm(total)+' mm') + label(314,224,'Mating faces');
  const result = !total ? 'Choose leaves to fill the gap.' : total > gap ? 'Too thick. Do not force the stack.' :
    total < gap ? `Loose by ${mm(gap-total)} mm. Add or change a leaf.` : 'A slight pull on withdrawal indicates a fit.';
  read('stack-result',mm(total)+' mm · '+result,total === gap);
  // The clearance slider changes the workpiece, not the leaf calculation.
  if (writer && leavesChanged) {
    writer.update({...stackCalculation(), instant:!active || !boardVisible || reduced});
  }
}
el('gap').oninput = () => drawStack(false);
el('clear').onclick = () => { selected.clear(); drawStack(); };
el('fewest').onclick = () => {
  const best = shortestStack(Number(el('gap').value));
  if (best) {
    selected = new Set(best);
    drawStack();
  } else read('stack-result','This set cannot make the selected gap exactly.',false);
};
drawStack();

// Magnify the differences between three two-point measurements of a tapered bore.
const diameters = [804,802,800];
let depth;
function drawBore() {
  const size = Number(el('span').value);
  const limit = diameters[depth];
  const y = 102 + depth*53;
  const w = 45 + (size-760)*.9;
  el('span-value').textContent = mm(size)+' mm';
  const wall = height => 45 + (diameters[0]-760 - (height-102)*2/53)*.9;
  const left = `M36 75H${230-wall(75)}L${230-wall(235)} 235H36Z`;
  const right = `M424 75H${230+wall(75)}L${230+wall(235)} 235H424Z`;
  const contact = size === limit;
  const tip = `M230 ${y-15}H${245-w}a15 15 0 0 0 0 30H230Z`;
  el('bore-art').innerHTML = path(left) + path(right) +
    rect(222,50,16,y-50,'blade') + rect(202,9,56,52) +
    path(tip,'blade') + `<g transform="translate(460 0) scale(-1 1)">${path(tip,'blade')}</g>` +
    path(`M70 ${y}H390`,'datum') + label(87,48,['Mouth','Middle','Base'][depth]);
  el('transfer').disabled = !contact;
  read('bore-result',contact ? 'Both contacts touch. Lock the size and withdraw the gauge.' :
    'Expand the head until both contacts touch the walls.',contact);
}
choices('depths',['Mouth','Middle','Base'], index => {
  depth = index;
  el('span').max = diameters[index];
  el('span').value = 770;
  drawBore();
});
el('span').oninput = drawBore;
el('transfer').onclick = () => {
  const size = mm(Number(el('span').value));
  el('bore-art').innerHTML = path('M120 95V189Q230 276 340 189V95H310V171Q230 237 150 171V95Z') +
    rect(92,77,56,32) + rect(312,77,115,32) + rect(390,63,50,60) +
    `<g class="moving">${rect(222,12,16,83,'blade')}${path('M230 78H163a15 15 0 0 0 0 30H230ZM230 78H297a15 15 0 0 1 0 30H230Z','blade')}</g>` +
    label(230,158,size + ' mm') + label(230,255,'Outside micrometer');
  read('bore-result',`Transferred diameter at the ${['mouth','middle','base'][depth]} of the bore is ${size} mm. Select a depth to repeat.`,true);
  el('transfer').disabled = true;
};

if (embedded) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    parent.postMessage({type:'fitter:topic-ready',id:'06-templates-and-gauges'},location.origin);
  }));
}
