"""Generate 3 independent nominal-only GLBs using Blender 4.x+.
Run: blender -b -t 1 --factory-startup --python generate.py -- --output DIR --explicit-nominal-reference
No actual asset registry, exact product finish, measured weave or food.
"""
import argparse, pathlib, sys, json, math, zlib, struct, binascii
import bpy
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import geometry, check, PROFILE
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-nominal-reference',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
assert a.explicit_nominal_reference
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False)
def chunk(tag,data):
    return struct.pack('>I',len(data))+tag+data+struct.pack('>I',binascii.crc32(tag+data)&0xffffffff)
def texture(target,w,h,wall):
    # Authored approximate PP weave. No product image is used; bytes are intended sRGB.
    # Longer strands along rows, subtle interlock, not measured strip pitch/section.
    rows=[]
    for y in range(h):
        row=bytearray([0])
        for x in range(w):
            u=x/w;v=y/h
            if wall:
                U=u*40;V=v*8
            else:
                U=u*50;V=v*25
            i=int(U);j=int(V);fu=U-i;fv=V-j
            # Soft-edged strand relief with alternating crossings; prevent a checkerboard impostor.
            cross=((i+j)&1)
            ridge=math.sin(math.pi*fv)**0.6
            passband=(math.sin(math.pi*fu)**2)*(0.45+0.55*cross)
            subtle=math.sin(2*math.pi*(U*.137+V*.087))*0.7
            q=round(23+18*ridge+7*passband+subtle)
            row.extend((q,q,q))
        rows.append(bytes(row))
    data=b''.join(rows)
    target.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(data,9))+chunk(b'IEND',b''))
floor=out/'AUTHORED-weave-floor-srgb.png'; wall=out/'AUTHORED-weave-wall-srgb.png'
texture(floor,512,320,False);texture(wall,512,128,True)
def mat(name,path=None):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.62;p.inputs['Metallic'].default_value=0
    p.inputs['Base Color'].default_value=(.021,.021,.021,1)
    if path:
        im=bpy.data.images.load(str(path),check_existing=False);im.colorspace_settings.name='sRGB';im.pack()
        n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;n.interpolation='Linear';n.extension='REPEAT'
        m.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
    return m
receipt=[]
for lod in ('near','mid','far'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    v,f=geometry(lod);proof=check(lod)
    me=bpy.data.meshes.new('nominal_open_shallow_shell');me.from_pydata([[q/1000 for q in p] for p in v],[],f);me.update()
    assert not me.validate(verbose=False,clean_customdata=False)
    ob=bpy.data.objects.new('BB-4025-BK_EMPTY_NOMINAL_UNADOPTED',me);bpy.context.collection.objects.link(ob)
    ob['sourceSku']='BB-4025-BK / 010B25BK';ob['scope']='nominal-only; weave and section approximate; empty; no floor/support/load/hygiene/registry'
    ob['nominalMm']='400x250x35'
    m=len(v[:-2])//len(PROFILE)
    if lod=='far':
        me.materials.append(mat('black_pp_approx_far'))
    else:
        me.materials.append(mat('woven_pp_floor_approx',floor));me.materials.append(mat('woven_pp_wall_approx',wall))
        uv=me.uv_layers.new(name='original_procedural_weave_uv')
        outer=v[3*m:4*m];distance=[0.0]
        for ii in range(m): distance.append(distance[-1]+math.dist(outer[ii],outer[(ii+1)%m]))
        # Authored illustrative UV: floor follows x/y, exterior/interior ring follows contour perimeter and z.
        # Cardinal rectangular contour parameter uses ring index, with explicit seam unwrapping.
        for poly in me.polygons:
            iswall=poly.index<2*m*(len(PROFILE)-1);poly.material_index=int(iswall)
            inds=[me.loops[i].vertex_index for i in poly.loop_indices]
            pos=[i%m for i in inds]
            seam=iswall and min(pos)==0 and max(pos)==m-1
            for li,vi in zip(poly.loop_indices,inds):
                x,y,z=v[vi]
                if iswall:
                    u=distance[m if seam and vi%m==0 else vi%m]/distance[-1]
                    # 40 cells per texture tile around approximately 1.25m perimeter: 4 repetitions.
                    uv.data[li].uv=(4*u,z/35)
                else: uv.data[li].uv=((x+200)/400,(y+125)/250)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
    bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
    size=(out/(lod+'.glb')).stat().st_size
    assert size<=1048576,size
    receipt.append(dict(proof,glbBytes=size,materials=len(me.materials)))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
