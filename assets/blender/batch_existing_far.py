"""Batch material-identical far meshes, preserve every original world triangle."""
import bpy,mathutils,json,hashlib,sys,struct,argparse
from pathlib import Path
from collections import defaultdict
p=argparse.ArgumentParser();p.add_argument('--manifest',type=Path,required=True);p.add_argument('--canonical',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []);m=json.loads(a.manifest.read_text());out=a.out
from mathutils import Matrix,Quaternion,Vector
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def parse(f):
    b=f.read_bytes();magic,ver,length=struct.unpack_from('<4sII',b);assert (magic,ver,length)==(b'glTF',2,len(b))
    n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON'
    doc=json.loads(b[20:20+n]);off=20+n;size,typ=struct.unpack_from('<I4s',b,off);assert typ==b'BIN\x00';data=b[off+8:off+8+size]
    def accessor(i):
        ac=doc['accessors'][i];bv=doc['bufferViews'][ac['bufferView']];fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[ac['componentType']]
        k={'SCALAR':1,'VEC3':3}[ac['type']];f='<'+fmt*k;s=struct.calcsize(f);stride=bv.get('byteStride',s);start=bv.get('byteOffset',0)+ac.get('byteOffset',0)
        return [struct.unpack_from(f,data,start+j*stride) for j in range(ac['count'])]
    tris=[];points=[];draws=0;materials=doc.get('materials',[])
    def go(idx,parent):
        nonlocal draws
        node=doc['nodes'][idx]
        if 'matrix' in node:
            z=node['matrix'];mat=Matrix([[z[c*4+r] for c in range(4)] for r in range(4)])
        else:
            q=node.get('rotation',[0,0,0,1]);mat=Matrix.Translation(Vector(node.get('translation',[0,0,0])))@Quaternion((q[3],q[0],q[1],q[2])).to_matrix().to_4x4()@Matrix.Diagonal(Vector(node.get('scale',[1,1,1])+[1]))
        mat=parent@mat
        if 'mesh' in node:
            for pr in doc['meshes'][node['mesh']]['primitives']:
                draws+=1;assert pr.get('mode',4)==4
                xyz=[tuple(mat@Vector(v)) for v in accessor(pr['attributes']['POSITION'])]
                ids=[v[0] for v in accessor(pr['indices'])] if 'indices' in pr else list(range(len(xyz)))
                nm=materials[pr['material']]['name'];points.extend(xyz)
                for j in range(0,len(ids),3):
                    verts=[xyz[k] for k in ids[j:j+3]]
                    # Match cyclic winding, not reversal. Quantization only for matching.
                    keys=[tuple(round(x,5) for x in v) for v in verts];rot=min(range(3),key=lambda i:keys[i:]+keys[:i]);keys=keys[rot:]+keys[:rot];verts=verts[rot:]+verts[:rot]
                    tris.append(((nm,*keys),verts))
        for k in node.get('children',[]):go(k,mat)
    for node in doc['scenes'][doc.get('scene',0)]['nodes']:go(node,Matrix.Identity(4))
    bounds={'minMm':[min(v[i] for v in points)*1000 for i in range(3)],'maxMm':[max(v[i] for v in points)*1000 for i in range(3)]}
    bounds['envelopeMm']=[bounds['maxMm'][i]-bounds['minMm'][i] for i in range(3)]
    tex=len(doc.get('textures',[]))+len(doc.get('images',[]))
    return doc,sorted(tris,key=lambda x:x[0]),draws,bounds,tex
def material_map(doc):
    return {x['name']:{k:v for k,v in x.items() if k!='name'} for x in doc.get('materials',[])}
def world_import_count():
    dg=bpy.context.evaluated_depsgraph_get();tri=0;obc=0
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH':continue
        ev=ob.evaluated_get(dg);me=ev.to_mesh();me.calc_loop_triangles();tri+=len(me.loop_triangles);obc+=1;ev.to_mesh_clear()
    return {'triangles':tri,'meshObjects':obc}
def make(x):
    aid=x['assetId'];src=out/(aid+'-v0.1.0-far.glb');near=a.canonical/(aid+'-v0.1.0-near.glb')
    assert sha(src)==x['baseFarSha256'] and sha(near)==x['baseNearSha256']
    doc0,t0,d0,b0,tex0=parse(src);assert d0==x['baseFarDrawPrimitives'] and len(t0)==x['baseFarTriangles']
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(src.resolve()));before=world_import_count()
    objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];groups=defaultdict(list)
    # World-space bake before join avoids shifts from hierarchy/active transform.
    for o in objs:
        mw=o.matrix_world.copy();o.parent=None;o.matrix_world=mw
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        assert len(o.data.materials)==1;groups[o.data.materials[0].name].append(o)
    for o in list(bpy.context.scene.objects):
        if o.type=='EMPTY':bpy.data.objects.remove(o,do_unlink=True)
    root=bpy.data.objects.new(aid,None);bpy.context.scene.collection.objects.link(root);root['assetId']=aid;root['revision']='0.1.1';root['lod']='far';root['baseFarSha256']=x['baseFarSha256'];root['baseNearSha256']=x['baseNearSha256'];root['method']='material batching only'
    for nm,items in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in items:o.select_set(True)
        bpy.context.view_layer.objects.active=items[0]
        if len(items)>1:bpy.ops.object.join()
        o=bpy.context.view_layer.objects.active;o.name='Material batch '+nm;o.parent=root
    batch_count=world_import_count();stem=aid+'-v0.1.1-far';blend=out/(stem+'.blend');glb=out/(stem+'.glb')
    bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()));bpy.ops.export_scene.gltf(filepath=str(glb.resolve()),export_format='GLB',export_apply=True,export_extras=True)
    doc1,t1,d1,b1,tex1=parse(glb)
    keymatch=len(t0)==len(t1) and all(p[0]==q[0] for p,q in zip(t0,t1))
    maxdiff=max((abs(v-w)*1000 for p,q in zip(t0,t1) for u,t in zip(p[1],q[1]) for v,w in zip(u,t)),default=0) if keymatch else None
    # Reimport actual emitted file independently and count mesh triangles.
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));after=world_import_count()
    checks={'rawWorldTrianglePositionMaterialWindingMap':keymatch and maxdiff<=.01,'sourceReimportedTriangleCount':before['triangles']==batch_count['triangles']==after['triangles']==len(t0)==len(t1),'materialMapUnchanged':material_map(doc0)==material_map(doc1),'noTextureBeforeAfter':tex0==tex1==0,'worldBoundsUnchanged':all(abs(v-w)<=.01 for k in ['minMm','maxMm'] for v,w in zip(b0[k],b1[k])),'drawBatch':d1==2,'nearAndFarOriginalUnchanged':sha(src)==x['baseFarSha256'] and sha(near)==x['baseNearSha256']}
    return {'assetId':aid,'baseRevision':'0.1.0','revision':'0.1.1','before':{'rawTriangles':len(t0),'drawPrimitives':d0,'bytes':src.stat().st_size,'sha256':sha(src),'bounds':b0,'blenderReimport':before},'after':{'rawTriangles':len(t1),'drawPrimitives':d1,'bytes':glb.stat().st_size,'sha256':sha(glb),'blendSha256':sha(blend),'bounds':b1,'blenderReimport':after},'maxMatchedCoordinateDifferenceMm':maxdiff,'materialNameMap':[x['name'] for x in doc1['materials']],'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}
results=[make(x) for x in m['assets']];report={'blenderVersion':bpy.app.version_string,'method':'material-only batch; raw oriented world triangle map keyed by material and coordinates; independent Blender reimport','results':results,'result':'PASS' if all(x['result']=='PASS' for x in results) else 'FAIL'}
(out/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
if report['result']!='PASS':raise RuntimeError('geometry/material parity failure')
