"""P-C1 actual only after root quiet slot. One pair functional, >=3 paired runs for speed claim."""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback,zipfile,time,statistics
from pathlib import Path
import psutil,fitz
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser()
P.add_argument('--baseline',type=Path,required=True);P.add_argument('--candidate',type=Path,required=True)
P.add_argument('--baseline-sha',required=True);P.add_argument('--candidate-sha',required=True)
P.add_argument('--manifest',type=Path,required=True);P.add_argument('--manifest-sha',required=True)
P.add_argument('--chrome',type=Path,required=True);P.add_argument('--source-archive',type=Path,required=True)
P.add_argument('--out',type=Path,required=True);P.add_argument('--clock',choices=['fixed','real'],required=True)
P.add_argument('--pairs',type=int,default=1);P.add_argument('--other-exports',action='store_true')
a=P.parse_args();assert a.pairs>=1
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(a.baseline/'index.html')==a.baseline_sha;assert H(a.candidate/'index.html')==a.candidate_sha;assert H(a.manifest)==a.manifest_sha
assert H(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
m=json.loads(a.manifest.read_text())
def pin(p,arm):
 root=p.parent
 src={str(f.relative_to(root)):H(f)for f in(root/'src').rglob('*')if f.is_file()}
 assets={str(f.relative_to(root)):H(f)for f in(root/'assets').rglob('*')if f.is_file()}
 return src==m['candidateInventory' if arm=='B' else 'baselineInventory']and assets==m['assetInventory']and all(H(root/k)==v for k,v in m['configInventory'].items())
assert pin(a.baseline,'A0')and pin(a.candidate,'B')
assert psutil.virtual_memory().available>=5*1024**3
a.out.mkdir(exist_ok=False,parents=True)
z=zipfile.ZipFile(a.source_archive);inp=a.out/'t300.json';inp.write_bytes(z.read('B-t300-2160/before.json'));assert H(inp)=='460422920e35b429bdb538c7524774405d407833d6c32fb13afc39b46df6ec03'
ref=json.loads(inp.read_bytes())
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
servers={}
for arm,d in [('A0',a.baseline),('B',a.candidate),('A1',a.baseline)]:
 s=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(d.resolve())));threading.Thread(target=s.serve_forever,daemon=True).start();servers[arm]=s
R={'outcome':'HOLD','scope':'normal A3 exact repeat only, first/edited miss unchanged, original M12 timeout retained','clock':a.clock,'pairs':a.pairs,'otherExports':a.other_exports,'manifestSha':a.manifest_sha,'baselineSha':a.baseline_sha,'candidateSha':a.candidate_sha,'runs':{}}
def persist():(a.out/'receipt.json').write_text(json.dumps(R,ensure_ascii=False,indent=2))
def pdf_audit(file):
 with fitz.open(file)as d:
  assert len(d)==1;p=d[0];rect=p.rect;mm=[rect.width/72*25.4,rect.height/72*25.4];assert abs(mm[0]-420)<.05 and abs(mm[1]-297)<.05,mm
  images=p.get_images(full=True);assert len(images)==1,images;xref=images[0][0];assert tuple(images[0][2:4])==(3360,2376)
  placements=p.get_image_rects(xref);assert len(placements)==1 and all(abs(float(x)-float(y))<.2 for x,y in zip(placements[0],rect)),placements
  pix=fitz.Pixmap(d,xref);assert pix.width==3360 and pix.height==2376 and pix.n==3
  return {'pageMm':mm,'rasterSize':[pix.width,pix.height],'rgbSha256':hashlib.sha256(pix.samples).hexdigest(),'metadata':d.metadata,'fileId':d.xref_get_key(-1,'ID')}
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  try:
   for pair in range(1,a.pairs+1):
    for arm in ('A0','B','A1'):
     assert psutil.virtual_memory().available>=2*1024**3,'memory guard'
     key=f'{pair}/{arm}';d=a.out/key;d.mkdir(parents=True);r=R['runs'][key]={'checks':{},'hashes':{},'pdfs':{},'errors':[]}
     ctx=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
     ctx.add_init_script(script="""window.__pc1PdfEvents=[];window.addEventListener('floorplan:drawing-pdf-performance',e=>{if(window.__pc1PdfEvents.length<32)window.__pc1PdfEvents.push(e.detail)})""")
     page=ctx.new_page();page.set_default_timeout(30000)
     if a.clock=='fixed':page.clock.set_fixed_time('2026-12-26T00:00:00Z')
     page.on('pageerror',lambda e:r['errors'].append(str(e)))
     def check(k,v):r['checks'][k]=bool(v);assert v,k
     def tab(s):page.get_by_role('tab',name=s,exact=True).click()
     def save(label,filename):
      tab('出力');q=page.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(q).to_be_enabled()
      start=time.monotonic()
      with page.expect_download(timeout=90000)as e:q.click()
      f=d/filename;e.value.save_as(str(f));r['hashes'][filename]=H(f)
      elapsed=(time.monotonic()-start)*1000
      if filename.endswith('.pdf'):
       event=page.evaluate('()=>window.__pc1PdfEvents.at(-1)');assert event is not None
       r['pdfs'][filename]={'wallMs':elapsed,'telemetry':event}
      return f
     def pdf(label,state):
      f=save('A3設計図PDF',label+'.pdf');event=r['pdfs'][f.name]['telemetry']
      check(label+' actual worker',event['mode']=='worker'and event['totalDurationMs']<=15000)
      if arm=='B':
       cache=event.get('repeatCache',{});check(label+' explicit cache state',cache.get('state')==state and 0<=cache.get('retainedBytes',-1)<=1024*1024)
       if state=='hit':check(label+' true hit, no raster/PDF generation',cache['retainedBytes']>0 and event['rasterDurationMs']==0 and event['pdfDurationMs']==0 and event.get('rasterPhasesMs') is None)
       else:check(label+' actual cold raster',event['rasterDurationMs']>0 and event['pdfDurationMs']>=0 and event.get('rasterPhasesMs',{}).get('rasterise',0)>0 and cache['retainedBytes']>0)
      else:check(label+' baseline actual raster',event.get('repeatCache') is None and event['rasterDurationMs']>0 and event.get('rasterPhasesMs',{}).get('rasterise',0)>0)
      return f
     def wall(doc):return next(w for w in doc['walls']if w['id']=='front-wall-authored')
     def same_source(a,b):return all(a[k]==b[k]for k in ('project','levels','zones','walls','openings','ceilings','fixtures','obstacles','materials','verticalConnections','fixtureTypes','assets','underlays','viewSettings'))
     def other(prefix):
      for label,ext in [('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('GLB 3Dモデル','glb')]:save(label,prefix+'.'+ext)
     try:
      page.goto('http://127.0.0.1:'+str(servers[arm].server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));page.get_by_role('button',name='読み込んで置き換える',exact=True).click()
      initial=save('JSON プロジェクト保存','t300-before.json');doc=json.loads(initial.read_bytes());check('exact archived source',same_source(doc,ref)and wall(doc)['thickness']==.3)
      cold=pdf('t300-cold','miss');repeat=pdf('t300-repeat','hit')
      check('t300 raw repeated exact',cold.read_bytes()==repeat.read_bytes())
      after=save('JSON プロジェクト保存','t300-after.json');check('t300 document/revision exact',initial.read_bytes()==after.read_bytes())
      page.screenshot(path=str(d/'t300-repeat-terminal.png'))
      if a.other_exports:other('t300')
      # Genuine user-visible edit rather than changing an internal DTO or importing a second fixture.
      tab('編集');page.locator('button[data-group-value="plan"]').click()
      node=page.get_by_role('button',name=re.compile('^壁 登録正面壁・合成設計'));node.press('Enter');check('wall selected',node.get_attribute('aria-pressed')=='true')
      form=page.locator('fieldset.selected-properties').filter(has=page.get_by_role('heading',name='壁プロパティ',exact=True))
      field=form.locator('label.field').filter(has_text='厚さ').locator('input');expect(field).to_have_count(1);check('wall source input .3',float(field.input_value())==.3)
      field.fill('0.12');field.press('Enter');expect(field).to_have_value('0.12');page.screenshot(path=str(d/'edited-wall-thickness.png'))
      page.wait_for_function("()=>!Array.from(document.querySelectorAll('.workspace-state')).some(e=>e.textContent.includes('再構築中'))")
      edited=save('JSON プロジェクト保存','t120-edited-before.json');changed=json.loads(edited.read_bytes())
      check('actual committed .12m',wall(changed)['thickness']==.12 and wall(changed)['id']==wall(doc)['id'])
      expected=json.loads(initial.read_bytes());wall(expected)['thickness']=.12;check('only intended authored geometry change',same_source(changed,expected))
      if a.clock=='real':check('real revision changed on edit',changed['updatedAt']!=doc['updatedAt'])
      c2=pdf('t120-edited-cold','miss');h2=pdf('t120-edited-repeat','hit')
      check('edited output differs, repeated edited raw exact',c2.read_bytes()!=cold.read_bytes()and c2.read_bytes()==h2.read_bytes())
      e2=save('JSON プロジェクト保存','t120-edited-after.json');check('edited document/revision exact',edited.read_bytes()==e2.read_bytes())
      page.screenshot(path=str(d/'t120-repeat-terminal.png'))
      if a.other_exports:other('t120')
      if a.clock=='fixed'and arm!='A0':
       base=R['runs'][f'{pair}/A0'];check('all fixed crossbuild raw exact',r['hashes']==base['hashes'])
      check('no page errors',not r['errors'])
      check('worker lifecycle requests observed',len(page.evaluate('()=>window.__pc1PdfEvents'))==4)
     except Exception:
      r['failure']=traceback.format_exc();page.screenshot(path=str(d/'error.png'));raise
     finally:
      try:r['allPdfTelemetry']=page.evaluate('()=>window.__pc1PdfEvents')
      except Exception as e:r['traceError']=str(e)
      ctx.close();persist()
  finally:browser.close()
 # independent output parser after browser termination; unique raw byte payloads only once
 seen={}
 for key,r in R['runs'].items():
  for ext in r['pdfs']:
   h=r['hashes'][ext];f=a.out/key/ext
   if h not in seen:seen[h]=pdf_audit(f)
   r['pdfs'][ext]['independentPdf']=seen[h]
  for stem in ('t300','t120-edited'):
   c=r['pdfs'][stem+'-cold.pdf']['independentPdf'];h=r['pdfs'][stem+'-repeat.pdf']['independentPdf'];assert c==h
  assert r['pdfs']['t300-cold.pdf']['independentPdf']['rgbSha256']!=r['pdfs']['t120-edited-cold.pdf']['independentPdf']['rgbSha256']
 # aggregate timing only preregistered n>=3; one pair functional, not speed proof
 R['functionalPass']=True
 if a.pairs>=3 and a.clock=='fixed':
  checks={}
  for stem in ('t300','t120-edited'):
   for suffix in ('cold.pdf','repeat.pdf'):
    label=stem+'-'+suffix
    b=[R['runs'][f'{i}/B']['pdfs'][label]['telemetry']['totalDurationMs']for i in range(1,a.pairs+1)]
    aa=[max(R['runs'][f'{i}/A0']['pdfs'][label]['telemetry']['totalDurationMs'],R['runs'][f'{i}/A1']['pdfs'][label]['telemetry']['totalDurationMs'])for i in range(1,a.pairs+1)]
    ok=(statistics.median(b)<=1.10*statistics.median(aa)and all(x<=1.10*y for x,y in zip(b,aa)))if suffix=='cold.pdf'else(all(x<=500 for x in b)and statistics.median(b)<=.20*statistics.median(aa))
    checks[label]={'B':b,'pairedAMax':aa,'pass':ok}
  R['timingChecks']=checks;R['outcome']='PASS_FUNCTIONAL_AND_PREREGISTERED_TIMING'if all(v['pass']for v in checks.values())else'HOLD_TIMING_ONLY_FUNCTIONAL_PASS'
 else:R['outcome']='PASS_FUNCTIONAL_ONLY_NO_SPEED_CLAIM'
finally:
 for s in servers.values():s.shutdown()
 R['sourcePinsPreserved']=pin(a.baseline,'A0')and pin(a.candidate,'B')
 persist()
