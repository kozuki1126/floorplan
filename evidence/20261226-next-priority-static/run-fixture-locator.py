"""Root-owned actual 2D fixture locator QA. No source writes or 3D. One unique output per build.
Run baseline first, then candidate with its exact receipt SHA. Actual public UI only."""
import argparse,copy,functools,hashlib,http.server,io,json,math,os,re,socketserver,threading,traceback
from pathlib import Path
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np,cairosvg
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build-sha',required=True);p.add_argument('--mode',choices=('baseline','candidate'),required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--widths',type=int,nargs='+',choices=[1440,320],default=[1440,320]);p.add_argument('--chrome',default='/tmp/gk-chromium/chromium');a=p.parse_args()
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
assert (a.baseline is not None)==(a.mode=='candidate')==(a.baseline_receipt_sha is not None)
base=None
if a.baseline:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass'] and base['mode']=='baseline' and base['widths']==a.widths
W=Path('/workspace/scratch/ccdb7c42ce26');source=W/'rcs612n-app-proof/actual-2d/trial-loaded.json';assert sha(source)=='ef5a2c18396059a8340d1b28f38a4b0f22fb9ee941a84d5fd3d1b8b6bd430429'
original=json.loads(source.read_text());assert len(original['fixtures'])==63
targets={62:'fixture-mini-super-rcs612n-bagging-trial-bagging-rcs612n-1',63:'fixture-mini-super-rcs612n-bagging-trial-bagging-rcs612n-2'}
positions={62:[3.1,18.075,1.825,.6,1.2,0],63:[5.275,18.075,1.825,.6,1.2,0]}
for n,fid in targets.items():
 f=original['fixtures'][n-1];assert f['id']==fid and [f[k]for k in ('x','y','width','depth','height','rotation')]==positions[n] and f['model']=='RCS-612N'
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'mode':a.mode,'buildSha':a.expected_build_sha,'sourceSha':sha(source),'widths':a.widths,'runs':{},'pass':False,'scope':'actual public selected fixture reference SVG; ordinary exports unchanged; not JIS compliance or installation'}
NS='{http://www.w3.org/2000/svg}'
def audit(ordinary,loc,n):
 raw=ordinary.read_bytes();derived=loc.read_bytes();r=ET.fromstring(derived);base=ET.fromstring(raw)
 group=r[-1];assert group.tag==NS+'g' and group.get('data-role')=='fixture-locator-reference'
 assert group.get('data-fixture-id')==targets[n] and group.get('data-schedule-ordinal')==str(n)
 assert group.get('data-source-level-id')==r.get('data-level-id') and group.get('data-source-revision')==r.get('data-document-revision')
 assert raw.endswith(b'</svg>') and derived.startswith(raw[:-6]) and derived.endswith(b'</svg>')
 r.remove(group);assert ET.tostring(r)==ET.tostring(base)
 assert r.get('data-scale-denominator')=='100' and r.get('width')=='420mm' and r.get('height')=='297mm'
 target=[e for e in base.iter(NS+'polygon')if e.get('data-fixture-id')==targets[n]];assert len(target)==1
 target=target[0];pts=list(map(float,re.split(r'[\s,]+',target.get('points').strip())));center=[sum(pts[::2])/4,sum(pts[1::2])/4]
 tag=next(e for e in group if e.get('data-role')=='fixture-locator-tag');note=next(e for e in group if e.get('data-role')=='fixture-locator-note')
 rect=lambda e:[float(e.get(k))for k in ('x','y','width','height')]
 tb,nb=rect(tag),rect(note);assert all(abs(x-y)<.03 for x,y in zip([tb[0]+tb[2]/2,tb[1]+tb[3]/2],center))
 text=list(group.iter(NS+'text'));assert len(text)==4 and text[0].text==str(n) and text[1].text.startswith('什器照合図（参考）') and '施工・規格適合未認証' in text[1].text
 assert text[2].text=='ID: '+targets[n] and 'RCS-612N' in text[3].text and 'W1825 D600 H1200 mm' in text[3].text and 'X'+str(round(positions[n][0]*1000))+' Y18075' in text[3].text
 assert all(float(e.get('font-size'))*.3>=3 for e in text)
 # Independent rasterization of exported SVG (not an app screenshot). Frozen overlay rectangles padded 2 logical units for stroke/AA.
 imgs=[]
 for path in (ordinary,loc):
  data=cairosvg.svg2png(bytestring=path.read_bytes(),output_width=1400,output_height=990)
  im=Image.open(io.BytesIO(data)).convert('RGB');imgs.append(np.asarray(im));im.save(path.with_suffix('.png'))
 diff=np.any(imgs[0]!=imgs[1],axis=2);allowed=np.zeros_like(diff)
 for x,y,w,h in (tb,nb):
  x0=max(0,math.floor(x)-2);y0=max(0,math.floor(y)-2);x1=min(1400,math.ceil(x+w)+2);y1=min(990,math.ceil(y+h)+2);allowed[y0:y1,x0:x1]=True
 assert diff.sum()>0 and not np.any(diff&~allowed)
 return {'ordinal':n,'stableId':targets[n],'basePrefixBytesExact':True,'originalXmlExact':True,'tagCenter':center,'tagBox':tb,'noteBox':nb,'physicalTextMinMm':min(float(e.get('font-size'))*.3 for e in text),'outsideRoiChangedPixels':int((diff&~allowed).sum()),'insideChangedPixels':int((diff&allowed).sum())}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  try:
   for w in a.widths:
    sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'artifacts':{},'locators':{}};report['runs'][str(w)]=r
    context=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 680},accept_downloads=True);page=context.new_page();page.clock.set_fixed_time('2026-12-25T22:08:20.395Z');page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
    def ck(name,value):r['checks'][name]=bool(value);assert value,name
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():q.click()
     page.get_by_role('tab',name=t,exact=True).click()
    def save(label,name):
     tab('出力');q=page.get_by_role('button',name=re.compile('^'+re.escape(label)))
     with page.expect_download(timeout=60000)as e:q.click()
     f=sub/name;e.value.save_as(str(f));r['artifacts'][name]=sha(f);return f
    def normal(prefix):
     return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','fixtures.csv'),('仕様根拠CSV','spec.csv'),('A3設計図PDF','a3.pdf'),('全館什器台帳PDF','schedule.pdf')]}
    try:
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(source));btn('読み込んで置き換える').click();tab('編集')
     q=page.get_by_role('dialog',name='編集と検証',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     page.locator('button[data-group-value="plan"]').click()
     bef=normal('before');loaded=json.loads(bef['json'].read_text())
     ck('source 63 authored fixtures exact',loaded['fixtures']==original['fixtures'] and loaded['fixtureTypes']==original['fixtureTypes'] and loaded['assets']==original['assets'])
     tab('出力');menu=page.get_by_role('combobox',name='単体機器の対象設備');button=page.get_by_role('button',name=re.compile('^什器照合図SVG（参考）'))
     if a.mode=='candidate':
      ck('explicit target required',button.is_disabled())
      for n,fid in targets.items():
       menu.select_option(fid);button.scroll_into_view_if_needed();ck('selected action enabled '+str(n),button.is_enabled())
       b=button.bounding_box();ck('target >=44 CSS px '+str(n),b is not None and b['height']>=44)
       page.screenshot(path=str(sub/f'actual-button-{n}.png'))
       loc=save('什器照合図SVG（参考）',f'locator-{n}.svg');r['locators'][str(n)]=audit(bef['svg'],loc,n)
      # Old reference too narrow at this scale, must refuse rather than force label.
      tab('出力');menu.select_option(original['fixtures'][4]['id']);button.click()
      page.get_by_role('alert').filter(has_text='什器照合図').wait_for(timeout=30000);ck('narrow legacy refusal',True);page.screenshot(path=str(sub/'legacy-narrow-hold.png'))
      menu.select_option('');ck('cleared selection disabled',button.is_disabled())
     else:ck('baseline has no prototype action',button.count()==0)
     aft=normal('after')
     for ext in bef:
      ck('ordinary before-after exact '+ext,bef[ext].read_bytes()==aft[ext].read_bytes())
      if base:
       old=a.baseline/str(w)/('before.'+ext);ck('ordinary cross-build exact '+ext,sha(old)==base['runs'][str(w)]['artifacts']['before.'+ext] and bef[ext].read_bytes()==old.read_bytes())
     ck('no app page error',not r['errors']);ck('no 3D canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as exc:r['errors'].append(str(exc));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
    finally:context.close()
  finally:browser.close()
finally:srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(a.widths) and all(not r['errors'] and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2));raise SystemExit(0 if report['pass'] else 1)
