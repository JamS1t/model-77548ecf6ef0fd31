import type { WorldAPI } from './scene/world';

const $ = <T extends HTMLElement = HTMLElement>(s: string): T => document.querySelector(s) as T;
const $$ = <T extends HTMLElement = HTMLElement>(s: string): T[] => Array.from(document.querySelectorAll(s));

const SPECS_TEXT = `AETHER ONE — TECHNICAL SPECIFICATION SHEET
==========================================
Dimensions      148 x 34 mm
Weight          214 g
Cell            Arc-Core solid-state H2
Output          100 W continuous / 400 W peak
Capacity        1.2 kWh effective
Runtime         72 h typical use
Recharge        Ambient harvest / USB-C PD 240 W
Shell           Grade-5 titanium unibody (Ti-6Al-4V)
Lens            Sapphire crystal
Sealing         IP68 / MIL-STD-810G
Radios          BLE 5.4, UWB finding
Warranty        10 years

Aether Energy Corp. (c) 2027 — aether.energy`;

function initLoader(): void {
  const loader = $('#loader');
  const pct = $('#lpct');
  const start = performance.now();
  const DUR = 900;
  let raf = 0;
  const step = () => {
    const t = Math.min(1, (performance.now() - start) / DUR);
    const e = 1 - Math.pow(1 - t, 3);
    pct.textContent = String(Math.round(e * 100)).padStart(2, '0');
    if (t < 1) raf = requestAnimationFrame(step);
  };
  step();

  Promise.all([
    document.fonts.ready,
    new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
  ]).then(() => {
    const wait = Math.max(0, DUR - (performance.now() - start));
    window.setTimeout(() => {
      cancelAnimationFrame(raf);
      pct.textContent = '100';
      loader.classList.add('done');
      document.body.classList.add('ready');
      window.dispatchEvent(new Event('aether:ready'));
    }, wait + 120);
  });
}

function initReveals(): void {
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          (en.target as HTMLElement).classList.add('in');
          io.unobserve(en.target);
        }
      }
    },
    { threshold: 0.18, rootMargin: '0px 0px -8% 0px' }
  );
  $$('[data-reveal]').forEach((n) => io.observe(n));
}

function initCounters(): void {
  const els = $$('[data-count]');
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target as HTMLElement;
        io.unobserve(el);
        const to = parseFloat(el.dataset.count || '0');
        const start = performance.now();
        const DUR = 1300;
        const step = () => {
          const t = Math.min(1, (performance.now() - start) / DUR);
          const e = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(to * e));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.5 }
  );
  els.forEach((n) => io.observe(n));
}

function initNav(): void {
  const nav = $('#nav');
  let lastY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      nav.classList.toggle('scrolled', y > 30);
      if (y > lastY && y > 420 && !document.body.classList.contains('menu-open')) {
        nav.classList.add('hidden-up');
      } else {
        nav.classList.remove('hidden-up');
      }
      lastY = y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      $('#progress').style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    },
    { passive: true }
  );

  const links = $$('#nav .links a');
  const sections = links
    .map((a) => document.getElementById(a.getAttribute('href')!.slice(1)))
    .filter((x): x is HTMLElement => !!x);
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const id = '#' + en.target.id;
        links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === id));
      }
    },
    { rootMargin: '-40% 0px -55% 0px' }
  );
  sections.forEach((s) => io.observe(s));
}

function smoothTo(hash: string): void {
  const el = document.getElementById(hash.slice(1));
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initAnchorScroll(): void {
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute('href')!;
    if (href.length < 2) return;
    e.preventDefault();
    smoothTo(href);
    document.body.classList.remove('menu-open');
    $('#burger').setAttribute('aria-expanded', 'false');
  });
}

function initMenu(): void {
  const burger = $('#burger');
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', String(open));
    $('#menu').setAttribute('aria-hidden', String(!open));
  });
}

function initModal(): void {
  const modal = $('#modal');
  const form = $<HTMLFormElement>('#rsv-form');
  const done = $('#rsv-done');
  const email = $('#rsv-email') as HTMLInputElement;
  const err = $('#rsv-err');

  const open = () => {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    form.hidden = false;
    err.hidden = true;
    window.setTimeout(() => email.focus(), 380);
  };
  const close = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      form.reset();
      form.hidden = false;
      done.hidden = true;
    }, 450);
  };

  $$('[data-open-reserve]').forEach((b) => b.addEventListener('click', open));
  $$('[data-close-reserve]').forEach((b) => b.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) close();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
    if (!ok) {
      err.hidden = false;
      email.focus();
      return;
    }
    err.hidden = true;
    form.hidden = true;
    done.hidden = false;
  });
}

function initDownload(): void {
  $('#specdl').addEventListener('click', () => {
    const blob = new Blob([SPECS_TEXT], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aether-one-specsheet.txt';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
}

function initParallax(world: WorldAPI): void {
  const els = $$('[data-parallax]');
  if (world.reducedMotion()) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const c = r.top + r.height / 2 - vh / 2;
      const sp = parseFloat(el.dataset.parallax || '0');
      el.style.transform = `translateX(-50%) translateY(${(-c * sp).toFixed(1)}px)`;
    }
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!raf) raf = requestAnimationFrame(update);
    },
    { passive: true }
  );
  update();
}

function initTechHud(world: WorldAPI): void {
  const tech = $('#tech');
  const readout = $('#readout');
  const readoutV = $('#readout-v');
  const tpl = $('#label-tpl') as HTMLTemplateElement;

  interface Lbl { node: HTMLElement; part: 'lens' | 'core' | 'shell'; text: string; sub: string; flip: boolean }
  const defs: Lbl[] = [
    { node: tpl.content.firstElementChild!.cloneNode(true) as HTMLElement, part: 'lens', text: 'Emitter Lens', sub: 'sapphire · photon gate', flip: true },
    { node: tpl.content.firstElementChild!.cloneNode(true) as HTMLElement, part: 'shell', text: 'Titanium Shell', sub: 'unibody · EMI sealed', flip: false },
    { node: tpl.content.firstElementChild!.cloneNode(true) as HTMLElement, part: 'core', text: 'Arc Core', sub: 'plasma · 12 000 K', flip: true }
  ];
  for (const d of defs) {
    d.node.querySelector('.tl-txt b')!.textContent = d.text;
    d.node.querySelector('.tl-txt i')!.textContent = d.sub;
    if (d.flip) d.node.style.flexDirection = 'row-reverse';
    tech.appendChild(d.node);
  }

  let inView = false;
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) inView = en.isIntersecting;
      readout.classList.toggle('active', inView);
    },
    { threshold: 0.02 }
  );
  io.observe(tech);

  const pt = { x: 0, y: 0 };
  world.onFrame(({ ex }) => {
    readoutV.textContent = String(Math.round(Math.min(1, Math.max(0, ex)) * 100)).padStart(3, '0') + '%';
    const show = inView && ex > 0.42;
    for (const d of defs) {
      d.node.classList.toggle('on', show);
      if (!show) continue;
      world.projectPart(d.part, pt);
      d.node.style.left = pt.x + 'px';
      d.node.style.top = pt.y + 'px';
      if (d.flip) d.node.style.transform = 'translate(calc(-100% - 14px), -50%)';
      else d.node.style.transform = 'translate(14px, -50%)';
    }
  });
}

export function initUI(world: WorldAPI): void {
  initLoader();
  initReveals();
  initCounters();
  initNav();
  initAnchorScroll();
  initMenu();
  initModal();
  initDownload();
  initParallax(world);
  initTechHud(world);
}
