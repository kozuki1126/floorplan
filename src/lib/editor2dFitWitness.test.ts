import {describe,expect,it} from 'vitest';
import {footprintFitWitness2D} from './editor2dFitWitness';
const root={a:1,b:0,c:0,d:1,e:280,f:50};
const local={x:0,y:0,width:8,height:12};
const view={x:210.19615611394332,y:68,scale:53.45096097151417};
const rect={left:490.19615611394332,top:118,right:917.8038438860567,bottom:759.41153165817};
describe('direct floor fit witness',()=>{
  it('admits coherent direct footprint including float32 layout error',()=>expect(footprintFitWitness2D(root,{...rect,left:rect.left+.0001},local,view)).toBe('coherent'));
  it('rejects screen rect from preceding translation or zoom',()=>{
    expect(footprintFitWitness2D(root,{...rect,left:rect.left+12,right:rect.right+12},local,view)).toBe('stale');
    expect(footprintFitWitness2D(root,{...rect,right:rect.right+20},local,view)).toBe('stale');
  });
  it('handles nonzero local origin',()=>expect(footprintFitWitness2D(root,{left:rect.left+view.scale,top:rect.top-2*view.scale,right:rect.right+view.scale,bottom:rect.bottom-2*view.scale},{...local,x:1,y:-2},view)).toBe('coherent'));
  it('does not assert coherence in transformed or invalid roots',()=>{
    expect(footprintFitWitness2D({...root,b:.1},rect,local,view)).toBe('unsupported');
    expect(footprintFitWitness2D(null,rect,local,view)).toBe('unsupported');
    expect(footprintFitWitness2D(root,rect,{...local,width:0},view)).toBe('unsupported');
  });
});
