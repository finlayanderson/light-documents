import assert from 'node:assert/strict';
import test from 'node:test';
import {held,lights,readCatalogue} from './catalogue.mjs';
import {validate} from './validate.mjs';

const list = await readCatalogue(), withFile = list.documents.find(item => item.file);
const change = fields => ({...list,documents:[{...withFile,file:{...withFile.file,...fields}}]});
test('the list is valid', () => validate(list,lights));
test('held entries exist and say why', () => {for (const [id,reason] of Object.entries(held)) {assert.ok(list.documents.some(item => item.id === id),id); assert.ok(reason.trim(),id);}});
test('unsafe links and programs are refused', () => {
  for (const url of ['http://maker.test/a.pdf','https://user:pass@maker.test/a.pdf','file:///c:/a.pdf']) assert.throws(() => validate(change({url}),lights),/link/u);
  assert.throws(() => validate(change({extension:'exe'}),lights),/file type/u);
  assert.throws(() => validate(change({name:'../a.pdf'}),lights),/file name/u);
  assert.throws(() => validate({...list,documents:[withFile,withFile]},lights),/document id/u);
});
