// The rules every entry must meet. Programs that use this list should check them again after downloading it.
const kinds = ['firmware','manual','quick-guide','dmx','datasheet','release-notes'], refused = ['exe','msi','bat','cmd','ps1','js','html','htm','lnk','scr'];
const ok = (value, what) => {if (!value) throw Error(`Invalid list: ${what}`);};
const text = (value, max = 500) => typeof value === 'string' && value.trim() !== '' && value.length <= max;
const day = value => typeof value === 'string' && /^\d{4}(-\d{2}){0,2}$/u.test(value);
const https = value => {if (!text(value,2048) || !URL.canParse(value)) return false; const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && !url.port;};
export function validate({schemaVersion,updatedAt,makers,documents}, lights) {
  const known = new Set(lights.map(light => light.id)), ids = new Set();
  ok(schemaVersion === 1,'format'); ok(day(updatedAt),'updated date');
  for (const {manufacturerId:id,page,checkedAt,install} of makers) {
    ok(text(id,100) && https(page) && day(checkedAt),`manufacturer ${id}`);
    if (install !== undefined) ok(text(install.text,1000) && https(install.page),`${id} install`);
  }
  for (const item of documents) {
    const {id,file} = item;
    ok(text(id,200) && /^[a-z0-9][a-z0-9.-]*$/u.test(id) && !ids.has(id),`document id ${id}`); ids.add(id);
    ok(Array.isArray(item.modelIds) && item.modelIds.length && item.modelIds.every(model => known.has(model)),`${id} names a light that is not in lights.json`);
    ok(kinds.includes(item.kind),`${id} kind`); ok(text(item.title),`${id} title`); ok(item.date === null || day(item.date),`${id} date`); ok(https(item.page),`${id} page`);
    for (const key of ['version','part','withdrawn']) ok(item[key] == null || text(item[key]),`${id} ${key}`);
    if (file === null) continue;
    ok(https(file.url),`${id} link`); ok(/^[a-z0-9]{2,5}$/u.test(file.extension) && !refused.includes(file.extension),`${id} file type`);
    ok(file.size === null || Number.isSafeInteger(file.size) && file.size > 0,`${id} size`); ok(file.sha256 === null || /^[a-f0-9]{64}$/u.test(file.sha256),`${id} checksum`);
    ok(file.name === undefined || /^[\w .()+-]{1,150}$/u.test(file.name) && file.name.toLowerCase().endsWith(`.${file.extension}`),`${id} file name`);
  }
}
