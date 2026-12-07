// Pure scheduling logic, shared by the service worker, the pages and the tests.
// A rule looks like: { site: "instagram.com", windows: [{ start: "13:00", end: "14:00" }] }

/** Turns a pasted link ("https://www.instagram.com/reels") into "instagram.com", or null. */
export function parseSite(input) {
  const text = String(input).trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.replace(/\.$/, "").replace(/^www\./, "");
    return host.includes(".") || host === "localhost" ? host : null;
  } catch {
    return null;
  }
}

/** The most specific rule covering this URL (a rule also covers its subdomains), or null. */
export function findRule(url, rules) {
  let host;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    host = parsed.hostname.replace(/\.$/, "");
  } catch {
    return null;
  }
  const matches = rules.filter((r) => host === r.site || host.endsWith(`.${r.site}`));
  return matches.sort((a, b) => b.site.length - a.site.length)[0] ?? null;
}

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Start is included, end is not. A window such as 23:00-01:00 runs past midnight. */
export function inWindow({ start, end }, date) {
  const now = date.getHours() * 60 + date.getMinutes();
  const from = toMinutes(start);
  const to = toMinutes(end);
  return from <= to ? now >= from && now < to : now >= from || now < to;
}

export const isOpenNow = (rule, date = new Date()) => rule.windows.some((w) => inWindow(w, date));

/** Sites without a rule are never blocked. */
export function isBlocked(url, rules, date = new Date()) {
  const rule = findRule(url, rules);
  return rule !== null && !isOpenNow(rule, date);
}

const sameWindow = (a, b) => a.start === b.start && a.end === b.end;

/** Replaces one time slot in place. A slot edited to match another one is merged with it. */
export function replaceWindow(windows, old, next) {
  const updated = windows.map((w) => (sameWindow(w, old) ? next : w));
  return updated.filter((w, i) => updated.findIndex((other) => sameWindow(w, other)) === i);
}

/** "13:00" -> "1:00 PM" */
export function formatTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export const formatWindow = ({ start, end }) => `${formatTime(start)} – ${formatTime(end)}`;
