export const GENDERS = [
  { id: 'feminine', label: 'Feminine' },
  { id: 'masculine', label: 'Masculine' },
  { id: 'neutral', label: 'Neutral' }
];

export const FACIAL_HAIR_STYLES = [
  { id: 'none', label: 'Clean' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'beard', label: 'Short Beard' },
  { id: 'mustache', label: 'Mustache' }
];

export const DEFAULT_AVATAR_CONFIG = {
  gender: 'feminine',
  facialHair: 'none',
  headwear: 'none',
  skin: 'warm',
  hair: 'waves',
  hairColor: 'espresso',
  expression: 'smile',
  accessory: 'none',
  outfit: 'hoodie',
  outfitColor: 'sage',
  backdrop: 'emerald',
  ring: 'story',
  badge: 'none'
};

export const SKIN_TONES = [
  { id: 'porcelain', label: 'Porcelain', fill: '#F8D9C6', shadow: '#E7B99F' },
  { id: 'peach', label: 'Peach', fill: '#F1C2A3', shadow: '#DC9F7C' },
  { id: 'warm', label: 'Warm', fill: '#DDA67E', shadow: '#C2845A' },
  { id: 'caramel', label: 'Caramel', fill: '#C2855C', shadow: '#9F643E' },
  { id: 'chestnut', label: 'Chestnut', fill: '#9A603E', shadow: '#794629' },
  { id: 'espresso', label: 'Deep', fill: '#6F432A', shadow: '#512E1B' }
];

export const HAIR_STYLES = [
  { id: 'fade', label: 'Short Fade' },
  { id: 'buzz', label: 'Buzz Cut' },
  { id: 'quiff', label: 'Quiff' },
  { id: 'slick', label: 'Slick Back' },
  { id: 'parted', label: 'Side Part' },
  { id: 'middle', label: 'Middle Part' },
  { id: 'curly', label: 'Curly' },
  { id: 'waves', label: 'Waves' },
  { id: 'bob', label: 'Bob' },
  { id: 'bun', label: 'Top Bun' }
];

export const HEADWEAR_STYLES = [
  { id: 'none', label: 'None' },
  { id: 'beanie', label: 'Beanie' },
  { id: 'headband', label: 'Headband' }
];

export const HAIR_COLORS = [
  { id: 'obsidian', label: 'Obsidian', fill: '#1C1C20', highlight: '#34343B' },
  { id: 'espresso', label: 'Espresso', fill: '#3B2820', highlight: '#5A3E32' },
  { id: 'chestnut', label: 'Chestnut', fill: '#6E4229', highlight: '#8E583A' },
  { id: 'auburn', label: 'Auburn', fill: '#9A4329', highlight: '#BD5A3C' },
  { id: 'honey', label: 'Honey', fill: '#C9984D', highlight: '#E2B770' },
  { id: 'silver', label: 'Silver', fill: '#B6B9C2', highlight: '#D8DBE2' },
  { id: 'midnight', label: 'Midnight', fill: '#273859', highlight: '#3C5482' }
];

export const EXPRESSIONS = [
  { id: 'smile', label: 'Warm Smile' },
  { id: 'calm', label: 'Calm' },
  { id: 'focused', label: 'Focused' },
  { id: 'grin', label: 'Playful' },
  { id: 'wink', label: 'Wink' }
];

export const ACCESSORIES = [
  { id: 'none', label: 'None' },
  { id: 'round-glasses', label: 'Round Glasses' },
  { id: 'bold-frames', label: 'Bold Frames' },
  { id: 'browline', label: 'Browline' },
  { id: 'aviators', label: 'Aviators' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'earbuds', label: 'Earbuds' },
  { id: 'studs', label: 'Studs' }
];

export const OUTFITS = [
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'varsity', label: 'Varsity' },
  { id: 'crewneck', label: 'Crewneck' },
  { id: 'collared', label: 'Collared' }
];

export const OUTFIT_COLORS = [
  { id: 'charcoal', label: 'Charcoal', fill: '#2B2A28', accent: '#484642' },
  { id: 'sage', label: 'Mint Sage', fill: '#2D6A5B', accent: '#55B99B' },
  { id: 'amber', label: 'Amber', fill: '#9A6F26', accent: '#D8AD60' },
  { id: 'coral', label: 'Coral', fill: '#9D4635', accent: '#D97962' },
  { id: 'indigo', label: 'Indigo', fill: '#35487A', accent: '#6885CC' },
  { id: 'stone', label: 'Warm Stone', fill: '#8B847A', accent: '#C8C2B8' }
];

export const BACKDROPS = [
  {
    id: 'emerald',
    label: 'Emerald Aurora',
    from: '#163832',
    to: '#3E8E76',
    glow: 'rgba(85, 185, 155, 0.36)'
  },
  {
    id: 'sunset',
    label: 'Sunset Coral',
    from: '#512328',
    to: '#D97962',
    glow: 'rgba(217, 121, 98, 0.38)'
  },
  {
    id: 'indigo',
    label: 'Midnight Indigo',
    from: '#1B2342',
    to: '#5468A8',
    glow: 'rgba(104, 133, 204, 0.36)'
  },
  {
    id: 'gold',
    label: 'Warm Gold',
    from: '#473619',
    to: '#C79645',
    glow: 'rgba(216, 173, 96, 0.36)'
  },
  {
    id: 'berry',
    label: 'Berry Mist',
    from: '#3C1F3B',
    to: '#9B4D7E',
    glow: 'rgba(176, 98, 149, 0.34)'
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    from: '#171717',
    to: '#353432',
    glow: 'rgba(241, 240, 237, 0.14)'
  }
];

export const RING_STYLES = [
  { id: 'none', label: 'None', preview: '#353432' },
  { id: 'story', label: 'Story', preview: 'linear-gradient(135deg, #D97962, #D8AD60, #55B99B)' },
  { id: 'mint', label: 'Mint', preview: '#55B99B' },
  { id: 'amber', label: 'Amber', preview: '#D8AD60' },
  { id: 'coral', label: 'Coral', preview: '#D97962' },
  { id: 'indigo', label: 'Indigo', preview: '#6885CC' },
  { id: 'aurora', label: 'Aurora', preview: 'linear-gradient(135deg, #55B99B, #6885CC, #D97962)' },
  { id: 'halo', label: 'Halo', preview: 'linear-gradient(135deg, #F1F0ED, #96938D)' }
];

export const MOOD_BADGES = [
  { id: 'none', label: 'None', symbol: '' },
  { id: 'focus', label: 'Focus', symbol: '🎯' },
  { id: 'coffee', label: 'Coffee', symbol: '☕' },
  { id: 'lab', label: 'In Lab', symbol: '💻' },
  { id: 'night', label: 'Night Owl', symbol: '🌙' },
  { id: 'reading', label: 'Reading', symbol: '📚' },
  { id: 'streak', label: 'On Streak', symbol: '🔥' }
];

export function pickOption(list, id) {
  return list.find((item) => item.id === id) || list[0];
}

export function randomizeAvatarConfig(current = DEFAULT_AVATAR_CONFIG) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
  const gender = pick(GENDERS);
  return {
    ...current,
    gender,
    facialHair: gender === 'masculine' ? pick(FACIAL_HAIR_STYLES) : 'none',
    skin: pick(SKIN_TONES),
    hair: pick(HAIR_STYLES),
    hairColor: pick(HAIR_COLORS),
    expression: pick(EXPRESSIONS),
    accessory: pick(ACCESSORIES),
    outfit: pick(OUTFITS),
    outfitColor: pick(OUTFIT_COLORS),
    backdrop: pick(BACKDROPS),
    ring: pick(RING_STYLES),
    badge: pick(MOOD_BADGES)
  };
}
