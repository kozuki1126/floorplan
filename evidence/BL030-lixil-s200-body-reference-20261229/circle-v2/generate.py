"""LIXIL S-200/BW1 ceramic body only; independent source-reference mesh."""
import bpy, math, sys, json, pathlib, hashlib
from mathutils import Vector
O=pathlib.Path(sys.argv[sys.argv.index('--')+1])
if O.exists():raise SystemExit('output must be fresh')
O.mkdir(parents=True)
# Source: LIXIL official 2026 catalogue p1079 and design sheet p601.
# local body datum z=0 lower ceramic. Exact W560,D460,H530; nominal front rim330
# is drawing reference, not installed FL; all R, thickness, drain diameter and
# taper profiles inferred (NOT manufacturer dimensions). +Y front, -Y wall.
# No faucet, drain fitting, trap, wall brackets, removable rim cover or water.
def rect(w,d,r,n):
    a,b=w/2,d/2
    out=[]
    for cx,cy,s in [(a-r,b-r,0),(-a+r,b-r,90),(-a+r,-b+r,180),(a-r,-b+r,270)]:
        for j in range(n+1):
            ang=math.radians(s+90*j/n)
            out.append((cx+r*math.cos(ang),cy+r*math.sin(ang)))
    return out
def shape(w,d,r,z,back,n):
    pts=rect(w,d,r,n)
    result=[]
    for x,y in pts:
        # source side silhouette: low front rim, single rising ceramic back.
        # transition begins at rear half, smooth inferred curve.
        t=max(0,min(1,(-y/(d/2)-0.32)/0.68))
        t=t*t*(3-2*t)
        result.append((x/1000,y/1000,(z+back*t)/1000))
    return result
def circle(rad,z,n):
    # V2: manufacturer drawing identifies a circular drain, not a rounded square.
    # Keep same LOD count/radius/height and first angular phase; distribute
    # vertices uniformly. No other profile point or size is changed.
    boundary=rect(560,460,72,n)
    phase=math.atan2(boundary[0][1],boundary[0][0])
    k=len(boundary)
    return [(rad*math.cos(phase+2*math.pi*j/k)/1000,
             rad*math.sin(phase+2*math.pi*j/k)/1000,z/1000)
            for j in range(k)]
def mat():
    m=bpy.data.materials.new('BW1_White_Ceramic_Visual_Estimate')
    m.diffuse_color=(0.87,0.86,0.82,1)
    m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(0.87,0.86,0.82,1)
    b.inputs['Roughness'].default_value=0.22
    return m
# outer underside to exterior, high back rim, inner bowl to actual open bore.
# all profiles are modeled shape estimates except bounding dimensions. The
# deliberate separate rings avoid a capped decorative hole or overlapping boxes.
PROFILES=[
    ('circle',25,0),
    (430,326,62,10,0),(450,350,65,30,0),
    (490,392,67,184,0),(520,422,68,278,105),
    (552,452,72,316,189),(560,460,72,330,200),
    (552,452,70,326,196),(532,432,67,318,193),
    (505,406,65,289,163),(468,363,62,209,56),
    (420,310,56,111,0),(340,250,48,49,0),
    ('circle',37,22),('circle',28,16),('circle',25,7)
]
def make(n,lod):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials):
        if m.users==0:bpy.data.materials.remove(m)
    rings=[]
    for p in PROFILES:
        rings.append(circle(p[1],p[2],n) if p[0]=='circle' else shape(*p,n))
    k=len(rings[0]);q=len(rings)
    faces=[(a*k+j,a*k+(j+1)%k,((a+1)%q)*k+(j+1)%k,((a+1)%q)*k+j)
           for a in range(q) for j in range(k)]
    mesh=bpy.data.meshes.new('CeramicOpenDrainReference');mesh.from_pydata(sum(rings,[]),[],faces);mesh.update()
    if mesh.validate(verbose=True):raise RuntimeError('unintended mesh repair')
    ob=bpy.data.objects.new('LIXIL_S-200_BW1_Ceramic_Body_'+lod,mesh)
    bpy.context.collection.objects.link(ob);ob.data.materials.append(mat())
    for p in mesh.polygons:p.use_smooth=True
    ob['scope']='ceramic body only; source envelope; inferred form, not support or plumbing'
    ob['nominalWidthMm']=560;ob['nominalDepthMm']=460;ob['nominalHeightMm']=530
    ob['referenceFrontRimMm']=330;ob['mountFL']='unknown; local asset origin is ceramic bottom'
    ob['drainBoreDiameterMmModeledEstimate']=50
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    return ob
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
rows=[]
for lod,n in [('near',10),('mid',5),('far',2)]:
    ob=make(n,lod)
    p=O/f'lixil-s200-bw1-body-{lod}.glb'
    bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',use_selection=True,
        export_yup=True,export_apply=False,export_extras=True,export_materials='EXPORT')
    ob.data.calc_loop_triangles()
    rows.append({'lod':lod,'triangles':len(ob.data.loop_triangles),'file':p.name,'size':p.stat().st_size,'sha256':sha(p)})
    if lod=='near':
        bpy.ops.wm.save_as_mainfile(filepath=str(O/'lixil-s200-bw1-body-near.blend'))
(O/'generation.json').write_text(json.dumps({'terminal':'SOURCE_REFERENCE_BODY_CIRCULAR_DRAIN_V2_GENERATED_ONLY','sourceSku':'S-200/BW1','exactSourceEnvelopeMm':[560,460,530],'bodyOrigin':'local ceramic bottom, not FL','inferredDrainDiameterMm':50,'excluded':['LF-7K-19-U','SF-20SAF-P','SF-10E','rim cover','water','mount/host'], 'rows':rows,'installationAdmission':False,'nativeAdmission':False},indent=2)+'\n')
