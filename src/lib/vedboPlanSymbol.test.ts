import {describe,it,expect} from 'vitest';
import {vedboPlanMarks} from './vedboPlanSymbol';
describe('VEDBO approximate rounded tabletop projection',()=>{
 it('preserves registered 1600×950 envelope and approximate R117 reference',()=>{
  const {top}=vedboPlanMarks(0,0,1600,950);expect(top).toEqual({x:-800,y:-475,width:1600,height:950,rx:117,ry:117});
 });
});
