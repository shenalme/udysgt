import { createElement, useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/scroll';
import { store } from '../lib/store';

type Props = {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  /** Words to tint with the cyan → green gradient. */
  highlight?: string[];
  /** 'scroll' reveals when scrolled into view; 'load' plays after `delay` seconds. */
  mode?: 'scroll' | 'load';
  delay?: number;
  /** Scrub the reveal with scroll instead of playing once. */
  scrub?: boolean;
  id?: string;
};

const C1 = [0, 200, 217], C2 = [102, 214, 179];
const mixColor = (t: number) => `rgb(${C1.map((c, i) => Math.round(c + (C2[i] - c) * t)).join(',')})`;

/** Kinetic typography: per-character 3D reveal. Accessible text lives on the element's aria-label. */
export function Kinetic({ text, as = 'h2', className = '', highlight = [], mode = 'scroll', delay = 0, scrub = false, id }: Props) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chars = el.querySelectorAll<HTMLElement>('.k-char');
    if (store.reduced) { gsap.set(chars, { opacity: 1 }); return; }
    const from = { yPercent: 115, rotateX: -75, opacity: 0 };
    const to = { yPercent: 0, rotateX: 0, opacity: 1, ease: 'expo.out', stagger: 0.016 };
    const tween = scrub
      ? gsap.fromTo(chars, from, { ...to, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 45%', scrub: 0.6 } })
      : gsap.fromTo(chars, from, {
          ...to, duration: 1.25, delay,
          scrollTrigger: mode === 'scroll' ? { trigger: el, start: 'top 85%', once: true } : undefined,
        });
    return () => { tween.scrollTrigger?.kill(); tween.kill(); };
  }, [mode, delay, scrub]);

  const lines = text.split('\n');
  return createElement(
    as,
    { ref, id, className: `kinetic ${className}`, 'aria-label': text.replace(/\n/g, ' ') },
    lines.map((line, li) => (
      <span key={li} aria-hidden="true" className="k-line">
        {li > 0 ? ' ' : null}
        {line.split(' ').map((word, wi, arr) => {
          const hl = highlight.includes(word.replace(/[.,]/g, ''));
          const len = word.length;
          return (
            <span key={wi}>
              <span className="k-word">
                {[...word].map((ch, ci) => {
                  return (
                    <span key={ci} className="k-char" style={hl ? { color: mixColor(ci / Math.max(1, len - 1)) } : undefined}>
                      {ch}
                    </span>
                  );
                })}
              </span>
              {wi < arr.length - 1 ? ' ' : null}
            </span>
          );
        })}
      </span>
    )),
  );
}
