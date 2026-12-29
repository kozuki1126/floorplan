import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {YoruHierarchyReferenceExportControlV1,type YoruHierarchyReferenceActionV1} from './useYoruHierarchyReferenceAppActionV1';
const action=(patch:Partial<YoruHierarchyReferenceActionV1>={}):YoruHierarchyReferenceActionV1=>({show:true,ready:false,checking:false,request:async()=>({state:'hold',message:'HOLD'}),invalidate:()=>{},...patch});
describe('compact YORU private reference row, SSR only',()=>{
 it('hidden scope renders no marker/control',()=>{
  expect(renderToStaticMarkup(<YoruHierarchyReferenceExportControlV1 action={undefined} busy={false} onClick={vi.fn()}/>)).toBe('');
  expect(renderToStaticMarkup(<YoruHierarchyReferenceExportControlV1 action={action({show:false})} busy={false} onClick={vi.fn()}/>)).toBe('');
 });
 it('44px and visible warning, pending/unverified never ready; busy disabled',()=>{
  const r=(a:YoruHierarchyReferenceActionV1,busy=false)=>renderToStaticMarkup(<YoruHierarchyReferenceExportControlV1 action={a} busy={busy} onClick={async()=>{}}/>);
  expect(r(action())).toContain('disabled=""');expect(r(action())).toContain('元のYORU資料を確認／再読込');
  expect(r(action({checking:true}))).toContain('原本照合中');expect(r(action({checking:true}))).toContain('disabled=""');
  const ready=r(action({ready:true}));expect(ready).toContain('整理参考図ZIP（試験）');expect(ready).toContain('min-height:44px');expect(ready).toContain('規格／施工／申請未認証');expect(ready).not.toContain('disabled=""');
  expect(r(action({ready:true}),true)).toContain('disabled=""');expect(r(action({ready:true}),true)).toContain('aria-busy="true"');
 });
});
