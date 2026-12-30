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

const mobile = matchMedia("(max-width: 1023px)");
const dock = document.querySelector("nav");
const links = [...document.querySelectorAll("nav a")];
const sections = links.map(link => document.querySelector(link.hash));

function updateNavigation(force = false) {
  const atBottom = page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
  const threshold = Math.min(page.clientHeight * 0.3, 180);
  const positions = sections.map(section => section.getBoundingClientRect().top);
  const target = links.findIndex(link => link.hash === location.hash);
  let current = 0;
  positions.forEach((top, index) => {
    if (top <= threshold && top > positions[current] + 1) current = index;
  });
  // Grid neighbours and the last tablet sections can share a scroll destination.
  if (atBottom && page.scrollTop > 0) {
    current = target >= 0 && positions[target] >= 0 ? target : links.length - 1;
  } else if (target >= 0 && (Math.abs(positions[target]) <= 26 || page.scrollHeight === page.clientHeight)) {
    current = target;
  } else if (page.scrollTop < 2) {
    current = 0;
  } else if (!mobile.matches && current === 0) {
    current = 1;
  }
  const active = links[current];
  if (!force && active.hasAttribute("aria-current")) return;
  dock.style.setProperty("--slide", `${active.offsetLeft}px`);
  dock.style.setProperty("--size", `${active.offsetWidth}px`);
  links.forEach((link, index) => {
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

page.addEventListener("scroll", () => updateNavigation(), { passive: true });
window.addEventListener("hashchange", () => updateNavigation());
window.addEventListener("resize", () => updateNavigation(true));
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
