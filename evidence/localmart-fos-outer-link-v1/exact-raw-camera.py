"""Select V3 E5C from conservative camera screen, independently recheck with
selected exact full original raw B GLB triangles plus recreated prior inner204 and same validated outer34.
No Blender or render, no native mutation, no actual route or physical claims.
"""
import os;os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import json,hashlib,sys,struct,collections,ast,math
from pathlib import Path
import numpy as np
D=Path(__file__).resolve().parent;S=Path('/tmp/localmart-fos-outer-module-v1')
sys.path.insert(0,str(S));from geometry import build
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
R=D/'restore/tmp/localmart-fos6-merch-inner-v1-B/receipt.json';G=D/'restore/localmart-fos6-raw-v1/B/offline-diagnostic.glb';L=D/'render_industry_source_stills_hibiki.py'
assert sha(R)=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f'
assert sha(G)=='e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d'
assert sha(L)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
assert sha(S/'static-props-receipt.json')=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'
assert sha(S/'geometry.py')=='c5065daaa26c56f09dfdf71f313394d0091f6b34e7d86fda09e9d24eccaa390f'
# Historical raw parser functions only; no Blender imports/execution.
ast0=ast.parse(L.read_text());names={'need','bounds','quat','localmat','owner_props','glb_raw'}
fns=[q for q in ast0.body if isinstance(q,ast.FunctionDef)and q.name in names];assert len(fns)==len(names)
ns={'np':np,'struct':struct,'json':json,'EPS':2e-5};exec(compile(ast.Module(body=fns,type_ignores=[]),str(L),'exec'),ns)
j,rows,raw,lab,pts=ns['glb_raw'](G.read_bytes());assert len(raw)==99710 and len(rows)==1018
r=json.loads(R.read_bytes());prior=r['merchScope'];pm=json.loads((S/'static-props-receipt.json').read_bytes());module=json.loads((S/'module-static.json').read_bytes());cp=json.loads((D/'outer-camera-screen-v3.json').read_bytes())
assert cp['selected']=='E5C' and cp['terminal'].startswith('PASS_');c=next(x for x in cp['results']if x['id']==cp['selected'])
act={q['node']:q for q in r['import']['nodes']};assert set(act)==set(rows)
max_bound=0.
for k,q in rows.items():
 a=act[k];assert q['owner']==a['owner'] and q['triangles']==a['triangles'] and q['lineSegments']==a['rawLineSegments'];max_bound=max(max_bound,float(np.max(abs(np.asarray(q['boundsM'])-a['actualBoundsM']))))
assert max_bound<2e-5 and sum(v['lineSegments'] for v in rows.values())==48
def world(owner,v):
 rt=pm['sourceRoots'][owner];m=np.asarray(rt['rootMatrixColumnMajor']).reshape(4,4).T;sc=rt['wrapperMatrixColumnMajor'][0];a=np.asarray(v,float);u=np.column_stack((a[...,0]*sc,a[...,2]*sc,-a[...,1]*sc,np.ones(len(a))));b=u@m.T;return b[:,[0,2,1]]*[1,-1,1]
def oldgeo(kind):
 w,d,h=pm['geometryTypes'][kind]['sizeMm']
 if kind=='bottle':
  n=12;v=[(rr*math.cos(2*math.pi*k/n),rr*math.sin(2*math.pi*k/n),zz)for rr,zz in [(35,0),(35,145),(15,h)]for k in range(n)]
  ff=[tuple(reversed(range(n)))]
  for j0 in range(2):
   for k in range(n):ff.append((n*j0+k,n*j0+(k+1)%n,n*(j0+1)+(k+1)%n,n*(j0+1)+k))
  ff.append(tuple(range(2*n,3*n)))
 else:
  top=.8 if kind=='pouch'else 1.;v=[(x,y,z)for z,m in [(0,1.),(h,top)]for x,y in [(-w*m/2,-d*m/2),(w*m/2,-d*m/2),(w*m/2,d*m/2),(-w*m/2,d*m/2)]]
  ff=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 return np.asarray(v)*.001,ff
a0={q['id']:q for q in prior['actualInstanceRows']};oldt=[];oldnames=[]
for p in pm['props']:
 if p['id']not in a0:continue
 assert p['faceContext']=='aisle-inner'
 t=p['template'];v,ff=oldgeo(t['archetype']);v=world(p['fixtureOwnerId'],v+np.asarray(t['centerLocalMm'])*.001);tt=np.array([v[[f[0],f[i],f[i+1]]]for f in ff for i in range(1,len(f)-1)])
 a=a0[p['id']];assert len(tt)==a['actualTriangleCount'] and np.max(abs(np.r_[v.min(0),v.max(0)]-a['actualBoundsM']))<2e-6
 oldt.extend(tt);oldnames.extend([p['id']]*len(tt))
assert len(oldt)==4128 and len(a0)==204
new=[];newnames=[];tier={}
for q in module['matchedPriorStaticTemplateIDs']:
 t=q['template'];v,ff,mm=build(t['archetype'],pm['geometryTypes'][t['archetype']]['sizeMm']);v=world('fx-mart-gondola1-1',np.asarray(v)+np.asarray(t['centerLocalMm'])*.001);tt=np.array([v[[f[0],f[i],f[i+1]]]for f in ff for i in range(1,len(f)-1)])
 new.extend(tt);newnames.extend([q['id']]*len(tt));tier[q['id']]=t['tierFLReferenceMm']
assert len(new)==4968
def data(t,l):
 t=np.asarray(t);return t,np.asarray(l),t.min(1),t.max(1),t[:,1]-t[:,0],t[:,2]-t[:,0]
old=data(np.concatenate((raw, np.asarray(oldt))),list(lab)+oldnames);new=data(new,newnames);rawData=data(raw,lab)
def hit(o,d,dat,maxd=100):
 t,l,mn,mx,e1,e2=dat;safe=np.where(abs(d)>1e-14,d,1e-14);aa=(mn-o)/safe;bb=(mx-o)/safe;n=np.maximum(np.minimum(aa,bb).max(1),0.);f=np.minimum(np.maximum(aa,bb).min(1),maxd);ii=np.flatnonzero(f>=n-1e-8)
 if not len(ii):return None
 h=np.cross(np.broadcast_to(d,e2[ii].shape),e2[ii]);dd=np.einsum('ij,ij->i',e1[ii],h);ok=abs(dd)>1e-12;iv=np.divide(1.,dd,out=np.zeros_like(dd),where=ok)
 s=o-t[ii,0];u=np.einsum('ij,ij->i',s,h)*iv;rr=np.cross(s,e1[ii]);v=rr@d*iv;dist=np.einsum('ij,ij->i',e2[ii],rr)*iv
 ix=np.flatnonzero(ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>=0)&(dist<=maxd))
 if not len(ix):return None
 z=ix[dist[ix].argmin()];return str(l[ii[z]]),float(dist[z])
def camera(eye,aim,lens):
 o=np.asarray(eye,float);a=np.asarray(aim,float);F=a-o;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F);tan=18/lens;tv=tan*9/16
 def direction(u,v):
  d=F+R*u*tan+U*v*tv;return d/np.linalg.norm(d)
 return o,direction
# Frozen 120 evenly spaced prior actual B grid checks to detect source recreation regressions.
oldcam=r['cameraProof'][0];o,dir0=camera(oldcam['eyeWorldM'],oldcam['aimWorldM'],oldcam['lensMm']);par=[];bad=[]
for x,y,owner,dist,ownerB,distB in prior['grid4'][::120]:
 d=dir0((x+.5)*2/640-1,1-(y+.5)*2/360);src=hit(o,d,rawData);b=hit(o,d,old)
 ok=(src is None and owner is None or src is not None and src[0]==owner and abs(src[1]-dist)<2e-5) and (b is None and ownerB is None or b is not None and b[0]==ownerB and abs(b[1]-distB)<2e-5)
 par.append({'pixel':[x,y],'historicalSource':[owner,dist],'recreatedRawSource':src,'historicalB':[ownerB,distB],'recreatedB':b,'pass':bool(ok)})
 if not ok:bad.append(par[-1])
# Preserve any measured failure. Recreated raw is actual source triangle exact, old
# original inner204 geometry rebuilt from original procedure, not Blender actual.
assert len(par)==120
# Selected E5C raw source and new prop first-hit exact math. Render not executed.
o,dir0=camera(c['eyeWorldM'],c['aimWorldM'],c['lensMm']);newcounts=collections.Counter();vis=[];uncertain=[]
for row in c['gridWitnesses']:
 x,y=row['grid'];d=dir0((x+.5)*2/64-1,1-(y+.5)*2/36)
 a=hit(o,d,new)
 assert a and a[0]==row['propId'] and abs(a[1]-row['candidateDistM'])<2e-5
 b=hit(o,d,old,a[1]+2e-5)
 good=b is None
 if good:newcounts[a[0]]+=1
 if row['strictLowerBoundVisible'] and not good:uncertain.append({'grid':[x,y],'conservative':row,'exact':b})
 vis.append({'grid':[x,y],'priorRawAndInnerHitBeforeNew':b,'candidate':a,'newFirstHitStrict':good})
countsByTier=collections.Counter(tier[k]for k in newcounts)
passed=not bad and not uncertain and len(newcounts)>=8 and sum(newcounts.values())>=40 and all(countsByTier[k]>=2 for k in (100,650,1200))
out={'terminal':'PASS_FOS6_E5C_EXACT_RAW_CAMERA_AND_SAME_OUTER_MODULE_SOURCE_PREFLIGHT_ONLY'if passed else'HOLD_FOS6_E5C_EXACT_RAW_CAMERA_SOURCE_PREFLIGHT',
 'sourceRawSha256':sha(G),'sourceHistoricalBReceiptSha256':sha(R),'sourceParserSha256':sha(L),'rawTriangleCount':len(raw),'rawNodeCount':len(rows),'rawNodeBoundsMaxErrorM':max_bound,'rawLineSegmentsNotRendered':48,
 'priorInnerRecreatedTriangles':len(oldt),'priorInnerAabbAndTriangleRowsAll204Exact':True,'priorActualFixedGridCrosscheck120':par,'priorActualFixedGridMismatchCount':len(bad),
 'selectedCamera':{'id':c['id'],'eyeWorldM':c['eyeWorldM'],'aimWorldM':c['aimWorldM'],'lensMm':c['lensMm']},'conservativeLowerBoundGridCandidateRows':len(vis),'oldSourceAndInnerTriangles':len(old[0]),'newSameOuterTriangles':len(new[0]),'newVisiblePropCount':len(newcounts),'newFirstHitSamples':sum(newcounts.values()),'newVisibleDistinctPerTier':dict(countsByTier),'conservativeLowerBoundViolationCount':len(uncertain),'conservativeLowerBoundViolations':uncertain,'exactGridWitnesses':vis,
 'actualNewCameraRendered':False,'actualNewSceneBlenderExecuted':False,'physicalSupportAdmission':False,'actualRouteVerified':False,'nativeMutation':False,'wholeQualityAdmission':False}
p=D/'exact-raw-camera.json';assert not p.exists();p.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(out['terminal'],len(bad),len(uncertain),len(newcounts),sum(newcounts.values()),dict(countsByTier),flush=True)
