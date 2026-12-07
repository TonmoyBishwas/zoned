import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSite, findRule, inWindow, isBlocked, formatWindow, replaceWindow } from "../schedule.js";

const at = (h, m = 0) => new Date(2026, 0, 1, h, m);
const rules = [{ site: "instagram.com", windows: [{ start: "13:00", end: "14:00" }] }];

test("parseSite accepts links and bare domains", () => {
  assert.equal(parseSite("https://www.instagram.com/reels?x=1"), "instagram.com");
  assert.equal(parseSite("  Instagram.com "), "instagram.com");
  assert.equal(parseSite("localhost:3000"), "localhost");
  assert.equal(parseSite("instagram"), null);
  assert.equal(parseSite("chrome://extensions"), null);
  assert.equal(parseSite(""), null);
});

test("findRule covers subdomains but not look-alikes", () => {
  assert.ok(findRule("https://www.instagram.com/", rules));
  assert.ok(findRule("https://help.instagram.com/", rules));
  assert.equal(findRule("https://notinstagram.com/", rules), null);
  assert.equal(findRule("https://instagram.com.example.org/", rules), null);
  assert.equal(findRule("chrome://newtab/", rules), null);
});

test("the window includes its start and excludes its end", () => {
  assert.equal(isBlocked("https://instagram.com", rules, at(12, 59)), true);
  assert.equal(isBlocked("https://instagram.com", rules, at(13, 0)), false);
  assert.equal(isBlocked("https://instagram.com", rules, at(13, 59)), false);
  assert.equal(isBlocked("https://instagram.com", rules, at(14, 0)), true);
});

test("a window can run past midnight", () => {
  const night = { start: "23:00", end: "01:00" };
  assert.equal(inWindow(night, at(23, 30)), true);
  assert.equal(inWindow(night, at(0, 30)), true);
  assert.equal(inWindow(night, at(12)), false);
});

test("sites without a rule are never blocked", () => {
  assert.equal(isBlocked("https://example.com", rules, at(9)), false);
});

test("replaceWindow edits in place and merges duplicates", () => {
  const a = { start: "09:00", end: "10:00" };
  const b = { start: "13:00", end: "14:00" };
  const c = { start: "15:00", end: "16:00" };
  assert.deepEqual(replaceWindow([a, b], { ...a }, c), [c, b]);
  assert.deepEqual(replaceWindow([a, b], b, { ...a }), [a]);
});

test("times are shown in 12-hour form", () => {
  assert.equal(formatWindow({ start: "00:05", end: "13:00" }), "12:05 AM – 1:00 PM");
});
