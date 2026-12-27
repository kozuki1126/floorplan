"""W5b V3 UTC ZIP date only, isolated positive triad / independent negative contexts; real fresh CG export, local browser software if available, no video/render quality claim."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,threading,traceback,zipfile,struct,subprocess
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
from pypdf import PdfReader
ROOTSRC='6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2'
BSRC='ec4d5fa2a9db52244a6b1faa088a9d647b6592c92cf006514ad508e573d1868c'
BASE='86ca6049ad83f21cf19d52e19a663cafd58f127d'
PATCH=[["src/App.tsx","02c6820064cc95d096de1a2e8ae515f441f6fbe27e15403604a9ca3e6cad6bf6","5107f69fc388fb7bed1042ddae800e7239c55624d58ea48de1798d1328f7143e"],["src/components/ExportPanel.tsx","91f1f064504b3de6eae6f7dc1269ce79b9814b9f579f72189ed2b422a57e674f","c1e2d09290ff8d08f03f449faf4caf0024d116d6f7f6a5d0141c14be230731ff"],["src/components/WalkthroughProductionPackageExportControl.test.tsx","","4dfb51e1089710b7d56c4b561f4cb3c4129d270b72c91539f8c97ad1af867e31"],["src/components/WalkthroughProductionPackageExportControl.tsx","","2b7cdee6ef027ea7b493471411e6a71ba49a92734fb31e117588ac51ea512428"],["src/lib/useWalkthroughProductionPackageAppSession.test.ts","","5e536b5f8d86c3834ac0c0f797138fd5238d0ca62efc8dcf6779b5d1c629f0d1"],["src/lib/useWalkthroughProductionPackageAppSession.ts","","21cbc2e7491c3bc8f679ba549f6892ded4fd39de5a6ec01e02d85e0075a1d6ab"],["src/lib/useWalkthroughSidecarAppSession.test.ts","e9ef313c461e304b557d9b509db4552455ff21d70ad43dba90403a7ceae7d612","7bcd4452c09e11db5ed97e1aeced7509971ea53beee4746bf86fb621c9c8da61"],["src/lib/useWalkthroughSidecarAppSession.ts","15868e55609e4bc17d50d93fe671992d5411a49b07d8ca31bf0d73e8808a3c33","928a76d959a97aeb020c537013422680cdcb21dd872e8bb1f4d329045fb703ee"],["src/lib/walkthroughProductionPackageV1.test.ts","","f84b8cf98796fc661638974fb4c799bd647106de521f1609ef2ab62bda2e1b24"],["src/lib/walkthroughProductionPackageV1.ts","","24ab3ab2ea08072d7c0cc62bb94569db112de4e0d875ceb38df2a4061e7d1a5f"]]
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
PROJECT='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
SIDECAR='5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5'
CANON='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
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
 p.add_argument('--width',type=int,choices=[1440,390,320],required=True);p.add_argument('--phase',choices=['negative-tab'],required=True);a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists()
 assert sha(a.project)==PROJECT and sha(a.sidecar)==SIDECAR and sha(a.chromium)==CHROME
 ai,bi=inv(a.a_root,'src'),inv(a.b_root,'src');assert (len(ai),dig(ai),len(bi),dig(bi))==(1189,ROOTSRC,1195,BSRC)
 assert {k:(ai.get(k)or '',bi.get(k))for k in set(ai)|set(bi)if ai.get(k)!=bi.get(k)}=={k:(old,new)for k,old,new in PATCH}
 assert dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')
 assert (a.a_dist,a.a_index)==('6d70b4c4c4342269ff04940c9819244c0c9df0946ae8da4937600a32f76ea563','a0a90b6c1cb244cfa23f10a739f903b9ce485b7c2973b5decc50357a2fce8abd') and (a.b_dist,a.b_index)==('67dd5362575a9b2761eebbd3ba5fe41ba6243889867990ccdff793125be97560','da13861493e93d48254431298e1019fd98345ed200bbccd513b5317a273d8ef6')
 assert dig(inv(a.a_root,'dist'))==a.a_dist and sha(a.a_root/'dist/index.html')==a.a_index
 assert dig(inv(a.b_root,'dist'))==a.b_dist and sha(a.b_root/'dist/index.html')==a.b_index
 recipe=json.loads(a.sidecar.read_bytes());assert recipe['source']['sha256']==CANON and recipe['source']['projectId']==json.loads(a.project.read_bytes())['project']['id']
 a.out.mkdir();r={'schema':'W5b-PASSIVE-v3-UTC-isolated-public-package-negative-visible-tab-v5','scopeNote':'Independent visible Three pending native export witness; original plan hidden-mount scope unresolved; no assertion of detailed scene-build start','priorLockKeyboardHOLD':'V3 same 3D to plan Alt+1 timeout18s, no lock verdict; pointer HOLD also retained','priorGeometryCaptureHOLD':'V3 original negative geometry actual raw 12 pass; terminal full page screenshot timeout 20000ms after fonts loaded; preserved original report','priorPositiveHOLDArchive':'6c9c294bd5845dc73fba3c35d89dc2e965baf5df','phase':a.phase,'priorActualHOLD':'af358221cc3c1302cd54d617bc0d57b6be9d16a7af474cdd5e6b8f2e08585766','base':BASE,'passiveRebaseProof':'84c39d875591632c1b8732fb4efe1c2cda5331c9','priorTscHOLD':'2023276e15a7171ff53b16df43445981ef1fd445','terminal':'HOLD','width':a.width,'baseSource':ROOTSRC,'candidateSource':BSRC,'sourceProjectSHA':PROJECT,'sidecarSHA':SIDECAR,'sourceCanonicalSHA':CANON,'aDist':a.a_dist,'bDist':a.b_dist,'aIndex':a.a_index,'bIndex':a.b_index,'noRendererOrVideoCertification':True,'arms':{},'cross':[]}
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
  def close():
   for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
    q=pg.locator(cls+'[role="dialog"]')
    if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
  def right(tab):
   q=pg.locator('.right-panel')
   if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
   q.get_by_role('tab',name=tab,exact=True).click();return q
  def group(v):close();q=pg.locator('button[data-group-value="'+v+'"]');q.click();expect(q).to_have_attribute('aria-pressed','true')
  def same_three():
   three=pg.locator('button[data-group-value="three"]');plan=pg.locator('button[data-group-value="plan"]')
   expect(three).to_have_attribute('aria-pressed','true');expect(plan).to_have_attribute('aria-pressed','false')
   canvas=pg.locator('.three-canvas canvas[role="application"][aria-label="店舗3Dプレビュー"]')
   expect(canvas).to_be_visible()
   return canvas
  def actual_three_geometry_select(base):
   same_three();close()
   target=next(f for f in base['fixtures']if f['id']==FID)
   assert sum(f['name']==target['name'] for f in base['fixtures'])==1
   canvas=same_three();expect(canvas).to_have_attribute('tabindex','0');canvas.focus(timeout=18000);expect(canvas).to_be_focused()
   status=pg.locator('.three-panel .sr-only[role="status"][aria-atomic="true"]')
   expected='3D選択: 什器「'+target['name']+'」、編集可能'
   # Source keyboard candidate order is finite; one public N per entity,
   # no direct selection state or programmatic app event injection.
   states=[status.inner_text()]
   max_steps=sum(len(base[k]) for k in ['zones','walls','openings','ceilings','fixtures','obstacles'])
   for _ in range(max_steps):
    if states[-1]==expected:break
    prior=states[-1];canvas.press('n',timeout=18000);expect(status).not_to_have_text(prior)
    states.append(status.inner_text())
   z['publicThreeSelectionAnnouncements']=states;persist()
   ck('public Three keyboard selects exact unique native fixture',states[-1]==expected)
   q=right('編集');fieldset=q.locator('fieldset.selected-properties')
   expect(fieldset.get_by_label('名称',exact=True)).to_have_value(target['name'])
   same_three();return q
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
   q=actual_three_geometry_select(base);fs=q.locator('fieldset[aria-label="基本配置"]');fs.get_by_role('radio',name='mm（ミリメートル）').check();fs.get_by_role('radio',name='回転前左上（既定）').check()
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
   if package.get_attribute('open')is None:summary.click()
   expect(package).to_have_attribute('open','');return summary
  def package_button():return package.get_by_role('button',name='制作パックを書き出す',exact=True)
  def save_download(ev,path):
   dl=ev.value;dl.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':dl.suggested_filename};persist();return path
  def cg_direct(policy,tag):
   q=right('出力').locator('[data-role="cg-glb-disclosure"]');expect(q).to_be_visible()
   if q.get_attribute('open')is None:q.locator(':scope > summary').click()
   q.get_by_label('CG用GLBの天井方針',exact=True).select_option(policy)
   with pg.expect_download(timeout=180000)as ev:q.get_by_role('button',name='CG用GLBを書き出す',exact=True).click()
   path=save_download(ev,d/(tag+'.glb'));ck('explicit direct CG file '+tag,path.stat().st_size>0 and ev.value.suggested_filename.endswith('_CG_'+policy+'.glb'));return path
  def normal_glb(tag):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^GLB'))
   with pg.expect_download(timeout=180000)as ev:q.click()
   path=save_download(ev,d/(tag+'.glb'));ck('explicit ordinary GLB '+tag,path.stat().st_size>0 and ev.value.suggested_filename.endswith('.glb'));return path
  def capture_native_source(doc):
   # Independent JS canonical sort and neutral W3 view/time profile. JSON
   # number formatting is JS native, not Python rounding/coercion.
   oracle="""const fs=require('node:fs'),crypto=require('node:crypto');const d=JSON.parse(fs.readFileSync(0,'utf8'));d.updatedAt='1970-01-01T00:00:00.000Z';d.viewSettings={template:'work',projection:'perspective',layers:{spaces:true,walls:true,openings:true,ceilings:false,fixtures:true,obstacles:true,annotations:true,underlays:true},sectionBox:{enabled:false,minX:-1000,maxX:1000,minY:-1000,maxY:1000,minZ:-1000,maxZ:1000},showShadows:true,showEdges:true,showGrid:true,exposure:1};const sort=x=>Array.isArray(x)?x.map(sort):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;process.stdout.write(crypto.createHash('sha256').update(JSON.stringify(sort(d),null,2),'utf8').digest('hex'));"""
   out=subprocess.run(['node','-e',oracle],input=json.dumps(doc,ensure_ascii=False).encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True);return out.stdout.decode()
  def raw_cg(raw,policy,doc):
   ck('CG GLB binary length/header',len(raw)>28 and raw[:4]==b'glTF' and struct.unpack_from('<II',raw,4)==(2,len(raw)))
   n,typ=struct.unpack_from('<II',raw,12);jbytes=raw[20:20+n];m,bt=struct.unpack_from('<II',raw,20+n);bb=raw[28+n:28+n+m]
   ck('CG two exact chunks',typ==0x4e4f534a and bt==0x004e4942 and n%4==0 and m%4==0 and m>0 and 28+n+m==len(raw))
   gltf=json.loads(jbytes);scene=gltf['scenes'][gltf.get('scene',0)];ck('CG unique selected scene root',len(scene['nodes'])==1);root_index=scene['nodes'][0];root=gltf['nodes'][root_index];extra=root['extras'];cg=extra['cgExport']
   ck('CG detailed metadata and source name',root['name']=='Floorplan_DetailedExportModel' and extra['units']=='meters' and extra['exportQuality']=='detailed' and extra['viewportIndependent'] is True and extra['projectName']==doc['project']['name'] and extra['storeType']==doc['project']['storeType'])
   ids=[c['id']for c in doc['ceilings']];ck('CG selected registered ceiling policy',cg['version']==1 and cg['ceilingPolicy']==policy and cg['registeredCeilingIds']==ids and cg['includedCeilingIds']==(ids if policy=='include-registered'else []))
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
    ck('ZIP explicit editorial scope no video/audio '+path.name,manifest['app']=='floorplan-walkthrough-production-package'and manifest['version']==1 and manifest['scope']=='editorial-production-input-only'and manifest['provenance']=='same-live-native-document-cg-request-v1'and manifest['limitations']['audio']=='none'and manifest['limitations']['video']=='none'and manifest['limitations']['render']=='not-assessed')
    evidence=raw_cg(raw,policy,doc);scene=manifest['files']['scene'];ck('ZIP actual CG raw exact same-policy direct '+path.name,raw==direct.read_bytes()and scene['path']=='scene.cg.glb'and all(scene[k]==evidence[k]for k in ['sha256','bytes','jsonChunkSha256','binChunkSha256']))
    ck('ZIP CG metadata exact '+path.name,manifest['cg']=={**evidence['cg'],'importedFixtureCount':evidence['importedFixtureCount']})
    for k,data,name in [('sidecar',side,'walkthrough.floorplan-walkthrough.json'),('readme',readme,'README.txt')]:
     f=manifest['files'][k];ck('ZIP exact SHA/bytes '+k+' '+path.name,f=={'path':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
    ck('ZIP exact coordinate and plan context '+path.name,manifest['coordinates']=={'profile':'floorplan-plan-mm-local-fl-to-gltf-y-up-m-v1','frontageM':doc['project']['frontage'],'depthM':doc['project']['depth'],'levels':[{'id':l['id'],'elevationM':l['elevation']}for l in doc['levels']],'gltfAxis':'X=planXmm/1000-frontageM/2;Y=levelElevationM+FLmm/1000;Z=planYmm/1000-depthM/2','yaw':'0=-Z;positive=+X','pitch':'positive=+Y'} and manifest['plan']=={'id':expected['id'],'durationSeconds':13,'frameRate':24,'aspect':expected['aspect'],'shotIds':[s['id']for s in expected['shots']]})
    write(d/(path.stem+'.manifest.json'),manifest);z.setdefault('packageEvidence',{})[path.name]={'manifest':manifest,'glb':evidence,'exactDirect':True,'archiveSHA':sha(path)};persist()
  def package_download(policy,tag,expected,doc,direct):
   open_package();package.get_by_label('動画制作パックの天井方針',exact=True).select_option(policy)
   with pg.expect_download(timeout=180000)as ev:package_button().click()
   path=save_download(ev,d/(tag+'.zip'));ck('one explicit package ZIP '+tag,ev.value.suggested_filename=='walkthrough-production.zip');package_verify(path,policy,expected,doc,direct);return path
  def reject_stale(tag):
   open_package();count=len(z['downloadEvents'])
   if package_button().is_disabled():
    ck('known stale disabled reason '+tag,package.get_by_text('表示タブで原本を再照合してください。',exact=True).is_visible())
   else:
    package_button().click();expect(pg.get_by_text('動画制作パック（ZIP）の書き出しに失敗: 動画計画の原本を表示タブで再照合してください。',exact=True)).to_be_visible(timeout=30000)
   same_three();ck('stale no package download and same visible Three workspace '+tag,len(z['downloadEvents'])==count and pg.locator('button[data-group-value="three"]').get_attribute('aria-pressed')=='true')
  try:
   pg.goto(url+'/',wait_until='domcontentloaded');load_project();group('plan');right('出力')
   if name=='B':
    count=len(z['downloadEvents']);open_package();pg.wait_for_timeout(250);ck('W5 missing accepted plan disabled',len(z['downloadEvents'])==count and pg.locator('.three-wrap.hidden').count()==0 and package_button().is_disabled()and package.get_by_text('表示タブで動画計画を読み込んでください。',exact=True).is_visible())
    # Initial missing check is raw/DOM. Negative capture has a separate final bounded control receipt.
   else:ck('legacy baseline no package control',package.count()==0)
   set_template('プレゼン');group('plan');before=bundle('before') if a.phase=='positive' else {'json':dl('json','before')};base=json.loads(before['json'].read_bytes());ck('independent native source canonical exact',capture_native_source(base)==CANON)
   flags=history_flags();group('three');open_card();state('empty');import_sidecar(a.sidecar);state('current');expected=copy.deepcopy(recipe)
   ins=inspector('exterior');draft(ins);fill(ins,'目線 FL (mm)','1600.1');fill(ins,'焦点距離 (mm)','28');apply(ins);expected['shots'][0]['eyeHeightMm']=1600.1;expected['shots'][0]['lens']['focalLengthMm']=28;save_sidecar('accepted-edited',expected)
   ck('sidecar acceptance no native history action',history_flags()==flags)
   same_three();right('出力');same_three();ck('accepted plan Output available in same Three view without mode switch',pg.locator('button[data-group-value="three"]').get_attribute('aria-pressed')=='true')
   if a.phase!='positive':
    assert name=='B'
    open_package();expect(package_button()).to_be_enabled()
    count=len(z['downloadEvents'])
    if a.phase=='negative-geometry':
     edit_x(base);reject_stale('geometry');close();btn('元に戻す').click();restored=dl('json','restored')
     same_three();ck('native geometry Undo exact in existing Three',norm(json.loads(restored.read_bytes()))==norm(base))
    elif a.phase=='negative-lock':
     q=right('表示');lock=q.get_by_role('checkbox',name='ロック',exact=True);expect(lock).not_to_be_checked();lock.check()
     locked=dl('json','locked');ck('native lock changes canonical identity',capture_native_source(json.loads(locked.read_bytes()))!=CANON)
     reject_stale('lock');close();btn('元に戻す').click();restored=dl('json','restored')
     same_three();ck('native lock Undo exact in existing Three',norm(json.loads(restored.read_bytes()))==norm(base))
    elif a.phase=='negative-replacement':
     load_project(cancel=True);same_three();open_package();expect(package_button()).to_be_enabled()
     ck('cancel native replacement retains accepted package state',package.get_by_text('計画あり・出力時照合',exact=True).is_visible() and pg.locator('button[data-group-value="three"]').get_attribute('aria-pressed')=='true' and len(z['downloadEvents'])==count)
     load_project();same_three();open_package();ck('same-ID native replacement clears W5 selection',package_button().is_disabled()and package.get_by_text('表示タブで動画計画を読み込んでください。',exact=True).is_visible() and pg.locator('button[data-group-value="three"]').get_attribute('aria-pressed')=='true' and len(z['downloadEvents'])==count)
    elif a.phase=='negative-tab':
     direct=cg_direct('include-registered','direct-include-registered');z.setdefault('directEvidence',{})['include-registered']=raw_cg(direct.read_bytes(),'include-registered',base)
     same_three();expected_zip=package_download('include-registered','package-control',expected,base,direct)
     same_three();open_package()
     package.get_by_label('動画制作パックの天井方針',exact=True).select_option('include-registered')
     sentinel=pg.get_by_role('button',name='寸法参考候補（別作業）',exact=True)
     expect(sentinel).to_be_visible();expect(sentinel).to_be_enabled();expect(package_button()).to_be_enabled()
     ck('independent native export sentinel initially enabled and no dialog',sentinel.is_enabled() and pg.locator('dialog[open]').count()==0)
     count=len(z['downloadEvents']);package_button().click()
     expect(package).to_have_attribute('aria-busy','true',timeout=30000)
     expect(sentinel).to_be_disabled(timeout=30000);same_three()
     ck('actual visible native export pending before departure',package.get_attribute('aria-busy')=='true' and sentinel.is_disabled() and pg.locator('dialog[open]').count()==0 and len(z['downloadEvents'])==count)
     z['pendingWitness']={'label':'寸法参考候補（別作業）','appSource':'App.tsx:3933 disabled when pendingThreeExports>0 (or topology/dialog/concept); same current context; only explicit package action','producerScope':'native Three export request admitted/in-flight, not detailed scene-build start; original hidden-mount plan route unresolved'};persist()
     q=right('表示');expect(q.get_by_role('tab',name='表示',exact=True)).to_have_attribute('aria-selected','true');same_three()
     ck('actual tab departure no ZIP',len(z['downloadEvents'])==count and package.count()==0)
     right('出力');same_three()
     expect(sentinel).to_be_enabled(timeout=180000)
     open_package();expect(package_button()).to_be_enabled(timeout=180000)
     ck('native pending settled no late old ZIP',len(z['downloadEvents'])==count and sentinel.is_enabled())
     recovered=package_download('include-registered','package-after-tab-cancel',expected,base,direct)
     ck('one fresh download recovers exact no late old ZIP',len(z['downloadEvents'])==count+1 and sha(recovered)==sha(expected_zip))
     ck('tab operations no native history action',history_flags()==flags)
    ck('no page errors during isolated user workflow',not z['errors'])
    # Final raw verdict is fixed before optional bounded visual capture.
    z['terminal']='PASS';z['rawTerminal']='PASS';persist()
    z['capture']={'terminal':'HOLD','scope':'package disclosure control only (post raw workflow, not whole viewport)','timeoutMs':20000};persist()
    try:
     open_package()
     path=d/'isolated-final-package-control.png'
     package.screenshot(path=str(path),timeout=20000)
     z['screens']['isolated-final-package-control']={'sha256':sha(path),'bytes':path.stat().st_size}
     z['capture'].update({'terminal':'PASS','path':path.name})
    except Exception as capture_error:
     z['capture']['failure']=str(capture_error)
     z['capture']['traceback']=traceback.format_exc()
    persist();return
   before_glb=normal_glb('ordinary-before')
   direct={policy:cg_direct(policy,'direct-'+policy)for policy in ['include-registered','omit-cutaway']}
   for policy,path in direct.items():z.setdefault('directEvidence',{})[policy]=raw_cg(path.read_bytes(),policy,base)
   if name=='B':
    count=len(z['downloadEvents']);open_package();expect(package_button()).to_be_enabled();pg.wait_for_timeout(250)
    ck('actual accepted package ready and no automatic download',len(z['downloadEvents'])==count and pg.locator('.three-wrap.hidden').count()==0 and package.get_by_text('計画あり・出力時照合',exact=True).is_visible()and 'CGモデル＋カメラ計画・動画未生成'in package.inner_text())
    z['controlMetrics']={n:{'bbox':q.bounding_box(),'computed':q.evaluate("e=>({minHeight:getComputedStyle(e).minHeight,minWidth:getComputedStyle(e).minWidth})")}for n,q in [('summary',package.locator(':scope > summary')),('policy',package.get_by_label('動画制作パックの天井方針',exact=True)),('button',package_button())]}
    ck('44px package native controls and no horizontal overflow',all(v['bbox']and v['bbox']['height']>=44 and v['bbox']['width']>=44 for v in z['controlMetrics'].values())and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'));screen('02-package-ready')
    packages={policy:package_download(policy,'package-'+policy,expected,base,direct[policy])for policy in direct};screen('03-package-complete')
    repeat=package_download('include-registered','package-repeat-include',expected,base,direct['include-registered']);ck('same explicit package repeat archive byte exact',sha(repeat)==sha(packages['include-registered']))
    ck('W5 package operations no native history action',history_flags()==flags)
   group('viewing')
   if name=='B':
    viewer=package_download('include-registered','package-viewer',expected,base,direct['include-registered']);ck('viewer package same source bytes; editing protected',sha(viewer)==sha(packages['include-registered'])and pg.locator('button[data-group-value="viewing"]').get_attribute('aria-pressed')=='true')
   else:right('出力');ck('legacy viewing no package control',package.count()==0)
   group('editing');group('plan');after=bundle('after');after_glb=normal_glb('ordinary-after')
   ck('ordinary seven raw exact including PNG',all(sha(before[k])==sha(after[k])for k in NORMAL if k!='pdf'));ck('ordinary PDF exact except predeclared trailer ID',pdfcanonical(before['pdf'])==pdfcanonical(after['pdf']));ck('ordinary GLB exact before/after package',sha(before_glb)==sha(after_glb))
   ck('no page errors during user workflow',not z['errors']);z['terminal']='PASS';persist()
  except Exception as e:
   z['failure']=str(e);z['traceback']=traceback.format_exc()
   try:screen('HOLD')
   except Exception:pass
   persist();raise
  finally:ctx.close();br.close();srv.shutdown()
 try:
  with sync_playwright()as pw:
   if a.phase=='positive':arm(pw,'A0',a.a_root);arm(pw,'B',a.b_root);arm(pw,'A1',a.a_root)
   else:arm(pw,'B',a.b_root)
  if a.phase!='positive':
   cross('source/data/dist inventory unchanged',inv(a.a_root,'src')==ai and inv(a.b_root,'src')==bi and dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts') and dig(inv(a.a_root,'dist'))==a.a_dist and dig(inv(a.b_root,'dist'))==a.b_dist)
   r['rawTerminal']='PASS';r['captureTerminal']=r['arms']['B']['capture']['terminal']
   r['terminal']='W5B_ISOLATED_'+a.phase.upper().replace('-','_')+('_SCOPED_PASS' if r['captureTerminal']=='PASS' else '_RAW_PASS_CAPTURE_HOLD')
   persist();return
  aa,bb,cc=[r['arms'][k] for k in ['A0','B','A1']]
  for suffix in ['before','after']:
   for k in NORMAL:
    key=suffix+'.'+k;field='canonicalSHA' if k=='pdf'else'sha256';cross('all arms exact ordinary '+key,aa['downloads'][key][field]==bb['downloads'][key][field]==cc['downloads'][key][field])
  for name in ['ordinary-before.glb','ordinary-after.glb','direct-include-registered.glb','direct-omit-cutaway.glb']:
   cross('ordinary/direct CG exact across arms '+name,aa['downloads'][name]['sha256']==bb['downloads'][name]['sha256']==cc['downloads'][name]['sha256'])
  cross('pageerror exact across arms',aa['errors']==bb['errors']==cc['errors'])
  cross('source/data/dist inventory unchanged',inv(a.a_root,'src')==ai and inv(a.b_root,'src')==bi and dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts') and dig(inv(a.a_root,'dist'))==a.a_dist and dig(inv(a.b_root,'dist'))==a.b_dist)
  r['terminal']='W5B_ISOLATED_POSITIVE_TRIAD_SCOPED_PASS_NO_VIDEO_CERTIFICATION';persist()
 except Exception:persist();raise
if __name__=='__main__':main()
