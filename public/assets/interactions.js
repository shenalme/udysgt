const quietMotion = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('[data-cycle]').forEach(figure => {
  const stages = [...figure.querySelectorAll('[data-cycle-step]')];
  const play = figure.querySelector('[data-cycle-play]');
  const panel = figure.querySelector('[data-cycle-detail]');
  const heading = figure.querySelector('[data-cycle-heading]');
  const description = figure.querySelector('[data-cycle-description]');
  const link = figure.querySelector('[data-cycle-link]');
  let current = 0;
  let timer;

  function select(index) {
    current = (index + stages.length) % stages.length;
    const chosen = stages[current];
    figure.dataset.current = chosen.dataset.cycleStep;
    stages.forEach((stage, position) => stage.setAttribute('aria-pressed', String(position === current)));
    heading.textContent = chosen.dataset.heading;
    description.textContent = chosen.dataset.description;
    link.textContent = chosen.dataset.linkLabel;
    link.setAttribute('href', chosen.dataset.link);
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    figure.dataset.playing = 'false';
    play.textContent = 'Play cycle';
    play.setAttribute('aria-pressed', 'false');
    panel.setAttribute('aria-live', 'polite');
  }

  stages.forEach((stage, index) => {
    stage.disabled = false;
    stage.addEventListener('click', () => { stop(); select(index); });
    stage.addEventListener('keydown', event => {
      const destinations = {ArrowRight:index + 1, ArrowDown:index + 1, ArrowLeft:index - 1, ArrowUp:index - 1, Home:0, End:stages.length - 1};
      if (!(event.key in destinations)) return;
      event.preventDefault();
      stop();
      select(destinations[event.key]);
      stages[current].focus();
    });
  });

  play.hidden = quietMotion.matches;
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (quietMotion.matches) return;
    figure.dataset.playing = 'true';
    play.textContent = 'Pause cycle';
    play.setAttribute('aria-pressed', 'true');
    panel.setAttribute('aria-live', 'off');
    timer = setInterval(() => select(current + 1), 4200);
  });
  quietMotion.addEventListener('change', () => { stop(); play.hidden = quietMotion.matches; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) stop();
    }, {threshold:.15});
    visibility.observe(figure);
  }
});

// Animate once on arrival, without hiding content or changing its layout.
if (!quietMotion.matches && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
  const arrivals = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      arrivals.unobserve(entry.target);
      if (quietMotion.matches) return;
      entry.target.animate([
        {opacity:.65,transform:'translateY(12px)'},
        {opacity:1,transform:'translateY(0)'}
      ], {duration:480,easing:'cubic-bezier(.2,.7,.3,1)'});
    });
  }, {threshold:.12});
  document.querySelectorAll('.service-card,.plain-feature,.reason-grid article').forEach(element => arrivals.observe(element));
}
