import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {HibikiLinkedPrimaryReferenceExportControlV3,type HibikiLinkedPrimaryReferenceActionV3} from './useHibikiLinkedPrimaryReferenceAppActionV3';
const action=(p:Partial<HibikiLinkedPrimaryReferenceActionV3>={}):HibikiLinkedPrimaryReferenceActionV3=>({show:true,ready:false,checking:false,request:async()=>({state:'hold',message:'HOLD'}),invalidate:()=>{},...p});
describe('complete reference private row SSR only',()=>{
 it('hidden source/scope does not render control',()=>{expect(renderToStaticMarkup(<HibikiLinkedPrimaryReferenceExportControlV3 action={undefined} busy={false} onClick={vi.fn()}/>)).toBe('');expect(renderToStaticMarkup(<HibikiLinkedPrimaryReferenceExportControlV3 action={action({show:false})} busy={false} onClick={vi.fn()}/>)).toBe('');});
 it('explicit 3-page action, 44px, disabled pending and busy',()=>{
  const r=(a:HibikiLinkedPrimaryReferenceActionV3,busy=false)=>renderToStaticMarkup(<HibikiLinkedPrimaryReferenceExportControlV3 action={a} busy={busy} onClick={async()=>{}}/>);
  expect(r(action())).toContain('disabled=""');expect(r(action({checking:true}))).toContain('原本照合中');
  const ready=r(action({ready:true}));expect(ready).toContain('平面図＋続き表ZIP（参考）');expect(ready).toContain('本図1枚＋続き表2枚・施工／申請未認証');expect(ready).toContain('min-height:44px');expect(ready).not.toContain('disabled=""');
  expect(r(action({ready:true}),true)).toContain('aria-busy="true"');expect(r(action({ready:true}),true)).toContain('disabled=""');
 });
});
