#!/usr/bin/env python3
"""One non-render Blender import measurement for P0 V4 raw source after first exact raw count HOLD.
No camera, lights, renderer, GLB export or source edits; report measured importer counts and geometric parity.
"""
import argparse,collections,hashlib,importlib.util,json,pathlib,sys
import bpy
import numpy as np
GLB='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
RAW_RECEIPT='64999ffd7802966f5d3a69895be406c5424655f4b99f2b0eae72e8fddcf6e8a9'
RAW_DEDUP='3334ec02a0fbbbb6e66d3e493d6c3d802820c55dcf5653ff6d32b92eab3a88a6'
FIRST_HOLD='ed61bbf6ebed988bbb6218193e80a3853d24aed1d32215606d10070776d5dfd0'
BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
MESH_IMPORTER='809519d2b00ccc17646f9747d4d8de8f518ecedd4d7c4e4ab498fc2f93b69978'
INIT_IMPORTER='ef5e163399d294be0960dfbdcbaef80ac97b855bf098b0a62a5b90cfa7cf1c50'
TARGET='fixture-fictional-cafe-service-redesign-bl005-reference'
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,msg):
 if not x:raise ValueError(msg)
def read(p,h):
 b=p.read_bytes();need(sha(b)==h,'SHA mismatch '+str(p));return b
def module(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def quant_hash(tris):
 a=np.rint(tris*1e5).astype('<i8');order=np.lexsort((a[:,:,2],a[:,:,1],a[:,:,0]),axis=1);a=np.take_along_axis(a,order[:,:,None],axis=1).reshape((-1,9));order=np.lexsort(tuple(a[:,i] for i in range(8,-1,-1)));return sha(a[order].astype('<i8',copy=False).tobytes())
def main():
 ap=argparse.ArgumentParser()
 for k in ['glb','raw-receipt','raw-dedup','first-hold-log','base','out']:ap.add_argument('--'+k,type=pathlib.Path,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output file required')
 need(bpy.app.version_string=='4.3.2','exact Blender')
 read(pathlib.Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/blender/imp/mesh.py'),MESH_IMPORTER);read(pathlib.Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/__init__.py'),INIT_IMPORTER)
 read(a.first_hold_log,FIRST_HOLD);read(a.glb,GLB);r=json.loads(read(a.raw_receipt,RAW_RECEIPT));pred=json.loads(read(a.raw_dedup,RAW_DEDUP))
 need(r['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY' and r['output']['fileSha']==GLB and len(r['fixtureRows'])==31 and len(r['assetRoster'])==13,'raw receipt')
 need(pred['glbSha']==GLB and pred['receiptSha']==RAW_RECEIPT and pred['rawTriangles']==187098 and pred['predictedDedupTriangles']==187034 and pred['duplicateFaceCount']==64 and len(pred['duplicates'])==16,'raw dedup proof')
 need(all(len(x['duplicates'])==4 and x['role']=='fixture' and all(not y['sameCyclicWinding'] and y['positionsEqualAsUnorientedTriangle'] for y in x['duplicates']) for x in pred['duplicates']),'exact reverse-winding duplicate identity')
 base=module('reviewed_static_bvh',a.base,BASE)
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(a.glb));bpy.context.view_layer.update();scene=bpy.context.scene;imported=list(scene.objects)
 need(not any(o.type in ['LIGHT','CAMERA'] for o in imported),'imported camera/light not expected')
 meshes=[o for o in imported if o.type=='MESH'];need(all(not o.hide_render for o in meshes),'no hidden imported meshes')
 roletris=collections.defaultdict(list);objects=[];lineobjects=[];fixtureids=set();targetObjects=[]
 for o in meshes:
  role=base.object_role(o);key=role['role']+'|'+str(role['sourceId']);o.data.calc_loop_triangles();count=len(o.data.loop_triangles)
  if role['sourceProps'].get('importedAssetVerifiedSha256'):fixtureids.add(role['sourceId'])
  rec={'name':o.name,'meshName':o.data.name,'role':role,'triangleCount':count,'polyCount':len(o.data.polygons),'vertCount':len(o.data.vertices),'edgeCount':len(o.data.edges),'materials':[s.material.name if s.material else None for s in o.material_slots]}
  if count==0:lineobjects.append(rec)
  else:
   verts=np.asarray([tuple(o.matrix_world@v.co) for v in o.data.vertices],dtype=float);idx=np.asarray([tuple(t.vertices)for t in o.data.loop_triangles],dtype=int);tris=verts[idx];roletris[key].append(tris)
   rec['worldBoundsM']=[tris.min((0,1)).tolist(),tris.max((0,1)).tolist()]
  if role['sourceId']==TARGET:targetObjects.append(rec)
  objects.append(rec)
 roles={}
 for k,t in sorted(roletris.items()):
  tris=np.concatenate(t,axis=0);roles[k]={'actualTriangles':len(tris),'worldBoundsM':[tris.min((0,1)).tolist(),tris.max((0,1)).tolist()],'unorderedSurfaceDigestQuantized001mm':quant_hash(tris)}
 expected=pred['expectedRoles'];allkeys=sorted(set(roles)|set(expected));compare=[]
 for k in allkeys:
  aa=roles.get(k);ee=expected.get(k);available=aa is not None and ee is not None
  err=float(np.max(np.abs(np.asarray(aa['worldBoundsM'])-np.asarray(ee['worldBoundsM'])))) if available else None
  compare.append({'key':k,'actualTriangles':aa['actualTriangles'] if aa else None,'rawTriangles':ee['rawTriangles'] if ee else None,'expectedDedupTriangles':ee['expectedDedupTriangles'] if ee else None,'duplicateCount':ee['duplicatesRemoved'] if ee else None,'countExact':bool(available and aa['actualTriangles']==ee['expectedDedupTriangles']),'maxBoundErrorM':err,'boundsWithin002mm':bool(available and err<=2e-5),'unorderedSurfaceDigestExact001mm':bool(available and aa['unorderedSurfaceDigestQuantized001mm']==ee['unorderedSurfaceDigestQuantized001mm']),'actualDigest':aa['unorderedSurfaceDigestQuantized001mm'] if aa else None,'expectedDigest':ee['unorderedSurfaceDigestQuantized001mm'] if ee else None})
 total=sum(x['actualTriangles'] for x in roles.values());targetrows=[x for x in compare if x['key']=='fixture|'+TARGET];need(len(targetrows)==1,'target role comparison missing')
 exact_target=targetrows[0]['countExact'] and targetrows[0]['boundsWithin002mm'] and targetrows[0]['unorderedSurfaceDigestExact001mm'] and len(targetObjects)==5 and all(x['role']['sourceProps'].get('importedAssetVerifiedSha256')=='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2' for x in targetObjects)
 gates={'triangleTotalExactPredictedDedup':total==187034,'sourceFixtureIdsExact':fixtureids=={x['id'] for x in r['fixtureRows']},'sourceRoleKeysExact':set(roles)==set(expected),'allRoleCountsExact':all(x['countExact'] for x in compare),'allRoleBoundsWithin002mm':all(x['boundsWithin002mm'] for x in compare),'allRoleUnorderedSurfaceDigestsExact001mm':all(x['unorderedSurfaceDigestExact001mm'] for x in compare),'checkoutRoleExact':bool(exact_target),'lineOnlyOriginalPrimitiveCountAndSegments':len(lineobjects)==3 and sum(x['edgeCount'] for x in lineobjects)==36,'sourceGlbUnchanged':sha(a.glb.read_bytes())==GLB}
 result={'terminal':'BLENDER_IMPORT_GEOMETRIC_SURFACE_REFERENCE_PROBE_PASS_ONLY' if all(gates.values()) else 'HOLD_IMPORT_GEOMETRY_PROBE_MEASURED','scope':'nonrender raw vs imported unordered triangle surface digest at 0.01mm, source-role counts/bounds; no normals/winding/radiance, material certification, app parity or render approval','source':{'glbSha':GLB,'rawReceiptSha':RAW_RECEIPT,'rawDedupSha':RAW_DEDUP,'firstHoldLogSha':FIRST_HOLD,'blenderVersion':bpy.app.version_string,'meshImporterSha':MESH_IMPORTER,'initImporterSha':INIT_IMPORTER,'mergeVerticesImportDefaultExpectedFalse':True},'rawTriangles':187098,'expectedDedupTriangles':187034,'actualTriangles':total,'meshCount':len(meshes),'sourceRoleCount':len(roles),'gates':gates,'target':targetrows[0],'targetObjects':targetObjects,'allRoleCompare':compare,'lineOnlyObjects':lineobjects,'allImportedMeshRows':objects,'importedFingerprint':base.digest(imported),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
 print(json.dumps({'terminal':result['terminal'],'actualTriangles':total,'roleCount':len(roles),'gates':gates},ensure_ascii=False))
 return 0 if all(gates.values()) else 2
if __name__=='__main__':raise SystemExit(main())
