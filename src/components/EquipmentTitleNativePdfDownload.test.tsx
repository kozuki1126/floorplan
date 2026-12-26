import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {EquipmentTitleNativePdfDownload} from './EquipmentTitleNativePdfDownload';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from '../lib/storage';
describe('minimal optional equipment native title PDF disclosure',()=>{
 it('default SSR closed; no action/preflight/picker, no inline font bytes or document mutation',()=>{const d=makeDocument(createDefaultProject('retail'),[],[],[]),before=JSON.stringify(d);const html=renderToStaticMarkup(<EquipmentTitleNativePdfDownload document={d} activeLevelId="level_ground" selection={{levelId:'',fixtureId:''}} filenameStem="" busy={null} run={vi.fn(()=>async()=>{})}/>);expect(html).toContain('機器図面（検索可能PDF・試作）');expect(html).toContain('data-role="equipment-title-native-disclosure"');expect(html).not.toContain('data-role="equipment-title-native-action"');expect(html).not.toContain('equipment-title-font-pack-input');expect(html).not.toContain('AAEAAAA');expect(JSON.stringify(d)).toBe(before);});
});
