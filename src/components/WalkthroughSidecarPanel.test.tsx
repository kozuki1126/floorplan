import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {validateWalkthroughPlanV1,type WalkthroughPlanV1} from '../lib/walkthroughPlanV1';
import {emptyWalkthroughSidecarSession,type WalkthroughSidecarRecord,type WalkthroughSidecarScope} from '../lib/walkthroughSidecarSessionV1';
import {WalkthroughShotInspector} from './WalkthroughShotInspector';
import {WalkthroughSidecarPanel} from './WalkthroughSidecarPanel';

const owner={projectId:'project-a',replacementEpoch:1};
const scope:WalkthroughSidecarScope={viewMode:'three',committedTemplate:'presentation',rightTab:'view',panelAvailable:true,topologyPending:false,appDialogOpen:false,tenantConceptActive:false,pendingThreeExports:0};
const recipe:WalkthroughPlanV1={
 app:'floorplan-walkthrough-plan',version:1,id:'plan-a',title:'参照カフェ・映像計画',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',
 source:{projectId:'project-a',documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',sha256:'a'.repeat(64)},aspect:{width:16,height:9},frameRate:24,
 shots:[
  {id:'outside',title:'外観',levelId:'l1',domain:'exterior',durationSeconds:5,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},
   position:{interpolation:'smoothstep',keys:[{timeSeconds:0,xMm:1,yMm:15000},{timeSeconds:5,xMm:2,yMm:13000}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:100,yMm:10000,flMm:1450},{timeSeconds:5,xMm:200,yMm:10000,flMm:1450}]}}},
  {id:'inside',title:'内観',levelId:'l1',domain:'interior',durationSeconds:8,transition:{kind:'hard-cut',reason:'closed-door-reference',openingId:'door-a'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},
   position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:10,yMm:9000},{timeSeconds:8,xMm:10,yMm:5000}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:100,yMm:0,flMm:1450},{timeSeconds:8,xMm:100,yMm:0,flMm:1450}]}}}
 ]};
const validated=validateWalkthroughPlanV1(recipe);
if(!validated.ok)throw Error('fixture invalid');
const record:WalkthroughSidecarRecord={...validated,sourceState:'current',rendererAdmission:false};
const render=(patch:Partial<Parameters<typeof WalkthroughSidecarPanel>[0]>={})=>{
 const noop=vi.fn();const html=renderToStaticMarkup(<WalkthroughSidecarPanel scope={scope} owner={owner} session={{owner,record}} pending={false} onLoad={noop} onSave={noop} onClear={noop} {...patch}/>);
 expect(noop).not.toHaveBeenCalled();return html;
};
describe('compact explicit walkthrough reference panel',()=>{
 it('native disclosure is closed by default, concise ordered history-free timeline with explicit closed-door hard cut and no playback',()=>{
  const html=render();expect(html).toContain('data-role="walkthrough-sidecar-panel"');expect(html).toContain('data-renderer-admission="false"');expect(html).toContain('data-source-state="current"');
  expect(html).toContain('動画計画（参考）');expect(html).not.toContain('open=""');expect(html).toContain('原本一致・描画未検証');
  const visibleText=html.replace(/<!-- -->/g,'').replace(/<[^>]*>/g,'');
  expect(visibleText).toContain('13秒 · 24fps');expect(visibleText).toContain('2ショット');
  expect(visibleText).toContain('0–5秒');expect(visibleText).toContain('5–13秒');expect(html).toContain('カット・閉扉参照');
  expect(html.indexOf('data-shot-id="outside"')).toBeLessThan(html.indexOf('data-shot-id="inside"'));expect(visibleText).toContain('FL 1620mm');expect(visibleText).toContain('26mmレンズ');
  expect(html).toContain('計画を読込');expect(html).toContain('別JSON保存');expect(html).not.toMatch(/<button[^>]*>再生/);
  expect(html).not.toContain('a'.repeat(64));
 });
 it('outside committed scope returns no DOM and no private title or path',()=>{
  for(const patch of [{viewMode:'plan'},{viewMode:'split'},{committedTemplate:'work'},{committedTemplate:'coordination'},{rightTab:'other'},{panelAvailable:false},{topologyPending:true},{appDialogOpen:true},{tenantConceptActive:true},{pendingThreeExports:1}] as const){
   expect(render({scope:{...scope,...patch}})).toBe('');
  }
  expect(render({scope:{...scope,committedTemplate:'walkthrough'}})).toContain('動画計画（参考）');
 });
 it('same project replacement epoch or foreign owner cannot resurrect old plan title',()=>{
  const replaced=render({owner:{...owner,replacementEpoch:2}});expect(replaced).not.toContain(recipe.title);expect(replaced).not.toContain('data-shot-id=');expect(replaced).toContain('未読込');
  const foreign=render({owner:{projectId:'foreign',replacementEpoch:1}});expect(foreign).not.toContain(recipe.title);
 });
 it('stale valid reference remains explicitly not checked, save copy allowed; pending disables every action',()=>{
  const stale=render({session:{owner,record:{...record,sourceState:'stale',sourceIssue:'source-fingerprint-changed'}}});
  expect(stale).toContain('原本変更・再照合要');expect(stale).not.toContain('原本一致・描画未検証');expect(stale).toContain('data-source-state="stale"');
  expect(stale.match(/<button[^>]*>別JSON保存<\/button>/)?.[0]).not.toContain('disabled=""');
  const pending=render({pending:true});expect(pending).toContain('data-source-state="checking"');expect(pending).not.toContain('原本一致・描画未検証');
  expect([...pending.matchAll(/<button[^>]*>/g)].every(m=>m[0].includes('disabled=""'))).toBe(true);
  const empty=render({session:emptyWalkthroughSidecarSession(owner)});expect(empty).toContain('未読込');expect(empty.match(/<button[^>]*>別JSON保存<\/button>/)?.[0]).toContain('disabled=""');
 });
});

describe('W4a selected camera inspector',()=>{
 it('no default expanded editor or hidden input, explicit closed-door source reference remains',()=>{
  const html=render({onApplyEdit:vi.fn()});expect(html).not.toContain('data-role="walkthrough-shot-inspector"');
  expect(html).toContain('扉参照');expect(html).toContain('開閉状態未確認');expect(html).not.toContain('>外観 ／ 外観<');
 });
 it('selected basic view shows exact units, one mode-specific track selector, no playback or unintended input',()=>{
  const noop=vi.fn();const html=renderToStaticMarkup(<WalkthroughShotInspector record={record} shot={record.plan.shots[0]} blocked={false} onDraftChange={noop} onApply={noop} onFinish={noop}/>);
  expect(html).toContain('data-role="walkthrough-shot-inspector"');expect(html).toContain('目線 FL (mm)');expect(html).toContain('焦点距離 (mm)');expect(html).toContain('センサー幅 (mm)');expect(html).toContain('近クリップ (mm)');
  expect(html).toContain('aria-label="項目"');expect(html).toContain('<label class="field"><span>項目</span>');
  expect(html).toContain('<output>1620</output>');expect(html).toContain('<output>26</output>');expect(html).toContain('注視点');expect(html).not.toContain('ヨー');expect(html).not.toContain('type="text"');expect(html).not.toContain('再生');expect(noop).not.toHaveBeenCalled();
 });
});
