"""Freeze only C1/S2 actual ray-derived masks at existing 960x540 display size; no B image.
Geometry samples at 4x virtual resolution are reduced conservatively; no image-selected ROI.
"""
import json,hashlib,pathlib,collections,math
R=pathlib.Path('/tmp/ex1-accent-hdr-actual');S=pathlib.Path('/tmp/ex1-accent-hdr-source');O=pathlib.Path(__file__).parent
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
PINS={'source-mask.json':'3ae64c15f5ae44b4f9019eae336141114f9963568fd79b23c7222fec6337ad68','HDR-actual-source-mask.json':'684e5e34b113dab11be169b18a2794d91214594e4e63ae37a49c2c576d3738db','S2-actual-mask.json':'bf108151061912699f4c08067338800b76d2fcefcc3935b0751c195970b22002','S2-actual-mask-receipt.json':'ffbc3e44a5ffcb945c7d9d0b44624a793bf55f9f16d31d47b33219ef2f9a5c83','HDR-capture-receipt.json':'a3e7c9a87a147079593c5c5542b54d800d2a4507a68086ef720b5e774ca814d8'}
for k,v in PINS.items():assert H((S if k=='source-mask.json' else R)/k)==v
base=json.loads((S/'source-mask.json').read_bytes());actual=json.loads((R/'HDR-actual-source-mask.json').read_bytes());assert {k:[r[:2]for r in v] for k,v in actual.items()}==base
s2=json.loads((R/'S2-actual-mask.json').read_bytes());rec=json.loads((R/'S2-actual-mask-receipt.json').read_bytes());c1=json.loads((R/'HDR-capture-receipt.json').read_bytes());assert rec['terminal']=='PASS_S2_B_ACTUAL_MASK_ONLY' and rec['maskSHA256']==PINS['S2-actual-mask.json'] and rec['sourceFingerprint']==c1['sourceFingerprint'] and rec['sourceSupplementaryFingerprint']==c1['sourceSupplementaryFingerprint'] and rec['contextFingerprint']==c1['contextFingerprint']
coords=lambda rows:{(r[0],r[1]):r for r in rows}
face=coords(s2['allAcceptedFace']);center=coords(s2['centerOwners']);ret=coords(s2['return']);far=coords(s2['farBand']);assert len(face)==rec['acceptedFace']
def pixels(rows,qualifier):
 out=[]
 for x,y in sorted({(x//4,y//4)for x,y in rows},key=lambda p:(p[1],p[0])):
  hits=[rows.get((4*x+dx,4*y+dy))for dy in (0,2)for dx in (0,2)]
  if any(r is None for r in hits):continue
  val=qualifier(hits)
  if val is not None:out.append([x,y,val])
 return out
faces=pixels(face,lambda h:h[0][2]if len({r[2]for r in h})==1 and all(r[5]>=.7 for r in h)else None)
bands=pixels(center,lambda h:'band'if all(r[2]=='sign-band'for r in h)else None)
returns=pixels(ret,lambda h:'return'if len({r[2]for r in h})==1 else None)
farbands=pixels(far,lambda h:'far-band')
bs={(x,y)for x,y,_ in bands};pairs=collections.defaultdict(list)
for x,y,g in faces:
 near=[(dx*dx+dy*dy,y+dy,x+dx)for dy in range(-10,11)for dx in range(-10,11)if dx*dx+dy*dy<=100 and (x+dx,y+dy)in bs]
 if not near:continue
 _,by,bx=min(near);pairs[str(g)].append([[x,y],[bx,by]])
expected={str(k)for k in rec['qualifiedGlyphCounts']};assert set(pairs)==expected and len(expected)==12 and all(len(v)>=4 for v in pairs.values()) and sum(map(len,pairs.values()))>=64
assert len(returns)>=16 and len(farbands)>=64
all_coords=[p for rows in base.values()for p in rows]+[p for rows in pairs.values()for pair in rows for p in pair]+[r[:2]for r in returns+farbands];assert all(0<=x<960 and 0<=y<540 for x,y in all_coords)
m={'schemaVersion':1,'scope':'frozen actual geometry masks only, before C2 display output; no RGB selected pairs','pins':PINS,'size':[960,540],'origin':'top-left','regions':base,'glyphPairs':dict(sorted(pairs.items(),key=lambda x:int(x[0]))),'returnPixels':[r[:2]for r in returns],'farBandPixels':[r[:2]for r in farbands],'method':'4 source samples (4x/4y offsets 0,2) accepted same glyph and front normal >=.7; band all four center rays sign-band; nearest band within native10px Euclidean, tie y then x; no pixel-colour filtering','counts':{'glyphPairs':{k:len(v)for k,v in pairs.items()},'returns':len(returns),'farBand':len(farbands)}}
(O/'frozen-mask.json').write_text(json.dumps(m,sort_keys=True,separators=(',',':'))+'\n');print(json.dumps(m['counts']),H(O/'frozen-mask.json'))
