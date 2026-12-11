document.addEventListener('DOMContentLoaded', () => {
  const portal = document.querySelector('.dyslexia-portal');
  const cards = document.querySelectorAll('.suggestion-card, .portal-tool-grid a');

  if (portal && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    portal.addEventListener('pointermove', (event) => {
      const bounds = portal.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      portal.style.setProperty('--portal-x', `${x * 5}px`);
      portal.style.setProperty('--portal-y', `${y * 5}px`);
      const orbit = portal.querySelector('.portal-orbit');
      if (orbit) orbit.style.transform = `translate(${x * 7}px, ${y * 7}px)`;
    });

    portal.addEventListener('pointerleave', () => {
      const orbit = portal.querySelector('.portal-orbit');
      if (orbit) orbit.style.transform = '';
    });
  }

  cards.forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      card.style.transform = `translate3d(${x * 2}px, ${y * 2 - 3}px, 0)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
});
