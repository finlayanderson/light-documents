import {document,newest,plain,site} from '../common.mjs';

const page = 'https://kinoflo.com/downloads/';
/** Every download on a Kino Flo listing: the badge is the file type. */
export const rows = html => [...html.matchAll(/kf-dlrow__badge">([^<]*)<[\s\S]*?kf-dlrow__title">([^<]*)<[\s\S]*?(https:\/\/kinoflo\.com\/get-download\/(\d+)\/)/gu)].map(([,badge,title,url,number]) => ({extension:badge.trim().toLowerCase(),title:plain(title),url,number}));
export default {
  id:'litegear',
  maker:{manufacturerId:'litegear',page,install:{text:'Updates go to the LiteDimmer Spectrum dimmer, not the LiteMat. The release notes describe updating from USB. Do not unplug the dimmer or the drive while it runs.',page:`${page}?download-type=firmware-software`}},
  async read({models}) {
    const get = site({delay:10000}), documents = [], found = new Map(), skipped = [];
    for (const type of ['firmware-software','operation-manual','release-notes','quick-start-guide','spec-sheet','dmx-chart']) for (const row of rows(await (await get(`${page}?download-type=${type}`)).text())) found.set(row.number,row);
    const all = [...found.values()], spectrum = models.filter(item => item.id.startsWith('litegear.litemat-spectrum')).map(item => item.id), plus = models.filter(item => item.manufacturerId === 'litegear' && item.name.startsWith('LiteMat Plus'));
    if (!all.length || !spectrum.length) throw Error('the downloads page could not be read');
    const version = title => /(?:OS ?|V)(\d+(?:\.\d+)+)/iu.exec(title)?.[1] ?? null;
    const latest = pattern => newest(all.filter(row => pattern.test(row.title)).map(row => ({...row,version:version(row.title)})));
    const part = 'LiteDimmer Spectrum dimmer';
    for (const [id,pattern,kind,title,own] of [
      ['firmware',/^LiteDimmer Spectrum Firmware OS/iu,'firmware','Spectrum OS firmware',part],
      ['release-notes',/^Spectrum OS ?[\d.]+(?: –)? Release Notes$|^Release Notes Spectrum OS [\d.]+$/iu,'release-notes','Spectrum OS release notes',part],
      ['dmx',/^RDM and DMX Profile Tables Spectrum OS/iu,'dmx','Spectrum OS DMX tables',part],
      ['manual-ac-600',/^LiteDimmer Spectrum AC ?600 Users? Guide OS/iu,'manual','LiteDimmer Spectrum AC 600 user guide','LiteDimmer Spectrum AC 600'],
      ['manual-ac-dc',/^LiteDimmer Spectrum AC DC 200 and 400 User Guide OS/iu,'manual','LiteDimmer Spectrum AC/DC 200 and 400 user guide','LiteDimmer Spectrum AC/DC 200 and 400'],
      ['quick-guide',/^LiteMat Spectrum 2023 Quick Start Guide$/iu,'quick-guide','LiteMat Spectrum (2023) quick start guide']
    ]) {
      const row = latest(pattern); if (!row) throw Error(`no ${title} listed`);
      documents.push(document({id:`litegear.spectrum.${id}`,modelIds:spectrum,kind,title,version:row.version,url:row.url,extension:row.extension,page,...(own ? {part:own} : {})}));
    }
    for (const model of plus) {
      const row = all.find(item => item.title === `${model.name} Data Sheet` && item.extension === 'pdf');
      if (row) documents.push(document({id:`${model.id}.datasheet`,modelIds:[model.id],kind:'datasheet',title:`${model.name} datasheet`,url:row.url,extension:'pdf',page}));
    }
    // The notes do not say which panels this image is for, so a person decides.
    for (const row of all) if (/Gen 1 and Gen 2 Panel Firmware/iu.test(row.title)) skipped.push(`${row.title} (unclear which lights it is for)`);
    return {documents,skipped};
  }
};
