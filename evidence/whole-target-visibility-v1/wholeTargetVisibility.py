#!/usr/bin/env python3
"""Reusable static whole-target silhouette/transmission-free visibility sampling.

Reports deterministic ray-sampled geometric occlusion, never visual/physical/render admission.
Inputs must be predeclared and independently pinned; no camera generation or sweep.
"""
import argparse,collections,hashlib,importlib.util,json,math,pathlib,sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
BASE='c96249ee5b81a4e2db1f46a0b1bee35d669bbd0df2b8275cfe747643c3e9030b'
GRID=(160,90)
EPS_M=1e-5
def H(b):return hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def read(p,h):
 need(p.is_file() and not p.is_symlink(),'regular '+str(p));b=p.read_bytes();need(H(b)==h,'SHA '+str(p));return b
def pairs(x):
 d={}
 for k,v in x:
  need(k not in d,'duplicate JSON key '+k);d[k]=v
 return d
def obj(b):return json.loads(b,object_pairs_hook=pairs,parse_constant=lambda x:(_ for _ in ()).throw(ValueError('invalid JSON constant '+x)))
def exact(d,keys,m):need(isinstance(d,dict)and set(d)==set(keys.split()),m)
def sha(x):return isinstance(x,str)and len(x)==64 and all(c in '0123456789abcdef'for c in x)
def num(x):return type(x)in (float,int) and math.isfinite(x)
def vec(x):need(isinstance(x,list)and len(x)==3 and all(num(v)for v in x),'finite vector');return Vector(x)
def module(p):
 read(p,BASE);s=importlib.util.spec_from_file_location('verified_bvh_geometry_roles',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def convex(points):
 p=sorted(set(points))
 if len(p)<3:return p
 def turn(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 l=[];u=[]
 for q in p:
  while len(l)>=2 and turn(l[-2],l[-1],q)<=0:l.pop()
  l.append(q)
 for q in reversed(p):
  while len(u)>=2 and turn(u[-2],u[-1],q)<=0:u.pop()
  u.append(q)
 return l[:-1]+u[:-1]
def area(p):return abs(sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p))))/2 if len(p)>=3 else 0.
def clip(poly,k,b,greater):
 res=[]
 if not poly:return res
 def inside(x):return x[k]>=b if greater else x[k]<=b
 a=poly[-1]
 for c in poly:
  if inside(c)!=inside(a):
   t=(b-a[k])/(c[k]-a[k]);res.append(tuple(a[j]+t*(c[j]-a[j])for j in (0,1)))
  if inside(c):res.append(c)
  a=c
 return res
def parse(m):
 exact(m,'schemaVersion scope rawSha nativeSha importedFingerprint expectedTriangles expectedMeshes cameras sourceEvidence rendererAdmission videoAdmission packageAdmission','manifest keys')
 need(m['schemaVersion']==1 and m['scope']=='static-whole-target-visibility-mask-only','scope')
 need(all(sha(m[k])for k in ('rawSha','nativeSha','importedFingerprint'))and type(m['expectedTriangles'])is int and 0<m['expectedTriangles']<=2000000 and type(m['expectedMeshes'])is int and 0<m['expectedMeshes']<=20000,'source budget')
 need(m['rendererAdmission']is False and m['videoAdmission']is False and m['packageAdmission']is False,'admission')
 need(isinstance(m['sourceEvidence'],list)and 1<=len(m['sourceEvidence'])<=16,'source evidence pins')
 ids=set()
 for e in m['sourceEvidence']:
  exact(e,'id sha256','evidence keys');need(isinstance(e['id'],str)and e['id']not in ids and sha(e['sha256']),'evidence identity');ids.add(e['id'])
 need(isinstance(m['cameras'],list)and 1<=len(m['cameras'])<=12,'camera budget')
 cids=set()
 for c in m['cameras']:
  exact(c,'id targetSourceId eyeBlenderM targetBlenderM lensMm sensorWidthMm aspect nearClipM farClipM evidenceIds','camera keys')
  need(isinstance(c['id'],str)and c['id']not in cids and isinstance(c['targetSourceId'],str)and c['targetSourceId'],'camera identity');cids.add(c['id'])
  eye=vec(c['eyeBlenderM']);t=vec(c['targetBlenderM']);need((t-eye).length>.1 and abs((t-eye).normalized().z)<.999,'camera orientation')
  need(c['aspect']==[16,9] and all(num(c[k])for k in ('lensMm','sensorWidthMm','nearClipM','farClipM'))and 10<=c['lensMm']<=100 and 10<=c['sensorWidthMm']<=70 and .001<=c['nearClipM']<=1 and 10<=c['farClipM']<=1000,'camera geometry')
  need(isinstance(c['evidenceIds'],list)and c['evidenceIds'] and set(c['evidenceIds'])<=ids,'camera evidence')
 return m
def build_target(base,objects,sid):
 vs=[];tri=[];names=[]
 for o in objects:
  if o.type!='MESH' or base.object_role(o)['sourceId']!=sid:continue
  role=base.object_role(o)
  # Require actual verified imported registered fixture roots, not a label-matching proxy.
  need(role['sourceProps'].get('selectableType')=='fixture' and sha(role['sourceProps'].get('importedAssetVerifiedSha256')),'unverified target geometry')
  names.append(o.name);start=len(vs);vs+=list(o.matrix_world@v.co for v in o.data.vertices);o.data.calc_loop_triangles()
  tri+=list(tuple(start+i for i in t.vertices)for t in o.data.loop_triangles)
 need(vs and tri and len(vs)<=1000000 and len(tri)<=2000000,'target mesh budget')
 return BVHTree.FromPolygons(vs,tri,all_triangles=True),vs,len(tri),names
def sample(base,objects,full,role,c):
 tb,vs,tri,names=build_target(base,objects,c['targetSourceId']);eye=vec(c['eyeBlenderM']);f=(vec(c['targetBlenderM'])-eye).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized()
 h=c['sensorWidthMm']/(2*c['lensMm']);v=h*9/16;near=c['nearClipM'];far=c['farClipM'];xy=[]
 for p in vs:
  q=p-eye;z=q.dot(f);need(z>near and z<far,'target vertex clip unsupported; separate crop/depth diagnosis required')
  xy.append((.5+q.dot(right)/(2*h*z),.5+q.dot(up)/(2*v*z)))
 hull=convex(xy);clipped=hull
 for k,b,g in ((0,0,True),(0,1,False),(1,0,True),(1,1,False)):clipped=clip(clipped,k,b,g)
 HA=area(hull);CA=area(clipped);need(HA>0,'target convex projection area')
 mn=[min(p[k]for p in xy)for k in (0,1)];mx=[max(p[k]for p in xy)for k in (0,1)]
 counts=collections.Counter();blockers=collections.Counter();mask=bytearray();sampleW,sampleH=GRID
 # Grid pixel centers in normalized source camera viewport. No jitter or adaptive sampling.
 for iy in range(sampleH):
  y=(iy+.5)/sampleH
  for ix in range(sampleW):
   x=(ix+.5)/sampleW
   if x<mn[0]or x>mx[0]or y<mn[1]or y>mx[1]:mask.append(0);continue
   d=(f+right*((2*x-1)*h)+up*((2*y-1)*v)).normalized();fd=d.dot(f);o=eye+d*(near/fd);limit=(far-near)/fd
   q=tb.ray_cast(o,d,limit)
   if q[0]is None:mask.append(0);continue
   counts['targetOnlySilhouetteSamples']+=1;td=q[3]
   # Re-entry behind target-only front surface is intrinsic depth layering, NOT a lost visible pixel.
   # Only one additional intersection is tested; this is not a volumetric thickness/opacity measure.
   nxt=tb.ray_cast(q[0]+d*EPS_M,d,max(0.,limit-td-EPS_M))
   if nxt[0]is not None:counts['targetDepthLayeredSamples']+=1
   allhit=full.ray_cast(o,d,limit)
   if allhit[0]is None:counts['inconsistent']+=1;mask.append(4);continue
   arole=role(allhit[2]);ad=allhit[3];same=bool(arole and arole.get('sourceId')==c['targetSourceId'])
   if same and abs(ad-td)<=EPS_M:counts['targetFirstSamples']+=1;mask.append(1)
   elif not same and ad<td-EPS_M:
    counts['otherOccludedSamples']+=1;mask.append(2);blockers[(arole.get('role','unclassified'),str(arole.get('sourceId')),arole.get('object','unknown')) if arole else ('unknown','None','unknown')]+=1
   elif not same and abs(ad-td)<=EPS_M:counts['ambiguousDepthTieSamples']+=1;mask.append(3)
   else:counts['inconsistent']+=1;mask.append(4)
 den=counts['targetOnlySilhouetteSamples'];need(den>0,'target has zero viewport ray samples')
 need(sum(counts[k]for k in ('targetFirstSamples','otherOccludedSamples','ambiguousDepthTieSamples','inconsistent'))==den,'mask denominator partition')
 return {'id':c['id'],'targetSourceId':c['targetSourceId'],'targetMeshes':names,'targetTriangles':tri,'projectedBBox':[mn,mx],'projectedConvexHullAreaNormalizedUnclipped':HA,'projectedConvexHullAreaNormalizedClipped':CA,'convexHullInFrameFraction':CA/HA,'grid':list(GRID),'denominator':'target-only nearest triangle intersections within viewport, including all transparent surfaces as solid geometric occluders; not convex hull size','counts':dict(counts),'targetFirstFraction':counts['targetFirstSamples']/den,'externalOcclusionFraction':counts['otherOccludedSamples']/den,'targetDepthLayeredFraction':counts['targetDepthLayeredSamples']/den,'ambiguousFraction':counts['ambiguousDepthTieSamples']/den,'blockers':[{'role':k[0],'sourceId':k[1],'object':k[2],'samples':n}for k,n in blockers.most_common()],'maskSha256':H(bytes(mask)),'maskHexRowMajorBottomToTop':mask.hex(),'maskCodes':{'0':'outside target-only silhouette','1':'target first','2':'other geometrically occluded','3':'near-equal depth tie ambiguous','4':'inconsistent BVH'},'consistent':counts['inconsistent']==0,'scope':'geometric sampling; self-depth layering reported separately, no material translucency/actual pixel mask/readability/visual certification'}
def main():
 p=argparse.ArgumentParser()
 for n in ['manifest','raw','native','driver','out']:p.add_argument('--'+n,type=pathlib.Path,required=True)
 p.add_argument('--manifest-sha',required=True);p.add_argument('--evidence',action='append',default=[])
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output')
 r={'terminal':'HOLD','scope':'static geometric visibility math; no render/physical/visual certification','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'cameras':[]}
 try:
  need(bpy.app.version_string=='4.3.2','source qualification importer version');need(sha(a.manifest_sha),'manifest SHA')
  m=parse(obj(read(a.manifest,a.manifest_sha)));read(a.raw,m['rawSha']);read(a.native,m['nativeSha']);base=module(a.driver)
  paths={}
  for item in a.evidence:
   k,sep,path=item.partition('=');need(sep and k not in paths,'explicit evidence mapping');paths[k]=pathlib.Path(path)
  need(set(paths)=={x['id']for x in m['sourceEvidence']},'exact evidence set')
  for e in m['sourceEvidence']:read(paths[e['id']],e['sha256'])
  full,role,tri,mesh,objects=base.init_bvh(a.raw);finger=base.digest(objects)
  need(finger==m['importedFingerprint']and tri==m['expectedTriangles']and mesh==m['expectedMeshes'],'exact source imported geometry')
  r['manifestSHA']=a.manifest_sha;r['rawSha']=m['rawSha'];r['nativeSha']=m['nativeSha'];r['importedFingerprintBefore']=finger;r['triangles']=tri;r['meshes']=mesh
  for c in m['cameras']:r['cameras'].append(sample(base,objects,full,role,c))
  r['importedFingerprintAfter']=base.digest(objects);need(finger==r['importedFingerprintAfter'] and H(a.raw.read_bytes())==m['rawSha'] and all(x['consistent']for x in r['cameras']),'source or ray consistency')
  # This terminal only means deterministic measurements completed; no creative threshold or adequacy inference.
  r['terminal']='STATIC_WHOLE_TARGET_VISIBILITY_MEASUREMENTS_ONLY'
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal']=='STATIC_WHOLE_TARGET_VISIBILITY_MEASUREMENTS_ONLY'else 2
if __name__=='__main__':sys.exit(main())
