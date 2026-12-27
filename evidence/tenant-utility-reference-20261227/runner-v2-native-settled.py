"""Public append-only non-exhaust utility source actual QA. Synthetic, not actual facility.
Frozen clock isolates geometry/price; production revision ordinarily changes with edits.
No synthetic selection/actions, no WebGL; first HOLD terminates and preserves receipt.
Height reference scope prospectively adopts the independently established exact PDF lineage contract; prior exhaust raw HOLD remains recorded.
For intentional append only, PDF /ID must equal independently derived exact canonical
document lineage; every byte outside both hex ID values and all other formats remain exact.
"""
import argparse,hashlib,json,re,traceback,threading,http.server,socketserver,functools,copy,csv,subprocess,struct,os,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--source-root',type=Path,required=True);p.add_argument('--dist',type=Path,required=True);p.add_argument('--build-sha',required=True);p.add_argument('--mode',choices=['A0','B','A1'],required=True);p.add_argument('--base',type=Path);p.add_argument('--base-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--chrome',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',choices=[1440,390,320],default=[1440,390,320]);p.add_argument('--cases',nargs='+',choices=['power-zero','water-unknown','drain-unknown-position','data-both-unknown','locked','standalone','unknown-context'],default=['power-zero','water-unknown','drain-unknown-position','data-both-unknown','locked','standalone','unknown-context']);a=p.parse_args()
H=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
W=Path('/workspace/scratch/ccdb7c42ce26')
candidate=a.mode=='B';src={str(f.relative_to(a.source_root)):H(f)for f in (a.source_root/'src').rglob('*')if f.is_file()}
inventory=hashlib.sha256(json.dumps(src,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert inventory==('b54c941e6d4c807157159cd7a080fea807bb05ae938e9d20b453ff8617f87946'if candidate else'b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545')
assert re.fullmatch(r'[0-9a-f]{64}',a.build_sha) and H(a.dist/'index.html')==a.build_sha
assert a.build_sha==('a8f5e983d819f9927fe90453787e5895cf5031e0039da2892d8c853f55a27bd5' if candidate else '5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc')
assert H(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert bool(a.base)==(a.mode in ('B','A1'))==bool(a.base_receipt_sha)
base=None
if a.mode in ('B','A1'):
 assert H(a.base/'receipt.json')==a.base_receipt_sha
 base=json.loads((a.base/'receipt.json').read_text());assert base['pass'] and base['mode']=='A0' and base['sourceInventory']=='b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545' and base['buildSha']=='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc' and base['widths']==a.widths and base['cases']==a.cases
template=W/'tenant-exhaust-tre-desktop-actual-v3-lineage/A0/positive/1440/before.json'
assert H(template)=='959b7e1a31be19655f49d2482f6573df498062ac3fc337a158045f15e82e80ea'
a.out.mkdir(parents=True,exist_ok=False);docs={};clock='2026-12-26T00:00:00.000Z'
template_doc=json.loads(template.read_text())
for case in a.cases:
 doc=copy.deepcopy(template_doc);pr=doc['project'];context=pr['tenantContext']
 assert context['heightLimits']==[] and context['fixedReferences']==[] and len(context['utilityHandoffs'])==1 and len(doc['fixtures'])==1 and doc['fixtures'][0]['id']=='fixture-apparel-smalltop-checkout-stock' and doc['fixtures'][0]['height']==2.1 and doc['fixtures'][0]['assetPresetId']=='okamura-63y6am-za75'
 pr['name']='合成設備引渡し QA';pr['notes']='合成QA・実施設ではない・施工承認なし'
 context['heightLimits']=[{'id':'old-height','name':'別位置高さ資料','polygon':[{'x':5,'y':5},{'x':6,'y':5},{'x':6,'y':6},{'x':5,'y':6}],'maxFlM':None,'evidence':{'state':'reference','label':'合成施設資料','documentRef':'QA-H-01'}}]
 context['fixedReferences']=[{'id':'old-fixed','name':'別位置貸主柱資料','kind':'column','owner':'landlord','polygon':[{'x':6,'y':7},{'x':7,'y':7},{'x':7,'y':8},{'x':6,'y':8}],'bottomFlM':None,'topFlM':None,'evidence':{'state':'reference','label':'合成施設資料','documentRef':'QA-F-01'}}]
 context['utilityHandoffs'].append({'id':'old-exhaust','name':'既存排気資料','kind':'exhaust','location':{'x':3,'y':3,'flM':2.5},'capacity':None,'evidence':{'state':'reference','label':'合成施設資料','documentRef':'QA-EX-01'}})
 doc['levels'][0]['locked']=case=='locked'
 if case=='unknown-context':context['evidence']={'state':'unknown'}
 if case=='standalone':
  for k in ('tenantContext','tenantFrontageLayouts','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1','ventilationMountReferencesV1'):pr.pop(k,None)
 doc['updatedAt']=clock;f=a.out/(case+'-input.json');f.write_text(json.dumps(doc,ensure_ascii=False,indent=2));docs[case]=f
rpt={'mode':a.mode,'sourceInventory':inventory,'buildSha':H(a.dist/'index.html'),'widths':a.widths,'cases':a.cases,'inputs':{k:H(f)for k,f in docs.items()},'clock':clock,'pass':False,'runs':{},'scope':'synthetic 2F QA, no actual site/install/ownership or capacity claims; four independent position/capacity states, 0 literal; exact ordinary bytes and PDF lineage; append source only. Prior direct mobile shortcut HOLD retained, native close then focus path only. Compact raw: screenshots ready/saved/recorded only per positive; every output retained byte-exact, duplicate file bytes may be hardlinked only after capture and receipt. First HOLD stops. V2 explicitly waits native closed and React unmount, v1 immediate HOLD retained Git manifest 2a96d8c59d1779094e9ec8198ccf5819d08ce880; source/build/payload unchanged.','priorStrictHoldGitParts':['ac4c920eea33ae7ad4f6e6f4fd5b274d95475ab9','b591f95b24fb07fd2f4c291482f34d63c88c6f27','182c87beecec73394b662a56dfd149c6b4f86a31','c8f55808ad790d6c468d47e1214a857d59a3b2e0','5320faef4809a0be86e292eb1869a55e58c1144a','cfa2b526b6a609304ca546006f8862a50b8ac579','aa66274fcf9168493a87067118b0ab5098ea4a39']}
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
def spec(case):
 return {'power-zero':('power','documented','documented','0','kW'),'water-unknown':('water','documented','unknown','',''),'drain-unknown-position':('drain','unknown','documented','12.125','L/min'),'data-both-unknown':('data','unknown','unknown','','')}[case]
def lease_compare(old,new,hid,case):
 kind,loc,cap,value,unit=spec(case);known=loc=='documented';a,b=ET.parse(old).getroot(),ET.parse(new).getroot();assert a.attrib==b.attrib
 def roles(z):return {(e.get('data-role'),e.get('data-reference-id')):e for e in z.iter() if e.get('data-reference-id')}
 ar,br=roles(a),roles(b);added={('reference-schedule-row',hid)}|({('utility-location-reference',hid),('reference-mark',hid)} if known else set())
 assert set(br)-set(ar)==added and set(ar)<=set(br)
 for k in ar:assert ET.tostring(ar[k])==ET.tostring(br[k]),k
 if known:
  p=br[('utility-location-reference',hid)];assert json.loads(p.get('data-world-grid'))==[[40001,40000]] and p.get('data-fl-mm')=='2000.1' and p.get('data-capacity-status')==('reference' if cap=='documented' else 'unknown')
 row=br[('reference-schedule-row',hid)];assert row.get('data-mark')=='U03' and row.get('data-kind')=='utility' and row.get('data-evidence')=='reference'
 t=''.join(row.itertext());assert hid in t and 'QA-U-02 rev A' in t and ('位置 4000.1,4000 ／ FL 2000.1 mm' if known else '位置未確認（図示なし）') in t and (('資料容量 '+value+' '+unit) if cap=='documented' else '容量未確認（ゼロ/無制限ではない）') in t
 ma=next(e for e in a if e.tag.endswith('metadata'));mb=next(e for e in b if e.tag.endswith('metadata'));ca,cb=json.loads(ma.text),json.loads(mb.text)
 assert cb.pop('utilityLocationsOmitted')==ca.pop('utilityLocationsOmitted')+(0 if known else 1) and ca==cb
 for parent in b.iter():
  for child in list(parent):
   if (child.get('data-role'),child.get('data-reference-id')) in added:parent.remove(child)
 mb.text=ma.text
 assert ET.tostring(a)==ET.tostring(b),'unexpected other SVG XML change'
 return {'source':hid,'roles':sorted(added),'known':known,'capacity':cap}
def service_compare(old,new,hid,case):
 kind,loc,cap,value,unit=spec(case);ar,br=csvrows(old),csvrows(new);added=[r for r in br if r['引渡しID']==hid];assert len(added)==1 and [r for r in br if r['引渡しID']!=hid]==ar
 # Compare raw lines as well as parsed rows; only the added source line may differ.
 a,b=old.read_bytes().splitlines(),new.read_bytes().splitlines();assert len(b)==len(a)+1 and [r for r in b if hid.encode() not in r]==a
 row=added[0]
 expected={'行種別':'source','検査プロジェクトID':'project-a','検査階ID':'l-a','記録プロジェクトID':'project-a','記録区画ID':'tenant-a','記録階ID':'l-a','現在範囲':'current','引渡し種別':kind,'引渡しID':hid,'引渡し名称':'合成設備参照','記録X(mm)':'4000.1' if loc=='documented' else '','記録Y(mm)':'4000' if loc=='documented' else '','記録階FL(mm)':'2000.1' if loc=='documented' else '','位置状態':'recorded' if loc=='documented' else 'unknown','資料容量値':value,'資料容量単位':unit,'資料容量状態':'recorded' if cap=='documented' else 'unknown','引渡し所有(記録)':'unknown-not-in-source-schema','引渡し出典状態':'reference','引渡し資料名':'合成施設設備資料','引渡し資料番号':'QA-U-02 rev A','引渡し資料記録日':'','明示リンク記録数':'0','取り合い参照ID':'','参照状態':'source-unknown','記録照合一致':'','接続状態':'not-designed','容量評価':'not-assessed','承認判定':'not-assessed'}
 assert all(row[k]==v for k,v in expected.items()),[(k,row[k],v) for k,v in expected.items() if row[k]!=v]
 assert row['未確認・不一致理由']=='source-owner-not-in-schema'+(' / handoff-location-unknown' if loc=='unknown' else '')+(' / handoff-capacity-unknown' if cap=='unknown' else '')
 return row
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
     f=d/name;e.value.save_as(str(f));digest=H(f);r['hashes'][name]=digest
     for root in [a.base,a.out]:
      if root is None:continue
      same_path=next((x for x in root.rglob('*'+f.suffix) if x.is_file() and x!=f and x.stat().st_size==f.stat().st_size and H(x)==digest and x.read_bytes()==f.read_bytes() and x.stat().st_mode==f.stat().st_mode and x.stat().st_uid==f.stat().st_uid and x.stat().st_gid==f.stat().st_gid and os.listxattr(x)==os.listxattr(f)==[]),None)
      if same_path:
       old= f.stat();r.setdefault('exactHardlinks',{})[name]={'source':str(same_path),'originalMtimeNs':old.st_mtime_ns,'originalAtimeNs':old.st_atime_ns,'sha256':digest};tmp=f.with_suffix(f.suffix+'.dedup-temp');os.link(same_path,tmp);os.replace(tmp,f);assert H(f)==digest;break
     persist();return f
    def normal(prefix,keys=NORMAL):
     q=tab('出力').locator('[data-role="standard-plan-exports"]')
     return {k:save(q.get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k]))),prefix+'.'+k)for k in keys}
    def context_panel():
     q=tab('表示');toggle=q.get_by_role('button',name='施設内テナント参照を表示',exact=True);expect(toggle).to_have_count(1)
     if toggle.get_attribute('aria-pressed')!='true':toggle.click()
     expect(toggle).to_have_attribute('aria-pressed','true')
     return q
    def fold():
     return context_panel().locator('[data-role="tenant-utility-reference-disclosure"]')
    def bounds(loc,name):
     loc.scroll_into_view_if_needed();b=loc.bounding_box();r.setdefault('controlBounds',{})[name]=b;c(name+' touch/width',b is not None and b['height']>=43.9 and b['x']>=-1 and b['x']+b['width']<=width+1)
    def begin(name):
     q=fold();expect(q).to_have_count(1)
     if q.get_attribute('open')is not None:q.locator(':scope>summary').click()
     # Native <details> toggles open synchronously; the React onToggle event
     # updates mounted authoring asynchronously. V1 immediate-count HOLD remains.
     # Wait only for observable native closed + exact unmount, without sleeps.
     expect(q).not_to_have_attribute('open','')
     expect(q.locator('[data-role=tenant-utility-reference-authoring]')).to_have_count(0)
     c(name+' closed no authoring',q.locator('[data-role=tenant-utility-reference-authoring]').count()==0)
     summary=q.locator(':scope>summary');bounds(summary,name+' summary');summary.press('Space');expect(q).to_have_attribute('open','')
     new=q.get_by_role('button',name='新規設備参照',exact=True);bounds(new,name+' new');new.click()
     f=q.locator('[data-role=tenant-utility-reference-form]');expect(f).to_be_visible()
     labels={'name':'設備参照の名称','kind':'設備参照の種類','loc':'設備参照位置資料状態','cap':'設備参照容量資料状態','label':'設備参照施設資料名','source':'設備参照資料番号'}
     fields={k:f.get_by_label(v,exact=True) for k,v in labels.items()}
     for k,v in fields.items():bounds(v,name+' '+k);c(name+' blank '+k,v.input_value()=='')
     c(name+' no default location/capacity or preview',f.get_by_label('設備参照X mm').count()==0 and f.get_by_label('設備参照容量値').count()==0 and f.locator('[data-role=tenant-utility-reference-preview]').count()==0)
     return q,f,fields
    def fill(form,fields,name,kind=None,loc=None,cap=None,x='4000.1',y='4000',fl='2000.1',value=None,unit=None,source='QA-U-02 rev A'):
     k,l,p,v,u=spec(case)
     kind=k if kind is None else kind;loc=l if loc is None else loc;cap=p if cap is None else cap;value=v if value is None else value;unit=u if unit is None else unit
     for kk,vv in {'name':'合成設備参照','label':'合成施設設備資料','source':source}.items():fields[kk].fill(vv)
     fields['kind'].select_option(kind);fields['loc'].select_option(loc);fields['cap'].select_option(cap)
     for state,slist in [(loc,[('設備参照X mm',x),('設備参照Y mm',y),('設備参照階FL mm',fl)]),(cap,[('設備参照容量値',value),('設備参照容量単位',unit)])]:
      for label,v in slist:
       elm=form.get_by_label(label,exact=True)
       if state=='documented':bounds(elm,name+' '+label);elm.fill(v)
       else:expect(elm).to_have_count(0)
     verify=form.get_by_role('button',name='確認',exact=True);bounds(verify,name+' verify');verify.click()
    def payload(record,hid,case):
     kind,loc,cap,value,unit=spec(case)
     return record=={'id':hid,'name':'合成設備参照','kind':kind,'location':{'x':4.0001,'y':4,'flM':2.0001} if loc=='documented' else None,'capacity':{'value':float(value),'unit':unit} if cap=='documented' else None,'evidence':{'state':'reference','label':'合成施設設備資料','documentRef':'QA-U-02 rev A'}}
    def notify_state(present):
     notice=pg.locator('[data-role=tenant-utility-reference-receipt]')
     if present:expect(notice).to_be_visible();expect(notice).to_have_text('設備引渡し参照を記録しました')
     else:expect(notice).to_have_count(0)
    def close_right():
     drawer=pg.get_by_role('dialog',name='編集と検証',exact=True)
     if drawer.count() and drawer.is_visible():drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     else:btn('編集パネルを閉じる').click()
     expect(pg.locator('.right-panel')).not_to_be_visible()
    def open_right():
     panel=pg.locator('.right-panel')
     if not panel.is_visible():btn('編集パネルを開く').click()
     expect(panel).to_be_visible();return panel
    def commit_ui(name):
     q,form,f=begin(name);kind,loc,cap,value,unit=spec(case);fill(form,f,name);preview=form.locator('[data-role=tenant-utility-reference-preview]')
     expect(preview).to_have_attribute('data-location-state',loc);expect(preview).to_have_attribute('data-capacity-state',cap)
     expect(preview).to_contain_text('2F基準 FL 2000.1 mm' if loc=='documented' else '位置未確認（図示なし）')
     expect(preview).to_contain_text('階FL0＝建物基準 4200 mm')
     expect(preview).to_contain_text('資料容量 '+value+' '+unit if cap=='documented' else '容量未確認（0・無制限ではない）')
     expect(form).to_contain_text('資料参照のみ／接続・容量評価・承認は未確認')
     savebutton=form.get_by_role('button',name='参考として記録',exact=True);bounds(savebutton,name+' save');expect(savebutton).to_be_enabled()
     if name=='commit':pg.screenshot(path=str(d/'ready.png'))
     savebutton.click();expect(form).to_have_count(0)
     expect(tab('表示').get_by_role('button',name='施設内テナント参照を表示',exact=True)).to_have_attribute('aria-pressed','false')
     notify_state(True);c(name+' exact scoped success and tenant auto-off',True)
     if name=='commit':pg.screenshot(path=str(d/'saved.png'))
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
     if not candidate or case=='standalone':
      q=tab('表示');c('no new source authoring',q.locator('[data-role=tenant-utility-reference-authoring]').count()==0 and q.get_by_role('button',name='新規設備参照',exact=True).count()==0)
     elif case in ('locked','unknown-context'):
      q=fold();expect(q).to_have_count(1);q.locator(':scope>summary').click();expect(q.get_by_role('button',name='新規設備参照',exact=True)).to_be_disabled();c('ineligible no draft',q.locator('[data-role=tenant-utility-reference-form]').count()==0);pg.screenshot(path=str(d/'ineligible.png'))
     else:
      q,form,f=begin('cancel')
      fill(form,f,'kind',kind='');expect(q.get_by_role('status')).to_have_text('種類を選択')
      fill(form,f,'no location',loc='');expect(q.get_by_role('status')).to_have_text('位置の資料状態を選択')
      fill(form,f,'no capacity',cap='');expect(q.get_by_role('status')).to_have_text('容量の資料状態を選択')
      fill(form,f,'outside',loc='documented',x='-0.1');expect(q.get_by_role('status')).to_have_text('区画外（この記録範囲外）')
      fill(form,f,'duplicate old water',loc='documented',x='1000',y='1000',fl='100');expect(q.get_by_role('status')).to_have_text('同じ位置の引渡し資料を記録済み')
      fill(form,f,'duplicate old exhaust',loc='documented',x='3000',y='3000',fl='2500');expect(q.get_by_role('status')).to_have_text('同じ位置の引渡し資料を記録済み')
      fill(form,f,'duplicate old air return',loc='documented',x='2000',y='2000',fl='2450');expect(q.get_by_role('status')).to_have_text('同じ位置の引渡し資料を記録済み')
      fill(form,f,'wrong datum',loc='documented',fl='6200.1');expect(q.get_by_role('status')).to_have_text('現在階のFL範囲外')
      fill(form,f,'invalid capacity precision',cap='documented',value='1.0000001',unit='kW');expect(q.get_by_role('status')).to_have_text('資料容量値・単位を確認（未確認なら空欄）')
      fill(form,f,'invalid capacity unit',cap='documented',value='1',unit='');expect(q.get_by_role('status')).to_have_text('資料容量値・単位を確認（未確認なら空欄）')
      fill(form,f,'invalid source',source='');expect(q.get_by_role('status')).to_have_text('資料名・番号を入力')
      fill(form,f,'kind-reset initial',kind='power',loc='documented',cap='documented',value='25',unit='kW')
      expect(form.locator('[data-role=tenant-utility-reference-preview]')).to_be_visible()
      f['kind'].select_option('water');c('kind change clears both states and preview',f['loc'].input_value()=='' and f['cap'].input_value()=='' and form.locator('[data-role=tenant-utility-reference-preview]').count()==0)
      f['loc'].select_option('documented');f['cap'].select_option('documented')
      for label in ['設備参照X mm','設備参照Y mm','設備参照階FL mm','設備参照容量値','設備参照容量単位']:c('kind change clears '+label,form.get_by_label(label,exact=True).input_value()=='')
      form.get_by_role('button',name='取消',exact=True).click();expect(form).to_have_count(0);q.locator(':scope>summary').click();expect(q.locator('[data-role=tenant-utility-reference-authoring]')).to_have_count(0)
      q,form,f=begin('collapse');fill(form,f,'collapse');q.locator(':scope>summary').click();expect(form).to_have_count(0)
      q,form,f=begin('stale');fill(form,f,'stale');expect(form.get_by_role('button',name='参考として記録',exact=True)).to_be_enabled()
      mode('viewing');q=fold()
      if q.get_attribute('open')is None:q.locator(':scope>summary').click()
      expect(q.locator('[data-role=tenant-utility-reference-form]')).to_have_count(0);expect(q.get_by_role('button',name='新規設備参照',exact=True)).to_be_disabled();mode('editing')
      commit_ui('commit')
      close_right();open_right();notify_state(False);c('success cannot resurrect after drawer close/reopen',True)
      after=normal('after');edited=json.loads(after['json'].read_text());same=copy.deepcopy(edited);record=same['project']['tenantContext']['utilityHandoffs'].pop()
      c('only one source record changed, frozen revision',same==loaded);hid=record['id'];c('new unique source identity',bool(hid) and hid not in {x['id']for x in loaded['project']['tenantContext']['utilityHandoffs']})
      c('exact payload no physical inference',payload(record,hid,case))
      for ext in before:
       if ext not in ('json','pdf'):c('after ordinary bytes '+ext,before[ext].read_bytes()==after[ext].read_bytes())
      r['pdfIntentionalAppendLineage']=pdf_intentional_append(before,after);c('after PDF exact lineage and non-ID bytes',True)
      newsvg,newcsv=references('after');r['leaseAudit']=lease_compare(oldsvg,newsvg,hid,case);c('lease exact source-only XML addition',True);r['serviceAudit']=service_compare(oldcsv,newcsv,hid,case);c('service CSV exactly one source row no links',True)
      q=fold();q.locator(':scope>summary').click() if q.get_attribute('open')is None else None
      article=q.locator('[data-role=tenant-utility-detail][data-utility-id="'+hid+'"]');expect(article).to_have_count(1);expect(article).to_contain_text('QA-U-02 rev A')
      close_mobile();shape=pg.locator('[data-role=tenant-utility-location-reference][data-reference-id="'+hid+'"]');kind,loc,cap,value,unit=spec(case)
      expect(shape).to_have_count(1 if loc=='documented' else 0)
      if loc=='documented':
       expect(shape).to_have_attribute('data-utility-kind',kind);expect(shape).to_have_attribute('data-capacity-status','reference' if cap=='documented' else 'unknown');expect(shape.locator('circle')).to_have_attribute('cx','4.0001');expect(shape.locator('circle')).to_have_attribute('cy','4')
      c('plan marker exact location or omitted',True)
      close_mobile();undo=btn('元に戻す');expect(undo).to_be_enabled();undo.click();notify_state(False)
      u=normal('undo');r['pdfUndoLineage']=pdf_lineage(u['json'],u['pdf'])[0];c('Undo canonical PDF lineage identical',r['pdfUndoLineage']==r['pdfBeforeLineage']);parity(before,u,'undo restores all ordinary raw');us,uc=references('undo');c('undo restores both reference raw',us.read_bytes()==oldsvg.read_bytes()and uc.read_bytes()==oldcsv.read_bytes())
      close_mobile();redo=btn('やり直す');expect(redo).to_be_enabled();redo.click();notify_state(False)
      rr=normal('redo');r['pdfRedoLineage']=pdf_lineage(rr['json'],rr['pdf'])[0];c('Redo canonical PDF lineage identical',r['pdfRedoLineage']==r['pdfIntentionalAppendLineage']['after']);parity(after,rr,'redo exact all ordinary raw');rs,rc=references('redo');c('redo exact both reference raw',rs.read_bytes()==newsvg.read_bytes()and rc.read_bytes()==newcsv.read_bytes());pg.screenshot(path=str(d/'recorded.png'))
      # Fresh real UI commits after undo make each notice lifetime check independent.
      # Do not use old success after a close to claim focus/tab/mode tests.
      for which in ['focus','tab','mode','undo-redo']:
       close_mobile();btn('元に戻す').click()
       commit_ui('fresh-'+which)
       if which=='focus':
        if width!=1440:
         # Existing mobile drawer intentionally inerts Header. The original direct
         # keyboard path from an interactive focus is a retained HOLD, not reclassified.
         # New independent supported route: user closes the modal, then uses Header.
         expect(pg.locator('.app-header')).to_have_attribute('inert','')
         c('mobile focus header inert during modal',True)
         close_right();notify_state(False)
         expect(pg.locator('.panel-scrim:visible')).to_have_count(0)
         expect(pg.locator('.app-header')).not_to_have_attribute('inert','')
         expect(btn('編集パネルを開く')).to_be_focused()
         c('mobile supported native close with scrim gone and Header opener restored before focus',True)
        btn('集中表示').click();expect(pg.locator('.right-panel')).not_to_be_visible()
        expect(btn('集中表示を終了')).to_have_attribute('aria-pressed','true');notify_state(False)
        btn('集中表示を終了').click();expect(btn('集中表示')).to_have_attribute('aria-pressed','false')
        panel=open_right();expect(panel.get_by_role('tab',name='表示',exact=True)).to_have_attribute('aria-selected','true');notify_state(False)
       elif which=='tab':
        tab('出力');tab('表示');notify_state(False)
       elif which=='mode':
        mode('viewing');mode('editing');tab('表示');notify_state(False)
       else:
        close_mobile();btn('元に戻す').click();tab('表示');notify_state(False)
        close_mobile();btn('やり直す').click();tab('表示');notify_state(False)
       c('independent '+which+' successful receipt cannot resurrect',True)
       current=normal('lifecycle-'+which,{'json':NORMAL['json']});data=json.loads(current['json'].read_text());record2=data['project']['tenantContext']['utilityHandoffs'].pop()
       c('independent '+which+' exact one persisted source, no receipt in JSON',data==loaded and payload(record2,record2['id'],case))
      c('preserved original explicit 2100mm source fixture',loaded['fixtures'][0]['height']==2.1)
     if not candidate or case not in ('power-zero','water-unknown','drain-unknown-position','data-both-unknown'):
      after=normal('after');r['pdfNoAppendLineage']=pdf_lineage(after['json'],after['pdf'])[0];c('no append canonical PDF lineage identical',r['pdfNoAppendLineage']==r['pdfBeforeLineage']);parity(before,after,'no append')
      if case!='standalone':
       fs,fc=references('after');c('no append both reference raw exact',fs.read_bytes()==oldsvg.read_bytes()and fc.read_bytes()==oldcsv.read_bytes())
      if a.mode=='A1':
       for ext,f in after.items():
        old=a.base/case/str(width)/('after.'+ext);c('A1 cross after '+ext,H(old)==base['runs'][tag]['hashes']['after.'+ext]and old.read_bytes()==f.read_bytes())
       if case!='standalone':
        for f in (fs,fc):
         old=a.base/case/str(width)/f.name;c('A1 cross after '+f.name,H(old)==base['runs'][tag]['hashes'][f.name]and old.read_bytes()==f.read_bytes())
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
