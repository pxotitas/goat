import type { TagBadge } from '../net/protocol';

export const TAG_ICONS = {
  none: '',
  star: '★',
  crown: '♛',
  shield: '⬟',
  bolt: 'ϟ',
  heart: '♥',
  diamond: '◆',
} as const;

export function makeTagBadge(tag: TagBadge): HTMLElement {
  const badge = document.createElement('small');
  badge.className = 'tag-badge';
  const color = /^#[0-9a-fA-F]{6}$/.test(tag.color) ? tag.color : '#ffe21a';
  const value = Number.parseInt(color.slice(1), 16);
  const light = (((value >> 16) & 255) * 299 + ((value >> 8) & 255) * 587 + (value & 255) * 114) / 1000;
  badge.style.setProperty('--tag-color', color);
  badge.style.setProperty('--tag-text', light > 150 ? '#171717' : '#ffffff');
  const icon = TAG_ICONS[tag.icon as keyof typeof TAG_ICONS] ?? '';
  if (icon) badge.append(document.createTextNode(`${icon} `));
  badge.append(document.createTextNode(tag.name));
  return badge;
}
