"""Independent exact detail contact/source plane readout; old overview HOLD remains. No render."""
from pathlib import Path as P
import json,numpy as np,hashlib
D=P('/tmp/mugi-checkout-pos-reference-v1');s=(D/'new-checkout-focus-raster.py').read_text();s=s[:s.index("m,p,sc,z,dz=run([-3.6")];ns={};exec(compile(s,'<exact raster functions only>','exec'),ns);globals().update(ns)
prev=json.loads((D/'new-checkout-focus-raster.json').read_bytes());assert prev['terminal']=='HOLD_NEW_CHECKOUT_FOCUS_SOURCE_SCREEN' and prev['gates']['cashRetain95']is False and all(prev['v1ActualSourceMaskValidation'][k]==0 for k in prev['v1ActualSourceMaskValidation'])
ref=np.load(D/'new-checkout-focus-raster-masks.npz',allow_pickle=False);m,p,sc,z,dz=run(q['cameraWorld'],q['aimWorld'])
assert np.array_equal(m,ref['sourceOwner']) and np.array_equal(p,ref['device']) and np.array_equal(sc,ref['screen'])
eye=np.asarray(q['cameraWorld']);aim=np.asarray(q['aimWorld']);F=aim-eye;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F)
yy,xx=np.indices((Ht,W));dirs=F[None,None,:]+RR[None,None,:]*((2*(xx+.5)/W-1)*tanH)[...,None]+U[None,None,:]*((1-2*(yy+.5)/Ht)*tanV)[...,None]
def points(inv):return eye[None,None,:]+dirs*np.divide(1,inv,out=np.zeros_like(inv),where=inv>0)[...,None]
src=points(z);devp=points(dz)
x,y,h=[src[:,:,i]for i in range(3)];cash=m==ids[own]
plane=cash&(abs(h-.9)<=2e-5)&(x>=2.2722-2e-5)&(x<=3.4278+2e-5)&(y>=-4.9-2e-5)&(y<=-4.5+2e-5)
remain=plane&~p
front=remain&(y>=-4.9-2e-5)&(y<=-4.84+2e-5)
sideLeft=remain&(x>=2.2722-2e-5)&(x<=2.3705+2e-5)
sideRight=remain&(x>=2.7295-2e-5)&(x<=3.4278+2e-5)
back=remain&(y>=-4.56-2e-5)&(y<=-4.5+2e-5)
# Device actual source lower-world-height boundary, not entire outline. Visible projected plane neighbor in two-pixel Chebyshev radius.
pad=np.pad(remain,2,constant_values=False);near=np.zeros_like(remain)
for dx in range(5):
 for dy in range(5):near|=pad[dy:dy+Ht,dx:dx+W]
low=p&(devp[:,:,2]>=.9-2e-5)&(devp[:,:,2]<=.92+2e-5)
contact=low&near;cy,cx=np.where(contact)
v={'devicePixels':int(p.sum()),'screenPixels':int(sc.sum()),'staffFL900Before':int(plane.sum()),'staffFL900Retained':int(remain.sum()),'staffFrontMarginPixels':int(front.sum()),'staffBackMarginPixels':int(back.sum()),'staffLeftMarginPixels':int(sideLeft.sum()),'staffRightMarginPixels':int(sideRight.sum()),'deviceBase0to20mmPixels':int(low.sum()),'baseDeviceWithin2pxOfVisibleFL900':int(contact.sum()),'contactXSpanPx':int(cx.max()-cx.min()+1)if len(cx)else 0,'contactYSpanPx':int(cy.max()-cy.min()+1)if len(cy)else 0,'cashWholeRetainedPct':100*(1-prev['values']['cashIntercept']/prev['values']['cashBefore']),'floorBackdropInterceptPixels':prev['values']['floorIntercept'],'floorBackdropInterceptPct':prev['blankFloorInterceptPct'],'glazingIntercept':prev['values']['glassIntercept'],'otherOwnerIntercept':prev['values']['otherIntercept'],'oldBreadConservativeRay':prev['values']['breadConservativeRay']}
g={'deviceMin2400':v['devicePixels']>=2400,'screenMin800':v['screenPixels']>=800,'staffMainMin2000':v['staffFL900Retained']>=2000,'staffFrontMin100':v['staffFrontMarginPixels']>=100,'staffOneSideMin100':max(v['staffLeftMarginPixels'],v['staffRightMarginPixels'])>=100,'baseContactMin20':v['baseDeviceWithin2pxOfVisibleFL900']>=20,'baseContactSpan12':v['contactXSpanPx']>=12,'otherOwnersZero':v['glazingIntercept']==v['otherOwnerIntercept']==v['oldBreadConservativeRay']==0,'cameraSourceRouteAndFrame':prev['gates']['cameraAndRouteSource']}
out={'terminal':'PASS_TWO_SHOT_DETAIL_SOURCE_ONLY'if all(g.values())else'HOLD_TWO_SHOT_DETAIL_SOURCE_ONLY','preregSHA':H(D/'TWO-SHOT-DETAIL-PREREG.md'),'unchangedWideActualB':H(OLD/'B.png')if 'OLD'in globals()else H(B/'B.png'),'overviewHoldSHA':H(D/'new-checkout-focus-raster.json'),'referencePoseWorld':[2.55,-4.7,.9],'values':v,'gates':g,'nativeMutation':False,'actualRender':False,'actualBlender':False,'physicalSupportApproval':False,'wholeOverviewAdmission':False,'videoAdmission':False}
(D/'two-shot-detail-source.json').write_text(json.dumps(out,indent=2)+'\n');np.savez_compressed(D/'two-shot-detail-source-masks.npz',device=p,screen=sc,staffPlane=plane,staffPlaneRetained=remain,staffFront=front,staffBack=back,staffLeft=sideLeft,staffRight=sideRight,baseLow=low,projectedContact=contact)
print(json.dumps(out,indent=2))
