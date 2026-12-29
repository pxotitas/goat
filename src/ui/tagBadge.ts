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
  badge.style.setProperty('--tag-color', /^#[0-9a-fA-F]{6}$/.test(tag.color) ? tag.color : '#ffe21a');
  const icon = TAG_ICONS[tag.icon as keyof typeof TAG_ICONS] ?? '';
  if (icon) badge.append(document.createTextNode(`${icon} `));
  badge.append(document.createTextNode(tag.name));
  return badge;
}
