"""Independent read-only W5 live passive v4 input closure oracle.
Raw mode is metadata/resource closure only, never live request admission.
ZIP mode checks future actual downloaded artifact; no arbitrary ZIP generation.
"""
import argparse,hashlib,io,json,struct,zipfile,pathlib
def H(b):return hashlib.sha256(b).hexdigest()
def unique(pairs):
 d={}
 for k,v in pairs:
  if k in d:raise ValueError('duplicate JSON key '+k)
  d[k]=v
 return d
def bad_const(v):raise ValueError('invalid JSON constant '+v)
def J(b):return json.loads(b.decode('utf-8'),object_pairs_hook=unique,parse_constant=bad_const)
def fail_if(c,reason):
 if c:raise ValueError(reason)
def i(v,n):return type(v)is int and 0<=v<n
def list0(j,k):
 v=j.get(k,[]);fail_if(not isinstance(v,list),'array '+k);return v
def check_raw(b,d):
 fail_if(len(b)<32 or len(b)>64*1024*1024,'GLB size')
 magic,version,decl,jlen,jtag=struct.unpack_from('<IIIII',b)
 fail_if((magic,version,decl,jtag)!=(0x46546c67,2,len(b),0x4e4f534a)or jlen%4,'GLB header')
 pos=20+jlen;fail_if(pos+8>len(b),'missing BIN')
 n,tag=struct.unpack_from('<II',b,pos)
 fail_if(tag!=0x004e4942 or n%4 or n<=0 or pos+8+n!=len(b),'GLB exact 2 chunks')
 jb=b[20:pos];bb=b[pos+8:];j=J(jb)
 def walk(v,path='$'):
  if isinstance(v,dict):
   for k,x in v.items():
    # This bounded producer is fully bufferView-backed. URI-bearing data
    # or remote files are not silently accepted, even data URIs.
    fail_if(k=='uri','URI forbidden '+path+'.'+k)
    walk(x,path+'.'+k)
  elif isinstance(v,list):
   for k,x in enumerate(v):walk(x,path+'['+str(k)+']')
 walk(j)
 bufs=list0(j,'buffers');fail_if(len(bufs)!=1 or type(bufs[0].get('byteLength'))is not int or not 0<=n-bufs[0]['byteLength']<=3,'BIN binding')
 views=list0(j,'bufferViews');ranges=[]
 for x in views:
  o=x.get('byteOffset',0);s=x.get('byteLength')
  fail_if(x.get('buffer')!=0 or type(o)is not int or type(s)is not int or o<0 or s<=0 or o+s>bufs[0]['byteLength'],'bufferView bound')
  ranges.append((o,o+s))
 ims=list0(j,'images');actual={}
 for x in ims:
  v=x.get('bufferView');mime=x.get('mimeType')
  fail_if(not i(v,len(views))or mime not in ('image/png','image/jpeg'),'embedded image reference')
  o,e=ranges[v];p=bb[o:e]
  fail_if(mime=='image/png' and not p.startswith(b'\x89PNG\r\n\x1a\n')or mime=='image/jpeg'and not p.startswith(b'\xff\xd8\xff'),'embedded image signature')
  actual[v]={'sha256':H(p),'bytes':len(p),'mimeType':mime}
 tex=list0(j,'textures');samplers=list0(j,'samplers')
 for t in tex:
  fail_if(not i(t.get('source'),len(ims))or('sampler'in t and not i(t['sampler'],len(samplers)))or bool(t.get('extensions')),'texture source/sampler; unknown texture extension')
 materials=list0(j,'materials');refs=[]
 def material_roles(v,path):
  if isinstance(v,dict):
   for k,x in v.items():
    if k.lower().endswith('texture') and isinstance(x,dict)and 'index'in x:
     fail_if(not i(x['index'],len(tex)),'material texture index '+path+'.'+k);refs.append({'role':path+'.'+k,'texture':x['index'],'image':tex[x['index']]['source']})
    material_roles(x,path+'.'+k)
  elif isinstance(v,list):
   for k,x in enumerate(v):material_roles(x,path+'.'+str(k))
 for k,x in enumerate(materials):material_roles(x,'material.'+str(k))
 ns=list0(j,'nodes');sc=list0(j,'scenes');active=j.get('scene',0)
 fail_if(not i(active,len(sc))or len(sc[active].get('nodes',[]))!=1,'scene root')
 rootid=sc[active]['nodes'][0];fail_if(not i(rootid,len(ns)),'root index');r=ns[rootid];e=r.get('extras',{})
 fail_if(r.get('name')!='Floorplan_DetailedExportModel' or e.get('projectName')!=d['project']['name']or e.get('storeType')!=d['project']['storeType']or e.get('units')!='meters'or e.get('viewportIndependent')is not True or e.get('exportQuality')!='detailed','root scope')
 fixtures={x['id']:x for x in d['fixtures']};types={x['id']:x for x in d['fixtureTypes']};assets={x['id']:x for x in d['assets']}
 fail_if(len(fixtures)!=len(d['fixtures'])or e.get('importedFixtureCount')!=len(fixtures),'native owner roster')
 seen=set()
 for x in ns:
  x=x.get('extras',{})
  if x.get('importedAssetTransformAuditVersion')!='imported-fixture-transform-v1':continue
  owner=x.get('selectableId')
  fail_if(owner in seen or owner not in fixtures,'fixture owner')
  a=assets[types[fixtures[owner]['fixtureTypeId']]['assetModelId']]
  sha=x.get('importedAssetVerifiedSha256','')
  fail_if(x.get('importedAssetId')!=a['id']or x.get('importedAssetVerifiedLod')!='near'or not a['storageKey'].startswith('builtin:')or len(sha)!=64 or any(q not in '0123456789abcdef'for q in sha)or not a['storageKey'].endswith(sha[:12]),'fixture asset binding')
  seen.add(owner)
 fail_if(seen!=set(fixtures),'fixture owner completeness')
 c=e.get('cgExport',{});ceil=[q['id']for q in d['ceilings']]
 target=[q['id']for q in d['ceilings']if q.get('materialId')=='mat_ceiling_white' and any(m.get('id')=='mat_ceiling_white'and m.get('category')=='ceiling'for m in d['materials'])]
 fail_if(not target or c.get('ceilingPolicy')!='include-registered' or c.get('version')!=1 or c.get('registeredCeilingIds')!=ceil or c.get('includedCeilingIds')!=ceil or 'binarySerializationPolicy'in c or 'tenantAuthoredReference'in c or c.get('passiveCeiling')!={'policy':'passive-registered-white','changedCeilingIds':target,'untouchedCeilingIds':[x for x in ceil if x not in target]},'passive-only scope')
 return {'sha256':H(b),'jsonChunkSha256':H(jb),'binChunkSha256':H(bb),'binaryBytes':n,'views':len(views),'logicalImages':len(ims),'logicalTextures':len(tex),'uniqueEmbeddedImageViews':len(actual),'materials':len(materials),'materialTextureRoleRows':len(refs),'extensionsUsed':j.get('extensionsUsed',[]),'nativeFixtureOwners':len(seen),'passiveCeilings':target,'embeddedImageViews':actual,'nativeAssetReferences':len(assets),'nativeUnderlays':len(d['underlays']),'nativeMaterialImageReferences':sum(bool(m.get('baseColorAssetId'))+bool(m.get('normalAssetId'))for m in d['materials']),'externalUris':0}
def verify_zip_bytes(blob):
 expected=['manifest.json','scene.cg.glb','source.canonical.floorplan.json','walkthrough.floorplan-walkthrough.json','README.txt'];fail_if(type(blob)is not bytes or not 22<=len(blob)<=70*1024*1024,'ZIP size')
 with zipfile.ZipFile(io.BytesIO(blob),'r')as z:
  entries=z.infolist();fail_if([x.filename for x in entries]!=expected,'ZIP exact names/order')
  for x in entries:
   fail_if(x.compress_type!=zipfile.ZIP_STORED or x.date_time!=(1980,1,1,0,0,0)or x.is_dir()or x.flag_bits&1,'ZIP entry profile')
  fail_if(z.testzip()is not None,'ZIP CRC')
  m=J(z.read('manifest.json'));fail_if(m.get('app')!='floorplan-walkthrough-production-package'or m.get('version')!=4 or m.get('scope')!='live-passive-editorial-input-only'or m.get('provenance')!='same-live-native-document-passive-cg-request-v1','manifest profile')
  fail_if(any(m.get(k)is not False for k in ('rendererAdmission','videoAdmission','qualityAdmission')),'false admission')
  files=m['files'];fail_if(set(files)!=set(['scene','canonical','sidecar','readme']),'manifest rows')
  for k,name in zip(['scene','canonical','sidecar','readme'],expected[1:]):
   b=z.read(name);v=files[k];fail_if(v.get('path')!=name or v.get('bytes')!=len(b)or v.get('sha256')!=H(b),'manifest file binding '+name)
  native=z.read(expected[2]);d=J(native);plan=J(z.read(expected[3]));source=m['source'];fail_if(H(native)!=source.get('sha256')or source!=plan.get('source')or source.get('projectId')!=d['project']['id']or source.get('documentVersion')!=4 or source.get('profile')!='native-v4-scene-no-view-time-sha256-v1','source canonical sidecar link')
  raw=check_raw(z.read(expected[1]),d)
  fail_if(raw['jsonChunkSha256']!=files['scene'].get('jsonChunkSha256')or raw['binChunkSha256']!=files['scene'].get('binChunkSha256'),'chunk manifest')
  fail_if(any(m['limitations'].get(k)!=v for k,v in {'render':'not-assessed','collision':'not-assessed','doorState':'not-assessed','video':'none','audio':'none','privatePackagingProps':'not-included','canonicalSourceIsNotOriginalBackup':True}.items()),'limitations')
 return {'terminal':'PASS_V4_ARCHIVE_INPUT_CLOSURE_ONLY_LIVE_REQUEST_NOT_ATTESTED','zipSHA':H(blob),'raw':raw,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
def verify_zip(p):
 return verify_zip_bytes(p.read_bytes())
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--raw',type=pathlib.Path);ap.add_argument('--canonical',type=pathlib.Path);ap.add_argument('--zip',type=pathlib.Path);a=ap.parse_args()
 if a.zip and not(a.raw or a.canonical):v=verify_zip(a.zip)
 elif a.raw and a.canonical and not a.zip:v={'terminal':'PASS_PRIVATE_RAW_EMBEDDED_RESOURCE_CLOSURE_ONLY','canonicalSHA':H(a.canonical.read_bytes()),'raw':check_raw(a.raw.read_bytes(),J(a.canonical.read_bytes())),'liveRequestAdmission':False,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
 else:ap.error('raw+canonical OR zip')
 print(json.dumps(v,indent=2))
if __name__=='__main__':main()
