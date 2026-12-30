# Jatin Kumar’s portfolio

A static, single-page site for [jatincc.github.io](https://jatincc.github.io/). No build or package installation is needed.

## Edit and preview

- Edit the profile, cards, timeline and detail articles in `index.html`. Each `data-panel` link points to an article by ID. Keep those IDs unique, including across SVG symbols.
- Adjust colours, typography, backgrounds and animation timing in `styles.css`. The animated illustrations are inline SVG in `index.html`; the background pattern, monogram and favicon are in `images/`.
- `script.js` enhances the links with native dialogs, manages the theme and dock, and animates the savings figure from the amount in the HTML. Keep the 40/60 split in `.split` consistent with the two annual savings figures.
- The local Open Runde Latin fonts come from `@fontsource/open-runde` 6.0.0 under the [SIL Open Font License](fonts/LICENSE).

Open `index.html` in a browser, or run `python -m http.server 8147 --bind 127.0.0.1` here and visit `http://127.0.0.1:8147/`.

## Controls and checks

- Open quick navigation from the search icon or **Ctrl+K** (**Cmd+K** on Mac). Type to filter, use the arrow keys and Enter to choose, and Escape to close. Check that closing a story returns focus to its trigger.
- Toggle the theme and reload to check persistence. The circular reveal requires View Transitions; other browsers switch immediately.
- Below 768px the dock scrolls through a single column. From 768px it switches the board between Overview, Impact, Leadership, Experience and Contact. The overview uses two columns on tablets and three from 1200px. Test both sides of each breakpoint in light and dark mode.
- On larger screens, use the JK logo, Overview link or Escape to return to the full board. On a focused dock link, use Left/Right then Enter to select another view. Check Back, Forward and direct links (`#work`, `#leadership`, `#experience`, `#contact`) as well as the individual case studies.
- Scroll through the cards twice. Metrics and illustrations reveal once; pointer lighting is only active with a fine pointer. Enable reduced motion in the OS or browser to skip these effects and show final values immediately.
- With JavaScript disabled, check direct links such as `#integration` and `#investment`. Switch Before/After with the arrow keys and expand the savings breakdown. If clipboard access is denied, Copy email selects the address for manual copying; the email link works independently.

## Publish on GitHub Pages

1. Check that all files are intended for public access. Keep private documents and personal contact numbers outside this repository.
2. Commit the site and push it to `main` in `jatincc/jatincc.github.io`.
3. In the repository’s **Settings → Pages**, select **Deploy from a branch**, `main`, and `/(root)`. Save.
4. After deployment, verify the live site, email links, mobile navigation and light/dark themes. Future pushes to `main` publish automatically.
