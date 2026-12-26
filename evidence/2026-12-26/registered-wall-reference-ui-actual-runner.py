"""Actual public registered wall reference UI A0/B, normal exports unchanged. No synthetic UI setters."""
import argparse,json,hashlib,copy,threading,http.server,socketserver,functools,re,traceback,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser();P.add_argument('--baseline',type=Path,required=True);P.add_argument('--candidate',type=Path,required=True);P.add_argument('--chrome',type=Path,required=True);P.add_argument('--out',type=Path,required=True);P.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);a=P.parse_args()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(a.baseline/'index.html')=='3f082762af6b505fe49d9f93eb56912239a618c596793a1060f91fccf606bc57' and H(a.candidate/'index.html')=='4932286051ee1382e1ef6e3811618a0c37e01fdd368a804aba8031757768188c'
assert H(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
base=a.baseline.resolve().parent;cand=a.candidate.resolve().parent
def inv(p):return {f.relative_to(p).as_posix():H(f)for f in (p/'src').rglob('*')if f.is_file()}
A,B=map(inv,(base,cand));pins=json.loads("{\"src/App.tsx\":[\"703a50d154301d2b13e922ed66cb27f8cfb8ce6d0b545d980eb8736d04077c45\",\"5f58f3b40ce4677a52f4bf6db3abb732ee9c6bd771ce00c615b7d0c0d9ad2861\"],\"src/components/RegisteredWallDesignReferenceDownload.test.tsx\":[null,\"7095de69949d10a974733dacdd5795d6410cd85bb7a6cf794cc42c739bced081\"],\"src/components/RegisteredWallDesignReferenceDownload.tsx\":[null,\"8f484f15e49ce2823dbcdcaf1a9bda2ebd14f644baa84abf0ffd657b755fa0f7\"],\"src/lib/registeredWallDesignReference.test.ts\":[null,\"58632b3a1f6e39f59f28727e3a342d15e799d973da332c37290601f8c1988691\"],\"src/lib/registeredWallDesignReference.ts\":[null,\"bfe6b2d716825ca78e221f8d031c19aa9dd2fd04266153f4f321d004cdd9ef56\"],\"src/lib/registeredWallDesignReferenceGlb.test.ts\":[null,\"f536b310287debec89a2a535d270a11d042e7eec2cabaa2e4553135dc8df95ee\"],\"src/lib/registeredWallDesignReferenceGlb.ts\":[null,\"4d96db1e24bcdd2bf23439b472b2f3ec0bd8b8b37549a0cde3354e84e48bd309\"]}");assert len(A)==1020 and len(B)==1026 and {k for k in A.keys()|B.keys()if A.get(k)!=B.get(k)}==set(pins)
for k,v in pins.items():assert [A.get(k),B.get(k)]==v,k
W=Path('/workspace/scratch/ccdb7c42ce26');src=W/'general-wall-production-raw-1630/generic-horizontal.source.json';template=W/'tenant-shell-opening-CAD-audit-static/normal-actual/A-t120-2160/input.json'
assert H(src)=='57625255eec7250063fe928662f828bf627e1bebdc04eb041f3269ee48cf1e52' and H(template)=='347232a39a343e1e0feeab950f7d9f220791842031def90ac97c6fbe6b385ecc'
a.out.mkdir(parents=True,exist_ok=False)
s=json.loads(src.read_text());doc=json.loads(template.read_text())
for k in ('project','levels','walls','openings','materials'):doc[k]=s[k]
# Native v4 footprint required; building extends beyond tenant lease, not outer facade equivalent.
fp=copy.deepcopy(json.loads(template.read_text())['project']['footprint']);fp['base']['regions'][0]['outer']['points']=[{'x':0,'y':0},{'x':12,'y':0},{'x':12,'y':12},{'x':0,'y':12}];doc['project']['footprint']=fp
for k in ('zones','fixtures','obstacles','ceilings','fixtureTypes','assets','underlays','verticalConnections'):doc[k]=[]
doc['project']['name']='汎用登録壁 GLB 合成QA';doc['walls'][0]['locked']=True
w=copy.deepcopy(doc['walls'][0]);w.update({'id':'wall-interior','name':'対象外内壁','start':{'x':3,'y':4},'end':{'x':5,'y':4},'locked':False});doc['walls'].append(w)
ctx=doc['project']['tenantContext'];ctx['edges'][0]['role']='mall-front';ctx['commonAreas'].append({'id':'wrong-common','name':'別共用参考','polygon':[{'x':2,'y':0},{'x':10,'y':0},{'x':10,'y':2},{'x':2,'y':2}],'evidence':{'state':'reference','label':'合成別資料・施工未承認'}})
doc['updatedAt']='2026-12-26T00:00:00.000Z'
inputPath=a.out/'input.json';inputPath.write_text(json.dumps(doc,ensure_ascii=False,indent=2))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
servers={}
for arm,d in [('A0',a.baseline),('B',a.candidate)]:
 s=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(d.resolve())));threading.Thread(target=s.serve_forever,daemon=True).start();servers[arm]=s
report={'outcome':'HOLD','sourcePins':pins,'sourceCounts':[len(A),len(B)],'baselineBuildSha':H(a.baseline/'index.html'),'candidateBuildSha':H(a.candidate/'index.html'),'fixtureSourceSha':H(src),'templateSha':H(template),'inputSha':H(inputPath),'widths':a.widths,'runs':{}}
def persist():(a.out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
def source_shape(x):return {k:x[k]for k in ('project','levels','walls','openings','materials')}
def inspect_glb(path):
 raw=path.read_bytes();assert struct.unpack_from('<III',raw)==(0x46546c67,2,len(raw));n,k=struct.unpack_from('<II',raw,12);assert k==0x4e4f534a;return json.loads(raw[20:20+n])
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  try:
   for arm in ('A0','B'):
    for width in a.widths:
     key=f'{arm}/{width}';d=a.out/key;d.mkdir(parents=True);r=report['runs'][key]={'checks':{},'errors':[],'hashes':{}}
     context=browser.new_context(viewport={'width':width,'height':900 if width==1440 else 844 if width==390 else 740},accept_downloads=True);page=context.new_page();page.set_default_timeout(25000);page.clock.set_fixed_time('2026-12-26T00:00:00.000Z');page.on('pageerror',lambda e:r['errors'].append(str(e)))
     def ck(k,v):r['checks'][k]=bool(v);assert v,k
     def btn(name):return page.get_by_role('button',name=name,exact=True)
     def close_dialog(name,label):
      q=page.get_by_role('dialog',name=name,exact=True);assert q.count()<=1
      if q.count()==1 and q.is_visible():
       b=q.get_by_role('button',name=label,exact=True);assert b.count()==1 and b.is_visible();b.click();return True
      return False
     def close():
      close_dialog('プロジェクト条件とゾーン','条件パネルを閉じる');close_dialog('編集と検証','編集パネルを閉じる')
     def tab(t):
      close_dialog('プロジェクト条件とゾーン','条件パネルを閉じる')
      q=page.get_by_role('dialog',name='編集と検証',exact=True)
      if q.count()!=1 or not q.is_visible():
       b=btn('編集パネルを開く');assert b.count()<=1
       if b.count()==1 and b.is_visible():b.click()
      if t=='編集':
       viewing=page.locator('button[data-group-value="viewing"]').get_attribute('aria-pressed')=='true'
       q=page.get_by_role('tab',name='情報'if viewing else'編集',exact=True);expect(q).to_have_attribute('id','right-tab-edit');q.click()
      else:page.get_by_role('tab',name=t,exact=True).click()
     def download(label,name):
      tab('出力')
      q=page.get_by_role('button',name=re.compile('^'+re.escape(label)));assert q.count()==1
      if not q.is_visible():
       proto=page.locator('[data-role=prototype-plan-exports]');assert proto.count()==1 and q.evaluate('e=>!!e.closest("[data-role=prototype-plan-exports]")')
       proto.locator('summary').click()
      with page.expect_download(timeout=90000)as e:q.click()
      f=d/name;e.value.save_as(str(f));r['hashes'][name]=H(f);return f
     def normal(prefix):
      return {n:download(label,prefix+'.'+n)for label,n in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('A3設計図PDF','pdf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('GLB 3Dモデル','glb')]}
     def select_wall(name,id):
      close();q=page.get_by_role('button',name=re.compile('^'+re.escape('壁 '+name)));assert q.count()==1
      q.press('Enter');expect(q).to_have_attribute('aria-pressed','true');ck('native selected '+id+' '+str(len(r['checks'])),q.get_attribute('aria-pressed')=='true');tab('編集')
     disclosure=page.locator('[data-role=registered-wall-design-reference-disclosure]')
     panel=page.locator('[data-role=registered-wall-design-reference-download]')
     selEdge=page.get_by_role('combobox',name='登録壁参考 正面辺',exact=True);selCommon=page.get_by_role('combobox',name='登録壁参考 共用資料',exact=True)
     save=page.get_by_role('button',name='設計寸法GLB保存',exact=True);status=page.locator('[data-role=registered-wall-design-reference-status]')
     summary=disclosure.locator(':scope > summary')
     def open_blank(tag):
      expect(disclosure).to_have_count(1);expect(disclosure).not_to_have_attribute('open','');summary.scroll_into_view_if_needed();ck(tag+' summary44',summary.bounding_box()['height']>=44)
      page.screenshot(path=str(d/(tag+'-collapsed.png')));summary.press('Enter');expect(panel).to_be_visible()
      expect(selEdge).to_have_value('');expect(selCommon).to_have_value('');expect(save).to_be_disabled();ck(tag+' blank explicit',selEdge.input_value()=='' and selCommon.input_value()=='' and save.is_disabled())
      ck(tag+' 44px',all(q.bounding_box()['height']>=44 for q in (selEdge,selCommon,save)))
     def choose(e,c,reason):
      selEdge.select_option(e);selCommon.select_option(c);expect(status).to_have_attribute('data-reason',reason)
      if reason=='ready':expect(save).to_be_enabled()
      else:expect(save).to_be_disabled()
      ck('choice '+e+'/'+c+' '+str(len(r['checks'])),status.get_attribute('data-reason')==reason and save.is_enabled()==(reason=='ready'))
     def snapshot():
      page.wait_for_function("""()=>{const x=JSON.parse(localStorage.getItem('floorplan.autosave.v4')||'null');return x&&x.project.id==='generic-wall-source'&&x.walls.length===2}""",timeout=10000)
      return page.evaluate("""()=>{const x=JSON.parse(localStorage.getItem('floorplan.autosave.v4'));return JSON.stringify({project:x.project,levels:x.levels,walls:x.walls,openings:x.openings,materials:x.materials});}""")
     try:
      page.goto('http://127.0.0.1:'+str(servers[arm].server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inputPath));btn('読み込んで置き換える').click();tab('編集');close();page.locator('button[data-group-value="plan"]').click()
      before=normal('before');loaded=json.loads(before['json'].read_bytes());main=next(w for w in loaded['walls']if w['id']=='wall-main')
      ck('exact locked source loaded',main['locked'] is True and main['start']=={'x':3,'y':8}and main['end']=={'x':7.2,'y':8}and main['thickness']==.2 and main['height']==3 and len(loaded['openings'])==2 and len(loaded['walls'])==2 and loaded['project']['tenantContext']==doc['project']['tenantContext'])
      select_wall('登録壁','wall-main')
      if arm=='A0':ck('baseline no reference action',disclosure.count()==0);page.screenshot(path=str(d/'baseline-selected.png'))
      else:
       open_blank('main');choose('e0','common-ref','wall-edge-contact');choose('e2','wrong-common','tenant-common-half-domain');choose('e2','common-ref','ready')
       ck('exact visible dimensions',all(t in status.inner_text()for t in ('L4200','t200','H3000','開口2件')))
       save.scroll_into_view_if_needed();page.screenshot(path=str(d/'expanded-ready.png'))
       ck('no actual 3D canvas before reference export',page.locator('canvas[aria-label*="3D"]').count()==0)
       snap=snapshot();ck('autosave source semantic exact',json.loads(snap)==source_shape(loaded));(d/'reference.source.json').write_text(snap)
       with page.expect_download(timeout=30000)as e:save.click()
       ck('distinct filename',e.value.suggested_filename=='registered-wall_wall-main_l1_design-reference.glb');glb=d/'reference.glb';e.value.save_as(str(glb));r['hashes']['reference.glb']=H(glb)
       j=inspect_glb(glb);root=j['nodes'][j['scenes'][j.get('scene',0)]['nodes'][0]];x=root['extras'];ck('reference scope and actual source hash',x['scope']=='registered-wall-design-dimension-reference-v1' and x['sourceSnapshotSha']==H(d/'reference.source.json') and x['upperShell']=='not-in-reference-scope' and x['wallId']=='wall-main'and x['openingIds']==['door-a','win-b']and x['expectedTriangles']==120 and x['volumeTicks3']=='1902000000000');ck('reference distinct from normal GLB',glb.read_bytes()!=before['glb'].read_bytes())
       expect(status).to_have_text('GLBの保存を開始しました。');page.screenshot(path=str(d/'save-result.png'));ck('no actual 3D canvas after reference export',page.locator('canvas[aria-label*="3D"]').count()==0)
       summary.click();expect(panel).to_have_count(0);open_blank('collapse-reset')
       select_wall('対象外内壁','wall-interior');open_blank('interior');choose('e2','common-ref','wall-edge-contact');page.screenshot(path=str(d/'interior-hold.png'))
       select_wall('登録壁','wall-main');open_blank('return-reset');choose('e2','common-ref','ready')
       close();view=page.locator('button[data-group-value="viewing"]');expect(view).to_be_visible();view.click();expect(view).to_have_attribute('aria-pressed','true');select_wall('登録壁','wall-main')
       # Mode change resets current cohort even if native disclosure remains open.
       if disclosure.get_attribute('open')is not None:
        expect(selEdge).to_have_value('');expect(selCommon).to_have_value('');expect(save).to_be_disabled();ck('view mode scope blank',True)
       else:open_blank('view-reset')
       choose('e2','common-ref','ready');ck('viewing locked ready',save.is_enabled())
       close();page.locator('button[data-group-value="editing"]').click();expect(page.locator('button[data-group-value="editing"]')).to_have_attribute('aria-pressed','true')
      after=normal('after')
      for n,f in before.items():
       ck('within build '+n,f.read_bytes()==after[n].read_bytes())
       if arm=='B':ck('cross build '+n,f.read_bytes()==(a.out/'A0'/str(width)/('before.'+n)).read_bytes())
      ck('no page errors',not r['errors'])
     except Exception:
      r['failure']=traceback.format_exc();page.screenshot(path=str(d/'HOLD.png'));raise
     finally:context.close();persist()
   report['outcome']='PASS_REFERENCE_UI_AND_7_NORMAL_OUTPUTS'
  finally:browser.close()
finally:
 for s in servers.values():s.shutdown()
 persist()
