import {document,extensionOf,links,site} from '../common.mjs';

const BASE = 'https://www.fiilex.com/products/';
// Quad COLOR has only a legacy page, which the site asks programs not to read.
const pages = {'G3 COLOR':'G3_Color','G6 COLOR':'G6_Color','G9 COLOR':'G9_Color','K10 COLOR':'K10_Color','K40 COLOR':'K40_Color','Matrix COLOR':'Matrix_Color','P3 COLOR':'P3_Color','Q10 COLOR-LR':'Q10_Color','Q3 COLOR-LR':'Q3_Color','Q5 COLOR':'Q5_Color','Q6 COLOR':'Q6_Color','Q8 COLOR-LR':'Q8_Color'};
export default {
  id:'fiilex',
  maker:{manufacturerId:'fiilex',page:'https://www.fiilex.com/products/index.php'},
  async read({models}) {
    const get = site(), documents = [];
    for (const [name,path] of Object.entries(pages)) {
      const model = models.find(item => item.manufacturerId === 'fiilex' && item.name === name); if (!model) throw Error(`${name} is not in the library`);
      const page = `${BASE}${path}.php`, found = links(await (await get(page)).text(),page);
      for (const [pattern,kind,title] of [[/^User Guide$/iu,'manual','user guide'],[/^Data ?Sheet$/iu,'datasheet','datasheet']]) {
        const link = found.find(item => pattern.test(item.text) && extensionOf(item.url) === 'pdf');
        // "5870148-003_A3_USER GUIDE…" carries the document's revision.
        if (link) documents.push(document({id:`${model.id}.${kind}`,modelIds:[model.id],kind,title:`${name} ${title}`,version:/^\d+-\d+_([A-Z]\d+)_/u.exec(decodeURIComponent(link.url.split('/').at(-1)))?.[1] ?? null,url:link.url,page}));
      }
    }
    return {documents,skipped:[]};
  }
};
