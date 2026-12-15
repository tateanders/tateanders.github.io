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
  const photo = document.querySelector('.hero-photo');
  const intro = document.querySelector('.intro');
  const about = document.getElementById('aboutMe');
  const aboutHead = document.querySelector('.about-head');
  const aboutText = document.querySelector('.about-text');
  const aboutFade = document.querySelector('.about-fade');
  const featureSections = document.querySelectorAll('.projects');
  // Sections with groups: show the current group's name after the big title
  const groupedSections = [...featureSections].map((sec) => ({
    head: sec.querySelector('.projects-head'),
    sub: sec.querySelector('.projects-sub'),
    groups: [...sec.querySelectorAll('.group-title')],
    current: null,
    timer: 0,
  })).filter((g) => g.head && g.sub && g.groups.length);
  const projectRows = document.querySelectorAll('.project, .item');
  if (!title || !tagline) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const GAP = 30;        // px between the large name and the tagline (the rule sits in here)
  const SCROLL_RANGE = 0.5; // fraction of the screen height to finish docking

  // The name is rendered at its large size (.is-animated) and scaled DOWN to dock,
  // because scaling text up makes it look pixelated.
  let dockScale = 1, startScale = 1, startX = 0, startY = 0;
  let bigLeft = 0, bigTop = 0, bigWidth = 0, ruleOffset = 0, tagRight = 0;
  let ticking = false;
  let lastScrollY = window.scrollY;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function measure() {
    title.style.transform = 'none';
    tagline.style.transform = 'none';

    // Photo: vertically centred (but below the header) and pinned there by CSS
    // (sticky) while About Me scrolls beside it. The hero uses the same value as
    // top padding, so the name lines up with the photo's top edge.
    if (photo && intro) {
      const headerH = header ? header.getBoundingClientRect().height : 70;
      const photoH = photo.getBoundingClientRect().height;
      const photoTop = Math.max(headerH + 24, (window.innerHeight - photoH) / 2);
      intro.style.setProperty('--photo-top', `${photoTop}px`);
    }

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
    // (Set on .intro so the About Me text and rule can line up with it too.)
    const tagInset = `${Math.max(0, col.right - nameRight0)}px`;
    (intro || heroText).style.setProperty('--tag-inset', tagInset);

    // About Me title uses the large name's on-screen size; its rule starts at the
    // left edge of the screen like the name's.
    if (intro) {
      const bigFont = parseFloat(getComputedStyle(title).fontSize);
      // On the root so titles outside .intro (Personal Projects) can use it too
      document.documentElement.style.setProperty('--hero-name-size', `${bigFont * startScale}px`);
      intro.style.setProperty('--col-left', `${col.left}px`);
    }

    // Tagline's resting right edge (used to keep it on the rule's right end)
    tagRight = tagline.getBoundingClientRect().right;

    // About Me: size the zone the title pins in so the title lets go exactly when
    // the last line of text reaches the bottom of the photo (when the photo lets
    // go too, since the text is the last thing in the grid). On phones, where the
    // photo isn't sticky, the title lets go when the text reaches it.
    if (intro && aboutHead && aboutText) {
      intro.style.setProperty('--zone-h', 'auto');
      intro.style.setProperty('--text-pull', '0px');
      const headH = aboutHead.offsetHeight;
      const textH = aboutText.offsetHeight;
      const headerH = header ? header.getBoundingClientRect().height : 70;
      const headBottom = headerH + headH; // title's bottom edge while pinned
      let target = headBottom;
      if (photo && getComputedStyle(photo).position === 'sticky') {
        const photoTop = parseFloat(intro.style.getPropertyValue('--photo-top')) || 0;
        target = photoTop + photo.getBoundingClientRect().height; // photo's bottom while pinned
      }
      const zoneH = Math.max(headH, headBottom - target + headH + textH);
      intro.style.setProperty('--zone-h', `${zoneH}px`);
      intro.style.setProperty('--text-pull', `${zoneH - headH}px`);
      intro.style.setProperty('--col-width', `${col.width}px`);
    }
  }

  function update() {
    ticking = false;
    const scrollingUp = window.scrollY < lastScrollY;
    lastScrollY = window.scrollY;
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
    // About Me rule draws in (from the right) once the section is well into
    // view, and resets when it leaves so it draws in again next time.
    if (about) {
      const r = about.getBoundingClientRect();
      about.classList.toggle('is-in', r.top < window.innerHeight * 0.65 && r.bottom > 0);
      // Bottom fade: on while About Me's text is still coming up from the bottom
      // of the screen; off once its last line has cleared the fade, so it never
      // dims the next section.
      if (aboutFade && aboutText) {
        const fadeTop = window.innerHeight - aboutFade.offsetHeight;
        const textBottom = aboutText.getBoundingClientRect().bottom;
        aboutFade.classList.toggle('is-on', r.top < window.innerHeight && textBottom > fadeTop);
      }
    }
    // Personal Projects / Computer Science / Cybersecurity: the big title slides in
    // (and its rule draws in) once the section is on screen; each item animates in
    // as it comes up. Both reset when scrolled back out below so they replay.
    featureSections.forEach((sec) => {
      const sr = sec.getBoundingClientRect();
      sec.classList.toggle('is-in', sr.top < window.innerHeight * 0.8 && sr.bottom > 0);
    });
    // Group name in the title: the last group whose "/ Name" heading has scrolled
    // up under the pinned header (so the name hands off from the page into the
    // header). Swap with a quick fade/slide when it changes.
    groupedSections.forEach((g) => {
      const line = g.head.getBoundingClientRect().bottom;
      let name = '';
      g.groups.forEach((gt) => {
        if (gt.getBoundingClientRect().bottom <= line + 4) name = gt.textContent.trim();
      });
      if (name === g.current) return;
      g.current = name;
      // Old name slides out (up when scrolling down, down when scrolling up)...
      g.sub.classList.remove('is-on', 'is-out-up', 'is-out-down');
      if (g.sub.textContent) g.sub.classList.add(scrollingUp ? 'is-out-down' : 'is-out-up');
      clearTimeout(g.timer);
      g.timer = setTimeout(() => {
        // ...then jump (without animating) to the opposite side, swap the text,
        // and slide the new name in (from below going down, from above going up).
        g.sub.style.transition = 'none';
        g.sub.classList.remove('is-out-up', 'is-out-down');
        g.sub.classList.toggle('from-above', scrollingUp);
        g.sub.textContent = name;
        void g.sub.offsetWidth; // apply the jump before re-enabling the transition
        g.sub.style.transition = '';
        if (name) g.sub.classList.add('is-on');
      }, g.sub.textContent ? 200 : 0);
    });
    projectRows.forEach((row) => {
      row.classList.toggle('is-in', row.getBoundingClientRect().top < window.innerHeight * 0.85);
    });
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

  // Clicking the name (docked top-left) scrolls back to the top of the page
  const homeLink = title.querySelector('.home-link');
  if (homeLink) {
    homeLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  }

  // Contact ticker: clicking it toggles a panel of links with Copy buttons.
  // The ticker keeps scrolling the whole time; only the panel opens and closes.
  const tickerButton = document.querySelector('.photo-ticker');
  const contactPanel = document.getElementById('contactPanel');
  if (tickerButton && contactPanel) {
    const setOpen = (open) => {
      contactPanel.hidden = !open;
      tickerButton.setAttribute('aria-expanded', String(open));
    };

    tickerButton.addEventListener('click', () => setOpen(contactPanel.hidden));

    // Close on a click anywhere outside the ticker and panel, or on Escape
    document.addEventListener('click', (e) => {
      if (!contactPanel.hidden && !e.target.closest('.ticker-wrap')) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !contactPanel.hidden) {
        setOpen(false);
        tickerButton.focus();
      }
    });

    // The Clipboard API needs a secure context (https), so fall back to a
    // hidden textarea + execCommand for anything else (e.g. opening the file locally)
    const copyText = async (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      if (!ok) throw new Error('copy failed');
    };

    contactPanel.querySelectorAll('.contact-copy').forEach((button) => {
      button.addEventListener('click', async () => {
        // The icon swaps to a check for a moment; the tooltip says what happened
        try {
          await copyText(button.dataset.copy);
          button.classList.add('is-copied');
          button.title = 'Copied';
        } catch {
          button.title = 'Copy failed';
        }
        clearTimeout(button.resetTimer);
        button.resetTimer = setTimeout(() => {
          button.classList.remove('is-copied');
          button.title = 'Copy';
        }, 1500);
      });
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', refresh);
  reduceMotion.addEventListener('change', update);
  // Re-measure once web fonts/images have loaded, since they can shift layout
  window.addEventListener('load', refresh);
  refresh();
})();
