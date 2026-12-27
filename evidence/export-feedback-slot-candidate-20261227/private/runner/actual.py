"""A0/B/A1 public feedback-slot actual. Real success/neutral/error/long filename; no controlled recovery injection or ordinary A3 claim. Widths and arms separately."""
import argparse,functools,hashlib,http.server,json,re,socketserver,subprocess,sys,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
D=Path(__file__).resolve().parent;W=D.parent;P=argparse.ArgumentParser();P.add_argument('--width',type=int,choices=[1440,390,320],required=True);P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',type=Path,required=True);P.add_argument('--arm',choices=['A0','B','A1'],required=True);P.add_argument('--pins',type=Path,required=True);a=P.parse_args()
allPins=json.loads(a.pins.read_text());pin=allPins['base'];stage=allPins['stages']['B'if a.arm=='B'else'A'];R=Path(stage['path']);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();DIG=lambda d:hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def inv(ds):return {str(p.relative_to(R)):H(p)for d in ds for p in(R/d).rglob('*')if p.is_file()}
def verify_pins():
 s=inv(['src']);assert len(s)==stage['sourceCount'] and DIG(s)==stage['sourceDigest'] and DIG(inv(['assets','public','scripts']))==stage['dataDigest'] and DIG(inv(['dist']))==stage['distDigest'] and H(R/'dist/index.html')==stage['build']
 assert H(R/'assets/samples/business-samples-linked.json')==pin['bakeryAssetSource']
verify_pins();assert H(a.chrome)==pin['chromium'] and re.search(r'(?<![\d.])'+re.escape(pin['chromiumVersion'])+r'(?![\d.])',subprocess.run([str(a.chrome),'--version'],capture_output=True,text=True,check=True,timeout=15).stdout)
O=a.out.resolve();O.mkdir(parents=True,exist_ok=False);r={'scope':allPins['scope'],'outcome':'HOLD','width':a.width,'arm':a.arm,'pins':allPins,'pinsSHA256':H(a.pins),'runnerSHA256':H(Path(__file__)),'checks':{},'observations':{},'artifacts':{},'errors':[],'downloads':[],'packRequests':[],'browserClosed':False}
def persist():(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
def c(k,v):assert k not in r['checks'];r['checks'][k]=bool(v);persist();assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(R/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
B=None;pg=None
try:
 with sync_playwright()as pw:
  B=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  ctx=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440)
  ctx.route('**/*',lambda v:v.continue_()if v.request.url.startswith(origin+'/')or v.request.url.startswith(('blob:','data:'))else v.abort())
  pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time(pin['fixedTime']);pg.on('pageerror',lambda e:r['errors'].append(str(e)));pg.on('download',lambda d:r['downloads'].append(d.suggested_filename));pg.on('request',lambda req:r['packRequests'].append(req.url)if 'equipment-title-pdf-fonts/'in req.url else None)
  def btn(n,q=None):return (q if q is not None else pg).get_by_role('button',name=n,exact=True)
  def panel():return pg.locator('.right-panel')
  def close_mobile():
   drawer=pg.get_by_role('dialog',name='編集と検証',exact=True)
   if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click();expect(pg.locator('.panel-scrim:visible')).to_have_count(0);expect(drawer).not_to_be_visible();pg.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
  def tab(n):
   if not panel().is_visible():close_mobile();btn('編集パネルを開く').click();expect(panel()).to_be_visible()
   t=panel().get_by_role('tab',name=n,exact=True);t.click();expect(t).to_have_attribute('aria-selected','true');return panel()
  def output():return tab('出力')
  def target(k):
   if k=='equipment-summary':return panel().locator('[data-role="equipment-drawing-overview"] > summary')
   return panel().locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^JSON プロジェクト保存'))
  body=lambda:panel().locator(':scope > .tab-body')
  status=lambda:panel().locator('.export-message')
  def shot(name):
   p=O/(name+'.png');pg.screenshot(path=str(p),caret='initial');r['artifacts'][p.name]=H(p);persist()
  def settle():pg.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");pg.wait_for_timeout(100)
  # Read only: never assign scrollTop, call scrollIntoView, focus internal nodes,
  # synthesize DOM events or inject CSS. Public wheel gestures move real tab scroll.
  def align(k):
   loc=target(k);expect(loc).to_have_count(1);expect(loc).to_be_visible();expect(body()).to_have_count(1)
   log=[]
   for _ in range(8):
    t=loc.bounding_box();v=body().bounding_box();assert t and v
    delta=t['y']-(v['y']+8);st=body().evaluate('e=>({top:e.scrollTop,available:e.scrollHeight-e.clientHeight})');log.append({'delta':delta,'scrollTop':st['top'],'maxScroll':st['available']})
    if abs(delta)<=2:break
    x=v['x']+max(12,min(v['width']-20,v['width']*.7));y=v['y']+v['height']*.55
    pg.mouse.move(x,y);pg.mouse.wheel(0,round(delta));settle()
   t=loc.bounding_box();v=body().bounding_box();assert t and v;return {'steps':log,'relativeTop':t['y']-v['y'],'aligned':abs(t['y']-v['y']-8)<=2}
  def measure(k):
   return target(k).evaluate('''e=>{const body=e.closest('.tab-body'),panel=e.closest('.right-panel'),msg=panel.querySelector('.export-message');const rect=x=>x?x.getBoundingClientRect().toJSON():null;const t=rect(e),v=rect(body),s=rect(msg),clip=(a,b)=>({x0:Math.max(a.left,b.left),y0:Math.max(a.top,b.top),x1:Math.min(a.right,b.right),y1:Math.min(a.bottom,b.bottom)}),usable=clip(t,v),inter=s?clip(t,s):null;
 const inside=(p,r)=>p.x>=r.x0&&p.x<r.x1&&p.y>=r.y0&&p.y<r.y1;const hit=(x,y)=>{const el=document.elementFromPoint(x,y);return{x,y,target:!!el&&e.contains(el),status:!!el&&!!msg&&msg.contains(el),tag:el?.tagName??null,role:el?.getAttribute('role')??null}};const points=[];for(const fx of [.15,.5,.85])for(const fy of [.15,.5,.85]){const x=usable.x0+(usable.x1-usable.x0)*fx,y=usable.y0+(usable.y1-usable.y0)*fy;if(usable.x1>usable.x0&&usable.y1>usable.y0)points.push(hit(x,y));}
 if(inter&&inter.x1>inter.x0&&inter.y1>inter.y0){const p={x:(inter.x0+inter.x1)/2,y:(inter.y0+inter.y1)/2};if(inside(p,usable))points.push(hit(p.x,p.y));}
 return{target:t,body:v,status:s,statusRole:msg?.getAttribute('role')??null,ariaAtomic:msg?.getAttribute('aria-atomic')??null,statusText:msg?.textContent??null,statusClass:msg?.className??null,hostRect:rect(panel.querySelector('[data-role=export-feedback-host]')),hostOwnsStatus:!!msg&&!!msg.closest('[data-role=export-feedback-host]'),statusBodyIntersectionArea:s?Math.max(0,Math.min(s.right,v.right)-Math.max(s.left,v.left))*Math.max(0,Math.min(s.bottom,v.bottom)-Math.max(s.top,v.top)):0,bodyScrollTop:body.scrollTop,outerScrollTop:panel.scrollTop,bodyScrollHeight:body.scrollHeight,bodyClientHeight:body.clientHeight,statusCount:panel.querySelectorAll('.export-message').length,hitPoints:points,intersectionArea:inter?Math.max(0,inter.x1-inter.x0)*Math.max(0,inter.y1-inter.y0):0,blocked:points.some(x=>x.status&&!x.target)};}''')
  def observe(phase,k):
   key=phase+'-'+k;aligned=align(k);m=measure(k);r['observations'][key]={'alignment':aligned,'geometry':m};persist();c(key+'-public-wheel-alignment',aligned['aligned']);shot(key);return m
  def json_download(key):
   b=target('json-action');expect(b).to_be_enabled()
   with pg.expect_download(timeout=60000)as dl:b.click()
   f=O/(key+'.json');dl.value.save_as(str(f));r['artifacts'][f.name]=H(f);persist();expect(status()).to_have_count(1);expect(status()).to_have_text('JSONを書き出しました');expect(status()).to_have_attribute('role','status');expect(status()).to_have_attribute('aria-atomic','true');return f
  pg.goto(origin+'/',wait_until='domcontentloaded');out=output();menu=out.get_by_role('combobox',name='業態別設計サンプル');menu.select_option('bakery');btn('選択中の業態サンプルを読み込む',out).click();btn('読み込んで置き換える').click();close_mobile();pg.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
  # Reset the *existing* ExportPanel message by real output tab unmount/remount.
  tab('表示');output();expect(status()).to_have_count(0);expect(panel().locator('[data-role="equipment-drawing-overview"]')).not_to_have_attribute('open','')
  r['observations']['publicPreconditions']={'ordinaryStatusAbsent':True,'equipmentClosed':True};persist()
  NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
  def normal(pre):
   q=panel().locator('[data-role="standard-plan-exports"]');out={}
   for ext,label in NORMAL.items():
    b=q.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(b).to_have_count(1);expect(b).to_be_enabled()
    with pg.expect_download(timeout=60000)as dl:b.click()
    f=O/(pre+'.'+ext);dl.value.save_as(str(f));r['artifacts'][f.name]=H(f);out[ext]=f;persist()
   return out
  normals0=normal('normal-before');tab('表示');output();expect(status()).to_have_count(0)
  host=panel().locator('[data-role="export-feedback-host"]')
  c('host-only-candidate-and-empty-zero',host.count()==0 if a.arm!='B'else host.count()==1 and host.evaluate('e=>e.getBoundingClientRect().height===0&&!e.hasChildNodes()'))
  targets=['equipment-summary','json-action'];base={k:observe('no-message',k)for k in targets}
  for k,m in base.items():c('no-message-'+k+'-hit-clear',m['statusCount']==0 and len(m['hitPoints'])>=9 and all(x['target']and not x['status']for x in m['hitPoints']))
  prior=Path(W/f'equipment-export-feedback-aonly-{a.width}/receipt.json');oldAudit=json.loads((W/'equipment-export-feedback-aonly-all3-independent-1828.json').read_text());assert H(prior)==oldAudit[str(a.width)]['receiptSHA'] and H(W/'equipment-export-feedback-aonly-all3-independent-1828.json')==allPins['aOnlyPriorAuditSHA256'];pr=json.loads(prior.read_text())
  for k,m in base.items():
   oldm=pr['observations']['no-message-'+k]['geometry'];c('no-message-body-and-target-geometry-exact-prior-'+k,m['body']==oldm['body']and m['target']==oldm['target'])
  first=json_download('before');doc=json.loads(first.read_text());c('actual-original-bakery-canonical',H(first)==pin['priorGoldenJson']and doc['project']['id']=='business-sample-bakery'and len(doc['fixtures'])==8 and len(doc['project']['planningReference']['gaps'])==8)
  active={k:observe('real-success',k)for k in targets}
  for k,m in active.items():c('real-status-'+k+'-exact-shared-semantics',m['statusCount']==1 and m['statusRole']=='status'and m['ariaAtomic']=='true'and m['statusText']=='JSONを書き出しました');c('same-target-viewport-offset-'+k,abs((m['target']['y']-m['body']['y'])-(base[k]['target']['y']-base[k]['body']['y']))<=4)
  if a.arm=='B':
   for k,m in active.items():
    c('success-no-overlap-hit-clear-'+k,m['hostOwnsStatus'] and m['statusBodyIntersectionArea']==0 and m['intersectionArea']==0 and not m['blocked'] and all(x['target']for x in m['hitPoints']) and m['body']['height']>=44)
    c('success-host-height-is-reserved-'+k,m['hostRect'] is not None and abs(base[k]['body']['height']-m['body']['height']-m['hostRect']['height'])<=1)
   align('equipment-summary');summary=target('equipment-summary');summary.click();expect(panel().locator('[data-role="equipment-drawing-overview"]')).to_have_attribute('open','');summary.press('Space');expect(panel().locator('[data-role="equipment-drawing-overview"]')).not_to_have_attribute('open','');c('success-summary-native-open-close-focus',summary.evaluate('e=>e===e.ownerDocument.activeElement'))
  else:
   for k,m in active.items():c('A-status-obstruction-retained-'+k,m['intersectionArea']>=1 and m['blocked'])
  # Use the normal button from a safe native scroll location for second export.
  # Align measured action near body midpoint (real wheel) so no sticky obstruction.
  t=target('json-action').bounding_box();v=body().bounding_box();assert t and v;pg.mouse.move(v['x']+v['width']*.65,v['y']+v['height']*.5);pg.mouse.wheel(0,round(t['y']-(v['y']+v['height']*.5)));settle()
  after=json_download('after');c('json-raw-before-after-exact',first.read_bytes()==after.read_bytes())
  # Existing public import paths produce real neutral and error, no injected response.
  def actual_message(case,text,role):
   m=observe(case,'equipment-summary');c(case+'-actual-role-text-one',m['statusCount']==1 and m['statusRole']==role and m['ariaAtomic']=='true'and m['statusText']==text)
   if a.arm=='B':c(case+'-reserved-no-overlap-hit-clear',m['hostOwnsStatus']and m['statusBodyIntersectionArea']==0 and m['intersectionArea']==0 and not m['blocked']and all(x['target']for x in m['hitPoints']) and m['body']['height']>=44)
  output();menu=panel().get_by_role('combobox',name='業態別設計サンプル');menu.select_option('bakery');btn('選択中の業態サンプルを読み込む',panel()).click();pg.get_by_role('dialog').filter(has_text='JSONでドキュメント全体を置き換えますか？').get_by_role('button',name='キャンセル',exact=True).click();expect(status()).to_have_text('読み込みをキャンセルしました');actual_message('neutral','読み込みをキャンセルしました','status')
  inp=panel().locator('input[type=file][accept*="json"]');expect(inp).to_have_count(1);inp.set_input_files({'name':'invalid-synthetic.json','mimeType':'application/json','buffer':b'not-json'});expect(status()).to_have_text('読み込みに失敗: 対応していない形式です');actual_message('error','読み込みに失敗: 対応していない形式です','alert')
  # Legitimate long filename, exact already-authored synthetic document, no new data.
  longname='設計検証資料_'+('長い資料名確認'*8)+'.json';inp.set_input_files({'name':longname,'mimeType':'application/json','buffer':first.read_bytes()});btn('読み込んで置き換える').click();expect(status()).to_have_text('「'+longname+'」を読み込みました');actual_message('long-success','「'+longname+'」を読み込みました','status')
  tab('表示');output();expect(status()).to_have_count(0);c('tab-close-host-empty-no-stale-message',host.count()==0 if a.arm!='B'else host.count()==1 and host.evaluate('e=>e.getBoundingClientRect().height===0&&!e.hasChildNodes()'))
  lifecycle=json_download('lifecycle');c('lifecycle-source-exact',lifecycle.read_bytes()==first.read_bytes())
  if a.width==1440:btn('編集パネルを閉じる').click()
  else:close_mobile()
  expect(panel()).not_to_be_visible();expect(pg.locator('.export-message')).to_have_count(0);btn('編集パネルを開く').click();expect(panel()).to_be_visible();output();expect(status()).to_have_count(0);c('drawer-close-no-stale-host',host.count()==0 if a.arm!='B'else host.count()==1 and host.evaluate('e=>e.getBoundingClientRect().height===0&&!e.hasChildNodes()'))
  normals1=normal('normal-after');c('ordinary-six-raw-before-after',all(normals0[k].read_bytes()==normals1[k].read_bytes()for k in NORMAL))
  c('only-15-normal-downloads-no-pack-no-page-errors',len(r['downloads'])==15 and not r['packRequests']and not r['errors']);c('no-live-3d',pg.locator('canvas[aria-label*="3D"]').count()==0)
  r['outcome']='PASS_FEEDBACK_SLOT_NAMED_CURRENT_MESSAGES_ONLY' 
except Exception as e:
 r['failure']=str(e);r['traceback']=traceback.format_exc()
 if pg:
  try:pg.screenshot(path=str(O/'terminal-HOLD.png'));r['artifacts']['terminal-HOLD.png']=H(O/'terminal-HOLD.png')
  except Exception:pass
finally:
 if B:
  try:B.close()
  except Exception:pass
 srv.shutdown();srv.server_close();r['browserClosed']=True
 try:verify_pins();r['sourceUnchanged']=True
 except Exception:r['sourceUnchanged']=False;r['outcome']='HOLD'
 persist();print(r['outcome'],len(r['checks']),r.get('observedObstructionTargets',[]),flush=True)
sys.exit(0 if r['outcome'].startswith('PASS')else 1)
