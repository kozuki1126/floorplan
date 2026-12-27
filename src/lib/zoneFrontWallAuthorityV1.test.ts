import { describe, expect, it } from 'vitest';
import type { Opening, Wall, Zone } from '../types';
import { sanitizeZoneFrontWallAuthorityV1 as sanitize, zoneUsesExplicitFrontWallAuthorityV1 as uses } from './zoneFrontWallAuthorityV1';
const zone:Zone={id:'production',name:'Kitchen',kind:'kitchen',levelId:'L',x:.2,y:.2,width:9.2,depth:5,color:'#fff',required:false,locked:false,notes:'',frontWallAuthorityV1:{wallId:'wall',openingIds:['window','passage']}};
const wall:Wall={id:'wall',name:'Partition',levelId:'L',start:{x:0,y:5.3},end:{x:9.6,y:5.3},thickness:.14,height:3,baseOffset:0,materialId:'white',phase:'new',locked:false};
const win:Opening={id:'window',name:'Window',hostWallId:'wall',kind:'window',offset:2.6,width:3,height:1.4,sillHeight:.95,handing:'left',operation:'fixed',leafCount:1,locked:false};
const pass:Opening={...win,id:'passage',kind:'passage',offset:7.95,width:1.4,height:2.2,sillHeight:0,operation:'none'};
describe('explicit kitchen front wall authority',()=>{
  it('accepts exact relationship, order independent',()=>{expect(uses(zone,[wall],[win,pass],3)).toBe(true);expect(uses(zone,[wall],[pass,win],3)).toBe(true);});
  it('does not guess or retain stale source',()=>{
    for(const z of [{...zone,frontWallAuthorityV1:undefined},{...zone,levelId:'X'},{...zone,y:0},{...zone,depth:5.4},{...zone,width:10},{...zone,kind:'storage' as const},{...zone,polygon:[{x:0,y:0},{x:1,y:0},{x:1,y:1}]}])expect(uses(z,[wall],[win,pass],3)).toBe(false);
    for(const w of [{...wall,id:'other'},{...wall,phase:'demolish' as const},{...wall,baseOffset:.1},{...wall,height:2.9},{...wall,end:{x:9.6,y:5.4}},{...wall,end:{x:8,y:5.3}}])expect(uses(zone,[w],[win,pass],3)).toBe(false);
    expect(uses(zone,[],[win,pass],3)).toBe(false);expect(uses(zone,[wall,wall],[win,pass],3)).toBe(false);
    for(const os of [[win],[win,pass,{...pass,id:'extra'}],[win,{...pass,hostWallId:'wrong'}],[win,{...pass,offset:2}],[win,{...pass,offset:9.5}]])expect(uses(zone,[wall],os,3)).toBe(false);
  });
  it('sanitizes only explicit schema',()=>{expect(sanitize(zone.frontWallAuthorityV1)).toEqual(zone.frontWallAuthorityV1);for(const x of [undefined,{}, {wallId:'wall',openingIds:[]},{wallId:'wall',openingIds:['x','x']},{wallId:' wall',openingIds:['x']},{wallId:'wall',openingIds:['x'],extra:true}])expect(sanitize(x)).toBeUndefined();});
});
