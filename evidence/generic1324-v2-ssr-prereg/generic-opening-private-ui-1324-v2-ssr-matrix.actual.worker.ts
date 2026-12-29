import {it,expect} from 'vitest';
import {createElement,type ComponentProps} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {ExportPanel} from '../src/components/ExportPanel';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import type {FloorplanDocument} from '../src/types';

const H=(b:string|Buffer)=>createHash('sha256').update(b).digest('hex');
const ROOT=process.cwd(),PREFIX='/tmp/generic-opening-private-ui-1324-v2-ssr-matrix';
const ACTION='/tmp/generic-opening-private-ui-1324-v2-action-actual';
const NORMAL=[1324,'fcf815181141e38456977f6447189da11d4faa4d17518cd6e6890566d5c68b13'] as const;
const INJECTED=[1324,'258d7a62506b4ad8b3291104b8ac10efa782547b2954d790db876973ddd8ed60'] as const;
const NATIVE=[
 {id:'atelier',sha:'5c6d4daaa093f00e7c828c2ec226478bee110c34c1c6ae1378e395db4c8b0e87',revision:'2026-12-29T06:51:26.086Z',projectId:'fiction-atelier-facility-reference-v1',rows:4},
 {id:'mugi',sha:'ba394ba7e96606b87bd631c103deaadec1c5f1934d8c2b0461370966bdc1272b',revision:'2026-12-29T06:51:27.353Z',projectId:'fictional-bakery-mugi-20261227',rows:6},
] as const;
const PIN={action:'0528e9bbc262c01d32c7f33a0fddc6841add4d40ab0f413dfc50185b5412637b',transform:'dfa6722e45e79ff1bb373afac6127a888cce5066584192a67d96542ce0a55b5d',legacyApp:'cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601',legacyPanel:'19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd',injectedApp:'fd63be12fe8d9146ffea28c4fbd1021427d7514d04963c1c02baea7cf9a4a53d',injectedPanel:'8e31857b9f6133dcff2907327b9e3fa6ffa48feca1448c495f425d4620c1416c',floorPilot:'92cb7fb12896b800a9b58b4947e500b562e0339512bd64a0d20cdbd7d56e7bbc'};
const FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE'];
const marker='data-role="generic-opening-detail-private-download"';
const keys=['genericOpeningRequestConsent','genericOpeningScopeAllowed','genericOpeningLaunchAllowed','genericOpeningCaptureOwner'] as const;
const LABEL='建具位置参照図（SVG）';
const pin=(p:string,h:string)=>{const b=readFileSync(p);expect(H(b),p).toBe(h);return b;};
function inventory(){
 const files:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);files.push(f);}}};
 walk(join(ROOT,'src'));return [files.length,H(files.sort().map(f=>{const b=readFileSync(f);return relative(ROOT,f)+'\0'+b.length+'\0'+H(b)+'\n';}).join(''))];
}
const rawMeta=(s:string)=>({bytes:Buffer.byteLength(s),sha256:H(s)});
const occurrence=(s:string,n:string)=>s.split(n).length-1;
function splitPrivate(s:string){
 const blocks=[...s.matchAll(/<div data-role="generic-opening-detail-private-download"[^>]*>[\s\S]*?<\/div>/g)];
 if(blocks.length!==1||blocks[0]!.index===undefined)throw Error('expected exactly one complete private control wrapper');
 const m=blocks[0]!,i=m.index!;return {privateHtml:m[0],ordinary:s.slice(0,i)+s.slice(i+m[0].length)};
}
type Mode='A0'|'B'|'A1';
type Scenario={id:string;doc:FloorplanDocument;level:string;readOnly:boolean;cg:boolean;eligible:boolean;rows:number;inputSHA:string;docSHA:string};
type MarkupRecord={scenario:string;variant:string;pass:boolean;markerCount:number;bytes:number;sha256:string;ordinaryCompared:boolean;ordinaryExact?:boolean;ordinarySHA?:string;privateSHA?:string;disabled?:boolean;file?:string;baselineAlias?:string;gates?:Record<string,boolean>;failure?:string};

it('exact actual SSR matrix across untransformed and physically injected ExportPanel; no UI event',()=>{
 const mode=process.env.FP_GENERIC_SSR_MODE as Mode;
 expect(['A0','B','A1']).toContain(mode);const injected=mode==='B';
 const expected=injected?INJECTED:NORMAL,out=PREFIX+'-'+mode;
 expect(process.env.FP_GENERIC_SSR_OUT).toBe(out);expect(existsSync(out)).toBe(false);
 for(const f of FLAGS)expect(process.env[f]).toBeUndefined(); // physical injection only, never trigger a second transform
 expect(inventory()).toEqual(expected);
 pin(join(ROOT,'src/App.tsx'),injected?PIN.injectedApp:PIN.legacyApp);
 pin(join(ROOT,'src/components/ExportPanel.tsx'),injected?PIN.injectedPanel:PIN.legacyPanel);
 pin(join(ROOT,'src/AppFloorPointPilot.tsx'),PIN.floorPilot);
 const tr=JSON.parse(pin('/tmp/generic-opening-private-ui-1324-v2-private-transform.json',PIN.transform).toString());expect(tr.terminal).toBe('PRIVATE_TRANSFORM_EXACT_TWO_PATHS_ONLY');expect(tr.injectedSource).toEqual(INJECTED);expect(tr.sourceBefore).toEqual(NORMAL);
 const action=JSON.parse(pin(join(ACTION,'receipt.json'),PIN.action).toString());expect(action.terminal).toBe('GENERIC_PRIVATE_UI_1324_V2_CURRENT_ACTION_RAW_PASS_ONLY');expect(action.source).toEqual(NORMAL);expect(action.cases.length).toBe(2);
 const scenarios:Scenario[]=[];
 for(const c of NATIVE){
  const entry=action.cases.find((x:{case:string})=>x.case===c.id);expect(entry.pass).toBe(true);expect(entry.currentCanonicalSHA).toBe(c.sha);expect(entry.currentRevision).toBe(c.revision);
  const raw=pin(join(ACTION,c.id,'current-canonical.json'),c.sha).toString(),doc=JSON.parse(raw) as FloorplanDocument;
  const cap=captureCanonicalDocument(doc);expect(cap?.canonicalText).toBe(raw);expect(doc.project.id).toBe(c.projectId);expect(doc.updatedAt).toBe(c.revision);expect(doc.openings.length).toBe(c.rows);
  const add=(variant:string,d:FloorplanDocument,level:string,readOnly:boolean,cg:boolean,eligible:boolean)=>{
   const current=captureCanonicalDocument(d);expect(current).not.toBeNull();
   scenarios.push({id:c.id+'-'+variant,doc:d,level,readOnly,cg,eligible,rows:c.rows,inputSHA:c.sha,docSHA:H(current!.canonicalText)});
  };
  add('edit',doc,'level_ground',false,false,true);add('view-cg',doc,'level_ground',true,true,true);
  if(c.id==='atelier')add('wrong-level',doc,'ssr_other',false,false,false);
  else add('unknown-project',{...doc,project:{...doc.project,id:'fiction-ssr-unqualified'}},'level_ground',false,false,false);
 }
 expect(scenarios.map(x=>x.id)).toEqual(['atelier-edit','atelier-view-cg','atelier-wrong-level','mugi-edit','mugi-view-cg','mugi-unknown-project']);
 mkdirSync(out);const records:MarkupRecord[]=[];let ordinaryCalls=0,consentCalls=0,captureCalls=0;
 const unexpected=()=>{ordinaryCalls++;throw Error('SSR invoked an ordinary callback')};
 const requestConsent=()=>{consentCalls++;throw Error('SSR must not invoke consent')};
 const captureOwner=()=>{captureCalls++;throw Error('SSR must not capture owner')};
 const bindings=(scope:boolean,launch:boolean):Record<string,unknown>=>({[keys[0]]:requestConsent,[keys[1]]:scope,[keys[2]]:launch,[keys[3]]:captureOwner});
 const wanted=injected?128:6;
 if(mode==='A1'){const br=JSON.parse(readFileSync(join(PREFIX+'-B','receipt.json'),'utf8'));expect(br.source).toEqual(INJECTED);expect(br.actionReceiptSHA).toBe(PIN.action);expect(['GENERIC_1324_V2_SSR_B_PASS_ONLY','GENERIC_1324_V2_SSR_B_HOLD']).toContain(br.terminal);}
 let ok=false;
 const writeReceipt=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:ok?'GENERIC_1324_V2_SSR_'+mode+'_PASS_ONLY':'GENERIC_1324_V2_SSR_'+mode+'_HOLD',mode,source:expected,actualRenderToStaticMarkup:true,actionReceiptSHA:PIN.action,transformReceiptSHA:PIN.transform,baselineMode:'A0',scenarioInputs:scenarios.map(({id,level,readOnly,cg,eligible,rows,inputSHA,docSHA})=>({id,level,readOnly,cg,eligible,rows,inputSHA,docSHA})),expectedRecords:wanted,records,ordinaryCalls,consentCalls,captureCalls,actualBrowser:false,uiEventActual:false,ownerGateActual:false,consentGateActual:false,realDownload:false,physicalAdmission:false,publicActivation:false,adoption:false},null,2)+'\n');
 function render(s:Scenario,ext:Record<string,unknown>){
  const p={document:s.doc,activeLevelId:s.level,readOnly:s.readOnly,validation:{score:100,issues:[]},requestGlb:unexpected,requestThreePng:unexpected,onImport:unexpected,...(s.cg?{requestCgGlb:unexpected}:{}),...ext};
  const html=renderToStaticMarkup(createElement(ExportPanel,p as unknown as ComponentProps<typeof ExportPanel>),{identifierPrefix:'generic-1324-v2-ssr-'});
  expect(H(captureCanonicalDocument(s.doc)!.canonicalText)).toBe(s.docSHA);
  return html;
 }
 function save(name:string,html:string){const file=name+'.html';writeFileSync(join(out,file),html,{flag:'wx'});return file;}
 function baseline(s:Scenario,html?:string){
  if(mode==='A0')return undefined;
  const a0=PREFIX+'-A0',r=JSON.parse(readFileSync(join(a0,'receipt.json'),'utf8'));
  expect(r.terminal).toBe('GENERIC_1324_V2_SSR_A0_PASS_ONLY');expect(r.source).toEqual(NORMAL);expect(r.actionReceiptSHA).toBe(PIN.action);expect(r.expectedRecords).toBe(6);expect(r.records.length).toBe(6);
  const entry=r.records.find((x:MarkupRecord)=>x.scenario===s.id&&x.variant==='legacy');expect(entry.pass).toBe(true);expect(entry.markerCount).toBe(0);
  expect(r.scenarioInputs.find((x:{id:string})=>x.id===s.id).docSHA).toBe(s.docSHA);
  const b=pin(join(a0,entry.file),entry.sha256).toString();expect(Buffer.byteLength(b)).toBe(entry.bytes);
  if(html!==undefined)expect(html).toBe(b);return b;
 }
 function run(s:Scenario,variant:string,ext:Record<string,unknown>,wantMarker:boolean,wantDisabled:boolean){
  const record:MarkupRecord={scenario:s.id,variant,pass:false,markerCount:0,bytes:0,sha256:'',ordinaryCompared:false};
  records.push(record);
  let html:string|undefined;
  try{
   html=render(s,ext);Object.assign(record,rawMeta(html));record.markerCount=occurrence(html,marker);
   if(mode!=='B')record.file=save(s.id+'-'+variant,html);
   const ordinary=wantMarker?splitPrivate(html).ordinary:html;
   const a0=baseline(s);
   record.ordinaryCompared=a0!==undefined;record.ordinarySHA=H(ordinary);record.ordinaryExact=a0===undefined?undefined:ordinary===a0;
   const gates:Record<string,boolean>={markerExact:record.markerCount===(wantMarker?1:0),ordinaryExact:record.ordinaryExact!==false,ordinaryLabels:['JSON','SVG図面','DXF','GLB 3Dモデル','ZIP一括'].every(x=>ordinary.includes(x)),callbackInvocationsZero:ordinaryCalls===0&&consentCalls===0&&captureCalls===0};
   if(wantMarker){
    const x=splitPrivate(html),b=x.privateHtml.match(/<button\b[^>]*>[\s\S]*?<\/button>/g),small=x.privateHtml.match(/<small id="([^"]+)">([^<]+)<\/small>/);
    gates.singleButton=b?.length===1;gates.buttonLabel=!!b?.[0]?.includes(LABEL);gates.buttonHeight=!!b?.[0]?.includes('min-height:44px');gates.dialog=!!b?.[0]?.includes('aria-haspopup="dialog"');
    gates.semanticDisabled=!!b?.[0]&&/\bdisabled=""/.test(b[0])===wantDisabled;gates.notBusy=!!b?.[0]?.includes('aria-busy="false"');gates.warning=!!small&&small[2]===`現在階・登録${s.rows}件／単独参考・施工・申請不可`;gates.warningRelation=!!small&&!!b?.[0]?.includes(`aria-describedby="${small[1]}"`);
    record.privateSHA=H(x.privateHtml);record.disabled=wantDisabled;record.file=save(s.id+'-'+variant,html);
   }else if(injected&&record.ordinaryExact)record.baselineAlias=s.id+'-legacy.html';
   record.gates=gates;expect(Object.entries(gates).filter(([,v])=>!v),s.id+' '+variant).toEqual([]);
   record.pass=true;
  }catch(e){record.failure=String(e);if(html!==undefined&&!record.file)record.file=save(s.id+'-'+variant+'-HOLD',html);}
  finally{writeReceipt();}
 }
 try{
  for(const s of scenarios){
   if(!injected){run(s,'legacy',{},false,false);continue;}
   if(!s.eligible){run(s,'mask-00',{},false,false);run(s,'full-ineligible',bindings(true,true),false,false);continue;}
   const full=bindings(true,true);
   for(let mask=0;mask<16;mask++)run(s,'mask-'+String(mask).padStart(2,'0'),Object.fromEntries(keys.filter((_,i)=>(mask&(1<<i))!==0).map(k=>[k,full[k]])),mask===15,false);
   for(let i=0;i<4;i++)for(const [kind,v]of [['null',null],['string','1'],['number',1]] as const)run(s,'invalid-'+String(i)+'-'+kind,{...full,[keys[i]!]:v},false,false);
   for(const [scope,launch]of [[false,false],[false,true],[true,false]] as const)run(s,`full-scope-${Number(scope)}-launch-${Number(launch)}`,bindings(scope,launch),true,true);
  }
  expect(records.length).toBe(wanted);expect(records.every(x=>x.pass)).toBe(true);for(const s of scenarios)expect(H(captureCanonicalDocument(s.doc)!.canonicalText)).toBe(s.docSHA);expect(inventory()).toEqual(expected);
  expect([ordinaryCalls,consentCalls,captureCalls]).toEqual([0,0,0]);ok=true;
 }finally{writeReceipt();}
},120000);
