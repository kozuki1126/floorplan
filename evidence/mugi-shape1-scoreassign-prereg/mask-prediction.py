"""Independent exact-angle ray projection restricted to existing HDcrop actual target first-hit mask; no Blender."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from full_support_score import candidate
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
root=Path('/tmp/mugi-shape1-HDcrop-actual')
r=json.loads((root/'receipt.json').read_text());g=json.loads((root/'B-mask-gate.json').read_text())
assert g['terminal']=='PASS_HDCROP_B_SOURCE_MASK_FIXED'
assert H(root/'B-owners.bin')==g['ownerSHA'] and H(root/'B-materials.bin')==g['materialSHA'] and H(root/'B-grooves.bin')==g['grooveSHA']
o,m,gro=[np.frombuffer((root/('B-'+k+'.bin')).read_bytes(),np.uint8).reshape(90,168)for k in('owners','materials','grooves')]
t=r['propIds'].index('CG_ONLY_BAKERY_PROP_2_1_1_4')+1;ys,xs=np.where(o==t);assert len(xs)==2974
v,f,old,new,ds,groups=candidate();v=np.array(v)+np.array([-.83,-.905,1.03])
pos=np.array([-.35,-2.85,1.55]);target=np.array([-1.2,-.9,1.18]);fw=target-pos;fw/=np.linalg.norm(fw);right=np.cross(fw,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,fw)
h=2*(xs+760+.5)/1280-1;y=1-2*(ys+420+.5)/720;d=fw[None,:]+right[None,:]*h[:,None]*36/70+up[None,:]*y[:,None]*36/70*9/16
best=np.full(len(d),1e9);ix=np.full(len(d),-1,int)
for j,tri in enumerate(f):
 a,b,c=v[list(tri)];e1=b-a;e2=c-a;p=np.cross(d,e2);det=p@e1;ok=abs(det)>1e-12;inv=np.divide(1,det,out=np.zeros_like(det),where=ok);s=pos-a;u=(p@s)*inv;q=np.cross(s,e1);vv=(d@q)*inv;z=(q@e2)*inv
 hit=ok&(u>=0)&(vv>=0)&(u+vv<=1)&(z>0)&(z<best);best[hit]=z[hit];ix[hit]=j
assert np.all(ix>=0)
oldpix=np.array(old)[ix];newpix=np.array(new)[ix];gp=np.array(groups)[ix];actual=m[ys,xs];mismatch=int(np.count_nonzero(oldpix!=actual))
# The analytical witness must align to the historic actual source projection, without guessing old slot mapping.
assert mismatch==0,mismatch
expected=m.copy();expected[ys,xs]=newpix
support=np.zeros_like(m);support[ys,xs]=gp
assert np.count_nonzero(expected!=m)==615 and np.all(support[(expected==2)&(o==t)]>0)
deep=gro[ys,xs]>0
assert np.all(gp[deep]==gro[ys[deep],xs[deep]])
out={'terminal':'PASS_STATIC_PROJECTED_SCORE_ASSIGNMENT_EXACT_OLD_SOURCE_MASK','priorActualOwnerSHA':g['ownerSHA'],'priorActualMaterialSHA':g['materialSHA'],'targetPixels':len(xs),'oldSlotPredictionMismatch':mismatch,'oldScorePixels':int((oldpix==2).sum()),'newScorePixels':int((newpix==2).sum()),'removedOldPalePixels':int(((oldpix==2)&(newpix==1)).sum()),'addedScorePixels':int(((oldpix==1)&(newpix==2)).sum()),'sameScorePixels':int(((oldpix==2)&(newpix==2)).sum()),'newGroupPixels':[int((gp==i).sum())for i in(1,2)],'deepCorePixels':[int((gro[ys,xs]==i).sum())for i in(1,2)],'scope':'complete positive depression support, deep old core subset exact, static projection restricted to previous actual source rays; not new actual Blender/image'}
out.update({'expectedNewMaterialMapSHA':hashlib.sha256(expected.tobytes()).hexdigest(),'expectedSupportGroupMapSHA':hashlib.sha256(support.tobytes()).hexdigest(),'changedMaterialPixels':int(np.count_nonzero(expected!=m)),'oldDeepCoreSHA':g['grooveSHA'] if 'grooveSHA' in g else H(root/'B-grooves.bin')})
print(json.dumps(out,indent=2))
