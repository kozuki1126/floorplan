import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {FixtureUnitCostInput,fixtureUnitCostReference,resolveFixtureUnitCost} from './FixtureUnitCostInput';
import type {FixtureTypeDefinition} from '../types';
describe('selected fixture unit cost commit',()=>{
  it('retains exact finite admissible values including fractional amounts and explicit zero',()=>{
    for(const [raw,value]of [['0',0],['-0',0],['.5',.5],['12.345',12.345],['1e3',1000],['1000000000',1_000_000_000]]as const)expect(resolveFixtureUnitCost(raw)).toEqual({ok:true,value});
    for(const raw of ['','  '])expect(resolveFixtureUnitCost(raw)).toEqual({ok:true,value:undefined});
  });
  it('rejects nonfinite, malformed and values outside the storage range without clamping',()=>{
    for(const raw of ['-1','1000000001','1000000000.1'])expect(resolveFixtureUnitCost(raw)).toEqual({ok:false,reason:'range'});
    for(const raw of ['NaN','Infinity','abc','0x10','1e','1e999'])expect(resolveFixtureUnitCost(raw)).toEqual({ok:false,reason:'format'});
  });
  it('matches override, type, then kind fallback including type zero and missing type',()=>{
    const f={kind:'shelf' as const,fixtureTypeId:'t'};
    const types=[{id:'t',unitCostYen:12.5}]as FixtureTypeDefinition[];
    expect(fixtureUnitCostReference({...f,unitCostYen:0},types)).toEqual({source:'個別指定',price:0});
    expect(fixtureUnitCostReference(f,types)).toEqual({source:'登録型',price:12.5});
    expect(fixtureUnitCostReference(f,[{id:'t',unitCostYen:0}]as FixtureTypeDefinition[])).toEqual({source:'登録型',price:0});
    expect(fixtureUnitCostReference(f,[])).toEqual({source:'種別既定',price:60000});
  });
  it('distinguishes unspecified from explicit zero, shows reference source and preserves disabled state',()=>{
    const render=(value:number|undefined,disabled=false)=>renderToStaticMarkup(<FixtureUnitCostInput value={value} effectivePrice={value??60000} source={value===undefined?'種別既定':'個別指定'} disabled={disabled} onCommit={()=>{}}/>);
    expect(render(undefined)).toContain('個別指定なし ／ 種別既定・概算参考：60000円');
    expect(render(0)).toContain('個別指定・概算参考：0円');
    expect(render(0)).toContain('value="0"');
    expect(render(12.5,true)).toContain('disabled=""');
  });
});
