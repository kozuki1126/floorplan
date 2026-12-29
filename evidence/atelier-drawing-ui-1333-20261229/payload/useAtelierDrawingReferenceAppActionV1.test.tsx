import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {AtelierReferenceExportControlV1,type AtelierDrawingReferenceActionV1} from './useAtelierDrawingReferenceAppActionV1';
const action=(patch:Partial<AtelierDrawingReferenceActionV1>={}):AtelierDrawingReferenceActionV1=>({show:true,ready:false,checking:false,request:async()=>({state:'hold',message:'HOLD'}),invalidate:()=>{},...patch});
describe('compact ATELIER private row, SSR only',()=>{
 it('hidden scope renders no marker/control',()=>{
  expect(renderToStaticMarkup(<AtelierReferenceExportControlV1 action={undefined} busy={false} onClick={vi.fn()}/>)).toBe('');
  expect(renderToStaticMarkup(<AtelierReferenceExportControlV1 action={action({show:false})} busy={false} onClick={vi.fn()}/>)).toBe('');
 });
 it('44px and visible warning, pending/unverified never ready; busy disabled',()=>{
  const r=(a:AtelierDrawingReferenceActionV1,busy=false)=>renderToStaticMarkup(<AtelierReferenceExportControlV1 action={a} busy={busy} onClick={async()=>{}}/>);
  expect(r(action())).toContain('disabled=""');expect(r(action())).toContain('元のATELIER資料を確認／再読込');
  expect(r(action({checking:true}))).toContain('原本照合中');expect(r(action({checking:true}))).toContain('disabled=""');
  const ready=r(action({ready:true}));expect(ready).toContain('日本語参考SVG（試験）');expect(ready).toContain('min-height:44px');expect(ready).toContain('規格／施工／申請未認証');expect(ready).not.toContain('disabled=""');
  expect(r(action({ready:true}),true)).toContain('disabled=""');expect(r(action({ready:true}),true)).toContain('aria-busy="true"');
 });
});
