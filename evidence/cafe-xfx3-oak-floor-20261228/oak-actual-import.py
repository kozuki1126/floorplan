"""Oak-floor actual importer graph only; no render or source mutation."""
import bpy,sys,pathlib,hashlib,json,argparse,importlib.util,struct,math
P=pathlib.Path
H=lambda b:hashlib.sha256(b).hexdigest()
RAW='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
NATIVE='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'
HELPER='d0b7cc997bc5fa00045cf34038ba05cf68e1cf76040c04f26408db64aee91def'
ROLES={'roughness':'58d27a5f0db19d323a580ba1be417c34169e4e1702452063236026732e8a8372','base':'321f3e2f10ac160b3ae4b96dad1b662dffd138fd8fb45725d3e96bfea35ed23f','normal':'eb9cb47f3f6b7a2076948b1f0ffcd2cc98543dc61477fcc18863e0ec4fd9c50f'}
SCALE=(5.,6.388888888888888,1.);OFFSET=(0.,1-SCALE[1],0.);BASE=(.8227857543924378,.6653872982754769,.46207699964472876,1.)
def need(x,m):
 if not x:raise ValueError(m)
def exact(p,h):
 b=p.read_bytes();need(H(b)==h,'exact input '+str(p));return b
def close(q,w):return len(q)==len(w) and max(abs(a-b)for a,b in zip(q,w))<=1e-6
def from_link(sock):
 need(len(sock.links)==1,'one source link '+sock.name);return sock.links[0].from_node,sock.links[0].from_socket
def direct(sock,node,out):
 n,o=from_link(sock);need(n==node and o.name==out,'exact source link '+sock.name+' '+out)
def vec(a):return [float(v)for v in a]
def main():
 p=argparse.ArgumentParser()
 for k in ('raw','native','helper','out'):p.add_argument('--'+k,type=P,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output')
 r=dict(terminal='HOLD_OAK_ACTUAL_IMPORT_LINKS',scope='Actual existing authored oak source material semantic graph/geometry audit only; no render, no manufacturer or native/ordinary mutations, no whole visual acceptance.')
 try:
  need(bpy.app.version_string=='4.3.2','Blender version')
  raw=exact(a.raw,RAW);native=json.loads(exact(a.native,NATIVE));need(native['project']['floorFinish']=='oak','native authored oak finish')
  l=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+l]);bin=raw[28+l:]
  need(g['nodes'][2]['name']=='Shell_Floor' and g['nodes'][2]['mesh']==0 and len(g['meshes'][0]['primitives'])==1,'exact raw floor')
  mat=g['materials'][0];pbr=mat['pbrMetallicRoughness'];need(close(pbr['baseColorFactor'],BASE) and pbr['metallicFactor']==0 and pbr['roughnessFactor']==1 and mat['normalTexture']['scale']==.14,'source raw material exact factors')
  for role,t in [('roughness',pbr['metallicRoughnessTexture']),('base',pbr['baseColorTexture']),('normal',mat['normalTexture'])]:
   need(t['texCoord']==0 and t['extensions']['KHR_texture_transform']=={'scale':list(SCALE[:2])},'source raw transform '+role)
   im=g['images'][g['textures'][t['index']]['source']];v=g['bufferViews'][im['bufferView']];src=bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
   need(H(src)==ROLES[role] and src[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',src,16)==(512,512),'source embedded image exact '+role)
  exact(a.helper,HELPER);spec=importlib.util.spec_from_file_location('graph_helper',a.helper);h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.raw));bpy.context.view_layer.update();objs=list(bpy.context.scene.objects)
  floor=[o for o in objs if o.name=='Shell_Floor' and o.type=='MESH'];need(len(floor)==1,'one native floor object');o=floor[0];need(len(o.material_slots)==1,'one source floor slot');m=o.material_slots[0].material
  users=[v.name for v in objs if v.type=='MESH' and any(s.material==m for s in v.material_slots)]
  need(users==['Shell_Floor'],'floor material unique user')
  d=o.data;d.calc_loop_triangles();need(len(d.loop_triangles)==12 and len(d.uv_layers)==1,'source floor triangulation and UV count')
  # Check actual top-plane geometry and UV conversion against explicit raw source UV corners.
  uv=d.uv_layers[0];witness={}
  for poly in d.polygons:
   if (o.matrix_world.to_3x3().inverted().transposed()@poly.normal).normalized().z<.99:continue
   for li in poly.loop_indices:
    v=o.matrix_world@d.vertices[d.loops[li].vertex_index].co
    x,y,z=vec(v);need(abs(z)<=1e-6 and abs(abs(x)-4.5)<=1e-6 and abs(abs(y)-5.75)<=1e-6,'source actual top corners')
    # glTF (X,Z) -> Blender (X,-Z), image origin vertically flipped by importer.
    exp=((x+4.5)/9.,(5.75-y)/11.5)
    actual=vec(uv.data[li].uv);need(close(actual,exp),'actual floor UV corner mapping');witness[(x,y,z)]=actual
  # Four world top corners are mandatory.
  r['floor']=dict(object=o.name,mesh=h.geo(o),material=h.material(m),uniqueMaterialUsers=users,topUV=[dict(worldM=list(k),uv=v)for k,v in sorted(witness.items())])
  need(len(witness)==4,'4 source top UV corners')
  nodes=list(m.node_tree.nodes);bs=[n for n in nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1,'one actual floor Principled');bs=bs[0]
  tex=[n for n in nodes if n.type=='TEX_IMAGE'];need(len(tex)==3,'three actual floor texture nodes')
  roleNodes={};rows={}
  for n in tex:
   im=n.image;need(im is not None,'image present');packed=[H(q.packed_file.data)for q in im.packed_files]
   role=[k for k,v in ROLES.items()if packed==[v]];need(len(role)==1,'literal packed image bytes exact '+n.name);role=role[0];need(role not in roleNodes,'unique image role')
   roleNodes[role]=n
   mapn,mapsock=from_link(n.inputs['Vector']);need(mapn.type=='MAPPING' and mapn.vector_type=='POINT' and mapsock.name=='Vector','mapping node')
   u,us=from_link(mapn.inputs['Vector']);need(u.type=='UVMAP' and u.uv_map==uv.name and us.name=='UV','source UV binding')
   need(close(mapn.inputs['Location'].default_value,OFFSET)and close(mapn.inputs['Scale'].default_value,SCALE)and close(mapn.inputs['Rotation'].default_value,(0,0,0)),'KHR transform exact '+role)
   need(list(im.size)==[512,512] and n.extension=='REPEAT' and im.colorspace_settings.is_data==(role!='base') and (role!='base' or im.colorspace_settings.name=='sRGB'),'source image color space/size/repeat '+role)
   rows[role]=dict(image=im.name,packedSHA=packed,colorSpace=im.colorspace_settings.name,isData=im.colorspace_settings.is_data,dimensions=list(im.size),mapping=dict(scale=vec(mapn.inputs['Scale'].default_value),offset=vec(mapn.inputs['Location'].default_value),rotation=vec(mapn.inputs['Rotation'].default_value),uvLayer=u.uv_map))
  r['imageRoleLinks']=rows;need(set(roleNodes)==set(ROLES),'all three exact source roles')
  mix,mixsock=from_link(bs.inputs['Base Color']);need(mix.type=='MIX' and mix.data_type=='RGBA' and mix.blend_type=='MULTIPLY' and mix.inputs['Factor'].default_value==1 and close(mix.inputs[7].default_value,BASE),'base factor multiply');direct(mix.inputs[6],roleNodes['base'],'Color')
  sep,ss=from_link(bs.inputs['Roughness']);need(sep.type=='SEPARATE_COLOR' and ss.name=='Green','roughness G');direct(sep.inputs[0],roleNodes['roughness'],'Color')
  mn,ms=from_link(bs.inputs['Metallic']);need(mn.type=='MATH' and mn.operation=='MULTIPLY' and mn.inputs[1].default_value==0,'metal scalar zero');direct(mn.inputs[0],sep,'Blue')
  norm,ns=from_link(bs.inputs['Normal']);need(norm.type=='NORMAL_MAP' and norm.space=='TANGENT' and abs(norm.inputs['Strength'].default_value-.14)<=1e-6 and ns.name=='Normal','normal tangent strength .14');direct(norm.inputs['Color'],roleNodes['normal'],'Color')
  need(bs.inputs['Alpha'].default_value==1 and not bs.inputs['Alpha'].is_linked and bs.inputs['Transmission Weight'].default_value==0 and not bs.inputs['Transmission Weight'].is_linked,'opaque nontransmissive floor')
  r.update(terminal='PASS_ACTUAL_OAK_EXISTING_SOURCE_LINKS_NOT_RENDERED',allThreeOriginalPackedImagesExact=True,actualKhrMappingExact=True,sourcePbrGraphExact=True,rawSourceSHA=RAW,nativeSourceSHA=NATIVE,rendered=False)
 except Exception as e:r['issue']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('issue'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
