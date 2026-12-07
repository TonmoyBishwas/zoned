import { isOpenNow, formatWindow } from "./schedule.js";

const { rules = [] } = await chrome.storage.local.get("rules");

const items = rules.map((rule) => {
  const item = document.createElement("li");
  item.className = "card";
  const name = document.createElement("strong");
  name.textContent = `${isOpenNow(rule) ? "🟢" : "🔴"} ${rule.site}`;
  const times = document.createElement("div");
  times.className = "muted";
  times.textContent = rule.windows.map(formatWindow).join(", ");
  item.append(name, times);
  return item;
});

if (!items.length) {
  const empty = document.createElement("li");
  empty.className = "muted";
  empty.textContent = "No sites yet.";
  items.push(empty);
}

document.getElementById("list").replaceChildren(...items);
document.getElementById("manage").addEventListener("click", () => chrome.runtime.openOptionsPage());
