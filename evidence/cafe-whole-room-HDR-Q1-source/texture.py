"""Independent CPython source-image projected contrast pairs; no rendered pixel input."""
import numpy as np,json,hashlib,pathlib,struct,io,sys
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();out=P(sys.argv[1]);p=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb')
assert H(p.read_bytes())=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
with p.open('rb')as f:
 f.read(12);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));raw=f.read(n)
mat=j['materials'][0];fac=np.array(mat['pbrMetallicRoughness']['baseColorFactor'][:3]);t=mat['pbrMetallicRoughness']['baseColorTexture'];assert t['extensions']['KHR_texture_transform']['scale']==[5,6.388888888888888]
i=j['images'][j['textures'][t['index']]['source']];v=j['bufferViews'][i['bufferView']];b=raw[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];assert H(b)=='321f3e2f10ac160b3ae4b96dad1b662dffd138fd8fb45725d3e96bfea35ed23f'
a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB'))/255.;a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)*fac;a=a@np.array([.2126,.7152,.0722])
q=json.loads((out/'source-base-receipt.json').read_text());z=np.load(out/'source-base-masks.npz',allow_pickle=False);assert all(H(z[k].tobytes())==v for k,v in q['sourceFieldsSHA'].items())
xy=z['floorXY'].astype(float);m=(z['role-floor']>0)&(xy[:,:,0]>0)&(xy[:,:,1]>0);plane=z['plane'];u=xy[:,:,0]/1.8*512-.5;v=xy[:,:,1]/1.8*512-.5;ix=np.floor(u).astype(int);iy=np.floor(v).astype(int);tx=u-ix;ty=v-iy
val=(1-ty)*((1-tx)*a[iy%512,ix%512]+tx*a[iy%512,(ix+1)%512])+ty*((1-tx)*a[(iy+1)%512,ix%512]+tx*a[(iy+1)%512,(ix+1)%512])
pairs=[];diffs=[]
# Fixed two-pixel neighboring source points on same material and physical plane, max60mm local separation, >=.015 source linear luma difference.
for dy,dx in ((0,2),(2,0)):
 yy,xx=np.mgrid[3:717,3:1277];y2=yy+dy;x2=xx+dx;dv=val[y2,x2]-val[yy,xx]
 sel=m[yy,xx]&m[y2,x2]&(plane[yy,xx]==plane[y2,x2])&(np.linalg.norm(xy[y2,x2]-xy[yy,xx],axis=2)<=.06)&(abs(dv)>=.015)
 y,x=yy[sel],xx[sel];b,c=y2[sel],x2[sel];sg=dv[sel]>0
 pairs.append(np.stack([np.stack((np.where(sg,b,y),np.where(sg,c,x)),1),np.stack((np.where(sg,y,b),np.where(sg,x,c)),1)],1));diffs.append(abs(dv[sel]))
pairs=np.concatenate(pairs);diff=np.concatenate(diffs);idx=np.linspace(0,len(pairs)-1,min(4096,len(pairs)),dtype=int)if len(pairs) else np.array([],int);a=pairs[idx].astype('<i2');dd=diff[idx]
np.save(out/'source-texture-pairs.npy',a,allow_pickle=False);ok=len(a)>=400
res={'terminal':'PASS_Q1_FROZEN_SOURCE_TEXTURE_PAIRS'if ok else'HOLD_Q1_SOURCE_VISIBLE_TEXTURE_SUPPORT','pairs':len(a),'minRequired':400,'sourceTextureSHA':'321f3e2f10ac160b3ae4b96dad1b662dffd138fd8fb45725d3e96bfea35ed23f','pairsSHA':H((out/'source-texture-pairs.npy').read_bytes()),'sourceLinearDifferenceMin':float(dd.min())if len(dd)else None,'sourceLinearDifferenceMedian':float(np.median(dd))if len(dd)else None,'scope':'native floor source projected texture local groups, no candidate pixels'}
(out/'source-texture-receipt.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if ok else 2)
