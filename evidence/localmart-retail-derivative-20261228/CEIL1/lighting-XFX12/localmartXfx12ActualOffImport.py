#!/usr/bin/env python3
"""LOCAL MART XFX12 explicit CG actor geometry and actual Blender source rays, nonrender.
Imports existing exact OFF asset; no mutation to native layout, no electrical/lux/installation claim."""
import bpy,sys,pathlib,json,hashlib,math,argparse,importlib.util,collections
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
BASE='c96249ee5b81a4e2db1f46a0b1bee35d669bbd0df2b8275cfe747643c3e9030b'
RAW='474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283'
ASSET='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'
ACTORS='876eaa401126420186b08e1fb510d9b6caa42c59f13470956b6e0a498c95fe0d'
MASKS='8b6ae0173e620f8d27ac81eea9316908708a0d4ca73d68d6d1337f7a36bd050b'
PRIOR='6232bbefe4c2880faf6b3ab39c15e985d46fa050fe2251ce3da167d13ef3385e'
PLAN='f9af0904c1b9f4ec08b28a14254bbab3e80e83b5fd93179e4fde0a904466160d'
NEAREST='7dda44243acb3cff719eb2e153a43934893589c6b8806e9eb3cbb1cedf918db3'
FP='cec62b0135888ed2d6ce67dc57b4e8db20bf8b6c268472a0589228815555f7c5'
ROLES={'Material batch Milky polycarbonate inactive diffuser':212,'Material batch Neutral gray end seam and mounting detail':12,'Material batch White powder-coated steel housing':1168}
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'sha '+str(p));return b
def obj(p,h):return json.loads(read(p,h))
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def V(p):return Vector((p[0]/1000-5.4,4.8-p[1]/1000,p[2]/1000))
def plan(p):return [(p[0]+5.4)*1000,(4.8-p[1])*1000,p[2]*1000]
def vec(v):return list(map(float,v))
def load_scene(a,r):
 need(bpy.app.version_string=='4.3.2','exact Blender')
 raw=read(a.raw,RAW);read(a.asset,ASSET);refs=obj(a.actors,ACTORS);masks=obj(a.masks,MASKS);prior=obj(a.prior,PRIOR);camplan=obj(a.plan,PLAN);nearest=obj(a.nearest,NEAREST);base=mod('base',a.base,BASE)
 need(refs['terminal']=='LOCALMART_CEIL1_XFX12_CG_ONLY_SOURCE_PREFLIGHT_PASS_NOT_ADMITTED' and masks['terminal']=='LOCALMART_XFX12_CENTRAL_MASKS_SOURCE_REFERENCE_PASS' and len(refs['refs'])==12 and refs['combinedTriangles']==103406,'exact actor plan source')
 need(prior['terminal']=='LOCALMART_CEIL1_CENTRAL_B_STILL_ONLY_VISUAL_REVIEW_PENDING' and prior['importedFingerprintAfter']==FP and prior['bSource']['rawSha']==RAW and nearest['terminal']=='LOCALMART_CEIL1_CENTRAL_ONLY_NEAREST_CEILING_REFERENCE_PASS','exact source actual B')
 _,_,tri,n,source=base.init_bvh(a.raw);scene=bpy.context.scene;need(tri==86702 and n==976 and base.digest(source)==FP and not any(o.type in ('CAMERA','LIGHT')for o in source),'actual base import exact')
 allactors=[];actorrows=[];lookup={}
 for ref in refs['refs']:
  before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(a.asset));bpy.context.view_layer.update();added=[o for o in scene.objects if o not in before];roots=[o for o in added if o.parent not in added];meshes=[o for o in added if o.type=='MESH']
  need(len(roots)==1 and len(added)==4 and len(meshes)==3 and roots[0].get('assetId')=='panasonic-xfx450denle9' and roots[0].get('revision')=='0.1.1' and not any(o.type in ('LIGHT','CAMERA')for o in added),'exact isolated source OFF actor root')
  x,y=ref['centerMm'];rot=ref['rotationDeg'];M=Matrix.Translation(V([x,y,2590]))@Matrix.Rotation(math.radians(rot),4,'Z')
  roots[0].matrix_world=M@roots[0].matrix_world;roots[0]['cgReferenceId']=ref['id'];bpy.context.view_layer.update()
  points=[];meshrows=[]
  for o in meshes:
   matching=[k for k in ROLES if o.name==k or o.name.startswith(k+'.')];need(len(matching)==1,'exact source mesh role '+o.name);k=matching[0];o.data.calc_loop_triangles();need(len(o.data.loop_triangles)==ROLES[k] and len(o.material_slots)==1 and not o.hide_render,'exact source role mesh counts')
   mat=o.material_slots[0].material;bs=[q for q in mat.node_tree.nodes if q.type=='BSDF_PRINCIPLED'];need(len(bs)==1 and not bs[0].inputs['Emission Color'].is_linked and not bs[0].inputs['Emission Strength'].is_linked and float(bs[0].inputs['Emission Strength'].default_value)==0,'actual actor material OFF zero emission')
   wp=[o.matrix_world@v.co for v in o.data.vertices];points.extend(wp)
   lookup[o]=(ref['id'],k);meshrows.append({'mesh':o.name,'sourceRole':k,'triangles':ROLES[k],'boundsM':[[min(v[i]for v in wp)for i in range(3)],[max(v[i]for v in wp)for i in range(3)]],'emission':0})
  need({q['sourceRole'] for q in meshrows}==set(ROLES),'all three actual role meshes once')
  lo=[min(v[i]for v in points)for i in range(3)];hi=[max(v[i]for v in points)for i in range(3)]
  z=ref['rectMm'];exp=vec(V([z[0],z[3],2590]))+vec(V([z[2],z[1],2640]));need(all(abs(p-q)<=.0001 for p,q in zip(lo+hi,exp)),'actual actor source envelope host contact '+ref['id'])
  diff=next(q for q in meshrows if q['sourceRole']=='Material batch Milky polycarbonate inactive diffuser');bb=diff['boundsM'];expectDims=[1.21,.076]if rot==0 else [.076,1.21]
  need(abs(bb[0][2]-2.59)<=2e-5 and all(abs(bb[1][i]-bb[0][i]-expectDims[i])<=2e-5 for i in range(2)),'actual diffuser analytic plane source dimensions')
  actorrows.append({'id':ref['id'],'boundsM':lo+hi,'root':roots[0].name,'meshRows':sorted(meshrows,key=lambda q:q['sourceRole']),'triangles':1392});allactors.extend(added)
 need(len(allactors)==48 and len(set(allactors))==48 and base.digest(source)==FP,'base unchanged by separate actor import')
 sourceFp=base.digest(source);actorFp=base.digest(allactors)
 vs=[];ts=[];rs=[];roledata=[]
 for o in source+allactors:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();rr=base.object_role(o)
  if o in lookup:
   aid,k=lookup[o];label='cg-reference|'+aid+'|'+k;rr={'role':'cg-reference','sourceId':aid,'object':o.name,'sourceProps':{'cgReferenceId':aid,'sourceRole':k}}
  else:label=rr['role']+'|'+str(rr['sourceId'])
  off=len(vs);vs.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices);ts.extend(tuple(off+j for j in t.vertices)for t in o.data.loop_triangles);rs.extend([label]*len(o.data.loop_triangles));roledata.extend([rr]*len(o.data.loop_triangles))
 need(len(ts)==103406,'exact combined triangle count');tree=BVHTree.FromPolygons(vs,ts,all_triangles=True)
 def hit(e,d):
  p,n,j,dist=tree.ray_cast(e,d.normalized(),100)
  return None if p is None else {'role':rs[j],'pointMmFL':plan(p),'distanceMm':float(dist)*1000,'object':roledata[j]['object']}
 def same_hit(g,expected,tag):
  if expected is None:need(g is None,'unexpected hit '+tag);return
  need(g is not None and g['role']==expected['role'] and abs(g['distanceMm']-expected['distanceMm'])<=.02 and all(abs(x-y)<=.02 for x,y in zip(g['pointMmFL'],expected['planMmFL'])),'same raw source role/point/distance '+tag+' '+str((g,expected)))
  if expected['name']=='Shell_Floor':need(g['object']=='Shell_Floor','physical source floor exact '+tag)
 replay=[]
 for ref,row in zip(refs['refs'],refs['receiverWitnesses']):
  x,y=ref['centerMm'];need(ref['id']==row['id'],'source ray order')
  for sample in row['sourceRaySamples']:
   d=sample['offsetMm'];xx,yy=(x+d,y)if ref['rotationDeg']==0 else(x,y+d);e=V([xx,yy,2589]);u=hit(e,Vector((0,0,1)));v=hit(e,Vector((0,0,-1)))
   same_hit(u,sample['up'],'up '+ref['id']);same_hit(v,sample['down'],'down '+ref['id']);replay.append({'id':ref['id'],'offsetMm':d,'up':u,'down':v})
 r['actorImport']={'sourceFingerprint':sourceFp,'actorFingerprint':actorFp,'actorRows':actorrows,'combinedTriangles':len(ts),'emissionZero':True};r['actualEmitterRays']=replay
 targetReplay=[]
 for q in refs['objectReceiverWitnesses']:
  ref=next(z for z in refs['refs']if z['id']==q['refId']);x,y=ref['centerMm'];e=V([x,y,2589]);d=V(q['sourceAabbCenterMmFL'])-e;g=hit(e,d);same_hit(g,q['firstHit'],'target '+q['sourceFixtureId']);targetReplay.append({'sourceFixtureId':q['sourceFixtureId'],'hit':g,'direct':g['role']=='fixture|'+q['sourceFixtureId']})
 need(sum(q['direct']for q in targetReplay)==16,'exact 16/17 source object first-hit');r['actualObjectReceivers']=targetReplay
 shot=camplan['shots'][0];eye=V(shot['eyeMm']);target=V(shot['targetMm']);f=(target-eye).normalized();rr=f.cross(Vector((0,0,1))).normalized();up=rr.cross(f).normalized();h=36/(2*28);vv=h*360/640
 actualMasks={}
 for k,rows in masks['fixedGroups'].items():
  rr2=[]
  for q in rows:
   samples=[]
   for z in q['samples']:
    x,y=z['xy'];g=hit(eye,f+rr*((x+.5)/320-1)*h+up*(1-(y+.5)/180)*vv);same_hit(g,z['hit'],'mask '+k+' '+str(z['xy']));samples.append({'xy':z['xy'],'hit':g})
   rr2.append({'pixelXY':q['pixelXY'],'eligible':q['eligible'],'samples':samples})
  actualMasks[k]=rr2
 r['actualMasks']=actualMasks;r['maskCoverage']=masks['coverage']
 def role(i):return roledata[i]if i is not None else None
 witness=base.probes(shot,camplan,tree,role);need(witness==nearest['B'],'all original central B camera probes exact despite actor geometry')
 r['cameraProbe']=witness
 need(base.digest(source)==sourceFp and base.digest(allactors)==actorFp,'source geometry unchanged throughout actual probes')
 return scene,source,allactors,base,refs,masks,prior,camplan,r
def parser():
 p=argparse.ArgumentParser()
 for n in ['raw','asset','actors','masks','prior','plan','nearest','base','out']:p.add_argument('--'+n,type=P,required=True)
 return p
def main():
 a=parser().parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'new output')
 r={'terminal':'HOLD','scope':'actual isolated CG OFF actor + source ray diagnostic only; no rendering, no design/installation/electrical/photometric certification'}
 try:load_scene(a,r);r['terminal']='LOCALMART_XFX12_ACTUAL_OFF_IMPORT_AND_RAYS_PASS_REFERENCE_ONLY'
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].endswith('PASS_REFERENCE_ONLY')else 2
if __name__=='__main__':sys.exit(main())
