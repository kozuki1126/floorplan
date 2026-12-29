"""Exact supplied anonymous jacket triangle source + actual W1 high-crop owner mask; no Blender/render."""
from pathlib import Path as P
import hashlib,json,numpy as np
D=P('/tmp/atelier-w1-jacket-drape-normal-v1');R=P('/tmp/atelier-right2-rich-v1/mesh-recipe.json');W=P('/tmp/atelier-right2-successor-v1/plan.json');A=P('/tmp/atelier-w1-frame0-hires192-crop-v1-actual')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();raw=R.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='a2a47f730c0257b397bfa59abdcea2bd1d176a3c'
assert H(A/'hires-crop-owner.npy')=='767623da348d19366c3bd93704aa0ecad5dd5c1185b07e58140066401afaa17e' and H(A/'B-hires.png')=='12dd8f589d2c24b8bbbd7ec784e3fcf92f3b45887c0e9d364435193249212544'
data=json.loads(raw);o=next(q for q in data['objects']if q['name']=='CG_ONLY_ATELIER_RIGHT2_JACKET_cloth');v=np.asarray(o['verticesM']);f=np.asarray(o['triangles']);assert len(v)==370 and len(f)==736
owner=np.load(A/'hires-crop-owner.npy',allow_pickle=False);z=np.load(A/'successor-owners.npz',allow_pickle=False);roles=z['roles'].tolist();target=owner==roles.index(o['name'])+1;assert target.shape==(270,160) and target.sum()==5609
cam=json.loads(W.read_text())['wide']['frames'][0];e=np.asarray(cam['position']);F=np.asarray(cam['aim'])-e;F/=np.linalg.norm(F);Rr=np.cross(F,[0,0,1]);Rr/=np.linalg.norm(Rr);U=np.cross(Rr,F);depth=(v-e)@F;assert depth.min()>0
pr=np.column_stack([((v-e)@Rr/(depth*36/(2*cam['lens']))+1)*640-1080,(1-(v-e)@U/(depth*20.25/(2*cam['lens'])))*360-360])
inv=np.zeros(target.shape);xyz=np.zeros((*target.shape,3));normal=np.zeros_like(xyz)
for face in f:
 p=pr[face];lo=np.maximum(np.floor(p.min(0)).astype(int),0);hi=np.minimum(np.ceil(p.max(0)).astype(int),[160,270])
 if np.any(hi<=lo):continue
 xx,yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);u=p[1]-p[0];w=p[2]-p[0];det=u[0]*w[1]-u[1]*w[0]
 if abs(det)<1e-12:continue
 dx=xx-p[0,0];dy=yy-p[0,1];a=(dx*w[1]-dy*w[0])/det;b=(u[0]*dy-u[1]*dx)/det;c=1-a-b;ok=(a>=-1e-12)&(b>=-1e-12)&(c>=-1e-12);coef=np.stack([c,a,b],axis=-1)/depth[face];iv=coef.sum(-1);view=inv[lo[1]:hi[1],lo[0]:hi[0]];win=ok&(iv>view)
 if not np.any(win):continue
 xx3=coef@v[face]/np.where(abs(iv)>1e-12,iv,1)[...,None];n=np.cross(v[face[1]]-v[face[0]],v[face[2]]-v[face[0]]);n/=np.linalg.norm(n)
 view[win]=iv[win];xyz[lo[1]:hi[1],lo[0]:hi[0]][win]=xx3[win];normal[lo[1]:hi[1],lo[0]:hi[0]][win]=n
matched=target&(inv>0);assert matched.sum()==target.sum(),'actual crop jacket owner all exact source triangles'
# Bump-only anonymous drape field. World Y/Z anchored to exact measured source cloth (metres).
# Height is dimensionless: W(y,z)*sum(a_i sin(k_i*y + drift_i*z)). Bump Distance=0.0025m Strength=.8.
P0={'YcenterM':-.735,'YHalfM':.22,'ZBottomM':4.73,'ZSpanM':.56,'terms':[{'weight':.58,'wavelengthM':.095,'driftRadPerM':2.6},{'weight':.28,'wavelengthM':.055,'driftRadPerM':-1.4},{'weight':.14,'wavelengthM':.16,'driftRadPerM':5.0}],'distanceM':.0025,'strength':.8}
def field(y,z):
 u=(y-P0['YcenterM'])/P0['YHalfM'];t=np.clip((z-P0['ZBottomM'])/P0['ZSpanM'],0,1);uw=np.maximum(0,1-u*u);w=uw**2*np.sin(np.pi*t)**2
 s=np.zeros_like(y)
 for q in P0['terms']:s+=q['weight']*np.sin(2*np.pi*(y-P0['YcenterM'])/q['wavelengthM']+q['driftRadPerM']*(z-P0['ZBottomM']))
 return w*s,w
p=xyz[matched];n=normal[matched];y=p[:,1];z0=p[:,2];height,w=field(y,z0);eps=1e-5;dy=(field(y+eps,z0)[0]-field(y-eps,z0)[0])/(2*eps);dz=(field(y,z0+eps)[0]-field(y,z0-eps)[0])/(2*eps);grad=np.column_stack([np.zeros_like(dy),dy,dz]);tangent=grad-n*np.einsum('ij,ij->i',grad,n)[:,None];angle=np.degrees(np.arctan(P0['distanceM']*P0['strength']*np.linalg.norm(tangent,axis=1)))
focus=(w>=.30)&(angle>=2.0);quiet=(w<=.05)|(angle<=.35)
maskFocus=np.zeros_like(target);maskQuiet=maskFocus.copy();maskFocus[matched]=focus;maskQuiet[matched]=quiet
co=owner==roles.index('CG_ONLY_ATELIER_RIGHT2_COAT_cloth')+1
print("analytic counts",int(focus.sum()),int(quiet.sum()),float(angle.max()),float(np.median(angle)),float(np.quantile(angle,.95)));assert int(focus.sum())>=1000 and int(quiet.sum())>=500 and float(angle.max())<=12 and not np.any(maskFocus&co)
np.savez_compressed(D/'analytic-masks.npz',focus=maskFocus,quiet=maskQuiet,coat=co,jacket=target,nominalAngleDeg=np.where(matched,np.nan,0)) # replace angle array with per-pixel values in next explicit write
angles=np.zeros(target.shape,float);angles[matched]=angle;np.savez_compressed(D/'analytic-masks.npz',focus=maskFocus,quiet=maskQuiet,coat=co,jacket=target,nominalAngleDeg=angles)
out={'terminal':'PASS_SOURCE_ANALYTIC_JACKET_DRAPE_ONLY','sourceMeshSHA':H(R),'sourcePlanSHA':H(W),'actualOwnerMaskSHA':H(A/'hires-crop-owner.npy'),'currentActualBImageSHA':H(A/'B-hires.png'),'sourceTriangleCount':71516,'targetObject':o['name'],'targetClothTriangles':736,'existingBaseMaterial':o['material'],'field':P0,'sourceOwnerMatchedPixels':int(matched.sum()),'focusPixels':int(focus.sum()),'quietPixels':int(quiet.sum()),'coatControlPixels':int(co.sum()),'nominalNormalAngleDeg':{'min':float(angle.min()),'median':float(np.median(angle)),'p95':float(np.quantile(angle,.95)),'max':float(angle.max())},'heightNominalMinMaxM':[float(height.min()*P0['distanceM']),float(height.max()*P0['distanceM'])],'maskSHA':H(D/'analytic-masks.npz'),'geometryMutation':False,'sourceMaterialBaseColorMutation':False,'actualBlender':False,'actualRender':False,'nativeMutation':False,'stockContribution':0,'priceContribution':0,'wholeQualityAdmission':False,'physicalSupportAdmission':False}
(D/'analytic-receipt.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
