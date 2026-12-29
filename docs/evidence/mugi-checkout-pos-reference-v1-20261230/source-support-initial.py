"""MUGI exact original raw CG and catalog device source geometry, read-only support/visibility."""
from pathlib import Path as P
import json,struct,ast,hashlib,numpy as np,collections
D=P('/tmp/mugi-checkout-pos-reference-v1');R=P('/tmp/mugi-flow-cg/current-cg.glb');N=P('/tmp/mugi-flow/current30.floorplan.json');B=P('/tmp/mugi-bread1-current-audit');REPO=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored');A=REPO/'src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb';CAT=REPO/'assets/catalog/toshibatec-qt300-15-white-max419.json';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(R)=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09' and H(N)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
assert H(A)=='d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c' and H(CAT)=='d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802'
assert H(B/'B.png')=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975' and H(B/'source-owner-masks.npz')=='e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105' and H(B/'receipt.json')=='aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc'
PARSER=P('/tmp/localmart-fos-outer-link-v1/render_industry_source_stills_hibiki.py');assert H(PARSER)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
fns=[q for q in ast.parse(PARSER.read_text()).body if isinstance(q,ast.FunctionDef)and q.name in {'need','bounds','quat','localmat','owner_props','glb_raw'}];ns={'np':np,'json':json,'struct':struct,'EPS':2e-5};exec(compile(ast.Module(body=fns,type_ignores=[]),str(PARSER),'exec'),ns)
rawj,rows,raw,labels,pts=ns['glb_raw'](R.read_bytes());assert len(raw)==102162 and sum(q['lineSegments'] for q in rows.values())==48 # six display-only line refs, 48 segments
devj,devrows,dev,devlab,devpts=ns['glb_raw'](A.read_bytes());assert len(dev)==1020
own='fixture-fictional-bakery-mugi-20261227-cash';native=json.loads(N.read_bytes());target=next(q for q in native['fixtures']if q['id']==own);assert target['assetPresetId']=='storeexpress-61-830-18-1-white-smalltop-open-h1100'and target['rotation']==180
host=[q for q in rows.values()if q['owner']==own];print('host rows',[(q['name'],q['boundsM'],q['triangles'])for q in host])
def data(t,l):
 t=np.asarray(t);return t,np.asarray(l),t.min(1),t.max(1),t[:,1]-t[:,0],t[:,2]-t[:,0]
def hit(o,d,dat,maxd=100):
 t,l,mn,mx,e1,e2=dat;safe=np.where(abs(d)>1e-14,d,1e-14);aa=(mn-o)/safe;bb=(mx-o)/safe;n=np.maximum(np.minimum(aa,bb).max(1),0.);f=np.minimum(np.maximum(aa,bb).min(1),maxd);ii=np.flatnonzero(f>=n-1e-8)
 if not len(ii):return None
 h=np.cross(np.broadcast_to(d,e2[ii].shape),e2[ii]);dd=np.einsum('ij,ij->i',e1[ii],h);ok=abs(dd)>1e-12;iv=np.divide(1.,dd,out=np.zeros_like(dd),where=ok)
 ss=o-t[ii,0];u=np.einsum('ij,ij->i',ss,h)*iv;rr=np.cross(ss,e1[ii]);v=rr@d*iv;dist=np.einsum('ij,ij->i',e2[ii],rr)*iv;ix=np.flatnonzero(ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>=0)&(dist<=maxd))
 if not len(ix):return None
 z=ix[dist[ix].argmin()];return str(l[ii[z]]),float(dist[z])
dat=data(raw,labels)
# Same 61-830-18-1 smalltop POS reference in ATELIER: local center(-150,-100)mm from counter center, FL900mm, staff screen toward native +Y. Exact source candidate hypothesis only.
cx=target['x']+target['width']/2-native['project']['frontage']/2;cy=native['project']['depth']/2-target['y']-target['depth']/2
pos=np.array([cx-.15,cy-.1,.9]);bounds=np.r_[dev.min((0,1)),dev.max((0,1))];print('device raw bounds',bounds,'proposed',pos)
assert np.max(abs(bounds-np.array([-.1795,-.14,0,.1795,.14,.419])))<1e-5
# Full envelope corner and center source rays; no assumed point-only placement.
support=[]
for dx in [-.1795,0,.1795]:
 for dy in [-.14,0,.14]:
  e=pos+np.array([dx,dy,.65]);h=hit(e,np.array([0,0,-1.]),dat,2);assert h and h[0]==own and abs(h[1]-.65)<2e-5,(e,h)
  support.append({'origin':e.tolist(),'owner':h[0],'distance':h[1],'surfaceZ':float(e[2]-h[1])})
# Conservative volume tri AABB overlap above support (exclude coplanar support).
t=dev+pos;bb=np.r_[t.min((0,1)),t.max((0,1))];mask=np.all(np.minimum(raw.max(1),bb[3:])-np.maximum(raw.min(1),bb[:3])>1e-6,axis=1);assert not mask.any(),collections.Counter(labels[mask])
# Actual fixed BREAD1 camera, original actual owner/prop mask; exact pose from prereg.
eye=np.array([1.2-4.8,6.4-12.1,1.62]);aim=np.array([5.2-4.8,6.4-9.1,1.15]);F=aim-eye;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F);tanH=18/24;tanV=tanH*9/16
def project(p):
 v=p-eye;dep=v@F;assert dep.min()>0;return np.column_stack([(1+v@RR/(dep*tanH))*320,(1-v@U/(dep*tanV))*180])
pp=project(t.reshape(-1,3));bpx=np.array([pp.min(0),pp.max(0)]);margin=float(min(bpx[0,0],bpx[0,1],640-bpx[1,0],360-bpx[1,1]));print('projected bounds',bpx,margin)
# Exact-source targeted first-hit at 7x7 screen sample; actual bread CG mask must not overlap device candidate.
m=np.load(B/'source-owner-masks.npz',allow_pickle=False);receipt=json.loads((B/'receipt.json').read_text());names=receipt['sourceMasks']['ownerNames'];nativeOwner=m['nativeOwner'];prop=m['propIndex'];assert nativeOwner.shape==(360,640)
devDat=data(t,['CG_ONLY_MUGI_QT300']*len(t));counts=collections.Counter();w=[]
for py in np.linspace(bpx[0,1]+1,bpx[1,1]-1,7):
 for px in np.linspace(bpx[0,0]+1,bpx[1,0]-1,7):
  if not (0<=px<640 and 0<=py<360):continue
  direction=F+RR*(px*2/640-1)*tanH+U*(1-py*2/360)*tanV;direction/=np.linalg.norm(direction);hitD=hit(eye,direction,devDat);base=hit(eye,direction,dat)
  if hitD is None or (base and hitD[1]>=base[1]-1e-5):continue
  iy=int(py);ix=int(px);before=int(nativeOwner[iy,ix]);bread=int(prop[iy,ix]);counts[base[0]if base else 'none']+=1
  w.append({'pixel':[float(px),float(py)],'sourcePrior':base,'device':hitD,'actualPriorOwnerIndex':before,'actualPriorBreadProp':bread})
print('visible candidate sample',dict(counts),len(w))
res={'terminal':'SOURCE_ONLY_MUGI_QT300_REGISTERED_UNPLACED_REFERENCE','nativeSHA':H(N),'rawCGSHA':H(R),'deviceNearSHA':H(A),'deviceCatalogSHA':H(CAT),'actualBreadImageSHA':H(B/'B.png'),'actualBreadMaskSHA':H(B/'source-owner-masks.npz'),'hostId':own,'hostNativePreset':target['assetPresetId'],'devicePreset':'toshibatec-qt300-15-white-max419','deviceRegisteredButUnplaced':True,'deviceSourceTriangles':1020,'currentSourceTriangles':102162,'deviceWorldTranslationM':pos.tolist(),'deviceWorldAabbM':bb.tolist(),'support9':support,'volumeAabbConflicts':0,'cameraEyeWorldM':eye.tolist(),'cameraAimWorldM':aim.tolist(),'cameraLensMm':24,'projectedBoundsPx':bpx.tolist(),'projectedMarginPx':margin,'sampledSourceVisible':len(w),'sampledSourcePreviousOwners':dict(counts),'actualPriorBreadMaskOverlapSample':sum(q['actualPriorBreadProp']>=0 for q in w),'sourceVisibilityWitnesses':w,'physicalSupportAdmission':False,'nativeMutation':False,'nativePlacementAdmission':False,'priceAdmission':False,'stockContribution':0,'actualBlender':False,'actualRender':False,'wholeQualityAdmission':False,'operationAdmission':False}
(D/'source-support.json').write_text(json.dumps(res,indent=2)+'\n')
