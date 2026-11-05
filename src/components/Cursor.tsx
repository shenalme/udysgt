import { useEffect, useRef } from 'react';

/** Subtle desktop cursor: a lagging ring that expands over interactive elements. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return;
    const el = ref.current!;
    const ring = el.querySelector<HTMLElement>('.cursor__ring')!;
    const dot = el.querySelector<HTMLElement>('.cursor__dot')!;
    let x = -100, y = -100, rx = x, ry = y, raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      el.classList.remove('is-hidden');
      const t = e.target as HTMLElement;
      el.classList.toggle('is-hover', !!t.closest?.('a, button, [data-cursor], input, textarea, .card'));
    };
    const leave = () => el.classList.add('is-hidden');
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <div ref={ref} className="cursor is-hidden" aria-hidden="true">
      <div className="cursor__ring" />
      <div className="cursor__dot" />
    </div>
  );
}
