import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {HibikiContinuationReferenceExportControlV2,type HibikiContinuationDrawingReferenceActionV2} from './useHibikiContinuationDrawingReferenceAppActionV2';
const action=(patch:Partial<HibikiContinuationDrawingReferenceActionV2>={}):HibikiContinuationDrawingReferenceActionV2=>({show:true,ready:false,checking:false,request:async()=>({state:'hold',message:'HOLD'}),invalidate:()=>{},...patch});
describe('compact HIBIKI private row, SSR only',()=>{
 it('hidden scope renders no marker/control',()=>{
  expect(renderToStaticMarkup(<HibikiContinuationReferenceExportControlV2 action={undefined} busy={false} onClick={vi.fn()}/>)).toBe('');
  expect(renderToStaticMarkup(<HibikiContinuationReferenceExportControlV2 action={action({show:false})} busy={false} onClick={vi.fn()}/>)).toBe('');
 });
 it('44px and visible warning, pending/unverified never ready; busy disabled',()=>{
  const r=(a:HibikiContinuationDrawingReferenceActionV2,busy=false)=>renderToStaticMarkup(<HibikiContinuationReferenceExportControlV2 action={a} busy={busy} onClick={async()=>{}}/>);
  expect(r(action())).toContain('disabled=""');expect(r(action())).toContain('元のひびき市場資料を確認／再読込');
  expect(r(action({checking:true}))).toContain('原本照合中');expect(r(action({checking:true}))).toContain('disabled=""');
  const ready=r(action({ready:true}));expect(ready).toContain('全幅続き表ZIP（参考）');expect(ready).toContain('min-height:44px');expect(ready).toContain('本図未生成・施工／申請未認証');expect(ready).not.toContain('disabled=""');
  expect(r(action({ready:true}),true)).toContain('disabled=""');expect(r(action({ready:true}),true)).toContain('aria-busy="true"');
 });
});
