import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { resolveGeneratedBead, generatedBeadMaterials } from '../workbench/generated-bead-assets.mjs';

test('approved bead names resolve to exact illustration identities, never similar mineral names', () => {
  const expected = [
    ['Clear Quartz', '白水晶', 'clear-quartz'], ['Aquamarine', '海蓝宝', 'aquamarine'],
    ['Labradorite', '拉长石', 'labradorite'], ['White Phantom Quartz', '白幽灵', 'white-phantom-quartz'],
    ['Tahitian Pearl', '大溪地珍珠', 'tahitian-pearl'], ['Amethyst', '紫水晶', 'amethyst'],
    ['Moonstone', '月光石', 'moonstone'],
  ];
  for (const [en, zh, key] of expected) {
    const bead = resolveGeneratedBead(en);
    assert.equal(bead.displayNameZh, zh);
    assert.equal(bead.imageUrl, `/assets/catalog/generated/translucent-v1/${key}.png`);
    assert.equal(bead.provenanceClass, 'generated_from_evidence');
    assert.equal(resolveGeneratedBead(zh).assetKey, bead.assetKey);
  }
  for (const unknown of ['Clear Quartz AAA', '', null, '../aquamarine']) {
    assert.equal(resolveGeneratedBead(unknown), undefined);
  }
  assert.equal(generatedBeadMaterials.length, 12);
});

test('one placed bead cannot mutate the shared image lookup of later beads', () => {
  const first = resolveGeneratedBead('Aquamarine');
  first.imageUrl = '/wrong.png';
  first.subjectBounds = { left: 99, top: 99, width: 1, height: 1 };
  const next = resolveGeneratedBead('Aquamarine');
  assert.notEqual(next.imageUrl, first.imageUrl);
  assert.notDeepEqual(next.subjectBounds, first.subjectBounds);
  assert.equal(next.identityStatus, 'illustrative_not_verified');
  assert.equal(next.sizeStatus, 'planning_size_not_verified');
});

test('V2 fallbacks cover only catalog materials without an exact local source-label match and stay visibly non-photographic', () => {
  const expected = [
    ['Rainbow Moonstone', '彩虹月光石', 'rainbow-moonstone'],
    ['Kunzite', '锂辉石', 'kunzite'],
    ['Bloodstone', '血石', 'bloodstone'],
    ['Rainbow Obsidian', '彩虹黑曜石', 'rainbow-obsidian'],
    ['Aquamarine / collector focal grade', '海蓝宝 / 收藏级主石', 'aquamarine-collector-focal'],
  ];
  for (const [en, zh, key] of expected) {
    const bead = resolveGeneratedBead(en);
    assert.equal(bead.displayNameZh, zh);
    assert.equal(bead.imageUrl, `/assets/catalog/generated/translucent-v2/${key}.png`);
    assert.equal(bead.provenanceClass, 'generated_from_evidence');
    assert.equal(bead.identityStatus, 'illustrative_not_verified');
  }
  assert.equal(resolveGeneratedBead('烟晶'), undefined);
  assert.equal(resolveGeneratedBead('月光石').assetKey, 'translucent-v1-moonstone');
});

test('every shipping illustration is a provenance-embedded real-alpha PNG matching its runtime bounds', async () => {
  const base = new URL('../workbench/assets/catalog/generated/translucent-v1/', import.meta.url);
  const manifest = JSON.parse(await fs.readFile(new URL('manifest.json', base), 'utf8'));
  assert.equal(manifest.entries.length, 7);
  assert.equal(manifest.source_photo, false);
  for (const item of generatedBeadMaterials.filter(item => item.version === 'v1')) {
    const descriptor = resolveGeneratedBead(item.name);
    const recorded = manifest.entries.find(e => e.file === `${item.key}.png`);
    assert.ok(recorded);
    const bytes = await fs.readFile(new URL(recorded.file, base));
    assert.ok(bytes.includes(Buffer.from('impeccable:prompt')));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), recorded.sha256);
    const {data, info} = await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.channels, 4);
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'), recorded.pixelSha256);
    const {left, top, width, height} = recorded.subjectBounds;
    assert.deepEqual(descriptor.subjectBounds, {left, top, width, height});
    let minX = info.width, minY = info.height, maxX = -1, maxY = -1;
    for (let y=0; y<info.height; y++) for (let x=0; x<info.width; x++) {
      const alpha = data[(y*info.width+x)*4+3];
      if (x<40 || y<40 || x>=info.width-40 || y>=info.height-40) assert.equal(alpha, 0);
      if (alpha) { minX=Math.min(minX,x); minY=Math.min(minY,y); maxX=Math.max(maxX,x); maxY=Math.max(maxY,y); }
    }
    assert.deepEqual({left:minX,top:minY,width:maxX-minX+1,height:maxY-minY+1}, descriptor.subjectBounds);
  }
});

test('V2 fallback files have immutable manifest hashes and transparent outer margins', async () => {
  const base = new URL('../workbench/assets/catalog/generated/translucent-v2/', import.meta.url);
  const manifest = JSON.parse(await fs.readFile(new URL('manifest.json', base), 'utf8'));
  assert.equal(manifest.source_photo, false);
  assert.equal(manifest.representation_class, 'generated_from_evidence');
  assert.equal(manifest.entries.length, 5);
  for (const entry of manifest.entries) {
    const bytes = await fs.readFile(new URL(entry.file, base));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), entry.sha256);
    const {data, info} = await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.channels, 4);
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'), entry.pixelSha256);
    for (const [x,y] of [[0,0],[info.width-1,0],[0,info.height-1],[info.width-1,info.height-1]]) assert.equal(data[(y*info.width+x)*4+3], 0);
  }
});
