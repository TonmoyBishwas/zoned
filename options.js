import { parseSite, isOpenNow, formatWindow, replaceWindow } from "./schedule.js";

const $ = (id) => document.getElementById(id);

const load = async () => (await chrome.storage.local.get("rules")).rules ?? [];
const save = (rules) => chrome.storage.local.set({ rules });

function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// The time slot being edited, as { site, start, end }, or null.
let editing = null;

async function removeWindow(site, { start, end }) {
  const rules = await load();
  const rule = rules.find((r) => r.site === site);
  if (rule) rule.windows = rule.windows.filter((w) => w.start !== start || w.end !== end);
  // A site with no times left would be blocked all day, which is not what removing a time means.
  await save(rules.filter((r) => r.windows.length > 0));
}

async function removeSite(site) {
  await save((await load()).filter((r) => r.site !== site));
}

function button(textContent, onClick, props) {
  const node = el("button", { type: "button", textContent, ...props });
  node.addEventListener("click", onClick);
  return node;
}

function stopEditing() {
  editing = null;
  render();
}

function slotView(site, w) {
  const edit = () => {
    editing = { site, ...w };
    render();
  };
  return el("div", { className: "slot" },
    el("span", { textContent: formatWindow(w) }),
    button("Edit", edit),
    button("✕", () => removeWindow(site, w), { title: "Remove this time" }));
}

function slotEditor(site, old) {
  const start = el("input", { type: "time", value: old.start, required: true, ariaLabel: "From" });
  const end = el("input", { type: "time", value: old.end, required: true, ariaLabel: "To" });
  const form = el("form", { className: "slot" },
    start, el("span", { textContent: "to" }), end,
    el("button", { className: "primary", textContent: "Save" }),
    button("Cancel", stopEditing));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const next = { start: start.value, end: end.value };
    if (next.start === next.end) return void ($("error").textContent = "Start and end time must differ.");
    $("error").textContent = "";

    const rules = await load();
    const rule = rules.find((r) => r.site === site);
    if (rule) rule.windows = replaceWindow(rule.windows, old, next);
    editing = null;
    await save(rules);
    // Saving unchanged times fires no storage event, so redraw here too.
    render();
  });
  return form;
}

async function render() {
  const { rules = [], pausedUntil = 0 } = await chrome.storage.local.get(["rules", "pausedUntil"]);
  const paused = Date.now() < pausedUntil;
  const items = rules.map((rule) => {
    const state = paused ? "blocking paused" : isOpenNow(rule) ? "open now" : "blocked now";
    const remove = button("Remove site", () => removeSite(rule.site));

    const times = rule.windows.map((w) => {
      const isEdited = editing?.site === rule.site && editing.start === w.start && editing.end === w.end;
      return isEdited ? slotEditor(rule.site, w) : slotView(rule.site, w);
    });

    return el("li", { className: "card" },
      el("div", { className: "row" },
        el("span", {},
          el("strong", { textContent: rule.site }),
          el("span", { className: "muted", textContent: ` · ${state}` })),
        remove),
      el("div", { className: "times" }, ...times));
  });

  $("list").replaceChildren(
    ...(items.length ? items : [el("li", { className: "muted", textContent: "No sites yet." })]));
}

$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const site = parseSite($("site").value);
  const start = $("start").value;
  const end = $("end").value;

  if (!site) return void ($("error").textContent = "Enter a website link, such as instagram.com.");
  if (start === end) return void ($("error").textContent = "Start and end time must differ.");
  $("error").textContent = "";

  const rules = await load();
  let rule = rules.find((r) => r.site === site);
  if (!rule) rules.push((rule = { site, windows: [] }));
  if (!rule.windows.some((w) => w.start === start && w.end === end)) rule.windows.push({ start, end });
  await save(rules);
  $("site").value = "";
});

chrome.storage.onChanged.addListener(render);
// Redrawing would throw away half-typed times, so the periodic refresh waits until editing ends.
setInterval(() => editing || render(), 15000);
render();
