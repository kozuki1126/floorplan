import json,hashlib,numpy as np
from PIL import Image,ImageDraw
from pathlib import Path as P
S=P('/tmp/east34-entry-source-v1');D=P('/tmp/cafe-tabletop-context-v1');N=P('/tmp/cafe-asset-lane/east34.floorplan.json')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(N)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c' and H(S/'camera-math.json')=='c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a' and H(S/'actual-static-v1/anchor-masks.npz')=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb' and H(D/'fictional-tabletop-recipe.json')=='08d0c77383d8dcd6d9d054c28a183628cce491eabc6d6f9490922cf9e7ec16f4'
doc=json.loads(N.read_bytes());rec=json.loads((D/'fictional-tabletop-recipe.json').read_bytes());p=json.loads((S/'camera-math.json').read_bytes())['frames'][14];assert p['shotId']=='inside-arrival'
eye=np.asarray(p['blenderEyeM']);F=np.asarray(p['blenderForward']);U=np.asarray(p['blenderUp']);R=np.cross(F,U);tanH=18/22;tanV=10.125/22
m=np.load(S/'actual-static-v1/anchor-masks.npz',allow_pickle=False);owner=m['owner14'];names=m['ownerNames'].tolist()
rows=[]
for source in doc['fixtures']:
 if source['id']!='fixture-fictional-cafe-morning-light-seat0-t':continue
 for dy in (-.15,-.075,0,.075,.15):
  f=dict(source);f['y']=source['y']-dy
  # Source-only offset candidates, not changing native fixture. Full envelope supported plan footprint only, no depth claim.
  assert f['assetPresetId']=='ikea-sandsberg-09420394-black'and f['rotation']==0 and (f['width'],f['depth'],f['height'])==(1.1,.67,.75)
  center=np.array([f['x']+.55-4.5,5.75-f['y']-.335,.75]);base=center+[-.13,0,0];proj=[];union=np.zeros((360,640),bool);outside=False;allv=[]
  for part in rec['props']:
   v=np.asarray(part['verticesLocalM'])+base-eye;depth=v@F;assert np.all(depth>.05);xy=np.column_stack(((1+v@R/(depth*tanH))*320,(1-v@U/(depth*tanV))*180));allv.extend(xy.tolist());can=Image.new('1',(640,360),0);draw=ImageDraw.Draw(can)
   for face in part['faces']:draw.polygon([tuple(xy[j])for j in face],fill=1)
   a=np.asarray(can,dtype=bool);union|=a;host=owner==names.index(f['id']);proj.append({'name':part['name'],'upperBoundProjectedPixels':int(a.sum()),'projectedPixelsOnPriorHostOwner':int((a&host).sum())})
  bb=np.array(allv);lo=bb.min(0);hi=bb.max(0);margin=float(min(lo[0],lo[1],640-hi[0],360-hi[1]));host=owner==names.index(f['id'])
  rows.append({'table':f['id'],'offsetYfromPriorM':dy,'baseBlenderM':base.tolist(),'actualPriorHostMaskPixels':int(host.sum()),'projectedUnionPixelsUpperBound':int(union.sum()),'projectedUnionOnPriorHostOwner':int((union&host).sum()),'projectedUnionOnNonHost':int((union&~host).sum()),'projectionBoundsPx':[lo.tolist(),hi.tolist()],'marginPx':margin,'byProp':proj,'scope':'2D upper-bound silhouette only; depth/actual nearest, actual support, occlusion and visual signal not yet qualified'})
print(json.dumps(rows,ensure_ascii=False,indent=2))
