"""Evidence sheet only: exact old actual PNG plus separate categorical source-mask diagram."""
import hashlib,json,pathlib,struct
from PIL import Image,ImageDraw,ImageFont
import numpy as np
P=pathlib.Path;D=P(__file__).resolve().parent;H=lambda b:hashlib.sha256(b).hexdigest()
a=P('/tmp/mugi-rimg-fixed-sales-render-A0-v1/actual.png');b=P('/tmp/w5-v4-slot48-probe-actual/owner-mask-i16le.bin');r=P('/tmp/w5-v4-slot48-probe-actual/receipt.json');s=P('/tmp/w5-slot48-visual-qa-source/sign-static-receipt.json')
ar,br,rr,sr=[p.read_bytes()for p in (a,b,r,s)]
assert H(ar)=='f12946aaa6dc38234b8be361a5ea45ebf6c39ae2f8358d894bf36fb6542ebeca'and H(br)=='afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59'and H(rr)=='c6a68f9015386a9a0118d04a2599c132c8814378d4c3e49422a855dfe9c045ed'and H(sr)=='2c704c9f659525010fc40975989dd9fb1f22679f738a06a55d1fe6c6c891c32d'
o=json.loads(rr);q=json.loads(sr);names=o['owner']['ownerNames'];M=np.frombuffer(br,dtype='<i2').reshape(720,1280)
assert M.min()>=0 and M.max()<len(names);palette=np.full((len(names),3),[117,132,147],dtype=np.uint8)
colors={'__anonymous_architecture__':'#c7cbd0','ceiling-fictional-bakery-mugi-reference-v1':'#929ba8','wall-fictional-bakery-mugi-20261227-partition':'#537a92','fixture-fictional-bakery-mugi-20261227-bread-b':'#c78b49','fixture-fictional-bakery-mugi-20261227-bread-c':'#e7ba67','fixture-fictional-bakery-mugi-20261227-cash':'#a8d6ba','opening-fictional-bakery-mugi-20261227-production-view':'#5fc0cc'}
def rgb(h):return tuple(bytes.fromhex(h[1:]))
for k,v in colors.items():palette[names.index(k)]=rgb(v)
mask=Image.fromarray(palette[M],'RGB').resize((640,360),Image.Resampling.NEAREST);old=Image.open(a);assert old.size==(640,360)and old.mode=='RGB'
W,Ht=1380,685;im=Image.new('RGB',(W,Ht),'#f1f4f7');dr=ImageDraw.Draw(im)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,t,size=17,color='#172c3d',strong=False):dr.text((x,y),t,font=ImageFont.truetype(bold if strong else font,size,index=0),fill=color)
tx(28,18,'麦ノ庭 BAKERY｜代表フレーム48の出力準備',28,strong=True)
tx(28,56,'旧実描画と新しい形状・視点検証は別の証拠です。新720p実描画は進行中（この画像には未収録）。',17,color='#4b6172')
Y=127
tx(28,92,'A  旧実描画（同一カメラ・元GLB）',19,strong=True)
tx(712,92,'B  新slot48の実source owner map（非CG）',19,strong=True)
im.paste(old,(28,Y));im.paste(mask,(712,Y))
# Static projected proposal outline only in diagram, not old render.
poly=[(712+x/2,Y+y/2)for x,y in q['projectedQuadPx']]
dr.line(poly+[poly[0]],fill='#ffe659',width=4)
tx(28,493,'640×360 / 32spp / CPU Cycles｜空棚・白い会計・強い粒状ノイズ',16)
tx(712,493,'1280×720の921,600中心rayを1/2表示｜黄枠：未生成の内壁サイン候補',16)
leg=[('#c7cbd0','建築（匿名）54.8%'),('#929ba8','天井17.8%'),('#537a92','間仕切15.4%'),('#c78b49','棚B 39,020px'),('#e7ba67','棚C 16,223px'),('#a8d6ba','会計22,742px'),('#5fc0cc','窓27,776px')]
for i,(col,t)in enumerate(leg):
 x=28+(i%4)*337;y=535+(i//4)*30
 dr.rectangle((x,y+6,x+16,y+22),fill=col,outline='#697b87');tx(x+23,y,t,15)
tx(28,606,'現W5には既存CG-onlyパン32点が未接続。元設計・価格・設備・在庫は変えず、別の演出候補として検証する。',16,strong=True)
tx(28,638,'出自: GLB c8c44ef8… / 旧実PNG f12946aa… / 新実owner mask afbdc342… / 新実probe c6a68f90…',14,color='#4b6172')
out=D/'slot48-evidence-sheet.png';assert not out.exists();im.save(out,compress_level=6)
# Sheet embeds old original pixels losslessly and separately from static diagram.
assert Image.open(out).crop((28,Y,668,Y+360)).tobytes()==old.tobytes()
receipt={'terminal':'PASS_OLD_ACTUAL_PNG_AND_NEW_STATIC_OWNER_EVIDENCE_SHEET_ONLY','oldActualPngSha256':H(ar),'oldActualPixelsUnmodified':True,'oldActualResolution':[640,360],'oldActualSamples':32,'slot48OwnerMaskSha256':H(br),'slot48ProbeSha256':H(rr),'slot48SourceSceneSha256':o['sourceSha256'],'slot48OwnerMaskResolution':[1280,720],'ownerDiagramDisplayResolution':[640,360],'ownerDiagramResampling':'nearest neighbour categorical','newCandidateGraphicProjectedMaskSha256':H(sr),'newCandidateGraphicActualGenerated':False,'sheetSha256':H(out.read_bytes()),'newHighresFrameIncluded':False,'newRendererCompletion':False,'scope':'prior actual image + separately diagrammed actual source-owner probe; no new render or image synthesis'}
print(json.dumps(receipt,ensure_ascii=False,sort_keys=True,indent=2))
