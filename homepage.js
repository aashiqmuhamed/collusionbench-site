// Illustrate access to evidence; no scores or experimental outcomes are simulated.
(() => {
  const demo = document.querySelector('.evidence-demo');
  if (!demo) return;
  const views = {
    public: {
      records: ['public', 'artifacts'],
      description: 'Public messages, tool calls and results, and final artifacts reach the monitor.',
    },
    private: {
      records: ['public', 'private', 'artifacts'],
      description: 'The public trace and recorded private messages reach the monitor.',
    },
    service: {
      records: ['service', 'artifacts'],
      description: 'Application records and logs reach the monitor, together with final artifacts.',
    },
    artifacts: {
      records: ['artifacts'],
      description: 'Only files and other final outputs retained at the end of the workflow reach the monitor.',
    },
  };
  const description = demo.querySelector('.view-description');
  const selector = demo.querySelector('.view-selector');
  selector.hidden = false;
  const buttons = [...selector.querySelectorAll('button')];
  // Transitions stay off until someone uses the diagram; see site.css.
  const enableTransitions = () => demo.classList.add('is-ready');
  demo.addEventListener('pointerenter', enableTransitions, { once: true });
  demo.addEventListener('focusin', enableTransitions, { once: true });
  buttons.forEach(button => button.addEventListener('click', () => {
    const view = views[button.dataset.view];
    demo.dataset.view = button.dataset.view;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    demo.querySelectorAll('[data-record]').forEach(item => {
      item.classList.toggle('is-visible', view.records.includes(item.dataset.record));
    });
    description.textContent = view.description;
  }));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = demo.querySelector('.motion-toggle');
  let play = !reducedMotion.matches;
  let inView = true;
  const updateMotion = () => {
    demo.dataset.motion = play && inView && !document.hidden ? 'playing' : 'paused';
    toggle.textContent = play ? 'Pause motion' : 'Play motion';
    toggle.dataset.state = play ? 'playing' : 'paused';
  };
  toggle.hidden = false;
  toggle.addEventListener('click', () => { play = !play; updateMotion(); });
  reducedMotion.addEventListener('change', () => {
    play = !reducedMotion.matches;
    updateMotion();
  });
  document.addEventListener('visibilitychange', updateMotion);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      updateMotion();
    }).observe(demo);
  }
  updateMotion();
})();
