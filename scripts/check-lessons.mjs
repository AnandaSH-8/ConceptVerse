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
const categories = [...checklist.split("## Verification notes")[0].matchAll(/^## (.+)$/gm)];
const openings = new Set();
const tabs = ["Explanation", "Real-World Analogy", "Internals", "Practical Example", "Summary"];
for (const [index, id] of ids.entries()) {
  const path = id === "intro" ? "index" : id.includes("-") ? "learn/" + id : id;
  const html = readFileSync(".next/server/app/" + path + ".html", "utf8");
  const descriptions = [...html.matchAll(/<p data-category-intro="([^"]+)"[^>]*>([^<]+)<\/p>/g)];
  assert.equal(descriptions.length, categories.length, id + " category introductions");
  assert.equal(new Set(descriptions.map(d => d[2].trim())).size, categories.length, id + " distinct descriptions");
  const opening = html.match(/<h1[^>]*>.*?<\/h1>\s*<p[^>]*>([^<]+)<\/p>/s)?.[1].trim();
  assert.ok(opening && !opening.endsWith("?"), id + " needs a definition below its title");
  assert.ok(!openings.has(opening), id + " repeats another lesson introduction");
  openings.add(opening);
  const sidebar = buttons(html, "nav").filter(t => t.startsWith("•")).map(t => t.slice(1));
  assert.deepEqual(sidebar, labels, id + " sidebar");
  if (id === "intro") {
    for (const link of ["/http", "/learn/backend-authorization", "/learn/db-transactions", "#chapters"]) {
      assert.ok(html.includes(`href="${link}"`), "Missing introduction link " + link);
    }
    continue;
  }
  const controls = buttons(html, "main");
  assert.deepEqual(controls.slice(-5), tabs, id + " lesson tabs");
  const nav = controls.slice(0, -5);
  if (index > 0) assert.ok(nav.shift()?.includes(id === "http" ? "Introduction" : labels[index - 1]), id + " previous");
  if (index < ids.length - 1) assert.ok(nav.shift()?.includes(labels[index + 1]), id + " next");
  assert.equal(nav.length, 0);
}
console.log(ids.length + " lesson pages passed introduction, sidebar, navigation label and tab checks.");
