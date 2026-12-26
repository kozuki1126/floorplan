"""Actual public conceptual entrance plan/elevation locator; synthetic native-v4 QA."""
import argparse,hashlib,json,math,re,traceback,threading,http.server,socketserver,functools
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build-sha',required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',choices=[1440,390,320],default=[1440,320]);p.add_argument('--chrome',default='/usr/bin/chromium');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert re.fullmatch('[0-9a-f]{64}',a.expected_build_sha)and sha(a.dist/'index.html')==a.expected_build_sha
candidate=a.mode=='candidate'
assert sum(f.is_file()for f in (a.source_root/'src').rglob('*'))==(992 if candidate else 989)
if not candidate:assert a.expected_build_sha=='40fce80a3a5c326de1dacd22ad89be2ba29052b0211189ea4228498845be9195'
pins={
 "src/components/TenantFrontageReference.tsx": [
  "ae7b4acc9f23aa73bc974ed887164ca82744792235d13acddb0bff9365823db0",
  "78deeb6a96b0d8d73405c63948f053de1a23db2b7299ca4117031af93724d4ca"
 ],
 "src/components/TenantFrontageEntranceLocatorPanel.tsx": [
  "e564450b7e777833f5e2312fae7c7d4cf61dc2912cace508b2b2a36dd465feba",
  "3c657e3d1c928221946ed77e630b9f3088e22e368e689ddd293851d1d44eda4b"
 ],
 "src/components/TenantFrontageEntranceLocatorPanel.test.tsx": [
  "01fd7206c1fff25b9dcf8b62c0f9201df3dca715860d1f0ca909edeb177d3ed4",
  "a9d5bb54a9a09052416b6951d905c3f64f272751af393298e830c8ed2bb0ffbe"
 ],
 "src/components/TenantFrontageEntranceLocatorPanel.css": [
  None,
  "c37845d23c905aff4b782960a94c56976984177349f4d285a9285a01c464558d"
 ],
 "src/lib/tenantFrontageEntranceLocator.ts": [
  "1e307fc0d1afff057c0a87b6b45b628a247396ffa8940d7f243e517dc7a0883b",
  "1e307fc0d1afff057c0a87b6b45b628a247396ffa8940d7f243e517dc7a0883b"
 ],
 "src/lib/tenantFrontageEntranceLocator.test.ts": [
  "3479660a125128dad918469ea7853223c52f839c2fa9facc251e3606b9200bca",
  "3479660a125128dad918469ea7853223c52f839c2fa9facc251e3606b9200bca"
 ]
}
common={'src/App.tsx':'460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876','src/components/TenantContextReference.tsx':'97a4af18724d354a5af8111b210612bac05ed0fb4dd7c76abef5abf4dbc1f6c3','src/components/Editor2D.tsx':'40f6b0dbc2574f95a3bd36555ca6e73f59d2a4d028e9d141e2a3bdf09866bf40','src/lib/tenantFrontageLayoutsV1.ts':'07d88e4d9a756a01a00b37d97cdedf274963dd0fdc8b11fdcb7bb4b6ebd9964d','src/lib/tenantFrontageLayout.ts':'06b21bd7d7396f19235fed72f49ac6d379198cc3d644a0682771615e3cd7b4ea','src/lib/tenantFrontageFrame.ts':'e7f05629f8ff848c77f159cc438df7d856dfb1072d70dee7e87c7e134d8da2c9','src/lib/tenantFrontageOpeningComparisonV1.ts':'8d349946a470927c87764021e306b2d848acf1c1eb11ac58e9d6cb37466b5ba0','src/styles.css':'6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90'}
pins|={'src/components/InspectorReferenceCompact.css':('54c917af2b58aa65b6917d53bf9dd7323a07d34da562bb9720a26004f24de30f','54c917af2b58aa65b6917d53bf9dd7323a07d34da562bb9720a26004f24de30f'),
 'src/lib/mbcoCatalogPairComparison.test.ts':('3464d4c88ed7d326534e4b9f012a5e9cf59964b05951053a6c60e9f1f6b83ad3','3464d4c88ed7d326534e4b9f012a5e9cf59964b05951053a6c60e9f1f6b83ad3'),
 'src/lib/mbcoCatalogPairComparison.ts':('346179a534b4aeabafa5b142cf782c8bdcfc6068c6bf9941d846c682f4631115','346179a534b4aeabafa5b142cf782c8bdcfc6068c6bf9941d846c682f4631115')}
legacyA0Pins={k:v[0]for k,v in pins.items()}|common
pureNew={'src/lib/kzLinkedReservationComparison.test.ts':('b7716b4a81e9a87ff0584ed11f1afb6dab6abf6e24140f7fb86565b2b5d87bdf','b7716b4a81e9a87ff0584ed11f1afb6dab6abf6e24140f7fb86565b2b5d87bdf'),
 'src/lib/kzLinkedReservationComparison.ts':('00dd55178b6dad716b91ac4965f47b72d2c9131e8b5773c8923f9d423aa603fd','00dd55178b6dad716b91ac4965f47b72d2c9131e8b5773c8923f9d423aa603fd'),
 'src/lib/nkbWidthReservationComparison.test.ts':('17ac2abc47f24df56d059873ab987f4c9c04523bc714f4d1b71344820967b6f0','17ac2abc47f24df56d059873ab987f4c9c04523bc714f4d1b71344820967b6f0'),
 'src/lib/nkbWidthReservationComparison.ts':('70f1bc2e18b80a58966e048db2db0f63c42038f6a9ac52a328dde7d3a449cdb7','70f1bc2e18b80a58966e048db2db0f63c42038f6a9ac52a328dde7d3a449cdb7')}
pins|=pureNew
pins|={'src/components/KzLinkedReservationComparisonPanel.tsx':(None,'5babc6a1dd56cd698c658f639ab0035b51d4ed07e4d6954c2909c7dc42a7e530'),
 'src/components/KzLinkedReservationComparisonPanel.test.tsx':(None,'f3109f87667698bf1df6ae6f0f160631d12e95bc8d1db14818568303a1896d00'),
 'src/components/PlanningReservationReference.tsx':('ae375143d15d2b53ffafcc0d976ca498c38e30c864b36be0baf46137e50f28fa','55d7989e0244abcd920c4cdd5a95d67864ad0cc0302bdff1084b29cc9a2d7b13')}
common|={'src/components/Mbco4ePlanningDossier.tsx':'afc48356a244dc3ed916e617b14a779cd4ca8d660c78e116f44a17e36f7b6e2c',
 'src/components/MbcoCatalogComparison.test.tsx':'2b9934f146976c047808bb80080c2c016aed22986593bb0d71e039ac2443efdd',
 'src/components/MbcoCatalogComparison.tsx':'358002101eb53776159fa4a1ee98520e5f79f480f783e6749651ceb27fe03af3',
 'src/components/NkbWidthReservationComparisonPanel.test.tsx':'93fa0e4926c5ab800a4086aee925fd2cb1e4436aa67af9a5149bdd939f106fa8',
 'src/components/NkbWidthReservationComparisonPanel.tsx':'b060875cbf9f4d83c9bf06fde78ca2c3a29a4b656dcf44d48ffd8e63aedc0355'}
pins|={'src/components/Inspector.tsx':('c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6','c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6'),
 'src/components/InspectorFloorDuplicateControls.css':(None,None),
 'src/components/InspectorFloorDuplicateControls.test.tsx':(None,None)}
expected={k:v[int(candidate)]for k,v in pins.items()}|common
for k,v in expected.items():
 f=a.source_root/k;assert (not f.exists()and not f.is_symlink())if v is None else(f.is_file()and sha(f)==v),k
assert bool(a.baseline)==candidate==bool(a.baseline_receipt_sha)
base=None
if candidate:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass']and base['widths']==a.widths and base['sourcePins']==({k:v[0]for k,v in pins.items()}|common) and base['buildSha']=='40fce80a3a5c326de1dacd22ad89be2ba29052b0211189ea4228498845be9195'
W=Path('/workspace/scratch/ccdb7c42ce26');template=W/'tenant2-actual-1157/A0/apparel-archived-source.json';assert sha(template)=='2290fdb865a681f8087359e0b59e6e83943ddd067daa6f8ae573131ab173c01b'
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
source={'state':'reference','label':'合成施設資料・未承認'};unknown={'state':'unknown'}
def point(x,y):return {'x':x,'y':y}
def make_context(pts,fronts,common):
 vertices=[{'id':'v'+str(i),**point(x,y)}for i,(x,y)in enumerate(pts)];return {'schemaVersion':1,'coordinateUnit':'m','mode':'commercial-tenant','id':'tenant','levelId':'l2','facilityName':'合成施設','unitName':'合成区画','evidence':source,
 'vertices':vertices,'edges':[{'id':'e'+str(i),'startVertexId':v['id'],'endVertexId':vertices[(i+1)%len(vertices)]['id'],'role':'mall-front'if i in fronts else'party-wall','owner':'tenant','evidence':source}for i,v in enumerate(vertices)],
 'primaryFrontEdgeId':'e'+str(fronts[0]),'commonAreas':common,'fixedReferences':[],'heightLimits':[],'utilityHandoffs':[]}
def entry(id,s,e,h=2100.5,evidence=source):return {'id':id,'kind':'entrance','rect':{'startStationMm':s,'endStationMm':e,'bottomFlMm':0,'topFlMm':h},'evidence':evidence}
def layout(edge,items):return {'schemaVersion':1,'coordinateUnit':'mm','id':'layout-'+edge,'tenantId':'tenant','levelId':'l2','edgeId':edge,'heightMm':2800,'evidence':source,'elements':items}
contexts={
 'corner':make_context([(0,0),(8,0),(8,12),(0,12)],[2,1],[{'id':'common','name':'共用資料','polygon':[point(0,12),point(8,12),point(8,16),point(0,16)],'evidence':source}]),
 'oblique':make_context([(0,0),(8,.35),(8,12),(0,12)],[0],[])}
contexts['oblique']['edges'][0]['evidence']=unknown
entryA=entry('entry-e2-a',2000.1,3600.2)
layouts={'corner':[layout('e2',[entryA,entry('entry-e2-b',4700.1,6300.2),entry('tiny-e2',7000,7300,800),{'id':'shutter-e2','kind':'security-shutter','pose':'closed-reference','entranceId':entryA['id'],'rect':entryA['rect'],'evidence':source}]),layout('e1',[entry('entry-e1',1000.1,3100.2)])],
 'oblique':[layout('e0',[entry('entry-e0',500.1,2500.2,evidence=unknown)])]}
docs={}
for tag,ctx in contexts.items():
 d=json.loads(template.read_text());pr=d['project']
 for k in ('planningReference','tenantContext','tenantFrontageLayouts','ventilationMountReferencesV1','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1'):pr.pop(k,None)
 pr.update({'id':'tenant-entrance-locator-qa','name':'合成入口位置・参考 QA','ceilingHeight':3.2,'tenantContext':ctx,'tenantFrontageLayouts':layouts[tag]})
 d['levels']=[{'id':'l2','name':'2F','height':3.2,'elevation':4.2505,'locked':False}]
 for k in ('walls','openings','ceilings','obstacles','underlays','zones','verticalConnections'):d[k]=[]
 shelf=d['fixtures'][0];shelf.update({'levelId':'l2','x':1,'y':9,'rotation':0});d['fixtures']=[shelf]
 f=out/(tag+'-input.json');f.write_text(json.dumps(d,ensure_ascii=False,indent=2));docs[tag]=f
clock='2026-12-26T00:00:00.000Z'
report={'mode':a.mode,'sourcePins':expected,'buildSha':a.expected_build_sha,'widths':a.widths,'fixturePins':{k:sha(f)for k,f in docs.items()},'clock':clock,'scope':'synthetic concept entrance location only; no physical opening and no lease or installation approval','runs':{},'pass':False}
if base:assert base['fixturePins']==report['fixturePins']and base['clock']==clock
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
def near(v,w,tol=1e-6):return abs(float(v)-float(w))<=tol
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  for tag,doc in docs.items():
   for w in a.widths:
    key=tag+'/'+str(w);sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'errors':[],'exports':{},'coordinates':[]};report['runs'][key]=r
    ctx=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 720},accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(clock);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()==1 and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()==1 and q.is_visible():q.click()
     page.get_by_role('tab',name=t,exact=True).click()
    def close_right():
     q=page.get_by_role('dialog',name='編集と検証',exact=True)
     if q.count()==1 and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
    def save(label,name):
     tab('出力')
     with page.expect_download(timeout=60000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
     f=sub/name;e.value.save_as(str(f));r['exports'][name]=sha(f);return f
    def normal(prefix):
     return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('A3設計図PDF','pdf')]}
    def edge_open(edge):
     tab('表示');pnl=page.locator('[data-role=tenant-context-panel]');toggle=pnl.get_by_role('button',name='施設内テナント参照を表示',exact=True)
     if toggle.get_attribute('aria-pressed')=='false':toggle.click()
     pnl.get_by_role('button',name=re.compile('^境界辺 '+edge+'、')).click()
     btn('正面展開の参考図を開く').click();dlg=page.get_by_role('dialog',name='テナント正面展開（参考）',exact=True);dlg.wait_for(state='visible');return dlg
    def close_front(dlg):
     dlg.get_by_role('button',name='テナント正面展開を閉じる',exact=True).click();expect(dlg).to_have_count(0,timeout=5000)
    def open_locator(dlg,key):
     fold=dlg.locator('[data-role=tenant-entrance-locator-disclosure]');ck(key+' single closed disclosure',fold.count()==1 and fold.get_attribute('open')is None)
     summary=fold.locator(':scope > summary');summary.scroll_into_view_if_needed();ck(key+' 44px summary',summary.bounding_box()['height']>=44);summary.click()
     sel=fold.get_by_label('概念入口',exact=True);sel.wait_for();sel.scroll_into_view_if_needed();ck(key+' explicit blank',sel.input_value()=='' and fold.locator('[data-role=tenant-entrance-locator-plan]').count()==0)
     b=sel.bounding_box();ck(key+' 44px selector no overflow',b['height']>=44 and b['x']>=0 and b['x']+b['width']<=w+1);return fold,sel
    def actual_mark(dlg,fold,sel,edge,eid,suffix,hold=False):
     sel.select_option(eid);q=fold.locator('[data-role=tenant-entrance-locator-plan]');ev=dlg.locator('[data-role=tenant-frontage-elevation]');g=ev.locator('[data-role=tenant-frontage-element][data-element-id="'+eid+'"]')
     expect(g).to_have_attribute('data-selected','true');ck(suffix+' one elevation element selected',ev.locator('[data-selected=true]').count()==1 and ev.locator('[data-role=tenant-workbench-selection-dimensions]').get_attribute('data-element-id')==eid)
     l=next(l for l in layouts[tag]if l['edgeId']==edge);en=next(e for e in l['elements']if e['id']==eid);rs=en['rect'];c=contexts[tag];ee=next(x for x in c['edges']if x['id']==edge);u=next(x for x in c['vertices']if x['id']==ee['startVertexId']);v=next(x for x in c['vertices']if x['id']==ee['endVertexId'])
     dx,dy=v['x']-u['x'],v['y']-u['y'];L=math.hypot(dx,dy);ends=[(u['x']+dx/L*rs[k]/1000,u['y']+dy/L*rs[k]/1000)for k in ('startStationMm','endStationMm')]
     ck(suffix+' elevation same authored station/FL',all(near(g.get_attribute('data-'+k),rs[f])for k,f in [('start-station-mm','startStationMm'),('end-station-mm','endStationMm'),('bottom-fl-mm','bottomFlMm'),('top-fl-mm','topFlMm')]))
     if hold:
      expect(q).to_have_count(0);ck(suffix+' small plan unexaggerated fallback',fold.get_by_text('位置図は縮尺上識別できません。両端座標を参照してください。',exact=True).is_visible());return
     q.wait_for(state='visible');q.scroll_into_view_if_needed()
     detail=q.evaluate("""e=>{const m=e.getScreenCTM(),l=e.querySelector('[data-role=tenant-entrance-locator-segment]'),s=e.querySelector('[data-role=tenant-entrance-locator-start]'),t=e.querySelector('[data-role=tenant-entrance-locator-end]');const p=(x,y)=>{const z=new DOMPoint(x,y).matrixTransform(m);return [z.x,z.y]};return {matrix:[m.a,m.b,m.c,m.d,m.e,m.f],scale:Number(e.dataset.modelScale),minX:Number(e.dataset.modelMinX),minY:Number(e.dataset.modelMinY),ox:Number(e.dataset.paperOriginX),oy:Number(e.dataset.paperOriginY),line:[Number(l.getAttribute('x1')),Number(l.getAttribute('y1')),Number(l.getAttribute('x2')),Number(l.getAttribute('y2'))],screen:[p(Number(l.getAttribute('x1')),Number(l.getAttribute('y1'))),p(Number(l.getAttribute('x2')),Number(l.getAttribute('y2')))],dots:[Number(s.getAttribute('cx')),Number(s.getAttribute('cy')),Number(t.getAttribute('cx')),Number(t.getAttribute('cy'))],lease:e.querySelector('[data-role=tenant-entrance-locator-lease]').getAttribute('points'),common:e.querySelectorAll('[data-role=tenant-entrance-locator-common]').length,box:{x:e.getBoundingClientRect().x,width:e.getBoundingClientRect().width}}}""")
     r['coordinates'].append({'edge':edge,'entrance':eid,'sourceEnds':ends,'actual':detail})
     ps=c['vertices']+[p for q in c['commonAreas']for p in q['polygon']];xs=[p['x']for p in ps];ys=[p['y']for p in ps];mnx,mny=min(xs),min(ys);scale=min(300/(max(xs)-mnx),180/(max(ys)-mny));ox=20+(300-(max(xs)-mnx)*scale)/2;oy=20+(180-(max(ys)-mny)*scale)/2
     expected=[(ox+(x-mnx)*scale,oy+(y-mny)*scale)for x,y in ends];flat=[n for p in expected for n in p]
     ck(suffix+' independent exact plan source/world points',all(near(a,b)for a,b in zip(flat,detail['line'])) and all(near(a,b)for a,b in zip(flat,detail['dots'])) and near(detail['scale'],scale))
     m=detail['matrix'];screen=[(m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5])for x,y in expected];ck(suffix+' actual screen transform exact',all(near(a,b)for x,y in zip(screen,detail['screen'])for a,b in zip(x,y)))
     ck(suffix+' actual viewport and common only provided',detail['box']['x']>=0 and detail['box']['x']+detail['box']['width']<=w+1 and detail['common']==len(c['commonAreas']))
     ck(suffix+' existing no approval warning',fold.get_by_text('概念位置のみ。実開口・通行幅・施工・承認未判定。',exact=False).is_visible())
     vis=fold.evaluate("""e=>{
      const R=x=>{const q=x.getBoundingClientRect();return {x:q.x,y:q.y,width:q.width,height:q.height,right:q.right,bottom:q.bottom}};
      const v=e.querySelector('[data-role=tenant-entrance-locator-values]'),p=e.querySelector('[data-role=tenant-entrance-locator-plan]'),n=e.querySelector('p[role=status]'),g=e.querySelector('[data-role=tenant-entrance-locator-result-grid]'),b=e.querySelector('[data-role=tenant-entrance-locator-linked-shutter]');
      const boxes=[v,p,n].map(R),span=Math.max(...boxes.map(q=>q.bottom))-Math.min(...boxes.map(q=>q.y));
      const color=c=>{const m=c.match(/^rgb\\(([^)]+)\\)$/);if(!m)return null;return m[1].replace(/,/g,' ').trim().split(/\\s+/).map(Number).map(x=>x/255)};
      const lum=c=>c.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
      let badge=null;if(b){const s=getComputedStyle(b),fg=color(s.color),bg=color(s.backgroundColor);badge={text:b.innerText,fg:s.color,bg:s.backgroundColor,ratio:fg&&bg?(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05):null,box:R(b)};}
      return {values:boxes[0],plan:boxes[1],status:boxes[2],span,grid:g?R(g):null,badge,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth};
     }""");r.setdefault('visual',{})[suffix]=vis
     linked=tag=='corner'and eid=='entry-e2-a'
     if candidate:
      ck(suffix+' exact linked badge restriction',bool(vis['badge'])==linked)
      if linked:ck(suffix+' dark badge contrast and concise text',vis['badge']['ratio'] is not None and vis['badge']['ratio']>=4.5 and vis['badge']['text']=='選択：入口 ｜ 閉シャッター重ね表示')
      ck(suffix+' result viewport no horizontal overflow',vis['scrollWidth']<=vis['clientWidth']+2 and vis['grid'] is not None)
      if w>=741:
       ck(suffix+' desktop side by side',abs(vis['values']['y']-vis['plan']['y'])<=8 and vis['plan']['right']<=vis['values']['x']-1 and vis['values']['width']>=265 and vis['plan']['width']>=265)
       prior=base['runs'][key]['visual'][suffix]
       ck(suffix+' desktop vertical compression >=80px',prior['span']-vis['span']>=80)
      else:ck(suffix+' mobile original stacking',vis['values']['bottom']<=vis['plan']['y']+1 and vis['plan']['bottom']<=vis['status']['y']+1)
     else:ck(suffix+' baseline no added badge/grid',vis['badge'] is None and vis['grid'] is None)
     page.screenshot(path=str(sub/(suffix+'.png')))
    try:
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(doc));btn('読み込んで置き換える').click();tab('編集');close_right();page.locator('button[data-group-value="plan"]').click()
     bf=normal('before');d=json.loads(doc.read_text());loaded=json.loads(bf['json'].read_text());ck('source context/layout/level exact',loaded['project']['tenantContext']==d['project']['tenantContext']and loaded['project']['tenantFrontageLayouts']==d['project']['tenantFrontageLayouts']and loaded['levels']==d['levels'])
     edge='e2'if tag=='corner'else'e0';dlg=edge_open(edge)
     if True:
      fold,sel=open_locator(dlg,'initial')
      if tag=='corner':
       actual_mark(dlg,fold,sel,'e2','entry-e2-a','entry-a');actual_mark(dlg,fold,sel,'e2','entry-e2-b','entry-b');actual_mark(dlg,fold,sel,'e2','tiny-e2','tiny-fallback',True)
       ck('shutter cannot be selected as entrance',sel.locator('option[value="shutter-e2"]').count()==0)
       fold.locator(':scope > summary').click();expect(sel).to_have_count(0);ck('collapse resets highlight',dlg.locator('[data-role=tenant-frontage-elevation] [data-selected=true]').count()==0)
       fold,sel=open_locator(dlg,'reopen')
       actual_mark(dlg,fold,sel,'e2','entry-e2-a','entry-a-again')
      else:
       actual_mark(dlg,fold,sel,'e0','entry-e0','oblique');ck('unknown evidence explicit',fold.get_by_text('要確認資料あり。',exact=False).is_visible())
     close_front(dlg)
     if tag=='corner':
      d2=edge_open('e1')
      fold,sel=open_locator(d2,'corner-other-edge');actual_mark(d2,fold,sel,'e1','entry-e1','other-edge')
      close_front(d2);d3=edge_open('e2')
      open_locator(d3,'return-original-edge')
      close_front(d3)
     af=normal('after')
     for ext,f in bf.items():
      ck('same build normal '+ext,f.read_bytes()==af[ext].read_bytes())
      if candidate:
       old=a.baseline/tag/str(w)/('before.'+ext);ck('cross build normal '+ext,sha(old)==base['runs'][key]['exports']['before.'+ext]and f.read_bytes()==old.read_bytes())
     ck('no 3D canvas',page.locator('canvas[aria-label*="3D"]').count()==0);ck('no page errors',not r['errors'])
    except Exception as e:
     r['errors'].append(str(e)or repr(e));r['traceback']=traceback.format_exc()
     try:page.screenshot(path=str(sub/'HOLD.png'))
     except Exception:pass
    finally:ctx.close()
    (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  browser.close()
 report['pass']=len(report['runs'])==len(docs)*len(a.widths) and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
finally:
 srv.shutdown();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({'pass':report['pass'],'runs':len(report['runs']),'checks':sum(sum(r['checks'].values())for r in report['runs'].values()),'errors':{k:v['errors']for k,v in report['runs'].items()if v['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
