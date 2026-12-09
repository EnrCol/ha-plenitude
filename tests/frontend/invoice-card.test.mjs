import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
class Node {
  constructor(tag = "root") { this.tag = tag; this.children = []; this.attributes = {}; this.dataset = {}; this.open = false; this.textContent = ""; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.append(node); return node; }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, val) { this.attributes[name] = val; if (name === "data-year") this.dataset.year = val; }
  addEventListener() {}
  attachShadow() { return this.shadowRoot = new Node(); }
  find(pred) { return this.children.flatMap(n => [ ...(pred(n) ? [n] : []), ...n.find(pred)]); }
  querySelectorAll(selector) { assert.equal(selector, "details[data-year]"); return this.find(n => n.tag === "details" && n.dataset.year !== undefined); }
}
const registry = new Map();
const sandbox = { HTMLElement: Node, document: { createElement: tag => new Node(tag), documentElement: {lang:"it"} }, window: { CustomElementRegistryPolyfill:true }, customElements: { get: key => registry.get(key), define: (key, cls) => registry.set(key, cls) }, navigator:{language:"it-IT"}, console:{info(){}}, Intl, Date, Math };
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL("../../custom_components/plenitude/frontend/plenitude-cards.js", import.meta.url), "utf8"), sandbox);
test("year grouping handles missing amounts and sorts newest first", () => {
 const groups = sandbox.groupInvoicesByYear([{emissione:"2025-01-01",importo:12},{emissione:"2026-01-01",importo:10},{emissione:"2026-11-01",importo:5},{emissione:null,importo:null}]);
 assert.equal(groups.length,3); assert.equal(groups[0].year,"2026"); assert.equal(groups[0].total,15); assert.equal(groups[0].items[0].emissione,"2026-11-01"); assert.equal(groups[2].total,null);
});
test("non-admin with readable sensor sees PDF buttons and annual accordions", () => {
 const card = new (registry.get("plenitude-invoice-card"))(); card.setConfig({entity:"sensor.luce",show_archive:false});
 const bills=[{numero:"123",emissione:"2026-11-27",scadenza:"2026-12-22",importo:144.82,stato:"PAGATA",pdf_disponibile:true},{numero:"124",emissione:"2025-01-01",importo:99,pdf_disponibile:false}];
 card.hass={states:{"sensor.luce":{attributes:{bollette:bills,config_entry_id:"entry"}}},locale:{language:"it"},user:{is_admin:false}};
 const tree=card.shadowRoot; const groups=tree.querySelectorAll("details[data-year]");
 assert.equal(groups.length,2); assert.equal(groups[0].open,true); assert.equal(groups[1].open,false);
 assert.match(groups[0].children[0].textContent,/2026.*144,82/);
 assert.deepEqual(tree.find(n=>n.tag==="button").map(n=>n.textContent),["Apri PDF","Scarica PDF"]);
 groups[0].open=false; card._render(); assert.equal(tree.querySelectorAll("details[data-year]")[0].open,false);
});
