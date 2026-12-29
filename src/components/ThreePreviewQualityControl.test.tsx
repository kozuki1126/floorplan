import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {ThreePreviewQualityControl} from './ThreePreviewQualityControl';
const base={interactionMode:'viewing' as const,effectiveLod:'fast' as const,rendererClass:'hardware' as const,fixtureCount:10,detailedLodMaximum:80,phase:'ready' as const,onToggle:vi.fn()};
const html=(overrides:Partial<Parameters<typeof ThreePreviewQualityControl>[0]>={})=>renderToStaticMarkup(<ThreePreviewQualityControl {...base} {...overrides}/>);
const button=(s:string)=>s.match(/<button[^>]*>[\s\S]*?<\/button>/)?.[0]??'';
describe('3D screen preview quality control',()=>{
 it('light and detailed policy states are legible without the duplicate layers icon, with an accessible screen-only scope',()=>{
  for(const [lod,text,pressed]of [['fast','軽量設定','false'],['detailed','詳細設定','true']]as const){
   const s=html({effectiveLod:lod});const b=button(s);
   expect(b).toContain('aria-label="3D描画品質"');expect(b).toContain('aria-pressed="'+pressed+'"');expect(b).toContain('aria-busy="false"');expect(b).not.toContain('disabled=""');
   expect(b).toContain('min-width:44px;min-height:44px');expect(b).toContain('>画面</span>');expect(b).toContain('>'+text+'</strong>');expect(b).not.toContain('<svg');
   const id=b.match(/aria-describedby="([^"]+)"/)?.[1];expect(id).toBeTruthy();expect(s).toContain('id="'+id+'" class="sr-only"');expect(s).toContain('画面プレビューのみ。CG・動画出力のレンダリング品質とは別です。');
  }
  expect(base.onToggle).not.toHaveBeenCalled();
 });
 it('edit, software and fixture threshold preserve the original disabled gate, precedence and accessible reason',()=>{
  const cases=[
   [{interactionMode:'editing' as const,rendererClass:'software' as const,fixtureCount:90},'editing','軽量固定','編集モードは操作性能を優先'],
   [{rendererClass:'software' as const,fixtureCount:90},'software','軽量・環境','この描画環境では高品質を安全に準備できない'],
   [{fixtureCount:81},'fixture-count','自動軽量','什器81件のため軽量3D表示へ自動切替']
  ]as const;
  for(const [patch,reason,text,full]of cases){
   const s=html(patch),b=button(s);expect(b).toContain('data-preview-quality-restriction="'+reason+'"');expect(b).toContain('disabled=""');expect(b).toContain('aria-disabled="true"');expect(b).toContain('>'+text+'</strong>');expect(s).toContain(full);
  }
  expect(button(html({fixtureCount:80}))).not.toContain('disabled=""');
  expect(button(html({rendererClass:'unknown'}))).not.toContain('disabled=""');
  expect(button(html({interactionMode:'editing'}))).toContain('aria-label="3D描画品質、編集モードは軽量描画固定"');
 });
 it('pending and retained states never label a new detailed frame as confirmed; policy target pressed state is retained',()=>{
  const pending=html({effectiveLod:'detailed',phase:'switching'}),retained=html({effectiveLod:'detailed',phase:'retained'});
  expect(button(pending)).toContain('aria-pressed="true"');expect(button(pending)).toContain('aria-busy="true"');expect(button(pending)).toContain('>切替中</strong>');expect(button(pending)).not.toContain('>詳細設定</strong>');expect(pending).toContain('新しい描画は未確定です');
  expect(button(retained)).toContain('aria-pressed="true"');expect(button(retained)).toContain('aria-busy="false"');expect(button(retained)).toContain('>前回保持</strong>');expect(button(retained)).not.toContain('>詳細設定</strong>');expect(retained).toContain('前回表示を保持しています');
  expect(button(html({rendererClass:'software',effectiveLod:'detailed'}))).toContain('>状態未確認</strong>');
 });
 it('mobile-visible DOM placement keeps original desktop order and exact policy toggle; no new renderer action',()=>{
  const s=readFileSync(new URL('./ThreePreview.tsx',import.meta.url),'utf8');
  expect(s.match(/<ThreePreviewQualityControl\b/g)).toHaveLength(1);
  const i=s.indexOf('<ThreePreviewQualityControl'),before=s.slice(i-170,i),after=s.slice(i,i+500);
  expect(before).toContain('</div>');expect(before).toContain('tool-separator');
  expect(after).toContain('onToggle={()=>setRenderLod((lod) => (lod === \'detailed\' ? \'fast\' : \'detailed\'))}');
  expect(after).toContain('phase={qualitySwitchPhase}');
  expect(s).toContain('aria-controls={`${mobileToolsId}-camera ${mobileToolsId}-focus ${mobileToolsId}-extra`}');
  expect(s).toContain('data-quality-switch-feedback="pending"');expect(s).toContain('data-quality-retained-notice="true"');expect(s).toContain('<ThreeQualityFallbackStatus');
  expect(s).toContain('data-direct-ceiling-unconfirmed-count');
 });
});
