import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {admittedEquipmentReferenceV1,useReadOnlyEquipmentReferenceV1,type EquipmentReferenceScopeV1} from './ReadOnlyEquipmentReferenceV1';
import type {FloorplanDocument} from '../types';
import {resolveEquipmentReferencePrivateBuildV1,EQUIPMENT_REFERENCE_FLAG_V1,EQUIPMENT_REFERENCE_OTHER_FLAGS_V1} from '../lib/equipmentReferencePrivateBuildV1';
const document={project:{id:'one'},levels:[{id:'L1'},{id:'L2'}],fixtures:[{id:'a',levelId:'L1',locked:true},{id:'b',levelId:'L1'},{id:'c',levelId:'L2'}],fixtureTypes:[],assets:[],walls:[],obstacles:[],verticalConnections:[]} as unknown as FloorplanDocument;
const scope:EquipmentReferenceScopeV1={document,selection:{type:'fixture',id:'a'},selections:[{type:'fixture',id:'a'}],levelId:'L1',replacementEpoch:0,levelGeneration:0,modeGeneration:0,modeToken:'editing:true:true',eligible:true,markerEligible:true};
function Hidden({s}:{s:EquipmentReferenceScopeV1}){const r=useReadOnlyEquipmentReferenceV1(s);return <>{r.inspector}{r.plan?.(100)}</>}
describe('private equipment reference read-only wiring',()=>{
 it('default OFF, exact literal, all historical flags retain behavior and reject only combination',()=>{
   for(const v of [undefined,'0','true','01','1 '])expect(resolveEquipmentReferencePrivateBuildV1({[EQUIPMENT_REFERENCE_FLAG_V1]:v})).toBe(false);
   expect(resolveEquipmentReferencePrivateBuildV1({[EQUIPMENT_REFERENCE_FLAG_V1]:'1'})).toBe(true);
   for(const k of EQUIPMENT_REFERENCE_OTHER_FLAGS_V1){expect(resolveEquipmentReferencePrivateBuildV1({[k]:'1'})).toBe(false);expect(()=>resolveEquipmentReferencePrivateBuildV1({[k]:'1',[EQUIPMENT_REFERENCE_FLAG_V1]:'1'})).toThrow()}
 });
 it('keeps locked selection as read-only data, refuses stale or ambiguous ownership',()=>{
   expect(admittedEquipmentReferenceV1(scope)).toEqual({id:'a',locked:true});
   for(const s of [{...scope,eligible:false},{...scope,selection:null},{...scope,selections:[]},{...scope,selections:[...scope.selections,{type:'fixture' as const,id:'b'}]},{...scope,levelId:'L2'},{...scope,replacementEpoch:-1},{...scope,levelGeneration:0.5},{...scope,document:{...document,fixtures:[...document.fixtures,document.fixtures[0]!]} }])expect(admittedEquipmentReferenceV1(s)).toBeNull();
 });
 it('hidden and unsupported tenant states SSR no output or data writes',()=>{
   const before=JSON.stringify(document);
   expect(renderToStaticMarkup(<Hidden s={{...scope,eligible:false}}/>)).toBe('');
   expect(renderToStaticMarkup(<Hidden s={{...scope,document:{...document,project:{...document.project,tenantContext:{} as never}}}}/>)).toBe('');
   expect(JSON.stringify(document)).toBe(before);
 });
});
