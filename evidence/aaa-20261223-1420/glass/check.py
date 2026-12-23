from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import numpy as np,threading,http.server,socketserver,os,json,hashlib
root=Path(__file__).parent;os.chdir(root);srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'purpose':'isolated actual WebGL sorting diagnostic on original source GLBs; NOT app viewport','cases':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);page=b.new_page(viewport={'width':720,'height':540},device_scale_factor=1)
 page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.wait_for_function('window.ready===true',timeout=15000)
 for lod in ['near','mid','far']:
  meta=page.evaluate('(lod)=>window.loadLOD(lod)',lod)
  for deg in [0,25,-25]:
   pairs={}
   for on in [False,True]:
    ret=page.evaluate('([a,on])=>window.renderCase(a,on)',[deg*np.pi/180,on])
    f=root/f'{lod}-{deg:+d}-{"on" if on else "off"}.png';page.locator('canvas').screenshot(path=str(f))
    im=np.asarray(Image.open(f).convert('RGB')).astype(int);pairs[on]=(ret,im)
   off,img0=pairs[False];on,img1=pairs[True];delta=np.abs(img0-img1).max(axis=-1)
   def center(name):
    c=off[name];x,y=c['x'],c['y'];rect=(slice(y-3,y+4),slice(x-3,x+4));a=img0[rect];b=img1[rect]
    return {'off_center_rgb':img0[y,x].tolist(),'on_center_rgb':img1[y,x].tolist(),'mean_abs_diff':float(np.abs(a-b).mean()),'changed_at_least_3':int((np.abs(a-b).max(axis=-1)>=3).sum())}
   r['cases'].append({'lod':lod,'angle':deg,'glass':meta,'off':off,'on':on,'back':center('back'),'front':center('front'),'changed_pixels':int((delta>0).sum())})
 b.close();srv.shutdown()
(root/'receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
