import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {HibikiFullNativePdfExportControlV2,type HibikiFullNativePdfActionV2} from './useHibikiFullNativePdfAppActionV2';
const action=(p:Partial<HibikiFullNativePdfActionV2>={}):HibikiFullNativePdfActionV2=>({show:true,ready:false,checking:false,request:async()=>({state:'hold',message:'HOLD'}),invalidate:()=>{},...p});
describe('complete reference private row SSR only',()=>{
 it('hidden source/scope does not render control',()=>{expect(renderToStaticMarkup(<HibikiFullNativePdfExportControlV2 action={undefined} busy={false} onClick={vi.fn()}/>)).toBe('');expect(renderToStaticMarkup(<HibikiFullNativePdfExportControlV2 action={action({show:false})} busy={false} onClick={vi.fn()}/>)).toBe('');});
 it('explicit 3-page action, 44px, disabled pending and busy',()=>{
  const r=(a:HibikiFullNativePdfActionV2,busy=false)=>renderToStaticMarkup(<HibikiFullNativePdfExportControlV2 action={a} busy={busy} onClick={async()=>{}}/>);
  expect(r(action())).toContain('disabled=""');expect(r(action({checking:true}))).toContain('原本照合中');
  const ready=r(action({ready:true}));expect(ready).toContain('本図・続き表PDF3枚 ZIP（参考）');expect(ready).toContain('本図1:100・続き表NTS・施工未認証');expect(ready).toContain('min-height:44px');expect(ready).not.toContain('disabled=""');
  expect(r(action({ready:true}),true)).toContain('aria-busy="true"');expect(r(action({ready:true}),true)).toContain('disabled=""');
 });
});
