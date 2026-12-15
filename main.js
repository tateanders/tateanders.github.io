// Hero header: the name starts large above the tagline (left column), then glides
// into its docked top-left spot as you scroll. The rule under the name retracts to
// the left, and the tagline slides off to the left along with it.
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
  const heroText = document.querySelector('.hero-text') || tagline;
  const rule = document.querySelector('.name-rule');
  if (!title || !tagline) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const GAP = 30;        // px between the large name and the tagline (the rule sits in here)
  const SCROLL_RANGE = 0.5; // fraction of the screen height to finish docking

  // The name is rendered at its large size (.is-animated) and scaled DOWN to dock,
  // because scaling text up makes it look pixelated.
  let dockScale = 1, startScale = 1, startX = 0, startY = 0;
  let bigLeft = 0, bigTop = 0, bigWidth = 0, ruleOffset = 0, tagRight = 0;
  let ticking = false;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function measure() {
    title.style.transform = 'none';
    tagline.style.transform = 'none';

    // Docked size = the small CSS size (also what you see without JS)
    title.classList.remove('is-animated');
    const docked = title.getBoundingClientRect();

    // Natural size = the large size we actually render at
    title.classList.add('is-animated');
    const big = title.getBoundingClientRect();

    dockScale = docked.width / big.width;
    // Hero size: full size, but shrink to fit the text column (never scale up)
    const column = heroText.getBoundingClientRect();
    startScale = Math.min(1, column.width / big.width);

    // Reserve exactly enough room above the tagline for the large name
    heroText.style.setProperty('--name-space', `${big.height * startScale + GAP}px`);

    // transform-origin is top left, so translate moves the top-left corner.
    // Put the name at the top-left of the text column, which is level with the
    // top of the photo. (Measured after --name-space is applied.)
    const col = heroText.getBoundingClientRect();
    const colTop = col.top + window.scrollY; // position at scroll 0
    startX = col.left - big.left;
    // Nudge up by the small space above the capitals (~0.1em in Helvetica at
    // line-height 1) so the tops of the letters sit flush with the photo.
    const capOffset = big.height * startScale * 0.1;
    startY = colTop - big.top - capOffset;

    // Rule: centred in the space between the bottom of the letters and the
    // tagline. Stored as a distance below the name's top (at hero size) so it can
    // follow the name as it moves and shrinks.
    bigLeft = big.left; bigTop = big.top; bigWidth = big.width;
    const nameH = big.height * startScale;
    const letterBottom = nameH * 0.9 - capOffset; // ~baseline of the caps
    const tagTop = nameH + GAP + capOffset;
    ruleOffset = (letterBottom + tagTop) / 2 - 1.5;

    // Line the tagline's right edge up with the right end of the rule (= end of the name)
    const nameRight0 = col.left + big.width * startScale;
    heroText.style.setProperty('--tag-inset', `${Math.max(0, col.right - nameRight0)}px`);

    // Tagline's resting right edge (used to keep it on the rule's right end)
    tagRight = tagline.getBoundingClientRect().right;
  }

  function update() {
    ticking = false;
    let p = clamp(window.scrollY / (window.innerHeight * SCROLL_RANGE), 0, 1);
    if (reduceMotion.matches) p = p >= 0.5 ? 1 : 0; // jump instead of glide

    const k = 1 - p; // 1 = centered, 0 = docked
    const s = dockScale + (startScale - dockScale) * k;
    title.style.transform = `translate(${startX * k}px, ${startY * k}px) scale(${s})`;
    // Name rule + tagline: the rule stays tucked under the name (left edge of the
    // screen to the end of the name) and retracts from right to left; the tagline
    // slides left with it, both gone a bit past halfway through the glide.
    // Everything reverses when scrolling back up.
    const q = clamp(p * 1.8, 0, 1);
    const nameTop = bigTop + startY * k;
    const ruleTop = nameTop + ruleOffset * (s / startScale);
    const ruleTop0 = bigTop + startY + ruleOffset; // where the rule sits at the top of the page
    // Keep the tagline glued under the rule (cancel the page scroll and follow the
    // rule instead) while it slides off to the left.
    // Horizontally, keep the tagline's right edge on the rule's right end.
    const nameRight = bigLeft + startX * k + bigWidth * s;
    const ruleRight = nameRight * (1 - q);
    // scrollY goes negative during pull-to-refresh / overscroll bounce; ignore
    // that so the tagline bounces down with the header and rule instead of
    // being pushed back up.
    const tagDy = (ruleTop - ruleTop0) + Math.max(0, window.scrollY);
    tagline.style.transform = `translate(${ruleRight - tagRight}px, ${tagDy}px)`;
    if (rule) {
      rule.style.top = `${ruleTop}px`;
      rule.style.width = `${nameRight}px`;
      rule.style.transform = `scaleX(${1 - q})`;
    }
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
