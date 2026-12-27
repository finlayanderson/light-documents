// Accepts proposed changes into catalogue.json.
// node approve.mjs            everything proposed
// node approve.mjs <id> ...   some of it
// node approve.mjs --dates    only the day of the check, for manufacturers with nothing to approve
import {today} from './common.mjs';
import {makerOf,proposedPath,readCatalogue,readJson,writeCatalogue} from './catalogue.mjs';

const args = process.argv.slice(2), dates = args.includes('--dates'), ids = args.filter(arg => arg !== '--dates');
const catalogue = await readCatalogue(), proposed = await readJson(proposedPath); if (!proposed) throw Error('Run check.mjs first.');
const unknown = ids.filter(id => !proposed.changes.some(change => change.id === id)); if (unknown.length) throw Error(`Not proposed: ${unknown.join(', ')}`);
const documents = new Map(catalogue.documents.map(item => [item.id,item])), makers = new Map(catalogue.makers.map(item => [item.manufacturerId,item]));
const accepted = dates ? [] : proposed.changes.filter(change => !ids.length || ids.includes(change.id)), left = new Set(proposed.changes.filter(change => !accepted.includes(change)).map(makerOf));
for (const {id,from,to} of accepted) {
  const now = JSON.stringify(documents.get(id) ?? null);
  if (now !== JSON.stringify(from ?? null) && now !== JSON.stringify(to)) throw Error(`${id} changed since the check. Run check.mjs again.`);
  if (to) documents.set(id,to); else documents.delete(id);
}
// A manufacturer with something still to approve keeps its old date, so nobody takes its entries for current.
for (const maker of proposed.makers) if (!left.has(maker.manufacturerId)) makers.set(maker.manufacturerId,maker);
await writeCatalogue({schemaVersion:1,updatedAt:today(),makers:[...makers.values()],documents:[...documents.values()]});
console.log(`Accepted ${accepted.length} of ${proposed.changes.length} changes. The list holds ${documents.size} documents.`);
