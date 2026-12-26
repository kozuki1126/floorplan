"""SC60 v0.1.1 Near/Mid source-only 8-sided rod proxy. Far inherits exact old bytes."""
import argparse,hashlib,json,sys,shutil
from pathlib import Path
import bpy
p=argparse.ArgumentParser();p.add_argument('--source-generator',type=Path,required=True);p.add_argument('--old',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
assert bpy.app.version_string=='4.3.2'
raw=a.source_generator.read_bytes();assert sha(raw)=='c2b4f5eccc3b6a142d1523e3219a61e5867aca85705476cc5bac1f9dcda8fa4a'
ID='nipponheater-sc60l3-closed-chassis610456622-reference'
PINS={'near':('871b83f28a355e773923553998c3d05e785f46a781edd097b3301ae146582bd9','013ea99477f257829775333492c4851beb1f9bb0d0308516c1b87516bb8ca223',2756,135,4916),'mid':('4dd4c981a491d8f141e084e8eaa0b17b903b6ae3ed87a20abad75613629d1d0c','8da2aadae56467b97dd8d9e175e3bbc3cfc789f930f21d56a99834a6920d64a6',1592,54,2456),'far':('dbea657c0bbfb43b64fc97b26232ceae5012243099ea96249bea6aa8abe863bc','70cd2dadc580f963a35de334194021a60eb9208b560ebec5aa0861122dc6ac26',492,0,492)}
oldqa=a.old/'raw-verification.json';assert sha(oldqa.read_bytes())=='6a40b9530fb8c1e370f11a6e0bcb01ce4cc220fc0f9d9a4a25156cc32e27fdec'
for lod,(glb,parts,tri,nrod,newtri) in PINS.items():
 assert sha((a.old/(ID+'-'+lod+'.glb')).read_bytes())==glb
 assert sha((a.old/(lod+'-parts.json')).read_bytes())==parts
 old=json.loads((a.old/(lod+'-parts.json')).read_text());assert old['sha256']==glb and old['triangles']==tri and sum('-mesh-'in x['role']for x in old['parts'])==nrod
s=raw.decode()
def once(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new,1)
once("REV='0.1.0'","REV='0.1.1'")
once("def path_u(xhalf,front,back,r,seg):",'''def rod8(x0,x1,y0,y1,z0,z1,axis):
 # Regular octagon *inscribed* in the old 1.6mm local square, same centers,
 # length, cardinal extrema. Inferred visual profile only; actual diameter unmeasured.
 lo=(x0,y0,z0);hi=(x1,y1,z1);other=[i for i in range(3)if i!=axis]
 assert hi[axis]>lo[axis] and all(abs(hi[i]-lo[i]-1.6)<1e-8 for i in other)
 center=[(lo[i]+hi[i])/2 for i in range(3)];r=.8;d=r/math.sqrt(2)
 section=[(r,0),(d,d),(0,r),(-d,d),(-r,0),(-d,-d),(0,-r),(d,-d)]
 def ring(pos):
  pts=[]
  for x,y in section:
   p=center.copy();p[axis]=pos;p[other[0]]+=x;p[other[1]]+=y;pts.append(tuple(p))
  return pts
 a,b=ring(lo[axis]),ring(hi[axis]);ts=[(a[0],a[i+1],a[i])for i in range(1,7)]+[(b[0],b[i],b[i+1])for i in range(1,7)]
 ts += [t for i in range(8)for t in quad(a[i],a[(i+1)%8],b[(i+1)%8],b[i])]
 assert len(ts)==28
 return shell(ts)
def path_u(xhalf,front,back,r,seg):''')
once("box(x0+4,x1-4,yy-.8,yy+.8,z0+2,z0+3.6),pose)","rod8(x0+4,x1-4,yy-.8,yy+.8,z0+2,z0+3.6,0),pose)")
once("box(xx-.8,xx+.8,y0+4,y1-4,z0+3.8,z0+5.4),pose)","rod8(xx-.8,xx+.8,y0+4,y1-4,z0+3.8,z0+5.4,1),pose)")
once("for lod in ('near','mid','far'):build(lod)","for lod in ('near','mid'):build(lod)")
once("'9 tray cavities, nine distinct wire proxies; OFF static'","'9 tray cavities, separate 8-sided 1.6mm envelope wire proxies; OFF static; real diameter/section unknown'")
# Expose source inference explicitly without changing material definitions or other part geometry.
once("def sub(a,b):return tuple(x-y for x,y in zip(a,b))","META['wireSectionInference']='Regular inscribed 8-sided proxy; original 1.6mm local square envelope, axial center/length and noncontact unchanged. Actual physical diameter/section unknown. Far exact v0.1.0 inherited.'\ndef sub(a,b):return tuple(x-y for x,y in zip(a,b))")
sys.argv=['blender','--',str(a.out)]
exec(compile(s,'generate_sc60l3_rod8_derived.py','exec'),{'__name__':'__main__'})
(a.out/'generate_sc60l3_rod8_derived.py').write_text(s)
# Far contains no rods; keep original GLB/parts byte-for-byte. Do not claim a new Far editable .blend.
for name in (ID+'-far.glb','far-parts.json'):
 shutil.copyfile(a.old/name,a.out/name);assert sha((a.old/name).read_bytes())==sha((a.out/name).read_bytes())
r={'scope':'SC60 v011 rod-only local geometry hypothesis; no optical/operation/installation/whole visual certification','priorLightingHOLD':True,'actualPhysicalRodDiameterMm':None,'sourceNominalChassisMm':[610,456,622],'nearMidRevision':'0.1.1','farInheritedRevision':'0.1.0','sourceGenSHA256':sha(raw),'sourceRawAuditSHA256':sha(oldqa.read_bytes()),'normalRegistry':False,'records':[]}
for lod,(glb,parts,tri,nrod,newtri) in PINS.items():
 b=a.out/(ID+'-'+lod+'.glb');m=json.loads((a.out/(lod+'-parts.json')).read_text());assert m['sha256']==sha(b.read_bytes()) and m['triangles']==newtri and m['revision']==('0.1.0'if lod=='far'else'0.1.1')
 r['records'].append({'lod':lod,'oldGLB':glb,'newGLB':sha(b.read_bytes()),'triangles':newtri,'rodCount':nrod,'sourcePartsSHA':parts,'oldTriangleCount':tri,'farExact':lod=='far'})
(a.out/'rod8-generation-manifest.json').write_text(json.dumps(r,indent=2)+'\n')
