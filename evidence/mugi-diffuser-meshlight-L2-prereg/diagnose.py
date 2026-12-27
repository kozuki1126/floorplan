"""Separate L2 prereg geometry-only nearest pure ceiling ROI; no Blender or rendering."""
import json,hashlib,struct
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path('/tmp/mugi-diffuser-meshlight-actual');S=Path('/tmp/mugi-diffuser-meshlight-prereg');G=Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb');OLD=Path('/tmp/mugi-shelf-dressing-HD-actual-NEW/B.png')
assert H(P/'A0-mask-gate.json')=='121b26f9532c3254a169421bec695ee80cd52ae5d718a6a69348af52ac83e69a'and H(P/'receipt.json')=='ba8f3de3d9666af3be7323c6373360bdd23bc585330b2783f06d26d831e704d7'
assert H(G)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'and H(OLD)=='ec930c2fd43e3169079c522198a51bb7e31d2f9ab63c0deb3048c2d1b5f7eb52'
gate=json.loads((P/'A0-mask-gate.json').read_text());r=json.loads((P/'receipt.json').read_text());p=json.loads((S/'roi-prereg.json').read_text())
assert gate['terminal']=='HOLD_MESH_L1_SOURCE_MASK'and gate['gates']=={'emitterPixels':True,'visibleFixtureCount':True,'housingPixels':True,'roomROINoEmitter':False}
for k,v in gate['masksSHA'].items():assert H(P/('A0-'+k+'.bin'))==v
o=np.frombuffer((P/'A0-owners.bin').read_bytes(),dtype='<u2').reshape(360,640);e=np.frombuffer((P/'A0-emitters.bin').read_bytes(),dtype='uint8').reshape(360,640);h=np.frombuffer((P/'A0-housing.bin').read_bytes(),dtype='uint8').reshape(360,640)
name='Ceiling_主天井_架空意匠参考_FL2940_';i=r['ownerLabels'].index(name)+1;assert i==80
with G.open('rb')as f:f.read(12);n,t=struct.unpack('<II',f.read(8));j=json.loads(f.read(n))
ceiling=j['nodes'][849];assert ceiling['name']==name and ceiling['extras']['selectableType']=='ceiling'and ceiling['extras']['selectableId']=='ceiling-fictional-bakery-mugi-reference-v1'and ceiling['mesh']==826
old=p['flatROIs']['ceiling'];assert old==[273,17,366,47];w=old[2]-old[0];ht=old[3]-old[1]
def roi(a,b):x,y,X,Y=b;return a[y:Y,x:X]
# Geometry-only, same width/height; search top region y=2…42; 2px entire surrounding owner margin.
candidates=[]
for y in range(2,43):
 for x in range(2,640-w-2):
  if np.all(o[y-2:y+ht+2,x-2:x+w+2]==i):candidates.append((abs(x-old[0])+abs(y-old[1]),abs(y-old[1]),x,y))
d=min(candidates);new=[d[2],d[3],d[2]+w,d[3]+ht];assert new==[273,30,366,60] and d[0]==13
allroi={**p['flatROIs'],**p['edgeROIs'],'glass':p['glassROI']}
counts={k:{'rect':b,'emitter':int((roi(e,b)>0).sum()),'housing':int((roi(h,b)>0).sum())}for k,b in allroi.items()}
assert counts['ceiling']['emitter']==279 and counts['ceiling']['housing']==558 and all(v['emitter']==v['housing']==0 for k,v in counts.items()if k!='ceiling')
assert not roi(e|h,new).any()and np.all(roi(o,new)==i)
# Historical raw values calculated only AFTER deterministic geometry selection; never used in selection.
a=np.asarray(Image.open(OLD).convert('RGB')).astype(float)@np.array([.2126,.7152,.0722])
def flat(z):
 hp=z[1:-1,1:-1]-(z[1:-1,:-2]+z[1:-1,2:]+z[:-2,1:-1]+z[2:,1:-1])/4
 return {'mean':float(z.mean()),'mad':float(np.median(abs(hp-np.median(hp)))),'fractionAbove250':float((z>250).mean())}
out={'terminal':'PASS_L2_STATIC_PHYSICALLY_DISJOINT_CEILING_ROI_ONLY','originalHOLDReceiptSHA':H(P/'A0-mask-gate.json'),'originalReceiptSHA':H(P/'receipt.json'),'sourceMasksSHA':gate['masksSHA'],'oldROIOverlap':counts,'oldMixedPixels':837,'oldMixedFraction':837/(w*ht),'ceilingRawNode':849,'ceilingRawMesh':826,'ceilingSourceId':ceiling['extras']['selectableId'],'ceilingOwnerLabel':i,'ceilingOwnerName':name,'newCeilingROI':new,'nativeOwnerCount':w*ht,'marginOutsideROI':2,'allMarginOwnerCount':(w+4)*(ht+4),'newFixtureOverlap':0,'selection':'same 93x30 rectangle; room upper y2–42, minimum Manhattan distance to original top-left, tie |dy| then x then y; all owner native ceiling in ROI+2px border. No pixel color selection.','oldMixedHistoricalStats':flat(roi(a,old)),'newPureHistoricalStats':flat(roi(a,new)),'scope':'separate prereg new experiment; old mixed ROI HOLD unchanged; old mixed stats unscored diagnostic'}
print(json.dumps(out,indent=2))
