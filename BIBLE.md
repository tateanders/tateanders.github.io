# Portfolio site: notes for future chats

Tate Christensen's portfolio. It's a static site of plain HTML, CSS and JS for GitHub Pages, with no build step or framework. All content comes from `Portfolio.docx`.

## Files
- `index.html`: the whole site.
- `main.css`: the Swiss-style stylesheet. The CSS variables at the top are the source of truth: `--bg #F4F3EF`, `--ink #111`, `--muted #555`, `--accent #E2231A`, Helvetica stack, `--gutter 5vw`, `--header-height 70px`.
- `main.js`: all the scroll-linked behavior, in one IIFE. `measure()` runs on load and resize, computes positions, and sets CSS variables. `update()` runs on scroll through rAF.
- `images/gradpic-1200.jpeg`: the photo used on the site, made with `sips -Z 1200`. `gradpic.jpeg` is the original.
- `old-assignment-notes.html`: archived notes from the old class assignment. Nothing links to it on purpose, so don't delete it or link it.
- `resume.pdf`: the nav links to it, but **the file doesn't exist yet**.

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
- **Photo ticker:** it scrolls right to left on a loop. It holds **two identical text copies** (the second is `aria-hidden`) and the track moves −50%. Edit both copies together. It currently has placeholder text.
- **Big sections** (`section.projects`: Personal Projects, Computer Science, Cybersecurity):
  - A pinned `.projects-head` with a big red title that slides in from the left.
  - A rule that draws from the right and stops at the first letter.
  - Full-bleed glass behind the head, ending at the rule.
- **Projects and items:** projects with photos (`article.project`) have a placeholder image on the left and the title plus description on the right. Everything after Web Development uses `.item-grid` (two columns of `article.item`). Rows animate in with `.is-in`.
- **Groups:**
  - The CS and Cyber titles hold `span.projects-sub`. JS fills it with the current group name ("/ Web Development"), swapping direction-aware: going down, the old name goes out up and the new one comes in from below; going up, the reverse. It has `line-height: 1.35` so descenders aren't clipped by `overflow: hidden`.
  - In the content, `h3.group-title` headings are bold, with a heavy top line and more padding below than above.
- **Bullets:** every docx bullet shows a "-" via `::before` on `.project-text p`, `.item p` and `.panel-intro`.
- **Load and motion:**
  - The page always opens at the top: `scrollRestoration = 'manual'` and the hash is stripped.
  - On load, the text wipes in with the line (clip-path) and the photo rises in (`photo-up`).
  - `#aboutMe` has a `scroll-margin-top` so the nav jump lands at the start of the text.
  - Every animation is turned off under `prefers-reduced-motion`.
- **Mobile (≤600px):** everything stacks, and the photo and section heads aren't sticky. The subtitle and glass are hidden.

## Tate's preferences
- Swiss design: off-white, black and red only, Helvetica, big type, thin rules, generous whitespace.
- Lots of scroll-linked motion, but it has to feel smooth and reverse cleanly when scrolling up.
- Iterates in small visual steps and often sends screenshots, so make targeted changes and don't rewrite.
- Comment the code with the *why*, as the existing comments do.

## Testing
- Headless Chrome screenshots: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --allow-file-access-from-files --window-size=1280,800 --virtual-time-budget=3000 --screenshot=out.png wrapper.html`. Load `index.html` in an iframe inside a wrapper page; without the iframe, fixed elements land in the wrong place.
- Headless doesn't play animations properly, so inject `*{animation:none!important;transition:none!important}` for stills. Changed text sometimes doesn't repaint in iframes.
- Motion can't be verified in headless. Tell Tate to check it in a real browser.

## Open items
- `resume.pdf` is missing.
- Remove `<meta name="robots" content="noindex">` before launch.
- The footer says © 2024.
- The Phishing Report Site description is unfinished.
- The project images and the ticker text are placeholders.
- This file is served publicly if it's deployed. Delete it or add it to `.gitignore` if that matters.
