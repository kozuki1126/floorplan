"""Read exact installed Blender importer and raw GLB; no Blender invocation."""
import hashlib,json,struct
from pathlib import Path
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
I=Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/blender/imp')
p=I/'pbrMetallicRoughness.py';m=I/'material_utils.py'
assert H(p)=='424d0dbb82c23cb09c8296e08302c499a63fc3932ee2b1e1df01fe128a9d465f'and H(m)=='917ec6db3e7d87c8aa9e1649280829d2ada23771e0a09e772509efdbfa2f4190'
a=p.read_text();b=m.read_text()
assert 'factor = mh.pymat.emissive_factor or [0, 0, 0]'in a and "strength = ext.get('emissiveStrength', 1)"in a and 'if factor[0] == factor[1] == factor[2]:'in a and 'strength *= factor[0]'in a and 'factor = [1, 1, 1]'in a and 'strength_socket.default_value = strength'in a and 'if tex_info is None:\n        socket.default_value = [*factor, 1]\n        return'in b
G=Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb');assert H(G)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
with G.open('rb')as f:f.read(12);n,t=struct.unpack('<II',f.read(8));j=json.loads(f.read(n))
x=j['materials'][266];assert x['name']=='Milky polycarbonate inactive diffuser'and not any(k in x for k in ('emissiveFactor','emissiveTexture','extensions'))
o={'terminal':'PASS_STATIC_GLTF_IMPORTER_OFF_SOCKET_REPRESENTATION_ONLY','sourceGLBSHA':H(G),'materialIndex':266,'rawMaterial':x,'importerFiles':{p.name:H(p),m.name:H(m)},'expectedImport':{'color':[1.,1.,1.,1.],'strength':0.,'colorLinked':False,'strengthLinked':False,'effectiveRGB':[0.,0.,0.]},'scope':'static exact source predicts white color×zero strength OFF; no actual Blender probe or render'}
print(json.dumps(o,indent=2))
