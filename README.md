# Jatin Kumar’s portfolio

A static, single-page site for [jatincc.github.io](https://jatincc.github.io/). No build or package installation is needed.

## Edit and preview

- Edit the profile, cards, timeline and detail articles in `index.html`. Each `data-panel` link points to an article by ID. Keep those IDs unique, including across SVG symbols.
- Adjust colours, typography and responsive layouts in `styles.css`. `script.js` enhances the links with a native dialog and manages the theme and mobile navigation.
- The illustrations and favicon are in `images/`. The local Open Runde Latin fonts come from `@fontsource/open-runde` 6.0.0 under the [SIL Open Font License](fonts/LICENSE).

Open `index.html` in a browser, or run `python -m http.server 8147 --bind 127.0.0.1` here and visit `http://127.0.0.1:8147/`.

## Publish on GitHub Pages

1. Check that all files are intended for public access. Keep private documents and personal contact numbers outside this repository.
2. Commit the site and push it to `main` in `jatincc/jatincc.github.io`.
3. In the repository’s **Settings → Pages**, select **Deploy from a branch**, `main`, and `/(root)`. Save.
4. After deployment, verify the live site, email links, mobile navigation and light/dark themes. Future pushes to `main` publish automatically.
