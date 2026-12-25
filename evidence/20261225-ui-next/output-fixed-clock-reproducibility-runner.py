"""Plan export density A/B, local disposable Chromium 2D viewport emulation.
Default layout all 3 widths; full 2D actual output comparison at --output-widths 1440.
GPU-dependent standard actions are counted/visible, NOT executed or certified here."""
import argparse,hashlib,json,re,traceback,threading,http.server,socketserver,functools,zipfile,io
from pathlib import Path
import fitz
from PIL import Image
from playwright.sync_api import sync_playwright,expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build-sha',required=True)
a.add_argument('--mode',choices=['baseline','candidate'],required=True)
a.add_argument('--case',choices=['nkb','bl007'],default='nkb')
a.add_argument('--input',type=Path)
a.add_argument('--out',type=Path,required=True);a.add_argument('--baseline-receipt',type=Path)
a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320])
a.add_argument('--output-widths',nargs='*',type=int,choices=[1440,390,320],default=[1440])
args=a.parse_args();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
if args.input is None:args.input=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json' if args.case=='nkb' else '/tmp/bl007-next/actual/core2d-v1/loaded.json')
assert set(args.output_widths)<=set(args.widths)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
hsh=lambda b:hashlib.sha256(b).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build_sha
doc=json.loads(args.input.read_text());expected_counts=(11,4) if args.case=='nkb' else (17,6)
assert (len(doc['fixtures']),len(doc['zones']))==expected_counts and not doc['walls']
equipment_model='NKB-120' if args.case=='nkb' else '61-830-2-1'
wall=json.loads(json.dumps(doc));wall['project']['id']='qa-export-one-wall-'+args.case;wall['project']['name']='QA 壁展開出力比較専用 '+args.case;wall['project'].pop('planningReference',None)
wall['walls']=[dict(id='qa-wall-export',name='QA 壁',levelId='level_ground',start={'x':0,'y':1},end={'x':4,'y':1},thickness=.12,height=2.8,baseOffset=0,materialId='mat_wall_white',phase='new',locked=False)]
pwall=out/'synthetic-one-wall.json';pwall.write_text(json.dumps(wall,ensure_ascii=False))
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.mode=='candidate':assert base and base['pass']and base['inputSha256']==sha(args.input)and base['wallSha256']==sha(pwall)and base['scopeWidths']==args.widths and base['outputWidths']==args.output_widths and base['case']==args.case
normal=['JSON','SVG図面','PNG画像','3DビューPNG','DXF','A3設計図PDF','PDFレポート','面積表CSV','什器表CSV','全館什器台帳PDF','GLB 3Dモデル','ZIP一括']
trials=['灰色図面SVG（試作）','灰色A3 PDF（試作）','A3寸法線ベクターPDF（試作）','壁展開図ZIP（試作）','壁展開図A3 PDF（試作）','壁展開図 Hybrid PDF（試作）']
equipment=['単体機器SVG（試作）','単体機器PDF（試作）','単体機器DXF（試作）','単体寸法オブジェクトDXF（試作）']
baseline_order=normal[:2]+trials[:1]+normal[2:6]+trials[1:3]+normal[6:9]+trials[3:]+normal[9:]
r={'reproducibilityClock':{'fixedDateUTC':'2026-12-25T13:35:00.000Z','publicPlaywrightAPI':'page.clock.set_fixed_time','timers':'real running; Date.now/new Date fixed for raw A/B export identity only'},'mode':args.mode,'case':args.case,'scopeWidths':args.widths,'outputWidths':args.output_widths,'buildSha256':args.expected_build_sha,'inputSha256':sha(args.input),'wallSha256':sha(pwall),'checks':{},'details':{},'errors':[],'widths':{},'artifacts':{},'gpuPending':['3DビューPNG','PDFレポート（3D画像収録）','GLB 3Dモデル','ZIP一括'],'scope':'Chromium 2D viewport emulation. No physical device/Windows/IME/native GPU or JIS/installation certification.'}
def check(k,v,d=None):
 r['checks'][k]=bool(v)
 if d is not None:r['details'][k]=d
 assert v,k+': '+str(d)
def canon_json(p):return {k:v for k,v in json.loads(p.read_text()).items()if k!='updatedAt'}
def normalize_object(x):
 if isinstance(x,bytes):return {'binarySha256':hsh(x),'bytes':len(x)}
 if isinstance(x,dict):return {str(k):normalize_object(v)for k,v in sorted(x.items(),key=lambda v:str(v[0]))}
 if isinstance(x,(tuple,list)):return [normalize_object(v)for v in x]
 if isinstance(x,(fitz.Point,fitz.Rect,fitz.Quad,fitz.Matrix)):return repr(x)
 if isinstance(x,(str,int,float,bool,type(None))):return x
 return repr(x)
def json_hash(x):return hsh(json.dumps(normalize_object(x),ensure_ascii=False,sort_keys=True,separators=(',',':')).encode())
def pdf_receipt(p):
 data=p.read_bytes();meta={}
 # Diagnostic-only exact syntax normalization of two known PDF metadata tokens.
 # A/B gate below ALSO requires deterministic file ID and full metadata/lineage equality.
 dates=re.findall(rb'/(?:CreationDate|ModDate)\s*\(D:[^)\r\n]+\)',data)
 ids=re.findall(rb'/ID\s*\[\s*<[0-9A-Fa-f]{32}>\s*<[0-9A-Fa-f]{32}>\s*\]',data)
 norm=re.sub(rb'/(CreationDate|ModDate)\s*\(D:[^)\r\n]+\)',rb'/\1 (D:REDACTED-DIAGNOSTIC)',data)
 norm=re.sub(rb'/ID\s*\[\s*<[0-9A-Fa-f]{32}>\s*<[0-9A-Fa-f]{32}>\s*\]',b'/ID [ <DIAGNOSTIC> <DIAGNOSTIC> ]',norm)
 with fitz.open(p)as pdf:
  meta=pdf.metadata;pages=[]
  for page in pdf:
   pix=page.get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=False)
   pages.append({'mediaBox':list(page.mediabox),'cropBox':list(page.cropbox),'rotation':page.rotation,
    'pixels':[pix.width,pix.height,hsh(pix.samples)],'text':page.get_text('text'),'wordsSha256':json_hash(page.get_text('words')),
    'vectorsSha256':json_hash(page.get_drawings()),'imagesSha256':json_hash(page.get_image_info(hashes=True,xrefs=False))})
 return {'rawSha256':hsh(data),'bytes':len(data),'diagnosticNormalizedSha256':hsh(norm),'dateTokens':[x.decode('ascii')for x in dates],'idTokens':[x.decode('ascii')for x in ids],'metadata':meta,'pages':pages}
def artifact_receipt(p):
 ext=p.suffix.lower();d={'bytes':p.stat().st_size,'sha256':sha(p)}
 if ext=='.pdf':d['pdf']=pdf_receipt(p)
 elif ext=='.png':
  im=Image.open(p).convert('RGBA');d['png']={'size':list(im.size),'pixelSha256':hsh(im.tobytes())}
 elif ext=='.zip':
  with zipfile.ZipFile(p)as z:
   assert z.testzip()is None
   d['zip']={'entries':[{'name':i.filename,'bytes':i.file_size,'crc32':i.CRC,'date':list(i.date_time),'sha256':hsh(z.read(i.filename))}for i in z.infolist()]}
 return d
def equal_artifacts(a,b):
 if 'pdf'in a:
  p,q=a['pdf'],b['pdf']
  # All semantic content AND stable lineage fields must match. Diagnostic normalization
  # is not permission to discard a changed file ID, revision, or creation date.
  return (a['sha256']==b['sha256']or p['diagnosticNormalizedSha256']==q['diagnosticNormalizedSha256'])and p['pages']==q['pages']and p['metadata']==q['metadata']and p['idTokens']==q['idTokens']and p['dateTokens']==q['dateTokens']
 if 'png'in a:return a['png']==b['png']
 if 'zip'in a:return a['zip']==b['zip']
 return a['sha256']==b['sha256']
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w,h in [(1440,900),(390,844),(320,720)]:
   if w not in args.widths:continue
   mobile=w<1280;c=b.new_context(viewport={'width':w,'height':h},accept_downloads=True)
   page=c.new_page();page.clock.set_fixed_time('2026-12-25T13:35:00.000Z');page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   downloaded=[];page.on('download',lambda d:downloaded.append(d.suggested_filename))
   prefix=str(w)+':';sub=out/str(w);sub.mkdir(exist_ok=True);metrics={};r['widths'][str(w)]=metrics
   def ck(k,v,d=None):check(prefix+k,v,d)
   def btn(n):return page.get_by_role('button',name=n,exact=True)
   def close_right():
    q=page.get_by_role('dialog',name='編集と検証',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
    elif not mobile:
     q=btn('編集パネルを閉じる')
     if q.count()and q.is_visible():q.click()
   def right(tab='出力'):
    q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
    q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=tab,exact=True).click()
   def section():return page.locator('.export-panel > section').filter(has=page.get_by_role('heading',name='書き出し',exact=True))
   def disclosure():return section().locator('[data-role=prototype-plan-exports]')
   def summary():return disclosure().locator('summary')
   def equip_section():return page.get_by_role('region',name='単体機器外形図（試作）',exact=True)
   def action(label,eq=False):
    q=equip_section()if eq else section()
    return q.get_by_role('button',name=re.compile('^'+re.escape(label)+r'(?:\s|$)'))
   def open_trial():
    if args.mode=='candidate'and disclosure().get_attribute('open')is None:summary().click()
   def close_trial():
    if args.mode=='candidate'and disclosure().get_attribute('open')is not None:summary().click()
   def cap(n):
    page.wait_for_timeout(160);page.screenshot(path=str(sub/(n+'.png')))
   def measure():
    return section().evaluate("""s=>{
      const t=document.querySelector('#right-tabpanel'),r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
      const v=r(t),card=r(s),message=t.querySelector('.export-message'),mb=message?r(message):null;
      const lower=v.bottom,upper=Math.max(v.y,mb&&mb.y<=v.y+1?mb.bottom:v.y);
      const items=[...s.querySelectorAll('.export-item')].map(e=>{const b=r(e),label=e.querySelector('.export-text')?.firstChild?.textContent?.trim(),note=e.querySelector('small')?.textContent;return {label,note,...b,rendered:!!e.getClientRects().length,full:b.y>=upper-1&&b.bottom<=lower+1&&b.h>0};});
      const a3=items.find(x=>x.label==='A3設計図PDF');
      return {card,view:v,stickyMessage:mb,scrollTop:t.scrollTop,scrollHeight:t.scrollHeight,clientHeight:t.clientHeight,scrollWidth:t.scrollWidth,clientWidth:t.clientWidth,items,a3SafeMinScroll:Math.max(0,a3.bottom-lower)};
    }""")
   def save_download(label,key,eq=False,try_busy_close=False):
    right()
    if label in trials:open_trial()
    q=action(label,eq);expect(q).to_be_enabled()
    with page.expect_download(timeout=120000)as d:
     q.click()
     if try_busy_close and args.mode=='candidate':
      busy=disclosure().get_attribute('aria-busy')=='true';metrics['busyObserved']=busy
      if busy:ck('busySummaryVisible','書き出し中' in summary().inner_text())
      summary().click()
      still=disclosure().get_attribute('aria-busy')=='true';metrics['busyClosedObserved']=still
      if still:
       ck('busyWhileClosed',disclosure().get_attribute('open')is None and '書き出し中'in summary().inner_text())
       ck('busyDuplicateDisabled',action('JSON').is_disabled());cap('busy-closed')
    path=sub/key;d.value.save_as(str(path))
    rec=artifact_receipt(path);rec['suggestedFilename']=d.value.suggested_filename;r['artifacts'][str(w)+'/'+key]=rec
    if args.mode=='candidate' and key not in ('after-plan.json',):
     old=base['artifacts'][str(w)+'/'+key]
     ck('fileParity-'+key,equal_artifacts(rec,old)and rec['suggestedFilename']==old['suggestedFilename'],{'candidate':rec['sha256'],'baseline':old['sha256'],'filename':rec['suggestedFilename']})
    return path
   def import_doc(p,key):
    right()
    with page.expect_file_chooser()as f:btn('JSONを読み込む').click()
    f.value.set_files(str(p));btn('読み込んで置き換える').click()
    expect(page.get_by_text('「'+p.name+'」を読み込みました',exact=True)).to_be_visible()
    rec=canonical_doc=canon_json(save_download('JSON',key))
    expected=json.loads(p.read_text());ck(key+'-importIdentity',canonical_doc['project']['id']==expected['project']['id']and len(canonical_doc['fixtures'])==len(expected['fixtures'])and len(canonical_doc['walls'])==len(expected['walls']))
    return rec
   def price():
    right('指標');sec=page.locator('[data-role=manufacturer-reference-budget]');sec.wait_for()
    rows=page.locator('td[data-role=fixture-cost-unit-exact]').evaluate_all("""es=>es.map(e=>[...e.parentElement.cells].map(c=>c.innerText))""")
    return {'reference':sec.inner_text(),'rows':rows}
   page.goto('http://127.0.0.1:'+str(srv.server_address[1]));ck('fixedDateReproducibility',page.evaluate('new Date().toISOString()')=='2026-12-25T13:35:00.000Z');page.locator('button[data-group-value=plan]').click()
   canonical=import_doc(args.input,'before-plan.json')
   right();close_trial();page.locator('#right-tabpanel').evaluate('e=>e.scrollTop=0');page.wait_for_timeout(120)
   m=measure();metrics['default']=m;cap('default-output')
   rendered=[x['label']for x in m['items']if x['rendered']]
   ck('standardOrder',[x for x in rendered if x in normal]==normal,rendered)
   if args.mode=='baseline':ck('baselineOriginalOrder',rendered==baseline_order,rendered)
   else:
    ck('collapsedTrialDefault',rendered==normal and disclosure().get_attribute('open')is None,rendered)
    ck('trialSummaryCaution','非正本・規格／施工未認証'in summary().inner_text())
    ck('trialSummary44',summary().bounding_box()['height']>=44)
    old=base['widths'][str(w)]['default']
    card_delta=old['card']['h']-m['card']['h'];a3_delta=old['a3SafeMinScroll']-m['a3SafeMinScroll']
    metrics['cardReductionPx']=card_delta;metrics['a3SafeMinScrollReductionPx']=a3_delta
    ck('cardReduction100',card_delta>=100,card_delta);ck('a3ScrollReduction40',a3_delta>=40,a3_delta)
    visible=lambda x:sum(t['full']and t['label']in normal for t in x['items'])
    ck('normalVisibleNonRegression',visible(m)>=visible(old),[visible(old),visible(m)])
   ck('rightBounds',m['scrollWidth']<=m['clientWidth']+1,m)
   for n in normal:
    q=action(n);expect(q).to_be_enabled()
    if mobile:bb=q.bounding_box();ck('normal44-'+n,bb['width']>=44 and bb['height']>=44,bb)
   ck('equipmentAllFourVisible',all(action(x,True).is_visible()for x in equipment))
   ck('unitsAndWarnings',all(t in page.locator('.export-panel').inner_text()for t in ['R12・1単位=1m／取込時にm指定・自動倍率非保証','原寸1 unit = 1 mm','標準尺度・100%印刷用（規格適合未認証）','規格適合・施工図としての認証は未取得','全出力は初期検討用です。施工・申請用の最終成果物ではありません。']))
   action('A3設計図PDF').scroll_into_view_if_needed();metrics['a3ActualScrollTop']=page.locator('#right-tabpanel').evaluate('e=>e.scrollTop');cap('a3-reached')
   if args.mode=='candidate':
    summary().focus();summary().press('Enter');expect(disclosure()).to_have_attribute('open','')
    page.keyboard.press('Tab');expect(action(trials[0])).to_be_focused()
    page.keyboard.press('Shift+Tab');expect(summary()).to_be_focused()
    ex=measure();metrics['expanded']=ex
    ck('allTrialOrder',[x['label']for x in ex['items']if x['label']in trials]==trials and all(action(x).is_visible()for x in trials))
    ck('allNormalNotesExact',[(x['label'],x['note'])for x in ex['items']if x['label']in normal]==[(x['label'],x['note'])for x in base['widths'][str(w)]['default']['items']if x['label']in normal])
    ck('allTrialNotesExact',[(x['label'],x['note'])for x in ex['items']if x['label']in trials]==[(x['label'],x['note'])for x in base['widths'][str(w)]['default']['items']if x['label']in trials])
    if mobile:
     for n in trials:
      q=action(n).bounding_box();ck('trial44-'+n,q['height']>=44 and q['width']>=44,q)
    cap('trial-expanded');summary().press('Space');expect(disclosure()).not_to_have_attribute('open','')
    ck('closedTrialNotFocusable',all(action(n).count()==0 for n in trials))
   # A deliberately empty wall list must preserve the original actionable error.
   open_trial();count=len(downloaded);action('壁展開図ZIP（試作）').click()
   error=page.locator('.export-message.error');expect(error).to_contain_text('現在階に登録壁がありません')
   ck('wallEmptyNoDownload',len(downloaded)==count);close_trial();expect(error).to_be_visible();cap('wall-empty-error')
   price0=price()
   if w in args.output_widths:
    for label,key in [('SVG図面','standard.svg'),('PNG画像','standard.png'),('DXF','standard.dxf'),('A3設計図PDF','standard-A3.pdf'),('面積表CSV','standard-zones.csv'),('什器表CSV','standard-fixtures.csv'),('全館什器台帳PDF','schedule.pdf'),('灰色図面SVG（試作）','gray-preview.svg'),('灰色A3 PDF（試作）','gray-A3-preview.pdf'),('A3寸法線ベクターPDF（試作）','vector-A3-preview.pdf')]:
     save_download(label,key,try_busy_close=label=='灰色A3 PDF（試作）')
    right();f=next(f for f in canonical['fixtures']if f.get('model')==equipment_model)
    page.get_by_role('combobox',name='単体機器の対象設備').select_option(f['id'])
    for label,key in zip(equipment,['equipment.svg','equipment-A3.pdf','equipment-mm.dxf','equipment-native-mm.dxf']):save_download(label,key,True)
   price1=price();ck('priceInvariant',price1==price0,[price0,price1])
   after=save_download('JSON','after-plan.json');ck('uiOnlyExactJSON',(sub/'before-plan.json').read_bytes()==after.read_bytes())
   close_right();ck('noUndoRedo',btn('元に戻す').is_disabled()and btn('やり直す').is_disabled())
   page.locator('button[data-group-value=viewing]').click();right()
   ck('viewingImportDisabled',btn('JSONを読み込む').is_disabled())
   ck('viewingStandardExportEnabled',all(action(n).is_enabled()for n in normal))
   open_trial();ck('viewingTrialExportEnabled',all(action(n).is_enabled()for n in trials));cap('viewing-trial-expanded')
   close_right();page.locator('button[data-group-value=editing]').click()
   if w in args.output_widths:
    import_doc(pwall,'wall-before.json')
    for label,key in zip(trials[3:],['wall-elevations.zip','wall-elevations-raster.pdf','wall-elevations-hybrid.pdf']):
     p=save_download(label,key)
     if key.endswith('.pdf'):ck(key+'-twoPages',len(r['artifacts'][str(w)+'/'+key]['pdf']['pages'])==2)
     else:ck(key+'-twoSidesAndCsv',[x['name']for x in r['artifacts'][str(w)+'/'+key]['zip']['entries']]==['wall-01-positive.svg','wall-01-negative.svg','wall-elevation-details.csv'])
    wall_after=save_download('JSON','wall-after.json');ck('wallUIOnlyExactJSON',(sub/'wall-before.json').read_bytes()==wall_after.read_bytes())
   ck('noWebGL',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);c.close()
  check('noErrors',not r['errors'],r['errors']);r['pass']=True
 except Exception as e:
  r['pass']=False;r['failure']=str(e);r['traceback']=traceback.format_exc()
  try:cap('HOLD')
  except:pass
 finally:b.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(json.dumps({'pass':r['pass'],'failure':r.get('failure'),'checks':len(r['checks']),'widths':list(r['widths']),'actualOutputWidths':args.output_widths,'gpuPending':r['gpuPending']},ensure_ascii=False))
raise SystemExit(0 if r['pass']else 2)
