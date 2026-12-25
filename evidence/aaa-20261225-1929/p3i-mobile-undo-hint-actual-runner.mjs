"""P3i mobile success-only Undo explanation A/B, preserve P3h focus and P3g save QA.
Synthetic reference-only inputs; existing M24 fixture geometry unchanged.
Usage: python p3e-actual.py DIST [OUTPUT_DIR]
FLOORPLAN_QA_WIDTHS=1440,390,320 optionally subset. No WebGL, private app APIs,
or physical service save/installation. Public import/export/dialog/draft controls only.
"""
from pathlib import Path
from functools import partial
import json,sys,re,hashlib,http.server,socketserver,threading,os,copy
from playwright.sync_api import sync_playwright
dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/p3i-undo-hint-m4-p3h-actual').resolve();out.mkdir(parents=True,exist_ok=True)
standalone=Path(os.environ.get('P3E_STANDALONE','/tmp/tenant-context-m1-ui-scratch/matching-fixtures/inline-standalone.json'))
existing=Path(os.environ.get('P3E_EXISTING','/workspace/scratch/ccdb7c42ce26/m24-concept-proof/inline.json'))
assert standalone.is_file() and existing.is_file()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(n,d):p=out/n;p.write_text(json.dumps(d,ensure_ascii=False,indent=2));return p
base=json.loads(existing.read_text());saved_fixtures=copy.deepcopy(base['fixtures'])
ctx=base['project']['tenantContext'];l=base['levels'][0];project=base['project']['id']
# Synthetic existing coordination targets added only to QA input. No fixture,
# footprint, facade, frontage, or other plan change after import.
wallA={'id':'qa-wall-a','name':'合成壁A・参考','levelId':l['id'],'start':{'x':0,'y':0},'end':{'x':8,'y':0},'thickness':.12,'height':2.8,'baseOffset':0,'phase':'new','locked':False}
wallB={'id':'qa-wall-b','name':'合成壁B・参考','levelId':l['id'],'start':{'x':8,'y':0},'end':{'x':8,'y':12},'thickness':.12,'height':2.8,'baseOffset':0,'phase':'new','locked':False}
opening={'id':'qa-opening-a','name':'合成既存窓・設備穴ではない','kind':'window','hostWallId':wallA['id'],'offset':3,'width':.8,'height':1,'sillHeight':1,'handing':'left','operation':'fixed','locked':False}
assert not base['walls'] and not base['openings'];base['walls']=[wallA,wallB];base['openings']=[opening]
assert base['fixtures']==saved_fixtures
base['project'].pop('tenantServiceReferenceLinksV1',None);base['project'].pop('tenantAirReturnHandoffReferencesV1',None)
facility=write('facility-unset-input.json',base)
meta=copy.deepcopy(base);p=meta['project'];ctx=p['tenantContext'];ref={'state':'reference','label':'合成取り合い資料・外部承認なし'}
unknown={'state':'unknown'}
def ev(e):return ['unknown'] if e['state']=='unknown' else ['reference',e['label'],e.get('documentRef'),e.get('recordedOn')]
def wallkey(w):return [w['id'],w['levelId'],w['start']['x'],w['start']['y'],w['end']['x'],w['end']['y'],w['thickness'],w['height'],w['baseOffset'],w['phase']]
def link(id,handoff,owner,w,stale=False):
 h=next(h for h in ctx['utilityHandoffs'] if h['id']==handoff)
 t={'kind':'wall-location-reference','wallId':w['id'],'owner':'tenant','evidence':ref}
 r={'schemaVersion':1,'id':id,'projectId':project,'tenantId':ctx['id'],'levelId':l['id'],'evidence':ref,'fingerprint':None,'source':{'kind':'utility-handoff','handoffId':h['id'],'utilityKind':h['kind'],'owner':owner},'target':t}
 loc=h['location'];sourcekey=['utility-handoff',h['id'],h['name'],h['kind'],None if loc is None else [loc['x'],loc['y'],loc['flM']],ev(h['evidence']),owner]
 # P3a canonical identity snapshot, no fabricated physical certification.
 r['fingerprint']='synthetic-old-snapshot' if stale else json.dumps([id,project,ctx['id'],l['id'],l['elevation'],l['height'],ev(ctx['evidence']),sourcekey,[t['kind'],wallkey(w)],t['owner'],ev(t['evidence']),ev(r['evidence'])],ensure_ascii=False,separators=(',',':'))
 return r
p['tenantServiceReferenceLinksV1']=[
 link('qa-link-known','inline-power','landlord',wallB),
 link('qa-link-unknown','inline-water','unknown',wallA),
 link('qa-link-stale','inline-power','landlord',{**wallA,'id':'retired-wall'},True)]
p['tenantAirReturnHandoffReferencesV1']=[
 {'schemaVersion':1,'id':'qa-return-current','tenantId':ctx['id'],'levelId':l['id'],'kind':'general-air-return','location':{'x':-.0001,'y':8.0001,'flM':2.5001},'owner':'shared','evidence':ref},
 {'schemaVersion':1,'id':'qa-return-outside','tenantId':'retired-tenant','levelId':'retired-level','kind':'general-air-return','location':None,'owner':'unknown','evidence':unknown}]
assert meta['fixtures']==saved_fixtures
metadata=write('facility-metadata-input.json',meta)
bad=copy.deepcopy(meta);bad['project']['tenantServiceReferenceLinksV1'].append({**bad['project']['tenantServiceReferenceLinksV1'][0],'id':'qa-duplicate-pair'})
invalid=write('facility-invalid-input.json',bad)
orphan=copy.deepcopy(meta);orphan['project'].pop('tenantContext');orphaned=write('facility-orphan-input.json',orphan)
focus_mode=os.environ.get('P3H_FOCUS_MODE','candidate');assert focus_mode in ('baseline','candidate')
report={'focusMode':focus_mode,'scope':'P3e 合成資料・設備取合い参考のみ。設備穴・接続・容量・施工・法令・貸主承認なし。実機能なし、2D公開UIのみ。','buildSha':sha(dist/'index.html'),'inputHashes':{n:sha(f) for n,f in [('standalone',standalone),('existing',existing),('facilityUnset',facility),('metadata',metadata),('invalid',invalid),('orphaned',orphaned)]},'cases':[]}
srv=socketserver.TCPServer(('127.0.0.1',0),partial(http.server.SimpleHTTPRequestHandler,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
def canon(p,strip=False):
 d=json.loads(p.read_text());d.pop('updatedAt',None)
 if strip:
  d['project'].pop('tenantServiceReferenceLinksV1',None);d['project'].pop('tenantAirReturnHandoffReferencesV1',None)
 return d
def svg_canon(p):
 s=p.read_text()
 for pattern,replace in [(r'data-document-revision="[^"]+"','data-document-revision="REVISION"'),(r'&quot;revision&quot;:&quot;[^&]+&quot;','&quot;revision&quot;:&quot;REVISION&quot;'),(r'(floorplan · schema v[0-9]+ · )\d{4}/\d{2}/\d{2} \d{2}:\d{2}:\d{2} JST',r'\1REVISION')]:
  s,n=re.subn(pattern,replace,s);assert n==1,(p.name,pattern,n)
 return s
def dxf_canon(p):
 # Precisely two identified revision rows only. Keep every geometry, layer,
 # CAD unit, lineage identity and XDATA field; never remove arbitrary changes.
 s=p.read_text()
 for pat in [r'(?m)^(DRAWING_LINEAGE_V1 FIELD REVISION ENCODING UTF8HEX PART 1/1 VALUE )([0-9A-F]+)$',r'(?m)^(REVISION UTF8HEX 1/1 )([0-9A-F]+)$']:
  def replace(m):
   timestamp=bytes.fromhex(m[2]).decode();assert re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z',timestamp),timestamp
   return m[1]+'REVISION'
  s,n=re.subn(pat,replace,s);assert n==1,(p.name,pat,n)
 return s
BOUNDS="""e=>{const br=x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
 return {box:br(e),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,controls:[...e.querySelectorAll('button,select,input,summary')].filter(x=>x.getClientRects().length).map(br)};}"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('P3E_CHROMIUM','/tmp/gk-chromium/chromium'),args=['--no-sandbox','--disable-gpu','--disable-webgl'],headless=True)
 for wid,hei in [(1440,900),(390,844),(320,720)]:
  if os.environ.get('FLOORPLAN_QA_WIDTHS') and wid not in [int(x) for x in os.environ['FLOORPLAN_QA_WIDTHS'].split(',')]:continue
  p=out/str(wid);p.mkdir(exist_ok=True);c=browser.new_context(viewport={'width':wid,'height':hei},accept_downloads=True)
  pg=c.new_page();pg.set_default_timeout(12000);r={'width':wid,'errors':[],'states':{},'exports':{}};report['cases'].append(r);pg.on('pageerror',lambda e:r['errors'].append(str(e)))
  def right():
   b=pg.get_by_role('button',name='編集パネルを開く',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def close():
   d=pg.get_by_role('dialog',name='編集と検証',exact=True)
   if d.count()==1 and d.is_visible():d.get_by_role('button',name='編集パネルを閉じる',exact=True).click();return
   b=pg.get_by_role('button',name='編集パネルを閉じる',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def tab(n):right();pg.get_by_role('tab',name=n,exact=True).click()
  def load(file):
   tab('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(file));pg.get_by_role('button',name='読み込んで置き換える',exact=True).click()
   pg.locator('#right-tab-edit').click();close();pg.locator('button[data-group-value="plan"]').click()
  def download(label,name):
   tab('出力')
   with pg.expect_download(timeout=30000) as d:pg.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
   f=p/name;d.value.save_as(str(f));r['exports'][name]={'sha':sha(f),'bytes':f.stat().st_size};return f
  def json_save(n):return download('JSON プロジェクト保存',n)
  def panel():tab('表示');return pg.locator('[data-role="tenant-service-reference-panel"]')
  def open_panel(a):
   b=a.get_by_role('button',name=re.compile('^施設設備取り合い参考'))
   if b.get_attribute('aria-expanded')=='false':b.click()
   assert b.get_attribute('aria-expanded')=='true';assert '接続、空調容量、配管、設備穴、施工、法令、貸主承認は未判定' in a.inner_text()
  def snap(n,loc=None):
   if loc is not None:loc.scroll_into_view_if_needed()
   pg.wait_for_timeout(100);pg.screenshot(path=str(p/(n+'.png')))
  def bounds(a,key):
   m=a.evaluate(BOUNDS);r['states'][key]=m;assert m['box']['left']>=-1 and m['box']['right']<=wid+1 and m['scrollWidth']<=m['clientWidth']+2,(key,'overflow')
   assert all(x['height']>=43.5 and x['left']>=m['box']['left']-1 and x['right']<=m['box']['right']+1 for x in m['controls']),(key,'control dimensions')
  def select(d,n,v):d.get_by_label(n,exact=True).select_option(v)
  def fill_evidence(d,cap,label):
   select(d,cap+' 出典状態','reference');d.get_by_label(cap+' 資料名',exact=True).fill(label)
  def fill_target(d):
   select(d,'対象所有（資料参照）','tenant');fill_evidence(d,'対象資料','合成開口資料');fill_evidence(d,'取り合い資料','合成参照案・未承認')
  def start_draft(a):
   a.get_by_role('button',name='新規参照の下書き',exact=True).click()
   d=a.locator('[data-role="tenant-service-reference-draft"]');verify=d.get_by_role('button',name='参考案の一致を確認（保存なし）',exact=True)
   assert d.get_by_label('引渡し種別',exact=True).input_value()=='' and verify.is_disabled()
   assert d.get_by_role('button',name='参考記録として保存（接続未設計）',exact=True).count()==0
   return d,verify
  def rows(a):
   mapping={'qa-link-known':'reference-only','qa-link-unknown':'unknown','qa-link-stale':'stale'}
   for i,status in mapping.items():
    row=a.locator(f'[data-link-id="{i}"]');assert row.count()==1,(i,row.count());assert row.get_attribute('data-state')==status,(i,row.get_attribute('data-state'),row.inner_text())
   u=a.locator('[data-link-id="qa-link-unknown"]');detail=u.locator('[data-role="tenant-service-reference-detail"]');summary=detail.locator('summary')
   assert detail.get_attribute('open') is None and '未確認事項あり' in u.inner_text()
   compact=u.bounding_box()['height'];summary.focus();pg.keyboard.press('Enter');assert detail.get_attribute('open') is not None
   assert '引渡し位置未確認' in u.inner_text() and '引渡し所有未確認' in u.inner_text() and '容量未評価' in u.inner_text()
   expanded=u.bounding_box()['height'];assert expanded>compact;pg.keyboard.press('Space');assert detail.get_attribute('open') is None
   r['compactVsExpandedUnknownPx']={'compact':compact,'expanded':expanded,'ratio':compact/expanded}
   assert 'retired-wall' in a.locator('[data-link-id="qa-link-stale"]').inner_text()
   assert '元の参照を保持' in a.locator('[data-link-id="qa-link-stale"]').inner_text()
  try:
   pg.goto('http://127.0.0.1:'+str(srv.server_address[1]));load(standalone);assert panel().count()==0
   std=json_save('standalone.json');assert 'tenantServiceReferenceLinksV1' not in canon(std)['project'] and 'tenantAirReturnHandoffReferencesV1' not in canon(std)['project']
   load(facility);a=panel();open_panel(a);assert '記録済み参照 0 件' in a.inner_text();snap('00-absent',a)
   unset=json_save('facility-unset.json');assert 'tenantServiceReferenceLinksV1' not in canon(unset)['project'];assert 'tenantAirReturnHandoffReferencesV1' not in canon(unset)['project']
   if wid==1440:
    s0=download('SVG図面','facility-unset.svg');x0=download('DXF','facility-unset.dxf');c0=download('什器表CSV','facility-unset.csv')
   load(metadata);before=json_save('before.json');b=canon(before);assert canon(unset,True)==canon(before,True);assert b['project']['tenantServiceReferenceLinksV1']==meta['project']['tenantServiceReferenceLinksV1'];assert b['project']['tenantAirReturnHandoffReferencesV1']==meta['project']['tenantAirReturnHandoffReferencesV1']
   a=panel();open_panel(a);rows(a);bounds(a,'storedRows');snap('01-stored-known-unknown-stale',a.locator('[data-link-id="qa-link-unknown"]'))
   a.get_by_text('独立一般還気引渡し資料（2 件）',exact=True).click();air=a.locator('[data-source-id="qa-return-current"]');old=a.locator('[data-source-id="qa-return-outside"]')
   assert all(t in air.inner_text() for t in ['X -0.1 mm','Y 8000.1 mm','FL 2500.1 mm']);assert old.get_attribute('data-state')=='out-of-scope';assert '位置未確認' in old.inner_text()
   for source_card in [air,old]:
    detail=source_card.locator('[data-role="tenant-air-return-source-detail"]');summary=detail.locator('summary');assert detail.get_attribute('open') is None;summary.focus();pg.keyboard.press('Enter');assert '容量未評価' in source_card.inner_text();pg.keyboard.press('Space');assert detail.get_attribute('open') is None
   snap('02-return-reference',air);bounds(a,'returnSources')
   d,verify=start_draft(a);snap('03-blank',d)
   select(d,'引渡し種別','utility-handoff');assert d.get_by_label('引渡しID',exact=True).input_value()==''
   select(d,'引渡しID','inline-power');assert d.get_by_label('引渡し所有（資料参照）',exact=True).input_value()=='';assert d.get_by_label('対象参照種別',exact=True).input_value()==''
   select(d,'引渡し所有（資料参照）','landlord');select(d,'対象参照種別','opening-location-reference');select(d,'対象参照ID',opening['id'])
   assert d.get_by_label('対象開口のホスト壁ID',exact=True).input_value()=='';fill_target(d);assert verify.is_disabled()
   select(d,'対象開口のホスト壁ID',wallB['id']);fill_target(d);assert verify.is_enabled();verify.click()
   assert d.get_by_text(re.compile('指定ホスト不一致')).is_visible();assert d.locator('[data-role="tenant-service-reference-preview"]').count()==0 and d.get_by_role('button',name='参考記録として保存（接続未設計）',exact=True).count()==0;bounds(a,'wrongHost');snap('04-wrong-host-rejected',verify);assert a.locator('[data-role="tenant-service-mobile-undo-hint"]').count()==0
   select(d,'対象開口のホスト壁ID',wallA['id']);fill_target(d);verify.click()
   preview=d.locator('[data-role="tenant-service-reference-preview"]');assert preview.is_visible()
   assert '資料参照案の確認結果（未保存・接続未設計）' in preview.inner_text();assert '参照ID・資料一致（参考）' in preview.inner_text();assert '容量未評価' in preview.inner_text();assert d.get_by_role('button',name='参考記録として保存（接続未設計）',exact=True).is_enabled()
   bounds(a,'explicitDraft');snap('05-valid-unsaved-preview',preview)
   cancel=d.get_by_role('button',name='下書きを閉じる（保存なし）',exact=True);box=cancel.bounding_box();assert box and box['y']>=0 and box['y']+box['height']<=hei and box['height']>=43.5,('sticky cancel outside viewport',box);r['stickyCancelBox']=box
   d.get_by_label('取り合い資料 資料名',exact=True).fill('変更した合成参照');assert preview.count()==0 and d.get_by_role('button',name='参考記録として保存（接続未設計）',exact=True).count()==0
   verify.click();assert preview.is_visible()
   d.get_by_role('button',name='下書きを閉じる（保存なし）',exact=True).click();assert d.count()==0
   pg.wait_for_function("document.activeElement && document.activeElement.textContent.includes('新規参照の下書き')")
   assert a.locator('[data-role="tenant-service-reference-row"]').count()==3
   r['explicitWrongHostThenValidEditCancel']=True
   # Unknown incoming service must not become a newly recorded candidate.
   d,verify=start_draft(a);select(d,'引渡し種別','utility-handoff');select(d,'引渡しID','inline-water');select(d,'引渡し所有（資料参照）','unknown');select(d,'対象参照種別','opening-location-reference');select(d,'対象参照ID',opening['id']);select(d,'対象開口のホスト壁ID',wallA['id']);fill_target(d);verify.click()
   assert d.get_by_text(re.compile('資料・所有・位置の未確認事項')).is_visible();assert d.locator('[data-role="tenant-service-reference-preview"]').count()==0 and d.get_by_role('button',name='参考記録として保存（接続未設計）',exact=True).count()==0
   snap('06-unknown-draft-rejected',verify);assert a.locator('[data-role="tenant-service-mobile-undo-hint"]').count()==0;d.get_by_role('button',name='下書きを閉じる（保存なし）',exact=True).click()
   # Separate return source has no legacy exhaust option; no mount can be guessed.
   d,verify=start_draft(a);select(d,'引渡し種別','air-return-handoff');options=d.get_by_label('引渡しID',exact=True).locator('option').evaluate_all('es=>es.map(e=>e.value)');assert options==['','qa-return-current']
   select(d,'引渡しID','qa-return-current');targets=d.get_by_label('対象参照種別',exact=True).locator('option').evaluate_all('es=>es.map(e=>e.value)');assert targets==['','gvfr-mount-reference'];select(d,'対象参照種別','gvfr-mount-reference');assert d.get_by_label('対象参照ID',exact=True).locator('option').count()==1 and verify.is_disabled();d.get_by_role('button',name='下書きを閉じる（保存なし）',exact=True).click()
   assert canon(json_save('after-cancel.json'))==b
   def focus_keyboard_audit(d):
    # Real Tab/Shift+Tab, no auto-scroll injection. Native date input may repeat
    # the same host element while its day/month/year subfields are traversed.
    # Public DOM geometry + elementFromPoint observe the active focused control.
    inspect="""e=>{
     const all=[...e.querySelectorAll('button,input,select,summary')].filter(x=>!x.matches(':disabled')&&(x.tabIndex>=0||x.tagName==='SUMMARY'&&!x.hasAttribute('tabindex'))&&x.getClientRects().length>0);
     const a=document.activeElement,port=document.querySelector('#right-tabpanel'),sticky=e.querySelector('.tsr-draft-sticky');
     const b=x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
     const index=all.indexOf(a),s=b(sticky),v=b(port);
     if(index<0)return {count:all.length,index,active:a?.tagName,labels:all.map(x=>x.getAttribute('aria-label')||x.innerText||x.tagName),padding:getComputedStyle(port).scrollPaddingBlockStart};
     const rect=b(a),x=(rect.left+rect.right)/2,y=(rect.top+rect.bottom)/2,hit=document.elementFromPoint(x,y),isSticky=sticky.contains(a);
     const intersects=s.bottom>v.top&&s.top<v.bottom&&x>=s.left&&x<=s.right;
     const underSticky=intersects&&!isSticky&&y>=s.top&&y<=s.bottom;
     const centerInside=x>=Math.max(0,v.left)&&x<=Math.min(innerWidth,v.right)&&y>=Math.max(0,v.top)&&y<=Math.min(innerHeight,v.bottom);
     return {count:all.length,index,label:a.getAttribute('aria-label')||a.innerText||a.tagName,rect,sticky:s,port:v,centerInside,underSticky,hitActive:hit===a||a.contains(hit),hitTag:hit?.tagName,hitClass:hit?.className?.baseVal??hit?.className??'',padding:getComputedStyle(port).scrollPaddingBlockStart,isSticky};
    }"""
    d.locator('.tsr-draft-sticky h3').focus();pg.wait_for_timeout(60)
    initial=d.evaluate(inspect);count=initial['count'];assert count>=15
    traces={'forward':[],'reverse':[],'initial':initial,'firstOccludedScreens':{}}
    def record(phase,m):
     traces[phase].append(m)
     if m['index']>=0 and (not m.get('centerInside') or m.get('underSticky') or not m.get('hitActive')) and phase not in traces['firstOccludedScreens']:
      name='focus-occluded-'+phase+'.png';pg.screenshot(path=str(p/name));traces['firstOccludedScreens'][phase]=name
    def crawl(key,order,phase):
     seen=[]
     for _ in range(count*5+8):
      pg.keyboard.press(key);pg.wait_for_timeout(50);m=d.evaluate(inspect);record(phase,m)
      idx=m['index'];assert idx>=0,(phase,'focus left draft too early',m,seen)
      if not seen or idx!=seen[-1]:seen.append(idx)
      if len(seen)==len(order):break
     assert seen==order,(phase,seen,order)
    crawl('Tab',list(range(count)),'forward')
    # Last control remains focused. Traverse back to the first, counting native
    # repeated date subfields but not treating the initial last element as a new step.
    seen=[]
    for _ in range(count*5+8):
     pg.keyboard.press('Shift+Tab');pg.wait_for_timeout(50);m=d.evaluate(inspect);record('reverse',m);idx=m['index']
     assert idx>=0,('reverse focus left draft',m,seen)
     if idx==count-1 and not seen:continue
     if not seen or idx!=seen[-1]:seen.append(idx)
     if len(seen)==count-1:break
    assert seen==list(range(count-2,-1,-1)),('reverse order',seen)
    bad=[m for phase in ['forward','reverse'] for m in traces[phase] if not m.get('centerInside') or m.get('underSticky') or not m.get('hitActive')]
    traces['failedCenters']=bad;traces['pass']=not bad
    r['keyboardFocusAudit']=traces;r['focusAuditPass']=not bad
    if focus_mode=='candidate':
     assert all(m['padding']=='96px' for phase in ['forward','reverse'] for m in traces[phase]),'scroll padding scope not active'
     if bad:
      # Retain the first failing field visually: no hidden focus tolerated.
      raise AssertionError(('keyboard focused center clipped/covered',[(m.get('label'),m.get('rect'),m.get('sticky'),m.get('hitClass')) for m in bad[:6]]))
    else:r['baselineFocusHOLD']=bool(bad)
   def valid_draft(a):
    d,v=start_draft(a);select(d,'引渡し種別','utility-handoff');select(d,'引渡しID','inline-power');select(d,'引渡し所有（資料参照）','landlord');select(d,'対象参照種別','opening-location-reference');select(d,'対象参照ID',opening['id']);select(d,'対象開口のホスト壁ID',wallA['id']);fill_target(d);v.click()
    preview=d.locator('[data-role="tenant-service-reference-preview"]');preview.wait_for(state='visible')
    save=d.get_by_role('button',name='参考記録として保存（接続未設計）',exact=True);assert save.is_enabled()
    return d,preview,save
   # Public scope/lock change while a verified draft is open. No hidden state.
   a=panel();open_panel(a);d,preview,save=valid_draft(a)
   lock=pg.locator('#active-level-panel').get_by_label('ロック',exact=True);lock.check()
   assert save.is_disabled() and '参照条件が変わりました' in d.inner_text()
   assert d.locator('[data-role="tenant-service-reference-preview"]').count()==0
   snap('10-stale-lock-rejected',save);assert a.locator('[data-role="tenant-service-mobile-undo-hint"]').count()==0;lock.uncheck();assert save.is_disabled()
   d.get_by_role('button',name='下書きを閉じる（保存なし）',exact=True).click()
   assert canon(json_save('after-stale-cancel.json'))==b
   close();pg.locator('button[data-group-value="viewing"]').click()
   a=panel();open_panel(a);assert a.get_by_role('button',name='新規参照の下書き',exact=True).is_disabled()
   snap('11-readonly-rejected',a.get_by_role('button',name='新規参照の下書き',exact=True))
   close();pg.locator('button[data-group-value="editing"]').click()
   a=panel();open_panel(a);d,preview,save=valid_draft(a)
   checked_id=preview.locator('[data-role="tenant-service-reference-row"]').get_attribute('data-link-id')
   assert checked_id.startswith('service-link-');focus_keyboard_audit(d);snap('12-before-explicit-save',save);bounds(a,'beforeSave')
   # Same actual DOM button activated twice in one event turn (not private app
   # state). Observe disabled/busy/removal; second activation must never append.
   trace=save.evaluate("""async e=>{
    const draft=e.closest('[data-role="tenant-service-reference-draft"]'),states=[];
    const observe=()=>states.push({disabled:e.disabled,connected:e.isConnected,busy:draft.getAttribute('aria-busy')});
    const observer=new MutationObserver(observe);observer.observe(e,{attributes:true,attributeFilter:['disabled']});observer.observe(draft,{attributes:true,attributeFilter:['aria-busy']});
    const rect=e.getBoundingClientRect(),hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    observe();e.click();observe();e.click();observe();await new Promise(r=>setTimeout(r,100));observe();observer.disconnect();
    return {states,centerVisible:hit===e||e.contains(hit)};
   }""")
   r['explicitSaveDoubleActivation']=trace;assert trace['centerVisible'];assert any(x['disabled'] or x['busy']=='true' or not x['connected'] for x in trace['states'])
   d.wait_for(state='hidden');a.get_by_text('参考記録を保存しました（接続未設計）。元に戻すで取り消せます。',exact=True).wait_for(state='visible')
   hint=a.locator('[data-role="tenant-service-mobile-undo-hint"]');assert hint.count()==1 and hint.is_visible()==(wid<=1024)
   assert hint.evaluate("e=>e.tabIndex<0&&e.querySelectorAll('a,button,input,select,summary,[tabindex]').length===0"),'hint must be explanatory, not an added keyboard action'
   if wid<=1024:
    assert '編集パネルを閉じ' in hint.inner_text() and '画面上部の「元に戻す」' in hint.inner_text();snap('13b-mobile-undo-guidance',hint)
   r['mobileUndoHintVisibility']=hint.is_visible()
   assert a.locator(f'[data-link-id="{checked_id}"]').count()==1
   assert a.locator('[data-role="tenant-service-reference-row"]').count()==4
   pg.wait_for_function("document.activeElement && document.activeElement.textContent.trim()==='新規参照の下書き'")
   snap('13-saved-reference',a.locator(f'[data-link-id="{checked_id}"]'))
   saved=json_save('saved.json');saved_doc=canon(saved);links=saved_doc['project']['tenantServiceReferenceLinksV1']
   assert len(links)==4 and links[:3]==b['project']['tenantServiceReferenceLinksV1'] and links[-1]['id']==checked_id and links[-1]['fingerprint']
   assert links[-1]['source']['handoffId']=='inline-power' and links[-1]['target']['openingId']==opening['id'] and links[-1]['target']['hostWallId']==wallA['id']
   assert saved_doc['project']['tenantAirReturnHandoffReferencesV1']==b['project']['tenantAirReturnHandoffReferencesV1']
   assert canon(saved,True)==canon(before,True)
   def history(button,key):
    # Mobile output drawer is modal; close it with the public control before invoking history.
    close()
    hb=pg.get_by_role('button',name=button,exact=True)
    if hb.count()==1 and hb.is_visible():assert hb.is_enabled();hb.click()
    else:close();pg.locator('.editor2d-svg').focus();pg.keyboard.press(key)
    pg.wait_for_timeout(150)
   history('元に戻す','Control+z');assert canon(json_save('undo.json'))==b
   history('やり直す','Control+y');assert canon(json_save('redo.json'))==saved_doc
   r['oneUndoRedoExact']=True
   # Explicit exported JSON reimport must preserve record ID and fingerprint.
   load(saved);assert canon(json_save('reimported.json'))==saved_doc
   # Structural invalid import must be rejected before replacement confirmation.
   tab('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(invalid))
   err=pg.get_by_role('alert').filter(has_text='読み込みに失敗');err.wait_for(state='visible');assert '対応していない形式です' in err.inner_text();assert pg.get_by_role('button',name='読み込んで置き換える',exact=True).count()==0
   snap('07-invalid-import-preserved',err);after=json_save('after-invalid.json');assert canon(after)==saved_doc
   if wid==1440:
    s1=download('SVG図面','after.svg');x1=download('DXF','after.dxf');c1=download('什器表CSV','after.csv')
    assert svg_canon(s0)==svg_canon(s1);assert dxf_canon(x0)==dxf_canon(x1);assert c0.read_bytes()==c1.read_bytes()
    r['normalExportsExactExceptDeclaredRevisionFields']=True
   # Public UI-triggered autosave/hydration. No localStorage inspection/injection.
   pg.wait_for_timeout(1300);pg.reload(wait_until='domcontentloaded');pg.locator('button[data-group-value="plan"]').click();a=panel();open_panel(a);rows(a)
   assert a.locator('[data-role="tenant-service-reference-draft"]').count()==0;assert canon(json_save('hydrated.json'))==saved_doc
   a=panel();open_panel(a);assert a.locator(f'[data-link-id="{checked_id}"]').count()==1 and a.locator('[data-role="tenant-service-mobile-undo-hint"]').count()==0
   r['hydrationAndInvalidImportRetained']=True;snap('08-hydrated',None)
   if wid==1440:
    load(orphaned);a=panel();open_panel(a)
    assert '施設区画情報なし（元記録を保持' in a.inner_text();assert a.get_by_role('button',name='新規参照の下書き',exact=True).is_disabled()
    assert a.locator('[data-state="not-applicable"][data-role="tenant-service-reference-row"]').count()==3
    assert a.locator('[data-link-id="qa-link-stale"]').inner_text().count('retired-wall')==1
    snap('09-orphaned-readonly',a.locator('[data-link-id="qa-link-stale"]'))
    orphan_saved=json_save('orphaned.json');od=canon(orphan_saved);assert 'tenantContext' not in od['project'];assert od['project']['tenantServiceReferenceLinksV1']==meta['project']['tenantServiceReferenceLinksV1']
   prior=Path(os.environ.get('P3I_BASELINE_320','/tmp/p3h-focus-vt-actual') if wid==320 else os.environ.get('P3I_BASELINE_REMAINING','/tmp/p3h-focus-vt-actual-remaining'))/str(wid)
   if prior.is_dir():
    for n in ['before.json','after-cancel.json','after-stale-cancel.json','undo.json']:assert canon(prior/n)==canon(p/n),('P3g A/B unchanged JSON changed',n)
    for n in ['saved.json','redo.json','reimported.json','after-invalid.json','hydrated.json']:
     assert canon(prior/n,True)==canon(p/n,True),('P3g A/B normal geometry changed',n)
     a0=canon(prior/n)['project']['tenantServiceReferenceLinksV1'];a1=canon(p/n)['project']['tenantServiceReferenceLinksV1'];assert a0[:3]==a1[:3] and len(a0)==len(a1)==4
     assert {k:v for k,v in a0[-1].items() if k not in ('id','fingerprint')}=={k:v for k,v in a1[-1].items() if k not in ('id','fingerprint')},('P3g saved metadata meaning changed',n)
    if wid==1440:assert svg_canon(prior/'after.svg')==svg_canon(p/'after.svg') and dxf_canon(prior/'after.dxf')==dxf_canon(p/'after.dxf') and (prior/'after.csv').read_bytes()==(p/'after.csv').read_bytes()
    r['P3hABNormalOutputsExact']=True
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as exc:r['pass']=False;r['errors'].append(str(exc));pg.screenshot(path=str(p/'error.png'))
  finally:c.close()
 browser.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
assert report['cases'] and all(c.get('pass') for c in report['cases']),report
