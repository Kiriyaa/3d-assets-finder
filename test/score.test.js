import test from 'node:test';
import assert from 'node:assert/strict';
import { makeAsset, platformFit, quality, normFormat, titleFormats } from '../src/model.js';
import { total, visible, priceScore } from '../public/score.js';
import { STR } from '../public/i18n.js';
import { parse3dsky, parseAigei } from '../src/sources.js';

test('software fit', () => {
  assert.deepEqual(platformFit(['max']), { ue: 'none', max: 'native', blender: 'none' });
  assert.deepEqual(platformFit([]), { ue: 'unknown', max: 'unknown', blender: 'unknown' });
  assert.equal(platformFit(['fbx']).ue, 'import');
  for (const [a, b] of [['Unreal Engine', 'unreal'], ['UE5', 'unreal'], ['3ds Max', 'max'], ['3ds', '3ds'], ['.FBX', 'fbx'], ['Blender', 'blend']])
    assert.equal(normFormat(a), b);
});

test('marketplace names', () => {
  const a = makeAsset({ title: 'x', url: 'https://m.om.cn/1', source: 'om' });
  assert.equal(a.source, 'Om');
  assert.equal(makeAsset({ title: 'x', url: 'https://notom.cn/1', source: 'Z' }).source, 'Z');
  assert.equal(visible(a, { hiddenSites: new Set(['Om']) }), false);
});

test('formats in titles', () => {
  assert.deepEqual(titleFormats('吊脚楼FBX'), ['fbx']);
  assert.deepEqual(titleFormats('Maximum object'), []);
  assert.deepEqual(titleFormats('凉亭su模型'), ['skp']);
});

test('quality: null without data, few ratings are not perfect', () => {
  assert.equal(quality({ faces: 100 }).score, null);
  assert.ok(quality({ rating: 5, ratingCount: 1 }).score < 85);
  assert.ok(quality({ rating: 5, ratingCount: 100 }).score > 95);
});

test('prices and URLs', () => {
  assert.equal(makeAsset({ title: 'x', url: 'javascript:alert(1)' }), null);
  const a = makeAsset({ title: 'x', url: 'https://a.com', price: { kind: 'paid', amount: 10, currency: 'CNY' } });
  assert.equal(a.price.cny, 10);
  assert.equal(priceScore(a), 71);
  assert.equal(visible(a, { maxPrice: 5 }), false);
  assert.equal(visible(a, { maxPrice: 10 }), true);
  assert.equal(visible(makeAsset({ title: 'x', url: 'https://a.com' }), { maxPrice: 5, keepUnknown: true }), true);
  assert.equal(total({ ...a, relevance: 90 }, 'ue', { relevance: 1, platform: 0, quality: 0, price: 0 }), 90);
});

test('both languages have the same keys', () => {
  assert.deepEqual(Object.keys(STR.zh).sort(), Object.keys(STR.en).sort());
});

test('page parsing', () => {
  const ld = { '@graph': [{ '@type': 'ItemList', itemListElement: [{ item: { name: 'C', url: 'https://3dsky.org/x', offers: { price: '7', priceCurrency: 'USD' } } }] }] };
  assert.equal(parse3dsky(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`)[0].price.amount, 7);
  const g = parseAigei('<div id="unitBox_item-1"><div class="item-view-url" itemid="1"><a href="/item/a.html" target="_blank"\n title="椅子">椅子</a></div>');
  assert.equal(g[0].url, 'https://www.aigei.com/item/a.html');
});
