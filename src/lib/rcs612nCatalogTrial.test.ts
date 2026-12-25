import {describe,it,expect} from 'vitest';
import {catalogModelAvailability} from '../components/Inspector';
import {RCS612N_TRIAL as C} from './rcs612nTrialDescriptor';
describe('isolated RCS612N catalog',()=>{it('explicitly unadopted, no actual draw/support claim',()=>{const r=catalogModelAvailability(C.presetId);expect(r.label).toBe('未採用・視覚HOLD／Near候補');expect(r.detail).toContain('実描画未確認');expect(r.detail).not.toContain('実寸確認済み');expect(catalogModelAvailability('hoshizaki-hr75bt3').label).toBe('内蔵実寸3D・独自近似');});});
