import { isOpenNow, formatWindow } from "./schedule.js";

const PAUSE_MINUTES = [1, 3, 5, 10, 30];
const $ = (id) => document.getElementById(id);

function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function pause(minutes) {
  const pausedUntil = Date.now() + minutes * 60000;
  // Wakes the service worker when the pause ends, so open tabs close on time.
  await chrome.alarms.create("zoned-resume", { when: pausedUntil });
  await chrome.storage.local.set({ pausedUntil });
}

async function resume() {
  await chrome.alarms.clear("zoned-resume");
  await chrome.storage.local.remove("pausedUntil");
}

async function render() {
  const { rules = [], pausedUntil = 0 } = await chrome.storage.local.get(["rules", "pausedUntil"]);
  const seconds = Math.ceil((pausedUntil - Date.now()) / 1000);
  const paused = seconds > 0;

  $("status").textContent = paused
    ? `Blocking paused · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} left`
    : "Pause blocking for (minutes):";
  $("choices").hidden = paused;
  $("resume").hidden = !paused;

  const items = rules.map((rule) =>
    el("li", { className: "card" },
      el("strong", { textContent: `${paused || isOpenNow(rule) ? "🟢" : "🔴"} ${rule.site}` }),
      el("div", { className: "muted", textContent: rule.windows.map(formatWindow).join(", ") })));

  $("list").replaceChildren(
    ...(items.length ? items : [el("li", { className: "muted", textContent: "No sites yet." })]));
}

$("choices").append(...PAUSE_MINUTES.map((minutes) => {
  const button = el("button", { type: "button", textContent: String(minutes), title: `Pause for ${minutes} min` });
  button.addEventListener("click", () => pause(minutes));
  return button;
}));
$("resume").addEventListener("click", resume);
$("manage").addEventListener("click", () => chrome.runtime.openOptionsPage());

chrome.storage.onChanged.addListener(render);
setInterval(render, 1000);
render();
