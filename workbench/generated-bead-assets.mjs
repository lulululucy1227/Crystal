// User-approved illustrations. These are not source photographs or verified material identities.
const entries = [
  ['clear-quartz', 'Clear Quartz', '白水晶', 'crystals', 'v1'],
  ['aquamarine', 'Aquamarine', '海蓝宝', 'crystals', 'v1'],
  ['labradorite', 'Labradorite', '拉长石', 'crystals', 'v1'],
  ['white-phantom-quartz', 'White Phantom Quartz', '白幽灵', 'crystals', 'v1'],
  ['tahitian-pearl', 'Tahitian Pearl', '大溪地珍珠', 'pearls', 'v1'],
  ['amethyst', 'Amethyst', '紫水晶', 'crystals', 'v1'],
  ['moonstone', 'Moonstone', '月光石', 'crystals', 'v1'],
  // V2 fills only the catalog gaps that have no exact, local printed-label
  // source image. These are reference illustrations, never source photos.
  ['rainbow-moonstone', 'Rainbow Moonstone', '彩虹月光石', 'crystals', 'v2'],
  ['kunzite', 'Kunzite', '锂辉石', 'crystals', 'v2'],
  ['bloodstone', 'Bloodstone', '血石', 'crystals', 'v2'],
  ['rainbow-obsidian', 'Rainbow Obsidian', '彩虹黑曜石', 'crystals', 'v2'],
  ['aquamarine-collector-focal', 'Aquamarine / collector focal grade', '海蓝宝 / 收藏级主石', 'crystals', 'v2'],
];
const bounds = {
  'clear-quartz': [48,52,672,664], aquamarine: [49,48,670,672], labradorite: [48,48,672,671],
  'white-phantom-quartz': [50,48,668,672], 'tahitian-pearl': [48,49,672,669],
  amethyst: [48,53,672,661], moonstone: [48,48,672,671],
  'rainbow-moonstone': [263,216,787,832], kunzite: [185,170,876,938],
  bloodstone: [296,215,732,779], 'rainbow-obsidian': [248,220,760,818],
  'aquamarine-collector-focal': [211,225,892,798],
};

export const generatedBeadMaterials = Object.freeze(entries.map(([key, en, zh, category, version]) => Object.freeze({
  key, name: en, displayNameEn: en, displayNameZh: zh, category, version,
})));

export function resolveGeneratedBead(name) {
  const entry = generatedBeadMaterials.find(item => name === item.name || name === item.displayNameZh);
  if (!entry) return undefined;
  const [left, top, width, height] = bounds[entry.key];
  return {
    imageUrl: `/assets/catalog/generated/translucent-${entry.version}/${entry.key}.png`,
    assetRef: `generated:translucent-${entry.version}:${entry.key}`,
    assetKey: `translucent-${entry.version}-${entry.key}`,
    displayNameZh: entry.displayNameZh,
    displayNameEn: entry.displayNameEn,
    provenanceClass: 'generated_from_evidence',
    identityStatus: 'illustrative_not_verified',
    sizeStatus: 'planning_size_not_verified',
    subjectBounds: {left, top, width, height},
  };
}
