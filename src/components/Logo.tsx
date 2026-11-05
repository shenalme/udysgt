/** SGT mark: a globe (circle + meridian + equator) with an orbiting node — original geometric mark. */
export function Logo({ animate = true, word = true, className = '' }: { animate?: boolean; word?: boolean; className?: string }) {
  return (
    <span className={`logo ${animate ? '' : 'logo--static'} ${className}`}>
      <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="sgtGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00C8D9" />
            <stop offset="1" stopColor="#66D6B3" />
          </linearGradient>
        </defs>
        <circle className="logo__draw" pathLength={1} cx="20" cy="20" r="13" stroke="url(#sgtGrad)" strokeWidth="1.8" />
        <ellipse className="logo__draw" pathLength={1} cx="20" cy="20" rx="5.6" ry="13" stroke="#C6D5E2" strokeOpacity=".75" strokeWidth="1.2" />
        <path className="logo__draw" pathLength={1} d="M7 20h26" stroke="#C6D5E2" strokeOpacity=".6" strokeWidth="1.2" />
        <path className="logo__draw" pathLength={1} d="M4.5 27.5C10 35 30 35 36.5 21" stroke="url(#sgtGrad)" strokeWidth="1.2" strokeLinecap="round" />
        <circle className="logo__node" cx="36.5" cy="21" r="2.6" fill="#66D6B3" />
      </svg>
      {word && <span className="logo__word">SGT</span>}
    </span>
  );
}
