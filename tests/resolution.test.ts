import { describe, expect, it } from 'vitest';
import { isResolution } from '../src/render/resolution';

describe('resolução', () => {
  it('aceita os tamanhos prontos e tamanhos personalizados válidos', () => {
    expect(isResolution('auto')).toBe(true);
    expect(isResolution('1920x1080')).toBe(true);
    expect(isResolution('1365x768')).toBe(true);
  });

  it('recusa valores fora do limite ou malformados', () => {
    expect(isResolution('319x720')).toBe(false);
    expect(isResolution('1280x4097')).toBe(false);
    expect(isResolution('1280xabc')).toBe(false);
  });
});
