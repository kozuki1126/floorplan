import numpy as np,json,collections,struct,hashlib,pathlib
from PIL import Image
P=pathlib.Path;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();p=P('/tmp/localmart-XFX12-S128-V2-actual');g=P('/tmp/offline-cg-result-localmart-ceil1-b-v3/worker/offline-diagnostic.glb');old=P('/tmp/localmart-xfx12-reference-light-actual/B-12-reference-lights.png')
m=json.loads((p/'source-mask-receipt.json').read_text());assert m['terminal']=='HOLD_S128_V2_SOURCE_MASKS' and [k for k,v in m['gates'].items()if not v]==['edge-floor'];assert h(p/'source-masks.npz')==m['sourceFieldSHA'];z=np.load(p/'source-masks.npz');a=z['owner'];xyz=z['positions'];mat=m['materials'];floor={i for i,x in enumerate(mat)if x['object']=='Shell_Floor'};assert len(floor)==1
b=g.read_bytes();assert h(g)=='474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283';j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]]);pa={k:i for i,n in enumerate(j['nodes'])for k in n.get('children',[])}
source={}
for i,n in enumerate(j['nodes']):
 if n.get('name')=='Batch_body' and str(n.get('extras',{}).get('selectableId','')).startswith('fx-mart-chilled'):
  sid=n['extras']['selectableId'];source[sid]={'node':i,'mesh':n['mesh'],'materialIds':[q['material']for q in j['meshes'][n['mesh']]['primitives']]}
assert len(source)==6
ch={i:x['object']for i,x in enumerate(mat)if x['object']in ['Batch_body','Batch_body.001','Batch_body.002','Batch_body.003','Batch_body.004']};assert len(ch)==5
assert h(old)=='0801183b8fd15ab561323ae0f9847bbf918c75e394d45d216c3648965d5d3abf';lum=np.asarray(Image.open(old))@np.array([.2126,.7152,.0722]);d=collections.defaultdict(list)
for y in range(3,356):
 for x in range(3,636):
  i,jj=int(a[y,x]),int(a[y+1,x])
  if i not in ch or jj not in floor:continue
  if any(a[y+k,x]!=i for k in [-3,-2,-1,0])or any(a[y+k,x]!=jj for k in [1,2,3,4]):continue
  if abs(xyz[y+1,x,2])>.0001 or not(0<=xyz[y,x,2]<=.1):continue
  d[ch[i]].append((x,y,float(lum[y+3,x]-lum[y-2,x]),float(xyz[y,x,2]),float(xyz[y+1,x,2])))
E=z['edge-floor'];orig=[{'xy':[int(x),int(y)],'direction':[int(dx),int(dy)],'owners':[mat[a[y,x]]['object'],mat[a[y+dy,x+dx]]['object']]}for x,y,dx,dy in E]
rec={'terminal':'SOURCE_ONLY_V3_PROJECTED_CHILLED_BASE_FLOOR_INTERFACE_SUPPORTED','scope':'new physical edge family, source-only diagnosis from existing no-render V2 field; not wall-floor, actual contact, support/installation or optical output; old HOLD remains','sourceMaskSHA':m['sourceFieldSHA'],'sourceMaskReceiptSHA':h(p/'source-mask-receipt.json'),'oldFloorWall12':orig,'rawChilledSource':source,'newFamily':{k:{'count':len(v),'historicalSignedMedianDN':float(np.median([q[2]for q in v])),'points':v}for k,v in d.items()},'total':sum(map(len,d.values()))};assert rec['total']==151 and all(len(v)>=20 for v in d.values())
(P(__file__).parent/'diagnosis.json').write_text(json.dumps(rec,indent=2)+'\n')
