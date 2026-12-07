import { parseSite, isOpenNow, formatWindow } from "./schedule.js";

const $ = (id) => document.getElementById(id);

const load = async () => (await chrome.storage.local.get("rules")).rules ?? [];
const save = (rules) => chrome.storage.local.set({ rules });

function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function removeWindow(site, index) {
  const rules = await load();
  const rule = rules.find((r) => r.site === site);
  rule?.windows.splice(index, 1);
  // A site with no times left would be blocked all day, which is not what removing a time means.
  await save(rules.filter((r) => r.windows.length > 0));
}

async function removeSite(site) {
  await save((await load()).filter((r) => r.site !== site));
}

async function render() {
  const rules = await load();
  const items = rules.map((rule) => {
    const state = isOpenNow(rule) ? "open now" : "blocked now";
    const remove = el("button", { type: "button", textContent: "Remove site" });
    remove.addEventListener("click", () => removeSite(rule.site));

    const times = rule.windows.map((w, index) => {
      const chip = el("button", {
        type: "button",
        textContent: `${formatWindow(w)}  ✕`,
        title: "Remove this time",
      });
      chip.addEventListener("click", () => removeWindow(rule.site, index));
      return chip;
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
setInterval(render, 15000);
render();
