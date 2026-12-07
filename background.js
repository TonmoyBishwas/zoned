import { isBlocked } from "./schedule.js";

const ALARM = "zoned-tick";

async function closeBlockedTabs() {
  const { rules = [], pausedUntil = 0 } = await chrome.storage.local.get(["rules", "pausedUntil"]);
  if (Date.now() < pausedUntil) return;
  const tabs = await chrome.tabs.query({});
  const now = new Date();
  const blocked = tabs.filter((t) => isBlocked(t.pendingUrl || t.url || "", rules, now));

  for (const windowId of new Set(blocked.map((t) => t.windowId))) {
    const ids = blocked.filter((t) => t.windowId === windowId).map((t) => t.id);
    try {
      // Closing every tab would close the window (and maybe the browser), so leave a new tab behind.
      if (ids.length === tabs.filter((t) => t.windowId === windowId).length) {
        await chrome.tabs.create({ windowId });
      }
      await chrome.tabs.remove(ids);
    } catch (error) {
      // The tab or window went away, or is being dragged. The next check retries.
      console.warn("Zoned could not close a tab:", error.message);
    }
  }
}

// Run checks one at a time so two events never act on the same tab list.
let queue = Promise.resolve();
function enforce() {
  queue = queue.then(closeBlockedTabs).catch((error) => console.error(error));
}

// A check at the start of every minute closes tabs that are open when their time ends.
async function ensureAlarm() {
  if (await chrome.alarms.get(ALARM)) return;
  const nextMinute = Math.ceil(Date.now() / 60000) * 60000;
  await chrome.alarms.create(ALARM, { when: nextMinute, periodInMinutes: 1 });
}

chrome.tabs.onCreated.addListener(enforce);
chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.url || change.status === "loading") enforce();
});
chrome.tabs.onActivated.addListener(enforce);
chrome.alarms.onAlarm.addListener(enforce);
chrome.storage.onChanged.addListener(enforce);
chrome.runtime.onInstalled.addListener(enforce);
chrome.runtime.onStartup.addListener(enforce);

ensureAlarm();
enforce();
