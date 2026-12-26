import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import type {SectionBox} from '../types';
import {ViewSectionBoxControls} from './ViewSectionBoxControls';

const box:SectionBox={enabled:false,minX:-3.2,maxX:9.8,minY:-0.3,maxY:2.6,minZ:-7.1,maxZ:8.4};
const labels=['X最小','X最大','高さ最小','高さ最大','Y最小','Y最大'];
const exactValues=['-3.2','9.8','-0.3','2.6','-7.1','8.4'];
const markup=(value:SectionBox)=>renderToStaticMarkup(<ViewSectionBoxControls box={value} onChange={()=>{throw Error('render must not update');}}/>);
describe('local 3D section box disclosure',()=>{
  it('off shows the unchanged native enable checkbox and a default-closed range disclosure',()=>{
    const source=JSON.stringify(box),html=markup(box);
    expect(html).toContain('3D断面ボックス');
    expect(html).toContain('断面を有効化');
    const checkbox=html.match(/<input[^>]*type="checkbox"[^>]*>/)?.[0];
    expect(checkbox).toBeDefined();expect(checkbox).not.toContain('checked');
    expect(html).toContain('断面範囲を設定（m）');
    expect(html).toContain('<details class="section-box-range-disclosure" data-role="section-box-range-disclosure">');
    expect(html).not.toMatch(/<details[^>]*\bopen=/);
    expect(JSON.stringify(box)).toBe(source);
  });
  it('enabled never hides any range field and retains original input order, signed values and step',()=>{
    for(const enabled of [false,true]){
      const html=markup({...box,enabled});
      const inputs=[...html.matchAll(/<input[^>]*type="number"[^>]*>/g)].map(x=>x[0]);
      expect(inputs.map(value=>value.match(/\bvalue="([^"]+)"/)?.[1])).toEqual(exactValues);
      expect(inputs.every(value=>value.includes('step="0.1"'))).toBe(true);
      let previous=-1;
      for(const label of labels){const idx=html.indexOf('<span>'+label+'</span>');expect(idx).toBeGreaterThan(previous);previous=idx;}
      expect((html.match(/class="unit">m<\/span>/g)||[]).length).toBe(6);
      if(enabled){
        expect(html).toContain('checked=""');
        expect(html).not.toContain('<details');
        expect(html).not.toContain('断面範囲を設定（m）');
      }
    }
  });
});
