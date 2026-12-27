import {dateIn,document,newest,site} from '../common.mjs';

const BASE = 'https://serv.nanlink.com/nanlux/front/v1/', page = 'https://www.nanlux.com/service-product';
const lights = ['dyno-1200c','dyno-650c','evoke-1200','evoke-1200b','evoke-150c','evoke-2400b','evoke-5000b','evoke-5c','evoke-600c','evoke-900c','matrix-2500b','matrix-2500c','tk-140b','tk-200','tk-280b','tk-450'];
const key = text => text.toLowerCase().replace(/[^a-z0-9]/gu,'');
const byKey = new Map(lights.map(id => [key(id),id]));
/** "Dyno 650C/1200C" names two lights; "Evoke 5C 8KIT" and "YK-E-EVL Motorized Yoke" name none. */
export function lightsNamed(name) {
  const [first,...rest] = name.trim().split('/').map(part => part.trim()), family = /^[a-z]+/iu.exec(first)?.[0] ?? '';
  const found = [first,...rest.map(part => /^[a-z]/iu.test(part) ? part : family+part)].map(part => byKey.get(key(part)));
  return found.every(Boolean) ? found : [];
}
export default {
  id:'nanlux',
  maker:{manufacturerId:'nanlux',page,install:{text:'Unzip the file into the top folder of a USB drive. Insert it in the light and choose Firmware Update in the menu. Older models update when switched on with the drive inserted. The light’s manual has the steps.',page}},
  async read() {
    const get = site(), json = async path => (await (await get(BASE+path,{headers:{lang:'2'}})).json()).data, documents = [], skipped = [];
    for (const {productId} of (await json('download/index')).seriesProduct.flatMap(series => series.children)) {
      const data = await json(`firmwareManual/queryDetail?productId=${productId}`), firmware = new Map();
      for (const item of data.firmware ?? []) {
        const [,name,version] = /^(.*?)_V([\d.]+)$/iu.exec(item.name) ?? [], light = name && byKey.get(key(name));
        if (light) firmware.set(light,[...(firmware.get(light) ?? []),{...item,version}]); else skipped.push(`${item.name} (not for a light)`);
      }
      for (const [light,items] of firmware) {
        const item = newest(items);
        documents.push(document({id:`nanlux.${light}.firmware`,modelIds:[`nanlux.${light}`],kind:'firmware',title:`${lightName(light)} firmware`,version:item.version,date:item.time.slice(0,10),url:item.file,page}));
      }
      for (const item of data.manual ?? []) {
        const [,name,what,language] = /^(.*?)\s+(User Manual|DMX Charts|DMX Reference Guide)\s*(?:\((.+)\))?\s*$/iu.exec(item.name) ?? [];
        if (!name || language && language !== 'English') continue;
        const found = lightsNamed(name), kind = /manual/iu.test(what) ? 'manual' : 'dmx', file = decodeURIComponent(new URL(item.file).pathname);
        if (!found.length) {skipped.push(`${item.name} (not for a light)`); continue;}
        documents.push(document({id:`nanlux.${found.join('.')}.${kind}`,modelIds:found.map(light => `nanlux.${light}`),kind,title:`${found.map(lightName).join(' and ')} ${kind === 'manual' ? 'user manual' : 'DMX charts'}`,version:/_V(\d+(?:\.\d+)+)/u.exec(file)?.[1] ?? null,date:dateIn(file.replace(/^.*?\d{10,}-\d+-\d+-/u,'')),url:item.file,page}));
      }
    }
    return {documents,skipped:[...new Set(skipped)]};
  }
};
const lightName = id => id.startsWith('tk-') ? id.toUpperCase() : id.replace(/^./u,first => first.toUpperCase()).replace('-',' ').replace(/ .*/u,rest => rest.toUpperCase());
