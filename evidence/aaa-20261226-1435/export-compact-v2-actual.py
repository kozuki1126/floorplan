"""Public standard export UI compact A0/B/A1, no WebGL. Actual six raw normal downloads; optional A3 raster PDF media-box + fixed-dpi pixel equivalence (no raw PDF byte promise). Other formats UI-only."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,struct,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE_BUILD='82643e3b2e701e2e9efc7b1d44eb62a34583a27c3127b2eaa881f8680c393c63'
CANDIDATE_BUILD='f5fb56c716ef8cec6f624a6f9ee01b8813904f0bef24664130416cc3e1004a17'
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
COMMON_SOURCE_SHA='10dd2424179459ffd80330a4ab846406622c3c47de0108d491cbc4b1d9154e16'
PINS=json.loads("{\"src/components/ExportPanel.tsx\":[\"b3706050bc21570e4c7e4b797cce7ed5f6d50a79\",\"8bab7a62c587a09727035cfd44d2af9d43dc9a93\"],\"src/components/ExportPanelStandardCompact.css\":[null,\"8bfa7009beeddd37709c050c6cd214067cd286fe\"],\"src/components/ExportPanelStandardCompact.test.ts\":[null,\"5ca0347609024ad1653d4e2df78fb8f9883a2b56\"],\"src/components/PresentationQualityCopy.test.tsx\":[\"02b89a19d956039cb7c302ee02784643209cdf0d\",\"f36b45bfe01b7db50b736a99b0f5923cd3b72554\"]}")
NOTES=json.loads("{\"JSON\":[\"プロジェクト保存・再読込用\",\"プロジェクト保存・再読込\"],\"SVG図面\":[\"A3・標準尺度・mm寸法\",\"A3・標準尺度・mm寸法\"],\"PNG画像\":[\"A3比率・縮尺バー付き\",\"A3比率・縮尺バー付き\"],\"3DビューPNG\":[\"現在の3D視点画像・軽量／代理表示の場合あり\",\"現在の3D視点画像・軽量／代理表示の場合あり\"],\"DXF\":[\"R12・1単位=1m／取込時にm指定・自動倍率非保証\",\"R12・1単位=1m／取込m指定・自動倍率非保証\"],\"A3設計図PDF\":[\"標準尺度・100%印刷用（規格適合未認証）\",\"標準尺度・100%印刷／規格適合未認証\"],\"PDFレポート\":[\"A4計画レポート\",\"A4計画レポート\"],\"面積表CSV\":[\"階ID・階名付きゾーン一覧\",\"階ID・階名／ゾーン一覧\"],\"什器表CSV\":[\"階ID・階名付き什器一覧\",\"階ID・階名／什器一覧\"],\"仕様根拠CSV\":[\"現在階・登録寸法差／価格出典（参考）\",\"現在階・登録寸法差／価格出典（参考）\"],\"全館什器台帳PDF\":[\"全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ\",\"全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ\"],\"GLB 3Dモデル\":[\"単位m・内蔵実寸モデルは表示LODに関わらず近景原本\",\"単位m・内蔵実寸モデルは表示LODに関わらず近景原本\"],\"ZIP一括\":[\"図面+資料+3D一式\",\"図面+資料+3D一式\"]}")
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--baseline-receipt',type=Path);P.add_argument('--baseline-receipt-sha');P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--a3',action='store_true',help='actual A3 PDF, independent 72dpi raster equivalence + A3 media size');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
git=lambda p:hashlib.sha1(b'blob '+str(len(b:=p.read_bytes())).encode()+b'\0'+b).hexdigest()
assert dist.parent==D and sha(dist/'index.html')==a.expected_build_sha==(CANDIDATE_BUILD if a.lane=='B' else BASE_BUILD)
assert sha(Path(a.chrome))==BROWSER_SHA
def pinned():
 paths=[f for k in ('src','assets')for f in (D/k).rglob('*')if f.is_file() and not f.is_symlink()]
 paths.extend(D/n for n in ('index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts')if (D/n).is_file())
 inv={str(x.relative_to(D)):git(x)for x in paths}
 return len(inv)==(1293 if a.lane=='B' else 1291) and all(inv.get(f)==hs[1 if a.lane=='B' else 0]for f,hs in PINS.items()) and hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in PINS},sort_keys=True,separators=(',',':')).encode()).hexdigest()==COMMON_SOURCE_SHA
assert pinned()
assert sha(D/'assets/samples/business-samples-linked.json')=='f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15'
assert not O.exists();O.mkdir(parents=True)
r={'scope':'standard export UI + six actual normal downloads; A3 optional, other 3D/GLB/ZIP/PNG/PDF report buttons UI-only','commonSourceSha':COMMON_SOURCE_SHA,'browserSha':BROWSER_SHA,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'a3':a.a3,'clock':'2026-12-25T13:35:00.000Z','checks':{},'screens':{},'downloads':{},'layout':{},'q':{},'errors':{}}
baseline=None
if a.lane!='A0':
 assert a.baseline_receipt and a.baseline_receipt_sha and sha(a.baseline_receipt)==a.baseline_receipt_sha
 baseline=json.loads(a.baseline_receipt.read_text());r['baselineReceiptSha']=a.baseline_receipt_sha
 assert baseline['lane']=='A0' and baseline['build']==BASE_BUILD and baseline['commonSourceSha']==COMMON_SOURCE_SHA and baseline['browserSha']==BROWSER_SHA and baseline['pass'] and baseline['sourcePinPreserved'] and all(baseline['checks'].values()) and not baseline['errors'] and all(baseline[k]==r[k] for k in ('width','a3','clock'))
 for name,meta in baseline['downloads'].items():
  f=a.baseline_receipt.parent/name;assert f.is_file() and sha(f)==meta['sha256'] and f.stat().st_size==meta['bytes']
else:assert a.baseline_receipt is None and a.baseline_receipt_sha is None
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':'JSON','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
H=900 if a.width==1440 else 844 if a.width==390 else 680
try:
 with sync_playwright() as pw:
  B=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  assert B.version=='158.0.8127.0';r['browserVersion']=B.version
  C=B.new_context(viewport={'width':a.width,'height':H},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
  C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
  pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({'pageerror':str(e)}))
  pg.add_init_script("""window.__exportAudit=[];window.addEventListener('floorplan:export-performance',e=>window.__exportAudit.push({label:e.detail.label,phase:e.detail.phase}));""")
  def btn(t,scope=None):return (pg if scope is None else scope).get_by_role('button',name=t,exact=True)
  def close_drawer():
   scrim=pg.locator('.panel-scrim')
   if scrim.count() and scrim.is_visible():
    drawer=pg.locator('.right-panel[role="dialog"]')
    if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click()
    else:pg.keyboard.press('Escape')
    scrim.wait_for(state='hidden');pg.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
  def right():
   p=pg.locator('.right-panel')
   if p.count()and p.is_visible():return p
   if a.width!=1440:close_drawer()
   btn('編集パネルを開く').click();expect(p).to_be_visible();return p
  def tab(t):
   p=right();p.get_by_role('tab',name=t,exact=True).click();return p
  def state():
   return pg.evaluate("""()=>{const b=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.scrollTop,e.scrollLeft]};const p=document.querySelector('.right-panel'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:[visualViewport.width,visualViewport.height,visualViewport.scale],right:b(p),tab:p?.querySelector('[role="tab"][aria-selected="true"]')?.textContent,prototype:document.querySelector('[data-role="prototype-plan-exports"]')?.open,active:[f?.tagName,f?.textContent,f?.getAttribute('role')]}}""")
  def capture(name,loc):
   loc.scroll_into_view_if_needed();expect(loc).to_be_visible();b=loc.bounding_box();ck('anchor-'+name,b and b['height']>0 and b['x']>=0 and b['x']+b['width']<=a.width+1 and b['y']<H and b['y']+b['height']>0)
   pre=state();f=O/(name+'.png');pg.screenshot(path=str(f),full_page=False);post=state();size=list(struct.unpack('>II',f.read_bytes()[16:24]));r['screens'][f.name]={'sha256':sha(f),'pre':pre,'post':post,'size':size}
   ck('capture-'+name,pre==post and size==[a.width,H] and pre['viewport']==[a.width,H])
  def standard(label):
   note=NOTES[label][0];loc=grid.get_by_role('button',name=re.compile('^'+re.escape(label)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1);return loc
  def retain(f):
   r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size}
  def dl(label,name,keyboard=False):
   l=standard(label);expect(l).to_be_enabled()
   prev=len(pg.evaluate('window.__exportAudit'))
   with pg.expect_download(timeout=90000) as ev:
    if keyboard:l.focus();pg.keyboard.press('Enter')
    else:l.click()
   f=O/name;ev.value.save_as(str(f));retain(f);ck(name+'-download-nonempty',f.stat().st_size>0)
   expect(grid).to_have_attribute('aria-busy','false')
   events=pg.evaluate('window.__exportAudit')[prev:];ck(name+'-busy-complete',[e['phase']for e in events]==['busy-painted','complete'] and all(e['label']==label for e in events))
   ck(name+'-message-success',pg.locator('.export-message.success').count()==1)
   return f
  try:
   pg.goto(origin+'/',wait_until='domcontentloaded');p=tab('出力')
   menu=p.get_by_role('combobox',name='業態別設計サンプル');menu.select_option('bakery');btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
   p=tab('出力');grid=p.locator('[data-role="standard-plan-exports"]');prototype=p.locator('[data-role="prototype-plan-exports"]');summary=prototype.locator('summary');equipment=p.get_by_role('region',name='単体機器外形図（試作）')
   expect(grid).to_be_visible();expect(grid.locator('button')).to_have_count(13);ck('prototype-default-closed',not prototype.evaluate('e=>e.open'))
   # All original accessible names and order; no duplicate note in accessible name.
   for i,(label,(full,short)) in enumerate(NOTES.items()):
    l=standard(label);ck('ax-order-'+str(i),l.evaluate('(e,i)=>e===e.parentElement.children[i]',i));expect(l).to_be_enabled()
    visible=l.locator('small');expect(visible).to_have_text(short if a.lane=='B' else full)
    if a.lane=='B' and short!=full:
     ck('full-ax-note-'+str(i),visible.get_attribute('aria-hidden')=='true' and visible.get_attribute('title')==full and l.locator('.sr-only').count()==1 and l.locator('.sr-only').inner_text()==full)
   r['standardAXSnapshot']=grid.aria_snapshot();r['q']['standardNames']=[label+' '+full for label,(full,_) in NOTES.items()]
   r['q']['warnings']=p.locator('section.panel-block.grow > p.hint').all_inner_texts()
   ck('JIS-noncertification-visible',any('JIS A 0150' in x and '認証は未取得' in x for x in r['q']['warnings']))
   ck('all-output-warning-visible',any('施工・申請用の最終成果物ではありません' in x for x in r['q']['warnings']))
   ck('DXF-unit-and-noncertification',all(x in standard('DXF').locator('small').inner_text()for x in ('1単位=1m','自動倍率非保証')))
   ck('A3-scale-visible',all(x in standard('A3設計図PDF').locator('small').inner_text()for x in ('標準尺度','100%印刷','規格適合未認証')))
   ck('3D-proxy-visible','代理表示の場合あり'in standard('3DビューPNG').locator('small').inner_text())
   ck('GLB-prime-visible',all(x in standard('GLB 3Dモデル').locator('small').inner_text()for x in ('単位m','近景原本')))
   r['q']['equipmentAX']=equipment.aria_snapshot();ck('equipment-five',equipment.locator('button.export-item').count()==5);ck('equipment-mm-warning','CAD取込単位mm（建築DXFはm）' in equipment.inner_text())
   r['layout']=grid.evaluate("""e=>({height:e.getBoundingClientRect().height,width:e.clientWidth,scrollWidth:e.scrollWidth,buttons:[...e.querySelectorAll('button')].map(b=>{let r=b.getBoundingClientRect(),s=b.querySelector('small'),t=b.querySelector('.export-text');return {w:r.width,h:r.height,scroll:b.scrollWidth,client:b.clientWidth,note:getComputedStyle(s).fontSize,label:getComputedStyle(t).fontSize,smallWidth:s.getBoundingClientRect().width,smallScroll:s.scrollWidth,smallClient:s.clientWidth}}),rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,panelWidth:document.querySelector('.right-panel').clientWidth,panelScroll:document.querySelector('.right-panel').scrollWidth})""")
   l=r['layout'];ck('grid-no-horizontal-overflow',l['scrollWidth']<=l['width']+1 and l['rootScroll']<=l['rootWidth']+1 and l['panelScroll']<=l['panelWidth']+1)
   ck('all-format-content-contained',all(x['scroll']<=x['client']+1 and x['smallScroll']<=x['smallClient']+1 for x in l['buttons']))
   if a.lane=='B':ck('all13-min44',all(x['w']>=44 and x['h']>=44 for x in l['buttons']))
   capture('standard-start',standard('JSON'));capture('A3-target',standard('A3設計図PDF'));capture('standard-end',standard('ZIP一括'))
   # Existing prototype keyboard access, six buttons exact and close.
   summary.scroll_into_view_if_needed();summary.focus();pg.keyboard.press('Space');ck('prototype-space-opens',prototype.evaluate('e=>e.open'));expect(prototype.locator('button')).to_have_count(6)
   r['q']['prototypeAX']=prototype.aria_snapshot();r['q']['prototypeButtons']=prototype.locator('button').all_inner_texts();ck('prototype-warning-visible','非正本・規格／施工未認証' in summary.inner_text())
   pg.keyboard.press('Tab');ck('prototype-first-tab',prototype.locator('button').first.evaluate('e=>e===document.activeElement'));pg.keyboard.press('Shift+Tab');ck('prototype-return-summary',summary.evaluate('e=>e===document.activeElement'));pg.keyboard.press('Enter');ck('prototype-enter-closes',not prototype.evaluate('e=>e.open'))
   before=dl('JSON','before.json',True);doc=json.loads(before.read_text());ck('exact-bakery-source',doc['project']['id']=='business-sample-bakery' and len(doc['fixtures'])==8 and len(doc['zones'])==4)
   for ext,label in exports.items():
    if ext!='json':dl(label,'normal.'+ext)
   if a.a3:
    pdf=dl('A3設計図PDF','A3.pdf');info=subprocess.check_output(['pdfinfo',str(pdf)],text=True)
    size=re.search(r'Page size:\s*([\d.]+) x ([\d.]+) pts',info);pages=re.search(r'Pages:\s*(\d+)',info)
    ck('A3-landscape-one-page',size is not None and pages is not None and int(pages[1])==1 and abs(float(size[1])-420/25.4*72)<1 and abs(float(size[2])-297/25.4*72)<1)
    subprocess.run(['pdftoppm','-f','1','-l','1','-r','72','-singlefile','-png',str(pdf),str(O/'A3-raster')],check=True);raster=O/'A3-raster.png';retain(raster);r['q']['A3-page-size']=[float(size[1]),float(size[2])]
   after=dl('JSON','after.json');ck('same-plan-no-write',before.read_bytes()==after.read_bytes())
   if baseline:
    ck('exact-nontarget-and-AX',r['q']==baseline['q'])
    ck('no-font-shrink',all(x['note']==y['note'] and x['label']==y['label'] for x,y in zip(l['buttons'],baseline['layout']['buttons'])))
    for name,m in r['downloads'].items():
     if name=='A3.pdf':continue # PDF raw metadata may differ; compare actual fixed DPI raster and A3 media size above.
     ck('A0-exact-'+name,m==baseline['downloads'][name])
    old=baseline['layout']['height'];new=l['height']
    r['layoutDelta']={'A0':old,'current':new,'reductionPx':old-new,'reductionRatio':(old-new)/old}
    if a.lane=='B':
     ck('grid-height-nonincreasing',new<=old);ck('grid-height-material-reduction',old-new>=60 or (old-new)/old>=.10)
    else:ck('A1-grid-height-exact',new==old)
  except Exception as e:
   r['errors']['actual']=repr(e)
   try:pg.screenshot(path=str(O/'HOLD.png'),full_page=False)
   except Exception:pass
  finally:C.close();B.close()
except Exception as e:r['errors']['fatal']=repr(e)
finally:
 srv.shutdown();r['sourcePinPreserved']=pinned();r['pass']=not r['errors'] and bool(r['checks']) and all(r['checks'].values()) and r['sourcePinPreserved'];(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({'pass':r['pass'],'checks':len(r['checks']),'errors':r['errors'],'layout':r.get('layoutDelta',r['layout'])},ensure_ascii=False));sys.exit(0 if r['pass']else 1)
