// Area filter for the "All projects" list (works at every screen size).
(() => {
  const buttons = document.querySelectorAll(".pf-bar button");
  const rows = document.querySelectorAll(".preview-row");
  buttons.forEach((button) => button.addEventListener("click", () => {
    const area = button.dataset.filter;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    rows.forEach((row) => { row.hidden = area !== "all" && row.dataset.area !== area; });
    document.dispatchEvent(new CustomEvent("projects:filtered"));
  }));
})();

// Hover / focus preview for the "All projects" list.
// Content is read from the detail pages, so it is only written in one place.
(() => {
  const list = document.querySelector(".preview-list");
  if (!list || !window.matchMedia("(min-width: 1000px) and (hover: hover)").matches) return;

  const wrap = document.createElement("div");
  wrap.className = "pv-wrap";
  list.before(wrap);
  const panel = document.createElement("aside");
  panel.className = "pv-panel";
  panel.setAttribute("aria-live", "polite");
  wrap.append(list, panel);

  const pages = new Map();
  const load = (url) => {
    if (!pages.has(url)) {
      pages.set(url, fetch(url)
        .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
        .then((t) => new DOMParser().parseFromString(t, "text/html"))
        .catch(() => null));
    }
    return pages.get(url);
  };

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text.replace(/\s+/g, " ").trim();
    return node;
  };

  let current;
  async function show(row) {
    if (row === current) return;
    current = row;
    list.querySelectorAll(".preview-row").forEach((r) => r.classList.toggle("is-active", r === row));

    const [url, id] = row.getAttribute("href").split("#");
    const doc = await load(url);
    if (row !== current) return; // the pointer has already moved on
    const card = doc && doc.getElementById(id);
    const pick = (selector) => card && card.querySelector(selector);
    const nodes = [];

    const img = pick(".archive-thumb img");
    if (img) {
      const figure = el("figure", "pv-media");
      const copy = el("img");
      copy.src = img.getAttribute("src");
      copy.alt = img.getAttribute("alt") || "";
      figure.append(copy);
      nodes.push(figure);
    }
    nodes.push(el("p", "pv-meta", row.querySelector(".preview-tag").textContent));
    nodes.push(el("h3", "pv-title", row.querySelector("strong").textContent));
    const summary = pick(".project-summary") || row.querySelector("small");
    nodes.push(el("p", "pv-summary", summary.textContent));

    const award = pick(".achievement-tags");
    if (award) nodes.push(el("p", "pv-award", [...award.children].map((c) => c.textContent.trim()).join(" · ")));

    if (card) {
      const tags = el("ul", "pv-tags");
      card.querySelectorAll(".compact-tags span").forEach((t) => tags.append(el("li", "", t.textContent)));
      if (tags.children.length) nodes.push(tags);
    }
    const more = el("a", "pv-link", "Read the full project →");
    more.href = row.getAttribute("href");
    nodes.push(more);
    panel.replaceChildren(...nodes);
  }

  // A short delay stops the panel flickering while the pointer crosses rows.
  let timer;
  list.querySelectorAll(".preview-row").forEach((row) => {
    row.addEventListener("mouseenter", () => { clearTimeout(timer); timer = setTimeout(() => show(row), 90); });
    row.addEventListener("mouseleave", () => clearTimeout(timer));
    row.addEventListener("focus", () => show(row));
  });
  show(list.querySelector(".preview-row"));
  document.addEventListener("projects:filtered", () => {
    clearTimeout(timer);
    show(list.querySelector(".preview-row:not([hidden])"));
  });
})();
