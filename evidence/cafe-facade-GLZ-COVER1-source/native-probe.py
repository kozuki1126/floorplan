"""Actual root-only native owner/socket and continuous through-pane ray preflight; no renders."""
import hashlib,json,pathlib,collections,math
import numpy as np
from pathlib import Path
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(P/'static.json')=='c2c8410de0c37ffc09aaf5ab5849ad6e99de2e020be63c198e36ad7eef22b2cd';S=json.loads((P/'static.json').read_text())
def proof(scene,allobj,base,tree,e,direction,out,candidate):
 native=base.digest(allobj);shape=candidate.c.shape(allobj);geo=candidate.geometry(allobj);slots=candidate.layout(allobj)
 assert native=='d7765b433fdf0b9053381f7d6a6401cb9e213ab0c67d87d6cd9f0df904d36b46' and shape=='98e97c441184b1fb30c36bca1c1ccd3cb54d07a7cd0e15e77b1ffb9820c754a7' and tree[3]==201718
 o,m,n,users,source=candidate.select(scene,allobj)
 # Raw identity from actual custom IDs + source mesh and actual world bounding box.
 v=np.array([list(o.matrix_world@x.co)for x in o.data.vertices],dtype=float);lo,hi=v.min(0),v.max(0);R=S['selectedRaw'];assert np.max(abs(lo-np.array(R['worldMin'])))<=.0001 and np.max(abs(hi-np.array(R['worldMax'])))<=.0001
 o.data.calc_loop_triangles();idx=np.array([list(t.vertices)for t in o.data.loop_triangles]);assert idx.shape==(12,3)
 verts,inv=np.unique(np.round(v,6),axis=0,return_inverse=True);tri=inv[idx];edges=collections.Counter(tuple(sorted((int(a),int(b))))for i in tri for a,b in zip(i,np.roll(i,-1)));assert len(verts)==8 and set(edges.values())=={2}
 vv=(v-lo)[idx];volume=float(np.sum(np.einsum('ij,ij->i',vv[:,0],np.cross(vv[:,1],vv[:,2])))/6);assert volume>0 and abs(volume-R['positiveVolumeM3'])<=1e-5
 z=np.load(out/'source-base-masks.npz',allow_pickle=False);q=json.loads((out/'source-base-receipt.json').read_text());assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==x for k,x in q['sourceFieldsSHA'].items())
 owner=S['selectedOwner']['ownerMaterialId'];target=(z['ownerMaterial']==owner)&(z['glass']>0);assert hashlib.sha256(target.astype('u1').tobytes()).hexdigest()==S['selectedPureMaskSHA'] and int(target.sum())==5358
 controls={}
 for row in S['visiblePureGlazing'][1:]:
  a=(z['ownerMaterial']==row['ownerMaterialId'])&(z['glass']>0);assert int(a.sum())==row['pixels'] and not(a&target).any();controls[str(row['ownerMaterialId'])]={'owner':row['owner'],'pixels':int(a.sum()),'maskSHA':hashlib.sha256(a.astype('u1').tobytes()).hexdigest()}
 sy,sx=np.where(target);counts=collections.Counter();behind=collections.Counter();gaps=[];paths=[];cosines=[];rows=[]
 for y,x in zip(sy,sx):
  d=direction((int(x)+.5)/2-.5,(int(y)+.5)/2-.5).normalized();a=tree[0].ray_cast(e,d,100);counts['total']+=1
  if a[2] is None or tree[2][a[2]]!=o.name:counts['firstNotPane']+=1;continue
  counts['firstPane']+=1;b=tree[0].ray_cast(a[0]+d*.0001,d,100)
  if b[2] is None or tree[2][b[2]]!=o.name:counts['secondNotPane']+=1;continue
  counts['secondPane']+=1;gap=abs(float((b[0]-a[0]).dot(a[1])));distance=float((b[0]-a[0]).length);normal=[float(a[1].dot(d)),float(b[1].dot(d)),float(a[1].dot(b[1]))];gaps.append(gap);paths.append(distance);cosines.append(normal)
  if abs(gap-.024)<=.0001:counts['thicknessWithin0p1mm']+=1
  if normal[0]<0 and normal[1]>0 and normal[2]<-.99:counts['oppositeFrontBack']+=1
  c=tree[0].ray_cast(b[0]+d*.0001,d,100)
  if c[2] is None:counts['noThird']+=1;third=None
  else:
   third=tree[2][c[2]]
   if third==o.name:counts['thirdPane']+=1
   else:counts['thirdOther']+=1;behind[(third,tree[1][c[2]])]+=1
  rows.append({'xy':[int(x),int(y)],'firstM':list(a[0]),'secondM':list(b[0]),'normalGapM':gap,'pathM':distance,'normalDots':normal,'thirdOwner':third})
 total=5358;gates={'sourceOwnerSocketsExact':True,'actualRawBoxClosed':True,'allFirstPane':counts['firstPane']==total,'allSecondPane':counts['secondPane']==total,'allOppositeFrontBack':counts['oppositeFrontBack']==total,'allThicknessWithin0p1mm':counts['thicknessWithin0p1mm']==total,'noThirdPane':counts['thirdPane']==0}
 if paths:
  rp=S['analyticalSourceRayVerification']['throughPathLengthMMinMax'];gates['pathRangeMatchesRaw']=abs(min(paths)-rp[0])<=.0001 and abs(max(paths)-rp[1])<=.0001
 else:gates['pathRangeMatchesRaw']=False
 result={'terminal':'HOLD_CAFE_GLZ_NATIVE_RAY_OR_SOCKET'if not all(gates.values())else'CAFE_GLZ_NATIVE_RAYS_PENDING_RESTORE','gates':gates,'sourceFingerprint':native,'sourceShapeSHA':shape,'geometryWithoutSlotsSHA':geo,'sourceSocketProof':source,'actualWorldMin':lo.tolist(),'actualWorldMax':hi.tolist(),'actualClosedVolumeM3':volume,'actualTargetMaskSHA':S['selectedPureMaskSHA'],'controlPaneMasks':controls,'rayCounts':dict(counts),'normalThicknessRangeM':[min(gaps),max(gaps)]if gaps else [],'throughPathRangeM':[min(paths),max(paths)]if paths else [],'normalDotRanges':[[min(x[k]for x in cosines),max(x[k]for x in cosines)]for k in range(3)]if cosines else [],'backgroundRoles':[{'owner':k[0],'sourceRole':k[1],'count':v}for k,v in sorted(behind.items())],'rayRows':rows,'scope':'native straight through-pane geometry, not refracted optical paths or transmitted pixel content, no render or real site claim'}
 dest=out/'native-pane-probe.json';dest.write_text(json.dumps(result,indent=2)+'\n');assert all(gates.values())
 state=candidate.attach(scene,allobj);ev=state[-1];assert base.digest(allobj)!=native and candidate.geometry(allobj)==geo
 candidate.detach(scene,allobj,state);assert base.digest(allobj)==native and candidate.c.shape(allobj)==shape and candidate.geometry(allobj)==geo and candidate.layout(allobj)==slots
 result['candidateEvidence']=ev;gates['isolatedCloneAttachRestoreExact']=True;result['terminal']='PASS_CAFE_GLZ_NATIVE_SOCKET_RAYS_CLONE_RESTORE_ONLY';dest.write_text(json.dumps(result,indent=2)+'\n')
 return result
