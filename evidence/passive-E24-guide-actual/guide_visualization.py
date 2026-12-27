"""Visualization of existing true-float albedo data, not a render or filter."""
import pathlib,hashlib,json,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
ff=Path('/usr/bin/ffmpeg');assert H(ff)=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
paths=[Path('/tmp/E24-oidn-actual/CAPTURE/guide/albedo-0001.exr'),Path('/tmp/passive-E24-guide-actual/CAPTURE/guide/albedo-0001.exr')]
pins=['ef855bc3f91aa32914537cab7ff9226ab9133489bc4e431ec89ec02d0364587f','079e74ce94cbe909769a4b9109c46a568f71f2814906309983844c9b633c394f']
assert [H(p)for p in paths]==pins
W,Ht=960,540;maps=[];records=[]
for p in paths:
 q=subprocess.run([str(ff),'-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
 assert not q.stderr and len(q.stdout)==W*Ht*3*4
 rgb=np.frombuffer(q.stdout,dtype='<f4').reshape(3,Ht,W)[[2,0,1]]
 assert np.isfinite(rgb).all() and rgb.min()>=0
 maxrgb=rgb.max(axis=0);invalid=maxrgb>1
 gray=np.empty_like(maxrgb,dtype=np.uint8);valid=~invalid
 # Display transform only: valid [0,1] mapped grayscale; invalid pixels categorical magenta.
 gray[valid]=np.rint(maxrgb[valid]*255).astype(np.uint8);gray[invalid]=0
 color=np.repeat(gray[:,:,None],3,axis=2);color[invalid]=[244,63,112]
 maps.append(Image.fromarray(color))
 records.append({'sourceSHA':H(p),'range':[float(rgb.min()),float(rgb.max())],'invalidRGBComponents':int((rgb>1).sum()),'invalidPixels':int(invalid.sum()),'map':'grayscale round(255*maxRGB) for maxRGB<=1; categorical magenta for >1 (data unchanged)'})
assert records[0]['invalidRGBComponents']==371396 and records[1]['invalidRGBComponents']==0
assert records[0]['invalidPixels']==123993 and records[1]['invalidPixels']==0
fontdir=Path('/usr/share/fonts/opentype/noto')
def f(sz,b=False):return ImageFont.truetype(str(fontdir/('NotoSansCJK-Bold.ttc'if b else'NotoSansCJK-Regular.ttc')),sz,index=0)
im=Image.new('RGB',(1984,744),'#101820');d=ImageDraw.Draw(im)
d.text((32,12),'アルベドガイドの実測比較  |  32-bit float EXR',font=f(31,True),fill='#f4f7fa')
d.text((32,58),'同じE24室内・同じカメラ／照明　　表示は各画素のRGB最大値。実際のガイドデータは無加工。',font=f(20),fill='#b1c4d2')
d.text((32,95),'旧：天井の表示補助発光あり',font=f(24,True),fill='#ffffff')
d.text((992,95),'新：登録白天井の補助発光なし',font=f(24,True),fill='#ffffff')
for x,img in zip((32,992),maps):im.paste(img,(x,135))
for x,i in [(32,0),(992,1)]:
 rec=records[i];d.text((x,678),f'最大値 {rec["range"][1]:.6f}  |  範囲外RGB成分 {rec["invalidRGBComponents"]:,} 件',font=f(23,True),fill='#f43f70'if i==0 else'#86e5b6')
# Discrete legend: no conversion of invalid samples to valid physical values.
for x in range(256):d.line([(1500+x,718),(1500+x,735)],fill=(x,x,x))
d.text((1466,714),'0',font=f(15),fill='#ffffff');d.text((1761,714),'1',font=f(15),fill='#ffffff')
d.rectangle((1802,718,1820,735),fill='#f43f70');d.text((1828,714),'>1',font=f(15),fill='#ffffff')
d.text((32,716),'可視化のみ：カラー画像・レンダリング結果・デノイズ出力ではありません。',font=f(18),fill='#b1c4d2')
out=Path('/tmp/passive-E24-guide-actual/albedo-guide-comparison-visual.png');assert not out.exists();im.save(out)
receipt=out.with_suffix('.json');receipt.write_text(json.dumps({'status':'ACTUAL_GUIDE_DATA_VISUALIZATION_ONLY','sameFixedSourceRange':True,'records':records,'imageSHA':H(out),'sourceEXRUnchanged':True,'noDenoiseNoRender':True},indent=2)+'\n')
print(json.dumps({'image':str(out),'sha256':H(out),'records':records},indent=2))
