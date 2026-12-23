import argparse, base64, hashlib, json, threading, http.server, socketserver, os, time, subprocess, re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chromium',default='/tmp/chromium');a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
frames=[];errors=[];result={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'VM software Chromium actual UI; no physical print verification'}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,accept_downloads=True);page=c.new_page()
 page.on('pageerror',lambda x:errors.append(str(x)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.locator('button[data-group-value="three"]').wait_for(timeout=20000)
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())]);session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
  session.on('Page.screencastFrame',frame)
  session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  page.wait_for_timeout(900);page.get_by_role('tab',name='出力',exact=True).click(timeout=10000)
  page.wait_for_timeout(800);page.screenshot(path=str(out/'export-panel.png'))
  for key,label in [('color','SVG図面'),('gray','灰色図面SVG（試作）')]:
   with page.expect_download(timeout=20000) as download:
    page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
   d=download.value;d.save_as(str(out/(key+'.svg')))
   result[key+'Filename']=d.suggested_filename
   page.wait_for_timeout(700)
  sources={k:(out/(k+'.svg')).read_text() for k in ['color','gray']}
  strip=lambda s:re.sub(r'<pattern id="plan-gray-zone-[a-z]+"[^>]*>[\s\S]*?</pattern>','',s)
  original_strip=strip
  strip=lambda s:re.sub(r'(\s(?:fill|stroke|stop-color)=")#[a-fA-F0-9]{3,8}"',r'\1PAINT"',original_strip(s).replace(' data-derived-preview="vector-grayscale"','').replace('ベクター要素のグレースケール試作。下図は原色、正本ではありません。用途識別パターンは独自記号です。','').replace('灰色用途記号試作（正本・施工・申請不可）','初期検討用図面（施工・申請用途不可）'))
  norm=lambda s:re.sub(r'(\sfill=")url\(#plan-gray-zone-[a-z]+\)"',r'\1PAINT"',strip(s))
  result['sameExceptPaintPatternsAndDerivedMarker']=norm(sources['color'])==norm(sources['gray'])
  result['patterns']=sorted(set(re.findall(r'id="plan-gray-zone-([a-z]+)"',sources['gray'])))
  result['patternRefCounts']={k:len(re.findall(r'fill="url\(#plan-gray-zone-'+k+r'\)"',sources['gray'])) for k in result['patterns']}
  result['colorNoPatterns']='id="plan-gray-zone-' not in sources['color']
  result['distinctFilename']=result['grayFilename'].endswith('_gray-preview.svg') and not result['colorFilename'].endswith('_gray-preview.svg')
  result['grayMarkerOnly']=('data-derived-preview="vector-grayscale"' in sources['gray'] and 'data-derived-preview=' not in sources['color'])
  result['visibleDerivedLabel']='灰色用途記号試作（正本・施工・申請不可）' in sources['gray'] and '灰色用途記号試作（正本・施工・申請不可）' not in sources['color']
  result['grayHexPaintCount']=len(re.findall(r'\s(?:fill|stroke|stop-color)="#([0-9a-fA-F]{6})(?:[0-9a-fA-F]{2})?"',sources['gray']))
  result['allGrayPaint']=all(x[:2].lower()==x[2:4].lower()==x[4:6].lower() for x in re.findall(r'\s(?:fill|stroke|stop-color)="#([0-9a-fA-F]{6})(?:[0-9a-fA-F]{2})?"',sources['gray']))
  # Show the actual downloaded SVG bytes at a fitted print preview, not a mockup.
  for key in ['color','gray']:
   page.set_content('<html><body style="margin:0;background:#ccc;display:flex;justify-content:center;height:100vh;align-items:center"><img style="max-width:100vw;max-height:100vh;object-fit:contain" src="data:image/svg+xml;base64,'+base64.b64encode((out/(key+'.svg')).read_bytes()).decode()+'"></body></html>')
   page.wait_for_timeout(1200);page.screenshot(path=str(out/(key+'.png')))
  session.send('Page.stopScreencast')
 except Exception as e: errors.append(str(e))
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames):
  lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(3,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'")
 (out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'export-actual-operation.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
result['recordedFrames']=len(frames);result['errors']=errors
(out/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(result)
