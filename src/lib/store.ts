// Shared, non-reactive state bridging the DOM (scroll, pointer, hovers) and the WebGL scene.
// Written by scroll/pointer handlers, read every frame inside useFrame. No React re-renders.

export type Quality = 'high' | 'medium' | 'low';

export const SECTION_IDS = [
  'top',
  'about',
  'ecosystem',
  'capabilities',
  'digital-twins',
  'solutions',
  'approach',
  'vision',
  'contact',
] as const;

export const store = {
  /** Continuous position in the story: 0 = hero … 8 = contact. Integer when a section fills the view. */
  story: 0,
  /** Per-section local progress 0..1 while the section is scrolled through (useful for sticky scenes). */
  local: new Array(SECTION_IDS.length).fill(0) as number[],
  /** Normalised pointer, -1..1, y up. */
  pointer: { x: 0, y: 0 },
  /** Scroll velocity (px/frame-ish), smoothed. */
  velocity: 0,
  /** Hero intro animation 0..1. */
  intro: 0,
  reduced: false,
  quality: 'high' as Quality,
  portrait: false,
  /** Hover / selection states driven by the DOM. */
  ecoHover: -1,
  solutionActive: -1,
  /** DOM elements that the scene positions by projecting 3D anchors (labels that follow objects). */
  anchors: {} as Record<string, HTMLElement | null>,
};

export function setAnchor(key: string) {
  return (el: HTMLElement | null) => {
    store.anchors[key] = el;
  };
}
