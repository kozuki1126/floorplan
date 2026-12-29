"""Share exact FOS6 stocked alias source semantics; no scene edits in this helper."""
from pathlib import Path as P
import hashlib,json,ast,importlib.util,collections
import bpy,numpy as np
D=P('/tmp/fos6-stocked-alias-snapshot-v1');F=P('/tmp/fos6-inner204-material-v1');BASE=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene');ROOT=P('/workspace/scratch/ccdb7c42ce26/fos6-stocked-preimport-alias-v1')
def H(p):
 h=hashlib.sha256()
 with P(p).open('rb')as f:
  for x in iter(lambda:f.read(1024*1024),b''):h.update(x)
 return h.hexdigest()
def J(p):return json.loads(P(p).read_bytes())
def norm(v):return json.loads(json.dumps(v,sort_keys=True,ensure_ascii=False,allow_nan=False))
def same(a,b):return norm(a)==norm(b)
def load(p,h):
 assert H(p)==h,(p,H(p),h);spec=importlib.util.spec_from_file_location('fos_alias_exact_'+P(p).stem,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def setup(scene):
 c=load(F/'snapshot-contract-v3.py','2d613d18e1a22fd4a160f22c5f40fbee00178d043c588d59b2d7fcce22d85fd1');ec,hh=c.contract_helpers(scene);return c,ec,hh
def source():
 r=BASE/'receipt.json';s=BASE/'fos6-204-carton-B-reference.blend';a=F/'snapshot-v3-exit2-admission.json';d=D/'source-alias-audit.json'
 assert H(r)=='daf560e0ddc71838d3f67564d5c13a31c613a794500a1346b7adad6068af37d6' and H(s)=='7ba6bfc886ccb38873082a0336584c66ec91c5f7c828616594a4354e99d72f24' and H(a)=='b8eacd0bd1552a04888317b7e7053110dbff04187549bf6c9da080e62565b72d'and H(d)=='53cf662e8f496c005a2626f0232a316ce7a22655eb387b9f95c18d76d1ab7be9'
 oldHold=BASE.parent/'actual-A0/receipt.json';assert H(oldHold)=='62a966a6608a4f6a251e335af07b6845e07c82e95e0ad57fb8dd6d31b45ea106'
 x=J(oldHold);assert x['terminal']=='HOLD_FOS6_CARTON_FRESH_REOPEN_A0'and not x['frames']and x['resourceAtFreshOpen']['MemAvailableKiB']==4460428
 m=J(r);q=J(a);audit=J(d);assert m['terminal']=='MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN' and m['postSnapshotSourceCameraRigExact']and not m['frames']and q['processStatusHoldPreserved']and q['snapshotArtifactReadbackExact']and audit['terminal']=='PASS_FOS6_STOCKED_SNAPSHOT_PACKED_ALIAS_SOURCE_AUDIT_ONLY'
 assert m['static']['innerProps']==204 and m['static']['propTriangles']==4128 and m['static']['sourceTriangles']==99710 and m['static']['supportWitnesses']==2040 and m['static']['grid4Rows']==14400 and m['static']['grid4HistoricalMismatches']==0 and m['variantActive']
 return m,audit,s
def canonical_map(audit):
 m={x['name']:g['canonicalImageName']for g in audit['groups']for x in g['members']};assert len(m)==345 and len(set(m.values()))==16;return m
def closure_norm(v):
 return sorted([{**x,'uses':sorted(x['uses'])}for x in v],key=lambda x:x['name'])
def alias_expected_closure(m,audit):
 rows={x['name']:x for x in m['snapshotSourceContract']['sourceAndPropPackedImageClosure']};out=[]
 for g in audit['groups']:
  names=[x['name']for x in g['members']];rep=rows[g['canonicalImageName']];uses=[]
  for n in names:
   x=rows[n];assert all(x[k]==rep[k]for k in ('source','size','colorspace','alphaMode','packedFiles'));uses+=x['uses']
  out.append({**rep,'uses':sorted(uses)})
 assert len(out)==16 and sum(len(x['uses'])for x in out)==516
 return closure_norm(out)
def expected_mat_sig(hh,objs,aliasMap):
 # Exact V1 mat signature only changes node.image.name to its predeclared equivalent.
 p=F/'carton-material-actual.py';assert H(p)=='57fb828b00eb16263474485de4287cb0553d625b98c1e16a4381d322cf36a1e0';root=ast.parse(p.read_text());tail=next(x.value.value for x in root.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in x.targets))
 node=next(x for x in ast.walk(ast.parse(tail))if isinstance(x,ast.FunctionDef)and x.name=='mat_sig');s=ast.unparse(node);old="getattr(getattr(nd, 'image', None), 'name', None)";new="canonical_name(getattr(getattr(nd, 'image', None), 'name', None))";assert s.count(old)==1
 ns=dict(hh);ns['canonical_name']=lambda n:aliasMap[n]if n is not None else None;exec(compile(s.replace(old,new),'exact material image name normalized','exec'),ns);return ns['mat_sig'](objs)
def metadata(im):
 keys=('source','alpha_mode','file_format','use_view_as_render','seam_margin','is_float','channels','depth','use_half_precision','use_multiview','views_format')
 return {'size':list(im.size),'colorspace':im.colorspace_settings.name,'props':{k:getattr(im,k)for k in keys if hasattr(im,k)},'packedFiles':[{'bytes':len(f.packed_file.data),'sha256':hashlib.sha256(f.packed_file.data).hexdigest()}for f in im.packed_files]}
def pixels_sha(im):
 n=len(im.pixels);assert n==int(im.size[0])*int(im.size[1])*4 and n<=512*512*4
 x=np.empty(n,np.float32);im.pixels.foreach_get(x);assert np.isfinite(x).all()
 return hashlib.sha256(x.tobytes()).hexdigest()
def node_props(n):
 def vals(o,keys):
  a={}
  for k in keys:
   if not hasattr(o,k):continue
   v=getattr(o,k);a[k]=list(v)if hasattr(v,'__len__')and not isinstance(v,str)else v
  return a
 assert n.type=='TEX_IMAGE'
 return {'node':vals(n,('interpolation','extension','projection','projection_blend')),'imageUser':vals(n.image_user,('frame_current','frame_duration','frame_offset','frame_start','use_cyclic','use_auto_refresh','multilayer_layer','multilayer_pass','multilayer_view','tile')),'textureMapping':vals(n.texture_mapping,('vector_type','translation','rotation','scale','min','max','use_min','use_max','mapping_x','mapping_y','mapping_z')),'colorMapping':vals(n.color_mapping,('blend_type','blend_color','blend_factor','brightness','contrast','saturation','use_color_ramp'))}
def node_roster(groups):
 mats={m for o in groups['sourceMesh']+groups['oldInnerProps']for m in o.data.materials if m}
 rows={};refs={}
 for m in sorted(mats,key=lambda q:q.name):
  if not m.node_tree:continue
  for n in sorted(m.node_tree.nodes,key=lambda q:q.name):
   im=getattr(n,'image',None)
   if im:
    k=(m.name,n.name);assert k not in rows
    rows[k]={'material':m.name,'node':n.name,'image':im.name,'sampling':node_props(n)};refs[k]=n
 return rows,refs
def node_rows(rows):return [rows[k]for k in sorted(rows)]
def expected_node_rows(rows,aliasMap):
 return [{**r,'image':aliasMap[r['image']]}for r in node_rows(rows)]
def validate_current_sources(m,scene,c,ec,hh):
 names=m['sourceOwnerNames'];g=c.groups_scene(scene,names['sourceMesh'],names['oldInnerProps']);target=set(m['targetIDs']);slots=m['targetSlots'];assert c.exact_slots(g,target,slots,True)
 state=c.capture(scene,g,target,m['snapshotSourceContract']['sourceOwnerMap'],hh,ec,m['static']);assert c.same(state,m['snapshotSourceContract'])
 return g,target,state

def expected_original_mat_sig(hh,objs,originalByNode):
 # Known exact V3 original actual material/node usage; reverse only alias image-name identity
 # in signature. No actual slot or node mutation, no normalization of material names.
 p=F/'carton-material-actual.py';assert H(p)=='57fb828b00eb16263474485de4287cb0553d625b98c1e16a4381d322cf36a1e0';root=ast.parse(p.read_text());tail=next(x.value.value for x in root.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in x.targets))
 node=next(x for x in ast.walk(ast.parse(tail))if isinstance(x,ast.FunctionDef)and x.name=='mat_sig');s=ast.unparse(node);old="getattr(getattr(nd, 'image', None), 'name', None)";new="original_name(m.name, nd.name) if getattr(nd, 'image', None) is not None else None";assert s.count(old)==1
 ns=dict(hh);ns['original_name']=lambda m,n:originalByNode[(m,n)];exec(compile(s.replace(old,new),'exact material image name original-slot restoration','exec'),ns);return ns['mat_sig'](objs)
def preimport_groups(m,audit,g):
 # Actual private import may use different canonical image names. Map by exact current packed bytes
 # and metadata, plus original per-material/node usage, never by guessed Blender name.
 by={x['name']:x for x in m['snapshotSourceContract']['sourceAndPropPackedImageClosure']};groups=audit['groups'];assert len(bpy.data.images)==len(groups)==16
 actual={im.name:metadata(im)for im in bpy.data.images};groupToName={};used=set()
 for q in groups:
  rep=by[q['canonicalImageName']];matches=[n for n,v in actual.items()if v['props']['source']==rep['source'] and v['size']==rep['size'] and v['colorspace']==rep['colorspace'] and v['props']['alpha_mode']==rep['alphaMode'] and v['packedFiles']==rep['packedFiles']]
  assert len(matches)==1 and matches[0]not in used;used.add(matches[0]);groupToName[q['canonicalImageName']]=matches[0]
 assert len(used)==16
 origToNew={x['name']:groupToName[q['canonicalImageName']]for q in groups for x in q['members']};assert len(origToNew)==345 and len(set(origToNew.values()))==16
 originalByNode={tuple(u):row['name']for row in by.values()for u in row['uses']};assert len(originalByNode)==516
 rows,refs=node_roster(g);assert set(rows)==set(originalByNode)
 for k,row in rows.items():assert row['image']==origToNew[originalByNode[k]]
 witnesses=[]
 for q in groups:
  n=groupToName[q['canonicalImageName']];im=bpy.data.images[n];expectedKeys={k for k,original in originalByNode.items()if origToNew[original]==n};assert im.users==len(expectedKeys)and not im.use_fake_user
  witnesses.append({'canonical':q['canonicalImageName'],'aliasedImageName':n,'memberCount':q['logicalCount'],'packedSHA':q['packedSHA'],'rawPNGDecodedRGBA_SHA':q['decodedRawPNG_RGBA_SHA'],'actualBlenderFloatPixelsSHA':pixels_sha(im),'actualMetadata':actual[n],'rawCanonicalIndex':q['members'][0]['canonicalIndex'],'actualShaderUses':[list(k)for k in sorted(expectedKeys)]})
 return origToNew,originalByNode,node_rows(rows),witnesses
