import { m, useMotionValue, useSpring } from 'motion/react';
import type { ReactNode } from 'react';
import { store } from '../lib/store';

type Props = {
  children: ReactNode;
  variant?: 'primary' | 'ghost';
  size?: 'md' | 'sm';
  href?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  strength?: number;
};

const spring = { stiffness: 220, damping: 18, mass: 0.6 };

/** Magnetic button: the shell is pulled toward the pointer, the label follows a little further. */
export function Magnetic({ children, variant = 'primary', size = 'md', href, onClick, type = 'button', disabled, className = '', strength = 0.32 }: Props) {
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, spring), sy = useSpring(y, spring);
  const ix = useSpring(useMotionValue(0), spring), iy = useSpring(useMotionValue(0), spring);

  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (store.reduced || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    x.set(dx * strength); y.set(dy * strength);
    ix.set(dx * strength * 0.35); iy.set(dy * strength * 0.35);
  };
  const leave = () => { x.set(0); y.set(0); ix.set(0); iy.set(0); };

  const cls = `btn btn--${variant} ${size === 'sm' ? 'btn--sm' : ''} ${className}`;
  const inner = <m.span className="btn__inner" style={{ x: ix, y: iy }}>{children}</m.span>;
  const common = { className: cls, style: { x: sx, y: sy }, onPointerMove: move, onPointerLeave: leave, 'data-cursor': 'hover' };

  if (href)
    return (
      <m.a {...common} href={href} onClick={(e) => { if (onClick) { e.preventDefault(); onClick(); } }}>
        {inner}
      </m.a>
    );
  return (
    <m.button {...common} type={type} onClick={onClick} disabled={disabled}>
      {inner}
    </m.button>
  );
}

export const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
