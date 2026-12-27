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
 p.add_argument('--width',type=int,choices=[390],required=True);a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 assert (sha(a.legacy),sha(a.glazed),sha(a.sidecar),sha(a.chromium))==(LEGACY,GLAZED,SIDECAR,CHROME)
 ai,bi=inv(a.a_root,'src'),inv(a.b_root,'src');assert (len(ai),dig(ai),len(bi),dig(bi))==(1180,ASRC,1182,BSRC)
 assert dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')
 assert dig(inv(a.a_root,'dist'))==ADIST and sha(a.a_root/'dist/index.html')==AINDEX and dig(inv(a.b_root,'dist'))==BDIST and sha(a.b_root/'dist/index.html')==BINDEX
 variant=read(a.glazed);assert door(variant).pop('leafAppearance')==APPEAR and variant==read(a.legacy)
 a.out.mkdir();r={'terminal':'HOLD','width':a.width,'sourceA':ASRC,'sourceB':BSRC,'distA':ADIST,'distB':BDIST,'legacySHA':LEGACY,'glazedSHA':GLAZED,'sidecarSHA':SIDECAR,'scope':'Independent viewer touch attribution only: A0/B legacy/B explicit/A1, one touch each, HOLD preserved, no approval','arms':{},'cross':[]}
 def persist():dump(a.out/'report.json',r)
 def cross(n,v):r['cross'].append({'name':n,'pass':bool(v)});persist();assert v,n
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 def arm(pw,name,root,input_path):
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
  try:
   pg.goto(url+'/',wait_until='domcontentloaded');imp(input_path);before=dl('json','before');base=read(before)
   ck('native source appearance exact input',norm(base)==norm(read(input_path)))
   group('viewing');close()
   pg.wait_for_function("()=>{const m=document.querySelector('.app-main');return m&&!m.inert&&!m.hasAttribute('data-interaction-transition-guard')&&!!document.querySelector('.workspace-state.viewing')}")
   btn('図面全体を表示').click()
   q=pg.locator('[id='+json.dumps('floorplan-editor-opening-'+quote(OID,safe="-_.!~*'()"))+']');expect(q).to_be_visible();expect(q).to_have_attribute('aria-label',re.compile('閲覧専用$'));expect(q).to_have_attribute('aria-pressed','false')
   hit=q.evaluate("""e=>{const lines=e.querySelectorAll(':scope > line[pointer-events="stroke"]');if(lines.length!==1)return {ok:false,lineCount:lines.length};const l=lines[0],m=l.getScreenCTM();if(!m)return {ok:false};const p=new DOMPoint((l.x1.baseVal.value+l.x2.baseVal.value)/2,(l.y1.baseVal.value+l.y2.baseVal.value)/2).matrixTransform(m),x=Math.round(p.x),y=Math.round(p.y);const probes=[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy])=>{const h=document.elementFromPoint(x+dx,y+dy);return {offset:[dx,dy],exactLine:h===l,insideE01:!!h&&e.contains(h),tag:h?.tagName,entityId:h?.closest('[data-editor-entity]')?.id}});return {point:[x,y],unrounded:[p.x,p.y],lineEndpoints:[l.x1.baseVal.value,l.y1.baseVal.value,l.x2.baseVal.value,l.y2.baseVal.value],probes,ok:probes.every(v=>v.exactLine&&v.insideE01)}}""")
   z['hit']=hit;persist();ck('same strict committed viewer gap center five probes',hit.get('ok')is True);point=hit['point'];screen('before-touch')
   pg.evaluate("""()=>{window.__doorTrace=[];for(const k of ['pointerdown','touchstart','pointerup'])document.addEventListener(k,e=>{const t=e.target,c=e.changedTouches?.[0],x=e.clientX??c?.clientX,y=e.clientY??c?.clientY,h=document.elementFromPoint(x,y);window.__doorTrace.push({type:k,trusted:e.isTrusted,pointerType:e.pointerType,x,y,entityId:t?.closest('[data-editor-entity]')?.id??null,tag:t?.tagName,exactGap:t?.matches('line[pointer-events="stroke"]')===true,atPoint:h?.tagName,atPointId:h?.closest('[data-editor-entity]')?.id??null,atPointGap:h?.matches('line[pointer-events="stroke"]')===true,path:e.composedPath().slice(0,5).map(n=>n.tagName??n.nodeName)})},{capture:true,once:true})}""")
   pg.touchscreen.tap(*point)
   # Wait for real event completion, not arbitrary sleeps or repeated touch.
   pg.wait_for_function("()=>window.__doorTrace?.some(e=>e.type==='pointerup')")
   z['trace']=pg.evaluate("()=>window.__doorTrace");ev=next(e for e in z['trace']if e['type']=='pointerdown');z['ariaSelected']=q.get_attribute('aria-pressed');screen('after-touch')
   z['trueTouchTarget']=bool(ev['trusted'] and ev['pointerType']=='touch'and ev['entityId']==q.get_attribute('id')and ev['exactGap']and [ev['x'],ev['y']]==point)
   z['viewerRoutePass']=z['trueTouchTarget']and z['ariaSelected']=='true'
   z['checks'].append({'name':'trusted touch exact target + real aria selection','pass':z['viewerRoutePass']});persist()
   after=dl('json','after');ck('whole native source no write after one touch',sha(before)==sha(after));ck('no page errors',not z['errors'])
   z['terminal']='PASS_TOUCH' if z['viewerRoutePass'] else 'HOLD_TOUCH';persist()
  except Exception as e:
   z['failure']=str(e);z['traceback']=traceback.format_exc()
   try:screen('HOLD')
   except Exception:pass
   persist();raise
  finally:ctx.close();br.close();srv.shutdown()
 try:
  with sync_playwright()as pw:
   for n,root,inp in [('A0',a.a_root,a.legacy),('B-legacy',a.b_root,a.legacy),('B-explicit',a.b_root,a.glazed),('A1',a.a_root,a.legacy)]:arm(pw,n,root,inp)
  arms=r['arms'];results=[arms[k]['viewerRoutePass']for k in ['A0','B-legacy','B-explicit','A1']]
  same=(arms['A0']['hit']==arms['B-legacy']['hit']==arms['B-explicit']['hit']==arms['A1']['hit'])
  r['sameExactGapGeometry']=same
  r['classifier']='all-pass-original-HOLD-unresolved' if all(results) else 'common-touch-HOLD-not-new-regression' if not any(results) and same else 'candidate-only-touch-HOLD' if results[0]and results[3]and not all(results[1:3]) else 'mixed-or-inconclusive-HOLD'
  r['terminal']='DIAGNOSTIC_COMPLETE_NO_ADOPTION';persist()
 except Exception:r['terminal']='DIAGNOSTIC_HOLD';persist();raise
if __name__=='__main__':main()
