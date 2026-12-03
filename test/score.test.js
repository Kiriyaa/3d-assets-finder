import test from 'node:test';
import assert from 'node:assert/strict';
import { makeAsset, platformFit, quality, normFormat, titleFormats } from '../src/model.js';
import { total, visible, priceScore } from '../public/score.js';
import { parse3dsky, parseAigei } from '../src/sources.js';

test('平台判断', () => {
  assert.deepEqual(platformFit(['max']), { ue: 'none', max: 'native', blender: 'none' });
  assert.deepEqual(platformFit([]), { ue: 'unknown', max: 'unknown', blender: 'unknown' });
  assert.equal(platformFit(['fbx']).ue, 'import');
  for (const [a, b] of [['Unreal Engine', 'unreal'], ['UE5', 'unreal'], ['3ds Max', 'max'], ['3ds', '3ds'], ['.FBX', 'fbx'], ['Blender', 'blend']])
    assert.equal(normFormat(a), b);
});

test('售卖平台', () => {
  const a = makeAsset({ title: 'x', url: 'https://m.om.cn/1', source: 'om' });
  assert.equal(a.source, '欧模网');
  assert.equal(makeAsset({ title: 'x', url: 'https://notom.cn/1', source: 'Z' }).source, 'Z');
  assert.equal(visible(a, { hiddenSites: new Set(['欧模网']) }), false);
});

test('标题格式', () => {
  assert.deepEqual(titleFormats('吊脚楼FBX'), ['fbx']);
  assert.deepEqual(titleFormats('Maximum object'), []);
  assert.deepEqual(titleFormats('凉亭su模型'), ['skp']);
});

test('质量：无数据为 null，少量好评不满分', () => {
  assert.equal(quality({ faces: 100 }).score, null);
  assert.ok(quality({ rating: 5, ratingCount: 1 }).score < 85);
  assert.ok(quality({ rating: 5, ratingCount: 100 }).score > 95);
});

test('价格与网址', () => {
  assert.equal(makeAsset({ title: 'x', url: 'javascript:alert(1)' }), null);
  const a = makeAsset({ title: 'x', url: 'https://a.com', price: { kind: 'paid', amount: 10, currency: 'CNY' } });
  assert.equal(a.price.cny, 10);
  assert.equal(priceScore(a), 71);
  assert.equal(visible(a, { maxPrice: 5 }), false);
  assert.equal(visible(a, { maxPrice: 10 }), true);
  assert.equal(visible(makeAsset({ title: 'x', url: 'https://a.com' }), { maxPrice: 5, keepUnknown: true }), true);
  assert.equal(total({ ...a, relevance: 90 }, 'ue', { relevance: 1, platform: 0, quality: 0, price: 0 }), 90);
});

test('网页解析', () => {
  const ld = { '@graph': [{ '@type': 'ItemList', itemListElement: [{ item: { name: 'C', url: 'https://3dsky.org/x', offers: { price: '7', priceCurrency: 'USD' } } }] }] };
  assert.equal(parse3dsky(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`)[0].price.amount, 7);
  const g = parseAigei('<div id="unitBox_item-1"><div class="item-view-url" itemid="1"><a href="/item/a.html" target="_blank"\n title="椅子">椅子</a></div>');
  assert.equal(g[0].url, 'https://www.aigei.com/item/a.html');
});
