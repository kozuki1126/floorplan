#!/usr/bin/env python3
"""Actual 2D-only local authoring of detached ventilation references. Synthetic QA, no native mounting."""
from pathlib import Path
import argparse,base64,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parent.parent
P=argparse.ArgumentParser();P.add_argument('dist',type=Path);P.add_argument('--out',type=Path,default=ROOT/'actual');P.add_argument('--widths',default='1440,390,320');P.add_argument('--color-scheme',choices=['light','dark'],default='light');a=P.parse_args()
out=a.out;out.mkdir(parents=True,exist_ok=True);src=ROOT/'fixtures';M=json.load(open(src/'manifest.json'))
sha=lambda b:hashlib.sha256(b).hexdigest()
class Silent(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Silent,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
report={'scope':'Synthetic native UI 2D detached ventilation reference authoring only. No real cutout, mounted native model, HVAC sizing, physical support/installation, normal fixture/BOM/price change.','buildSha256':sha((a.dist/'index.html').read_bytes()),'colorScheme':a.color_scheme,'cases':[]}
def canon(b,strip=False):
 d=json.loads(b);d.pop('updatedAt',None)
 if strip:d['project'].pop('ventilationMountReferencesV1',None)
 return d
def ref(b):return json.loads(b)['project'].get('ventilationMountReferencesV1',None)
def svgcanon(b):
 s=b.decode('utf-8')
 for pat,repl in [(r'data-document-revision="[^"]+"','data-document-revision="REVISION"'),(r'&quot;revision&quot;:&quot;[^&]+&quot;','&quot;revision&quot;:&quot;REVISION&quot;'),(r'(floorplan · schema v[0-9]+ · )\d{4}/\d{2}/\d{2} \d{2}:\d{2}:\d{2} JST',r'\1REVISION')]:
  s,n=re.subn(pat,repl,s);assert n==1,(pat,n)
 return s
def dxfcanon(b):
 s=b.decode('utf-8')
 for pat,repl in [(r'(?m)^DRAWING_LINEAGE_V1 FIELD REVISION ENCODING UTF8HEX PART 1/1 VALUE [0-9A-Fa-f]+\r?$','DRAWING_LINEAGE_V1 FIELD REVISION ENCODING UTF8HEX PART 1/1 VALUE REVISION'),(r'(?m)^REVISION UTF8HEX 1/1 [0-9A-Fa-f]+\r?$','REVISION UTF8HEX 1/1 REVISION')]:
  s,n=re.subn(pat,repl,s);assert n==1,(pat,n)
 return s
with sync_playwright()as p:
 browser=p.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 for width in map(int,a.widths.split(',')):
  height={1440:900,390:844,320:680}[width];case=out/str(width);case.mkdir(exist_ok=True)
  c=browser.new_context(viewport={'width':width,'height':height},accept_downloads=True,color_scheme=a.color_scheme)
  c.add_init_script("""(()=>{window.__gvfrAuthorWebGL=0;const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(typeof kind==='string'&&/^webgl2?$|^experimental-webgl$/.test(kind))window.__gvfrAuthorWebGL++;return old.call(this,kind,...args);};})()""")
  pg=c.new_page();pg.set_default_timeout(25000);r={'width':width,'checks':{},'details':{},'files':{},'errors':[]};report['cases'].append(r);pg.on('pageerror',lambda e:r['errors'].append(str(e)))
  def check(k,v,d=None):
   r['checks'][k]=bool(v)
   if d is not None:r['details'][k]=d
   if not v:raise AssertionError(k+': '+str(d))
  def right():
   b=pg.get_by_role('button',name='編集パネルを開く',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def tab(n):right();pg.get_by_role('tab',name=n,exact=True).click()
  def close():
   d=pg.get_by_role('dialog',name='編集と検証',exact=True)
   if d.count()==1 and d.is_visible():d.get_by_role('button',name='編集パネルを閉じる',exact=True).click();return
   b=pg.get_by_role('button',name='編集パネルを閉じる',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def load(tag):
   tab('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(src/(tag+'.json')));pg.get_by_role('button',name='読み込んで置き換える',exact=True).click()
   tab('編集');close();pg.locator('button[data-group-value="plan"]').click()
  def down(label,name):
   tab('出力')
   with pg.expect_download(timeout=45000)as ev:pg.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
   f=case/name;ev.value.save_as(str(f));b=f.read_bytes();r['files'][name]={'bytes':len(b),'sha256':sha(b)};return b
  def jsave(name):return down('JSON プロジェクト保存',name+'.json')
  def outputs(tag):return {k:down(label,k+'-'+tag+'.'+ext)for k,label,ext in [('svg','SVG図面','svg'),('dxf','DXF','dxf'),('csv','什器表CSV','csv'),('zones','面積表CSV','csv')]}
  def snap(name):
   pg.wait_for_timeout(100);f=case/(name+'.png');d=c.new_cdp_session(pg)
   try:f.write_bytes(base64.b64decode(d.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
   finally:d.detach()
   r['files'][f.name]={'bytes':f.stat().st_size,'sha256':sha(f.read_bytes())}
  def trigger():
   tab('表示');return pg.get_by_role('button',name='吸込口の取付予定を作成・編集（参考）',exact=True)
  def modal():
   trigger().click();d=pg.get_by_role('dialog',name='一般吸込口の取付予定編集（参考）',exact=True);d.wait_for(state='visible');return d
  def sel(d,mode):d.get_by_label('作者用の取付先ホスト',exact=True).select_option(M['hostWallKey' if mode=='wall' else 'hostCeilingKey'])
  def new(d,mode):
   check(mode+':initialHostBlank-'+str(len(r['checks'])),d.get_by_label('作者用の取付先ホスト',exact=True).input_value()=='' and d.get_by_role('button',name='選択ホストに新規参考を作成',exact=True).is_disabled())
   sel(d,mode);d.get_by_role('button',name='選択ホストに新規参考を作成',exact=True).click()
  def wallfill(d,side,station,fl):
   d.get_by_label('室側（壁方向の法線側）',exact=True).select_option(side);d.get_by_label('始点からの位置 station（mm）',exact=True).fill(station);d.get_by_label('FL下端（mm）',exact=True).fill(fl)
  def save(d):d.get_by_role('button',name='取付予定の参考を保存',exact=True).click();d.wait_for(state='hidden')
  def sizes(d,label):
   q=d.evaluate("""e=>{const b=x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};const body=e.querySelector('.ventilation-authoring-body');return {dialog:b(e),bodyWidth:body.clientWidth,scrollWidth:body.scrollWidth,docWidth:document.documentElement.scrollWidth,viewport:innerWidth,controls:[...e.querySelectorAll('button,input,select')].filter(x=>x.getClientRects().length).map(b)}}""")
   check(label+':boundedModal',q['dialog']['left']>=-1 and q['dialog']['right']<=width+1 and q['dialog']['top']>=-1 and q['dialog']['bottom']<=height+1 and q['docWidth']<=width+2 and q['scrollWidth']<=q['bodyWidth']+2 and all(v['height']>=43.5 and v['left']>=q['dialog']['left']-1 and v['right']<=q['dialog']['right']+1 for v in q['controls']),q)
  def style_assert(d,k,primary_enabled):
   q=d.evaluate("""e=>{const rect=x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};const style=x=>{const s=getComputedStyle(x);return {text:x.textContent.trim(),background:s.backgroundColor,color:s.color,border:s.borderColor,opacity:Number(s.opacity),rect:rect(x),disabled:x.disabled}};const body=e.querySelector('.ventilation-authoring-body');return {header:rect(e.querySelector('header')),footer:rect(e.querySelector('footer')),close:style(e.querySelector('header button')),primary:style(e.querySelector('button.ventilation-authoring-primary')),footerButtons:[...e.querySelectorAll('footer button')].map(style),body:{height:body.clientHeight,scrollHeight:body.scrollHeight,scrollTop:body.scrollTop},colorScheme:getComputedStyle(e).colorScheme}}""")
   def contrast(a,b):
    def luminance(x):
     vals=[int(n)/255 for n in re.findall(r'\d+',x)[:3]]
     l=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals]
     return sum(c*v for c,v in zip([.2126,.7152,.0722],l))
    la,lb=luminance(a),luminance(b);return (max(la,lb)+.05)/(min(la,lb)+.05)
   q['orderedContrast']=[round(contrast(x['color'],x['background']),2) for x in [q['primary'],q['close'],*q['footerButtons']]]
   primary=q['primary'];check(k+':buttonHierarchy',primary['disabled']!=primary_enabled and primary['background']==('rgb(120, 216, 200)'if primary_enabled else 'rgb(38, 48, 57)') and primary['color']==('rgb(16, 44, 46)'if primary_enabled else 'rgb(149, 164, 174)') and primary['opacity']==1 and q['close']['background']=='rgb(38, 56, 65)' and q['close']['rect']['width']<90 and min(q['orderedContrast'])>=4.5 and q['colorScheme']=='dark',q)
   if len(q['footerButtons'])==3:
    back,cancel,save=q['footerButtons'];check(k+':footerVisualAndDOMOrder',back['text']=='ホスト選択に戻る' and cancel['text']=='キャンセル' and save['text']=='取付予定の参考を保存' and abs(back['rect']['top']-cancel['rect']['top'])<1 and back['rect']['right']<=cancel['rect']['left']+1 and (save['rect']['top']>=back['rect']['bottom'] if width<=450 else abs(save['rect']['top']-back['rect']['top'])<1) and q['footer']['height']<130,q)
  def history(undo):
   close();label='元に戻す'if undo else 'やり直す';b=pg.locator('button[aria-label="'+label+'"]')
   if b.count()==1 and b.is_visible():check(label+':enabled-'+str(len(r['checks'])),b.is_enabled());b.click()
   else:pg.locator('.editor2d-svg').focus();pg.keyboard.press('Control+z'if undo else'Control+y')
   pg.wait_for_timeout(160)
  try:
   pg.goto('http://127.0.0.1:'+str(srv.server_address[1]));load('absent');before=jsave('before')
   check('oldDataAbsent',ref(before)is None and len(json.loads(before)['fixtures'])==M['oldFixtureCount'])
   o0=outputs('before')
   d=modal();sizes(d,'host-select');style_assert(d,'initial-disabled',False);snap('01-explicit-host');new(d,'wall')
   saveBtn=d.get_by_role('button',name='取付予定の参考を保存',exact=True)
   check('newWallAllBlank',saveBtn.is_disabled() and d.get_by_label('室側（壁方向の法線側）',exact=True).input_value()=='' and d.get_by_label('始点からの位置 station（mm）',exact=True).input_value()=='' and d.get_by_label('FL下端（mm）',exact=True).input_value()=='')
   wallfill(d,'1','2000.05','2100.2');check('subGridNoSave',saveBtn.is_disabled());wallfill(d,'1','2000.1','2100.2');expect(saveBtn).to_be_enabled()
   check('validWallPreview',d.locator('[data-role="ventilation-authoring-preview"]').is_visible() and '施工HOLD'in d.locator('[data-role="ventilation-authoring-preview"]').inner_text() and '2100.2–2316.2'in d.locator('[data-role="ventilation-authoring-preview"]').inner_text())
   sizes(d,'wall-draft');style_assert(d,'wall-ready',True);snap('02-valid-wall-cancel')
   d.get_by_role('button',name='取付予定編集を閉じる',exact=True).focus();focus=[]
   for _ in range(6):
    pg.keyboard.press('Tab');focus.append(pg.evaluate('document.activeElement?.closest("dialog.ventilation-authoring-dialog")!==null'))
   check('modalNativeFocus',all(focus),focus)
   pg.keyboard.press('Escape');d.wait_for(state='hidden')
   if width<700:check('mobileOuterDrawerPreserved',pg.get_by_role('dialog',name='編集と検証',exact=True).is_visible())
   canceled=jsave('cancel');check('validCancelNoWrite',before==canceled)
   d=modal();new(d,'wall');wallfill(d,'1','2000.1','2100.2');snap('03-wall-ready');save(d)
   first=jsave('first-wall');w=ref(first)[0]
   check('firstWallExact',len(ref(first))==1 and w['target']=={'mode':'wall-reference','hostId':'qa-gvfr-wall','side':1,'stationMm':2000.1,'bottomFlMm':2100.2} and w['hostFingerprint'] and w['product']['visibleDepthMm']==5 and w['product']['concealedDepthMm']==69 and w['product']['sourceCutoutMm']==205 and w['cutoutState']==w['concealedSpaceState']=='unknown')
   check('firstOnlyMetadata',canon(first,True)==canon(before,True))
   d=modal();sel(d,'wall');d.get_by_role('button',name='この保存原案を編集',exact=True).click()
   check('editPreservesRaw',d.get_by_label('始点からの位置 station（mm）',exact=True).input_value()=='2000.1' and d.get_by_label('FL下端（mm）',exact=True).input_value()=='2100.2' and d.get_by_role('button',name='取付予定の参考を保存',exact=True).is_disabled())
   wallfill(d,'-1','2150.1','2100.1');expect(d.get_by_role('button',name='取付予定の参考を保存',exact=True)).to_be_enabled();snap('04-wall-edit');save(d)
   second=jsave('second-wall');w2=ref(second)[0]
   check('editedSameIdentity',len(ref(second))==1 and w2['id']==w['id'] and w2['hostFingerprint']==w['hostFingerprint'] and w2['target']['side']==-1 and w2['target']['stationMm']==2150.1 and w2['target']['bottomFlMm']==2100.1 and canon(second,True)==canon(before,True))
   history(True);u1=jsave('undo-first-edit');check('undoEditExact',canon(u1)==canon(first))
   history(True);u2=jsave('undo-new');check('undoNewAbsent',canon(u2)==canon(before))
   history(False);r1=jsave('redo-new');check('redoNewExact',canon(r1)==canon(first))
   history(False);r2=jsave('redo-edit');check('redoEditExact',canon(r2)==canon(second))
   d=modal();new(d,'ceiling')
   check('newCeilingBlank',all(d.get_by_label(k,exact=True).input_value()=='' for k in ['面中心 X（mm）','面中心 Y（mm）','回転（度）']))
   for k,v in [('面中心 X（mm）','3000.1'),('面中心 Y（mm）','4000.2'),('回転（度）','37.125')]:d.get_by_label(k,exact=True).fill(v)
   expect(d.get_by_role('button',name='取付予定の参考を保存',exact=True)).to_be_enabled();check('ceilingPreviewFL','2645–2719' in d.locator('[data-role="ventilation-authoring-preview"]').inner_text());sizes(d,'ceiling-draft');style_assert(d,'ceiling-ready',True);snap('05-ceiling-ready');save(d)
   final=jsave('third-ceiling');q=ref(final);check('ceilingExactAndWallRetained',len(q)==2 and q[0]==w2 and q[1]['target']=={'mode':'ceiling-reference','hostId':'qa-gvfr-ceiling','centerXMm':3000.1,'centerYMm':4000.2,'headingDeg':37.125} and canon(final,True)==canon(before,True))
   history(True);u3=jsave('undo-ceiling');check('undoCeilingSingle',canon(u3)==canon(second))
   history(False);f3=jsave('redo-ceiling');check('redoCeilingExact',canon(f3)==canon(final))
   o1=outputs('final')
   check('normalCSVExact',o0['csv']==o1['csv'] and o0['zones']==o1['zones'])
   check('normalSVGOnlyRevision',svgcanon(o0['svg'])==svgcanon(o1['svg']))
   check('normalDXFOnlyRevision',dxfcanon(o0['dxf'])==dxfcanon(o1['dxf']))
   tab('表示');rp=pg.locator('[data-role="ventilation-mount-reference"]');rp.wait_for();check('readOnlyPanelCoexists',rp.locator('[data-role="ventilation-reference-row"]').count()==2 and rp.locator('[data-role="ventilation-reference-pose"]').count()==0)
   load('reference');old=jsave('hold-before');d=modal();sel(d,'wall')
   stale=d.locator('li').filter(has_text='qa-stale-wall');check('staleEditDisabled',stale.get_by_role('button',name='この保存原案を編集',exact=True).is_disabled() and d.get_by_role('button',name='選択ホストに新規参考を作成',exact=True).is_enabled())
   sel(d,'ceiling');unc=d.locator('li').filter(has_text='qa-uncaptured-ceiling');check('uncapturedEditDisabled',unc.get_by_role('button',name='この保存原案を編集',exact=True).is_disabled());snap('06-hold-no-rebind')
   d.get_by_role('button',name='キャンセル',exact=True).click();d.wait_for(state='hidden');check('holdSourceNoWrite',old==jsave('hold-after'))
   close();pg.locator('button[data-group-value="viewing"]').click();expect(pg.locator('button[data-group-value="viewing"]')).to_have_attribute('aria-pressed','true');check('viewingTriggerDisabled',trigger().is_disabled());close();pg.locator('button[data-group-value="editing"]').click()
   load('locked');check('lockedLevelTriggerDisabled',trigger().is_disabled())
   check('noWebGL',pg.evaluate('window.__gvfrAuthorWebGL')==0);check('noPageErrors',not r['errors']);r['pass']=True
  except Exception as e:
   r['pass']=False;r['failure']=str(e);r['traceback']=traceback.format_exc()
   try:snap('HOLD')
   except Exception:pass
  finally:c.close()
 browser.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'buildSha256':report['buildSha256'],'cases':[{'width':r['width'],'pass':r['pass'],'checks':sum(r['checks'].values()),'failure':r.get('failure')}for r in report['cases']]},ensure_ascii=False,indent=2))
raise SystemExit(0 if all(r['pass']for r in report['cases'])else 2)
