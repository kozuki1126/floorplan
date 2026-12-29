import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {HibikiHierarchyReferenceExportControlV1,type HibikiHierarchyReferenceActionV1} from './useHibikiHierarchyReferenceAppActionV1';
const action=(p:Partial<HibikiHierarchyReferenceActionV1>={}):HibikiHierarchyReferenceActionV1=>({show:true,ready:false,checking:false,request:async()=>({state:'hold',message:'HOLD'}),invalidate:()=>{},...p});
describe('complete reference private row SSR only',()=>{
 it('hidden source/scope does not render control',()=>{expect(renderToStaticMarkup(<HibikiHierarchyReferenceExportControlV1 action={undefined} busy={false} onClick={vi.fn()}/>)).toBe('');expect(renderToStaticMarkup(<HibikiHierarchyReferenceExportControlV1 action={action({show:false})} busy={false} onClick={vi.fn()}/>)).toBe('');});
 it('explicit 3-page action, 44px, disabled pending and busy',()=>{
  const r=(a:HibikiHierarchyReferenceActionV1,busy=false)=>renderToStaticMarkup(<HibikiHierarchyReferenceExportControlV1 action={a} busy={busy} onClick={async()=>{}}/>);
  expect(r(action())).toContain('disabled=""');expect(r(action({checking:true}))).toContain('原本照合中');
  const ready=r(action({ready:true}));expect(ready).toContain('整理参考図ZIP（3枚・試験）');expect(ready).toContain('本図＋続き表2枚・SVG参考・施工／申請未認証');expect(ready).toContain('min-height:44px');expect(ready).not.toContain('disabled=""');
  expect(r(action({ready:true}),true)).toContain('aria-busy="true"');expect(r(action({ready:true}),true)).toContain('disabled=""');
 });
});
