import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LengthInput, resolveLengthInputCommit } from './LengthInput';

describe('strict selected fixture dimension commits',()=>{
  it('rejects below-minimum direct values and arithmetic without clamp or commit value',()=>{
    for(const raw of ['0','-5','0.5','1m-999.5mm','(2mm-1.5mm)'])expect(resolveLengthInputCommit(raw,'mm',.001,true)).toEqual({ok:false,reason:'minimum'});
    expect(resolveLengthInputCommit('0.0005','m',.001,true)).toEqual({ok:false,reason:'minimum'});
  });
  it('retains exact minimum and sub-millimetre adjustments including arithmetic roundoff',()=>{
    expect(resolveLengthInputCommit('1','mm',.001,true)).toEqual({ok:true,value:.001});
    expect(resolveLengthInputCommit('1m-999mm','mm',.001,true)).toEqual({ok:true,value:.001});
    const edited=resolveLengthInputCommit('620.5','mm',.001,true);expect(edited.ok&&edited.value).toBeCloseTo(.6205,12);
  });
  it('keeps legacy clamp, negative coordinates, and invalid format semantics',()=>{
    expect(resolveLengthInputCommit('0','mm',.001)).toEqual({ok:true,value:.001});
    expect(resolveLengthInputCommit('-5','mm')).toEqual({ok:true,value:-.005});
    for(const raw of ['','abc','1/0'])expect(resolveLengthInputCommit(raw,'mm',.001,true)).toEqual({ok:false,reason:'format'});
  });
});

it('unassigned lower elevation renders blank distinctly from explicit or legacy zero',()=>{
 const raw=(unassigned?:boolean)=>renderToStaticMarkup(<LengthInput value={0} unassigned={unassigned} unit="mm" min={0} rejectBelowMin onCommit={()=>undefined}/>);
 expect(raw(true)).toContain('value=""');expect(raw(false)).toContain('value="0"');expect(raw()).toContain('value="0"');
 expect(resolveLengthInputCommit('0','mm',0,true)).toEqual({ok:true,value:0});
 expect(resolveLengthInputCommit('-0.1','mm',0,true)).toEqual({ok:false,reason:'minimum'});
});
