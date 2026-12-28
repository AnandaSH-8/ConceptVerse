// Run after npm run build. Check the HTML learners actually receive.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const checklist = readFileSync("LESSON-REVIEW.md", "utf8");
const entries = [...checklist.matchAll(/^- \[x\] (.+) \(\x60([^\x60]+)\x60\)$/gm)];
const ids = entries.map(match => match[2]);
assert.ok(ids.length > 0);
assert.equal(new Set(ids).size, ids.length, "Repeated lesson ID");

function buttons(html, tag) {
  const area = html.split("<" + tag)[1].split("</" + tag + ">")[0];
  return [...area.matchAll(/<button[^>]*>(.*?)<\/button>/gs)]
    .map(match => match[1].replace(/<[^>]*>/g, "").trim());
}

const labels = entries.map(match => match[1].replaceAll("&", "&amp;"));
const tabs = ["Explanation", "Real-World Analogy", "Internals", "Practical Example", "Summary"];
for (const [index, id] of ids.entries()) {
  const path = id === "http" ? "index" : id === "intro" || id.includes("-") ? "learn/" + id : id;
  const html = readFileSync(".next/server/app/" + path + ".html", "utf8");
  const sidebar = buttons(html, "nav").filter(t => t.startsWith("•")).map(t => t.slice(1));
  assert.deepEqual(sidebar, labels, id + " sidebar");
  const controls = buttons(html, "main");
  assert.deepEqual(controls.slice(-5), tabs, id + " lesson tabs");
  const nav = controls.slice(0, -5);
  if (index > 0) assert.ok(nav.shift()?.includes(id === "http" ? "Introduction" : labels[index - 1]), id + " previous");
  if (index < ids.length - 1) assert.ok(nav.shift()?.includes(labels[index + 1]), id + " next");
  assert.equal(nav.length, 0);
}
console.log(ids.length + " lesson pages passed sidebar, navigation label and tab checks.");
