const artwork = document.querySelector('.hero-art');
const canTilt = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');

if (artwork) {
  function resetTilt() {
    artwork.style.removeProperty('--pitch');
    artwork.style.removeProperty('--yaw');
  }

  artwork.addEventListener('pointermove', (event) => {
    if (!canTilt.matches || event.pointerType !== 'mouse') return;

    const bounds = artwork.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    artwork.style.setProperty('--pitch', `${-12 - y * 32}deg`);
    artwork.style.setProperty('--yaw', `${13 + x * 38}deg`);
  });

  artwork.addEventListener('pointerleave', resetTilt);
  artwork.addEventListener('pointercancel', resetTilt);
  canTilt.addEventListener('change', resetTilt);
}
