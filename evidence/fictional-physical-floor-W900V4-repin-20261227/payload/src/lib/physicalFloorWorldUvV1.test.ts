import {describe,it,expect} from 'vitest';
import {deriveLegacyFloorUvV1,evaluateLegacyFloorUvV1,interpolateFloorUvAtWorldPointV1,effectiveFloorTextureUvV1,authoredFloorWorldUvV1} from './physicalFloorWorldUvV1';
import type {FloorUvTriangleV1,FloorUvVertexV1} from './physicalFloorWorldUvV1';
const v=(x:number,z:number,u:number,w:number):FloorUvVertexV1=>({point:{x,z},uv:{u,v:w}});
// Actual adopted original-cafe old GLB top triangle world XZ and raw TEXCOORD_0 corners.
const old:FloorUvTriangleV1[]=[
 [v(-4.5,-5.75,0,1),v(-4.5,5.75,0,0),v(4.5,-5.75,1,1)],
 [v(-4.5,5.75,0,0),v(4.5,5.75,1,0),v(4.5,-5.75,1,1)],
];
const texture={scale:{u:5,v:6.388888888888888}};
const points=[
 {point:{x:-3.3,z:-.4},expected:{u:.6666666666666665,v:3.4166666666666665}},
 {point:{x:1.2,z:.7},expected:{u:3.1666666666666665,v:2.805555555555555}},
 {point:{x:-.7,z:4.1},expected:{u:2.1111111111111107,v:.916666666666667}},
];
describe('F1a world UV invariants',()=>{
 it('old raw barycentric probes and affine UV agree at three non-collinear interior points',()=>{
   const map=deriveLegacyFloorUvV1(old)!;expect(map).not.toBeNull();
   for(const {point,expected} of points){
    const bary=interpolateFloorUvAtWorldPointV1(old,point)!;
    const affine=evaluateLegacyFloorUvV1(map,point)!;
    expect(bary.u).toBeCloseTo(affine.u,12);expect(bary.v).toBeCloseTo(affine.v,12);
    const effective=effectiveFloorTextureUvV1(affine,texture)!;
    expect(effective.u).toBeCloseTo(expected.u,10);expect(effective.v).toBeCloseTo(expected.v,10);
   }
 });
 it('repartitioned remainder with local vertex ordering preserves effective UV; old normalization reset fails',()=>{
   const map=deriveLegacyFloorUvV1(old)!;
   const corner=(x:number,z:number):FloorUvVertexV1=>({point:{x,z},uv:evaluateLegacyFloorUvV1(map,{x,z})!});
   const remaining:FloorUvTriangleV1[]=[
    [corner(-4.5,-2.5),corner(4.5,5.75),corner(4.5,-2.5)],
    [corner(-4.5,-2.5),corner(-4.5,5.75),corner(4.5,5.75)],
   ];
   for(const {point,expected} of points){
    const uv=interpolateFloorUvAtWorldPointV1(remaining,point)!;
    const effective=effectiveFloorTextureUvV1(uv,texture)!;
    expect(effective.u).toBeCloseTo(expected.u,10);expect(effective.v).toBeCloseTo(expected.v,10);
    const resetV=(1-(point.z+2.5)/8.25)*texture.scale.v;
    expect(Math.abs(resetV-expected.v)).toBeGreaterThan(.3);
   }
 });
 it('a displaced interior subrectangle preserves old affine field, not only north-strip',()=>{
   const map=deriveLegacyFloorUvV1(old)!;
   const p={x:.4,z:1.3}, uv=evaluateLegacyFloorUvV1(map,p)!;
   const corner=(x:number,z:number):FloorUvVertexV1=>({point:{x,z},uv:evaluateLegacyFloorUvV1(map,{x,z})!});
   const sub:FloorUvTriangleV1[]=[[corner(-1,0),corner(-1,2),corner(2,0)],[corner(-1,2),corner(2,2),corner(2,0)]];
   const actual=interpolateFloorUvAtWorldPointV1(sub,p)!;
   expect(actual.u).toBeCloseTo(uv.u,12);expect(actual.v).toBeCloseTo(uv.v,12);
   expect(Math.abs(actual.u-(p.x+1)/3)).toBeGreaterThan(.03);
 });
 it('shared-edge consistent interpolation admitted; duplicate interior, mismatched field, degenerate rejected',()=>{
   expect(interpolateFloorUvAtWorldPointV1(old,{x:0,z:0})).toEqual({u:.5,v:.5});
   expect(interpolateFloorUvAtWorldPointV1([old[0],old[0]],{x:-3.3,z:-.4})).toBeNull();
   const bad:FloorUvTriangleV1=[old[1][0],{...old[1][1],uv:{u:.7,v:.4}},old[1][2]];
   expect(deriveLegacyFloorUvV1([old[0],bad])).toBeNull();
   expect(interpolateFloorUvAtWorldPointV1(old,{x:10,z:10})).toBeNull();
   expect(deriveLegacyFloorUvV1([[old[0][0],old[0][0],old[0][0]]])).toBeNull();
 });
 it('explicit 2m synthetic repeat and actual illustrative dark-tile 1.2m repeat, X and Z separately',()=>{
   const anchor={x:-4.5,z:-5.75},p={x:-3.2,z:-5.2};
   for(const repeat of [2,1.2]){
    const origin=authoredFloorWorldUvV1(p,anchor,repeat)!;
    expect(origin.kind).toBe('effective-world-uv');
    const px=authoredFloorWorldUvV1({x:p.x+repeat,z:p.z},anchor,repeat)!;
    const pz=authoredFloorWorldUvV1({x:p.x,z:p.z+repeat},anchor,repeat)!;
    const both=authoredFloorWorldUvV1({x:p.x+repeat,z:p.z+repeat},anchor,repeat)!;
    expect(px.u-origin.u).toBeCloseTo(1,12);expect(px.v-origin.v).toBeCloseTo(0,12);
    expect(pz.u-origin.u).toBeCloseTo(0,12);expect(pz.v-origin.v).toBeCloseTo(-1,12);
    expect(both.u-origin.u).toBeCloseTo(1,12);expect(both.v-origin.v).toBeCloseTo(-1,12);
    const minus=authoredFloorWorldUvV1({x:p.x-repeat,z:p.z-repeat},anchor,repeat)!;
    expect(minus.u-origin.u).toBeCloseTo(-1,12);expect(minus.v-origin.v).toBeCloseTo(1,12);
   }
   expect(authoredFloorWorldUvV1(p,anchor,0)).toBeNull();
   expect(authoredFloorWorldUvV1(p,{x:NaN,z:0},1)).toBeNull();
 });
 it('unwrapped offset/rotation transforms are applied exactly once',()=>{
   const e=effectiveFloorTextureUvV1({u:1,v:2},{scale:{u:2,v:3},offset:{u:1,v:-1},rotationRad:Math.PI/2})!;
   expect(e.u).toBeCloseTo(-5,12);expect(e.v).toBeCloseTo(1,12);
 });
});
