const root = document.documentElement;
const page = document.querySelector(".page");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

// Only schedule work in response to input, never run a permanent animation loop.
const glow = document.querySelector(".glow");
let pointerFrame;
let litCard;

function resetLighting() {
  cancelAnimationFrame(pointerFrame);
  glow.style.opacity = "";
  litCard?.removeAttribute("data-lit");
  litCard = null;
}

function followPointer(event) {
  if (event.pointerType === "touch") return;
  const { clientX: x, clientY: y } = event;
  const card = event.target.closest(".card");
  cancelAnimationFrame(pointerFrame);
  pointerFrame = requestAnimationFrame(() => {
    const bounds = card?.getBoundingClientRect();
    glow.style.transform = `translate(${x}px, ${y}px)`;
    glow.style.opacity = "1";
    if (litCard !== card) {
      litCard?.removeAttribute("data-lit");
      litCard = card;
      card?.setAttribute("data-lit", "");
    }
    if (!card) return;
    const u = (x - bounds.left) / bounds.width;
    const v = (y - bounds.top) / bounds.height;
    card.style.setProperty("--x", `${100 * u}%`);
    card.style.setProperty("--y", `${100 * v}%`);
    card.style.setProperty("--pitch", `${2 - 4 * v}deg`);
    card.style.setProperty("--yaw", `${4 * u - 2}deg`);
  });
}

function configureLighting() {
  resetLighting();
  document.removeEventListener("pointermove", followPointer);
  if (!reducedMotion.matches && finePointer.matches) {
    document.addEventListener("pointermove", followPointer, { passive: true });
  }
}

configureLighting();
finePointer.addEventListener("change", configureLighting);
reducedMotion.addEventListener("change", configureLighting);
document.addEventListener("pointerleave", resetLighting);
window.addEventListener("blur", resetLighting);
page.addEventListener("scroll", resetLighting, { passive: true });

// Leave the actual amount in the document for assistive technology and no-JS visits.
function countSavings(amount) {
  const total = Number(amount.textContent.match(/\d+/)[0]);
  const counter = document.createElement("span");
  counter.className = "counter";
  counter.setAttribute("aria-hidden", "true");
  amount.append(counter);
  amount.classList.add("counting");
  const start = performance.now();
  function tick(now) {
    const progress = Math.max(0, (now - start) / 900);
    if (progress >= 1 || reducedMotion.matches || document.hidden) {
      counter.remove();
      amount.classList.remove("counting");
      return;
    }
    counter.textContent = `$${Math.round(total * (1 - (1 - progress) ** 3))}K`;
    requestAnimationFrame(tick);
  }
  tick(start);
}

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = entry.target;
      observer.unobserve(item);
      item.classList.add("revealed");
      if (item.classList.contains("savings")) countSavings(item.querySelector("strong"));
    }
  }, { threshold: .15 });
  document.querySelectorAll(".savings, .delivery, .migration, .leadership, .history li")
    .forEach(item => observer.observe(item));
  reducedMotion.addEventListener("change", () => observer.disconnect(), { once: true });
}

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
  preference = theme.getAttribute("aria-checked") === "true" ? "light" : "dark";
  if (!reducedMotion.matches && document.startViewTransition) {
    const rect = theme.getBoundingClientRect();
    root.style.setProperty("--origin", `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`);
    document.startViewTransition(applyTheme);
  } else {
    applyTheme();
  }
  try {
    localStorage.setItem("theme", preference);
  } catch {
    // The switch still works for the current page.
  }
});

const panel = document.getElementById("story");

function outsideDialog(event) {
  if (event.target !== event.currentTarget) return false;
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right ||
         event.clientY < rect.top || event.clientY > rect.bottom;
}

function animatePanel(source, closing) {
  if (reducedMotion.matches || !panel.animate) return;
  const from = { opacity: 0 };
  const card = source?.getBoundingClientRect();
  const expand = source?.matches(".card") && card.bottom > 0 && card.top < page.clientHeight;
  if (expand) {
    const dest = panel.getBoundingClientRect();
    const x = card.left - dest.left + (card.width - dest.width) / 2;
    const y = card.top - dest.top + (card.height - dest.height) / 2;
    from.transform = `translate(${x}px, ${y}px) scale(${card.width / dest.width}, ${card.height / dest.height})`;
  }
  return panel.animate([from, { opacity: 1, transform: "none" }], {
    duration: expand ? (closing ? 240 : 360) : 150,
    direction: closing ? "reverse" : "normal",
    easing: closing ? "cubic-bezier(.4,0,1,1)" : "cubic-bezier(.2,.75,.25,1)"
  });
}

if (panel.showModal) {
  const details = document.querySelector(".details");
  let source;
  let animation;
  let closing = false;

  function openStory(link) {
    if (panel.open || closing) return;
    source = link;
    const article = document.querySelector(link.hash);
    article.querySelector("h2").id = "panel-heading";
    panel.append(article);
    panel.showModal();
    panel.scrollTop = 0;
    animation = animatePanel(source, false);
  }

  function closeStory(event) {
    event.preventDefault();
    if (closing || !panel.open) return;
    closing = true;
    if (animation?.playState === "running" && !reducedMotion.matches) {
      animation.reverse();
    } else {
      animation = animatePanel(source, true);
    }
    if (animation) animation.onfinish = () => panel.close();
    else panel.close();
  }

  for (const link of document.querySelectorAll("[data-panel]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openStory(link);
    });
  }
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) animation?.finish();
  });
  panel.addEventListener("cancel", closeStory);
  panel.addEventListener("submit", closeStory);
  panel.addEventListener("close", () => {
    closing = false;
    animation = null;
    panel.querySelector("h2").removeAttribute("id");
    details.append(panel.querySelector("article"));
    source = null;
  });
  panel.addEventListener("click", (event) => {
    if (outsideDialog(event)) closeStory(event);
  });
}

const mobile = matchMedia("(max-width: 767px)");
const board = document.querySelector(".board");
const heading = board.querySelector("h1");
const title = heading.querySelector(".title");
const name = title.textContent;
const dock = document.querySelector("nav");
const links = [...document.querySelectorAll("nav a")];
const sections = links.map(link => document.querySelector(link.hash));

function highlight(active, force = false) {
  if (!force && active.hasAttribute("aria-current")) return;
  dock.style.setProperty("--slide", `${active.offsetLeft}px`);
  dock.style.setProperty("--size", `${active.offsetWidth}px`);
  for (const link of links) {
    if (link === active) link.setAttribute("aria-current", mobile.matches ? "location" : "page");
    else link.removeAttribute("aria-current");
  }
}

function updateNavigation(force = false) {
  if (!mobile.matches) {
    highlight(links.find(link => link.hash === location.hash) || links[0], force);
    return;
  }
  const threshold = Math.min(page.clientHeight * 0.3, 180);
  const positions = sections.map(section => section.getBoundingClientRect().top);
  let current = positions.findLastIndex(top => top <= threshold);
  if (page.scrollTop + page.clientHeight >= page.scrollHeight - 2) {
    const target = links.findIndex(link => link.hash === location.hash);
    current = target >= 0 && positions[target] >= 0 ? target : links.length - 1;
  }
  highlight(links[current] || links[0], force);
}

// Measure the same cards on both sides of a layout change. The grid itself
// changes immediately, so keyboard and pointer input needn't wait for motion.
const tiles = [...board.children];
let moves = [];
function stopMoves() {
  moves.forEach(move => move.cancel());
  moves = [];
}

function showView(link, animate = true) {
  const focused = link && link !== links[0];
  const view = focused ? link.hash.slice(1) : "";
  const changed = view !== (board.dataset.view || "");
  const moving = changed && animate && !reducedMotion.matches && board.animate;
  const previous = moving && tiles.map(tile => tile.getBoundingClientRect());
  stopMoves();
  resetLighting();
  if (animate) board.classList.add("navigated");
  if (focused) board.dataset.view = view;
  else delete board.dataset.view;
  title.textContent = focused ? link.getAttribute("aria-label") || link.textContent : name;
  if (link) page.scrollTo({ top: 0, behavior: "instant" });
  updateNavigation(true);
  if (!moving) return;

  const next = tiles.map(tile => tile.getBoundingClientRect());
  next.forEach((rect, index) => {
    if (!rect.width || rect.top >= page.clientHeight) return;
    const old = previous[index];
    const shared = old.width && old.bottom > 0 && old.top < page.clientHeight;
    const from = shared && tiles[index] !== heading.parentElement
      ? `translate(${old.left - rect.left}px, ${old.top - rect.top}px) scale(${old.width / rect.width}, ${old.height / rect.height})`
      : "translateY(14px)";
    moves.push(tiles[index].animate([
      { transform: from, transformOrigin: "top left", opacity: shared ? .65 : 0 },
      { transform: "none", transformOrigin: "top left", opacity: 1 }
    ], { duration: 420, easing: "cubic-bezier(.2,.75,.25,1)" }));
  });
}

function syncView() {
  const link = links.find(item => item.hash === location.hash);
  if (mobile.matches) {
    if (board.dataset.view) showView(null, false);
    if (link) document.querySelector(link.hash).scrollIntoView({ behavior: "instant" });
    updateNavigation(true);
  } else {
    showView(link, false);
    if (!link && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }
}

function navigate(link) {
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  showView(link);
  heading.focus({ preventScroll: true });
}

for (const anchor of [...links, ...board.querySelectorAll(".overview-link, .actions .primary")]) {
  anchor.addEventListener("click", event => {
    if (mobile.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(links.find(link => link.hash === anchor.hash));
  });
}
dock.addEventListener("keydown", event => {
  const index = links.indexOf(event.target);
  if (mobile.matches || index < 0 || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
  event.preventDefault();
  const step = event.key === "ArrowRight" ? 1 : -1;
  links[(index + step + links.length) % links.length].focus();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && board.dataset.view && !document.querySelector("dialog[open]")) {
    navigate(links[0]);
  }
});
page.addEventListener("scroll", () => {
  if (mobile.matches) updateNavigation();
}, { passive: true });
reducedMotion.addEventListener("change", stopMoves);
mobile.addEventListener("change", syncView);
window.addEventListener("hashchange", syncView);
window.addEventListener("resize", () => updateNavigation(true));
syncView();
document.fonts.ready.then(() => updateNavigation(true));

const copy = document.getElementById("copy-email");
const email = document.querySelector(".contact a");
const feedback = document.querySelector(".contact [role=status]");
let clearFeedback;
copy.hidden = false;
copy.addEventListener("click", async () => {
  clearTimeout(clearFeedback);
  try {
    await navigator.clipboard.writeText(email.textContent.trim());
    feedback.textContent = "Email copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email.firstChild);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = "Address selected — copy manually";
  }
  clearFeedback = setTimeout(() => { feedback.textContent = ""; }, 3500);
});

const commands = document.getElementById("commands");
if (commands.showModal) {
  const search = commands.querySelector("input");
  const results = commands.querySelector(".results");
  const status = commands.querySelector("[role=status]");
  const actions = new Map();
  for (const link of [...links, ...document.querySelectorAll("[data-panel]")]) {
    const existing = actions.get(link.hash);
    if (existing) {
      existing.dataset.keywords += ` ${link.textContent.toLowerCase()}`;
      continue;
    }
    const label = link.hasAttribute("data-panel")
      ? document.querySelector(`${link.hash} h2`).textContent
      : link.getAttribute("aria-label") || link.textContent;
    const item = document.createElement("button");
    item.textContent = label;
    item.dataset.keywords = `${label} ${link.hash} ${link.textContent}`.toLowerCase();
    item.addEventListener("click", () => {
      commands.close();
      link.click();
    });
    results.append(item);
    actions.set(link.hash, item);
  }
  const items = [...actions.values()];
  function filterCommands() {
    const term = search.value.trim().toLowerCase();
    for (const item of items) item.hidden = !item.dataset.keywords.includes(term);
    status.textContent = items.every(item => item.hidden) ? "No matching sections or stories." : "";
  }
  function showCommands() {
    search.value = "";
    filterCommands();
    commands.showModal();
    results.scrollTop = 0;
  }
  if (/Mac|iPhone|iPad/.test(navigator.platform)) dock.querySelector("kbd").textContent = "⌘ K";
  document.querySelectorAll(".launcher").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", showCommands);
  });
  document.addEventListener("keydown", event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k" ||
        event.altKey || event.shiftKey || event.repeat || document.querySelector("dialog[open]") ||
        event.target.isContentEditable || event.target.closest("input, textarea, select")) return;
    event.preventDefault();
    showCommands();
  });
  search.addEventListener("input", filterCommands);
  commands.addEventListener("keydown", event => {
    const visible = items.filter(item => !item.hidden);
    if (event.key === "Enter" && event.target === search) {
      event.preventDefault();
      visible[0]?.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const index = visible.indexOf(event.target);
      const next = event.key === "ArrowDown" ? index + 1 : index === -1 ? visible.length - 1 : index - 1;
      (visible[next] || search).focus();
    }
  });
  commands.addEventListener("click", event => {
    if (outsideDialog(event)) commands.close();
  });
}
