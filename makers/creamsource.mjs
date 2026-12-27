import {compareVersions,document,links,newest,plain,site} from '../common.mjs';

const BASE = 'https://knowledge.creamsource.com/';
const vortex = ['vortex2','vortex2s','vortex4','vortex4s','vortex8','vortex8s','vortex24','vortex24s'].map(id => `creamsource.${id}`);
const months = {jan:'01',feb:'02',mar:'03',apr:'04',may:'05',jun:'06',jul:'07',aug:'08',sep:'09',oct:'10',nov:'11',dec:'12'};
/** "Released Aug 2025" or "Released 25 Apr 2022". */
export function released(text) {
  const [,day,month,year] = /Released\s+(?:(\d{1,2})\s+)?([A-Z][a-z]{2})[a-z]*\s+(\d{4})/u.exec(text) ?? [], number = months[month?.toLowerCase()];
  return number ? [year,number,...(day ? [day.padStart(2,'0')] : [])].join('-') : null;
}
const clean = url => {const link = new URL(url); link.search = ''; return link.href;};
export default {
  id:'creamsource',
  maker:{manufacturerId:'creamsource',page:BASE,install:{text:'Vortex: copy only the .sfb file to a FAT32 USB drive, insert it and power up; it installs by itself in 1 to 2 minutes. From CreamOS 3.0 it can also be updated from the light’s web page. Micro and SpaceX use Creamsource’s upgrade cable and utility.',page:`${BASE}updating-creamsource-firmware`}},
  async read() {
    const get = site(), documents = [];
    const open = async path => {const url = path.startsWith('https:') ? path : BASE+path, html = await (await get(url)).text(); return {url,text:plain(html),links:links(html,url)};};
    const file = (page,pattern) => page.links.find(link => link.url.includes('/hubfs/') && pattern.test(decodeURIComponent(new URL(link.url).pathname)));
    const add = (page,pattern,fields) => {const link = file(page,pattern); if (!link) throw Error(`no ${fields.title} on ${page.url}`); documents.push(document({...fields,url:clean(link.url),page:page.url}));};

    const versions = (await open('vortex')).links.flatMap(link => {const version = /\/creamos-firmware-v([\d.]+)$/iu.exec(clean(link.url))?.[1]; return version ? [{url:clean(link.url),version}] : [];});
    const latest = newest(versions); if (!latest) throw Error('no CreamOS versions listed');
    const creamos = await open(latest.url);
    add(creamos,/\.sfb$/iu,{id:'creamsource.vortex.firmware',modelIds:vortex,kind:'firmware',title:'CreamOS firmware',version:latest.version,date:released(creamos.text)});
    const tables = await open('vortex-dmx-tables');
    const table = tables.links.filter(link => /DMX/iu.test(link.text) && link.url.includes('/hubfs/')).map(link => ({link,version:/V?(\d+(?:\.\d+)+)/u.exec(link.text)?.[1] ?? null})).sort((a,b) => compareVersions(b.version,a.version))[0];
    if (!table) throw Error('no Vortex DMX tables listed');
    documents.push(document({id:'creamsource.vortex.dmx',modelIds:vortex,kind:'dmx',title:'Vortex DMX tables',version:table.version,url:clean(table.link.url),page:tables.url}));
    documents.push(document({id:'creamsource.vortex.manual',modelIds:vortex,kind:'manual',title:'Vortex online manual',page:`${BASE}vortex`}));

    const micro = await open('micro'), manuals = await open('micro-user-manual');
    for (const [name,id,pattern,manual] of [['Micro Bender','micro-bender',/\/micro-bender$/u,/Micro-User-Guide/iu],['Micro Colour','micro-colour',/\/micro-colour-update$/u,/Micro-Colour-User-Guide/iu]]) {
      const listed = micro.links.find(link => pattern.test(clean(link.url)) && /Version/iu.test(link.text)); if (!listed) throw Error(`no ${name} firmware listed`);
      const page = await open(clean(listed.url)), modelIds = [`creamsource.${id}`];
      add(page,/\.upg$/iu,{id:`creamsource.${id}.firmware`,modelIds,kind:'firmware',title:`${name} firmware`,version:/Version\s+([\d.]+)/iu.exec(listed.text)?.[1] ?? null,date:released(page.text)});
      add(manuals,manual,{id:`creamsource.${id}.manual`,modelIds,kind:'manual',title:`${name} user manual`});
    }
    add(await open('micro-dmx-charts'),/MicroColor_DMX/iu,{id:'creamsource.micro-colour.dmx',modelIds:['creamsource.micro-colour'],kind:'dmx',title:'Micro Colour DMX tables',version:'1.2'});

    const spacex = ['creamsource.spacex'], spacexVersion = newest((await open('spacex')).links.flatMap(link => {const version = /\/spacex-version-([\d.]+)$/iu.exec(clean(link.url))?.[1]; return version ? [{url:clean(link.url),version}] : [];}));
    if (!spacexVersion) throw Error('no SpaceX versions listed');
    const spacexPage = await open(spacexVersion.url);
    add(spacexPage,/\.upg$/iu,{id:'creamsource.spacex.firmware',modelIds:spacex,kind:'firmware',title:'SpaceX firmware',version:spacexVersion.version,date:released(spacexPage.text)});
    add(await open('spacex-user-manual'),/SpaceX-User-Guide/iu,{id:'creamsource.spacex.manual',modelIds:spacex,kind:'manual',title:'SpaceX user manual',version:'1.1'});
    add(await open('spacex-dmx-tables'),/SpaceX_DMX/iu,{id:'creamsource.spacex.dmx',modelIds:spacex,kind:'dmx',title:'SpaceX DMX tables',version:'2.0'});
    return {documents,skipped:[]};
  }
};
