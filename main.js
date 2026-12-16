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
  // Phones (stacked layout): photo gap and ticker release, set in measure()
  const tickerWrap = document.querySelector('.ticker-wrap');
  // How fast the rule + tagline retract relative to the name's glide. Faster on
  // phones, so the tagline clears out before the photo below can catch it.
  let retractRate = 1.8;
  let isStacked = false, tickerLift = 0, ruleW = 1;
  // Screen height the layout was measured for. Phone browsers grow and shrink
  // the screen height as the address bar hides/shows (usually on the first
  // scroll); re-laying everything out then made the page jump mid-scroll, so
  // the glide and placement use this saved value instead (see onResize).
  let viewH = window.innerHeight, viewW = window.innerWidth;
  const touch = window.matchMedia('(hover: none)');
  let ticking = false;
  let lastScrollY = window.scrollY;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Scroll-driven glide. Where the browser supports it (Chrome, Safari 26+),
  // the name, rule and tagline are animated by CSS tied to the scroll position
  // (keyframes written by measure()), so the browser moves them in step with
  // the scroll itself. Moving them from a scroll listener always runs a frame
  // behind on phones, which looked like stutter. Older browsers keep the
  // script path in update(). Reduced motion keeps the script too (it jumps).
  const root = document.documentElement;
  const canScrollGlide = !!(window.CSS && CSS.supports &&
    CSS.supports('animation-timeline: scroll()'));
  let glideStyle = null;
  const scrollGlideOn = () => canScrollGlide && !reduceMotion.matches;

  // Name, rule and tagline transforms at glide progress p (0 = hero, 1 = docked)
  function glideAt(p) {
    const k = 1 - p; // 1 = centered, 0 = docked
    const s = dockScale + (startScale - dockScale) * k;
    // Name rule + tagline: the rule stays tucked under the name (left edge of the
    // screen to the end of the name) and retracts from right to left; the tagline
    // slides left with it, both gone a bit past halfway through the glide.
    // Everything reverses when scrolling back up.
    const q = clamp(p * retractRate, 0, 1);
    const nameTop = bigTop + startY * k;
    const ruleTop = nameTop + ruleOffset * (s / startScale);
    const ruleTop0 = bigTop + startY + ruleOffset; // where the rule sits at the top of the page
    // Keep the tagline (fixed, like the rule) glued under the rule while it
    // slides off to the left. Horizontally, keep its right edge on the rule's
    // right end.
    const nameRight = bigLeft + startX * k + bigWidth * s;
    const ruleRight = nameRight * (1 - q);
    const f = (v) => +v.toFixed(3);
    return {
      title: `translate3d(${f(startX * k)}px, ${f(startY * k)}px, 0) scale(${f(s)})`,
      tagline: `translate3d(${f(ruleRight - tagRight)}px, ${f(ruleTop - ruleTop0)}px, 0)`,
      // Moved and scaled only (its width is set once in measure())
      rule: `translate3d(0, ${f(ruleTop)}px, 0) scaleX(${+(ruleRight / ruleW).toFixed(5)})`,
    };
  }

  // Write the glide as keyframes over the first SCROLL_RANGE screens of scroll.
  // Sampled finely, plus the point where the rule finishes retracting, because
  // the rule and tagline don't move in straight lines.
  function writeGlideKeyframes() {
    if (!glideStyle) {
      glideStyle = document.createElement('style');
      document.head.appendChild(glideStyle);
    }
    const N = 36;
    const ps = new Set();
    for (let i = 0; i <= N; i++) ps.add(i / N);
    ps.add(clamp(1 / retractRate, 0, 1));
    const frames = { title: [], tagline: [], rule: [] };
    [...ps].sort((a, b) => a - b).forEach((p) => {
      const g = glideAt(p);
      const pct = +(p * 100).toFixed(4);
      frames.title.push(`${pct}% { transform: ${g.title}; }`);
      frames.tagline.push(`${pct}% { transform: ${g.tagline}; }`);
      frames.rule.push(`${pct}% { transform: ${g.rule}; }`);
    });
    glideStyle.textContent = Object.keys(frames)
      .map((key) => `@keyframes glide-${key} { ${frames[key].join(' ')} }`)
      .join('\n');
    root.style.setProperty('--glide-end', `${viewH * SCROLL_RANGE}px`);
  }

  function measure() {
    viewH = window.innerHeight;
    viewW = window.innerWidth;
    // Scroll-driven animations override inline styles, so switch them off to
    // measure the name and tagline at rest
    root.classList.remove('scroll-glide');
    title.style.transform = 'none';
    tagline.style.transform = 'none';
    // Back in the page flow to measure where it rests (see "Tagline" below)
    tagline.style.position = tagline.style.top = tagline.style.left = '';
    tagline.style.width = tagline.style.margin = '';
    heroText.style.paddingBottom = '';

    // Photo: vertically centred (but below the header) and pinned there by CSS
    // (sticky) while About Me scrolls beside it. The hero uses the same value as
    // top padding, so the name lines up with the photo's top edge.
    const headerH = header ? header.getBoundingClientRect().height : 70;
    // Phones lay the figure out as display: contents (photo and ticker become
    // separate grid items) and stack name/tagline above the photo. That block is
    // placed further down, once the name's size (and so the text height) is known.
    const stacked = !!photo && getComputedStyle(photo).display === 'contents';
    retractRate = stacked ? 3 : 1.8;
    isStacked = stacked;
    tickerLift = stacked && tickerWrap ? parseFloat(getComputedStyle(tickerWrap).bottom) || 0 : 0;
    if (photo && intro && !stacked) {
      const photoH = photo.getBoundingClientRect().height;
      const photoTop = Math.max(headerH + 24, (viewH - photoH) / 2);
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

    // Phones: name + tagline sit above the photo (staggered, photo to the right).
    // Place the whole block a bit above centre (35% of the spare room above it)
    // between the header and the ticker waiting at the bottom of the screen.
    if (stacked && intro) {
      const img = photo.querySelector('img');
      const tickerWrap = photo.querySelector('.ticker-wrap');
      const tickerH = tickerWrap ? tickerWrap.offsetHeight + parseFloat(getComputedStyle(tickerWrap).bottom || 0) : 0;
      const textH = heroText.offsetHeight;
      const photoH = img ? img.getBoundingClientRect().height : 0;
      const PHOTO_GAP = 24;
      const blockH = textH + PHOTO_GAP + photoH;
      const top = headerH + Math.max(24, (viewH - headerH - tickerH - blockH) * 0.35);
      intro.style.setProperty('--hero-top', `${top}px`);
      // Provisional; pushed lower once the tagline's scroll path is known (below)
      intro.style.setProperty('--photo-top', `${top + textH + PHOTO_GAP}px`);
    }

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

    // Rule: sized once here at its widest (the name at hero size); update()
    // only moves and scales it with a transform, which the browser can do
    // without re-laying out the page every frame.
    ruleW = Math.max(1, bigLeft + startX + bigWidth * startScale);
    if (rule) rule.style.width = `${ruleW}px`;

    // Tagline's resting right edge (used to keep it on the rule's right end)
    const tagRect = tagline.getBoundingClientRect();
    tagRight = tagRect.right;

    // Tagline: fixed to the screen at its resting spot, like the name and rule
    // it follows. It used to stay in the page and be pulled back down by the
    // scroll amount every frame, which shook on phones (the page scrolls a
    // frame before the script catches up). Now the script only adds the small
    // rule-following movement. Padding holds its old space in the layout.
    heroText.style.paddingBottom = `${tagRect.height}px`;
    tagline.style.position = 'fixed';
    tagline.style.margin = '0';
    tagline.style.top = `${tagRect.top + window.scrollY}px`; // its spot at scroll 0
    tagline.style.left = `${tagRect.left}px`;
    tagline.style.width = `${tagRect.width}px`;

    // Phones: the photo holds still (sticky at its starting spot, see
    // .photo-hold in main.css) until the tagline above it has slid away, then
    // scrolls normally, so it never runs into the text on its way up.
    if (stacked && intro) {
      const introTop = intro.getBoundingClientRect().top + window.scrollY;
      const photoTop = parseFloat(intro.style.getPropertyValue('--photo-top')) || 0;
      const tagGone = viewH * SCROLL_RANGE / retractRate; // q reaches 1
      intro.style.setProperty('--photo-pin', `${introTop + photoTop}px`);
      intro.style.setProperty('--photo-hold', `${Math.round(tagGone * 1.1)}px`);
    }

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

    // Phones: when About Me ends its title lets go and rises, and the pinned
    // ticker above it must go at the same moment so the title never slides
    // under it. The ticker lets go when its bottom margin meets the end of
    // .intro, so size that margin to make both happen together. (Done once,
    // here, so the browser does the scrolling itself, with no per-frame JS.)
    if (stacked && intro && tickerWrap && aboutHead) {
      const zone = aboutHead.parentElement; // .about-zone, the title's sticky range
      const tail = intro.getBoundingClientRect().bottom - zone.getBoundingClientRect().bottom;
      const pinGap = parseFloat(getComputedStyle(aboutHead).top) -
        (parseFloat(getComputedStyle(tickerWrap).top) + tickerWrap.offsetHeight);
      intro.style.setProperty('--ticker-release', `${aboutHead.offsetHeight + tail + pinGap}px`);
    }

    // Hand the glide to the browser where supported (see writeGlideKeyframes)
    if (scrollGlideOn()) {
      writeGlideKeyframes();
      root.classList.add('scroll-glide');
    }
  }

  function update() {
    ticking = false;
    const vh = window.innerHeight;

    // --- Read everything first. Reading positions after changing styles makes
    // the browser re-lay out the page mid-frame (several times a frame here),
    // which was a big part of the stutter on phones. ---
    const tickerBottom = tickerWrap && isStacked ? tickerWrap.getBoundingClientRect().bottom : 0;
    const aboutRect = about ? about.getBoundingClientRect() : null;
    const aboutTextBottom = aboutFade && aboutText ? aboutText.getBoundingClientRect().bottom : 0;
    const fadeH = aboutFade ? aboutFade.offsetHeight : 0;
    const sectionRects = [...featureSections].map((sec) => sec.getBoundingClientRect());
    const groupNames = groupedSections.map((g) => {
      const line = g.head.getBoundingClientRect().bottom;
      let name = '';
      g.groups.forEach((gt) => {
        if (gt.getBoundingClientRect().bottom <= line + 4) name = gt.textContent.trim();
      });
      return name;
    });
    const rowTops = [...projectRows].map((row) => row.getBoundingClientRect().top);

    // --- Then write. ---
    // Phones: glass behind the ticker while it's pinned to the bottom of the
    // screen (a class toggle only; the browser does the pinning itself)
    if (tickerWrap) {
      tickerWrap.classList.toggle('is-at-bottom', isStacked && tickerBottom >= vh - tickerLift - 1);
    }
    const scrollingUp = window.scrollY < lastScrollY;
    lastScrollY = window.scrollY;
    let p = clamp(window.scrollY / (viewH * SCROLL_RANGE), 0, 1);
    if (reduceMotion.matches) p = p >= 0.5 ? 1 : 0; // jump instead of glide

    // Name, rule and tagline glide (only when CSS isn't already doing it)
    if (!root.classList.contains('scroll-glide')) {
      const g = glideAt(p);
      title.style.transform = g.title;
      tagline.style.transform = g.tagline;
      if (rule) rule.style.transform = g.rule;
    }
    // About Me rule draws in (from the right) once the section is well into
    // view, and resets when it leaves so it draws in again next time.
    if (aboutRect) {
      about.classList.toggle('is-in', aboutRect.top < vh * 0.65 && aboutRect.bottom > 0);
      // Bottom fade: on while About Me's text is still coming up from the bottom
      // of the screen; off once its last line has cleared the fade, so it never
      // dims the next section.
      if (aboutFade && aboutText) {
        aboutFade.classList.toggle('is-on', aboutRect.top < vh && aboutTextBottom > vh - fadeH);
      }
    }
    // Personal Projects / Computer Science / Cybersecurity: the big title slides in
    // (and its rule draws in) once the section is on screen; each item animates in
    // as it comes up. Both reset when scrolled back out below so they replay.
    featureSections.forEach((sec, i) => {
      const sr = sectionRects[i];
      sec.classList.toggle('is-in', sr.top < vh * 0.8 && sr.bottom > 0);
    });
    // Group name in the title: the last group whose "/ Name" heading has scrolled
    // up under the pinned header (so the name hands off from the page into the
    // header). Swap with a quick fade/slide when it changes.
    groupedSections.forEach((g, i) => {
      const name = groupNames[i];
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
    projectRows.forEach((row, i) => {
      row.classList.toggle('is-in', rowTops[i] < vh * 0.85);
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

  // Narrow-screen menu: the Menu button shows/hides the nav list. It closes again when a
  // link is chosen, on a click outside the header, or on Escape.
  const navToggle = document.querySelector('.nav-toggle');
  const navBar = document.getElementById('navBar');
  if (navToggle && navBar) {
    const setMenu = (open) => {
      navBar.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    navToggle.addEventListener('click', () => setMenu(!navBar.classList.contains('is-open')));
    navBar.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('click', (e) => {
      if (navBar.classList.contains('is-open') && !e.target.closest('#siteHeader')) setMenu(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navBar.classList.contains('is-open')) {
        setMenu(false);
        navToggle.focus();
      }
    });
  }

  // Contact ticker: clicking it toggles a panel of links with Copy buttons.
  // The ticker keeps scrolling the whole time; only the panel opens and closes.
  const tickerButton = document.querySelector('.photo-ticker');
  const contactPanel = document.getElementById('contactPanel');
  if (tickerButton && contactPanel) {
    // Open toward the roomier side: up from a ticker in the lower half of the
    // screen, down from one in the upper half (on phones it moves from the
    // bottom of the screen to under the header, so this is re-checked on scroll)
    const aimPanel = () => {
      const r = tickerButton.getBoundingClientRect();
      contactPanel.classList.toggle('opens-down', r.top + r.height / 2 < window.innerHeight / 2);
    };
    const setOpen = (open) => {
      if (open) aimPanel();
      contactPanel.hidden = !open;
      tickerButton.setAttribute('aria-expanded', String(open));
    };
    window.addEventListener('scroll', () => {
      if (!contactPanel.hidden) aimPanel();
    }, { passive: true });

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
  // On touch screens, a height-only change (the address bar hiding or showing)
  // keeps the layout as measured; only a real change (rotation, a different
  // width) re-measures. Desktop windows re-measure on any resize.
  function onResize() {
    const barOnly = touch.matches && window.innerWidth === viewW &&
      Math.abs(window.innerHeight - viewH) < 200;
    if (barOnly) onScroll();
    else refresh();
  }

  window.addEventListener('resize', onResize);
  reduceMotion.addEventListener('change', refresh);
  // Re-measure once web fonts/images have loaded, since they can shift layout
  window.addEventListener('load', refresh);
  refresh();
})();
