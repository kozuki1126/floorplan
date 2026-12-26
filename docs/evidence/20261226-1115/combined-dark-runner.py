"""Exact public 2D GLB-library local UI proof on SPF base; no WebGL/private state writes.
Separate authentic 8-card idle corpus and explicitly disposable one-unlinked reference.
No destructive action confirmation. A0 and B use independent fresh contexts.
"""
import argparse,copy,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
W=Path('/workspace/scratch/ccdb7c42ce26')
P=W/'model-asset-library-compact-design'
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--lane',choices=['A0','B'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--widths',nargs='+',type=int,choices=[1440,1281,390,320],default=[1440,1281,390,320]);p.add_argument('--out',type=Path,required=True);p.add_argument('--chrome',default='/tmp/gk-chromium/chromium');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert a.dist.resolve()==(a.source_root/'dist').resolve() and sha(a.dist/'index.html')==a.expected_build
candidate=a.lane=='B'
assert candidate or a.expected_build=='e2669c14f23261bfb4c2908bf2e3bca6b08b2c71d600396ea8488aa48d9e1171'
manifestPath=P/'spf-utility-library-compact-manifest.json'
assert sha(manifestPath)=='cd5bdfa188b036eb917403c9f3e69bc53c7a3401b5643d7e188e5e6d6f468791'
manifest=json.loads(manifestPath.read_text())
pins={k:v for n in ['spfFourPreserved','utilityFourPreserved','priceFourPreserved','blackLgSixUnchangedPlusSpfPanelSuccessor','detailFivePreserved','sectionThreeUnchanged','darkCTA2Unchanged','appRendererStyleUnchanged'] for k,v in manifest[n].items()}
pins.update({x['path']:x['postSha256'] if candidate else x['preSha256'] for x in manifest['paths']})
assert candidate and a.baseline_receipt_sha=='23176ec3f220871d4fa2b672f8fb05f4c4d1fa4875293ea8a37ba64df4b6f208'
assert sha(Path('/workspace/scratch/ccdb7c42ce26/spf-ui-compact-combined-static/combined-manifest.json'))=='5664d76d99010a5f6a3bf2f32326136496eae2b3e0f82849b3955441b379c986'
assert a.source_root.resolve()==Path('/workspace/scratch/ccdb7c42ce26/spf-utility-dark-glb-combined-current').resolve()
originalBaselinePins={**pins,**{x['path']:x['preSha256']for x in manifest['paths']}}
pins.update({'src/components/TenantEntranceRevealDetailDownload.tsx': 'b2f4e571bc2c2ff7af31541b878d53fb21489f00c406297c5ea2558c5ac2f0fc', 'src/components/TenantFrontageAuthoring.tsx': '27ee9c5af7aff8136dff384609f83cc569a4a7a833e5fc46d1de7593a1fc8992'})
for k,v in pins.items():
 f=a.source_root/k;assert (not f.exists()and not f.is_symlink())if v is None else f.is_file()and sha(f)==v,k
originalPath=W/'blacklg-section-actual-proof/B/1440/before.json';disposablePath=P/'disposable-cafe-fridge-unlinked.json'
assert sha(originalPath)=='be7f8220fc93a21fb7524d0c7b00169d70eb31e8fb26413dae38dd101cc8d619'
assert sha(disposablePath)=='de00bf08957eeb321a4726c08f8bfdf10a5e212669dd678a4d79400170e64f23'
def canon(f):
 d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(originalPath);disposable=canon(disposablePath)
assetId='builtin-hoshizaki-hr75bt3-0.1.0-near-705859afede9';fixtureId='fixture-cafe-compact-fridge';typeId='type-fixture-cafe-compact-fridge'
verify=copy.deepcopy(original);matching=[x for x in verify['fixtureTypes']if x['id']==typeId];assert len(matching)==1 and matching[0].pop('assetModelId')==assetId and verify==disposable
assert len(original['fixtures'])==26 and len(original['assets'])==8 and original['project']['id']=='business-sample-cafe-compact'
assets=original['assets'];assert all(x['mimeType']=='model/gltf-binary' and x['storageKey'].startswith('builtin:')for x in assets)
assetIndex=next(i for i,x in enumerate(assets)if x['id']==assetId);wrongIndex=next(i for i,x in enumerate(assets)if 'bs2-126n' in x['id'])
def counts(d):
 return [sum(f.get('fixtureTypeId')in {t['id']for t in d['fixtureTypes']if t.get('assetModelId')==x['id']}for f in d['fixtures'])+sum(u.get('assetModelId')==x['id']for u in d['underlays'])for x in assets]
oc,dc=counts(original),counts(disposable);assert sum(oc)==26 and sum(dc)==25 and oc[assetIndex]==1 and dc[assetIndex]==0
zero=[0]*8
assert (a.baseline is not None)==candidate==(a.baseline_receipt_sha is not None)
base=None
if candidate:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['outcome']=='PASS' and base['lane']=='A0' and base['widths']==a.widths and base['inputShas']=={'idle':sha(originalPath),'disposable':sha(disposablePath)}
 expectedBase=originalBaselinePins;assert base['sourcePins']==expectedBase and base['manifestSha']==sha(manifestPath) and base['build']=='e2669c14f23261bfb4c2908bf2e3bca6b08b2c71d600396ea8488aa48d9e1171'
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'scope':'8 registered GLB idle disclosure/density + exact disposable builtin assignment, rejection, cancel, Undo/Redo; no import/permanent deletion, hardware/native 3D or global viewport certification','lane':a.lane,'build':a.expected_build,'manifestSha':sha(manifestPath),'sourcePins':pins,'inputShas':{'idle':sha(originalPath),'disposable':sha(disposablePath)},'clock':'2026-12-25T13:35:00.000Z','widths':a.widths,'fullFourWidths':set(a.widths)=={1440,1281,390,320},'runs':{},'outcome':'HOLD'}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in a.widths:
   for tag,inp,source in [('idle',originalPath,original),('disposable',disposablePath,disposable)]:
    key=str(w)+'/'+tag;sub=out/str(w)/tag;sub.mkdir(parents=True);r={'checks':{},'metrics':{},'exports':{},'errors':[]};report['runs'][key]=r
    mobile=w<=480;h={1440:900,1281:900,390:844,320:720}[w]
    ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce')
    page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
    body=page.locator('#right-tabpanel');library=body.locator('.model-asset-library');listing=library.locator('.model-asset-list');rows=listing.locator(':scope > li.model-asset-card');target=page.locator('#floorplan-editor-fixture-'+fixtureId);status=page.locator('#asset-import-status')
    def ck(k,v,detail=None):
     r['checks'][k]=bool(v)
     if detail is not None:r['metrics'][k]=detail
     assert v,(k,detail)
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():q.click()
     page.get_by_role('tab',name=t,exact=True).click()
    def close_right():
     q=page.locator('.right-panel[role=dialog]')
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click();q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
    def view():tab('表示');library.wait_for(state='visible');expect(rows).to_have_count(8)
    def cap(k):page.screenshot(path=str(sub/(k+'.png')),caret='initial')
    def scroll(target,anchor=False):
     trace=[]
     for _ in range(8):
      m=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,pX:b.x,pW:b.width,pH:b.height,scroll:p.scrollTop,max:p.scrollHeight-p.clientHeight,scrollLeft:p.scrollLeft}}""")
      d=m['top']-m['pTop']-8 if anchor else (m['top']-m['pTop']-8 if m['top']<m['pTop']+4 else m['bottom']-m['pBottom']+8 if m['bottom']>m['pBottom']-4 else 0)
      desired=max(0,min(m['max'],m['scroll']+d));delta=round(desired-m['scroll'])
      if abs(delta)<=1:break
      body.evaluate("""e=>{const events=[];const record=v=>events.push({trusted:v.isTrusted,deltaY:v.deltaY});e.addEventListener('wheel',record,{capture:true,passive:true});window.__libraryScrollObservation=()=>{e.removeEventListener('wheel',record,true);return events}}""")
      page.mouse.move(m['pX']+m['pW']/2,m['pTop']+min(100,m['pH']/2));page.mouse.wheel(0,delta);page.wait_for_timeout(160)
      events=page.evaluate("()=>window.__libraryScrollObservation()");assert events and all(v['trusted']for v in events)
      trace.append({'delta':delta,'prior':m['scroll'],'trustedWheel':events})
     fin=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,scroll:p.scrollTop,max:p.scrollHeight-p.clientHeight,scrollLeft:p.scrollLeft}}""")
     bounded=fin['top']>=fin['pTop']-1 and fin['bottom']<=fin['pBottom']+1
     assert abs(fin['scrollLeft'])<=1 and bounded,('trusted scroll unavailable',fin)
     if anchor:assert abs(fin['top']-fin['pTop']-8)<=2 or abs(fin['scroll']-fin['max'])<=2,('anchor not reached',fin)
     r.setdefault('scrollTrace',[]).append({'anchor':anchor,'events':trace,'final':fin})
    def tap(q):
     scroll(q);b=q.bounding_box();assert b
     if mobile:page.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
     else:page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
    def save(label,name):
     tab('出力')
     with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
     f=sub/name;dl.value.save_as(str(f));r['exports'][name]=sha(f);return f
    def normal(prefix):return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('面積表CSV','zones.csv')]}
    def document(label):return canon(save('JSON プロジェクト保存',label+'.json'))
    def load():
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();close_right();page.locator('button[data-group-value=plan]').click();view()
    def row(i):return rows.nth(i)
    def assign(i):return row(i).locator('button.secondary')
    def delete(i):return row(i).locator('button.text-danger')
    def measure(name,cur,rec,assigned=None,selected=False,readonly=False):
     view();m=library.evaluate("""e=>{const r=x=>{const b=x.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};const p=document.querySelector('#right-tabpanel'),l=e.querySelector('.model-asset-list');return {list:r(l),panel:r(p),scroll:p.scrollTop,scrollWidth:p.scrollWidth,clientWidth:p.clientWidth,rows:[...l.querySelectorAll(':scope > li')].map(q=>{const n=q.querySelector('strong'),m=q.querySelector('.model-asset-meta[id]'),d=q.querySelector('details'),s=d?.querySelector('summary');let rr=document.createRange();rr.selectNodeContents(n);return {id:q.getAttribute('data-asset-id'),name:n.textContent,nameBox:r(n),nameRects:[...rr.getClientRects()].map(b=>({x:b.x,y:b.y,right:b.right,bottom:b.bottom})),meta:m.textContent,badges:[...q.querySelectorAll('.model-asset-badge')].map(x=>x.textContent),rect:r(q),details:d?{open:d.open,summary:r(s)}:null,actions:[...q.querySelectorAll('button')].map(b=>({label:b.textContent,role:b.getAttribute('role'),aria:b.getAttribute('aria-label'),title:b.title,disabled:b.disabled,insideDetails:!!b.closest('details'),visible:b.checkVisibility({visibilityProperty:true,contentVisibilityAuto:true})&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0,rect:r(b)}))}})}}""")
     r['metrics'][name]=m;ck(name+' exact row names/order',[q['name']for q in m['rows']]==[x['name']for x in assets]);ck(name+' no panel horizontal overflow',m['scrollWidth']<=m['clientWidth']+1)
     for i,q in enumerate(m['rows']):
      k=name+' row '+str(i);ck(k+' exact counters',f'現在参照 {cur[i]} · 履歴/保存参照 {rec[i]}'in q['meta']);ck(k+' exact badge set',q['badges']==(['内蔵・外観未認証','割当中'] if assigned==i else ['内蔵・外観未認証']))
      ck(k+' exactly two native actions',len(q['actions'])==2 and assign(i).count()==delete(i).count()==1)
      ad=readonly or not selected or assigned==i;dd=readonly or cur[i]+rec[i]>0
      ck(k+' original disabled predicates',assign(i).is_disabled()==ad and delete(i).is_disabled()==dd)
      if candidate:
       ck(k+' complete action AX identities',all(assets[i]['name'] in act['aria'] for act in q['actions']))
       ck(k+' identity exact and full name',q['id']==assets[i]['id'] and all(t['x']>=q['nameBox']['x']-1 and t['right']<=q['nameBox']['right']+1 and t['y']>=q['nameBox']['y']-1 and t['bottom']<=q['nameBox']['bottom']+1 for t in q['nameRects']))
       if ad or dd:ck(k+' native disclosure present',q['details'] is not None and q['details']['summary']['w']>=44 and q['details']['summary']['h']>=44)
       else:ck(k+' no unavailable disclosure',q['details'] is None)
       for act,disabled in [(assign(i),ad),(delete(i),dd)]:
        ck(k+' action original visible/direct '+act.get_attribute('class'),act.evaluate('b=>!!b.closest("details")')==disabled)
        if not disabled:
         ck(k+' eligible action directly visible and hit44 '+act.get_attribute('class'),act.is_visible() and act.bounding_box()['width']>=44 and act.bounding_box()['height']>=44)
     return m
    def select_fixture():
     close_right();target.focus();target.press('Enter');expect(target).to_have_attribute('aria-pressed','true');view()
     ck('selected original fixture target '+str(len(r['checks'])),target.get_attribute('aria-pressed')=='true' and '縦型業務用冷蔵庫' in library.locator('.block-header .unit').text_content())
    def mode(next_mode):
     close_right();page.locator('button[data-group-value='+next_mode+']').click()
     page.wait_for_function("""m=>document.querySelector('button[data-group-value="'+m+'"]')?.getAttribute('aria-pressed')==='true' && !document.querySelector('.app-main')?.inert && !document.querySelector('.app-main')?.hasAttribute('data-interaction-transition-guard')""",arg=next_mode,timeout=30000);view()
    def history(label):
     close_right();btn(label).click();view()
    try:
     load();r['metrics']['natural']=body.evaluate('e=>({scroll:e.scrollTop,client:e.clientHeight,visible:!!e.querySelector(".model-asset-library")})');cap('natural')
     before=normal('before');ck('loaded source exact',canon(before['json'])==source);view()
     ck('initial no selected fixture','什器を選択して再利用' in library.locator('.block-header .unit').text_content());cur=oc if tag=='idle' else dc;mi=measure('idle-initial',cur,zero)
     scroll(library.locator('.block-header'),anchor=True);cap('idle-list-anchor')
     if tag=='idle':
      if candidate:ck('all sixteen unavailable actions hidden by default',all(not a['visible']for q in mi['rows']for a in q['actions'])and all(q['details']and not q['details']['open']for q in mi['rows']))
      else:ck('legacy sixteen disabled controls visible',all(a['visible'] and a['disabled']for q in mi['rows']for a in q['actions']))
      for i in range(8):
       q=row(i);anchor=q.locator('summary')if candidate else q.locator('strong');scroll(anchor);cap('idle-row-'+str(i))
       ax=q.aria_snapshot();(sub/('idle-row-'+str(i)+'-aria.txt')).write_text(ax);ck('actual AX row full name '+str(i),assets[i]['name'] in ax and '内蔵・外観未認証' in ax)
       if candidate:
        d=q.locator('details');anchor.focus();ck('summary keyboard focus '+str(i),anchor.evaluate('e=>document.activeElement===e'));anchor.press('Enter');expect(d).to_have_attribute('open','')
        for act in (assign(i),delete(i)):
         scroll(act);ck('expanded disabled hit44 '+str(i)+' '+act.get_attribute('class'),act.is_disabled() and act.is_visible() and act.bounding_box()['height']>=44 and act.bounding_box()['width']>=44)
        ck('expanded plaintext reasons '+str(i),'割り当て先の什器を選択してください' in d.text_content() and '現在の配置、Undo/Redo履歴、またはスナップショットで参照中です' in d.text_content());cap('expanded-row-'+str(i))
        scroll(anchor);anchor.focus();anchor.press('Space');expect(d).not_to_have_attribute('open','');ck('native close hides both '+str(i),not assign(i).evaluate('b=>b.checkVisibility()') and not delete(i).evaluate('b=>b.checkVisibility()'))
      if candidate:
       s=row(0).locator('summary');d=row(0).locator('details');tap(s);expect(d).to_have_attribute('open','');tap(s);expect(d).not_to_have_attribute('open','')
      select_fixture();measure('selected-existing',oc,zero,assigned=assetIndex,selected=True);scroll(assign(wrongIndex));tap(assign(wrongIndex));expect(status).to_contain_text('実寸GLBと選択什器の寸法または設置方式が一致しません。');cap('native-mismatch-HOLD')
      ck('mismatch no source change',document('mismatch-unchanged')==original);view()
     else:
      # Unique unused registered native asset, no history. Real public confirmation
      # must be reachable and cancelled, never press irreversible confirm.
      ck('unused registration directly eligible',delete(assetIndex).is_enabled()and delete(assetIndex).is_visible());tap(delete(assetIndex))
      dialog=page.get_by_role('dialog',name='内蔵GLBの登録を解除しますか？',exact=True);expect(dialog).to_be_visible();ck('exact builtin distinction','登録のみ解除します。アプリ内蔵のGLB本体は残ります。'in dialog.text_content() and dialog.get_by_role('button',name='登録を解除',exact=True).is_enabled());cap('cancel-builtin-registration')
      dialog.get_by_role('button',name='キャンセル',exact=True).click();expect(dialog).to_be_hidden();expect(status).to_contain_text('削除をキャンセルしました');ck('cancel no source change',document('cancel-unchanged')==disposable);view()
      select_fixture();measure('eligible-direct',dc,zero,selected=True)
      action=assign(assetIndex);scroll(action);ck('assignment one direct native action',action.is_enabled() and action.is_visible() and (not candidate or action.evaluate('b=>!b.closest("details")')))
      # Use actual keyboard action in desktop, actual touch in mobile.
      if mobile:tap(action)
      else:action.focus();action.press('Enter')
      expect(status).to_contain_text('へ割り当てました');expect(assign(assetIndex)).to_be_disabled()
      if candidate and not mobile:
       ck('keyboard success focus remains reachable',page.evaluate('()=>{const a=document.activeElement;return !!a&&a!==document.body&&a!==document.documentElement&&a.getBoundingClientRect().width>0&&a.getBoundingClientRect().height>0}'))
      ck('assignment exactly reinstates original type link only',document('assigned')==original);view();measure('assigned',oc,dc,assigned=assetIndex,selected=True)
      history('元に戻す');view();selected_now=target.get_attribute('aria-pressed')=='true';measure('undo-history-only',dc,oc,selected=selected_now)
      ck('history-only blocks deletion',delete(assetIndex).is_disabled() and 'Undo/Redo履歴' in delete(assetIndex).get_attribute('title'));anchor=row(assetIndex).locator('summary')if candidate else delete(assetIndex);scroll(anchor);cap('undo-history-only')
      if candidate:
       tap(anchor);expect(row(assetIndex).locator('details')).to_have_attribute('open','');scroll(delete(assetIndex));ck('history-only actual expanded reason',delete(assetIndex).is_disabled() and '現在の配置、Undo/Redo履歴、またはスナップショットで参照中です' in row(assetIndex).locator('details').text_content());cap('undo-history-expanded');tap(anchor)
      ck('Undo exact source',document('undo')==disposable);history('やり直す');view();selected_now=target.get_attribute('aria-pressed')=='true';measure('redo',oc,dc,assigned=assetIndex if selected_now else None,selected=selected_now);ck('Redo exact source',document('redo')==original)
      history('元に戻す');ck('final Undo exact source',document('final-undo')==disposable);view()
      mode('viewing');selected_now=target.get_attribute('aria-pressed')=='true';measure('readonly',dc,oc,selected=selected_now,readonly=True);scroll(row(assetIndex).locator('summary')if candidate else delete(assetIndex));cap('readonly')
      mode('editing')
     after=normal('after');ck('restored JSON exact',canon(after['json'])==source)
     for ext in before:ck('raw no-op/cancel/restore exact '+ext,before[ext].read_bytes()==after[ext].read_bytes())
     if base:
      br=base['runs'][key];assert not br['errors'] and all(br['checks'].values())
      for name,hsh in br['exports'].items():ck('cross build exact '+name,(a.baseline/str(w)/tag/name).is_file() and sha(a.baseline/str(w)/tag/name)==hsh and r['exports'].get(name)==hsh)
      if tag=='idle':
       ah=br['metrics']['idle-initial']['list']['h'];bh=mi['list']['h'];ck('same idle list height reduction >=120px',ah-bh>=120,{'old':ah,'new':bh,'reduction':ah-bh})
     ck('no WebGL canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no page errors',not r['errors'])
    except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
    finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['outcome']='PASS' if len(report['runs'])==2*len(a.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())else'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(report['outcome'],{k:v['errors']for k,v in report['runs'].items()},sum(len(v['checks'])for v in report['runs'].values()));raise SystemExit(0 if report['outcome']=='PASS'else 1)
