"""Freeze physical board interior pixel groups from exact source geometry/camera mask, not image values."""
import json,pathlib,hashlib,struct,numpy as np
P=pathlib.Path;G=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb');H=P('/tmp/atelier-facility-xfx6-cg-actual-v1/receipt.json');M=P('/tmp/atelier-facility-xfx6-cg-actual-v1/owner-mask.npz')
def pin(p,h):
 b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==h;return b
b=pin(G,'0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0');h=json.loads(pin(H,'10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'));pin(M,'eb480dca8b23b38371fbb0812b0321dc39f1bd7dd325dde277e6611f9c266d38');m=np.load(M,allow_pickle=False)
l,t=struct.unpack_from('<II',b,12);j=json.loads(b[20:20+l]);start=20+l+8
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'VEC2':2,'VEC3':3}[a['type']];assert a['componentType']==5126;off=start+v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],n),dtype='<f4',buffer=b,offset=off,strides=(v.get('byteStride',n*4),4)).copy()
n=next(n for n in j['nodes']if n.get('name')=='Shell_Floor');pr=j['meshes'][n['mesh']]['primitives'][0];p=acc(pr['attributes']['POSITION']);uv=acc(pr['attributes']['TEXCOORD_0']);norm=acc(pr['attributes']['NORMAL']);sel=norm[:,1]>.98;X=np.c_[p[sel,0],p[sel,2],np.ones(int(sel.sum()))];coef=np.linalg.lstsq(X,uv[sel],rcond=None)[0];assert np.max(abs(X@coef-uv[sel]))<1e-12
parent=next(x for x in j['nodes']if x.get('name')=='Level_Model_2F_架空__level_ground');assert parent['matrix'][13]==4.2 and n['matrix'][13]==-.08;zWorld=parent['matrix'][13]+n['matrix'][13]+float(p[:,1].max());assert abs(zWorld-4.2)<1e-7
camera=np.asarray(h['preflight']['signature'][0]);R=camera[:3,:3];e=camera[:3,3];ys,xs=np.indices((360,640));local=np.stack([(xs+.5-320)/640*36/24,-(ys+.5-180)/360*20.25/24,-np.ones(xs.shape)],axis=-1);rays=local@R.T;t=(zWorld-e[2])/rays[:,:,2];w=e+rays*t[:,:,None]
# glTF x is Blender x; glTF z is -Blender y; use physical calibrated repeat.
U=(w[:,:,0]/8.4+.5)*(8.4/1.8);Vtop=(w[:,:,1]/10.8+.5)*(10.8/1.8)
rowCoord=Vtop*12;row=np.floor(rowCoord).astype(int);phase=np.mod(row,3);offset=np.choose(phase,[.36,.68,.84]);colCoord=U-offset;col=np.floor(colCoord).astype(int)
# Interior physical setback: 20mm from 150mm row edges, 50mm from 1.8m board joints.
rowDist=np.minimum(rowCoord-row,row+1-rowCoord)*.15;colDist=np.minimum(colCoord-col,col+1-colCoord)*1.8
eligible=m['masks'][0]&(ys>=280)&(t>0)&(rowDist>=.02)&(colDist>=.05)
groups=[]
for i,k in sorted(set(zip(row[eligible],col[eligible]))):
 q=eligible&(row==i)&(col==k);count=int(q.sum())
 if count>=80:groups.append((count,int(i),int(k),q))
groups=sorted(groups,key=lambda q:(-q[0],q[1],q[2]))[:12];assert len(groups)>=8
rows=[];qmask=[]
for count,i,k,q in groups:
 y,x=np.where(q);rows.append({'row':i,'board':k,'pixels':count,'bboxXYXY':[int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1]});qmask.append(q)
out=P('/tmp/atelier-oak-board-tone-source-v1/board-mask.npz');np.savez_compressed(out,boardMasks=np.stack(qmask),eligible=eligible)
res={'terminal':'FROZEN_BOARD_SOURCE_GEOMETRY_PIXEL_GROUPS_ONLY','nativeUvAffineXZ':coef.tolist(),'maxResidual':float(np.max(abs(X@coef-uv[sel]))),'floorTopWorldZ':zWorld,'tileMeters':1.8,'rowWidthMeters':.15,'jointOffsetsTile':[.36,.68,.84],'groups':rows,'maskSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'noImageSelection':True,'wholeVisualAdmission':False}
print(json.dumps(res,indent=2))
