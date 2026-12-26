"""Public append-only exhaust source actual QA. Synthetic, not actual facility.
Frozen clock isolates geometry/price; production revision ordinarily changes with edits.
No synthetic selection/actions, no WebGL; first HOLD terminates and preserves receipt.
V3 independent lineage scope: V2 strict PDF raw-byte HOLD remains recorded.
For intentional append only, PDF /ID must equal independently derived exact canonical
document lineage; every byte outside both hex ID values and all other formats remain exact.
"""
import argparse,hashlib,json,re,traceback,threading,http.server,socketserver,functools,copy,csv,subprocess,struct,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--source-root',type=Path,required=True);p.add_argument('--dist',type=Path,required=True);p.add_argument('--build-sha',required=True);p.add_argument('--mode',choices=['A0','B'],required=True);p.add_argument('--base',type=Path);p.add_argument('--base-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--chrome',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',choices=[1440,390,320],default=[1440,390,320]);p.add_argument('--cases',nargs='+',choices=['positive','locked','standalone'],default=['positive','locked','standalone']);a=p.parse_args()
H=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
W=Path('/workspace/scratch/ccdb7c42ce26')
candidate=a.mode=='B';src={str(f.relative_to(a.source_root)):H(f)for f in (a.source_root/'src').rglob('*')if f.is_file()}
inventory=hashlib.sha256(json.dumps(src,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert inventory==('cc26b8a286706a88269e6b60ff66b23fd50d8a4c6c0403ac933759b113528eed'if candidate else'1073d84f2cf10bb754ae44b4aadeb7ee7d11bc13e563990baff30d3ec2dd0c12')
assert re.fullmatch(r'[0-9a-f]{64}',a.build_sha) and H(a.dist/'index.html')==a.build_sha
if not candidate:assert a.build_sha=='8d03d7a39eadd6a5fd3d05d825bc5f87129515ef62ae6632e226df3453cd2c16'
assert H(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert bool(a.base)==candidate==bool(a.base_receipt_sha)
base=None
if candidate:
 assert H(a.base/'receipt.json')==a.base_receipt_sha
 base=json.loads((a.base/'receipt.json').read_text());assert base['pass'] and base['mode']=='A0' and base['widths']==a.widths and base['cases']==a.cases
template=W/'tenant2-actual-1157/A0/apparel-archived-source.json';pure=W/'tenant-exhaust-handoff-pure-current1097/proof-output-qa/before.json'
assert H(template)=='2290fdb865a681f8087359e0b59e6e83943ddd067daa6f8ae573131ab173c01b' and H(pure)=='017ea342f11d95dcb19ae34b5ddcfc821c62996672d0e9880eb11429dc470c7d'
a.out.mkdir(parents=True,exist_ok=False);docs={};clock='2026-12-26T00:00:00.000Z'
qa=json.loads(pure.read_text());template_doc=json.loads(template.read_text())
for case in a.cases:
 doc=copy.deepcopy(template_doc);pr=doc['project'];q=qa['project']
 for k in ('planningReference','tenantContext','tenantFrontageLayouts','ventilationMountReferencesV1','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1'):pr.pop(k,None)
 pr.update({'id':q['id'],'name':'合成排気引渡し QA','frontage':8,'depth':12,'ceilingHeight':2.8,'floorElevation':4.2,'notes':'合成QA・実施設ではない・施工承認なし'})
 pr['footprint']['base']['regions'][0]['outer']['points']=[{'x':0,'y':0},{'x':8,'y':0},{'x':8,'y':12},{'x':0,'y':12}]
 assert len(pr['footprint']['base']['regions'])==1 and pr['footprint']['levelOverrides']==[]
 if case!='standalone':
  for k in ('tenantContext','tenantFrontageLayouts','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1'):pr[k]=copy.deepcopy(q[k])
 doc['levels']=copy.deepcopy(qa['levels']);doc['levels'][0].update({'name':'2F','elevation':4.2,'locked':case=='locked'});doc['walls']=copy.deepcopy(qa['walls']);doc['openings']=[]
 f=doc['fixtures'][0];f.update({'levelId':'l-a','x':2.5,'y':2.5});doc['fixtures']=[f]
 doc['fixtureTypes']=[t for t in doc['fixtureTypes']if t['id']==f['fixtureTypeId']]
 assert len(doc['fixtureTypes'])==1
 asset=doc['fixtureTypes'][0].get('assetModelId');doc['assets']=[m for m in doc['assets']if m['id']==asset];assert len(doc['assets'])==1
 for k in ('zones','obstacles','ceilings','underlays','verticalConnections'):doc[k]=[]
 doc['updatedAt']=clock;f=a.out/(case+'-input.json');f.write_text(json.dumps(doc,ensure_ascii=False,indent=2));docs[case]=f
rpt={'mode':a.mode,'sourceInventory':inventory,'buildSha':H(a.dist/'index.html'),'widths':a.widths,'cases':a.cases,'inputs':{k:H(f)for k,f in docs.items()},'clock':clock,'pass':False,'runs':{},'scope':'synthetic 2F QA only; no ordinary geometry/price changes; frozen revision clock; no real facility or installation claim; linked stale +100 mm is separate pure scope not this browser claim; V3 independent lineage-aware scope, V2 original strict raw PDF HOLD retained','priorStrictHoldGitParts':['ac4c920eea33ae7ad4f6e6f4fd5b274d95475ab9','b591f95b24fb07fd2f4c291482f34d63c88c6f27','182c87beecec73394b662a56dfd149c6b4f86a31','c8f55808ad790d6c468d47e1214a857d59a3b2e0','5320faef4809a0be86e292eb1869a55e58c1144a','cfa2b526b6a609304ca546006f8862a50b8ac579','aa66274fcf9168493a87067118b0ab5098ea4a39']}
if base:assert base['inputs']==rpt['inputs'] and base['clock']==clock
def persist():(a.out/'receipt.json').write_text(json.dumps(rpt,ensure_ascii=False,indent=2))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','pdf':'A3設計図PDF','png':'PNG画像','csv':'什器表CSV','spec.csv':'仕様根拠CSV'}
def csvrows(f):
 with f.open(encoding='utf-8-sig',newline='')as stream:return list(csv.DictReader(stream))
def pdf_lineage(json_path,pdf_path):
 # Verify exported JSON is exactly the V8-canonical source, not a Python
 # reserialization with different float/surrogate semantics. No app import.
 raw_json=json_path.read_bytes().decode('utf-8')
 js="import fs from 'node:fs';const raw=fs.readFileSync(process.argv[1],'utf8');const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;if(JSON.stringify(sort(JSON.parse(raw)),null,2)!==raw)process.exit(1);"
 subprocess.run(['node','--input-type=module','-e',js,str(json_path)],check=True,timeout=10)
 obj=json.loads(raw_json);level=obj['levels'];assert len(level)==1 and level[0]['id']=='l-a' and obj['project']['id']=='project-a'
 discriminator='floorplan:'+obj['project']['id']+':level:'+level[0]['id']+':profile:a3-jis-plan'
 source=(raw_json+'\n'+discriminator).encode('utf-16-le')
 # Independently mirror four 32-bit JS FNV-like lanes over UTF-16 code units.
 hashes=[0x811c9dc5,0x9e3779b9,0x85ebca6b,0xc2b2ae35]
 for (code,) in struct.iter_unpack('<H',source):
  hashes=[((h^(code+j*0x101))*0x01000193)&0xffffffff for j,h in enumerate(hashes)]
 expected=''.join(f'{h:08X}' for h in hashes)
 pdf=pdf_path.read_bytes();found=list(re.finditer(rb'/ID \[ <([0-9A-F]{32})> <([0-9A-F]{32})> \]',pdf))
 assert len(found)==1, 'PDF must have one exact dictionary ID pair'
 m=found[0]
 # Validate existing final trailer only, not matching arbitrary payload text.
 trailer=pdf.rfind(b'\ntrailer\n',0,m.start());startxref=pdf.find(b'\nstartxref\n',m.end())
 assert trailer>=0 and m.start()>trailer and startxref>m.end() and pdf.rstrip().endswith(b'%%EOF'), 'PDF trailer ID context'
 assert b'/ID' not in pdf[trailer:m.start()] and b'/ID' not in pdf[m.end():startxref], 'ambiguous final trailer'
 assert m.group(1).decode()==expected and m.group(2).decode()==expected,'PDF exact document lineage mismatch'
 return {'jsonSha256':H(json_path),'pdfSha256':H(pdf_path),'expectedId':expected,'actualIds':[m.group(1).decode(),m.group(2).decode()],'sizeBytes':len(pdf),'hexSpans':[list(m.span(1)),list(m.span(2))]},pdf
def pdf_intentional_append(before,after):
 a,raw_a=pdf_lineage(before['json'],before['pdf']);b,raw_b=pdf_lineage(after['json'],after['pdf'])
 assert a['expectedId']!=b['expectedId'] and a['sizeBytes']==b['sizeBytes'] and a['hexSpans']==b['hexSpans']
 # Compare three original untouched byte segments. Never rewrite or normalize a PDF.
 (i,j),(k,l)=a['hexSpans'];assert raw_a[:i]==raw_b[:i] and raw_a[j:k]==raw_b[j:k] and raw_a[l:]==raw_b[l:]
 return {'before':a,'after':b,'differentHexBytesOnly':sum(x!=y for x,y in zip(raw_a,raw_b)),'identicalNonIdBytes':len(raw_a)-64,'scope':'intentional source append only; V2 raw PDF HOLD retained'}
def svgroles(f):
 t=ET.parse(f);m=[x.text for x in t.iter()if x.tag.endswith('metadata')];roles={(e.get('data-role'),e.get('data-reference-id')):ET.tostring(e,encoding='unicode')for e in t.iter()if e.get('data-reference-id')};return m,roles
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0'
  for case,source in docs.items():
   for width in a.widths:
    tag=case+'/'+str(width);d=a.out/case/str(width);d.mkdir(parents=True);r={'checks':{},'hashes':{},'errors':[],'downloads':[]};rpt['runs'][tag]=r;persist()
    ctx=browser.new_context(viewport={'width':width,'height':900 if width==1440 else 740},accept_downloads=True);pg=ctx.new_page();pg.clock.set_fixed_time(clock);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].append(str(e)));pg.on('download',lambda e:r['downloads'].append(e.suggested_filename))
    def c(k,v):r['checks'][k]=bool(v);persist();assert v,k
    def btn(s):return pg.get_by_role('button',name=s,exact=True)
    def tab(name):
     q=pg.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     panel=pg.locator('.right-panel')
     if not panel.is_visible():btn('編集パネルを開く').click()
     t=panel.get_by_role('tab',name=name,exact=True);t.click();expect(t).to_have_attribute('aria-selected','true');return panel
    def close_mobile():
     if width==1440:return
     drawer=pg.get_by_role('dialog',name='編集と検証',exact=True)
     if drawer.count() and drawer.is_visible():
      close=drawer.get_by_role('button',name='編集パネルを閉じる',exact=True);expect(close).to_have_count(1);close.click();expect(pg.locator('.panel-scrim:visible')).to_have_count(0);expect(drawer).not_to_be_visible()
    def mode(m):
     close_mobile();g=pg.locator('button[data-group-value="'+m+'"]');expect(g).to_have_count(1);g.click();expect(g).to_have_attribute('aria-pressed','true')
    def save(loc,name):
     expect(loc).to_have_count(1);expect(loc).to_be_enabled()
     with pg.expect_download(timeout=30000)as e:loc.click()
     f=d/name;e.value.save_as(str(f));r['hashes'][name]=H(f);persist();return f
    def normal(prefix,keys=NORMAL):
     q=tab('出力').locator('[data-role="standard-plan-exports"]')
     return {k:save(q.get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k]))),prefix+'.'+k)for k in keys}
    def fold():
     return tab('表示').locator('[data-role="tenant-exhaust-handoff-disclosure"]')
    def bounds(loc,name):
     loc.scroll_into_view_if_needed();b=loc.bounding_box();r.setdefault('controlBounds',{})[name]=b;c(name+' touch/width',b is not None and b['height']>=43.9 and b['x']>=-1 and b['x']+b['width']<=width+1)
    def begin(name):
     q=fold();expect(q).to_have_count(1);c(name+' closed start',q.get_attribute('open')is None and q.locator('[data-role=tenant-exhaust-handoff-form]').count()==0)
     s=q.locator(':scope > summary');bounds(s,name+' summary');s.press('Space');expect(q).to_have_attribute('open','')
     New=q.get_by_role('button',name='新規記録',exact=True);bounds(New,name+' new');New.click();form=q.locator('[data-role=tenant-exhaust-handoff-form]');expect(form).to_be_visible()
     fields={k:form.get_by_label(label,exact=True)for k,label in [('name','排気引渡し点の名称'),('x','排気引渡しX mm'),('y','排気引渡しY mm'),('fl','排気引渡し階FL mm'),('label','排気引渡し施設資料名'),('source','排気引渡し資料番号')]}
     for k,v in fields.items():bounds(v,name+' '+k);c(name+' blank '+k,v.input_value()=='')
     c(name+' no default preview or save',form.locator('[data-role=tenant-exhaust-handoff-preview]').count()==0)
     return q,form,fields
    def fill(form,fields,name,y='12000',source='QA-E-01 rev A',fl='2450.1'):
     for k,v in {'name':'排気 引渡し資料','x':'4000.1','y':y,'fl':fl,'label':'合成施設排気図','source':source}.items():fields[k].fill(v)
     verify=form.get_by_role('button',name='記録内容を確認',exact=True);bounds(verify,name+' verify');verify.click()
    def references(prefix):
     q=tab('表示');toggle=q.get_by_role('button',name='施設内テナント参照を表示',exact=True);expect(toggle).to_have_count(1)
     if toggle.get_attribute('aria-pressed')!='true':toggle.click()
     svg=save(q.locator('[data-role=tenant-lease-reference-download]').get_by_role('button',name='協議図 A3参考SVGを保存',exact=True),prefix+'-lease.svg')
     service=q.locator('[data-role=tenant-service-reference-panel]');expect(service).to_have_count(1)
     opener=service.get_by_role('button',name=re.compile('^施設設備取り合い参考 ／'))
     if opener.get_attribute('aria-expanded')!='true':opener.click()
     audit=save(service.locator('[data-role=tenant-service-audit-csv]'),prefix+'-service.csv')
     return svg,audit
    def parity(before,after,prefix):
     for ext in before:
      c(prefix+' ordinary '+ext,before[ext].read_bytes()==after[ext].read_bytes())
    try:
     pg.goto('http://127.0.0.1:'+str(srv.server_address[1]));q=tab('出力');q.locator('input[type=file][accept*="json"]').set_input_files(str(source));btn('読み込んで置き換える').click()
     before=normal('before');r['pdfBeforeLineage']=pdf_lineage(before['json'],before['pdf'])[0];c('before PDF exact canonical document IDs',True);loaded=json.loads(before['json'].read_text());original=json.loads(source.read_text())
     for k in ('levels','walls','openings','fixtures','fixtureTypes','assets'):c('source exact '+k,loaded[k]==original[k])
     for k in ('tenantContext','tenantFrontageLayouts','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1'):c('source exact '+k,loaded['project'].get(k)==original['project'].get(k))
     if base:
      for ext,f in before.items():
       old=a.base/case/str(width)/('before.'+ext);c('baseline cross '+ext,H(old)==base['runs'][tag]['hashes']['before.'+ext]and old.read_bytes()==f.read_bytes())
     if case!='standalone':
      oldsvg,oldcsv=references('before')
      if base:
       for f in (oldsvg,oldcsv):
        old=a.base/case/str(width)/f.name;c('baseline cross '+f.name,H(old)==base['runs'][tag]['hashes'][f.name]and old.read_bytes()==f.read_bytes())
     q=fold()
     if not candidate or case=='standalone':
      c('no new source authoring',q.count()==0)
     elif case=='locked':
      expect(q).to_have_count(1);q.locator(':scope>summary').click();expect(q.get_by_role('button',name='新規記録',exact=True)).to_be_disabled();c('locked no draft',q.locator('[data-role=tenant-exhaust-handoff-form]').count()==0);pg.screenshot(path=str(d/'locked.png'))
     else:
      q,form,f=begin('cancel');fill(form,f,'invalidoutside',y='12000.1');expect(q.get_by_role('status')).to_have_text('区画外（この記録範囲外）')
      fill(form,f,'wrong-building-datum-as-local',fl='6650.1');expect(q.get_by_role('status')).to_have_text('現在階のFL範囲外');c('building datum rejected, no auto conversion',f['fl'].input_value()=='6650.1' and form.locator('[data-role=tenant-exhaust-handoff-preview]').count()==0)
      fill(form,f,'invalidsource',source='');expect(q.get_by_role('status')).to_have_text('資料名・番号を入力')
      form.get_by_role('button',name='取消',exact=True).click();expect(form).to_have_count(0);q.locator(':scope>summary').click();expect(q.locator('[data-role=tenant-exhaust-handoff-form]')).to_have_count(0)
      q,form,f=begin('stale');fill(form,f,'stale');expect(form.get_by_role('button',name='参考として記録',exact=True)).to_be_enabled()
      mode('viewing');q=fold();expect(q).to_have_count(1);expect(q.locator('[data-role=tenant-exhaust-handoff-form]')).to_have_count(0);q.locator(':scope>summary').click();expect(q.get_by_role('button',name='新規記録',exact=True)).to_be_disabled();pg.screenshot(path=str(d/'read-only.png'));mode('editing')
      q,form,f=begin('commit');fill(form,f,'commit');preview=form.locator('[data-role=tenant-exhaust-handoff-preview]');expect(preview).to_have_attribute('data-location-class','boundary')
      expect(preview).to_contain_text('2F基準 階FL 2450.1 mm');expect(preview).to_contain_text('階FL0＝建物基準 4200 mm');c('independent building datum arithmetic only',42000+24501==66501);expect(form).to_contain_text('所有者・容量 未記録／接続・施工 未評価')
      button=form.get_by_role('button',name='参考として記録',exact=True);bounds(button,'save');expect(button).to_be_enabled();pg.screenshot(path=str(d/'ready.png'));button.click();expect(form).to_have_count(0)
      after=normal('after');edited=json.loads(after['json'].read_text());same=copy.deepcopy(edited);record=same['project']['tenantContext']['utilityHandoffs'].pop()
      c('only one document record changed, frozen revision',same==loaded)
      hid=record['id'];c('new unique source identity',bool(hid) and hid not in {x['id']for x in loaded['project']['tenantContext']['utilityHandoffs']})
      c('exact source payload and no owner/capacity inference',record=={'id':hid,'name':'排気 引渡し資料','kind':'exhaust','location':{'x':4.0001,'y':12,'flM':2.4501},'capacity':None,'evidence':{'state':'reference','label':'合成施設排気図','documentRef':'QA-E-01 rev A'}})
      for ext in before:
       if ext not in ('json','pdf'):c('after ordinary bytes '+ext,before[ext].read_bytes()==after[ext].read_bytes())
      r['pdfIntentionalAppendLineage']=pdf_intentional_append(before,after);persist()
      c('after PDF exact canonical document ID pair and every non-ID byte unchanged',True)
      newsvg,newcsv=references('after');ar,br=csvrows(oldcsv),csvrows(newcsv)
      newrows=[x for x in br if x['引渡しID']==hid];c('old CSV rows exact plus one',len(newrows)==1 and [x for x in br if x['引渡しID']!=hid]==ar)
      new=newrows[0];c('new CSV exact physical and unknown scope',all(new[k]==v for k,v in {'行種別':'source','引渡し種別':'exhaust','記録X(mm)':'4000.1','記録Y(mm)':'12000','記録階FL(mm)':'2450.1','記録階ID':'l-a','資料容量状態':'unknown','引渡し所有(記録)':'unknown-not-in-source-schema','明示リンク記録数':'0','接続状態':'not-designed','容量評価':'not-assessed','承認判定':'not-assessed'}.items()))
      am,ae=svgroles(oldsvg);bm,be=svgroles(newsvg);c('old SVG metadata/roles exact + 3 new role refs',am==bm and {k:v for k,v in be.items()if k[1]!=hid}==ae and set(be)-set(ae)=={('utility-location-reference',hid),('reference-mark',hid),('reference-schedule-row',hid)})
      close_mobile();undo=btn('元に戻す');expect(undo).to_be_enabled();undo.click()
      u=normal('undo');r['pdfUndoLineage']=pdf_lineage(u['json'],u['pdf'])[0];c('Undo canonical PDF lineage identical',r['pdfUndoLineage']==r['pdfBeforeLineage']);parity(before,u,'undo restores all ordinary raw');us,uc=references('undo');c('undo restores both reference raw',us.read_bytes()==oldsvg.read_bytes()and uc.read_bytes()==oldcsv.read_bytes())
      close_mobile();redo=btn('やり直す');expect(redo).to_be_enabled();redo.click()
      rr=normal('redo');r['pdfRedoLineage']=pdf_lineage(rr['json'],rr['pdf'])[0];c('Redo canonical PDF lineage identical',r['pdfRedoLineage']==r['pdfIntentionalAppendLineage']['after']);parity(after,rr,'redo exact all ordinary raw');rs,rc=references('redo');c('redo exact both reference raw',rs.read_bytes()==newsvg.read_bytes()and rc.read_bytes()==newcsv.read_bytes());pg.screenshot(path=str(d/'recorded.png'))
     if not candidate or case!='positive':
      after=normal('after');r['pdfNoAppendLineage']=pdf_lineage(after['json'],after['pdf'])[0];c('no append canonical PDF lineage identical',r['pdfNoAppendLineage']==r['pdfBeforeLineage']);parity(before,after,'no append')
     c('no live 3D',pg.locator('canvas[aria-label*="3D"]').count()==0);c('zero pageerrors',not r['errors'])
    except Exception as e:
     r['errors'].append(str(e)or repr(e));r['traceback']=traceback.format_exc()
     try:pg.screenshot(path=str(d/'terminal-HOLD.png'))
     except Exception:pass
     persist();raise
    finally:ctx.close();persist()
  browser.close()
 rpt['pass']=len(rpt['runs'])==len(docs)*len(a.widths) and all(not r['errors']and all(r['checks'].values())for r in rpt['runs'].values())
finally:srv.shutdown();persist()
print(json.dumps({'pass':rpt['pass'],'checks':sum(sum(r['checks'].values())for r in rpt['runs'].values()),'runs':len(rpt['runs'])},ensure_ascii=False));raise SystemExit(0 if rpt['pass']else 1)
