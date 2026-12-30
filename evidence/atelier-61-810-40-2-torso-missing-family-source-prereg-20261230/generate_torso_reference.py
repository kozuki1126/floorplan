"""Independent dry retail display form, Store Express 61-810-40-2.
SOURCE ONLY, unexecuted; no OEM geometry/photographs; no app registration.
"""
import argparse,json,math,hashlib,pathlib,sys,shutil,struct
P=pathlib.Path
H=lambda b:hashlib.sha256(b).hexdigest()
ASSET='storeexpress-61-810-40-2-pp-black-torso-approx-reference'
REV='0.1.0-private'
HEIGHTS=(1100,1400,1700)
LODS={'near':32,'mid':20,'far':12}
CAPS={'near':4000,'mid':2500,'far':500}
# Body height840 over a floor base. Only shoulder width & circumference station
# quantities are sourced. Relative station heights, other widths, section depth,
# base thickness, visual pole offset and all anatomy/silhouette are authored proxies.
STATIONS=(
 # z_mm, width_mm, depth_or_none_mm, circumference_or_none_mm
 (190,310,205,None),
 (285,325,None,870),
 (380,255,181,None),
 (450,230,None,610),
 (530,270,198,None),
 (620,310,None,840),
 (700,355,175,None),
 (745,390,150,None),
 (790,165,119,None),
 (825,105,105,None),
 (840,100,100,None),
)
OFFSET_X=80.0
def req(ok,msg):
    if not ok:raise ValueError(msg)
def perimeter(w,d,n=720):
    # Polygon approximation to analytic ellipse; independent verifier must use raw LOD vertices.
    pts=[(w*.5*math.cos(i*math.tau/n),d*.5*math.sin(i*math.tau/n))for i in range(n)]
    return sum(math.hypot(pts[i][0]-pts[(i+1)%n][0],pts[i][1]-pts[(i+1)%n][1])for i in range(n))
def depth_for_circ(w,c):
    req(2*w<c,'circumference cannot contain chosen width')
    lo,hi=0.,c/2
    for _ in range(65):
        mid=(lo+hi)/2
        if perimeter(w,mid)<c:lo=mid
        else:hi=mid
    d=(lo+hi)/2
    req(abs(perimeter(w,d)-c)<.01,'derived circumference target')
    return d

def body_mesh(n):
    req(n%4==0,'required quadrant cardinal points')
    v=[];faces=[];rings=[];meta=[]
    def ring(cx,cy,z,w,d,angles):
        ids=[]
        for a in angles:
            ids.append(len(v));v.append(((cx+w*.5*math.cos(a))/1000,(cy+d*.5*math.sin(a))/1000,z/1000))
        return ids
    def join(a,b):
        req(len(a)==len(b),'ring topology')
        for i in range(len(a)):faces.append((a[i],a[(i+1)%len(a)],b[(i+1)%len(a)],b[i]))
    def cap(r,center):
        ix=len(v);v.append(tuple(q/1000 for q in center))
        for i in range(len(r)):faces.append((ix,r[i],r[(i+1)%len(r)]))
    angles=[i*math.tau/n for i in range(n)]
    for z,w,d,c in STATIONS:
        d=depth_for_circ(w,c)if c else d
        rings.append(ring(OFFSET_X,0,z,w,d,angles));meta.append({'bodyLocalZmm':z,'widthProxyMm':w,'depthDerivedOrProxyMm':d,'targetCircumferenceMm':c})
    for a,b in zip(rings,rings[1:]):join(a,b)
    cap(rings[-1],(OFFSET_X,0,840))
    # Lower seam divides the bottom torso ring into two thigh branches.
    # Both branches share exactly the two seam edges with opposite incidence.
    r=rings[0];mid=len(v);v.append((OFFSET_X/1000,0,.170))
    for sx in (1,-1):
        start=3*n//4 if sx==1 else n//4
        half=[r[(start+i)%n]for i in range(n//2+1)]+[mid]
        start_angle=-3*math.pi/4 if sx==1 else math.pi/4
        la=[start_angle+(3*math.pi/2)*i/(n//2)for i in range(n//2+1)]+[math.pi if sx==1 else math.tau]
        center=OFFSET_X+sx*80
        leg_mid=ring(center,0,90,158,182,la)
        leg_low=ring(center,0,0,146,166,la)
        join(half,leg_mid);join(leg_mid,leg_low);cap(leg_low,(center,0,0))
    counts={}
    for face in faces:
        req(len(set(face))==len(face),'face index degeneracy')
        for a,b in zip(face,face[1:]+face[:1]):
            e=tuple(sorted((a,b)));counts[e]=counts.get(e,0)+1
    req(all(n==2 for n in counts.values()),'single surface edge incidence')
    return v,faces,meta

def generate(out,permit_sha):
    # External launcher must already have applied same resource/authorization gate.
    # No render invocation, no fallback. No output before these checks.
    import bpy,bmesh
    from mathutils import Vector
    req(bpy.app.version_string=='4.3.2','exact Blender version')
    out.mkdir(exist_ok=False)
    rec={'terminal':'HOLD_SOURCE_GENERATION_INCOMPLETE','assetId':ASSET,'revision':REV,
         'scope':'CG visual proxy only; no registered product dimensions, native placement, stock, contact/strength or true assembly approval',
         'permitSHA':permit_sha,'rows':[]}
    def save():
        (out/'generation-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
    save()
    for lod,n in LODS.items():
        for h in HEIGHTS:
            mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
            req(mem>=4500000 and shutil.disk_usage('/tmp').free>=400*1024**2,'resource floor before each arm')
            bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
            root=bpy.data.objects.new(ASSET,None);sc.collection.objects.link(root)
            for k,v in {'assetId':ASSET,'revision':REV,'lod':lod,'heightPoseMm':h,'placementMode':'private-reference-only','nativePlacementAllowed':False,'supportVerified':False,'assemblyInsertionModeled':False,'manufacturerEndorsement':False,'dimensionScope':'base/pole/height/shoulder/section circumference references only; body depth/offset/shape proxy'}.items():root[k]=v
            def mat(name,c,metal,rough):
                m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*c,1)
                p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
                return m
            black=mat('Independent matte black PP reference',(.025,.027,.029),0,.48)
            steel=mat('Neutral steel hairline appearance proxy',(.45,.47,.49),.72,.35)
            def cube(name,loc,size,m):
                bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size
                bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);o.parent=root;return o
            def cyl(name,z0,z1,r,m):
                req(z1>z0,'positive height')
                bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=z1-z0,location=(0,0,(z0+z1)/2));o=bpy.context.object;o.name=name;o.data.materials.append(m);o.parent=root
                return o
            base=cube('Base plate 300x300, thickness proxy6mm',(0,0,.003),(.300,.300,.006),steel)
            flange=cyl('Decorative pole collar proxy',.006,.011,.026,steel)
            lower=(h-840)/1000
            pole=cyl('Visible 22mm stand pipe, insertion not modeled',.011,lower,.011,steel)
            v,faces,meta=body_mesh(n)
            me=bpy.data.meshes.new('Original abstract two-thigh retail display form');me.from_pydata(v,[],faces);me.update()
            req(not me.validate(verbose=True),'mesh validation must not repair')
            bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
            req(all(e.is_manifold for e in bm.edges),'body manifold');req(bm.calc_volume(signed=True)>0,'positive orientation')
            bm.to_mesh(me);bm.free();me.calc_loop_triangles()
            req(all(p.area>1e-12 for p in me.polygons),'nondegenerate polygons')
            body=bpy.data.objects.new('Unclothed arm-free generic torso and truncated thighs',me);sc.collection.objects.link(body);body.location.z=lower;body.parent=root;body.data.materials.append(black)
            for p in me.polygons:p.use_smooth=lod!='far'
            # Four objects; source dimensions remain separated from proxy envelope.
            objs=[base,flange,pole,body];pts=[];count=0
            for o in objs:
                bpy.context.view_layer.update();o.data.calc_loop_triangles();count+=len(o.data.loop_triangles);pts.extend(o.matrix_world@q.co for q in o.data.vertices)
            lo=[min(x[k]for x in pts)*1000 for k in range(3)];hi=[max(x[k]for x in pts)*1000 for k in range(3)]
            req(abs(lo[2])<.1 and abs(hi[2]-h)<.1 and count<=CAPS[lod],'height/budget')
            path=out/f'torso-h{h}-{lod}.glb';req(not path.exists(),'fresh file')
            bpy.ops.export_scene.gltf(filepath=str(path.resolve()),export_format='GLB',export_apply=True,export_extras=True)
            data=path.read_bytes();magic,ver,total,nj,chunk=struct.unpack_from('<4sIIII',data)
            req(magic==b'glTF'and ver==2 and total==len(data)and chunk==0x4e4f534a,'raw GLB')
            j=json.loads(data[20:20+nj]);req(not any(x.get('uri')for k in ('images','buffers')for x in j.get(k,[])),'no external resource')
            rawcount=sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes']for p in m['primitives'])
            req(rawcount==count,'raw exact count');req(sum(len(m['primitives'])for m in j['meshes'])<=4,'draw cap')
            rec['rows'].append({'heightPoseMm':h,'lod':lod,'sha256':H(data),'bytes':len(data),'triangles':count,'proxyBoundsMm':[lo,hi],
              'sourceHeightMm':h,'baseWDMm':[300,300],'bodyHeightMm':840,'shoulderWidthMm':390,'standDiameterMm':22,'requiredMinInsertionMmSource':150,'actualInsertionModeled':False,'sections':meta})
            save()
    req(len(rec['rows'])==9,'complete all three poses three LODs')
    rec['terminal']='CAPTURED_PRIVATE_TORSO_RAW_PENDING_INDEPENDENT_VERIFICATION'
    save()

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=P,required=True);p.add_argument('--permit',type=P,required=True);p.add_argument('--permit-sha',required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    req(a.out.name=='torso-61-810-40-2-private-v001-actual' and not a.out.exists() and not a.out.is_symlink(),'fresh isolated output')
    b=a.permit.read_bytes();req(H(b)==a.permit_sha,'permit hash')
    q=json.loads(b);req(q=={'schema':'private-storeexpress-torso-source-local-generation-permit-v1','action':'generate-nine-raw-proxies-no-render-no-registration','generatorSHA256':H(P(__file__).read_bytes()),'assetId':ASSET,'revision':REV,'heightPosesMm':list(HEIGHTS),'lods':list(LODS)},'exact scoped permit')
    mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
    req(mem>=4500000 and shutil.disk_usage('/tmp').free>=400*1024**2,'resource preflight')
    generate(a.out,a.permit_sha)
if __name__=='__main__':main()
