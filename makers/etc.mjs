import {document,newest,plain,site} from '../common.mjs';

const BASE = 'https://www.etcconnect.com', support = 'https://support.etcconnect.com/ETC/Fixtures/ColorSource/Software_and_Programming/ColorSource_Family_Software_Version_History';
/** Each download: its link, title, type and "revision, MM-YYYY". */
export const rows = html => [...html.matchAll(/<a href="([^"]+)"[^>]*class="title">([\s\S]*?)<\/a>([\s\S]*?)<\/li>/gu)].map(([,href,title,rest]) => {
  const details = plain(rest), [,revision,month,year] = /\|\s*([^,|]+),\s*(\d{2})-(\d{4})/u.exec(details) ?? [];
  return {url:new URL(href.replaceAll('&amp;','&'),BASE).href,title:plain(title),type:details.split('|')[0].trim(),revision:revision === 'N/A' ? null : revision ?? null,date:year ? `${year}-${month}` : null,version:/v(\d+(?:\.\d+)+)/u.exec(plain(title))?.[1] ?? null};
});
export default {
  id:'etc',
  maker:{manufacturerId:'etc',page:`${BASE}/Support/`,install:{text:'Series 3 takes the file from a USB drive, or from ETC’s UpdaterAtor over data. ETC says not to update fixtures with UpdaterAtor 7.0.0: it can erase their firmware.',page:'https://support.etcconnect.com/ETC/Networking/UpdaterAtor/UpdaterAtor_7.0.0_Fixture_Update_Issue'}},
  async read({models}) {
    const get = site(), documents = [];
    const model = pattern => {const found = models.filter(item => item.manufacturerId === 'etc' && pattern.test(item.name)); if (found.length !== 1) throw Error(`no single library light for ${pattern}`); return found[0].id;};
    // The site asks programs not to fetch the files themselves, so no checksum is recorded.
    const add = (row,page,fields) => {if (!row) throw Error(`no ${fields.title} on ${page}`); documents.push(document({version:row.version ?? row.revision,date:row.date,url:row.url,extension:'pdf',page,fingerprint:false,...fields}));};
    for (const [series,id,manual] of [['Series-3',model(/Series 3/u),/^Source Four LED Series 3 v[\d.]+ User Manual$/u],['Series-2',model(/Series 2/u),/^Source Four LED Profile v[\d.]+ User Manual$/u]]) {
      const name = `Source Four LED ${series.replace('-',' ')}`, page = `${BASE}/Products/Entertainment-Fixtures/Source-Four-LED-${series}/Documentation.aspx`, listed = rows(await (await get(page)).text());
      add(newest(listed.filter(row => manual.test(row.title))),page,{id:`${id}.manual`,modelIds:[id],kind:'manual',title:`${name} user manual`});
      add(listed.find(row => row.title === `${name} Datasheet`),page,{id:`${id}.datasheet`,modelIds:[id],kind:'datasheet',title:`${name} datasheet`});
      add(newest(listed.filter(row => /Release Note$/u.test(row.title) && /Source Four LED/u.test(row.title))),page,{id:`${id}.release-notes`,modelIds:[id],kind:'release-notes',title:`${name} software release note`});
      if (series === 'Series-3') {
        const software = page.replace('Documentation','Software'), row = newest(rows(await (await get(software)).text()).filter(item => /Software$/u.test(item.title)));
        if (!row?.version) throw Error('no Series 3 software listed');
        add(row,software,{id:`${id}.firmware`,modelIds:[id],kind:'firmware',title:`${name} software`,extension:'zip'});
      }
    }
    const spot = model(/^ColorSource Spot/u);
    documents.push(document({id:`${spot}.firmware`,modelIds:[spot],kind:'firmware',title:'ColorSource software history',page:support}));
    return {documents,skipped:[]};
  }
};
