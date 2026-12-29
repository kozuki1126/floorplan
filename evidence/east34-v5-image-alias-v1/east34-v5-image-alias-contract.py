"""East34 private image alias contract, never imports or saves a scene. Exact use and decoded parity."""
import hashlib,json,collections,inspect,numpy as np
def H(b):return hashlib.sha256(b).hexdigest()
def canonical(v):return json.dumps(v,sort_keys=True,separators=(',',':'),allow_nan=False)
def attrs(obj,names):return {k:(list(v)if hasattr(v,'__len__')and not isinstance(v,(str,bytes))else v)for k in names if hasattr(obj,k)for v in [getattr(obj,k)]}
def graph_roles(mat,node):
 nt=mat.node_tree
 def walk(n,out,seen):
  q=[]
  for l in out.links:
   assert l.from_node==n and l.to_node.name not in seen,'cycle or foreign link HOLD'
   t=l.to_node;edge=[n.bl_idname,out.identifier,t.bl_idname,l.to_socket.identifier]
   if t.bl_idname=='ShaderNodeBsdfPrincipled':q.append([edge]);continue
   assert t.bl_idname in ('ShaderNodeSeparateColor','ShaderNodeSeparateRGB','ShaderNodeNormalMap','ShaderNodeMath','ShaderNodeMixRGB','ShaderNodeMix','ShaderNodeInvert','ShaderNodeRGBToBW','ShaderNodeVectorMath'),'unrecognized image semantic path HOLD'
   for o in t.outputs:
    if o.is_linked:
     for rest in walk(t,o,seen|{t.name}):q.append([edge]+rest)
  return q
 roles=[]
 for o in node.outputs:
  if o.is_linked:roles.extend(walk(node,o,{node.name}))
 assert roles,'unconnected image node HOLD'
 return sorted(roles,key=canonical)
def nodes(source):
 mats={s.material for o in source if o.type=='MESH'for s in o.material_slots if s.material};out={}
 for m in sorted(mats,key=lambda m:m.name):
  if not m.node_tree:continue
  for n in sorted(m.node_tree.nodes,key=lambda n:n.name):
   im=getattr(n,'image',None)
   if im is None:continue
   assert n.bl_idname=='ShaderNodeTexImage' and n.image is not None
   key=(m.name,n.name);assert key not in out;out[key]=(m,n,im)
 return out
def node_state(m,n,im):
 sampler=attrs(n,['interpolation','projection','extension','projection_blend'])
 assert set(sampler)=={'interpolation','projection','extension','projection_blend'}
 mapping=attrs(n.texture_mapping,['vector_type','translation','rotation','scale','min','max','use_min','use_max','mapping_x','mapping_y','mapping_z'])
 u=attrs(n.image_user,['frame_current','frame_duration','frame_offset','frame_start','use_cyclic','use_auto_refresh','tile','multilayer_layer','multilayer_pass','multilayer_view'])
 return {'material':m.name,'node':n.name,'originalImage':im.name,'sampler':sampler,'mapping':mapping,'imageUser':u,'roles':graph_roles(m,n),'inputs':sorted([x.identifier, bool(x.is_linked),list(x.default_value)if hasattr(x,'default_value')and hasattr(x.default_value,'__len__')and not isinstance(x.default_value,str)else getattr(x,'default_value',None)]for x in n.inputs),'links':sorted([l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]for l in m.node_tree.links if l.from_node==n or l.to_node==n)}
def image_state(im):
 assert im.source=='FILE'and len(im.packed_files)==1 and not im.is_dirty and not im.is_multiview and not im.use_fake_user
 f=im.packed_files[0].packed_file.data
 return {'source':im.source,'size':list(im.size),'colorspace':im.colorspace_settings.name,'alphaMode':im.alpha_mode,'channels':int(im.channels),'isFloat':bool(im.is_float),'depth':int(im.depth),'type':im.type,'fileFormat':im.file_format,'useViewAsRender':bool(im.use_view_as_render),'useHalfPrecision':bool(im.use_half_precision),'packedBytes':len(f),'packedSHA':H(f)}
def decode(im):
 a=np.empty(len(im.pixels),np.float32);assert a.size==int(im.size[0])*int(im.size[1])*int(im.channels)
 im.pixels.foreach_get(a);assert np.isfinite(a).all();im.buffers_free();return a
def normalized_digests(base,light,source,original):
 d=inspect.getsource(base.digest);old='h.update(node.image.name.encode())';assert d.count(old)==1;d=d.replace(old,'h.update(original[(mat.name,node.name)].encode())')
 s=inspect.getsource(light.supplemental);old='h.update(im.name.encode())';assert s.count(old)==1;s=s.replace(old,'h.update(original[(mat.name,node.name)].encode())')
 bd=dict(base.__dict__,original=original);ld=dict(light.__dict__,original=original);exec(compile(d,'<normalized-base-digest>','exec'),bd);exec(compile(s,'<normalized-supplemental>','exec'),ld)
 return [bd['digest'](source),ld['supplemental'](source)]
def inventory(source):
 ns=nodes(source);states={k:node_state(*v)for k,v in ns.items()};ims={v[2].name:v[2]for v in ns.values()};ist={n:image_state(i)for n,i in ims.items()}
 roles=collections.defaultdict(set)
 for k,row in states.items():roles[row['originalImage']].add(canonical({'sampler':row['sampler'],'roles':row['roles']}))
 groups=collections.defaultdict(list)
 for n,x in ist.items():groups[canonical([x,sorted(roles[n])])].append(n)
 mapping={n:sorted(a)[0]for a in groups.values()for n in a};return ns,states,ims,ist,mapping
def apply(source):
 import bpy
 ns,states,ims,ist,mapping=inventory(source);assert len(ims)==293 and len(set(mapping.values()))<293
 # Require significant actual exact same-state + semantic/sampler groups; otherwise HOLD no partial adoption.
 assert len(set(mapping.values()))<=32,'actual semantic/sampler grouping too fragmented'
 groups=collections.defaultdict(list)
 for n,t in mapping.items():groups[t].append(n)
 decoded={}
 for t,group in sorted(groups.items()):
  ref=decode(ims[t]);decoded[t]=H(ref.tobytes())
  for n in sorted(group):
   if n==t:continue
   assert ist[n]==ist[t]
   x=decode(ims[n]);assert x.dtype==ref.dtype and x.shape==ref.shape and x.tobytes()==ref.tobytes();decoded[n]=H(x.tobytes());del x
  del ref
 assert len(decoded)==293
 # Restrict mutation to these exact image nodes; all other users must not retain candidates.
 for k,(m,node,im)in ns.items():
  t=mapping[im.name]
  if t!=im.name:node.image=ims[t]
 after=nodes(source);assert set(after)==set(ns)
 for k,(m,node,im)in after.items():
  a=node_state(m,node,im);old=states[k];assert a['originalImage']==mapping[old['originalImage']]
  assert {x:y for x,y in a.items()if x!='originalImage'}=={x:y for x,y in old.items()if x!='originalImage'}
 for n,t in mapping.items():
  if n==t:continue
  im=ims[n];assert im.users==0 and not im.use_fake_user; bpy.data.images.remove(im,do_unlink=False)
 assert set(x[2].name for x in nodes(source).values())==set(mapping.values())
 return {'nodeRows':[states[k]for k in sorted(states)],'originalImageRows':ist,'aliasMap':mapping,'decodedFloatSHAByOriginal':decoded,'oldCount':293,'newCount':len(set(mapping.values()))}
def verify(source,r,decodePixels=True):
 ns=nodes(source);states={(v['material'],v['node']):v for v in r['nodeRows']};assert set(ns)==set(states)
 mapping=r['aliasMap'];ist=r['originalImageRows'];decoded=r['decodedFloatSHAByOriginal'];seen=set()
 for k,(m,node,im)in ns.items():
  a=node_state(m,node,im);old=states[k];t=mapping[old['originalImage']];assert im.name==t and image_state(im)==ist[t]
  assert {x:y for x,y in a.items()if x!='originalImage'}=={x:y for x,y in old.items()if x!='originalImage'}
  if t not in seen:
   if decodePixels:
    x=decode(im);assert H(x.tobytes())==decoded[t]
   seen.add(t)
  assert decoded[t]==decoded[old['originalImage']]
 assert len(seen)==r['newCount'];return {(v['material'],v['node']):v['originalImage']for v in r['nodeRows']}
