import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {HibikiLinkedPrimaryReferenceExportControlV4,type HibikiLinkedPrimaryReferenceActionV4} from './useHibikiLinkedPrimaryReferenceAppActionV4';
const action=(p:Partial<HibikiLinkedPrimaryReferenceActionV4>={}):HibikiLinkedPrimaryReferenceActionV4=>({show:true,ready:false,checking:false,request:async()=>({state:'hold',message:'HOLD'}),invalidate:()=>{},...p});
describe('complete reference private row SSR only',()=>{
 it('hidden source/scope does not render control',()=>{expect(renderToStaticMarkup(<HibikiLinkedPrimaryReferenceExportControlV4 action={undefined} busy={false} onClick={vi.fn()}/>)).toBe('');expect(renderToStaticMarkup(<HibikiLinkedPrimaryReferenceExportControlV4 action={action({show:false})} busy={false} onClick={vi.fn()}/>)).toBe('');});
 it('explicit 3-page action, 44px, disabled pending and busy',()=>{
  const r=(a:HibikiLinkedPrimaryReferenceActionV4,busy=false)=>renderToStaticMarkup(<HibikiLinkedPrimaryReferenceExportControlV4 action={a} busy={busy} onClick={async()=>{}}/>);
  expect(r(action())).toContain('disabled=""');expect(r(action({checking:true}))).toContain('原本照合中');
  const ready=r(action({ready:true}));expect(ready).toContain('平面図＋続き表ZIP（参考・改訂4）');expect(ready).toContain('本図1枚＋続き表2枚・表記改訂・施工／申請未認証');expect(ready).toContain('min-height:44px');expect(ready).not.toContain('disabled=""');
  expect(r(action({ready:true}),true)).toContain('aria-busy="true"');expect(r(action({ready:true}),true)).toContain('disabled=""');
 });
});
