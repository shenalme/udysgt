// Scene layout per section, for landscape and portrait viewports.
// Index matches SECTION_IDS: 0 hero, 1 challenge, 2 ecosystem, 3 capabilities,
// 4 digital twin, 5 solutions, 6 approach, 7 vision, 8 contact.

export type V3 = [number, number, number];
export type Key = { cam: V3; target: V3; globe: V3; globeScale: number; globeAlpha: number };

export const GLOBE_R = 1.5;

const L: Key[] = [
  { cam: [0, 0, 6.2], target: [0, 0, 0], globe: [1.95, -0.05, 0], globeScale: 0.86, globeAlpha: 1 },
  { cam: [0, 0.3, 2.4], target: [0, -0.2, -6], globe: [1.1, 0, -0.6], globeScale: 2.7, globeAlpha: 0 },
  { cam: [0, 0.15, 7.2], target: [0, 0, 0], globe: [0, 0, -9], globeScale: 1, globeAlpha: 0 },
  { cam: [0, 1.5, 6.6], target: [0, -0.6, -3], globe: [0, -2, -10], globeScale: 1, globeAlpha: 0 },
  { cam: [0.3, 0.25, 7.2], target: [0, 0, 0], globe: [0, -2, -10], globeScale: 1, globeAlpha: 0 },
  { cam: [0, 0, 8.2], target: [0, -0.15, 0], globe: [0, -2, -10], globeScale: 1, globeAlpha: 0 },
  { cam: [0, 0.8, 7], target: [0, -0.3, -3], globe: [0, -5, -4], globeScale: 2, globeAlpha: 0 },
  { cam: [0, 0, 6.2], target: [0, -0.35, 0], globe: [0, -4.25, -0.4], globeScale: 2.05, globeAlpha: 1 },
  { cam: [0, 0, 6.2], target: [0, 0, 0], globe: [0, -4.95, -1.6], globeScale: 2.0, globeAlpha: 0.7 },
];

const P: Key[] = [
  { cam: [0, 0, 6.2], target: [0, 0, 0], globe: [0, 2.95, 0], globeScale: 0.6, globeAlpha: 1 },
  { cam: [0, 0.3, 2.4], target: [0, -0.2, -6], globe: [0, 1.2, -0.6], globeScale: 2.4, globeAlpha: 0 },
  { cam: [0, 0, 7.2], target: [0, 0, 0], globe: [0, 0, -9], globeScale: 1, globeAlpha: 0 },
  { cam: [0, 1.5, 6.6], target: [0, -0.6, -3], globe: [0, -2, -10], globeScale: 1, globeAlpha: 0 },
  { cam: [0.2, 0.2, 7.4], target: [0, 0, 0], globe: [0, -2, -10], globeScale: 1, globeAlpha: 0 },
  { cam: [0, 0, 8.2], target: [0, -0.1, 0], globe: [0, -2, -10], globeScale: 1, globeAlpha: 0 },
  { cam: [0, 0.8, 7], target: [0, -0.3, -3], globe: [0, -6, -4], globeScale: 2, globeAlpha: 0 },
  { cam: [0, 0, 6.2], target: [0, -0.3, 0], globe: [0, -3.9, -0.4], globeScale: 1.55, globeAlpha: 1 },
  { cam: [0, 0, 6.2], target: [0, 0, 0], globe: [0, -5.2, -1.6], globeScale: 1.6, globeAlpha: 0.7 },
];

export function keys(portrait: boolean) {
  return portrait ? P : L;
}

export function ecoPositions(portrait: boolean): V3[] {
  return portrait
    ? [[-1.05, 2.05, 0], [-1.05, -0.25, 0], [-1.05, -2.55, 0]]
    : [[-2.75, -0.45, 0], [0, -0.45, 0], [2.75, -0.45, 0]];
}

export function turbineTransform(portrait: boolean) {
  return portrait ? { pos: [0, 0.05, 0] as V3, scale: 0.72 } : { pos: [1.9, -0.22, 0] as V3, scale: 0.8 };
}

/** Solutions network: 3 cores (E, M, D) and 6 application nodes. */
export function solutionNodes(portrait: boolean) {
  if (portrait) {
    const c: V3 = [0, -2.1, 0];
    const cores: V3[] = [[c[0] - 0.55, c[1] - 0.35, 0], [c[0] + 0.55, c[1] - 0.35, 0], [c[0], c[1] + 0.6, 0]];
    const apps: V3[] = [
      [-1.5, 0.45, -0.3], [1.5, 0.45, -0.3],
      [-1.75, -2.1, 0.2], [1.75, -2.1, 0.2],
      [-1.5, -4.5, -0.3], [1.5, -4.5, -0.3],
    ];
    return { cores, apps, align: ['below', 'below', 'below', 'below', 'below', 'below'] as const };
  }
  const c: V3 = [0, -0.95, 0];
  const cores: V3[] = [[c[0] - 0.68, c[1] - 0.4, 0], [c[0] + 0.68, c[1] - 0.4, 0], [c[0], c[1] + 0.76, 0]];
  const apps: V3[] = [
    [-2.55, 0.15, -0.4], [2.55, 0.15, -0.4],
    [-2.9, -0.95, 0.25], [2.9, -0.95, 0.25],
    [-2.55, -2.05, -0.4], [2.55, -2.05, -0.4],
  ];
  return { cores, apps, align: ['left', 'right', 'left', 'right', 'left', 'right'] as const };
}

/**
 * Map app index (in layout order) → content index. Layout alternates left/right,
 * content lists the six application areas in brief order.
 */
export const APP_ORDER = [0, 1, 2, 3, 4, 5];
