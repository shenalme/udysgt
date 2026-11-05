import { AnimatePresence, m } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { company, nav } from '../content';
import { lockScroll, onProgress, scrollToId } from '../lib/scroll';
import { store } from '../lib/store';
import { Logo } from './Logo';
import { Arrow, Magnetic } from './Magnetic';

// Story index → nav item that should read as active.
const ACTIVE_FOR_STORY = [null, 'about', 'about', 'capabilities', 'digital-twins', 'solutions', 'solutions', 'vision', 'contact'];
const RAIL = ['Intro', 'Challenge', 'Ecosystem', 'Capabilities', 'Digital twins', 'Solutions', 'Approach', 'Vision', 'Contact'];
const RAIL_IDS = ['top', 'about', 'ecosystem', 'capabilities', 'digital-twins', 'solutions', 'approach', 'vision', 'contact'];

export function Nav() {
  const [active, setActive] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const pill = useRef<HTMLLIElement>(null);

  // Slide the active-state pill to the current link.
  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('.nav__link.is-active');
    const p = pill.current;
    if (!p) return;
    if (!el) { p.style.opacity = '0'; return; }
    p.style.opacity = '1';
    p.style.transform = `translateX(${el.offsetLeft}px)`;
    p.style.width = `${el.offsetWidth}px`;
  }, [active]);

  useEffect(
    () =>
      onProgress((p) => {
        if (bar.current) bar.current.style.transform = `scaleX(${p})`;
        const i = Math.round(store.story);
        setIdx(i);
        setActive(ACTIVE_FOR_STORY[i] ?? null);
        setScrolled(window.scrollY > 40);
      }),
    [],
  );

  useEffect(() => {
    lockScroll(open);
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); menuBtn.current?.focus(); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    lockScroll(false); // resume smooth scroll before navigating (menu may have paused it)
    requestAnimationFrame(() => scrollToId(id));
  };

  return (
    <>
      <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
        <a href="#top" aria-label="SGT — back to top" onClick={(e) => { e.preventDefault(); go('top'); }} data-cursor>
          <Logo />
        </a>
        <nav aria-label="Primary">
          <ul className="nav__links" ref={list}>
            <li aria-hidden="true" className="nav__pill" ref={pill} />
            {nav.map((n) => (
              <li key={n.id}>
                <a
                  href={`#${n.id}`}
                  className={`nav__link ${active === n.id ? 'is-active' : ''}`}
                  aria-current={active === n.id ? 'true' : undefined}
                  onClick={(e) => { e.preventDefault(); go(n.id); }}
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <span className="nav__cta">
          <Magnetic size="sm" variant="ghost" onClick={() => go('contact')} strength={0.2}>
            Get in touch <Arrow />
          </Magnetic>
        </span>
        <button
          ref={menuBtn}
          className="nav__menu-btn"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'} <i aria-hidden="true" />
        </button>
        <div ref={bar} className="nav__progress" aria-hidden="true" />
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            className="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ opacity: 0, clipPath: 'circle(0% at 90% 4%)' }}
            animate={{ opacity: 1, clipPath: 'circle(150% at 90% 4%)' }}
            exit={{ opacity: 0, clipPath: 'circle(0% at 90% 4%)' }}
            transition={{ duration: store.reduced ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <ol>
              {nav.map((n, i) => (
                <m.li
                  key={n.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <a href={`#${n.id}`} onClick={(e) => { e.preventDefault(); go(n.id); }}>
                    <span>0{i + 1}</span>
                    {n.label}
                  </a>
                </m.li>
              ))}
            </ol>
            <div className="mobile-menu__foot mono">
              <a href={`mailto:${company.email}`}>{company.email}</a>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <div className="rail" aria-label="Sections">
        {RAIL.map((label, i) => (
          <button key={label} className={idx === i ? 'is-active' : ''} onClick={() => go(RAIL_IDS[i])} aria-label={`Go to ${label}`}>
            <span>{String(i + 1).padStart(2, '0')} {label}</span>
            <i />
          </button>
        ))}
      </div>
    </>
  );
}
