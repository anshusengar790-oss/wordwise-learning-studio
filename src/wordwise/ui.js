import { icon } from "./icons.js";
export { icon };

export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

export const link = (route, label, cls = "text-link", name = "arrow") =>
  `<a class="${cls}" href="#/${route}">${label}${name ? icon(name, 17) : ""}</a>`;

export const tile = (name, tone) =>
  `<span class="tile-icon tone-${tone}">${icon(name, 24)}</span>`;

export const head = (eyebrow, title, desc) =>
  `<div class="page-head"><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div>`;

export const classOptions = (selected, all = false) =>
  (all ? '<option value="0">All classes</option>' : "") +
  Array.from(
    { length: 10 },
    (_, i) =>
      `<option value="${i + 1}" ${+selected === i + 1 ? "selected" : ""}>Class ${i + 1}</option>`,
  ).join("");

export const categories = [
  "Parts of speech",
  "Tenses",
  "Sentence structure",
  "Translation",
  "Additional grammar",
  "Vocabulary",
  "Writing skills",
];

export const categoryStyle = {
  "Parts of speech": ["type", "mint"],
  Tenses: ["clock", "peach"],
  "Sentence structure": ["layers", "yellow"],
  Translation: ["translate", "blue"],
  "Additional grammar": ["book", "mint"],
  Vocabulary: ["dictionary", "peach"],
  "Writing skills": ["pen", "yellow"],
};

export async function api(path, options = {}) {
  try {
    const response = await fetch("/api" + path, {
      method: options.method || "GET",
      headers:
        options.method === "POST" ? { "Content-Type": "application/json" } : {},
      body: options.method === "POST" ? options.body : undefined,
    });

    const data = await response.json();

    if (!response.ok) {
      throw Error(data?.detail || "Please try again.");
    }

    return data;
  } catch (error) {
    throw Error(error?.message || "Please try again.");
  }
}

export const post = (path, body) =>
  api(path, { method: "POST", body: JSON.stringify(body) });

export function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("wordwise." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem("wordwise." + key, JSON.stringify(value));
  } catch {}
}

export function removeStore(key) {
  try {
    localStorage.removeItem("wordwise." + key);
  } catch {}
}

let toastTimer;

export function toast(message) {
  const el = document.querySelector("#toast");
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("visible"), 2600);
}

export function errorBox(error) {
  return `<div class="error" role="alert">${esc(error.message || error)}</div>`;
}

export function lessonCard(x, completed = []) {
  return `<article class="card lesson-card">
    <div class="tag-row"><span class="pill">Class ${x.class_level}</span><span class="tag">${esc(x.difficulty)}</span>${completed.includes(x.id) ? '<span class="tag">Completed</span>' : ""}</div>
    <h3>${esc(x.name)}</h3><p>${esc(x.definitions.en)}</p>
    ${link("lesson/" + encodeURIComponent(x.id), "Read lesson")}
  </article>`;
}
