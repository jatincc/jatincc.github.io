const root = document.documentElement;
const theme = document.querySelector(".theme");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
let preference;

try {
  preference = localStorage.getItem("theme");
} catch {
  // Storage is optional in private browsing.
}

function applyTheme() {
  const dark = preference ? preference === "dark" : systemTheme.matches;
  root.classList.toggle("dark", dark);
  theme.setAttribute("aria-checked", String(dark));
}

applyTheme();
theme.hidden = false;
systemTheme.addEventListener("change", applyTheme);
theme.addEventListener("click", () => {
  preference = root.classList.contains("dark") ? "light" : "dark";
  applyTheme();
  try {
    localStorage.setItem("theme", preference);
  } catch {
    // The switch still works for the current page.
  }
});

const panel = document.querySelector("dialog");
if (panel.showModal) {
  const details = document.querySelector(".details");
  for (const link of document.querySelectorAll("[data-panel]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const article = document.querySelector(link.hash);
      article.querySelector("h2").id = "panel-heading";
      panel.append(article);
      panel.showModal();
      panel.scrollTop = 0;
    });
  }
  panel.addEventListener("close", () => {
    panel.querySelector("h2").removeAttribute("id");
    details.append(panel.querySelector("article"));
  });
  panel.addEventListener("click", (event) => {
    if (event.target !== panel) return;
    const bounds = panel.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
  });
}

const mobile = matchMedia("(max-width: 1023px)");
const links = [...document.querySelectorAll("nav a")];
const sections = links.map(link => document.querySelector(link.hash));

function updateNavigation() {
  if (!mobile.matches) return;
  const atBottom = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  const threshold = Math.min(innerHeight * 0.3, 180);
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= threshold) current = index;
  });
  if (atBottom) {
    // On tall screens, two anchors can share the same final scroll position.
    const target = links.findIndex(link => link.hash === location.hash);
    current = target >= 0 && sections[target].getBoundingClientRect().top >= 0
      ? target : links.length - 1;
  }
  links.forEach((link, index) => {
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

window.addEventListener("scroll", updateNavigation, { passive: true });
window.addEventListener("hashchange", updateNavigation);
window.addEventListener("resize", updateNavigation);
updateNavigation();
