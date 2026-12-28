"""Original geometric monoline uppercase ink mask, no external fonts/images."""
import hashlib,json,pathlib
from PIL import Image,ImageDraw
P=pathlib.Path;D=P(__file__).resolve().parent
# 500 px/m on 2.6m x .46m candidate wall graphic, anti-alias at 4x.
W,H=1300,230;S=4;Y=50;GH=130;ST=12
# Explicit original centerline paths in 0..1 glyph cell, downwards screen Y.
G={
 'M':(93,[[(.08,.94),(.08,.06),(.50,.62),(.92,.06),(.92,.94)]]),
 'U':(82,[[(.09,.06),(.09,.72),(.15,.87),(.30,.94),(.70,.94),(.85,.87),(.91,.72),(.91,.06)]]),
 'G':(87,[[(.91,.18),(.76,.06),(.27,.06),(.11,.21),(.08,.42),(.08,.64),(.16,.85),(.30,.94),(.74,.94),(.91,.78),(.91,.53),(.57,.53)]]),
 'I':(44,[[(.15,.06),(.85,.06)],[(.5,.06),(.5,.94)],[(.15,.94),(.85,.94)]]),
 'N':(84,[[(.09,.94),(.09,.06),(.91,.94),(.91,.06)]]),
 'O':(86,[[(.29,.06),(.71,.06),(.88,.21),(.92,.43),(.92,.59),(.85,.81),(.70,.94),(.30,.94),(.15,.81),(.08,.59),(.08,.43),(.12,.21),(.29,.06)]]),
 'W':(106,[[(.06,.06),(.26,.94),(.50,.38),(.74,.94),(.94,.06)]]),
 'A':(84,[[(.07,.94),(.5,.06),(.93,.94)],[(.24,.62),(.76,.62)]])}
text='MUGI NO NIWA'
# 18px ordinary letter gap and 52px explicit word gap.
words=text.split();total=sum(sum(G[ch][0]for ch in w)+18*(len(w)-1)for w in words)+52*(len(words)-1)
x=(W-total)/2;im=Image.new('L',(W*S,H*S),0);d=ImageDraw.Draw(im);rows=[]
for wi,word in enumerate(words):
 for ci,ch in enumerate(word):
  width,paths=G[ch];box=[x,Y,x+width,Y+GH]
  for path in paths:
   pts=[(round((x+u*width)*S),round((Y+v*GH)*S))for u,v in path];d.line(pts,fill=255,width=ST*S,joint='curve')
   rad=ST*S/2
   for a,b in (pts[0],pts[-1]):d.ellipse([round(a-rad),round(b-rad),round(a+rad),round(b+rad)],fill=255)
  rows.append({'glyphIndex':len(rows),'character':ch,'cellPx':box,'centerlinePaths':paths});x+=width+(18 if ci<len(word)-1 else 0)
 if wi<len(words)-1:x+=52
assert len(rows)==10 and abs(x-(W+total)/2)<1e-9
out=D/'ink-mask.png';assert not out.exists();im=im.resize((W,H),Image.Resampling.LANCZOS);im.save(out,compress_level=9)
r={'scope':'original monoline uppercase for fictional MUGI NO NIWA source signText, matte non-emitting ink mask only, no physical geometry or external font/image','text':text,'canvasPx':[W,H],'canvasM':[2.6,.46],'glyphCapHeightM':GH/500,'nominalStrokeWidthM':ST/500,'ordinaryGapM':18/500,'wordGapM':52/500,'rasterization':'4x grayscale, Lanczos antialias, mask as Non-Color','inkSrgbHex':'#24322f','outsideInkValue':0,'originalWallBackgroundPreserved':True,'glyphs':rows,'maskSHA256':hashlib.sha256(out.read_bytes()).hexdigest(),'maskPixelsSHA256':hashlib.sha256(im.tobytes()).hexdigest()}
(D/'glyph-receipt.json').write_text(json.dumps(r,sort_keys=True,indent=2)+'\n')
