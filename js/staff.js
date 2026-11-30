// staff.js — live notices from hospital staff ("Pharmacy counter 2 closed, use counter 4").
// Saved in this browser only (prototype). Open #staff in a second tab to try it.

const KEY = "bolo.notices";
const WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5 };
const DEV_DIGITS = "०१२३४५६७८९";

export function loadNotices() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function saveNotices(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode: keep in memory only */ }
}

function numbersIn(text) {
  const t = text.replace(/[०-९]/g, (d) => DEV_DIGITS.indexOf(d)).toLowerCase();
  const out = [];
  const re = /(\d+)|([a-zऀ-ॿ]+)/g;
  let m;
  while ((m = re.exec(t))) {
    if (m[1]) out.push(Number(m[1]));
    else if (WORD_NUM[m[2]] != null && /counter|काउंटर|kaunter/.test(t)) out.push(WORD_NUM[m[2]]);
  }
  return out;
}

// Understand a spoken or typed notice.
export function parseNotice(text) {
  const t = text.toLowerCase();
  const nums = numbersIn(text);
  const closedWord = /(closed|close|band|बंद|shut|not working)/.test(t);
  const notice = { text: text.trim(), at: Date.now(), closed: null, useInstead: null };
  if (closedWord && nums.length) {
    notice.closed = nums[0];
    if (nums.length > 1) notice.useInstead = nums[1];
  }
  return notice;
}

export function addNotice(text) {
  const list = loadNotices();
  list.unshift(parseNotice(text));
  saveNotices(list.slice(0, 20));
  return list;
}

export function removeNotice(at) {
  const list = loadNotices().filter((n) => n.at !== at);
  saveNotices(list);
  return list;
}
