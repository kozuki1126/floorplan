"""W5 stable-image-order-v1 facade V2 independent actual A/B scopes; new Chrome158, no historical rerun/reclassification, no renderer/video certification."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,threading,traceback,zipfile,struct,subprocess
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
from pypdf import PdfReader
ROOTSRC='8ef3782bb78269ff5b9ed2374b2f1a1580d6c1ccf02f53b322a8c5924b6b8eec'
BSRC='3add25a23df7b18d7dbc918809098049b28759bc0e32242ffa77de23986d108e'
BASE='d63ec576aaa2e297870911aa8dfa301179ad7484'
PATCH=[["src/App.tsx","18b71beb993556bf80a664120c740f4ea46f8b7eb59d9350216f5385a2a3e3f3","6a0829997727adda5e15101b1805bfc31bdb8ba2fd8bd0714ce9b65c7365891c"],["src/components/ExportPanel.test.ts","4982f875ea9e1f29404c5e387e9bf5b705f0f7e98798db8873e9a25f9da23c8f","9ff45cb60488c8d97acd798cf1e8d509b4e8dd36e8d5aa459fafa2361100e0a2"],["src/components/ExportPanel.tsx","91f1f064504b3de6eae6f7dc1269ce79b9814b9f579f72189ed2b422a57e674f","d67b184fa64981b4fa30a9919e025e7fd440068ddde11cc93dd740e6da768fcc"],["src/components/ThreePreview.tsx","19ec2bd27206ed646b18ea458591676ba31d8e5915ddffbbc743f40ed8efffc6","1ea6ce766d4716d8919887203314c23af8e189226db001974e03c929ec14da0a"],["src/components/WalkthroughProductionPackageExportControl.test.tsx","","6d615a72cae217872b0a9af3bbfd64a673f250f7bb2fcb6e9fbc155e78227677"],["src/components/WalkthroughProductionPackageExportControl.tsx","","9f37b25d28630eb1a6a71cc94ea99dd8d321b60df1101818f19a4a66f3f0ab1e"],["src/lib/__fixtures__/cgImageOrderActualV1.bin","","29f549e76355a77ec27b6bffed2e0a47adf4d7ab951882ddd07bb69e0abeb68f"],["src/lib/cgGlbExportContract.test.ts","335d1693f7240de9214fefe129ae5301725f83b8b84447ca3933c28059dbcb77","d8b8f98a59fa3b5b76139649c5c1963b20afba58f3ec059a172bbf9d7d1c5745"],["src/lib/cgGlbExportContract.ts","ae9e8c20852abeb7a4120647b6cb178d89ec8ff39767e51e5d28fce04eb480b1","9d15c2187fbf3c3ed3c7b383246ab6d88c9ce0b64413b91af083b480f4ed74e6"],["src/lib/cgGlbStableImageOrderV1.test.ts","","17b82c9e8e32916773a5089b86084e5c775c8e63a6bf2eeae51595ef42454bb7"],["src/lib/cgGlbStableImageOrderV1.ts","","085bc3fa21b64052e48a9fbc0726191dac6432ac08dfc641f5121a75636c90c1"],["src/lib/useWalkthroughProductionPackageAppSession.test.ts","","080916082c1847c3cd3d91654d5a40cca1936fa6da905a02ec2f94b8461ed84a"],["src/lib/useWalkthroughProductionPackageAppSession.ts","","f39e989e135f1d44429522b4aba8a8e21761e7453ab0adc12b4f9d684cd88c08"],["src/lib/useWalkthroughSidecarAppSession.test.ts","e9ef313c461e304b557d9b509db4552455ff21d70ad43dba90403a7ceae7d612","7bcd4452c09e11db5ed97e1aeced7509971ea53beee4746bf86fb621c9c8da61"],["src/lib/useWalkthroughSidecarAppSession.ts","15868e55609e4bc17d50d93fe671992d5411a49b07d8ca31bf0d73e8808a3c33","928a76d959a97aeb020c537013422680cdcb21dd872e8bb1f4d329045fb703ee"],["src/lib/walkthroughProductionPackageV1.test.ts","","238375f6b0d49e7b1c2e0c44238e5800ad300523a55da4b7193d561f696f6382"],["src/lib/walkthroughProductionPackageV1.ts","","9457ac0ef56aa2ea94d861a98b5ef0a87198cbfe4259dc3bc17d82c28f14a67a"],["src/types.ts","5cf60daaa63e0397cf852f844057a41d8df94afa6eefa5f13665ffad76022d60","135d065435479b82c80847036abebd9d637a876e7c6836d39d6f65a3c436a0d4"]]
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
PROJECT='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
SIDECAR='5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5'
CANON='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098'
CHROME='10bb21e0ba1d773b58058a8e208e959bbc8790cc7b446458265c054b65c98d43'
STABLE='stable-image-order-v1'
# Literal build pins are materialized only after the fresh integrated build completes.
A_DIST='de8c2ae59570c3fe33f1bb2309dba3857b5a8bd76709a976803399d3e62e99aa'
A_INDEX='004c2457c8c77311c4fe98636be261988c482226c8ec6eaa5396987e8923b9c8'
B_DIST='d636d50e727c00303ca9c648434d329bbde4b3550a7b6c6e5343b9565792c7e6'
B_INDEX='63abfb4a84b8bbe6798f64eb4a49017f852005e26a1be3d813de5d0ec135d898'
FID='fixture-fictional-cafe-morning-light-fridge'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV','png':'PNG画像','pdf':'A3設計図PDF'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):sha(p) for g in groups.split('/') for p in(r/g).rglob('*') if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
# Strict byte identity except predeclared PDF trailer ID only, as existing A3 raw evidence convention.
def pdfcanonical(p):
 b=p.read_bytes();matches=list(re.finditer(rb'/ID\s*\[\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\]',b))
 assert len(matches)==1 and len(matches[0][1])==len(matches[0][2])==32,'PDF ID structure'
 return hashlib.sha256(b[:matches[0].start()]+re.sub(rb'<[0-9a-fA-F]{32}>',b'<00000000000000000000000000000000>',matches[0][0])+b[matches[0].end():]).hexdigest()
def main():
 p=argparse.ArgumentParser()
 for k in ['a-root','b-root','chromium','project','sidecar','out']:p.add_argument('--'+k,type=Path,required=True)
 for k in ['a-dist','a-index','b-dist','b-index']:p.add_argument('--'+k,required=True)
 p.add_argument('--width',type=int,choices=[320,390,1440],required=True);p.add_argument('--phase',choices=['candidate-stay-three-positive','baseline-stay-three-ordinary'],required=True);a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists()
 assert sha(a.project)==PROJECT and sha(a.sidecar)==SIDECAR and sha(a.chromium)==CHROME
 ai,bi=inv(a.a_root,'src'),inv(a.b_root,'src');assert (len(ai),dig(ai),len(bi),dig(bi))== (1194,ROOTSRC,1203,BSRC)
 assert {k:(ai.get(k)or '',bi.get(k))for k in set(ai)|set(bi)if ai.get(k)!=bi.get(k)}=={k:(old,new)for k,old,new in PATCH}
 assert dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')
 assert all(re.fullmatch('[0-9a-f]{64}',x)for x in [A_DIST,A_INDEX,B_DIST,B_INDEX]),'must repin exact fresh build before running'
 assert (a.a_dist,a.a_index,a.b_dist,a.b_index)==(A_DIST,A_INDEX,B_DIST,B_INDEX)
 assert dig(inv(a.a_root,'dist'))==a.a_dist and sha(a.a_root/'dist/index.html')==a.a_index
 assert dig(inv(a.b_root,'dist'))==a.b_dist and sha(a.b_root/'dist/index.html')==a.b_index
 recipe=json.loads(a.sidecar.read_bytes());assert recipe['source']['sha256']==CANON and recipe['source']['projectId']==json.loads(a.project.read_bytes())['project']['id']
 a.out.mkdir();r={'schema':'W5b-FACADE-v2-stable-image-order-v1-independent-V9','mobileScope':'software Chromium viewport, actual touch-input mobile or desktop pointer; not native device certification','browserSHA':CHROME,'prior320StrictRawHOLD':'b00471f4704a37917ed68d3456154acb11bf28f7','rawCompareRequired':True,'priorInheritedTargetHOLD':'425820fea8841d0761b490f7c1e48dd44ce540bc','stableProfile':STABLE,'priorMergedPositiveA0HOLD':'33f001f60af8f28c46c12458c80c5c74a79b75c5','noMergedTriadClaim':True,'priorPositiveHOLDArchive':'6c9c294bd5845dc73fba3c35d89dc2e965baf5df','phase':a.phase,'priorActualHOLD':'af358221cc3c1302cd54d617bc0d57b6be9d16a7af474cdd5e6b8f2e08585766','base':BASE,'facadeRebaseProof':'298d2a76e6ca49628ad0e5abc64b72abd4fb7a44','priorTscHOLD':'2023276e15a7171ff53b16df43445981ef1fd445','terminal':'HOLD','width':a.width,'baseSource':ROOTSRC,'candidateSource':BSRC,'sourceProjectSHA':PROJECT,'sidecarSHA':SIDECAR,'sourceCanonicalSHA':CANON,'aDist':a.a_dist,'bDist':a.b_dist,'aIndex':a.a_index,'bIndex':a.b_index,'noRendererOrVideoCertification':True,'arms':{},'cross':[]}
 def persist():write(a.out/'report.json',r)
 def cross(n,v):r['cross'].append({'name':n,'pass':bool(v)});persist();assert v,n
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 def arm(pw,name,root):
  d=a.out/name;d.mkdir();z={'terminal':'HOLD','checks':[],'downloads':{},'screens':{},'errors':[]};r['arms'][name]=z;persist()
  def ck(n,v):z['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
  def screen(n):
   path=d/(n+'.png');pg.screenshot(path=str(path),timeout=20000);z['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};persist()
  srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
  # Real CG export path, same software WebGL flags in all arms, no GPU quality certification.
  br=pw.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']);mobile=a.width<800
  ctx=br.new_context(viewport={'width':a.width,'height':900 if not mobile else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
  ctx.route('**/*',lambda rt:rt.continue_() if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
  pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:z['errors'].append(str(e)));z['downloadEvents']=[];pg.on('download',lambda event:z['downloadEvents'].append(event.suggested_filename))
  def btn(n):return pg.get_by_role('button',name=n,exact=True)
  touch_cdp=ctx.new_cdp_session(pg) if mobile else None
  def act(q):
   if mobile:q.tap(timeout=18000)
   else:q.click(timeout=18000)
  def drawer_body():return pg.locator('.right-panel[role="dialog"] > .tab-body')
  def reach_metrics(q):
   return q.evaluate("""e=>{const body=e.closest('.right-panel[role=dialog] > .tab-body'),outer=body?.closest('.right-panel');if(!body||!outer)return null;const r=e.getBoundingClientRect(),b=body.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,h=document.elementFromPoint(x,y);return {target:{x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,bottom:r.bottom,left:r.left,right:r.right},body:{x:b.x,y:b.y,width:b.width,height:b.height,top:b.top,bottom:b.bottom,left:b.left,right:b.right,scrollTop:body.scrollTop,scrollHeight:body.scrollHeight,clientHeight:body.clientHeight,scrollWidth:body.scrollWidth,clientWidth:body.clientWidth,overflowY:getComputedStyle(body).overflowY},outerScrollTop:outer.scrollTop,outerOverflow:getComputedStyle(outer).overflow,viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,full:r.width>=44&&r.height>=44&&r.top>=Math.max(0,b.top)-.5&&r.bottom<=Math.min(innerHeight,b.bottom)+.5&&r.left>=Math.max(0,b.left)-.5&&r.right<=Math.min(innerWidth,b.right)+.5,hit:!!h&&(h===e||e.contains(h))}}""")
  def swipe_body(down):
   # Real CDP touch gesture inside scroll owner's visible body, no JS scroll.
   rect=drawer_body().bounding_box();assert rect and rect['height']>=160
   x=rect['x']+rect['width']*.55
   low=rect['y']+rect['height']*.80;high=rect['y']+rect['height']*.22
   start,end=(low,high) if down else (high,low)
   touch_cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':start,'id':1,'radiusX':3,'radiusY':3}]})
   for step in range(1,7):
    y=start+(end-start)*step/6
    touch_cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y,'id':1,'radiusX':3,'radiusY':3}]});pg.wait_for_timeout(35)
   touch_cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(300)
  def reach(q,tag,require_fresh=False):
   expect(q).to_be_visible()
   if not mobile:
    box=q.bounding_box();ck('desktop 44px control geometry '+tag,box is not None and box['width']>=44 and box['height']>=44 and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'));return None
   m=reach_metrics(q);assert m is not None
   states=[m]
   if require_fresh:ck('fresh output drawer starts at natural scroll top '+tag,m['body']['scrollTop']<=1 and m['outerScrollTop']==0)
   for _ in range(8):
    if m['full'] and m['hit']:break
    down=m['target']['bottom']>m['body']['bottom']
    before=m['body']['scrollTop'];swipe_body(down);m=reach_metrics(q);assert m is not None
    states.append(m)
    ck('actual touch gesture scrolls tab body only '+tag,abs(m['body']['scrollTop']-before)>.5 and m['outerScrollTop']==0)
   z.setdefault('mobileReach',[]).append({'tag':tag,'touchSwipes':len(states)-1,'states':states});persist()
   ck('actual absolute 44px hit target reachable '+tag,m['full']and m['hit']and m['outerScrollTop']==0 and m['body']['overflowY'] in ('auto','scroll')and m['body']['scrollWidth']<=m['body']['clientWidth']+1 and m['documentWidth']<=m['viewport']['width'])
   return m
  def close():
   for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
    q=pg.locator(cls+'[role="dialog"]')
    if q.count()and q.is_visible():act(q.get_by_role('button',name=label,exact=True));expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
  def right(tab):
   q=pg.locator('.right-panel')
   if not q.is_visible():close();act(btn('編集パネルを開く'));expect(q).to_be_visible()
   act(q.get_by_role('tab',name=tab,exact=True));return q
  def group(v):close();q=pg.locator('button[data-group-value="'+v+'"]');act(q);expect(q).to_have_attribute('aria-pressed','true')
  def same_three():
   expect(pg.locator('button[data-group-value="three"]')).to_have_attribute('aria-pressed','true')
   expect(pg.locator('button[data-group-value="plan"]')).to_have_attribute('aria-pressed','false')
   expect(pg.locator('.three-canvas canvas[role="application"][aria-label="店舗3Dプレビュー"]')).to_be_visible()
  def capture_package_final():
   z['capture']={'terminal':'HOLD','scope':'actual package disclosure control only; post raw workflow','timeoutMs':20000};persist()
   try:
    right('出力');expect(package).to_be_visible();summary=package.locator(':scope > summary')
    if package.get_attribute('open')is None:act(summary)
    expect(package).to_have_attribute('open','');path=d/'final-package-control.png';package.screenshot(path=str(path),timeout=20000)
    z['screens']['final-package-control']={'sha256':sha(path),'bytes':path.stat().st_size};z['capture'].update({'terminal':'PASS','path':path.name})
   except Exception as err:
    z['capture']['failure']=str(err);z['capture']['traceback']=traceback.format_exc()
   persist()
  def load_project(path=a.project,cancel=False):
   q=right('出力');q.locator('input[type=file][accept*="json"]').set_input_files(str(path))
   if cancel:
    pg.get_by_role('dialog').filter(has_text='JSONでドキュメント全体を置き換えますか？').get_by_role('button',name='キャンセル',exact=True).click()
   else:btn('読み込んで置き換える').click()
   close()
  def dl(k,prefix):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k])))
   if k=='pdf' and not q.count():q=pg.get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k])))
   with pg.expect_download(timeout=65000) as ev:q.click()
   path=d/(prefix+'.'+k);ev.value.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename}
   if k=='pdf':z['downloads'][path.name]['canonicalSHA']=pdfcanonical(path);z['downloads'][path.name]['pages']=len(PdfReader(path).pages)
   close();persist();return path
  def bundle(prefix):return {k:dl(k,prefix)for k in NORMAL}
  def set_template(n):q=right('表示');q.get_by_role('button',name=n,exact=True).click();expect(q.get_by_role('button',name=n,exact=True)).to_have_attribute('aria-pressed','true')
  card=pg.locator('[data-role="walkthrough-sidecar-panel"]')
  def absent(n):expect(card).to_have_count(0);ck(n,card.count()==0)
  def open_card():
   right('表示');expect(card).to_be_visible();q=card.locator(':scope > details > summary')
   if card.locator(':scope > details').get_attribute('open')is None:q.click()
   expect(card.locator(':scope > details')).to_have_attribute('open','');return q
  def state(s):
   expect(card).to_have_attribute('data-source-state',s,timeout=30000);ck('sidecar state '+s,card.get_attribute('data-source-state')==s and card.get_attribute('data-renderer-admission')=='false')
  def import_sidecar(path):
   open_card()
   with pg.expect_file_chooser() as ev:card.get_by_role('button',name='計画を読込').click()
   ev.value.set_files(str(path))
  def save_sidecar(tag,expected):
   open_card()
   with pg.expect_download(timeout=30000)as ev:card.get_by_role('button',name='別JSON保存').click()
   path=d/(tag+'.sidecar.json');ev.value.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename}
   ck('saved independent sidecar exact semantic source '+tag,json.loads(path.read_bytes())==expected and ev.value.suggested_filename.startswith('walkthrough_')and ev.value.suggested_filename.endswith('.floorplan-walkthrough.json'))
  def current():
   open_card();state('current')
  def history_flags():
   close();return [(n,btn(n).is_enabled())for n in ['元に戻す','やり直す']]
  def edit_x(base):
   group('plan');close();btn('図面全体を表示').click()
   fixture=pg.locator('[id='+json.dumps('floorplan-editor-fixture-'+quote(FID,safe="-_.!~*'()"))+']');fixture.click();expect(fixture).to_have_attribute('aria-pressed','true')
   q=right('編集');fs=q.locator('fieldset[aria-label="基本配置"]');fs.get_by_role('radio',name='mm（ミリメートル）').check();fs.get_by_role('radio',name='回転前左上（既定）').check()
   x=fs.locator('label.field').filter(has=pg.get_by_text('X',exact=True)).locator('input');orig=next(f for f in base['fixtures']if f['id']==FID);value=(round(orig['x']*10000)+100)/10000
   x.fill(str(value*1000));x.press('Enter');close();raw=dl('json','edited');target=copy.deepcopy(base);next(f for f in target['fixtures']if f['id']==FID)['x']=value
   ck('actual geometry edited only selected X +10mm',norm(json.loads(raw.read_bytes()))==norm(target))
  def row(shot_id):return card.locator('[data-shot-id='+json.dumps(shot_id)+']')
  def open_shot(shot_id):
   open_card();q=row(shot_id);details=q.locator(':scope > details')
   if details.get_attribute('open') is None:details.locator(':scope > summary').click()
   expect(details).to_have_attribute('open','')
   return q.locator('[data-role="walkthrough-shot-inspector"]')
  def inspector(shot_id,track='basics',key_time=None):
   ins=open_shot(shot_id);expect(ins).to_be_visible();ins.get_by_label('項目',exact=True).select_option(track)
   if key_time is not None:ins.get_by_label('キーフレーム（ショット内秒）',exact=True).select_option(str(key_time))
   expect(ins).to_have_attribute('data-track',track);return ins
  def controls(ins,tag):
   metrics=ins.locator('button,select,input,summary').evaluate_all("""els=>els.filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,label:e.getAttribute('aria-label')||e.innerText||e.closest('label')?.innerText||'',width:r.width,height:r.height}})""")
   z.setdefault('controlMetrics',{})[tag]=metrics;persist()
   ck('44px exact visible inspector controls '+tag,bool(metrics) and all(x['width']>=44 and x['height']>=44 for x in metrics) and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  def draft(ins):
   ins.get_by_role('button',name='編集',exact=True).press('Enter')
   expect(ins.get_by_role('button',name='適用',exact=True)).to_be_visible()
   ck('draft disables separate load/save/clear, navigation and unselected shot edit',all(card.get_by_role('button',name=n,exact=True).is_disabled() for n in ['計画を読込','別JSON保存','閉じる']) and ins.get_by_label('項目',exact=True).is_disabled() and card.locator('[data-shot-id] > details > summary[aria-disabled="true"]').count()==2)
  def cancel(ins):
   ins.get_by_role('button',name='取消',exact=True).press('Space');expect(ins.get_by_role('button',name='編集',exact=True)).to_be_visible()
   expect(card.get_by_role('button',name='別JSON保存',exact=True)).to_be_enabled()
  def apply(ins,source_state='current'):
   ins.get_by_role('button',name='適用',exact=True).press('Enter')
   expect(card.get_by_text('別計画へ適用済み。',exact=True)).to_be_visible(timeout=30000);state(source_state)
   expect(card.locator('[data-role="walkthrough-shot-inspector"]')).to_have_count(0)
  def invalid(ins,feedback):
   ins.get_by_role('button',name='適用',exact=True).click();expect(ins.get_by_role('alert')).to_have_text(feedback,timeout=30000)
   ck('invalid keeps staged editor and save disabled',ins.get_by_role('button',name='取消',exact=True).is_visible()and card.get_by_role('button',name='別JSON保存',exact=True).is_disabled())
   cancel(ins)
  def fill(ins,label,val):ins.get_by_label(label,exact=True).fill(str(val))
  package=pg.locator('[data-role="walkthrough-production-package"]')
  def open_package():
   right('出力');expect(package).to_be_visible();summary=package.locator(':scope > summary')
   if package.get_attribute('open')is None:
    reach(summary,'summary-open');act(summary)
   expect(package).to_have_attribute('open','');return summary
  def package_button():return package.get_by_role('button',name='制作パックを書き出す',exact=True)
  def save_download(ev,path):
   dl=ev.value;dl.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':dl.suggested_filename};persist();return path
  def cg_direct(policy,tag,stable=False):
   q=right('出力').locator('[data-role="cg-glb-disclosure"]');expect(q).to_be_visible()
   if q.get_attribute('open')is None:q.locator(':scope > summary').click()
   q.get_by_label('CG用GLBの天井方針',exact=True).select_option(policy)
   action=q.get_by_role('button',name='CG用GLB（画像順安定化）' if stable else 'CG用GLBを書き出す',exact=True)
   if stable:reach(action,'direct-stable-'+policy)
   with pg.expect_download(timeout=180000)as ev:act(action)
   path=save_download(ev,d/(tag+'.glb'));ck('explicit direct CG file '+tag,path.stat().st_size>0 and ev.value.suggested_filename.endswith('_CG_'+policy+('_stable-image-order-v1' if stable else '')+'.glb'));return path
  def normal_glb(tag):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^GLB'))
   with pg.expect_download(timeout=180000)as ev:q.click()
   path=save_download(ev,d/(tag+'.glb'));ck('explicit ordinary GLB '+tag,path.stat().st_size>0 and ev.value.suggested_filename.endswith('.glb'));return path
  def capture_native_source(doc):
   # Independent JS canonical sort and neutral W3 view/time profile. JSON
   # number formatting is JS native, not Python rounding/coercion.
   oracle="""const fs=require('node:fs'),crypto=require('node:crypto');const d=JSON.parse(fs.readFileSync(0,'utf8'));d.updatedAt='1970-01-01T00:00:00.000Z';d.viewSettings={template:'work',projection:'perspective',layers:{spaces:true,walls:true,openings:true,ceilings:false,fixtures:true,obstacles:true,annotations:true,underlays:true},sectionBox:{enabled:false,minX:-1000,maxX:1000,minY:-1000,maxY:1000,minZ:-1000,maxZ:1000},showShadows:true,showEdges:true,showGrid:true,exposure:1};const sort=x=>Array.isArray(x)?x.map(sort):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;process.stdout.write(crypto.createHash('sha256').update(JSON.stringify(sort(d),null,2),'utf8').digest('hex'));"""
   out=subprocess.run(['node','-e',oracle],input=json.dumps(doc,ensure_ascii=False).encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True);return out.stdout.decode()
  def raw_cg(raw,policy,doc,stable=False):
   ck('CG GLB binary length/header',len(raw)>28 and raw[:4]==b'glTF' and struct.unpack_from('<II',raw,4)==(2,len(raw)))
   n,typ=struct.unpack_from('<II',raw,12);jbytes=raw[20:20+n];m,bt=struct.unpack_from('<II',raw,20+n);bb=raw[28+n:28+n+m]
   ck('CG two exact chunks',typ==0x4e4f534a and bt==0x004e4942 and n%4==0 and m%4==0 and m>0 and 28+n+m==len(raw))
   gltf=json.loads(jbytes);scene=gltf['scenes'][gltf.get('scene',0)];ck('CG unique selected scene root',len(scene['nodes'])==1);root_index=scene['nodes'][0];root=gltf['nodes'][root_index];extra=root['extras'];cg=extra['cgExport']
   ck('CG detailed metadata and source name',root['name']=='Floorplan_DetailedExportModel' and extra['units']=='meters' and extra['exportQuality']=='detailed' and extra['viewportIndependent'] is True and extra['projectName']==doc['project']['name'] and extra['storeType']==doc['project']['storeType'])
   ids=[c['id']for c in doc['ceilings']];ck('CG selected registered ceiling policy',cg['version']==1 and cg['ceilingPolicy']==policy and cg['registeredCeilingIds']==ids and cg['includedCeilingIds']==(ids if policy=='include-registered'else []))
   ck('CG explicit stable marker only in stable output',cg.get('binarySerializationPolicy')==STABLE if stable else 'binarySerializationPolicy' not in cg)
   ck('CG original policies no passive material metadata','passiveCeiling' not in cg)
   if stable:
    views=gltf['bufferViews'];order=list(dict.fromkeys(x['bufferView']for x in gltf.get('images',[])));first=len(views)-len(order)
    ck('stable embedded image storage order in physical suffix',order==list(range(first,len(views))) and all('uri' not in x for x in gltf.get('images',[])))
    ck('stable geometry bufferViews disjoint from image suffix',all(x.get('bufferView',-1)<first for x in gltf['accessors']))
   level=e=0;levels={l['id']:l['elevation']for l in doc['levels']};seen={};native=[]
   for index in root['children']:
    node=gltf['nodes'][index];ex=node.get('extras',{})
    if node.get('name','').startswith('Level_Model_'):seen[ex['levelId']]=ex['levelElevation']
    if ex.get('importedAssetVerifiedSha256'):native.append(ex['selectableId'])
   ck('CG exact level and known café native roster',seen==levels and len(native)==len(set(native))==30 and set(native)=={f['id']for f in doc['fixtures']} and extra['importedFixtureCount']==30)
   def uris(v):
    if isinstance(v,dict):
     for k,x in v.items():
      if k=='uri'and isinstance(x,str):yield x
      yield from uris(x)
    elif isinstance(v,list):
     for x in v:yield from uris(x)
   ck('CG no external URI',all(u.lower().startswith('data:')for u in uris(gltf)))
   return {'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'jsonChunkSha256':hashlib.sha256(jbytes).hexdigest(),'binChunkSha256':hashlib.sha256(bb).hexdigest(),'cg':cg,'importedFixtureCount':extra['importedFixtureCount'],'root':root_index}
  def package_verify(path,policy,expected,doc,direct):
   with zipfile.ZipFile(path)as zz:
    names=zz.namelist();ck('ZIP exactly four safe fixed paths '+path.name,names==['manifest.json','scene.cg.glb','walkthrough.floorplan-walkthrough.json','README.txt']and zz.testzip()is None and all(i.compress_type==zipfile.ZIP_STORED and not i.flag_bits&1 and i.date_time==(1980,1,1,0,0,0)for i in zz.infolist()))
    manifest=json.loads(zz.read('manifest.json'));raw=zz.read('scene.cg.glb');side=zz.read('walkthrough.floorplan-walkthrough.json');readme=zz.read('README.txt')
    ck('ZIP exact accepted sidecar and source '+path.name,side==(d/'accepted-edited.sidecar.json').read_bytes() and json.loads(side)==expected and manifest['source']==expected['source'] and manifest['source']['sha256']==capture_native_source(doc)==CANON)
    ck('ZIP explicit editorial scope no video/audio '+path.name,manifest['app']=='floorplan-walkthrough-production-package'and manifest['version']==2 and manifest['scope']=='editorial-production-input-only'and manifest['provenance']=='same-live-native-document-cg-request-v1'and manifest['limitations']['audio']=='none'and manifest['limitations']['video']=='none'and manifest['limitations']['render']=='not-assessed')
    evidence=raw_cg(raw,policy,doc,True);scene=manifest['files']['scene'];ck('ZIP actual CG raw exact same-policy direct '+path.name,raw==direct.read_bytes()and scene['path']=='scene.cg.glb'and all(scene[k]==evidence[k]for k in ['sha256','bytes','jsonChunkSha256','binChunkSha256']))
    ck('ZIP CG metadata exact '+path.name,manifest['cg']=={**evidence['cg'],'importedFixtureCount':evidence['importedFixtureCount']})
    for k,data,name in [('sidecar',side,'walkthrough.floorplan-walkthrough.json'),('readme',readme,'README.txt')]:
     f=manifest['files'][k];ck('ZIP exact SHA/bytes '+k+' '+path.name,f=={'path':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
    ck('ZIP exact coordinate and plan context '+path.name,manifest['coordinates']=={'profile':'floorplan-plan-mm-local-fl-to-gltf-y-up-m-v1','frontageM':doc['project']['frontage'],'depthM':doc['project']['depth'],'levels':[{'id':l['id'],'elevationM':l['elevation']}for l in doc['levels']],'gltfAxis':'X=planXmm/1000-frontageM/2;Y=levelElevationM+FLmm/1000;Z=planYmm/1000-depthM/2','yaw':'0=-Z;positive=+X','pitch':'positive=+Y'} and manifest['plan']=={'id':expected['id'],'durationSeconds':13,'frameRate':24,'aspect':expected['aspect'],'shotIds':[s['id']for s in expected['shots']]})
    write(d/(path.stem+'.manifest.json'),manifest);z.setdefault('packageEvidence',{})[path.name]={'manifest':manifest,'glb':evidence,'exactDirect':True,'archiveSHA':sha(path)};persist()
  def package_download(policy,tag,expected,doc,direct):
   open_package();control=package.get_by_label('動画制作パックの天井方針',exact=True);reach(control,'policy-'+tag);control.select_option(policy)
   reach(package_button(),'action-'+tag)
   with pg.expect_download(timeout=180000)as ev:act(package_button())
   path=save_download(ev,d/(tag+'.zip'));ck('one explicit package ZIP '+tag,ev.value.suggested_filename=='walkthrough-production-stable-v1.zip');package_verify(path,policy,expected,doc,direct);return path
  def reject_stale(tag):
   open_package();count=len(z['downloadEvents'])
   if package_button().is_disabled():
    ck('known stale disabled reason '+tag,package.get_by_text('表示タブで原本を再照合してください。',exact=True).is_visible())
   else:
    package_button().click();expect(pg.get_by_text('動画制作パック（ZIP）の書き出しに失敗: 動画計画の原本を表示タブで再照合してください。',exact=True)).to_be_visible(timeout=30000)
   ck('stale no download and no hidden CG mount '+tag,len(z['downloadEvents'])==count and pg.locator('.three-wrap.hidden').count()==0)
  try:
   pg.goto(url+'/',wait_until='domcontentloaded');load_project();group('plan');right('出力')
   candidate=a.phase=='candidate-stay-three-positive';assert name==('B' if candidate else 'A')
   if candidate:
    count=len(z['downloadEvents']);open_package();pg.wait_for_timeout(250)
    ck('W5 missing accepted plan disabled',len(z['downloadEvents'])==count and pg.locator('.three-wrap.hidden').count()==0 and package_button().is_disabled() and package.get_by_text('表示タブで動画計画を読み込んでください。',exact=True).is_visible())
   else:ck('current adopted baseline no package control',package.count()==0)
   set_template('プレゼン');group('plan');pre=dl('json','pre-acceptance');base=json.loads(pre.read_bytes())
   ck('independent native source canonical exact',capture_native_source(base)==CANON)
   flags=history_flags();group('three');same_three()
   if candidate:
    open_card();state('empty');import_sidecar(a.sidecar);state('current');expected=copy.deepcopy(recipe)
    ins=inspector('exterior');draft(ins);fill(ins,'目線 FL (mm)','1600.1');fill(ins,'焦点距離 (mm)','28');apply(ins)
    expected['shots'][0]['eyeHeightMm']=1600.1;expected['shots'][0]['lens']['focalLengthMm']=28;save_sidecar('accepted-edited',expected)
    ck('sidecar acceptance no native history action',history_flags()==flags)
   same_three();right('出力');same_three()
   if candidate:ck('accepted plan Output available in same Three view',pg.locator('button[data-group-value="three"]').get_attribute('aria-pressed')=='true')
   before=bundle('before');same_three()
   ck('native raw pre-acceptance and before-package exact',sha(pre)==sha(before['json']))
   before_glb=normal_glb('ordinary-before');same_three()
   policies=['include-registered','omit-cutaway'];legacy={policy:cg_direct(policy,'direct-legacy-'+policy)for policy in policies}
   for policy,path in legacy.items():z.setdefault('legacyDirectEvidence',{})[policy]=raw_cg(path.read_bytes(),policy,base)
   q=right('出力').locator('[data-role="cg-glb-disclosure"]');q.get_by_label('CG用GLBの天井方針',exact=True).select_option('include-registered')
   ck('no ceiling source: existing passive action remains disabled',not base['ceilings'] and q.get_by_role('button',name='標準白天井・補助発光なし（試作）',exact=True).is_disabled())
   direct={policy:cg_direct(policy,'direct-stable-'+policy,True)for policy in policies} if candidate else {}
   for policy,path in direct.items():z.setdefault('stableDirectEvidence',{})[policy]=raw_cg(path.read_bytes(),policy,base,True)
   same_three()
   if candidate:
    # Fresh drawer: actual user closes/reopens, no forced scroll/reset. Measure from visible Output tab/header.
    close();right('出力');same_three()
    summary=package.locator(':scope > summary')
    if not mobile and package.get_attribute('open') is not None:act(summary)
    expect(package).not_to_have_attribute('open','')
    reach(summary,'fresh-accepted-summary',require_fresh=True);count=len(z['downloadEvents']);act(summary);expect(package).to_have_attribute('open','')
    # Actual keyboard on already manually reached native summary, no hidden focus injection.
    summary.press('Enter',timeout=18000);expect(package).not_to_have_attribute('open','')
    summary.press('Space',timeout=18000);expect(package).to_have_attribute('open','')
    ck('native disclosure user input and keyboard Enter/Space without auto download',len(z['downloadEvents'])==count)
    expect(package_button()).to_be_enabled();pg.wait_for_timeout(250)
    ck('actual accepted package ready and no automatic download',len(z['downloadEvents'])==count and package.get_by_text('計画あり・出力時照合',exact=True).is_visible() and 'CGモデル（画像順安定化）＋カメラ計画・動画未生成'in package.inner_text())
    reach(package.get_by_label('動画制作パックの天井方針',exact=True),'ready-policy');reach(package_button(),'ready-action')
    z['controlMetrics']={n:{'bbox':q.bounding_box(),'computed':q.evaluate("e=>({minHeight:getComputedStyle(e).minHeight,minWidth:getComputedStyle(e).minWidth})")}for n,q in [('summary',package.locator(':scope > summary')),('policy',package.get_by_label('動画制作パックの天井方針',exact=True)),('button',package_button())]}
    ck('44px package native controls and no horizontal overflow',all(v['bbox'] and v['bbox']['height']>=44 and v['bbox']['width']>=44 for v in z['controlMetrics'].values())and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    packages={policy:package_download(policy,'package-'+policy,expected,base,direct[policy])for policy in direct};same_three()
    repeat=package_download('include-registered','package-repeat-include',expected,base,direct['include-registered'])
    ck('same explicit package repeat archive byte exact',sha(repeat)==sha(packages['include-registered']))
    ck('W5 package operations no native history action',history_flags()==flags);same_three()
    group('viewing');same_three()
    viewer=package_download('include-registered','package-viewer',expected,base,direct['include-registered'])
    ck('viewer package same source bytes; editing protected',sha(viewer)==sha(packages['include-registered'])and pg.locator('button[data-group-value="viewing"]').get_attribute('aria-pressed')=='true')
    group('editing');same_three()
   after=bundle('after');same_three();after_glb=normal_glb('ordinary-after');same_three()
   ck('ordinary seven raw exact including PNG',all(sha(before[k])==sha(after[k])for k in NORMAL if k!='pdf'))
   ck('ordinary PDF exact except predeclared trailer ID',pdfcanonical(before['pdf'])==pdfcanonical(after['pdf']))
   ck('ordinary GLB exact before/after package' if candidate else 'baseline ordinary GLB exact repeat',sha(before_glb)==sha(after_glb))
   ck('no native history action during independent scope',history_flags()==flags)
   ck('no page errors during user workflow',not z['errors'])
   z['terminal']='PASS';z['rawTerminal']='PASS';persist()
   if candidate:capture_package_final()
   else:z['capture']={'terminal':'NOT_APPLICABLE','scope':'A-only ordinary raw without sidecar or W5 UI'}
   persist();return
  except Exception as e:
   z['failure']=str(e);z['traceback']=traceback.format_exc()
   # Capture failure evidence only as bounded control, never whole viewport.
   try:
    if package.count()==1 and package.is_visible():
     path=d/'HOLD-package-control.png';package.screenshot(path=str(path),timeout=20000);z['screens']['HOLD-package-control']={'sha256':sha(path),'bytes':path.stat().st_size}
   except Exception:pass
   persist();raise
  finally:ctx.close();br.close();srv.shutdown()
 try:
  with sync_playwright()as pw:
   if a.phase=='candidate-stay-three-positive':arm(pw,'B',a.b_root)
   else:arm(pw,'A',a.a_root)
  cross('source/data/dist inventory unchanged',inv(a.a_root,'src')==ai and inv(a.b_root,'src')==bi and dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts') and dig(inv(a.a_root,'dist'))==a.a_dist and dig(inv(a.b_root,'dist'))==a.b_dist)
  key='B' if a.phase=='candidate-stay-three-positive' else 'A';r['rawTerminal']='PASS';r['captureTerminal']=r['arms'][key]['capture']['terminal']
  if key=='A':r['terminal']='W5B_FACADE_V2_BASELINE_ORDINARY_LEGACY_RAW_SCOPED_PASS_NO_SIDECAR'
  else:r['terminal']='W5B_FACADE_V2_STABLE_STAY_THREE_POSITIVE_B_ONLY_'+('SCOPED_PASS' if r['captureTerminal']=='PASS' else 'RAW_PASS_CAPTURE_HOLD')
  persist()

 except Exception:persist();raise
if __name__=='__main__':main()
