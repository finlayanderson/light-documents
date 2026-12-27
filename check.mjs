// Reads the manufacturers' sites and proposes changes to the approved list. Changes nothing but proposed.json.
// node check.mjs [manufacturer ...]
import fs from 'node:fs/promises';
import {compareVersions,extensionOf,fingerprint,site,today} from './common.mjs';
import {held,lights,proposedPath,readCatalogue,readJson} from './catalogue.mjs';
import astera from './makers/astera.mjs';
import byHand from './makers/by-hand.mjs';
import creamsource from './makers/creamsource.mjs';
import etc from './makers/etc.mjs';
import fiilex from './makers/fiilex.mjs';
import litegear from './makers/litegear.mjs';
import litepanels from './makers/litepanels.mjs';
import nanlux from './makers/nanlux.mjs';

const makers = [astera,creamsource,etc,fiilex,litegear,litepanels,nanlux,...byHand], names = process.argv.slice(2);
const wrong = names.filter(name => !makers.some(maker => maker.id === name));
if (wrong.length) throw Error(`Unknown manufacturer: ${wrong.join(', ')}. Choose from ${makers.map(maker => maker.id).join(', ')}.`);
const catalogue = await readCatalogue(), previous = await readJson(proposedPath);
// A file read before is read again only when the manufacturer's site reports another size for it.
const known = new Map();
for (const item of [...previous?.changes?.flatMap(change => change.to ? [change.to] : []) ?? [],...catalogue.documents]) if (item.file?.sha256) known.set(item.file.url,item.file);

// Some sites store files under a code. Such a name says nothing on a USB drive, so the title is used.
const readable = (name,item) => name && /^[0-9a-f]{10,}\.\w+$/.test(name) ? `${item.title.replace(/[^\w .()-]+/g,'-')}${name.slice(name.lastIndexOf('.'))}` : name;
async function unchanged(get, file, problems, id) {
  try {const size = Number((await get(file.url,{method:'HEAD',headers:{'Accept-Encoding':'identity'}})).headers.get('content-length')); return !size || size === file.size;}
  catch (error) {problems.push(`${id}: its size could not be compared, kept as it was. ${error.message}`); return true;}
}
async function look(maker) {
  const {documents,skipped} = await maker.read({models:lights}), get = site({delay:maker.id === 'litegear' ? 10000 : 300}), problems = [], ids = new Set();
  for (const item of documents) {
    if (ids.has(item.id)) throw Error(`two documents called ${item.id}`); ids.add(item.id);
    const skip = item.noFingerprint; delete item.noFingerprint;
    if (!item.file || skip) continue;
    const seen = known.get(item.file.url);
    if (seen && (extensionOf(item.file.url) || seen.name) && await unchanged(get,seen,problems,item.id)) {item.file = {...item.file,size:seen.size,sha256:seen.sha256,...(seen.name ? {name:readable(seen.name,item)} : {})}; continue;}
    try {item.file = {...item.file,...await fingerprint(get,item.file.url)}; if (item.file.name) item.file.name = readable(item.file.name,item);} catch (error) {problems.push(`${item.id}: ${error.message}`);}
  }
  return {documents,skipped,problems};
}
const chosen = makers.filter(maker => !names.length || names.includes(maker.id)), changes = [], checked = [], failed = [], report = [];
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
for (const [index,result] of (await Promise.allSettled(chosen.map(look))).entries()) {
  const maker = chosen[index], own = catalogue.documents.filter(item => item.modelIds[0].startsWith(`${maker.maker.manufacturerId}.`));
  if (result.status === 'rejected') {failed.push(`${maker.id}: ${result.reason.message}`); report.push(`${maker.id}: FAILED, its entries stay as they are. ${result.reason.message}`); continue;}
  const {documents,skipped,problems} = result.value, before = changes.length;
  failed.push(...problems.map(line => `${maker.id}: ${line}`));
  checked.push({...maker.maker,checkedAt:maker.checkedAt ?? today()});
  for (const item of documents) {
    if (held[item.id]) continue;
    const old = own.find(entry => entry.id === item.id);
    if (!old) changes.push({change:'new',id:item.id,to:item});
    // A withdrawn entry stays withdrawn until the manufacturer lists something else.
    else if (!same({...old,withdrawn:undefined},{...item,withdrawn:undefined})) changes.push({change:compareVersions(item.version,old.version) < 0 ? 'OLDER VERSION' : 'changed',id:item.id,from:old,to:item});
  }
  for (const old of own) if (!held[old.id] && !documents.some(item => item.id === old.id)) changes.push({change:'gone',id:old.id,from:old,to:null});
  report.push(`${maker.id}: ${documents.length} documents, ${changes.length-before} changes`,...problems.map(line => `  file not checked: ${line}`),...skipped.map(line => `  left out: ${line}`));
}
await fs.writeFile(proposedPath,`${JSON.stringify({checkedAt:today(),makers:checked,changes,failed},null,2)}\n`);
for (const [id,reason] of Object.entries(held)) report.push(`held: ${id} (${reason})`);
console.log(report.join('\n'));
const flat = item => ({...item,...Object.fromEntries(Object.entries(item?.file ?? {}).map(([key,value]) => [`file ${key}`,value])),file:undefined});
const differences = (from,to) => [...new Set([...Object.keys(flat(from)),...Object.keys(flat(to))])].filter(key => key !== 'withdrawn' && !same(flat(from)[key],flat(to)[key])).join(', ');
const label = item => [item.title,item.version,item.date].filter(Boolean).join(' · ');
for (const {change,id,from,to} of changes) console.log(`${change.padEnd(8)} ${id}\n         ${from ? `${label(from)}  →  ` : ''}${to ? label(to) : 'no longer listed'}${from && to ? `\n         Differs in: ${differences(from,to)}` : ''}`);
const next = new Map(catalogue.documents.map(item => [item.id,item])); for (const {id,to} of changes) if (to) next.set(id,to); else next.delete(id);
const missing = (kind) => lights.filter(light => ![...next.values()].some(item => item.modelIds.includes(light.id) && kind(item)));
console.log(`\nNo manual: ${missing(item => ['manual','quick-guide'].includes(item.kind)).map(light => light.id).join(', ') || 'none'}`);
console.log(`No firmware: ${missing(item => item.kind === 'firmware').map(light => light.id).join(', ') || 'none'}`);
console.log(changes.length ? '\nLook through these, then: node approve.mjs [id ...]' : '\nNothing to approve. approve.mjs still records the day of this check.');
