import fs from 'node:fs/promises';
import {validate} from './validate.mjs';

export const cataloguePath = new URL('catalogue.json',import.meta.url), proposedPath = new URL('proposed.json',import.meta.url);
export const readJson = async path => {try {return JSON.parse(await fs.readFile(path,'utf8'));} catch (error) {if (error.code === 'ENOENT') return null; throw error;}};
export const lights = await readJson(new URL('lights.json',import.meta.url));
/** Entries the checker must leave as they are, each with the reason. */
export const held = await readJson(new URL('hold.json',import.meta.url)) ?? {};
export const readCatalogue = () => readJson(cataloguePath);
export const makerOf = change => (change.to ?? change.from).modelIds[0].split('.')[0];
/** Checks the list and saves it. */
export async function writeCatalogue(catalogue) {
  const sorted = {...catalogue,makers:catalogue.makers.toSorted((a,b) => a.manufacturerId < b.manufacturerId ? -1 : 1),documents:catalogue.documents.toSorted((a,b) => a.id < b.id ? -1 : 1)};
  validate(sorted,lights);
  await fs.writeFile(cataloguePath,`${JSON.stringify(sorted,null,2)}\n`);
}
