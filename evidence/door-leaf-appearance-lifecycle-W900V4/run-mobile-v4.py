"""Source-only appearance public lifecycle gate, no renderer admission."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
from pypdf import PdfReader
ASRC='ce6b989d29fe5e48a1903cbb75e81fa2c8e91fb574ef78505ede1209429bd7f3'
BSRC='f82a9f7f4e9d4bd582bd0f8964f4494fc6cee164f443abaead31616ff0b97a37'
ADIST='dcc95878df96c63375c3c0f2ecfd9cd6152f5ca784e6060f08e6d5c45ed7e4c6';AINDEX='0f68318f1513eeea4dc3a7f393f3a33255b0e23a4f877801912f2364bbc1edcf'
BDIST='a2af3ec945110f4d5a269c2d314c272dc4648fa31342c77e175512eaf424a712';BINDEX='2e98ae6998f7b5f21f21568ed5973e2e6bce449afc013fc12a7740dc75d00e95'
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
LEGACY='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
GLAZED='db12be2d8525c5989833344b5016f649285c2bc7d2778a3124f018ed3a1fe687'
SIDECAR='5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
OID='opening-fictional-cafe-morning-light-entry'
APPEAR={'schemaVersion':1,'kind':'glazed-frame','basis':'authored-design-reference'}
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV','png':'PNG画像','pdf':'A3設計図PDF'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):sha(p)for g in groups.split('/')for p in(r/g).rglob('*')if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def read(p):return json.loads(p.read_bytes())
def door(d):return next(x for x in d['openings']if x['id']==OID)
def pdfid(p):
 b=p.read_bytes();matches=list(re.finditer(rb'/ID\s*\[\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\]',b));assert len(matches)==1 and len(matches[0][1])==len(matches[0][2])==32
 return hashlib.sha256(b[:matches[0].start()]+re.sub(rb'<[0-9a-fA-F]{32}>',b'<00000000000000000000000000000000>',matches[0][0])+b[matches[0].end():]).hexdigest()
def main():
 p=argparse.ArgumentParser()
 for k in ['a-root','b-root','chromium','legacy','glazed','sidecar','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--width',type=int,choices=[1440,390,320],required=True);a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 assert (sha(a.legacy),sha(a.glazed),sha(a.sidecar),sha(a.chromium))==(LEGACY,GLAZED,SIDECAR,CHROME)
 ai,bi=inv(a.a_root,'src'),inv(a.b_root,'src');assert (len(ai),dig(ai),len(bi),dig(bi))==(1180,ASRC,1182,BSRC)
 assert dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')
 assert dig(inv(a.a_root,'dist'))==ADIST and sha(a.a_root/'dist/index.html')==AINDEX and dig(inv(a.b_root,'dist'))==BDIST and sha(a.b_root/'dist/index.html')==BINDEX
 variant=read(a.glazed);assert door(variant).pop('leafAppearance')==APPEAR and variant==read(a.legacy)
 a.out.mkdir();r={'terminal':'HOLD','width':a.width,'sourceA':ASRC,'sourceB':BSRC,'distA':ADIST,'distB':BDIST,'legacySHA':LEGACY,'glazedSHA':GLAZED,'sidecarSHA':SIDECAR,'scope':'source-only appearance, no renderer claim','arms':{},'cross':[]}
 def persist():dump(a.out/'report.json',r)
 def cross(n,v):r['cross'].append({'name':n,'pass':bool(v)});persist();assert v,n
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 def arm(pw,name,root):
  d=a.out/name;d.mkdir();z={'terminal':'HOLD','checks':[],'downloads':{},'screens':{},'errors':[]};r['arms'][name]=z;persist()
  def ck(n,v):z['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
  def screen(n):
   path=d/(n+'.png');pg.screenshot(path=str(path),timeout=20000);z['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};persist()
  srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
  br=pw.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);mobile=a.width<800
  ctx=br.new_context(viewport={'width':a.width,'height':900 if not mobile else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
  ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort());pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:z['errors'].append(str(e)))
  def btn(n):return pg.get_by_role('button',name=n,exact=True)
  def close():
   for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
    q=pg.locator(cls+'[role="dialog"]')
    if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
  def right(tab):
   q=pg.locator('.right-panel')
   if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
   q.get_by_role('tab',name=tab,exact=True).click();return q
  def group(v):
   close();q=pg.locator('button[data-group-value="'+v+'"]');q.click();expect(q).to_have_attribute('aria-pressed','true')
  def imp(path):
   right('出力').locator('input[type=file][accept*="json"]').set_input_files(str(path));btn('読み込んで置き換える').click();group('plan')
  def dl(k,prefix):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k])))
   if k=='pdf' and not q.count():q=pg.get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k])))
   with pg.expect_download(timeout=65000)as ev:q.click()
   path=d/(prefix+'.'+k);ev.value.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename}
   if k=='pdf':z['downloads'][path.name]['canonicalSHA']=pdfid(path);z['downloads'][path.name]['pages']=len(PdfReader(path).pages)
   close();persist();return path
  def bundle(tag):return {k:dl(k,tag)for k in NORMAL}
  def same_bundle(a0,a1,include_json=True):
   return all(sha(a0[k])==sha(a1[k])for k in NORMAL if k!='pdf'and(include_json or k!='json'))and pdfid(a0['pdf'])==pdfid(a1['pdf'])
  def selected(tab='編集'):
   close()
   # Public mobile route: only after committed workspace and drawer inert guard settle.
   pg.wait_for_function("(viewing)=>{const m=document.querySelector('.app-main');return m&&!m.inert&&!m.hasAttribute('data-interaction-transition-guard')&&!!document.querySelector('.workspace-state.viewing')===viewing}",arg=tab=='情報')
   btn('図面全体を表示').click()
   q=pg.locator('[id='+json.dumps('floorplan-editor-opening-'+quote(OID,safe="-_.!~*'()"))+']');expect(q).to_be_visible()
   if tab=='情報':expect(q).to_have_attribute('aria-label',re.compile('閲覧専用$'))
   hit=q.evaluate("""e=>{const lines=e.querySelectorAll(':scope > line[pointer-events="stroke"]');if(lines.length!==1)return {ok:false,lineCount:lines.length};const l=lines[0],m=l.getScreenCTM();if(!m)return {ok:false};const p=new DOMPoint((l.x1.baseVal.value+l.x2.baseVal.value)/2,(l.y1.baseVal.value+l.y2.baseVal.value)/2).matrixTransform(m),x=Math.round(p.x),y=Math.round(p.y);const probes=[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy])=>{const h=document.elementFromPoint(x+dx,y+dy);return {offset:[dx,dy],exactLine:h===l,insideE01:!!h&&e.contains(h),tag:h?.tagName,entityId:h?.closest('[data-editor-entity]')?.id}});return {point:[x,y],unrounded:[p.x,p.y],lineEndpoints:[l.x1.baseVal.value,l.y1.baseVal.value,l.x2.baseVal.value,l.y2.baseVal.value],probes,ok:probes.every(v=>v.exactLine&&v.insideE01)}}""")
   hit['tab']=tab;z.setdefault('strictSelectionHits',[]).append(hit);persist()
   ck('committed '+tab+' dedicated E01 gap center and all ±1px actual hits',hit.get('ok')is True)
   point=hit['point'];ck('actual E01 visible selectable hit',point is not None)
   pg.evaluate("""()=>{window.__doorTestPointer=null;document.addEventListener('pointerdown',e=>{window.__doorTestPointer={trusted:e.isTrusted,pointerType:e.pointerType,x:e.clientX,y:e.clientY,entityId:e.target?.closest('[data-editor-entity]')?.id,tag:e.target?.tagName,exactGap:e.target?.matches('line[pointer-events="stroke"]')===true}}, {capture:true,once:true})}""")
   if mobile:pg.touchscreen.tap(*point)
   else:pg.mouse.click(*point)
   hit['actualPointer']=pg.evaluate("()=>window.__doorTestPointer");persist();ev=hit['actualPointer']
   ck('native trusted input exact E01 gap target',bool(ev and ev['trusted'] and ev['pointerType']==('touch' if mobile else 'mouse') and ev['entityId']==q.get_attribute('id') and ev['exactGap'] and [ev['x'],ev['y']]==point))
   expect(q).to_have_attribute('aria-pressed','true');return right(tab).locator('fieldset.selected-properties')
  def f(label,tag='input',tab='編集'):return selected(tab).locator('label.field').filter(has=pg.get_by_text(label,exact=True)).locator(tag)
  def edit(label,value,tag):
   q=f(label,tag)
   if tag=='select':q.select_option(value);expect(q).to_have_value(value)
   else:q.fill(value);q.press('Enter')
   close()
  def check_doc(prefix,expected):
   raw=dl('json',prefix);ck('exact whole native document '+prefix,norm(read(raw))==norm(expected));return raw
  def undo(expected,tag):close();btn('元に戻す').click();return check_doc(tag,expected)
  def redo(expected,tag):close();btn('やり直す').click();return check_doc(tag,expected)
  try:
   pg.goto(url+'/',wait_until='domcontentloaded');imp(a.legacy);original=bundle('legacy');base=read(original['json']);ck('legacy omission and E01 stock source',door(base).get('width')==1.6 and door(base).get('height')==2.1 and door(base).get('leafCount')==2 and 'leafAppearance'not in door(base));selected();screen('01-legacy-E01');close()
   if name=='B':
    imp(a.glazed);g=bundle('glazed');source=read(g['json']);without=copy.deepcopy(source);ck('explicit native appearance only source delta',door(without).pop('leafAppearance')==APPEAR and norm(without)==norm(base))
    ck('ordinary 6 non-JSON raw and PDF ID-only exact despite metadata',same_bundle(original,g,False));selected();screen('02-explicit-E01');close()
    expected=copy.deepcopy(source);door(expected)['width']=1.7;edit('幅','1.7','input');check_doc('width',expected);undo(source,'undo-width')
    expected=copy.deepcopy(source);door(expected)['handing']='right';edit('吊元','right','select');check_doc('handing',expected);undo(source,'undo-handing')
    expected=copy.deepcopy(source);door(expected)['leafCount']=1;edit('扉枚数','1','select');check_doc('leaf-count',expected);undo(source,'undo-leaf-count')
    for kind in ['window','passage']:
     expected=copy.deepcopy(source);door(expected)['kind']=kind;door(expected).pop('leafAppearance')
     edit('種別',kind,'select');check_doc(kind,expected);undo(source,'undo-'+kind);redo(expected,'redo-'+kind);undo(source,'final-undo-'+kind)
    selected();btn('開口をロック').click();expect(pg.locator('fieldset.selected-properties .property-fields')).to_be_disabled();close();expected=copy.deepcopy(source);door(expected)['locked']=True;check_doc('locked',expected);undo(source,'undo-lock')
    group('viewing');viewer=selected('情報')
    # Playwright isNativelyDisabled excludes FIELDSET itself. Independently
    # require native fieldset.disabled plus effective :disabled on every
    # actual mutable control (including inherited disabled descendants).
    expect(viewer).to_have_attribute('disabled','')
    z['viewerNativeProtection']=viewer.evaluate("""e=>{const inner=e.querySelector('.property-fields');return {outer:e instanceof HTMLFieldSetElement&&e.disabled,inner:inner instanceof HTMLFieldSetElement&&inner.disabled,innerAria:inner?.getAttribute('aria-disabled'),controls:[...e.querySelectorAll('button,input,select,textarea')].map(c=>({tag:c.tagName,type:c.type,value:c.value,aria:c.getAttribute('aria-label'),ownDisabled:c.disabled,effectiveDisabled:c.matches(':disabled')}))}}""")
    persist();m=z['viewerNativeProtection'];counts={t:sum(c['tag']==t for c in m['controls'])for t in ['BUTTON','INPUT','SELECT','TEXTAREA']}
    ck('viewer actual native fieldsets and all form controls disabled',m['outer']and m['inner']and m['innerAria']=='true'and counts=={'BUTTON':3,'INPUT':5,'SELECT':6,'TEXTAREA':0}and all(c['effectiveDisabled']for c in m['controls']))
    # Real public pointer action on the disabled lock button cannot edit.
    lock=viewer.get_by_role('button',name='開口をロック',exact=True);lock.scroll_into_view_if_needed();box=lock.bounding_box();ck('viewer disabled lock public pointer target',box is not None and lock.is_disabled())
    if mobile:pg.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    else:pg.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
    expect(viewer).to_have_attribute('disabled','');screen('03-viewer');check_doc('viewer-no-write',source)
    close();group('editing');after=bundle('restored');ck('glazed restored all ordinary outputs exact',same_bundle(g,after))
    imp(after['json']);roundtrip=dl('json','reimport');ck('native confirmed reimport exact source',sha(roundtrip)==sha(g['json']))
    # Old W3 source recipe must become stale solely from the new authored field, no auto rebind.
    group('three');q=right('表示');q.get_by_role('button',name='プレゼン',exact=True).click();card=pg.locator('[data-role="walkthrough-sidecar-panel"]');expect(card).to_be_visible();card.locator(':scope > details > summary').click()
    with pg.expect_file_chooser()as ev:card.get_by_role('button',name='計画を読込').click()
    ev.value.set_files(str(a.sidecar));expect(card).to_have_attribute('data-source-state','stale',timeout=30000);ck('old W3 source stale, no renderer admission',card.get_attribute('data-renderer-admission')=='false')
    with pg.expect_download(timeout=30000)as ev:card.get_by_role('button',name='別JSON保存').click()
    side=d/'old-source-stale.sidecar.json';ev.value.save_as(str(side));ck('W3 source link unchanged semantic copy',read(side)==read(a.sidecar));z['downloads'][side.name]={'sha256':sha(side),'bytes':side.stat().st_size};screen('04-W3-stale-no-renderer')
   else:ck('baseline no renderer or appearance authoring',door(base).get('leafAppearance')is None)
   ck('no page errors',not z['errors']);z['terminal']='PASS';persist()
  except Exception as e:
   z['failure']=str(e);z['traceback']=traceback.format_exc()
   try:screen('HOLD')
   except Exception:pass
   persist();raise
  finally:ctx.close();br.close();srv.shutdown()
 try:
  with sync_playwright()as pw:
   arm(pw,'A0',a.a_root);arm(pw,'B',a.b_root);arm(pw,'A1',a.a_root)
  aa,bb,cc=[r['arms'][k]for k in ['A0','B','A1']]
  for k in NORMAL:
   f='canonicalSHA'if k=='pdf'else'sha256';key='legacy.'+k;cross('legacy all arms exact '+k,aa['downloads'][key][f]==bb['downloads'][key][f]==cc['downloads'][key][f])
  r['terminal']='PASS_SOURCE_ONLY';persist()
 except Exception:persist();raise
if __name__=='__main__':main()
