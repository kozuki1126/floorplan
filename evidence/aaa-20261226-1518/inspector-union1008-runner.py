"""Actual A0/B/A1 right Inspector projected-envelope note density proof, 2D only."""
import argparse,hashlib,json,re,traceback,threading,http.server,socketserver,functools
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build-sha',required=True);p.add_argument('--mode',choices=['A0','B','A1'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',choices=[1440,390,320],default=[1440,390,320]);p.add_argument('--chrome',default='/usr/bin/chromium');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
candidate=a.mode=='B';compare=a.mode!='A0'
assert sha(a.dist/'index.html')==a.expected_build_sha and sum(f.is_file()for f in (a.source_root/'src').rglob('*'))==(1008 if candidate else 1006)
assert a.expected_build_sha==('1298c45f58b66ed05dbeed5b92c1dae7615b17cdcccc414fea2dc9124c9ccabc'if candidate else'a4199ba666c408481c755482290f62c903633d5a169c78f2b7e3e24bf977df34')
pins={'src/components/Inspector.tsx':('c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6','ee95050f45b088564d212d3ef8849e8abcefccba0fe66130f9a7f30006b92160'),'src/components/InspectorReferenceCompact.css':('54c917af2b58aa65b6917d53bf9dd7323a07d34da562bb9720a26004f24de30f','86d462825252ef72e50d055e94dc45c4c0e8beacb1dc01f29d62553897f54c76'),'src/components/Inspector.test.tsx':('d167d063caae3e575c912383bbdc407a2be3c1a4ea9951473acff46330032b77','7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a')}
common={'src/App.tsx':'460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876','src/components/Editor2D.tsx':'8342a5bf6f32863bfa32af5b1c429ed4260f0077eb8cca8fe44af2c0accab58d','src/styles.css':'6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90'}
pins.update({
 'src/components/ExportPanel.tsx':('3450bdd90dfe18ad19c0029bc4b35aa5fd4754968330c54a7da16ea0026a76f9','f44a7bd698579fde1a688b311e4f4025a3212a67537490e8ed5c8a176f6464b8'),
 'src/lib/planSvg.worker.ts':('d787fbf5b018695f79e935ebd692077ec9e21eca5db1269627163d772925386a','3e43c660356b299e9fe8091720e2a66d53cebf29f615426b1ca17637ecf3b97c'),
 'src/lib/planPdfNonrectDimensions.ts':(None,'db952e768b58fba2160cc2410d969ef13ca785caccb6c070b114394bbe585690'),
 'src/lib/planPdfNonrectDimensions.test.ts':(None,'a3a994d9253261141f7b06bd4ca5bda3c9322b54f5e0036c1e2a43b98d34d462'),
})
expected={k:v[int(candidate)]for k,v in pins.items()}|common
for k,h in expected.items():
 f=a.source_root/k;assert (not f.exists()and not f.is_symlink())if h is None else sha(f)==h,k

assert bool(a.baseline)==compare==bool(a.baseline_receipt_sha)
base=None
if compare:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass']and base['mode']=='A0'and base['scope'].startswith('NEW independent right card DOM/AX/geometry contract')and base['widths']==a.widths and base['buildSha']=='a4199ba666c408481c755482290f62c903633d5a169c78f2b7e3e24bf977df34'and base['sourcePins']==({k:v[0]for k,v in pins.items()}|common)
W=Path('/workspace/scratch/ccdb7c42ce26');template=W/'precision-duplicate-actual-v2-1323/A0-1440/before.json';assert sha(template)=='e93077f99911c3ff3ebc432a44bee05205849b9a72cbc57ac04e4e9198b28935'
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
d=json.loads(template.read_text());d['project']['name']='外形・FL表示 合成QA';d['project'].pop('planningReference',None)
ids={'known':'fixture-bakery-nkb120-display-trial-nkb120-reference-1','unknown':'fixture-bakery-nkb120-display-trial-nkb120-reference-2','exceed':'fixture-bakery-nkb120-display-trial-frbc'}
for f in d['fixtures']:
 if f['id']==ids['unknown']:f['phase']='demolish'
 if f['id']==ids['exceed']:f['height']=3.1001
doc=out/'input.json';doc.write_text(json.dumps(d,ensure_ascii=False,indent=2))
clock='2026-12-26T00:00:00.000Z'
report={'mode':a.mode,'sourcePins':expected,'buildSha':a.expected_build_sha,'widths':a.widths,'sourceSha':sha(doc),'templateSha':sha(template),'clock':clock,'scope':'NEW independent right card DOM/AX/geometry contract; old whole-canvas pixel HOLD permanent, pixel diagnostics only; synthetic FL unknown/exceed, no design write or certification','runs':{},'pass':False}
if base:assert base['sourceSha']==report['sourceSha']and base['clock']==clock
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
def pixel_diagnostic(x,y):
 with Image.open(x)as A,Image.open(y)as B:
  if A.size!=B.size:return {'sizeA':A.size,'sizeB':B.size,'equal':False}
  d=ImageChops.difference(A.convert('RGB'),B.convert('RGB'));bbox=d.getbbox()
  hist=d.histogram();mx=max((i%256 for i,n in enumerate(hist)if n),default=0)
  return {'size':A.size,'equal':bbox is None,'bboxExclusive':bbox,'changedPixels':sum(any(z)for z in d.getdata())if bbox else 0,'maxChannelDelta':mx,'totalAbs':sum((i%256)*n for i,n in enumerate(hist))}
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  for width in a.widths:
   sub=out/str(width);sub.mkdir();r={'checks':{},'errors':[],'exports':{},'states':{}};report['runs'][str(width)]=r
   ctx=browser.new_context(viewport={'width':width,'height':900 if width==1440 else 844 if width==390 else 720},accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(clock);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   def ck(k,v):r['checks'][k]=bool(v);assert v,k
   def btn(s):return page.get_by_role('button',name=s,exact=True)
   def close():
    for n,l in [('プロジェクト条件とゾーン','条件パネルを閉じる'),('編集と検証','編集パネルを閉じる')]:
     q=page.get_by_role('dialog',name=n,exact=True)
     if q.count()==1 and q.is_visible():q.get_by_role('button',name=l,exact=True).click()
   def tab(t):
    q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if q.count()==1 and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
    q=btn('編集パネルを開く')
    if q.count()==1 and q.is_visible():q.click()
    if t=='編集':
     viewing=page.locator('button[data-group-value="viewing"]').get_attribute('aria-pressed')=='true';target=page.get_by_role('tab',name='情報'if viewing else'編集',exact=True);expect(target).to_have_attribute('id','right-tab-edit');target.click()
    else:page.get_by_role('tab',name=t,exact=True).click()
   def download(label,name):
    tab('出力')
    with page.expect_download(timeout=60000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    f=sub/name;e.value.save_as(str(f));r['exports'][name]=sha(f);return f
   def normal(prefix):
    return {ext:download(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('A3設計図PDF','pdf')]}
   def select(id):
    close();q=page.locator('#floorplan-editor-fixture-'+id);q.wait_for(state='visible');q.click();ck('native fixture selection '+id+str(len(r['states'])),q.get_attribute('aria-pressed')=='true');tab('編集')
   def capture_others(name):
    # On mobile transfer no artificial visibility; close real modal and capture
    # unobscured canvas. Desktop crop exact viewport boxes with no locator scroll.
    close();page.mouse.move(2,2);page.wait_for_timeout(120)
    target=page.screenshot(path=str(sub/(name+'-outside.png')))
    # Read-only post-screenshot observation only; no fit trigger, DOM mutation, or timing relaxation.
    observed=page.locator('.editor2d-svg').evaluate("""e=>{
      const rect=t=>{const b=t.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}};
      const mat=t=>{const m=t.getScreenCTM();return m?{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f}:null};
      const groups=Array.from(e.querySelectorAll(':scope > g[transform]')).map(g=>({transform:g.getAttribute('transform'),rect:rect(g),ctm:mat(g)}));
      const id=e.getAttribute('aria-activedescendant'),active=id?document.getElementById(id):null;
      return {outerHTML:e.outerHTML,rect:rect(e),ctm:mat(e),viewBox:e.getAttribute('viewBox'),groups,active:id,activeCtm:active?mat(active):null,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio}};
    }""");raw=sub/(name+'-canvas.svg');raw.write_text(observed.pop('outerHTML'),encoding='utf-8');observed['svgSha']=sha(raw);r.setdefault('canvasObservation',{})[name]=observed
    if width==1440:
     pic=Image.open(sub/(name+'-outside.png'))
     for role,sel in [('canvas','.editor2d-svg'),('left','.sidebar')]:
      q=page.locator(sel);b=q.bounding_box();assert b and b['width']>0 and b['height']>0
      box=(round(b['x']),round(b['y']),round(b['x']+b['width']),round(b['y']+b['height']))
      pic.crop(box).save(sub/(name+'-'+role+'.png'))
    # Explicitly observe the non-target left panel. Mobile uses its real open/close controls.
    left=page.locator('.sidebar');opened=False
    if width!=1440:
     if left.count()==0 or not left.is_visible():btn('条件パネルを開く').click();opened=True
    expect(left).to_be_visible();leftfile=sub/(name+'-left.html');leftfile.write_text(left.evaluate('e=>e.outerHTML'),encoding='utf-8');r['canvasObservation'][name]['leftDomSha']=sha(leftfile)
    if opened:close()
    if compare:
     prior=base['runs'][str(width)]['canvasObservation'][name]
     ck(name+' exact actual live SVG CTM and geometry',observed==prior and raw.read_bytes()==(a.baseline/str(width)/(name+'-canvas.svg')).read_bytes())
     ck(name+' non-target left DOM byte exact',leftfile.read_bytes()==(a.baseline/str(width)/(name+'-left.html')).read_bytes() and sha(leftfile)==prior['leftDomSha'])
     for role in (('canvas','left','outside')if width==1440 else ('outside',)):
      f=name+'-'+role+'.png';r.setdefault('pixelDiagnostics',{}).setdefault(name,{})[role]=pixel_diagnostic(a.baseline/str(width)/f,sub/f)
   card=page.locator('[data-role=fixture-envelope-readout]')
   summary=card.locator('[data-role=fixture-envelope-details-toggle]');details=card.locator('details');note=summary.locator('.fixture-envelope-disclosure-note');full=card.locator('[data-role=fixture-envelope-full-readout]');sr=card.locator('[data-role=fixture-envelope-accessible-readout]')
   def inspect_case(name):
    card.wait_for();summary.scroll_into_view_if_needed()
    if details.get_attribute('open')is not None:summary.press('Escape');expect(details).not_to_have_attribute('open','')
    ck(name+' summary closed 44px',details.get_attribute('open')is None and summary.bounding_box()['height']>=44)
    m=card.evaluate("""e=>{
     const s=e.querySelector('summary'),n=s.querySelector('.fixture-envelope-disclosure-note'),u=s.querySelector('[data-role=fixture-envelope-safety-note]'),b=x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};
     const parse=c=>{const m=c.match(/^rgba?\\(([^)]+)\\)$/);if(!m)return null;const v=m[1].replace(/[,/]/g,' ').trim().split(/\\s+/).map(Number);return v.length===3||v.length===4?[v[0]/255,v[1]/255,v[2]/255,v.length===4?v[3]:1]:null};
     const composite=(a,b)=>[a[0]*a[3]+b[0]*(1-a[3]),a[1]*a[3]+b[1]*(1-a[3]),a[2]*a[3]+b[2]*(1-a[3]),1];
     const lum=c=>c.slice(0,3).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
     let safety=null;if(u){let stack=[];for(let x=u;x;x=x.parentElement){const z=getComputedStyle(x);stack.push({bg:z.backgroundColor,image:z.backgroundImage,opacity:z.opacity})}
      let bg=[1,1,1,1],ok=true,opaque=false;for(const z of stack.slice().reverse()){const c=parse(z.bg);if(!c){ok=false;continue}bg=composite(c,bg)}
      for(const z of stack){const c=parse(z.bg);if(!c||Number(z.opacity)!==1||z.image!=='none')ok=false;if(c&&c[3]===1){opaque=true;break}}
      const fg=parse(getComputedStyle(u).color),fl=fg?lum(composite(fg,bg)):null,bl=lum(bg);safety={box:b(u),text:u.innerText,ok:ok&&opaque&&!!fg,contrast:fl===null?null:(Math.max(fl,bl)+.05)/(Math.min(fl,bl)+.05),bgLum:bl};}
     const clone=e.closest('.inspector').cloneNode(true);clone.querySelector('[data-role=fixture-envelope-readout]').remove();
     return {card:b(e),summary:b(s),note:b(n),noteText:n.innerText,safety,projection:s.querySelector('[data-role=fixture-envelope-projected]').innerText,fl:s.querySelector('[data-role=fixture-envelope-fl]').innerText,full:e.querySelector('[data-role=fixture-envelope-full-readout]').textContent,accessible:e.querySelector('[data-role=fixture-envelope-accessible-readout]').textContent,otherInspector:clone.outerHTML};
    }""");r['states'][name]=m
    m['closedAccessibleAX']=sr.aria_snapshot();m['summaryAX']=summary.aria_snapshot()
    ck(name+' actual closed AX source semantics',bool(m['closedAccessibleAX']) and m['projection'] in m['summaryAX'] and m['fl'] in m['summaryAX'] and '施工・安全性は未確認です。' in m['closedAccessibleAX'] and ('施工・安全未確認' in m['summaryAX']if candidate else '施工安全未確認' in m['summaryAX']))
    ck(name+' source uncertainty',('FL範囲：取付・支持未確認'in m['fl'] if name=='unknown'else '階高超過'in m['fl']if name=='exceed'else 'FL 0 ～ 1500 mm'in m['fl']))
    if candidate:
     ck(name+' compact exact caveat and safe contrast',m['noteText'].replace('\\n',' ').strip().find('実表面・動作範囲とは別')>=0 and m['safety']and m['safety']['text']=='施工・安全未確認'and m['safety']['ok']and m['safety']['contrast']>=4.5)
    else:ck(name+' old complete caution',m['noteText']=='図面投影（実表面・動作範囲とは別）／施工安全未確認・詳細'and m['safety']is None)
    ck(name+' viewport width',m['summary']['x']>=0 and m['summary']['right']<=width+1)
    page.screenshot(path=str(sub/(name+'-closed.png')))
    summary.focus();page.keyboard.press('Enter');expect(details).to_have_attribute('open','');ck(name+' full visual expanded',full.is_visible() and full.text_content()==m['full'])
    m['expandedFullAX']=full.aria_snapshot();ck(name+' actual expanded AX scope',bool(m['expandedFullAX']) and '施工・安全性は未確認です。' in m['expandedFullAX'])
    page.keyboard.press('Escape');expect(details).not_to_have_attribute('open','');ck(name+' Escape closes returns focus',summary.evaluate('e=>document.activeElement===e'))
    summary.focus();page.keyboard.press('Space');expect(details).to_have_attribute('open','');ck(name+' Space open',full.is_visible());page.keyboard.press('Escape');expect(details).not_to_have_attribute('open','')
    if compare:
     prior=base['runs'][str(width)]['states'][name]
     for k in ('projection','fl','full','accessible','otherInspector','closedAccessibleAX','expandedFullAX'):ck(name+' other content exact '+k,m[k]==prior[k])
     if candidate:
      ck(name+' card height nonincrease',m['card']['height']<=prior['card']['height']+.5)
      if width==1440 and name=='known':ck(name+' meaningful desktop visible reduction >=10px',prior['card']['height']-m['card']['height']>=10 and prior['note']['height']-m['note']['height']>=10)
     else:ck(name+' A1 exact card/note dimensions and summary AX',m['card']==prior['card'] and m['note']==prior['note'] and m['summaryAX']==prior['summaryAX'])
    capture_others(name)
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(doc));btn('読み込んで置き換える').click();tab('編集');close();page.locator('button[data-group-value="plan"]').click();tab('編集')
    ck('no auto selection or envelope',card.count()==0)
    bf=normal('before');loaded=json.loads(bf['json'].read_text());allf={f['id']:f for f in loaded['fixtures']};ck('synthetic inputs exact',allf[ids['unknown']]['phase']=='demolish'and allf[ids['exceed']]['height']==3.1001 and allf[ids['known']]['height']==1.5)
    for name,id in ids.items():select(id);inspect_case(name)
    # The App deliberately ignores Escape from Inspector summary/button controls.
    # Focus its real keyboard-enabled canvas (tabIndex=0), then send the native key.
    close();canvas=page.get_by_role('application',name='2D平面エディタ',exact=True);expect(canvas).to_be_visible();canvas.focus();expect(canvas).to_be_focused();page.keyboard.press('Escape');tab('編集');expect(card).to_have_count(0,timeout=5000);ck('selection cleared',card.count()==0)
    af=normal('after')
    for ext,f in bf.items():
     ck('same build normal '+ext,f.read_bytes()==af[ext].read_bytes())
     if compare:
      old=a.baseline/str(width)/('before.'+ext);ck('cross build normal '+ext,sha(old)==base['runs'][str(width)]['exports']['before.'+ext]and f.read_bytes()==old.read_bytes())
    ck('no page errors',not r['errors']);ck('no actual 3D canvas',page.locator('canvas[aria-label*="3D"]').count()==0)
   except Exception as e:
    r['errors'].append(str(e)or repr(e));r['traceback']=traceback.format_exc()
    try:page.screenshot(path=str(sub/'HOLD.png'))
    except Exception:pass
   finally:ctx.close()
   (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  browser.close()
 report['pass']=len(report['runs'])==len(a.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
finally:
 srv.shutdown();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({'pass':report['pass'],'runs':len(report['runs']),'checks':sum(sum(r['checks'].values())for r in report['runs'].values()),'errors':{k:v['errors']for k,v in report['runs'].items()if v['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
