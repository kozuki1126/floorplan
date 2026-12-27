"""F1b public source/physical floor gate. Strict pins, no automatic retries. No browser launch until explicit root grant."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE=(1188,'89b40b90257bb62e54a5a7dc3648151fdfa89d15803eac79dc72d207e18a6819')
CANDIDATE=(1201,'5c5c02bceb0d123ca152cf3cf25c6234c3a95b7543db9bd4aeb719ea8e9966c0')
DATA=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
ADIST=(7,'416a4130d97d2ce4cfbd3cd4c27255e575394d900d711088df49eef0bf5e51c0')
AINDEX='a56dbe71cce30e253673fd944ec56a1e6ea7a8a7a579777151c9b68a5f36aa61'
BDIST=(7,'7e278bde3184f95ba84e07f807bb211f7bfd3222c8f6f5eff7ada6d35638c6cb')
BINDEX='d8fccbdc9cbc87dca0d8b171e353e2d3c2382754c5ad94207bce3bda5b18e617'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
ORIGINAL_SHA='56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7'
E_F1_SHA='c620934407d40e2fb8a1a50345a115cf5d7edff507323480f6f88d1027e8e275'
L2_INPUTS={"original":"e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7","C":"fd07f9aa3aa68ae50cb82968c710f7504690b552a92fecad0089de25612d46fa","NEG-overlap":"0c9f9e46c38ed745c246156f9230ba4d6bf757ec951c64df5f2f08468aca463a","NEG-missing":"70f9d2c385936241eae57f59ceb909217f73f1b71773d8e99b67cf816299b80e","NEG-unsupported":"0b295305a9a8498ac896e9dc9658cc649ffa75c42f371829563c90b3d507744a"}
L2_CHECK_NAMES=["exact normalized import","autosave-initial","global fallback only changes","fallback-undo","fallback-redo","fallback-restored","rejected shell unchanged","rejected level unchanged","zone source changed not floor polygon","zone-undo","invalid drag unchanged","pointercancel unique SVG ancestor witness","synthetic pointercancel dispatched on actual SVG","pointercancel unchanged","NEG-overlap no replacement confirmation","NEG-overlap kept current source","NEG-missing no replacement confirmation","NEG-missing kept current source","autosave-final","reload persisted exact source","source field retained and no invented costs/geometry","source/data/build unchanged","input hashes unchanged","no uncaught browser errors"]
OWNER='finish-fictional-cafe-kitchen-reference-v1';ZONE='zone-fictional-cafe-morning-light-kitchen'
POLY=[{'xMm':0,'yMm':0},{'xMm':9000,'yMm':0},{'xMm':9000,'yMm':3250},{'xMm':0,'yMm':3250}]
ASSIGNMENT={'schemaVersion':1,'coordinateUnit':'mm','regions':[{'id':OWNER,'levelId':'level_ground','footprintRegionId':'fpr_1xsxb8klk52xk','polygonMm':POLY,'material':{'kind':'procedural','preset':'dark-tile'},'origin':{'kind':'zone-copy','zoneId':ZONE,'snapshotPolygonMm':POLY}}]}
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,groups):
 m={str(p.relative_to(root)):sha(p)for g in groups.split('/')for p in(root/g).rglob('*')if p.is_file()}
 return len(m),hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def write_json(path,d):path.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def build_inputs(original,out):
 d=json.loads(original.read_bytes());assert 'floorFinishRegionsV1'not in d['project'] and d['project']['floorFinish']=='oak'
 assert len(d['fixtures'])==40 and len(d['assets'])==14 and len(d['zones'])==7 and not d['verticalConnections'] and len(d['ceilings'])==1
 assert d['ceilings'][0]['id']=='ceiling-fictional-cafe-morning-light-reference-v1' and d['ceilings'][0]['elevation']==2.74 and d['ceilings'][0]['thickness']==.06
 lights=[f for f in d['fixtures']if f.get('assetPresetId')=='panasonic-xfx450denle9'];assert len(lights)==9 and all('消灯'in f['name']and f['placementMode']=='ceiling'for f in lights)
 assert any(f['id']=='fixture-fictional-cafe-checkout-only-reference-v1'and f['model']=='61-830-18-1'for f in d['fixtures'])
 z=next(z for z in d['zones']if z['id']==ZONE);assert (z['x'],z['y'],z['width'],z['depth'])==(0,0,9,3.25)
 assert d['project']['footprint']['base']['regions'][0]['id']=='fpr_1xsxb8klk52xk'
 c=copy.deepcopy(d);c['project']['floorFinishRegionsV1']=copy.deepcopy(ASSIGNMENT)
 neg=copy.deepcopy(c);row=copy.deepcopy(neg['project']['floorFinishRegionsV1']['regions'][0]);row['id']='overlap-negative';neg['project']['floorFinishRegionsV1']['regions'].append(row)
 miss=copy.deepcopy(c);miss['project']['floorFinishRegionsV1']['regions'][0]['material']={'kind':'registered-floor','materialId':'missing-negative'}
 unsupported=copy.deepcopy(c);assert any(m['id']=='mat_floor_oak'and m['category']=='floor'for m in c['materials'])
 unsupported['project']['floorFinishRegionsV1']['regions'][0]['material']={'kind':'registered-floor','materialId':'mat_floor_oak'}
 docs={'C':c,'NEG-overlap':neg,'NEG-missing':miss,'NEG-unsupported':unsupported};paths={'original':original}
 for key,doc in docs.items():
  p=out/(key+'-input.json');write_json(p,doc);paths[key]=p
 assert sha(paths['C'])==E_F1_SHA,'exact E-F1 candidate source'
 return d,docs,paths
def main():
 p=argparse.ArgumentParser()
 for k in ['root','original','chromium','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--arm',choices=['C'],required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True)
 p.add_argument('--lifecycle-receipt',type=Path,required=True);p.add_argument('--lifecycle-sha',required=True)
 for k in ['prior-a','prior-b','prior-c-hold']:p.add_argument('--'+k,type=Path,required=True)
 a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists() and sha(a.chromium)==CHROME and sha(a.original)==ORIGINAL_SHA
 assert a.width==1440,'raw artifacts desktop first'
 assert a.lifecycle_sha=='bbf0fabb857046781c47aac42ef0dcfeab47f5e1a991628b45cf15eb55e28951'
 expected=dict(source=BASE if a.arm=='A'else CANDIDATE,data=DATA,dist=ADIST if a.arm=='A'else BDIST,index=AINDEX if a.arm=='A'else BINDEX)
 pins=lambda:dict(source=inv(a.root,'src'),data=inv(a.root,'assets/public/scripts'),dist=inv(a.root,'dist'),index=sha(a.root/'dist/index.html'))
 def comparable_pins(v):return json.loads(json.dumps(v))
 assert pins()==expected
 a.out.mkdir();original,docs,inputs=build_inputs(a.original,a.out)
 input_hash={k:sha(v)for k,v in inputs.items()}
 prior_shas={'A':'75ce2f505d0cafe0a9db1ba31977d138fb61848ed54510b09bab537adfbd71be','B':'5aeb4fcd8eeb8655561e8ac6c9e8872b5705be6447b5d32b867996ee5c4a94da','C-hold':'c8eb60239a878af36be75f46d96e643c9aae65ef609138f0905b013932f3847d'}
 old_checks=["exact normalized import","ordinary.glb GLB2","ordinary ordinary suffix","cg-include.glb GLB2","cg-include suffix","cg-omit.glb GLB2","cg-omit suffix","ordinary-after.glb GLB2","ordinary-after ordinary suffix","ordinary raw stable after CG","same session ordinary json","same session ordinary svg","same session ordinary dxf","same session ordinary fixtures.csv","same session ordinary zones.csv","same session ordinary specifications.csv","source/data/build unchanged","input hashes unchanged","no uncaught browser errors"]
 for arm,receipt in [('A',a.prior_a),('B',a.prior_b),('C-hold',a.prior_c_hold)]:
  assert receipt.is_file()and sha(receipt)==prior_shas[arm]
  prior=json.loads(receipt.read_bytes())
  assert prior['arm']==arm[0] and prior['width']==1440 and prior['lifecycleReceiptSHA']==a.lifecycle_sha and prior['inputs']==input_hash and not prior['errors']
  assert prior['pins']==comparable_pins(dict(source=BASE if arm=='A'else CANDIDATE,data=DATA,dist=ADIST if arm=='A'else BDIST,index=AINDEX if arm=='A'else BINDEX))
  if arm=='C-hold':
   assert prior['terminal']=='HOLD'and not prior['checks']and not prior['downloads']and 'Page.screenshot: Timeout 30000ms exceeded.'in prior['failure']
  else:
   assert prior['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and [x['name']for x in prior['checks']]==old_checks and all(x['pass']for x in prior['checks'])
  for key,rec in prior['downloads'].items():assert sha(receipt.parent/key)==rec['sha256'] and (receipt.parent/key).stat().st_size==rec['bytes']
  for key,rec in prior['screens'].items():assert sha(receipt.parent/(key+'.png'))==rec['sha256'] and (receipt.parent/(key+'.png')).stat().st_size==rec['bytes']
  for key,digest in prior['inputs'].items():
   if key!='original':assert sha(receipt.parent/(key+'-input.json'))==digest
 if a.arm!='L':
  assert a.lifecycle_receipt and a.lifecycle_receipt.is_file()and re.fullmatch('[0-9a-f]{64}',a.lifecycle_sha) and sha(a.lifecycle_receipt)==a.lifecycle_sha
  lifecycle=json.loads(a.lifecycle_receipt.read_bytes())
  assert lifecycle['terminal']=='PASS_F05_PUBLIC_LIFECYCLE'and lifecycle['arm']=='L'and lifecycle['width']==1440 and lifecycle['pins']==comparable_pins(dict(source=CANDIDATE,data=DATA,dist=BDIST,index=BINDEX)) and len(lifecycle['checks'])==24
  assert lifecycle['inputs']==L2_INPUTS and [x['name']for x in lifecycle['checks']]==L2_CHECK_NAMES and all(x['pass']for x in lifecycle['checks'])and not lifecycle['errors']
 r={'terminal':'HOLD','arm':a.arm,'width':a.width,'pins':expected,'inputs':input_hash,'checks':[],'screens':{},'downloads':{},'errors':[],'lifecycleReceiptSHA':sha(a.lifecycle_receipt)if a.lifecycle_receipt else None}
 r['priorReceiptSHA']=prior_shas
 r['captureScope']='public export panel controls/alerts only; no viewport or render claim; first 30s viewport screenshot HOLD retained'
 r['captureFailures']=[];r['captureTerminal']='PENDING'
 def persist():write_json(a.out/'report.json',r)
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
 try:
  with sync_playwright()as pw:
   args=['--no-sandbox','--disable-dev-shm-usage']+(['--disable-gpu','--disable-webgl']if a.arm=='L'else['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   br=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=args)
   ctx=br.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=a.width<800,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(22000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:r['errors'].append(str(e)))
   dl_events=[];pg.on('download',lambda d:dl_events.append(d.suggested_filename))
   r['engine']={'version':br.version,'launchArgs':args};r['coherentE']={'fixtureCount':40,'nearAssets':14,'ceilingCount':1,'OFFlights':9,'scope':'E exact source; fresh combined L2 baseline lifecycle prerequisite, no E edit claim'}
   def btn(n):return pg.get_by_role('button',name=n,exact=True)
   def close():
    for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
     q=pg.locator(cls+'[role="dialog"]')
     if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
   def right(tab):
    q=pg.locator('.right-panel')
    if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
    q.get_by_role('tab',name=tab,exact=True).click();return q
   def left():
    q=pg.locator('.sidebar')
    if not q.is_visible():close();btn('条件パネルを開く').click();expect(q).to_be_visible()
    return q
   def building():
    q=left().locator('[data-role="project-building-summary"]')
    if q.get_attribute('open')is None:q.locator('summary').click()
    expect(q).to_have_attribute('open','');return q
   def screen(n):
    # Deliberately bounded, public element only. Never repeat Page.screenshot full viewport.
    try:
     q=right('出力')
     if n.endswith('-control'):
      el=q.locator('[data-role="cg-glb-disclosure"]')
     elif n.startswith('unsupported-'):
      message='GLB 3Dモデルの書き出しに失敗'if n=='unsupported-ordinary'else'CG用GLB（計画色なし）の書き出しに失敗'
      el=q.get_by_role('alert').filter(has_text=message)
     elif n in ('01-import','final'):
      el=q.locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(NORMAL['json'])))
     else:
      raise AssertionError('unregistered capture '+n)
     expect(el).to_have_count(1,timeout=10000);expect(el).to_be_visible(timeout=10000)
     box=el.bounding_box(timeout=10000);assert box and 0<box['width']<=700 and 0<box['height']<=700
     path=a.out/(n+'.png');raw=el.screenshot(path=str(path),timeout=10000);assert raw[:8]==b'\x89PNG\r\n\x1a\n'
     r['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size,'scope':'bounded actual public export element','cssBox':box};persist()
    except Exception as exc:
     # Screenshot evidence and raw artifact identity are separate observations.
     # No retry, synthetic pixels, viewport claim, or weakening of artifact checks.
     r['captureFailures'].append({'name':n,'message':str(exc)});persist()
    finally:
     if n in ('01-import','final'):close()
   def download(target,name,glb=False):
    with pg.expect_download(timeout=120000 if glb else 65000)as event:target.click()
    path=a.out/name;event.value.save_as(str(path));assert path.stat().st_size>0
    r['downloads'][name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':event.value.suggested_filename};persist()
    if glb:ck(name+' GLB2',path.read_bytes()[:8]==b'glTF\x02\x00\x00\x00')
    return path
   def ordinary_target(key):
    label='GLB 3Dモデル'if key=='glb'else NORMAL[key]
    q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(label)))
    expect(q).to_have_count(1);return q
   def dl(key,prefix):
    path=download(ordinary_target(key),prefix+'.'+key,key=='glb')
    if key=='glb':ck(prefix+' ordinary suffix','_CG_'not in r['downloads'][path.name]['suggested'])
    close();return path
   def six(prefix):return {k:dl(k,prefix)for k in NORMAL}
   def saved(prefix):return json.loads(dl('json',prefix).read_bytes())
   def eqsrc(label,d,want):ck(label,norm(d)==norm(want))
   def await_autosave(want,label):
    pg.wait_for_function("""want=>{const raw=localStorage.getItem('floorplan.autosave.v4');if(!raw)return false;const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,norm(x[k])])):x;const d=JSON.parse(raw);delete d.updatedAt;return JSON.stringify(norm(d))===JSON.stringify(norm(want));}""",arg=norm(want),timeout=20000)
    d=pg.evaluate("JSON.parse(localStorage.getItem('floorplan.autosave.v4'))");eqsrc(label,d,want);write_json(a.out/(label+'.json'),d)
   def import_key(key,invalid=False):
    q=right('出力');q.locator('input[type=file][accept*="json"]').set_input_files(str(inputs[key]))
    if invalid:
     expect(q.get_by_role('alert')).to_have_text('読み込みに失敗: 対応していない形式です')
     ck(key+' no replacement confirmation',btn('読み込んで置き換える').count()==0);screen(key+'-rejected')
    else:
     btn('読み込んで置き換える').click();expect(q.get_by_role('status').filter(has_text='読み込みました')).to_be_visible()
    close()
   def cg_target(policy):
    q=right('出力').locator('[data-role="cg-glb-disclosure"]');expect(q).to_have_count(1)
    if q.get_attribute('open')is None:q.locator('summary').click()
    expect(q).to_have_attribute('open','');q.get_by_role('combobox',name='CG用GLBの天井方針',exact=True).select_option(policy)
    return q.get_by_role('button',name='CG用GLBを書き出す',exact=True)
   def cg(policy,prefix):
    target=cg_target(policy);screen(prefix+'-control');path=download(target,prefix+'.glb',True)
    ck(prefix+' suffix',r['downloads'][path.name]['suggested'].endswith('_CG_'+policy+'.glb'));close();return path
   def reject_floor(label):
    dialog=pg.get_by_role('dialog').filter(has_text='個別床仕上げを保持できません');expect(dialog).to_be_visible();screen(label);dialog.get_by_role('button',name='閉じる',exact=True).click();close()
   def undo(label,want):
    btn('元に戻す').click();eqsrc(label,saved(label),want)
   def redo(label,want):
    btn('やり直す').click();eqsrc(label,saved(label),want)
   try:
    pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready')
    import_key('C'if a.arm in ('L','C')else'original')
    pg.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
    want=docs['C']if a.arm in ('L','C')else original
    baseline=saved('baseline');eqsrc('exact normalized import',baseline,want);screen('01-import')
    if a.arm=='L':
     await_autosave(baseline,'autosave-initial')
     q=building();q.locator('select[data-project-field="floorFinish"]').select_option('concrete');close()
     changed=copy.deepcopy(baseline);changed['project']['floorFinish']='concrete'
     eqsrc('global fallback only changes',saved('fallback-changed'),changed)
     undo('fallback-undo',baseline);redo('fallback-redo',changed);undo('fallback-restored',baseline)
     q=building();q.locator('input[data-project-field="frontage"]').fill('8.999');reject_floor('shell-shrink-rejected')
     eqsrc('rejected shell unchanged',saved('shell-after-reject'),baseline)
     q=right('表示');q.get_by_role('button',name='階を追加',exact=True).click();reject_floor('level-add-rejected')
     eqsrc('rejected level unchanged',saved('level-after-reject'),baseline)
     q=left();q.locator('[data-zone-id="'+ZONE+'"]').click();close()
     q=right('編集');zoneDepth=q.get_by_text('奥行',exact=True).locator('..').locator('input');expect(zoneDepth).to_have_count(1);zoneDepth.fill('3.2');zoneDepth.press('Enter');close()
     moved=saved('zone-moved');z=next(x for x in moved['zones']if x['id']==ZONE)
     ck('zone source changed not floor polygon',z['depth']==3.2 and moved['project']['floorFinishRegionsV1']==ASSIGNMENT)
     undo('zone-undo',baseline)
     # F0.5 shell drag local invalid and pointercancel. No project mutation through deferred draft.
     toggle=pg.locator('[data-shell-edit-toggle="true"]');toggle.click()
     handle=pg.locator('[data-shell-vertex="0"]');expect(handle).to_be_visible()
     box=handle.bounding_box();assert box;cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
     pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.move(cx+30,cy+20,steps=4);pg.mouse.up()
     reject=pg.get_by_role('dialog').filter(has_text='外形変更を取り消しました');expect(reject).to_be_visible();screen('invalid-drag-rejected');reject.get_by_role('button',name='閉じる',exact=True).click()
     eqsrc('invalid drag unchanged',saved('after-invalid-drag'),baseline)
     # Select same actual handle, send pointercancel to captured SVG; no hidden restore/new commit.
     box=handle.bounding_box();assert box;cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
     pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.move(cx+20,cy+15,steps=2)
     svg=handle.locator('xpath=ancestor::*[local-name()="svg"][1]')
     expect(svg).to_have_count(1)
     ck('pointercancel unique SVG ancestor witness',svg.evaluate("(el)=>el.localName==='svg'&&Array.from(el.querySelectorAll('[data-shell-vertex]')).some(x=>x.getAttribute('data-shell-vertex')==='0')"))
     svg.dispatch_event('pointercancel',{'pointerId':1,'pointerType':'mouse','bubbles':True})
     ck('synthetic pointercancel dispatched on actual SVG',True);pg.mouse.up()
     eqsrc('pointercancel unchanged',saved('after-cancel'),baseline);toggle.click()
     for key in ('NEG-overlap','NEG-missing'):
      import_key(key,True);eqsrc(key+' kept current source',saved(key+'-after'),baseline)
     await_autosave(baseline,'autosave-final');pg.reload(wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');eqsrc('reload persisted exact source',saved('reload'),baseline)
     ck('source field retained and no invented costs/geometry',baseline['project']['floorFinishRegionsV1']==ASSIGNMENT)
     r['terminal']='PASS_F05_PUBLIC_LIFECYCLE'
    else:
     before=six('before');ordinary=dl('glb','ordinary')
     cg('include-registered','cg-include');cg('omit-cutaway','cg-omit')
     ck('ordinary raw stable after CG',sha(dl('glb','ordinary-after'))==sha(ordinary))
     after=six('after')
     for k in NORMAL:ck('same session ordinary '+k,sha(before[k])==sha(after[k]))
     if a.arm=='C':
      import_key('NEG-unsupported');eqsrc('registered reference valid source but unsupported renderer',saved('unsupported-import'),docs['NEG-unsupported'])
      for label in ('ordinary','cg'):
       target=ordinary_target('glb')if label=='ordinary'else cg_target('include-registered')
       count=len(dl_events);target.click();q=right('出力');message='GLB 3Dモデルの書き出しに失敗'if label=='ordinary'else'CG用GLB（計画色なし）の書き出しに失敗';alert=q.get_by_role('alert').filter(has_text=message)
       expect(alert).to_contain_text('個別床仕上げ',timeout=120000);screen('unsupported-'+label)
       ck('unsupported '+label+' no download',len(dl_events)==count);close()
      eqsrc('unsupported source retained, no hidden fallback',saved('unsupported-after'),docs['NEG-unsupported'])
      import_key('original');eqsrc('legacy source explicitly restored',saved('restored-baseline'),original)
      six('restored');dl('glb','restored-ordinary');cg('include-registered','restored-cg-include');cg('omit-cutaway','restored-cg-omit')
     r['terminal']='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'
    ck('source/data/build unchanged',pins()==expected);ck('input hashes unchanged',{k:sha(v)for k,v in inputs.items()}==input_hash);ck('no uncaught browser errors',not r['errors']);screen('final')
    required_screens={'01-import','cg-include-control','cg-omit-control','unsupported-ordinary','unsupported-cg','restored-cg-include-control','restored-cg-omit-control','final'}
    assert len(r['checks'])==30 and all(x['pass']for x in r['checks'])
    assert set(r['screens'])|{x['name']for x in r['captureFailures']}==required_screens
    r['captureTerminal']='PASS_BOUNDED_PUBLIC_CONTROLS_ONLY' if not r['captureFailures']else'HOLD_BOUNDED_CAPTURE_RAW_SEPARATE'
   except Exception as exc:
    r['terminal']='HOLD';r['failure']=str(exc);r['traceback']=traceback.format_exc()
    r['captureTerminal']='HOLD_ABORTED_NO_RETRY'
   finally:persist();ctx.close();br.close()
 finally:srv.shutdown();srv.server_close()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'out':str(a.out)},ensure_ascii=False));raise SystemExit(1 if r['terminal']=='HOLD'else 2 if r['captureTerminal']!='PASS_BOUNDED_PUBLIC_CONTROLS_ONLY'else 0)
if __name__=='__main__':main()
