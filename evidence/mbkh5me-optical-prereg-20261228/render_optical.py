"""CG-only future MBKH optical closure experiment. No model/GLB export or save.
Source exact historical oblique renderer; arm A0/B/A1, new output path.
"""
import hashlib,sys,pathlib,json
P=pathlib.Path(__file__).resolve().parent
f=P/'render_studio_one.py'
assert hashlib.sha256(f.read_bytes()).hexdigest()=='4ebe7d11b64e0cfd8434d3abd67caa674bbb1473e72530a65e0f163d421d96c5'
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==4 and args[0] in ('A0','B','A1')
arm,glb,raw,out=args
assert hashlib.sha256(pathlib.Path(glb).read_bytes()).hexdigest()=='85d92e81289e066a552ab6268e6fb383906dbde2984e0518905c4f1f1cd04d14'
assert hashlib.sha256(pathlib.Path(raw).read_bytes()).hexdigest()=='9b3aedfb60a973d4d2ca827a8ab2dcaadf20c487d3c1f3424d49a0d30854ceb0'
assert not pathlib.Path(out).with_suffix('.optical.json').exists()
sys.argv=sys.argv[:sys.argv.index('--')+1]+['oblique',glb,raw,out]
src=f.read_text()
anchor='before=geom_sig();sourceSHA=sha(src);target='
replacement="""before=geom_sig();sourceSHA=sha(src)
def node_signature(mat):
 return [(n.name,n.bl_idname,[(i.name,repr(getattr(i,'default_value',None))) for i in n.inputs])for n in mat.node_tree.nodes],[(l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in mat.node_tree.links]
glass=bpy.data.materials['glass_proxy'];nt=glass.node_tree
ps=next(n for n in nt.nodes if n.bl_idname=='ShaderNodeBsdfPrincipled')
output=next(n for n in nt.nodes if n.bl_idname=='ShaderNodeOutputMaterial')
assert len(output.inputs['Surface'].links)==1 and output.inputs['Surface'].links[0].from_node==ps
col=tuple(ps.inputs['Base Color'].default_value);rough=float(ps.inputs['Roughness'].default_value);alpha=float(ps.inputs['Alpha'].default_value);ior=float(ps.inputs['IOR'].default_value)
assert max(abs(a-b)for a,b in zip(col[:3],(.83,.88,.90)))<1e-6 and abs(rough-.14)<1e-6 and abs(alpha-.22)<1e-6 and abs(ior-1.5)<1e-6
assert abs(float(ps.inputs['Transmission Weight'].default_value))<1e-9
nontarget={m.name:node_signature(m)for m in bpy.data.materials if m!=glass and m.use_nodes}
oldroles=node_signature(glass)
if arm=='B':
 # Single intervention: surface shader closure only. Keep exact RGB/roughness and imported IOR.
 # Do not claim actual tempered-glass IOR, roughness, tint, thickness or transmission measured.
 new=nt.nodes.new('ShaderNodeBsdfGlass');new.name='CG_ONLY_DIELECTRIC_REFERENCE_NOT_MANUFACTURER';new.distribution='GGX'
 new.inputs['Color'].default_value=(*col[:3],1.0);new.inputs['Roughness'].default_value=rough;new.inputs['IOR'].default_value=ior
 nt.links.remove(output.inputs['Surface'].links[0]);nt.links.new(new.outputs['BSDF'],output.inputs['Surface'])
 assert len(nt.nodes)==len(oldroles[0])+1 and len(nt.links)==len(oldroles[1])
 assert node_signature(glass)[0][:-1]==oldroles[0]
 assert [(l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in nt.links if l.to_node!=output or l.to_socket!=output.inputs['Surface']]==[a for a in oldroles[1]if not(a[2]==output.name and a[3]=='Surface')]
else:assert node_signature(glass)==oldroles
assert all(node_signature(bpy.data.materials[k])==v for k,v in nontarget.items())
assert geom_sig()==before
opticalReceipt=dict(arm=arm,originalAlpha=alpha,originalBaseColor=col,roughness=rough,iorAssumed=ior,change='CG_ONLY_SURFACE_CLOSURE_ALPHA_PROXY_TO_GGX_DIELECTRIC' if arm=='B' else 'none',scope='closed historical model; manufacturer optical constants unknown; no registered GLB modifications')
target="""
assert src.count(anchor)==1;src=src.replace(anchor,replacement)
tail="bpy.ops.render.render(write_still=True);assert out.exists()and sha(src)==sourceSHA and geom_sig()==before"
replace=tail+"\nassert all(node_signature(bpy.data.materials[k])==v for k,v in nontarget.items())\nassert sha(rec)=='9b3aedfb60a973d4d2ca827a8ab2dcaadf20c487d3c1f3424d49a0d30854ceb0'\nout.with_suffix('.optical.json').write_text(json.dumps(opticalReceipt,indent=2)+'\\n')"
assert src.count(tail)==1;src=src.replace(tail,replace)
exec(compile(src,str(f),'exec'),{'arm':arm})
