"""Actual independent private A0/B import audit, no render or scene publication."""
import collections,hashlib,json,struct,sys,math
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Matrix
from io_scene_gltf2.blender.imp.node import BlenderNode
from io_scene_gltf2.blender.imp import mesh as importer_mesh
import io_scene_gltf2.blender.imp.node as importer_node
# Blender's isolated Python ignores the caller's PYTHONPATH. Load the one
# exact sibling helper, with its original immutable byte identity.
import importlib.util
_helper=Path(__file__).resolve().with_name("build_private_east_court_directed_glb.py")
if _helper.resolve()!=_helper or not _helper.is_file() or hashlib.sha256(_helper.read_bytes()).hexdigest()!="0a7fbc546abece8ee970ef41faff39ecd69ea2b59ab553939da66f8ef008b5f8":
    raise ValueError("exact-private-import-helper")
_spec=importlib.util.spec_from_file_location("build_private_directed_glb_exact",_helper)
if _spec is None or _spec.loader is None:raise ValueError("private-helper-loader")
raw=importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(raw)

BIN="0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4"
PINS={"node":"1ae1b9339efc7f4137af9d7eaf31b2dc4ccd51da4e2324bc9d52871f3f815891","mesh":"809519d2b00ccc17646f9747d4d8de8f518ecedd4d7c4e4ab498fc2f93b69978"}
def vector(v):return tuple(float(x)if x else 0.0 for x in v)
def cyc(t):return min(t,t[1:]+t[:1],t[2:]+t[:2])
def digest(c):return raw.sha(raw.canonical(sorted(c.items())))
def pos(t):return cyc(tuple(x[0]for x in t))
def source_corner(c):v=dict(c);p=struct.unpack("<3f",bytes.fromhex(v["POSITION"]));n=struct.unpack("<3f",bytes.fromhex(v["NORMAL"]));return vector((p[0],-p[2],p[1])),vector((n[0],-n[2],n[1]))
def read_mesh(mesh):
    mesh.calc_loop_triangles();faces=collections.Counter();vertices=collections.Counter()
    for t in mesh.loop_triangles:
        corners=[]
        for li in t.loops:
            v=mesh.vertices[mesh.loops[li].vertex_index];uv=tuple(vector(layer.data[li].uv)for layer in mesh.uv_layers);normal=vector(mesh.corner_normals[li].vector)
            colors=tuple(vector(layer.data[li if layer.domain=="CORNER" else v.index].color)for layer in mesh.color_attributes)
            corners.append((vector(v.co),normal,uv,colors))
        f=cyc(tuple(corners));faces[(int(t.material_index),f)]+=1;vertices[pos(f)]+=1
    return faces,vertices
def edge_counter(mesh):
    return collections.Counter(tuple(sorted((vector(mesh.vertices[e.vertices[0]].co),vector(mesh.vertices[e.vertices[1]].co))))for e in mesh.edges)
def raw_edges(j,buf,m):
    p,rows=raw.lines(j,buf,m)
    def cv(x):q=struct.unpack("<3f",bytes.fromhex(x));return vector((q[0],-q[2],q[1]))
    return collections.Counter(tuple(sorted((cv(a),cv(b))))for a,b in rows)
def imported(path,j):
    bpy.ops.wm.read_factory_settings(use_empty=True);mapping={};gltf_ref=[];original=BlenderNode.create_object
    def hook(gltf,vnode_id):
        o=original(gltf,vnode_id)
        if isinstance(vnode_id,int):
            raw.require(vnode_id not in mapping,"duplicate-node")
            mapping[vnode_id]=o
        if not gltf_ref:gltf_ref.append(gltf)
        return o
    BlenderNode.create_object=staticmethod(hook)
    try:r=bpy.ops.import_scene.gltf(filepath=str(path))
    finally:BlenderNode.create_object=staticmethod(original)
    bpy.context.view_layer.update()
    raw.require(r=={"FINISHED"} and len(mapping)==len(j["nodes"]) and gltf_ref[0].import_settings["merge_vertices"]is False,"import-mapping")
    g=gltf_ref[0];nodes=j["nodes"];ps={c:i for i,n in enumerate(nodes)for c in n.get("children",[])};world={}
    C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
    def wm(i):
        if i not in world:
            n=nodes[i];raw.require(not any(k in n for k in ("translation","rotation","scale")),"matrix-mode")
            m=Matrix([n["matrix"][k::4]for k in range(4)])if "matrix"in n else Matrix.Identity(4);world[i]=wm(ps[i])@m if i in ps else m
        return world[i]
    deps=bpy.context.evaluated_depsgraph_get();rows={};cache={}
    for i,o in mapping.items():
        n=nodes[i]
        if "mesh"not in n:continue
        raw.require(o.type=="MESH" and len(o.material_slots)==1 and not o.hide_render,"mesh-roster")
        p=j["meshes"][n["mesh"]]["primitives"][0];mat=g.data.materials[p["material"]].blender_material["COLOR_0"if "COLOR_0"in p["attributes"]else None]
        raw.require(o.material_slots[0].material.name==mat,"material-source-owner")
        want=C@wm(i)@C.inverted();delta=max(abs(want[a][b]-o.matrix_world[a][b])for a in range(4)for b in range(4))
        raw.require(delta<=1e-5,"matrix-source")
        ev=o.evaluated_get(deps);raw.require(tuple(map(tuple,ev.matrix_world))==tuple(map(tuple,o.matrix_world)),"evaluated-transform")
        if n["mesh"] in raw.LINE_NODES.values():
            raw.require(i in raw.LINE_NODES and raw.LINE_NODES[i]==n["mesh"],"source-line-node")
            o.data.calc_loop_triangles();ev.data.calc_loop_triangles()
            e=edge_counter(o.data);raw.require(e==edge_counter(ev.data)and sum(e.values())==12 and not o.data.loop_triangles and not ev.data.loop_triangles,"line-eval")
            rows[i]={"mesh":n["mesh"],"edges":e,"matrix":tuple(map(tuple,o.matrix_world)),"materialSource":p["material"]}
            continue
        k=o.data.as_pointer()
        if k not in cache:cache[k]=read_mesh(o.data)
        faces,positions=cache[k];ef,ep=read_mesh(ev.data)
        raw.require(faces==ef and positions==ep,"evaluated-geometry")
        rows[i]={"mesh":n["mesh"],"positions":positions,"faces":faces,"matrix":tuple(map(tuple,o.matrix_world)),"materialSource":p["material"]}
    return rows
def main():
    # original, private-derived, new receipt path
    src,der,dst=map(Path,sys.argv[sys.argv.index("--")+1:])
    raw.require(not dst.exists(),"fresh-receipt")
    original=src.read_bytes();private=der.read_bytes()
    raw.require(raw.sha(original)==raw.SOURCE and raw.sha(Path(bpy.app.binary_path).read_bytes())==BIN and bpy.app.version_string=="4.3.2","binary-source")
    raw.require(raw.sha(Path(importer_node.__file__).read_bytes())==PINS["node"]and raw.sha(Path(importer_mesh.__file__).read_bytes())==PINS["mesh"],"importer-pins")
    j,buf=raw.decode(original);expected_private,proof=raw.build(original)
    raw.require(private==expected_private,"private-derivative-exact")
    A=imported(src,j);B=imported(der,j);raw.require(set(A)==set(B),"node-set")
    summary=[];lineRows=[];totalA=totalB=0
    for i,a in A.items():
        b=B[i];m=a["mesh"]
        if m in raw.LINE_NODES.values():
            expect=raw_edges(j,buf,m);raw.require(a==b and a["edges"]==expect,"line-mode-endpoints-owner")
            lineRows.append({"node":i,"mesh":m,"materialSource":a["materialSource"],"edges":sum(expect.values()),"rawEndpointSha256":digest(expect),"A":digest(a["edges"]),"B":digest(b["edges"])})
            continue
        p,_,_,t=raw.triangles(j,buf,m)
        expect=collections.Counter(pos(tuple(source_corner(c)for c in tri))for tri in t)
        raw.require(a["matrix"]==b["matrix"] and a["materialSource"]==b["materialSource"] and expect==b["positions"],"directed-position-or-owner-"+str(i))
        if i in raw.NODES:
            raw.require(sum((expect-a["positions"]).values())==4 and not a["positions"]-expect,"baseline-loss")
            raw.require(not a["faces"]-b["faces"],"existing-corner-changed")
            # Target primitive has no UV/colors. Compare actual corner normals
            # against each missing raw face, allowing only declared Blender
            # normal quantization. All retained actual corners must be exact.
            missing=b["faces"]-a["faces"];raw.require(sum(missing.values())==4,"restored-face-count")
            options=collections.defaultdict(list)
            for tr in t:
                c=cyc(tuple(source_corner(c)for c in tr));options[pos(c)].append(c)
            for (_,f),count in missing.items():
                raw.require(count==1 and all(not c[2]and not c[3]for c in f),"target-no-uv")
                wanted=[w for w in options[pos(f)] if all(x[0]==y[0]for x,y in zip(f,w))]
                raw.require(len(wanted)==1,"directed-corner-match")
                raw.require(all(math.dist(x[1],y[1])<=0.001 for x,y in zip(f,wanted[0])),"restored-normal-bound")
        else:raw.require(a==b,"non-target-exact-"+str(i))
        totalA+=sum(a["positions"].values());totalB+=sum(b["positions"].values())
        summary.append({"node":i,"mesh":m,"materialSource":a["materialSource"],"A":digest(a["faces"]),"B":digest(b["faces"]),"rawDirectedPosition":digest(expect)})
    raw.require((totalA,totalB)==(189926,189990),"full-count")
    raw.require(len(summary)==975 and len(lineRows)==3 and sum(x["edges"]for x in lineRows)==36,"mode-roster")
    raw.require(raw.sha(src.read_bytes())==raw.SOURCE and der.read_bytes()==private,"source-mutated")
    with dst.open("x")as f:json.dump({"terminal":"EAST_COURT_DIRECTED_IMPORT_GEOMETRY_PASS_ONLY","lineRows":lineRows,"lineSegments":36,"lineRenderSemantics":"HOLD unchanged mode1 endpoints not visual equivalence","rawSourceSha256":raw.SOURCE,"privateDerivativeSha256":raw.sha(private),"A":totalA,"B":totalB,"restoredFaces":64,"normalMaxAllowedL2":0.001,"rows":summary,"rendererAdmission":False,"packageAdmission":False,"videoAdmission":False},f,indent=2)
if __name__=="__main__":main()
