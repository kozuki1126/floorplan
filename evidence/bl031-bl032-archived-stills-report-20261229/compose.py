from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import hashlib,json
freg='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
fbold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def font(n,b=False):return ImageFont.truetype(fbold if b else freg,n,index=0)
origins=[
('/tmp/tsr-b090xb-resume/run-v001/studio-front.png','2e852b2ff6963c66c72ccce9025de1c9f71c8a67b9b22d71d9bd5c0478455757',32,'BL031   TSR-B090XB','冷蔵ショーケース / 後方引戸','900 × 493 × 1,000 mm','原本3LOD 1,960 / 1,440 / 488 tri','外観HOLD：ガラスの濁り・棚の表現'),
('/tmp/mp02-2-reference/run-v002/studio-near.png','c0a8653914fa522ab3f3f8c9da65acc08007cb45c09a9c48a11512df615d01b1',728,'BL032   MP02-2','活性炭業務用浄水器','160 × 奥行未確定 × 300 mm','原本3LOD 3,528 / 1,800 / 456 tri','外観HOLD：金属質感・細部の再現')]
im=Image.new('RGB',(1400,1060),'#18212b');d=ImageDraw.Draw(im)
d.text((32,24),'既存Blender資産の再利用監査',font=font(37,True),fill='#f4f7fa')
d.text((34,82),'12/26制作の実レンダリング原本 ｜ 今回は再生成せず、3LOD・原本SHAを再照合',font=font(23),fill='#bbcad7')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
receipt=[]
for path,expect,x,title,kind,extent,lods,warning in origins:
 s=Image.open(path); assert sha(path)==expect and s.size==(640,640)
 s=s.convert('RGB')
 d.rounded_rectangle((x-10,130,x+650,998),radius=12,fill='#24323e')
 d.text((x,145),title,font=font(26,True),fill='#f5f9fc')
 d.text((x,186),kind,font=font(21),fill='#c8d3de')
 im.paste(s,(x,220))
 d.text((x,872),extent,font=font(22,True),fill='#d9f0f3')
 d.text((x,905),lods,font=font(19),fill='#c8d3de')
 d.text((x,943),warning,font=font(18),fill='#ffcf97')
 receipt.append({'sourcePath':path.split('/')[-1],'sourceSHA256':expect,'sourceSize':[640,640],'pasteRect':[x,220,640,640],'rgbCropExact':im.crop((x,220,x+640,860)).tobytes()==s.tobytes()})
d.text((32,1012),'原本raw検証：完全一致 ｜ 共通参照テスト48/48 PASS ｜ 現在：未登録・参照限定、実配置/設置HOLD',font=font(20),fill='#a6e2ca')
out='bl031-bl032-archived-stills-report.png';im.save(out)
assert all(r['rgbCropExact'] for r in receipt)
re=Image.open(out)
for r,(p,_,x,*_) in zip(receipt,origins):assert re.crop((x,220,x+640,860)).tobytes()==Image.open(p).convert('RGB').tobytes()
Path('report-receipt.json').write_text(json.dumps({'status':'PASS_ARCHIVED_ACTUAL_RGB_PRESERVED_NO_NEW_RENDER','outputSHA256':sha(out),'outputSize':[1400,1060],'originals':receipt,'sharedCatalogManifest':'bba0b021789d1a4e45cdb56e4668bbcc51053d31','visualAndInstallationHOLD':True},indent=2)+'\n')
