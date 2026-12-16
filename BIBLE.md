# Portfolio site: notes for future chats

Tate Christensen's portfolio. It's a static site of plain HTML, CSS and JS for GitHub Pages, with no build step or framework. All content comes from `Portfolio.docx`.

## Files
- `index.html`: the whole site.
- `main.css`: the Swiss-style stylesheet. The CSS variables at the top are the source of truth: `--bg #F4F3EF`, `--ink #111`, `--muted #555`, `--accent #E2231A`, Helvetica stack, `--gutter 5vw`, `--header-gutter` (0.5 × gutter, so the header's name and nav sit a little wider than the page content), `--header-height 70px`.
- `main.js`: all the scroll-linked behavior, in one IIFE. `measure()` runs on load and resize, computes positions, and sets CSS variables. `update()` runs on scroll through rAF.
- `images/gradpic-1200.jpeg`: the photo used on the site, made with `sips -Z 1200`. `gradpic.jpeg` is the original.
- Project images in `images/`, all shown in 4:3 boxes:
  - `ADHDplication1-1000.png` and `ADHDplication2-1000.png`: phone screenshots resized with `sips -Z 1000`. `ADHDplication1.png` and `ADHDplication2.png` are the unused originals.
  - `MusicManager.png`: Tate's own 4:3 export, used as is.
  - `ClauseVault.jpeg` and `PhishingDashboard.png`: headless Chrome captures at 1280×960. ClauseVault is the static `ClauseVault/Clauses.html` page from the class repo. The phishing dashboard was rendered from a scratchpad copy of its frontend, with `fetch` stubbed to return the seed rows from `PhishingEmailDB.sql`, because the real backend needs MySQL.
  - `debian-openlogo.svg`: Debian's Open Use Logo from debian.org. It is **not public domain**: it's © 1999 Software in the Public Interest, Inc., under LGPLv3+ or CC BY-SA 3.0, so the credit caption under it has to stay.
- `old-assignment-notes.html`: archived notes from the old class assignment. Nothing links to it on purpose, so don't delete it or link it.
- `assets/TateChristensen-Resume.pdf`: the resume. The nav's Resume link downloads it (`download` attribute). Replace the file under the same name to update it.

## Page structure and behavior
- **Header:** the nav is fixed at the top right and is text only. `.site-title` ("Tate Christensen", red) is fixed and is a link that scrolls to the top when clicked.
  - On load it's big, top-left of the hero column, level with the photo's top.
  - On scroll it glides into the docked top-left spot.
  - The header's bottom rule (`.is-docked`) fades in once the name is docked.
  - The header has a frosted-glass `::before`.
- **Hero line:** `.name-rule` is a fixed black line from the screen's left edge to the end of the name. It draws in on load and retracts right to left on scroll. The tagline is glued to the line's right end and moves with it, including during pull-to-refresh overscroll.
- **Crisp text:** the name is **rendered large and scaled DOWN** (`.is-animated`). Never scale text up, because it pixelates.
- **`.intro` grid:** hero text, a `figure.hero-photo` (the image plus a scrolling `.photo-ticker`), and About Me.
  - The photo is sticky at `--photo-top`.
  - The About Me title pins beside it. JS sizes `--zone-h` and `--text-pull` so the title and the photo release at the same moment.
  - About Me text fades in at the bottom of the screen (`.about-fade`) and out under the title.
- **Photo ticker:** it scrolls right to left on a loop and never pauses. It holds **two identical text copies** and the track moves −50%. Edit both copies together. It shows Tate's contact info as plain text: github.com/tateanders, linkedin.com/in/tateanders, joinhandshake.com/profiles/tateanders, email and phone (`+1 (801) 696-1554`), all lowercase. Every item has the same icon as its panel row (`.ticker-icon`), in both copies. The duration (32s) has to grow if the text gets longer.
  - The ticker is a `button.photo-ticker` inside `figcaption.ticker-wrap`. Clicking it toggles `#contactPanel`, a list with one row per contact: an icon (GitHub, LinkedIn and Handshake marks from Simple Icons, mail and phone from Material Icons under Apache 2.0, all inlined as single-color SVG), a link, and an icon-only copy button (`data-copy` holds the copied text, `aria-label` names it). The copy icon swaps to a red check for 1.5s after a copy.
  - The panel opens **upward** over the bottom of the photo, because the photo is sticky and a panel hanging below it could end up off screen with no way to scroll to it.
  - main.js closes it on an outside click or Escape. Copy uses the Clipboard API, with an `execCommand` fallback outside https. Copying fails in headless Chrome for scripted clicks, so test copying in a real browser.
  - When you change a contact, update the ticker text in both copies and the panel row (link and `data-copy`).
- **Big sections** (`section.projects`: Personal Projects, Computer Science, Cybersecurity):
  - A pinned `.projects-head` with a big red title that slides in from the left.
  - A rule that draws from the right and stops at the first letter.
  - Full-bleed glass behind the head, ending at the rule.
- **Projects and items:** projects with photos (`article.project`) have a 4:3 `.project-media` box on the left and the title plus description on the right. Everything after Web Development uses `.item-grid` (two columns of `article.item`). Rows animate in with `.is-in`.
- **Project links:** a project title or a phrase in body text can link to its GitHub repo.
  - A title link is `<a href=… target="_blank" rel="noopener">` inside `.project-title`. It gets a 2px underline that turns red on hover. Tate didn't like the ↗ arrow, so don't use it.
  - A link in body text is `a.text-link`, with a 1px underline that turns red on hover.
  - Current links: Debian Home Lab goes to github.com/tateanders/homelab, Music Manager to github.com/tateanders/Music-Manager, and the Sysadmin course's "Minecraft server" to github.com/tateanders/mcServer-sysadmin.
- **Repo preview cards:** every repo link is followed directly by a `span.link-preview`, which fades in on hover or focus.
  - It's triggered with `.project-title:hover + .link-preview` or `.text-link:hover + .link-preview`, so it must be the very next element.
  - The card is made only of spans, so it's valid inside a `<p>`. It's absolutely positioned with no offsets, so it opens right under the title, or under the line holding an inline link.
  - It shows a GitHub label, the repo name, a language bar, and "Updated <month year>".
  - Language bar: each segment's `flex` value is its percentage, with a minimum of 0.4. The largest language is ink, the second red, the rest grey.
  - **The data is hardcoded.** It was taken from the GitHub API (`/repos/tateanders/<repo>` and `/languages`) on 2026-12-16. Refresh it by hand if the repos change much.
  - Tate compared it against GitHub's own social preview image and chose this card.
- **`.project-media` variants:**
  - `--shot`: a desktop screenshot that fills the box with `object-fit: cover`, anchored top-left.
  - `--phones`: two phone screenshots side by side. They're sized by **width (30%)**, not height. Sizing by height let the images' intrinsic width push the grid column wider.
  - `--logo`: a centered logo at 50% height, wrapped in `figure.project-figure` with a `figcaption.media-credit` for attribution.
  - A plain `.project-media` with a `<span>` is the "Image coming soon" placeholder.
- **Groups:**
  - The CS and Cyber titles hold `span.projects-sub`. JS fills it with the current group name ("/ Web Development"), swapping direction-aware: going down, the old name goes out up and the new one comes in from below; going up, the reverse. It has `line-height: 1.35` so descenders aren't clipped by `overflow: hidden`.
  - In the content, `h3.group-title` headings are bold, with a heavy top line and more padding below than above.
- **Bullets:** every docx bullet shows a "-" via `::before` on `.project-text p`, `.item p` and `.panel-intro`.
- **Load and motion:**
  - The page always opens at the top: `scrollRestoration = 'manual'` and the hash is stripped.
  - On load, the text wipes in with the line (clip-path) and the photo rises in (`photo-up`).
  - `#aboutMe` has a `scroll-margin-top` so the nav jump lands at the start of the text.
  - Every animation is turned off under `prefers-reduced-motion`.
- **Narrow screens (≤960px):** the full nav doesn't fit beside the docked name, so it collapses behind a `button.nav-toggle`: a three-bar hamburger icon (three spans) that folds into a red × while open. Its `aria-label` switches between "Open menu" and "Close menu". Tate preferred the icon to the word "Menu". `#navBar.is-open` drops a full-width list of large tap rows under the header. main.js closes it when a link is chosen, on a click outside the header, or on Escape.
- **Phones (≤600px):** everything stacks. Section titles pin under the header like on desktop, with the same frosted glass. The group subtitle sits to the right of the title as on desktop. To make "Computer Science / Low-Level Programming" fit on one line, the phone titles are shrunk: section and About titles `min(1.75rem, 6.6vw)` (about 26px at 390px), subtitle `0.4em` (about 10px; any bigger and "Low-Level Programming" gets cut off), group titles 1.25rem, project titles 1.125rem (each a step below the one above). Checked at 390px and 360px with no truncation. The About Me title pins under the pinned ticker (`top: header + --ticker-h - 2px`, where `--ticker-h` is a fixed 2.25rem ticker height on phones). It has a full-width frosted glass band (same as desktop) and lets go as the last line of text passes under it. The bottom fade is hidden. The page margin is 1.5rem (raised from 1rem to give the sides more room), and the header uses the same margin, because half of it hugged the edges.
  - **First screen:** `.intro` is one column, `minmax(0,1fr)`. The layout is staggered: name and tagline (0.95rem) in a `.hero-text` 78% wide on the left, with the uncropped photo (58% wide, centred) below them. The photo shares grid row 1 with `.hero` and is pushed down by `margin-top: --photo-top`.
    - main.js scales the name to fit the 78% column. Once the text height is known (after `--name-space`), it sets `--hero-top` (the name's top, used as `.hero` padding) and `--photo-top` (hero top + text height + 24px). The whole block sits 35% of the way down the spare room between the header and the ticker.
    - `.hero` has `min-height: 100svh - --ticker-h - --ticker-lift`, so the ticker starts 0.75rem above the bottom of the screen.
    - The phone `.hero-photo` sets `--photo-x: 0px`, because the photo-up animation ends at `--photo-x`, and the desktop nudge (then -3vw) made the photo load touching the name and then snap away. The desktop nudge is now -1vw, which leaves about 3vw between the photo and the name, tagline and About Me text (165px at 1440px wide).
    - About Me's title has a fixed 2.5rem size on phones.
  - **Photo and ticker:** `figure.hero-photo` is `display: contents`, so the img and `.ticker-wrap` become their own grid items. The img is in row 1, column 2. The ticker spans row 2 and is sticky at both ends (`bottom: --ticker-lift` and `top: header`). Its 6rem margin is above it, not below, so its natural spot starts below the screen. It stays pinned at the bottom until About Me, directly under it, scrolls up and touches it, then rides up with About Me: it waits at the bottom of the screen, About Me pushes it up, then it pins under the header until `.intro` ends. About Me shares row 2 (see Ticker release below). The ticker always has header-style frosted glass on a full-width `::before`. While it is pinned at the bottom, `update()` adds `.is-at-bottom`, which stretches the glass down to the screen's bottom edge. The rise-in animation runs on the `::before` and on `.photo-ticker`, not on `.ticker-wrap`. A parent with opacity below 1 stops the glass blurring what's behind it, so animating the wrapper made the glass look wrong during load and then snap to normal.
  - **Scroll fixes** (phones only, i.e. when the figure is `display: contents`). Both are worked out once in `measure()`, with no per-frame JS. Moving in-flow elements from `update()` stuttered on slow scrolls because phone scrolling runs ahead of JS, and translating the photo pushed it below its layout box into the ticker.
    - *Photo hold:* the photo sits in `div.photo-hold` (`display: contents` on desktop). On phones the wrapper is a grid item with a spacer `::after` of height `--photo-hold`, and the img is `position: sticky` at `--photo-pin` (its own starting spot). So it holds still while the tagline slides away, then scrolls normally. `measure()` sets `--photo-hold` to 1.1 × the scroll where the tagline is fully gone (`innerHeight × SCROLL_RANGE / retractRate`). The spacer has to be inside the content box, because a sticky element can't travel into its parent's padding. An earlier version pushed the photo lower instead; Tate didn't like the lower start. On phones the rule and tagline retract faster (`retractRate` 3, desktop 1.8), so the hold is short (about 155px of scroll on an 844px-tall screen).
    - *Ticker release:* `#aboutMe` shares grid row 2 with the ticker (its top margin is `6rem + --ticker-h`), and the ticker gets a bottom margin `--ticker-release` (title height + space after the About zone + pin gap). A sticky element lets go when its margin box reaches the end of its parent, so the ticker and the About title now let go at the same scroll position and rise together.
  - **Projects:** the title comes above the image. `.project-text` is `display: contents`, so its title, preview and paragraphs become items of `.project`, and `.project-title` has `order: -1`. `.project` takes over as the preview's positioned anchor. With no text box left to fade, the entrance rise is applied to each piece (`.project-text > :not(.link-preview)`), with its own reduced-motion override inside the phone block.
  - **Contact panel direction:** at every size, main.js adds `.opens-down` when the ticker is in the top half of the screen (re-checked on scroll while open). Otherwise the panel opens upward.
  - The phone `.hero-photo` must keep `position: static` alongside `display: contents`. main.js checks it: if it reads `sticky`, the About Me release gets timed to the photo's bottom edge and the title lets go about 280px early.
  - `.intro` uses `minmax(0, 1fr)` and the ticker has `min-width: 0`. Without them, the ticker's long single line stretches the column, and main.js then sizes the hero name from that oversized column.
- **Touch screens (`hover: none`):** the repo preview cards are hidden, because a tap opens the link anyway and a card could get stuck open.

## Tate's preferences
- Swiss design: off-white, black and red only, Helvetica, big type, thin rules, generous whitespace.
- Lots of scroll-linked motion, but it has to feel smooth and reverse cleanly when scrolling up.
- Iterates in small visual steps and often sends screenshots, so make targeted changes and don't rewrite.
- Comment the code with the *why*, as the existing comments do.

## Testing
- Headless Chrome screenshots: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --allow-file-access-from-files --window-size=1280,800 --virtual-time-budget=3000 --screenshot=out.png wrapper.html`. Load `index.html` in an iframe inside a wrapper page; without the iframe, fixed elements land in the wrong place.
- Headless doesn't play animations properly, so inject `*{animation:none!important;transition:none!important}` for stills. Changed text sometimes doesn't repaint in iframes.
- **Phone widths:** headless Chrome won't make a window narrower than about 500px, so `--window-size=390,…` doesn't give a real phone view. Instead, load the site in an `<iframe style="width:390px;height:844px">` inside a slightly wider window (for example `--window-size=400,844`). A 390px page measured `scrollWidth` 390, so there's no sideways scroll.
- Scroll-driven state (docked name, `.is-in` entrances) sometimes doesn't update in headless after a scripted `scrollTo`, which leaves blank or faded frames. Re-render, or check in a real browser, before treating that as a bug.
- Motion can't be verified in headless. Tell Tate to check it in a real browser.

## Open items
- Remove `<meta name="robots" content="noindex">` before launch.
- The footer says © 2024.
- Phishing Report Site: the first bullet is Tate's original. It says "REACT-based", but the code is plain HTML and JS with an Express backend. The second paragraph is Claude's standalone draft for Tate to rewrite in his own words. It assumes ORTSOC is a security operations center (SOC), which Tate hasn't confirmed.
- The Handshake link guesses the URL `app.joinhandshake.com/profiles/tateanders`. Check that it works.
- `cs_340-main/` and `CS428_Phishing_Project-main/` are temporary copies of class repos, kept only for the screenshots. Delete them, and don't commit them.
- The unused original images could be deleted or left out of commits.
- This file is served publicly if it's deployed. Delete it or add it to `.gitignore` if that matters.
