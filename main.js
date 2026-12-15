// Hero header: the name starts large and centered above the tagline, then glides
// into its docked top-left spot as you scroll. The tagline fades out along the way.
// CSS positions the name in its docked spot; this script only applies a transform.

// Always open at the top of the page: don't restore the last scroll position on
// reload, and drop any #section left in the URL from clicking a nav link.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) {
  history.replaceState(null, '', location.pathname + location.search);
}
window.scrollTo(0, 0);
window.addEventListener('load', () => window.scrollTo(0, 0));

(function () {
  const title = document.querySelector('.site-title');
  const tagline = document.querySelector('.hero-tagline');
  const header = document.getElementById('siteHeader');
  if (!title || !tagline) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const GAP = 24;        // px between the centered name and the tagline
  const SCROLL_RANGE = 0.5; // fraction of the screen height to finish docking

  // The name is rendered at its large size (.is-animated) and scaled DOWN to dock,
  // because scaling text up makes it look pixelated.
  let dockScale = 1, startScale = 1, startX = 0, startY = 0;
  let ticking = false;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function measure() {
    title.style.transform = 'none';

    // Docked size = the small CSS size (also what you see without JS)
    title.classList.remove('is-animated');
    const docked = title.getBoundingClientRect();

    // Natural size = the large size we actually render at
    title.classList.add('is-animated');
    const big = title.getBoundingClientRect();

    dockScale = docked.width / big.width;
    // Centered size: full size, but shrink to fit narrow screens (never scale up)
    startScale = Math.min(1, (window.innerWidth * 0.9) / big.width);

    const tag = tagline.getBoundingClientRect();
    const taglineTop = tag.top + window.scrollY; // position at scroll 0

    // transform-origin is top left, so translate moves the top-left corner
    startX = window.innerWidth / 2 - (big.width * startScale) / 2 - big.left;
    startY = taglineTop - GAP - big.height * startScale - big.top;
  }

  function update() {
    ticking = false;
    let p = clamp(window.scrollY / (window.innerHeight * SCROLL_RANGE), 0, 1);
    if (reduceMotion.matches) p = p >= 0.5 ? 1 : 0; // jump instead of glide

    const k = 1 - p; // 1 = centered, 0 = docked
    const s = dockScale + (startScale - dockScale) * k;
    title.style.transform = `translate(${startX * k}px, ${startY * k}px) scale(${s})`;
    tagline.style.opacity = String(1 - clamp(p * 1.6, 0, 1));
    // Fade in the header's bottom rule once the name has fully docked
    if (header) header.classList.toggle('is-docked', p >= 1);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  function refresh() {
    measure();
    update();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', refresh);
  reduceMotion.addEventListener('change', update);
  // Re-measure once web fonts/images have loaded, since they can shift layout
  window.addEventListener('load', refresh);
  refresh();
})();
