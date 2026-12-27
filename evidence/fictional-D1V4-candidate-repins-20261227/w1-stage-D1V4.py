"""W1 source-only private stage. Read-only dry-run default, no build or browser."""
import argparse,hashlib,json,os,shutil,tempfile
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('--root',type=Path,required=True);P.add_argument('--stage',type=Path,required=True);P.add_argument('--apply',action='store_true');a=P.parse_args()
R=a.root.resolve();S=a.stage.resolve();D=R.parent/'restore-deps/node_modules'
assert R.name=='floorplan-recovered-repo' and S.name=='fictional-w1-zone-floor-private-D1V4' and R.parent==S.parent and R!=S and R.is_dir() and not S.exists() and D.is_dir()
F=json.loads("{\"src/components/ThreePreview.tsx\":{\"preSHA256\":\"38a903d02c00028b0cb42da0fba139d68743442feabc26b23c6f2e0d1f5b23da\",\"postSHA256\":\"a854d2656a9206659454260c18336bbacca701fc09f0e549523e5c4ecc0183ad\",\"preGit\":\"7c03ada5c7d9bc3413a23c5a86a751dabe33e6e2\",\"postGit\":\"b9f5801be0fe3c902f6355859480949bb3cf4b52\",\"preBytes\":1409238,\"postBytes\":1409904},\"src/components/ThreePreview.test.ts\":{\"preSHA256\":\"186a9a91fc1fd389be85b67eb43f457fdb51bfbcc2e7ce011d5408842f511eb7\",\"postSHA256\":\"8462cabf8cea0a81ff1b05ed69852daa71cd8bd333581fe1a9ca85843d7c870d\",\"preGit\":\"4469c969f930f8cf5551f52d62402791a87d9813\",\"postGit\":\"ca6ea37668b5dc0e65530225acb9cc2ea31e2c12\",\"preBytes\":845436,\"postBytes\":850235}}")
EDITS=json.loads("[[\"    if (surface) {\\n      const surfaceMaterial = new THREE.MeshStandardMaterial({\",\"    if (surface) {\\n      // Zone.kind/color describe planning, not a physically authored flooring finish.\\n      // In explicit live CG views retain the same surface as a non-drawing pick proxy;\\n      // Work/coordination and policy-free detailed artifact construction stay unchanged.\\n      const surfacePickOnly = renderingPolicy?.intent === 'viewing' && current.presentationView;\\n      const surfaceMaterial = new THREE.MeshStandardMaterial({\"],[\"      const zoneSurface = flatPolygonMesh(zonePolygon(zone), 0.006, project, surfaceMaterial);\\n      zoneSurface.receiveShadow = true;\\n      zoneSurface.name = `Zone_Surface_${safeObjectName(zone.name)}`;\\n      zoneSurface.userData = { zoneId: zone.id, selectableType: 'zone', selectableId: zone.id, kind: zone.kind, presentationSurface: true };\",\"      if (surfacePickOnly) {\\n        surfaceMaterial.visible = false;\\n        surfaceMaterial.colorWrite = false;\\n        surfaceMaterial.depthWrite = false;\\n      }\\n      const zoneSurface = flatPolygonMesh(zonePolygon(zone), 0.006, project, surfaceMaterial);\\n      zoneSurface.receiveShadow = !surfacePickOnly;\\n      zoneSurface.name = `Zone_Surface_${safeObjectName(zone.name)}`;\\n      zoneSurface.userData = { zoneId: zone.id, selectableType: 'zone', selectableId: zone.id, kind: zone.kind, presentationSurface: true,\\n        ...(surfacePickOnly ? { pickProxy: true, exportExcluded: true, sourceTruth: 'planning-zone-pick-only' } : {}),\\n      };\"]]")
TEST="describe('ThreePreview W1 planning surfaces versus project flooring', () => {\n  // The existing semantic colors remain useful in Work. Explicit CG viewing should\n  // retain floor geometry, real finish, and pointer/keyboard identities without drawing them.\n  it.each([\n    ['work', 'viewing', 'detailed', false],\n    ['coordination', 'viewing', 'detailed', false],\n    ['presentation', 'viewing', 'detailed', true],\n    ['walkthrough', 'viewing', 'detailed', true],\n    ['presentation', 'viewing', 'fast', false],\n    ['work', 'editing', 'fast', false],\n    ['presentation', 'artifact', 'detailed', false],\n    ['work', 'artifact', 'detailed', false],\n  ] as const)('preserves shell and exact zone selection for %s / %s / %s', (template,intent,lod,pickOnly) => {\n    const project = {...createDefaultProject('restaurant'), floorElevation: 0, floorFinish: 'concrete' as const};\n    const levels: Level[] = [{id:'w1-ground',name:'1F',elevation:0,height:3,locked:false}];\n    const zone: Zone = {id:'w1-kitchen',levelId:levels[0].id,name:'W1 kitchen',kind:'kitchen',x:1,y:1,width:2,depth:2,color:'#d19c73',locked:false,required:true,notes:''};\n    const settings: ViewSettings = {...DEFAULT_VIEW_SETTINGS,template,showGrid:false,showShadows:false,\n      layers:{...DEFAULT_VIEW_SETTINGS.layers,spaces:true,walls:false,openings:false,fixtures:false,ceilings:false,obstacles:false,annotations:false}};\n    const policy = intent === 'artifact' ? undefined : deriveRenderingPolicy({intent,viewSettings:settings,fixtureCount:0,requestedLod:lod});\n    const root = new THREE.Group(), helpers = new THREE.Group();\n    buildStackedStoreModel(root,helpers,project,levels,levels[0].id,[zone],[],[],[],[],[],DEFAULT_MATERIALS,settings,lod,1,\n      () => new THREE.MeshStandardMaterial(),policy);\n    root.updateMatrixWorld(true);\n    const floor = root.getObjectByName('Shell_Floor') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;\n    expect(floor).toBeDefined();expect(floor.visible).toBe(true);expect(floor.material.visible).toBe(true);\n    expect(floor.material.color.getHexString()).toBe('dacdb9');expect(floor.geometry.attributes.position.count).toBeGreaterThan(3);\n    expect(floor.material.userData.architecturalFloorPbrPreserved).toBe(true);expect(floor.userData.exportExcluded).toBeUndefined();\n    const surfaces: THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[] = [], tints: THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[] = [];\n    root.traverse(obj=>{if(obj instanceof THREE.Mesh&&obj.userData.zoneId===zone.id){if(obj.userData.presentationSurface)surfaces.push(obj);else if(obj.userData.areaSqm!==undefined)tints.push(obj);}});\n    const cg = template==='presentation'||template==='walkthrough';\n    expect(tints).toHaveLength(cg?0:1);if(!cg)expect(tints[0].material.opacity).toBe(.045);\n    expect(surfaces).toHaveLength(lod==='detailed'?1:0);\n    if(lod==='detailed'){\n      const surface=surfaces[0];\n      expect(surface.material.opacity).toBe(.94);expect(surface.material.visible).toBe(!pickOnly);\n      expect(surface.material.colorWrite).toBe(!pickOnly);expect(surface.material.depthWrite).toBe(!pickOnly);\n      expect(surface.receiveShadow).toBe(!pickOnly);expect(surface.castShadow).toBe(false);\n      expect(surface.userData.exportExcluded).toBe(pickOnly?true:undefined);\n      expect(surface.userData.pickProxy).toBe(pickOnly?true:undefined);\n      expect(isObjectRaycastable(surface)).toBe(true);expect(resolveSelectionFromIntersection({object:surface})).toEqual({type:'zone',id:zone.id});\n      const count=surface.geometry.attributes.position.count;expect(count).toBe(6);\n      const x=zone.x+zone.width/2-project.frontage/2,z=zone.y+zone.depth/2-project.depth/2;\n      const hits=[...new THREE.Raycaster(new THREE.Vector3(x,3,z),new THREE.Vector3(0,-1,0)).intersectObject(surface),...new THREE.Raycaster(new THREE.Vector3(x,-3,z),new THREE.Vector3(0,1,0)).intersectObject(surface)];\n      expect(hits.length).toBeGreaterThan(0);expect(hits.every(hit=>resolveSelectionFromIntersection(hit)?.id===zone.id)).toBe(true);\n      const presentation=createLevelPresentationState();applyLevelPresentation(root,helpers,levels[0].id,'all',presentation,true);\n      expect(surface.material.visible).toBe(!pickOnly);restoreLevelPresentation(presentation);\n      expect(surface.material.visible).toBe(!pickOnly);\n      const staged=createGlbExportStaging(root,createLevelPresentationState());\n      expect(staged.root.getObjectByName(surface.name)?.visible).toBe(!pickOnly);\n      expect(staged.root.getObjectByName('Shell_Floor')?.visible).toBe(true);staged.dispose();\n    }\n    expect(selectable3DEntities(levels[0].id,[zone],[],[],[],[],[],settings.layers)).toEqual([{type:'zone',id:zone.id}]);\n    disposeTree(root);disposeTree(helpers);\n  });\n});\n\n"
A_SRC='5dddb026ec330dde4c3b7b758d4fe950dc8f33bbef748186ea04c9a293c0ff81';B_SRC='ae2f8ccc50f642663ad3a64353e7b550aefaccf26747450201a475f1d9ea2ba0';DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168';BUILD='8e6ad1fba6faf4a40398db9dd73942a3ff4498145afdefe8f242bdcf1013e7d1';DIST='c606ae86bc52101e1d3b838ece6716e4aad09f71b8461060d1a714c70b5db67e'
GUARDS={'src/types.ts':'81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551','src/lib/renderingPolicy.ts':'045efe9cc620f16241d4113e23ca32a56fe30c67450ff9ef5a226a26f6deea58','src/components/ViewPanel.tsx':'a5e14898fedeb6540212389940e7b4bd36af7478b6cc5439bf28870eda14d23c','src/components/ExportPanel.tsx':'f748cb0a5055d70e816ce7e4f1d71342447177e6370a0be006cae3bbfc1d7eaa'}
DIRS=('artifacts','assets','benchmarks','docs','evidence','public','scripts','src')
TOP=('.gitignore','README.md','index.html','package-lock.json','package.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts','起動.bat')
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def digest(items):return sha(json.dumps(items,sort_keys=True,separators=(',',':')).encode())
def hashes(root,groups):return {str(p.relative_to(root)):sha(p.read_bytes()) for g in groups for p in(root/g).rglob('*')if p.is_file()}
def inv(root):
 out={}
 for d in DIRS:
  assert (root/d).is_dir()
  for p in (root/d).rglob('*'):
   assert not p.is_symlink(),p
   if p.is_file():
    st=p.stat();out[str(p.relative_to(root))]=(st.st_dev,st.st_ino,st.st_size,st.st_mtime_ns)
 for d in TOP:
  p=root/d;assert p.is_file() and not p.is_symlink();st=p.stat();out[d]=(st.st_dev,st.st_ino,st.st_size,st.st_mtime_ns)
 return out
assert sha((R/'dist/index.html').read_bytes())==BUILD
assert len(hashes(R,['dist']))==7 and digest(hashes(R,['dist']))==DIST
src=hashes(R,['src']);data=hashes(R,['assets','public','scripts'])
assert len(src)==1164 and digest(src)==A_SRC and len(data)==318 and digest(data)==DATA
for p,h in GUARDS.items():assert sha((R/p).read_bytes())==h,p
before=inv(R);replacement={}
for p,s in F.items():
 b=(R/p).read_bytes();assert len(b)==s['preBytes'] and sha(b)==s['preSHA256'] and git(b)==s['preGit'];t=b.decode()
 if p.endswith('.test.ts'):
  anchor="describe('ThreePreview architectural visual profile', () => {";assert t.count(anchor)==1;t=t.replace(anchor,TEST+anchor)
 else:
  for old,new in EDITS:assert t.count(old)==1;t=t.replace(old,new)
 n=t.encode();assert len(n)==s['postBytes'] and sha(n)==s['postSHA256'] and git(n)==s['postGit'];replacement[p]=n;src[p]=s['postSHA256']
assert digest(src)==B_SRC
r={'dryRun':not a.apply,'baseSource':[1164,A_SRC],'candidateSource':[1164,B_SRC],'baseBuild':BUILD,'data':[318,DATA],'currentDocs':sum(k.startswith('docs/')for k in before),'currentEvidence':sum(k.startswith('evidence/')for k in before),'exactDelta':F,'baseDist':[7,DIST],'note':'Pending D1 V4 until parent verifies adoption and sync; source SHA and dist exact; no build yet.'}
if not a.apply:print(json.dumps(r,indent=2));raise SystemExit(0)
S.mkdir()
for d in DIRS:shutil.copytree(R/d,S/d,copy_function=os.link,symlinks=True)
for k in TOP:os.link(R/k,S/k)
for p,b in replacement.items():
 dest=S/p
 with tempfile.NamedTemporaryFile(prefix='.w1-floor-',dir=dest.parent,delete=False)as tmp:tmp.write(b);name=Path(tmp.name)
 try:
  assert name.stat().st_nlink==1 and sha(name.read_bytes())==F[p]['postSHA256'];os.chmod(name,(R/p).stat().st_mode&0o777);os.replace(name,dest)
 finally:
  if name.exists():name.unlink()
 assert dest.stat().st_nlink==1
os.symlink(D,S/'node_modules',target_is_directory=True)
assert before==inv(R);stage=inv(S);assert {p for p in set(before)|set(stage)if before.get(p)!=stage.get(p)}==set(F)
assert digest(hashes(S,['src']))==B_SRC and digest(hashes(S,['assets','public','scripts']))==DATA and not(S/'dist').exists() and not(S/'.git').exists()
r.update({'rootMetadataIdentityExact':True,'changedPrivateNlink1':True,'stageRegularFileCount':len(stage)})
print(json.dumps(r,indent=2))
