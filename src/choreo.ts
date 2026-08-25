export interface Pose {
  cx: number; cy: number; cz: number;
  ly: number;
  dx: number; dy: number; s: number;
  rx: number; ry: number;
  ex: number; gl: number; dim: number;
}

export const KEYS = ['cx', 'cy', 'cz', 'ly', 'dx', 'dy', 's', 'rx', 'ry', 'ex', 'gl', 'dim'] as const;

function pose(v: [number, number, number, number, number, number, number, number, number, number, number, number]): Pose {
  return { cx: v[0], cy: v[1], cz: v[2], ly: v[3], dx: v[4], dy: v[5], s: v[6], rx: v[7], ry: v[8], ex: v[9], gl: v[10], dim: v[11] };
}

const DESKTOP: Record<string, Pose> = {
  hero: pose([0, 0.12, 7.6, 0.05, 1.75, -0.15, 1.0, -0.16, 0.4, 0, 0.5, 0]),
  design: pose([-1.2, 0.35, 7.2, 0.15, -2.05, 0.05, 0.74, 0.1, 2.7, 0, 0.38, 0.04]),
  features: pose([2.0, 0.18, 6.8, 0.1, 1.95, 0.02, 0.78, -0.04, 4.6, 0, 0.36, 0.02]),
  techIn: pose([0, 0.3, 8.8, 0.1, 0, -0.05, 0.9, 0.03, 5.9, 0, 0.5, 0.08]),
  peak: pose([0, 0.5, 7.8, 0.45, 0, 0.12, 0.95, -0.05, 7.2, 1, 0.55, 0.12]),
  specs: pose([0.4, 0.15, 9.4, 0.3, 4.35, 0.35, 0.44, 0.24, 8.6, 0.12, 0.3, 0.3]),
  story: pose([0, 0.05, 6.4, 0.05, 0, 0.02, 0.78, -0.02, 10.2, 0, 1.0, 0.2]),
  cta: pose([0, 0.4, 7.2, -0.1, 0, -0.78, 0.55, 0.02, 11.6, 0, 0.9, 0.1])
};

const MOBILE: Record<string, Pose> = {
  hero: pose([0, 0.1, 8.9, -0.15, 0, -0.95, 0.55, -0.14, 0.4, 0, 0.5, 0]),
  design: pose([-0.9, 0.55, 11.0, 0.3, 0.55, 0.35, 0.5, 0.08, 2.7, 0, 0.36, 0.12]),
  features: pose([0.8, 0.15, 11.5, 0.05, 0, 0.05, 0.46, -0.04, 4.6, 0, 0.34, 0.18]),
  techIn: pose([0, 0.3, 10.4, 0.1, 0, 0, 0.66, 0.03, 5.9, 0, 0.5, 0.08]),
  peak: pose([0, 0.5, 9.0, 0.5, 0, 0.25, 0.7, -0.05, 7.2, 1, 0.55, 0.12]),
  specs: pose([0, 0.2, 11.6, 0.75, 0, 1.5, 0.36, 0.22, 8.6, 0.1, 0.28, 0.28]),
  story: pose([0, 0.05, 7.8, 0.1, 0, 0.15, 0.58, -0.02, 10.2, 0, 0.9, 0.28]),
  cta: pose([0, 0.45, 8.8, 0.05, 0, 0.12, 0.34, 0.02, 11.6, 0, 0.6, 0.32])
};

let anchors: { at: number; p: Pose }[] = [];
let dirty = true;
let mobile = false;

export function invalidate(): void {
  dirty = true;
}

export function setMobile(v: boolean): void {
  if (mobile !== v) {
    mobile = v;
    dirty = true;
  }
}

function el(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

function build(): void {
  const vh = window.innerHeight;
  const top = (id: string) => el(id).offsetTop;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  const techH = Math.max(0, el('tech').offsetHeight - vh);
  const names = ['hero', 'design', 'features', 'techIn', 'peak', 'specs', 'story', 'cta'];
  const set = mobile ? MOBILE : DESKTOP;
  const raw = [
    0,
    top('design') - vh * 0.18,
    top('features') - vh * 0.15,
    top('tech') - vh * 0.1,
    top('tech') + techH * 0.52,
    top('specs') - vh * 0.12,
    top('story') - vh * 0.12,
    maxScroll
  ];
  anchors = names.map((n, i) => ({ at: i === 0 ? 0 : Math.max(1, raw[i]), p: set[n] }));
  for (let i = 1; i < anchors.length; i++) {
    if (anchors[i].at <= anchors[i - 1].at) anchors[i].at = anchors[i - 1].at + 1;
  }
  dirty = false;
}

const out: Pose = { ...DESKTOP.hero };

export function sample(y: number): Pose {
  if (dirty) build();
  const n = anchors.length;
  if (y <= anchors[0].at) return copy(anchors[0].p);
  for (let i = 0; i < n - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (y < b.at || i === n - 2) {
      const t = Math.min(1, Math.max(0, (y - a.at) / (b.at - a.at)));
      const e = t * t * (3 - 2 * t);
      for (const k of KEYS) {
        out[k] = a.p[k] + (b.p[k] - a.p[k]) * e;
      }
      return out;
    }
  }
  return copy(anchors[n - 1].p);
}

function copy(p: Pose): Pose {
  for (const k of KEYS) out[k] = p[k];
  return out;
}
