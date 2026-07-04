/**
 * Client island for the VO2 max & fitness age calculator: read inputs → estimate
 * VO2 (vo2.ts) → percentile / fitness age / category (norms.ts) → render a
 * gauge, figures, and a verdict. Result state round-trips through the URL hash.
 */
import { estimateVo2, parseTime, adjustWearable, type Sex, type TestType, type Device } from '../lib/vo2';
import { percentile, fitnessAge, category } from '../lib/norms';

const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document): T => root.querySelector(sel) as T;
const byId = (id: string): HTMLInputElement => document.getElementById(id) as HTMLInputElement;

const testSel = byId('test');
const hint = $('#tool-hint');
const results = $('#results');
const wearNote = $('.wearable-note');

/** Which fields each test needs (age + sex are always shown). */
const FIELDS: Record<TestType, string[]> = {
  wearable: ['vo2', 'device'],
  rockport: ['weight', 'time', 'hr'],
  'cooper15-simple': ['time'],
  george15: ['weight', 'time'],
  cooper12: ['distance'],
  george1mile: ['weight', 'time', 'hr'],
  step: ['hr'],
};

const num = (v: string): number => Number(String(v).replace(/[^0-9.]/g, ''));

function syncFields(): void {
  const test = testSel.value as TestType;
  const show = new Set(['age', 'sex', ...FIELDS[test]]);
  for (const wrap of document.querySelectorAll<HTMLElement>('[data-for]')) {
    wrap.hidden = !show.has(wrap.dataset.for!);
  }
  // contextual labels
  $('#time-label').textContent = test === 'cooper15-simple' || test === 'george15' ? '1.5-mile time (mm:ss)' : test === 'george1mile' ? '1-mile jog time (mm:ss)' : 'Mile walk time (mm:ss)';
  $('#hr-label').textContent = test === 'step' ? 'Recovery heart rate (bpm)' : 'Ending heart rate (bpm)';
}

// -------------------------------------------------------------- gauge

const GAUGE_NS = 'http://www.w3.org/2000/svg';
function polar(cx: number, cy: number, r: number, pctAngleDeg: number): [number, number] {
  const rad = (pctAngleDeg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)];
}
function arcPath(cx: number, cy: number, r: number, fromPct: number, toPct: number): string {
  // percentile 0→180° (left), 100→0° (right)
  const a0 = 180 - (fromPct / 100) * 180;
  const a1 = 180 - (toPct / 100) * 180;
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

function renderGauge(pct: number): void {
  const svg = $('.gauge');
  const cx = 100;
  const cy = 100;
  const r = 84;
  const [nx, ny] = polar(cx, cy, r - 4, 180 - (pct / 100) * 180);
  svg.innerHTML =
    `<defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0" stop-color="#FF4D6D"/><stop offset="0.5" stop-color="#FFC24B"/><stop offset="1" stop-color="#9BE845"/>` +
    `</linearGradient></defs>` +
    `<path d="${arcPath(cx, cy, r, 0, 100)}" fill="none" stroke="#252b36" stroke-width="14" stroke-linecap="round"/>` +
    `<path d="${arcPath(cx, cy, r, 0, Math.max(1, pct))}" fill="none" stroke="url(#gg)" stroke-width="14" stroke-linecap="round"/>` +
    `<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="5" fill="#fff"/>`;
}

// -------------------------------------------------------------- compute

interface Parsed {
  test: TestType;
  age: number;
  sex: Sex;
}

function readCommon(): Parsed | null {
  const age = num(byId('age').value);
  const sex = byId('sex').value as Sex;
  if (!age || age < 18 || age > 79) return null;
  return { test: testSel.value as TestType, age, sex };
}

function update(): void {
  syncFields();
  wearNote.textContent = '';
  const common = readCommon();
  if (!common) {
    fail('Enter an age between 18 and 79 to compare against the reference norms.');
    return;
  }
  const { test, age, sex } = common;

  const weightRaw = num(byId('weight').value);
  const unit = byId('weight-unit').value;
  const est = estimateVo2({
    test,
    sex,
    age,
    weightLb: unit === 'lb' ? weightRaw : weightRaw * 2.2046226218,
    weightKg: unit === 'kg' ? weightRaw : weightRaw / 2.2046226218,
    timeMin: byId('time').value ? parseTime(byId('time').value) : undefined,
    distanceM: num(byId('distance').value) || undefined,
    hr: num(byId('hr').value) || undefined,
    vo2: num(byId('vo2').value) || undefined,
  });

  if (est.error) {
    fail(est.error);
    return;
  }

  let vo2 = est.vo2;
  if (test === 'wearable') {
    const device = byId('device').value as Device;
    const adj = adjustWearable(vo2, device);
    if (device === 'apple') {
      vo2 = adj.mid;
      wearNote.textContent = `Adjusted from your watch's ${est.vo2} to ~${adj.mid} (range ${adj.low}–${adj.high}). ${adj.note}`;
    } else {
      wearNote.textContent = adj.note;
    }
  }

  const pct = percentile(vo2, age, sex);
  const fAge = fitnessAge(vo2, sex);
  const cat = category(pct);

  results.hidden = false;
  hint.hidden = true;
  $('.r-vo2').textContent = String(vo2);
  $('.r-fitage').textContent = fAge <= 20 ? '≤20' : String(fAge);
  $('.r-pct').textContent = ordinal(pct);
  $('.r-cat').textContent = cat;
  renderGauge(pct);

  const diff = age - fAge;
  const ageWord = diff > 1 ? `${diff} years younger` : diff < -1 ? `${Math.abs(diff)} years older` : 'right around';
  $('.r-verdict').innerHTML =
    `Your estimated VO₂ max is <strong>${vo2}</strong>, which puts your fitness age at ` +
    `<strong>${fAge <= 20 ? '20 or under' : fAge}</strong> — ${diff > 1 || diff < -1 ? `<strong>${ageWord}</strong> than your actual age` : `<strong>about your actual age</strong>`}. ` +
    `You're fitter than about <strong>${pct}%</strong> of ${sex === 'male' ? 'men' : 'women'} your age (<strong>${cat}</strong>). ` +
    `See <a href="/how-to-improve-vo2-max/">how to raise it</a>.`;

  writeHash({ test, age, sex, weightRaw, unit });
}

function fail(msg: string): void {
  results.hidden = true;
  hint.hidden = false;
  hint.textContent = msg;
}

const ordinal = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

// -------------------------------------------------------------- hash

function writeHash(p: { test: TestType; age: number; sex: Sex; weightRaw: number; unit: string }): void {
  const q = new URLSearchParams({ t: p.test, a: String(p.age), s: p.sex });
  const map: [string, string][] = [
    ['vo2', 'vo2'],
    ['device', 'dev'],
    ['weight', 'w'],
    ['weight-unit', 'wu'],
    ['time', 'tm'],
    ['distance', 'd'],
    ['hr', 'hr'],
  ];
  for (const [id, key] of map) {
    const v = byId(id).value;
    if (v && !byId(id).closest('[data-for]')?.hidden) q.set(key, v);
  }
  history.replaceState(null, '', '#' + q.toString());
}

function restore(): void {
  const q = new URLSearchParams(location.hash.slice(1));
  if ([...q.keys()].length) {
    if (q.get('t')) testSel.value = q.get('t')!;
    syncFields();
    const set = (id: string, key: string) => {
      const v = q.get(key);
      if (v !== null) byId(id).value = v;
    };
    set('age', 'a');
    set('sex', 's');
    set('vo2', 'vo2');
    set('device', 'dev');
    set('weight', 'w');
    set('weight-unit', 'wu');
    set('time', 'tm');
    set('distance', 'd');
    set('hr', 'hr');
  }
  update();
}

// -------------------------------------------------------------- actions

$('#btn-share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    const b = $('#btn-share');
    const t = b.textContent;
    b.textContent = '✓ Copied';
    setTimeout(() => (b.textContent = t), 1500);
  } catch {
    prompt('Copy your link:', location.href);
  }
});

$('#btn-card').addEventListener('click', () => {
  const vo2 = $('.r-vo2').textContent || '';
  const fage = $('.r-fitage').textContent || '';
  const pct = $('.r-pct').textContent || '';
  const cat = $('.r-cat').textContent || '';
  if (!vo2) return;

  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const x = c.getContext('2d')!;
  x.fillStyle = '#0E1116';
  x.fillRect(0, 0, 1080, 1350);
  const grad = x.createLinearGradient(0, 0, 1080, 300);
  grad.addColorStop(0, '#FF4D6D');
  grad.addColorStop(1, '#C64BFF');
  x.fillStyle = grad;
  x.fillRect(0, 0, 1080, 12);

  x.textAlign = 'center';
  x.fillStyle = '#98A2B3';
  x.font = '600 34px "Hanken Grotesk", sans-serif';
  x.fillText('F I T A G E . I O', 540, 130);

  x.fillStyle = '#fff';
  x.font = '800 60px Archivo, sans-serif';
  x.fillText('MY FITNESS AGE', 540, 250);

  // big fitness age
  x.fillStyle = grad;
  x.font = '800 300px Archivo, sans-serif';
  x.fillText(fage, 540, 620);

  x.fillStyle = '#98A2B3';
  x.font = '600 40px "Hanken Grotesk", sans-serif';
  x.fillText('years', 540, 690);

  // stats row
  const box = (label: string, value: string, cx: number) => {
    x.fillStyle = '#171B22';
    x.fillRect(cx - 200, 800, 400, 200);
    x.fillStyle = '#98A2B3';
    x.font = '600 32px "Hanken Grotesk", sans-serif';
    x.fillText(label, cx, 870);
    x.fillStyle = '#fff';
    x.font = '800 80px Archivo, sans-serif';
    x.fillText(value, cx, 960);
  };
  box('VO₂ MAX', vo2, 300);
  box('PERCENTILE', pct, 780);

  x.fillStyle = '#9BE845';
  x.font = '800 64px Archivo, sans-serif';
  x.fillText(cat.toUpperCase() + ' FOR MY AGE', 540, 1120);

  x.fillStyle = '#98A2B3';
  x.font = '600 34px "Hanken Grotesk", sans-serif';
  x.fillText("What's yours? → fitage.io", 540, 1250);

  c.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-fitness-age.png';
    a.click();
    URL.revokeObjectURL(a.href);
  }, 'image/png');
});

// -------------------------------------------------------------- init

testSel.addEventListener('change', update);
for (const id of ['age', 'sex', 'vo2', 'device', 'weight', 'weight-unit', 'time', 'distance', 'hr']) {
  byId(id).addEventListener('input', update);
  byId(id).addEventListener('change', update);
}
window.addEventListener('hashchange', restore);
restore();
