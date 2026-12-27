import {createHash} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';

export const today = () => new Date().toISOString().slice(0,10);
const AGENT = 'light-documents-check/1.0';
/** One polite client per manufacturer: one request at a time, with the pause its site asks for. */
export function site({delay = 300} = {}) {
  let last = 0;
  return async function get(url, {headers = {}, method = 'GET'} = {}) {
    await wait(Math.max(0,last+delay-Date.now()));
    try {
      const response = await fetch(url,{method,headers:{'User-Agent':AGENT,...headers},signal:AbortSignal.timeout(60000)});
      if (!response.ok) throw Error(`${response.status} from ${url}`);
      return response;
    } catch (error) {throw error.message.includes(' from ') ? error : Error(`no answer from ${url}`);}
    finally {last = Date.now();}
  };
}
const entities = {amp:'&',quot:'"',nbsp:' ',lt:'<',gt:'>',ndash:'–'};
export const plain = html => html.replace(/<[^>]*>/gu,' ').replace(/&#(\d+);/gu,(_,code) => String.fromCodePoint(Number(code))).replace(/&(\w+);/gu,(all,name) => entities[name] ?? all).replace(/\s+/gu,' ').trim();
export const links = (html, base) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/giu)].flatMap(([,attributes,inner]) => {
  const href = /\bhref="([^"]+)"/iu.exec(attributes)?.[1]?.replaceAll('&amp;','&');
  if (!href || !URL.canParse(href,base)) return [];
  return [{url:new URL(href,base).href,text:plain(inner),attributes}];
});
export const slug = text => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/gu,'-').replace(/^-|-$/gu,'');
export const extensionOf = url => /\.([a-z0-9]{2,5})$/iu.exec(new URL(url).pathname)?.[1]?.toLowerCase() ?? null;
/** 20260316 inside a file name, as 2026-03-16. */
export function dateIn(text) {
  const found = /(?<!\d)(20[12]\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/u.exec(text);
  return found ? found.slice(1).join('-') : null;
}
const parts = version => (version?.match(/\d+/gu) ?? []).map(Number);
export function compareVersions(a, b) {
  const left = parts(a), right = parts(b);
  for (let i = 0; i < Math.max(left.length,right.length); i++) {const difference = (left[i] ?? -1)-(right[i] ?? -1); if (difference) return difference;}
  return 0;
}
export const newest = (items, version = item => item.version) => items.reduce((best,item) => !best || compareVersions(version(item),version(best)) > 0 ? item : best,undefined);
/** Reads the file once to record its size and checksum. */
export async function fingerprint(get, url) {
  const response = await get(url), bytes = Buffer.from(await response.arrayBuffer());
  if (/^\s*<(?:!doctype html|html)/iu.test(bytes.subarray(0,200).toString('latin1'))) throw Error(`a web page instead of a file from ${url}`);
  // A link such as /get-download/18586/ leads to the real file, whose name a light may look for.
  const name = extensionOf(url) ? null : decodeURIComponent(new URL(response.url).pathname.split('/').at(-1));
  return {size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),...(name && extensionOf(response.url) ? {name} : {})};
}
/** `document(...)` with the fields every reader sets the same way. */
export const document = ({id,modelIds,kind,title,version = null,date = null,url = null,extension = url && extensionOf(url),page,part,fingerprint: check = true}) => ({
  id,modelIds,kind,title,version,date,file:url ? {url,extension,size:null,sha256:null} : null,page,...(part ? {part} : {}),...(url && !check ? {noFingerprint:true} : {})
});
