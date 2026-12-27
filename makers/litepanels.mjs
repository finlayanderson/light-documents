import {document,links,plain,site} from '../common.mjs';

const BASE = 'https://help.litepanels.com/en/', update = `${BASE}gemini-firmware-update-37407.html`;
const months = ['january','february','march','april','may','june','july','august','september','october','november','december'];
export default {
  id:'litepanels',
  maker:{manufacturerId:'litepanels',page:'https://www.litepanels.com/en/downloads/',install:{text:'Put the .hex file on a FAT32 USB drive without renaming it, insert it in the Gemini, then Settings › FW Update.',page:update}},
  async read({models}) {
    const get = site(), modelIds = models.filter(item => item.manufacturerId === 'litepanels').map(item => item.id);
    const listing = `${BASE}firmware-releases.html`, latest = links(await (await get(listing)).text(),listing).flatMap(link => {const version = /\/gemini-firmware-([a-z]\d+)\.html$/u.exec(link.url)?.[1]; return version ? [{url:link.url,version}] : [];}).sort((a,b) => a.version < b.version ? 1 : -1)[0];
    if (!latest) throw Error('no Gemini firmware listed');
    const html = await (await get(latest.url)).text(), [,month,year] = /Released ([A-Z][a-z]+) (\d{4})/u.exec(plain(html)) ?? [], number = months.indexOf(month?.toLowerCase())+1;
    const file = links(html,latest.url).find(link => /release-notes.*\.pdf$/iu.test(link.url)), version = latest.version.toUpperCase(), date = number ? `${year}-${String(number).padStart(2,'0')}` : null;
    return {documents:[
      document({id:'litepanels.gemini.firmware',modelIds,kind:'firmware',title:'Gemini firmware',version,date,page:latest.url}),
      // The main site did not answer the checker, so its file is listed without a checksum.
      ...(file ? [document({id:'litepanels.gemini.release-notes',modelIds,kind:'release-notes',title:'Gemini firmware release notes',version,date,url:file.url,page:latest.url,fingerprint:false})] : []),
      document({id:'litepanels.gemini.manual',modelIds,kind:'manual',title:'Gemini online help',page:`${BASE}gemini-configuration.html`})
    ],skipped:[]};
  }
};
