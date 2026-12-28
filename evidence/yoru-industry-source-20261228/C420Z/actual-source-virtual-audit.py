"""Read-only C420Z practical geometric margin diagnostic on two exact actual raw sources."""
import pathlib,sys,json,hashlib,importlib.util,numpy as np
P=pathlib.Path;sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
V=P('/tmp/n180-current-raw.py');assert sha(V)=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d';spec=importlib.util.spec_from_file_location('raw',V);h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
TARGET={'fixture-fictional-ramen-yoru-stool'+str(i)for i in range(5)}
PINS=[('B1_legacy_A0','207ce83f32e6387bf7673358997844918133181e46243b7b72a9d071b4b245a1',420,130524,964),('C320Z_actual_B','e6622e994dada6326df052602d25429c4ff18eddb66d11fbb9294f2484ee96ae',100,128772,967)]
def inspect(raw,entry,plan):
 label,pin,delta,wantTris,wantNodes=entry;assert sha(raw)==pin
 j,b=h.read(raw);W=list(h.walk(j,h.scene_roots(j)));assert len(W)==wantNodes
 roots={i:n['extras']['selectableId']for i,n,m,p in W if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'};assert len(roots)==24 and TARGET.issubset(roots.values())
 S={}
 for key,s in plan['sweeps'].items():
  x,y,X,Y=s['sweptAabbMm'];S[key]=(np.array([x,y,.1]),np.array([X,Y,1800]))
 near={k:float('inf')for k in S};hits={k:[]for k in S};lines=[];total=0;virtual={k:0 for k in sorted(TARGET)}
 for i,n,m,p in W:
  if 'mesh'not in n:continue
  owner=next((roots[k]for k in reversed(p+(i,))if k in roots),None)or n.get('extras',{}).get('selectableId')or n.get('name')or str(i)
  for q in j['meshes'][n['mesh']]['primitives']:
   mode=q.get('mode',4)
   if mode!=4:
    mat=j['materials'][q['material']];assert label=='C320Z_actual_B' and mode==1 and(i,q['material'])in((744,178),(746,180),(749,182))and tuple(p)==(0,1,742)and mat.get('extras',{}).get('gltfCompatibilitySourceMaterialType')=='LineBasicMaterial'and 'KHR_materials_unlit'in mat.get('extensions',{})
    lines.append({'node':i,'material':q['material'],'mode':mode,'count':j['accessors'][q.get('indices',q['attributes']['POSITION'])]['count']});continue
   pp=h.trans(h.accessor(j,b,q['attributes']['POSITION']).astype(float),m);ix=h.accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(pp));assert len(ix)%3==0
   xyz=pp[ix].reshape(-1,3,3)[:,:,[0,2,1]]*1000+np.array([4000,5750,0]);total+=len(xyz)
   if owner in TARGET:xyz[:,:,1]+=delta;virtual[owner]+=len(xyz)
   mn=xyz.min(1);mx=xyz.max(1)
   for key,(lo,hi)in S.items():
    mask=np.all((mx>=lo)&(mn<=hi),axis=1);cnt=int(mask.sum())
    if cnt:hits[key].append({'node':i,'owner':owner,'triangleAabbCandidates':cnt})
    active=(mx[:,2]>=lo[2])&(mn[:,2]<=hi[2])
    if active.any():
     d=np.maximum(np.maximum(lo[:2]-mx[active,:2],mn[active,:2]-hi[:2]),0.)
     near[key]=min(near[key],float(np.linalg.norm(d,axis=1).min()))
 assert total==wantTris and set(virtual.values())=={1864};assert len(lines)==(3 if label=='C320Z_actual_B'else 0)and sum(q['count']for q in lines)==(72 if lines else 0)
 x,y,X,Y=plan['counterExternalPlanMm'];clo=np.array([x,y,0.]);chi=np.array([X,Y,900.]);out={}
 for k,(lo,hi)in S.items():
  c=float(np.linalg.norm(np.maximum(np.maximum(lo[:2]-chi[:2],clo[:2]-hi[:2]),0)))
  assert not bool(np.all(chi>=lo)&np.all(clo<=hi)) and not hits[k] and min(c,near[k])>=50.0,(label,k,c,near[k],hits[k])
  out[k]={'inclusiveTriangleAabbCandidates':hits[k],'nearestActualTriangleAabbHorizontalMm':near[k],'externalCounterAabbMarginMm':c,'minOfTwoMm':min(c,near[k])}
 return {'source':label,'actualRawSHA256':pin,'sourceActualTriangles':total,'virtualFiveStoolDeltaYmm':delta,'virtualTriangleCountByStool':virtual,'exactDisplayLines':lines,'sweeps':out}
def main(A,B,planPath,prior):
 assert sha(planPath)=='c91b54eb05170cf5c9c3f03ed9405a6d1c13aa3af625979f4a037b30be965748'
 assert sha(prior)=='ef7c775df0cc1256f1dd2a82b34654b22f42d8ae7dd472a47c330ad85b6d4440'
 p=json.loads(planPath.read_text());r=json.loads(prior.read_text());assert p['terminal']=='PASS_STATIC_C420Z_PRIVATE_GEOMETRY_OPTION_ONLY'and p['candidateSHA256']=='45160f490863fa2a59cccd10b03d27559576cd4dcaa22fac3c3589956fb0b0e8'and r['terminal']=='PASS_ACTUAL_C320Z_NATIVE_CG_RAW_FIVE_STOOL_TRANSLATIONS_ONLY'and r['rawSha'][1]==PINS[1][1]
 q=[inspect(path,entry,p['plan'])for path,entry in zip((A,B),PINS)]
 out={'terminal':'PASS_ACTUAL_SOURCE_VIRTUAL_C420Z_50MM_GEOMETRIC_MARGIN_ONLY','sourcePlanSHA256':sha(planPath),'sourceC320ZActualReceiptSHA256':sha(prior),'actualSourceArms':q,'C420ZNativeActualProduced':False,'externalCounterNativePlaced':False,'additionalVirtualMarginTargetMm':50,'scope':'Actual raw source + virtual chair shifts and external concept AABB only, not actual C420Z native/GLB, real person access, door opening, loads, stock, operation, installation, or safety.'}
 print(json.dumps(out,ensure_ascii=False,indent=2))
if __name__=='__main__':
 a=sys.argv[1:];assert len(a)==4;main(*map(P,a))
