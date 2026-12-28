import {describe,expect,it} from 'vitest';
import {buildPlanSvg,observePlanOpeningSchedule} from './planSvg';
import {inspectOpeningScheduleCandidate} from './openingScheduleObservation';
import {makeDocument} from './storage';
import type {Ceiling,Level,Opening,StoreProject,Wall,Zone} from '../types';

// Isolated schedule projection from exact fictional native east-court reference.
// No fixtures/prices/stock implied. Full native/actual original SVG are separate evidence.
const source={
  "project": {
    "aisleWidth": 1.4,
    "budgetYen": 12000000,
    "ceilingHeight": 2.8,
    "depth": 11.5,
    "expectedCustomers": 100,
    "facade": {
      "accentColor": "#b18455",
      "awningProjection": 0.7,
      "frameColor": "#35423a",
      "glassTint": "#adccbf",
      "glassType": "clear-low-e",
      "materialPreset": "timber",
      "maximumBayWidth": 1.8,
      "panelColor": "#e2d8c5",
      "plinthHeight": 0.32,
      "preferredBayWidth": 1.5,
      "signBandHeight": 0.62,
      "signIllumination": "none",
      "signLetterHeight": 0.42,
      "signText": "MORNING LIGHT",
      "style": "minimal",
      "targetGlazingRatio": 0.68
    },
    "floorElevation": 0,
    "floorFinish": "oak",
    "footprint": {
      "base": {
        "id": "fps_1ghfjuorqz1nj",
        "regions": [
          {
            "holes": [],
            "id": "fpr_1xsxb8klk52xk",
            "outer": {
              "id": "fpring_outer_13tjo02jlfob1",
              "points": [
                {
                  "x": 0,
                  "y": 0
                },
                {
                  "x": 9,
                  "y": 0
                },
                {
                  "x": 9,
                  "y": 11.5
                },
                {
                  "x": 0,
                  "y": 11.5
                }
              ]
            }
          }
        ]
      },
      "coordinateUnit": "m",
      "levelOverrides": [],
      "schemaVersion": 4
    },
    "frontage": 9,
    "id": "fictional-cafe-morning-light-east-court-v1",
    "name": "架空店舗｜朝灯珈琲 東面固定窓・外庭 V1",
    "staffCount": 3,
    "storeType": "cafe",
    "notes": "設計仮定・施工未確認（テスト用明示）"
  },
  "zones": [
    {
      "color": "#c76f5c",
      "depth": 3.25,
      "frontWallAuthorityV1": {
        "openingIds": [
          "opening-fictional-cafe-service-redesign-kitchen-passage"
        ],
        "wallId": "wall-fictional-cafe-service-redesign-kitchen-front"
      },
      "id": "zone-fictional-cafe-morning-light-kitchen",
      "kind": "kitchen",
      "levelId": "level_ground",
      "locked": false,
      "name": "厨房 kitchen",
      "notes": "業態別設計仮定",
      "required": false,
      "width": 9,
      "x": 0,
      "y": 0
    },
    {
      "color": "#8fa9d8",
      "depth": 2.1,
      "id": "zone-fictional-cafe-morning-light-order",
      "kind": "checkout",
      "levelId": "level_ground",
      "locked": false,
      "name": "レジ order",
      "notes": "業態別設計仮定",
      "required": false,
      "width": 4.15,
      "x": 0,
      "y": 3.25
    },
    {
      "color": "#9db8d2",
      "depth": 0.9,
      "id": "zone-fictional-cafe-morning-light-pickup",
      "kind": "service",
      "levelId": "level_ground",
      "locked": false,
      "name": "サービスカウンター pickup",
      "notes": "業態別設計仮定",
      "required": false,
      "width": 1.9,
      "x": 5.65,
      "y": 3.25
    },
    {
      "color": "#d5d8cf",
      "depth": 3.4,
      "id": "zone-fictional-cafe-morning-light-queue",
      "kind": "queue",
      "levelId": "level_ground",
      "locked": false,
      "name": "レジ待ち queue",
      "notes": "業態別設計仮定",
      "required": false,
      "width": 2,
      "x": 0,
      "y": 6.35
    },
    {
      "color": "#e7a977",
      "depth": 5.5,
      "id": "zone-fictional-cafe-morning-light-dining-west",
      "kind": "dining",
      "levelId": "level_ground",
      "locked": false,
      "name": "客席 dining-west",
      "notes": "業態別設計仮定",
      "required": false,
      "width": 2.1,
      "x": 2,
      "y": 5.7
    },
    {
      "color": "#e7a977",
      "depth": 6.3,
      "id": "zone-fictional-cafe-morning-light-dining-east",
      "kind": "dining",
      "levelId": "level_ground",
      "locked": false,
      "name": "客席 dining-east",
      "notes": "業態別設計仮定",
      "required": false,
      "width": 2.8,
      "x": 5.9,
      "y": 4.2
    },
    {
      "color": "#7fb7a8",
      "depth": 1,
      "id": "zone-fictional-cafe-morning-light-entrance",
      "kind": "entrance",
      "levelId": "level_ground",
      "locked": false,
      "name": "出入口 entrance",
      "notes": "業態別設計仮定",
      "required": false,
      "width": 1.6,
      "x": 4.25,
      "y": 10.5
    }
  ],
  "walls": [
    {
      "baseOffset": 0,
      "end": {
        "x": 9,
        "y": 11.5
      },
      "height": 2.8,
      "id": "wall-fictional-cafe-morning-light-front",
      "levelId": "level_ground",
      "locked": false,
      "name": "南側・仮定ファサード壁",
      "phase": "new",
      "start": {
        "x": 0,
        "y": 11.5
      },
      "thickness": 0.16
    },
    {
      "baseOffset": 0,
      "end": {
        "x": 9,
        "y": 3.25
      },
      "height": 2.8,
      "id": "wall-fictional-cafe-service-redesign-kitchen-front",
      "levelId": "level_ground",
      "locked": false,
      "materialId": "mat_wall_white",
      "name": "厨房登録前面壁（独立仮定）",
      "phase": "new",
      "start": {
        "x": 0,
        "y": 3.25
      },
      "thickness": 0.09
    },
    {
      "baseOffset": 0,
      "end": {
        "x": 9,
        "y": 11.5
      },
      "height": 2.8,
      "id": "wall-fictional-cafe-east-court-v1-fixed-window-host",
      "levelId": "level_ground",
      "locked": false,
      "name": "東面仮定外周壁・固定窓用 V1",
      "phase": "new",
      "start": {
        "x": 9,
        "y": 0
      },
      "thickness": 0.16
    }
  ],
  "openings": [
    {
      "handing": "left",
      "height": 2.1,
      "hostWallId": "wall-fictional-cafe-morning-light-front",
      "id": "opening-fictional-cafe-morning-light-entry",
      "kind": "door",
      "leafCount": 2,
      "locked": false,
      "name": "仮定入口（; 施工未確認）",
      "offset": 5.05,
      "operation": "sliding",
      "sillHeight": 0,
      "width": 1.6
    },
    {
      "handing": "left",
      "height": 1.65,
      "hostWallId": "wall-fictional-cafe-morning-light-front",
      "id": "opening-fictional-cafe-morning-light-left",
      "kind": "window",
      "locked": false,
      "name": "仮定固定窓",
      "offset": 2,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 2.8
    },
    {
      "handing": "left",
      "height": 1.65,
      "hostWallId": "wall-fictional-cafe-morning-light-front",
      "id": "opening-fictional-cafe-morning-light-right",
      "kind": "window",
      "locked": false,
      "name": "仮定固定窓",
      "offset": 7.4,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 2.2
    },
    {
      "handing": "left",
      "height": 2.065,
      "hostWallId": "wall-fictional-cafe-service-redesign-kitchen-front",
      "id": "opening-fictional-cafe-service-redesign-kitchen-passage",
      "kind": "passage",
      "locked": false,
      "name": "厨房仮定通路 W3265 H2065",
      "offset": 4.4325,
      "operation": "none",
      "sillHeight": 0,
      "width": 3.265
    },
    {
      "handing": "left",
      "height": 1.4,
      "hostWallId": "wall-fictional-cafe-east-court-v1-fixed-window-host",
      "id": "opening-fictional-cafe-east-court-v1-fixed-01",
      "kind": "window",
      "locked": false,
      "name": "東面仮定固定窓 01 W900 H1400",
      "offset": 3.8,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 0.9
    },
    {
      "handing": "left",
      "height": 1.4,
      "hostWallId": "wall-fictional-cafe-east-court-v1-fixed-window-host",
      "id": "opening-fictional-cafe-east-court-v1-fixed-02",
      "kind": "window",
      "locked": false,
      "name": "東面仮定固定窓 02 W900 H1400",
      "offset": 5.031,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 0.9
    },
    {
      "handing": "left",
      "height": 1.4,
      "hostWallId": "wall-fictional-cafe-east-court-v1-fixed-window-host",
      "id": "opening-fictional-cafe-east-court-v1-fixed-03",
      "kind": "window",
      "locked": false,
      "name": "東面仮定固定窓 03 W900 H1400",
      "offset": 6.469,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 0.9
    },
    {
      "handing": "left",
      "height": 1.4,
      "hostWallId": "wall-fictional-cafe-east-court-v1-fixed-window-host",
      "id": "opening-fictional-cafe-east-court-v1-fixed-04",
      "kind": "window",
      "locked": false,
      "name": "東面仮定固定窓 04 W900 H1400",
      "offset": 7.906,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 0.9
    },
    {
      "handing": "left",
      "height": 1.4,
      "hostWallId": "wall-fictional-cafe-east-court-v1-fixed-window-host",
      "id": "opening-fictional-cafe-east-court-v1-fixed-05",
      "kind": "window",
      "locked": false,
      "name": "東面仮定固定窓 05 W900 H1400",
      "offset": 9.344,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 0.9
    },
    {
      "handing": "left",
      "height": 1.4,
      "hostWallId": "wall-fictional-cafe-east-court-v1-fixed-window-host",
      "id": "opening-fictional-cafe-east-court-v1-fixed-06",
      "kind": "window",
      "locked": false,
      "name": "東面仮定固定窓 06 W900 H1400",
      "offset": 10.781,
      "operation": "fixed",
      "sillHeight": 0.65,
      "width": 0.9
    }
  ],
  "ceilings": [
    {
      "depth": 11.5,
      "elevation": 2.74,
      "id": "ceiling-fictional-cafe-P0-service-reference-v1",
      "levelId": "level_ground",
      "locked": false,
      "materialId": "mat_ceiling_white",
      "name": "主天井（架空意匠参考・FL2740）",
      "thickness": 0.06,
      "width": 9,
      "x": 0,
      "y": 0
    }
  ],
  "levels": [
    {
      "elevation": 0,
      "height": 2.8,
      "id": "level_ground",
      "locked": false,
      "name": "1階"
    }
  ]
} satisfies {project:StoreProject;zones:Zone[];walls:Wall[];openings:Opening[];ceilings:Ceiling[];levels:Level[]};
const options={levelId:'level_ground',drawingScaleMode:'jis'} as const;
const doc=()=>({...makeDocument(source.project,source.zones,[],[],{
  walls:source.walls,openings:source.openings,ceilings:source.ceilings,levels:source.levels,
}),updatedAt:'2026-12-27T09:45:08.024Z'});
const attr=(node:string,key:string)=>node.match(new RegExp(`(?:^|\\s)${key}="([^"]*)"`))?.[1]??'';
const group=(svg:string,id:string)=>svg.match(new RegExp(`<g id="${id}"[^>]*>`))?.[0]??'';
describe('dense full-text zone and architectural schedule fallback',()=>{
  it('reflows the seven source zones and ten complete opening records entirely within original A3 table bounds',()=>{
    const input=doc();const before=JSON.stringify(input);
    const {svg,observation}=observePlanOpeningSchedule(input,options);
    expect(JSON.stringify(input)).toBe(before);
    expect(svg).toContain('width="420mm" height="297mm" viewBox="0 0 1400 990"');
    expect(svg).toContain('data-scale-denominator="100"');
    expect(svg).not.toContain('data-area-layout="unresolved-width"');
    expect(svg.match(/data-schedule-zone="\d+"/g)).toHaveLength(7);
    const service=svg.match(/<g data-schedule-zone="3"[\s\S]*?<\/g>/)?.[0]??'';
    expect(service).toContain('data-source-name="サービスカウンター pickup"');
    expect(service).toContain('data-source-dimensions="サービスカウンター · 1.9×0.9m"');
    expect(service).toContain('data-name-line-count="2"');
    expect(service).toContain('data-dimension-line-count="2"');
    expect(service).toContain('data-extra-height="34"');
    expect(service).toContain('>3. サービスカウンター</tspan>');
    expect(service).toContain('>pickup</tspan>');
    expect(service).toContain('>サービスカウンター</tspan>');
    expect(service).toContain('>· 1.9×0.9m</tspan>');
    expect(service).toContain('>1.7㎡</text>');
    expect(svg).toContain('data-compact-empty-vertical="true"');
    const arch=group(svg,'architectural-schedules');
    expect(attr(arch,'data-detail-top')).toBe('310');
    expect(attr(arch,'data-detail-bottom')).toBe('700');
    expect(attr(arch,'data-opening-columns')).toBe('2');
    expect(attr(arch,'data-row-step')).toBe('15');
    expect(observation?.rows).toHaveLength(10);
    expect(observation?.rows.map(row=>row.mark)).toEqual(['D01','W01','W02','P01','W03','W04','W05','W06','W07','W08']);
    expect(observation?.rows.map(row=>row.openingId)).toEqual(source.openings.map(o=>o.id));
    observation?.rows.forEach((row,index)=>{
      const original=source.openings[index]!;
      expect([row.hostWallId,row.widthM,row.heightM,row.offsetM,row.sillM]).toEqual([original.hostWallId,original.width,original.height,original.offset,original.sillHeight]);
      expect(row.sourceText).toContain(original.name);
      expect(row.visibleLines).toHaveLength(3);
      expect(row.visibleLines.map(line=>line.text).join('').replace(/\s+/gu,'')).toBe(row.sourceText.replace(/\s+/gu,''));
      expect(row.visibleLines.every(line=>line.estimatedWidth<=row.safeRight-row.x+1e-6)).toBe(true);
      expect(row.rowBottom).toBeLessThanOrEqual(625);
    });
    expect(svg.match(/data-opening-schedule-row="[^"]+"/g)).toHaveLength(10);
    expect(svg).toContain('施工未確認');
    expect(svg).toContain('data-role="vertical-schedule-empty-status" x="1288" y="657"');
    expect(svg).toContain('垂直動線なし');
    const ceiling=svg.match(/<text data-ceiling-schedule-row="C01"[^>]+>/)?.[0]??'';
    expect(attr(ceiling,'data-source-text')).toBe('C01 主天井（架空意匠参考・FL2740） FL+2.74m t=60mm');
    expect(Number(attr(ceiling,'data-row-bottom'))).toBeLessThanOrEqual(685);
    expect(Number(attr(ceiling,'data-row-bottom'))+12).toBeLessThanOrEqual(700);
  });
  it('never admits the dense raster schedule to the distinct native-vector gate',()=>{
    const result=inspectOpeningScheduleCandidate(doc(),'level_ground',new Set<number>());
    expect(result.ok).toBe(false);
    if(!result.ok)expect(result.reason).toContain('dense/multi-column schedule HOLD');
  });
  it('keeps the sparse earlier route outside the new fallback',()=>{
    const input=doc();const svg=buildPlanSvg({...input,openings:input.openings.slice(0,4),walls:input.walls.slice(0,2)},options);
    expect(svg).not.toContain('data-compact-empty-vertical=');
    expect(svg).not.toContain('data-dimension-line-count=');
    expect(svg.match(/data-opening-schedule-row="[^"]+"/g)).toHaveLength(4);
  });
  it('fails closed with a continuation requirement rather than dropping a source zone',()=>{
    const input=doc();expect(()=>buildPlanSvg({...input,zones:input.zones.map((z,i)=>i===2?{...z,name:z.name+' 安全条件未確認'.repeat(80)}:z)},options)).toThrow(/ゾーン表の続き図面が必要/);
  });
  it('fails closed rather than drawing over the footer when the full opening names still exceed compact capacity',()=>{
    const input=doc();expect(()=>buildPlanSvg({...input,openings:input.openings.map(o=>({...o,name:o.name+' 施工条件未確認'.repeat(30)}))},options)).toThrow(/建具・垂直動線・天井表の続き図面が必要/);
  });
});
