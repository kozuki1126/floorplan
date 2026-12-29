import {describe,it,expect} from 'vitest';
import {deriveA3YoruHierarchyReferenceV1,restoreA3YoruHierarchyReferenceV1} from './a3YoruHierarchyReferenceV1';
import {YORU_HIERARCHY_PANEL_V1} from './yoruHierarchyPanelV1';
import {YORU_HIERARCHY_ZONES_V1,YORU_HIERARCHY_OPENINGS_V1,YORU_HIERARCHY_PLAN_LABELS_V1} from './yoruHierarchySourceDataV1';
describe('exact YORU hierarchy private SVG reference',()=>{
 it('fails closed for disabled/unconfirmed source and invalid inverse',async()=>{
  expect(await deriveA3YoruHierarchyReferenceV1('<svg/>','{}')).toMatchObject({ok:false,issue:'private-disabled',referenceProduced:false});
  expect(await deriveA3YoruHierarchyReferenceV1('<svg/>','{}',true)).toMatchObject({ok:false,issue:'hierarchy-source-authority-hold',referenceProduced:false});
  expect(await restoreA3YoruHierarchyReferenceV1('<svg/>',[],'unknown')).toBeNull();
 });
 it('retains five native zone rows, three opening rows, four labels and warning',()=>{
  expect(YORU_HIERARCHY_ZONES_V1).toHaveLength(5);
  expect(YORU_HIERARCHY_OPENINGS_V1).toHaveLength(3);
  expect(YORU_HIERARCHY_PLAN_LABELS_V1).toHaveLength(4);
  expect(YORU_HIERARCHY_PANEL_V1.match(/data-schedule-zone="/g)).toHaveLength(5);
  expect(YORU_HIERARCHY_PANEL_V1.match(/data-opening-schedule-row="/g)).toHaveLength(3);
  expect(YORU_HIERARCHY_PANEL_V1).toContain('5 出入口：平面番号未表示');
  expect(YORU_HIERARCHY_PANEL_V1).toContain('D01 仮定入口（施工未確認）');
  expect(YORU_HIERARCHY_PANEL_V1).toContain('設計仮定｜施工・申請用途不可');
  expect(YORU_HIERARCHY_PANEL_V1).not.toContain('data-zone-label="5"');
  expect(YORU_HIERARCHY_PANEL_V1).toContain('窓下端650・固定');
 });
});
