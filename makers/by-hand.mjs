import {document} from '../common.mjs';

// Looked at by a person on this day. Change it when these links are looked at again.
const checkedAt = '2026-12-27';
const robe = {esprite:'esprite',forte:'forte',iesprite:'iesprite',iforte:'iforte','ledbeam-150':'ledbeam-150','ledbeam-350':'ledbeam-350',megapointe:'megapointe',painte:'painte',pointe:'pointe',spiider:'spiider',spikie:'spikie','t1-profile':'t1-profile','t2-profile':'t2-profile',tetra2:'tetra2'};
const page = (model, title, url, kind = 'manual') => document({id:`${model}.${kind}`,modelIds:[model],kind,title,page:url});
export default [
  {id:'robe',checkedAt,maker:{manufacturerId:'robe',page:'https://www.robe.cz/support',install:{text:'Robe lights update with Robe’s own tools: Robe Uploader for RNS2 lights and Robe Toolkit for RNS3 lights.',page:'https://www.robe.cz/robe-uploader'}},
    read:({models}) => Promise.resolve({documents:[document({id:'robe.firmware',modelIds:Object.keys(robe).map(id => `robe.${id}`),kind:'firmware',title:'Robe software',page:'https://www.robe.cz/robe-uploader'}),...Object.entries(robe).map(([id,path]) => page(`robe.${id}`,`${models.find(item => item.id === `robe.${id}`).name} manual and downloads`,`https://www.robe.cz/${path}`))],skipped:[]})},
  {id:'cineo',checkedAt,maker:{manufacturerId:'cineo',page:'https://cineolighting.com/'},read:() => Promise.resolve({documents:[],skipped:[]})}
];
