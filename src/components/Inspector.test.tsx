import { describe, expect, it } from 'vitest';
import { catalogModelAvailability } from './Inspector';

describe('catalog model availability', () => {
  it('distinguishes the manufacturer-envelope originals from illustrative proxy presets', () => {
    const floor = catalogModelAvailability('hoshizaki-hr75bt3');
    expect(floor.label).toBe('内蔵実寸3D・独自近似');
    expect(floor.detail).toContain('外観・施工条件は未認証');
    const surface = catalogModelAvailability('maruzen-m822e');
    expect(surface.label).toBe('内蔵実寸3D・要支持面');
    expect(surface.detail).toContain('有効な支持面');
    expect(catalogModelAvailability('tanico-tre-wt180').label).toBe('汎用3D・寸法参照');
    expect(catalogModelAvailability('maruzen-bsm1-126r').label).toBe('汎用3D・寸法参照');
    expect(catalogModelAvailability('tanico-tre-wt180nb').label).toBe('内蔵実寸3D・独自近似');
    expect(catalogModelAvailability('missing-preset').label).toBe('汎用3D・寸法参照');
  });
});
