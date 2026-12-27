"""Independent KPA2 explicit accent raw material gate, actual files only. No browser or mutation."""
import pathlib,hashlib,json,struct,sys,re
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert len(sys.argv)==5
A0,B0,B,A1=map(P,sys.argv[1:]);roles={'assembly-canopy-fascia','entrance-canopy','sign-band'};profile='facade-pbr-v1:timber:accent';oldfactor=[0.5332764040016892,0.25818285291079235,0.08865558627723595,1];newfactor=[0.14702726648767014,0.059511238155621766,0.024157632443547246,1];metadata={'facadeMaterialTintAuthority':'authored-accent-v1','facadeMaterialAuthoredTint':'#6b452b','facadeMaterialEffectiveTint':'#6b452b'}
keys=['before.json','before.svg','before.dxf','before.fixtures.csv','before.zones.csv','before.specifications.csv','ordinary.glb','cg-legacy.glb','cg-passive.glb']
for k in keys:assert H(A0/k)==H(B0/k)==H(A1/k),('historical default absent and fresh A0/A1 exact HOLD',k)
for k,sha in [('ordinary.glb','f1aae038942c38b2d374b2c582e44b4fcd3067ef8f459aeeeb43d925cc2cdc41'),('cg-legacy.glb','f0651b954cf332577229a14ef039c3f2b4b0f08271a2751ce82e10889d8b6541'),('cg-passive.glb','2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1')]:assert H(A0/k)==sha,('exact frozen historical KPA2 raw HOLD',k)
# Actual saved native source B: only authorized two facade fields. Fixed test clock same.
a,b=[json.loads((d/'before.json').read_bytes())for d in [A0,B]];assert a['project']['facade']['accentColor']=='#b18455' and 'authoredAccentTintV1'not in a['project']['facade'];assert b['project']['facade'].pop('authoredAccentTintV1')=={'schemaVersion':1,'mode':'authored-accent-color'}and b['project']['facade'].pop('accentColor')=='#6b452b';a['project']['facade'].pop('accentColor');assert a==b,'native source non-target HOLD'
for k in ['before.fixtures.csv','before.zones.csv','before.specifications.csv']:assert H(A0/k)==H(B/k),('ordinary table non-target HOLD',k)
def read(p):
 with p.open('rb')as f:
  magic,v,total=struct.unpack('<4sII',f.read(12));assert(magic,v,total)==(b'glTF',2,p.stat().st_size);n,t=struct.unpack('<II',f.read(8));assert t==0x4e4f534a;j=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));assert t==0x004e4942 and f.tell()+n==total;return j,hashlib.file_digest(f,'sha256').hexdigest()
def owners(j,i):
 return [(n,node.get('name'),node.get('extras',{}).get('facadeRole'),node.get('extras',{}).get('primaryFacade'))for n,node in enumerate(j['nodes'])if 'mesh'in node and any(p.get('material')==i for p in j['meshes'][node['mesh']]['primitives'])]
def compare(f):
 a,ab=read(A0/f);b,bb=read(B/f);assert ab==bb,('non-target BIN HOLD',f)
 ids=[i for i,m in enumerate(a['materials'])if m.get('extras',{}).get('facadeMaterialProfileId')==profile];idsB=[i for i,m in enumerate(b['materials'])if m.get('extras',{}).get('facadeMaterialProfileId')==profile];assert len(ids)==1 and ids==idsB;mid=ids[0];oa=owners(a,mid);ob=owners(b,mid);assert oa==ob and len(oa)==3 and {o[2]for o in oa}==roles and all(o[3] is True for o in oa)
 ma=a['materials'][mid];mb=b['materials'][mid];assert ma['extras']['facadeMaterialBaseTint']==mb['extras']['facadeMaterialBaseTint']=='#c18b54';assert ma['pbrMetallicRoughness'].pop('baseColorFactor')==oldfactor and mb['pbrMetallicRoughness'].pop('baseColorFactor')==newfactor
 for k,v in metadata.items():assert k not in ma['extras'] and mb['extras'].pop(k)==v
 # Native design revision changes for explicit authored fields; no broad metadata exclusion.
 deltas=[]
 for n,(x,y) in enumerate(zip(a['nodes'],b['nodes'])):
  xe=x.get('extras',{});ye=y.get('extras',{});
  if 'facadeRevision'in xe:
   assert 'facadeRevision'in ye and xe.get('facadeDesignId')==ye.get('facadeDesignId');rx=xe.pop('facadeRevision');ry=ye.pop('facadeRevision');assert rx!=ry and isinstance(rx,str)and isinstance(ry,str);deltas.append((n,rx,ry))
  else:assert 'facadeRevision'not in ye
 revs={(x,y)for _,x,y in deltas};assert len(revs)==1 and deltas
 assert a==b,('all non-target GLB JSON exact HOLD',f)
 return {'oldSHA':H(A0/f),'newSHA':H(B/f),'binSHA':ab,'materialIndex':mid,'owners':oa,'revisionNodeCount':len(deltas),'revisionPair':list(next(iter(revs))),'sourceAccentFactor':newfactor,'metadata':metadata}
glb={f:compare(f)for f in ('ordinary.glb','cg-legacy.glb','cg-passive.glb')};rev={tuple(v['revisionPair'])for v in glb.values()};assert len(rev)==1;oldrev,newrev=next(iter(rev))
# Raw SVG only known authored canopy/primary-edge colors and the precise facade revision.
# Source coordinates/layout/text must stay byte-identical after rewriting those nominated attributes.
svgA=(A0/'before.svg').read_bytes().decode('utf-8');svgB=(B/'before.svg').read_bytes().decode('utf-8');assert svgA.count('data-facade-revision="'+oldrev+'"')==svgB.count('data-facade-revision="'+newrev+'"')==1
svgB=svgB.replace('data-facade-revision="'+newrev+'"','data-facade-revision="'+oldrev+'"')
pat=r'<(?:polygon|line)\b[^>]*data-role="(?:facade-entrance-canopy-footprint|facade-awning-footprint|facade-primary-edge)"[^>]*>'
colors=[]
def norm_svg(m):
 x=m.group(0);n=x.count('fill="#6b452b"')+x.count('stroke="#6b452b"');assert n>=1;colors.append(n);return x.replace('fill="#6b452b"','fill="#b18455"').replace('stroke="#6b452b"','stroke="#b18455"')
svgB=re.sub(pat,norm_svg,svgB);assert colors==[2,1] and svgA==svgB,'SVG geometry or non-target attrs HOLD'
# DXF fixed-clock source raw difference only exact keyed revision hex and short compatibility comment.
dxfA=(A0/'before.dxf').read_bytes().decode('utf-8');dxfB=(B/'before.dxf').read_bytes().decode('utf-8');oldhex=oldrev.encode().hex().upper();newhex=newrev.encode().hex().upper();# case-independent actual emitted hex can be lower; this is narrow exact record matching.
pattern=r'(FACADE_PRIMARY_V1 FIELD REVISION PART 1/1 UTF8HEX )([0-9a-fA-F]+)';matches=list(re.finditer(pattern,dxfB));assert len(matches)==1 and matches[0].group(2).lower()==newhex.lower();actual_old=re.search(pattern,dxfA);assert actual_old and actual_old.group(2).lower()==oldhex.lower();dxfB=re.sub(pattern,lambda m:m.group(1)+actual_old.group(2),dxfB)
assert dxfB.count(' REV '+newrev+' ASSEMBLY ')==1 and dxfA.count(' REV '+oldrev+' ASSEMBLY ')==1;dxfB=dxfB.replace(' REV '+newrev+' ASSEMBLY ',' REV '+oldrev+' ASSEMBLY ');assert dxfA==dxfB,'DXF geometry or non-target record HOLD'
print(json.dumps({'terminal':'PASS_KPA2_ACTUAL_ACCENT_ONLY_RAW_SOURCE_AND_CAD','legacyAbsentA0B0A1ByteExact':keys,'nativeSourceTwoFieldsOnly':True,'sourceGeometryAndNonTargetExact':True,'raw':glb,'svgAuthorizedColorAttributeCount':sum(colors),'dxfRevisionOnly':True,'visual':False},indent=2))
