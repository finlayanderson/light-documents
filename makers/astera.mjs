import {document,links,plain,site} from '../common.mjs';

const page = 'https://astera-led.com/downloads/', notes = 'https://update.astera-led.com/firmwares/current/release_notes.html';
/** The site's product name, and how the library's names for it start. */
const products = {'Titan Tube':'Titan Tube','Helios Tube':'Helios Tube','Hyperion Tube':'Hyperion Tube',HydraPanel:'HydraPanel',Leo:'LeoFresnel',Pluto:'PlutoFresnel',PixelBrick:'PixelBrick','NYX Bulb':'NYX Bulb',LunaBulb:'LunaBulb'};
const months = ['january','february','march','april','may','june','july','august','september','october','november','december'];
/** "Firmware V5.16.24 November 3rd, 2025" at the top of the notes. */
export function latestFirmware(text) {
  const [,version,month,day,year] = /Firmware V([\d.]+)\s+(?:([A-Z][a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4}))?/u.exec(text) ?? [], number = months.indexOf(month?.toLowerCase())+1;
  return version ? {version,date:number ? `${year}-${String(number).padStart(2,'0')}-${day.padStart(2,'0')}` : null} : null;
}
const named = (name,models) => models.filter(item => item.manufacturerId === 'astera' && item.name.startsWith(products[name])).map(item => item.id);
export default {
  id:'astera',
  maker:{manufacturerId:'astera',page,install:{text:'Lights update from the AsteraApp, over the air. There is no file to copy to a USB drive.',page:notes}},
  async read({models}) {
    const get = site(), documents = [], html = await (await get(page)).text();
    const listed = links(html,page).map(link => ({...link,product:/data-download-product-title="([^"]*)"/iu.exec(link.attributes)?.[1]}));
    if (!listed.some(link => link.product)) throw Error('the downloads page could not be read');
    for (const name of Object.keys(products)) {
      const modelIds = named(name,models), own = listed.filter(link => link.product === name); if (!modelIds.length) throw Error(`${name} is not in the library`);
      const seen = new Set();
      for (const link of own) {
        const file = decodeURIComponent(new URL(link.url).pathname), kind = /technical.reference|dmx.?profiles/iu.test(file) ? 'dmx' : /manual/iu.test(file) && !/prepinlay/iu.test(file) ? 'manual' : null;
        if (!kind || seen.has(link.url)) continue; seen.add(link.url);
        // FP1-BTB is the second generation of a tube, with its own manual; the DMX profiles cover both.
        const second = kind === 'manual' && /BTB/u.test(file), reference = /technical/iu.test(file), direct = /\.pdf$/iu.test(file);
        const id = `${modelIds[0]}.${kind}${second ? '-btb' : ''}${reference ? '-reference' : ''}`; if (documents.some(item => item.id === id)) continue;
        documents.push(document({id,modelIds,kind,title:`${name}${second ? ' BTB' : ''} ${reference ? 'technical reference manual' : kind === 'dmx' ? 'DMX profiles' : 'manual'}`,version:/_V([\d-]+)\.pdf$/iu.exec(file)?.[1]?.replace('-','.') ?? null,...(direct ? {url:link.url,page} : {page:link.url})}));
      }
    }
    const latest = latestFirmware(plain(await (await get(notes)).text())); if (!latest) throw Error('no firmware version in the release notes');
    documents.push(document({id:'astera.firmware',modelIds:models.filter(item => item.manufacturerId === 'astera').map(item => item.id),kind:'firmware',title:'Astera firmware',...latest,page:notes}));
    return {documents,skipped:[]};
  }
};
