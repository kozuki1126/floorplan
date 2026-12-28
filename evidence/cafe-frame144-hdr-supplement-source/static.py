"""Independent source geometry supplemental actual BVH only; no rendering, no filtering."""
import ast,hashlib,json,sys,re
from pathlib import Path
ORIG=Path('/tmp/cafe-frame144-light-reference/render-lighting-v2.py')
OLD=Path('/tmp/cafe-frame144-lighting-actual-v2/receipt.json')
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(ORIG)=='f3c85627be7165d4a074ca0e81b1455c1f680f41fc09e30eb0a05d771dc46811' and H(OLD)=='cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb'
old=json.loads(OLD.read_bytes());assert old['terminal']=='CAFE_FRAME144_LOCAL_LIGHTING_REFERENCE_PASS_VISUAL_REVIEW_PENDING' and old['localAudit']['allLocalPass'] and old['a0a1DecodedRgbExact']
raw=sys.argv[sys.argv.index('--')+1:];k=raw.index('--supplement-anchors');anchorpath=Path(raw[k+1]);del raw[k:k+2];sys.argv=sys.argv[:sys.argv.index('--')+1]+raw
assert H(anchorpath)=='a98e7b2042dad892935d3211256bbcacd7bdb8988e6c35ab39ffd6ff25730283'
spec=json.loads(anchorpath.read_bytes());assert spec['terminal']=='SOURCE_GEOMETRY_ANCHOR_PROJECTION_ONLY' and spec['frame']==144 and len(spec['seamCandidates'])==15 and len(spec['contactCandidates'])==8 and len(spec['tabletopCandidates'])==9
OUT=Path(raw[raw.index('--out')+1])
def supplement(hit,eye,f,right,up,hh,vv,imported,base):
 def mapped(z):
  role=z['sourceRole']+'|'+str(z['sourceId']);name=z['name'];matches=[]
  for o in imported:
   if o.type!='MESH':continue
   r=base.object_role(o);k=r['role']+'|'+str(r['sourceId'])
   # The prior raw source name may acquire a Blender unique .NNN suffix.
   if k==role and re.fullmatch(re.escape(name)+r'(?:\.\d{3})?',o.name):matches.append(o.name)
  assert len(matches)==1,(z,matches)
  return [role,matches[0]]
 def ray(x,y):
  if not(0<=x<640 and 0<=y<360):return None
  z=hit(eye,f+right*((x+.5)/320-1)*hh+up*(1-(y+.5)/180)*vv)
  return None if z is None else [z['role'],z['mesh']]
 def patch(p,n):
  xy=p.get('pixelXY')
  if not xy:return {'bounds':None,'sources':[],'complete':False}
  x,y=map(int,xy);r=n//2;box=[x-r,y-r,x+r+1,y+r+1]
  sources=[ray(i,j) for j in range(box[1],box[3]) for i in range(box[0],box[2])]
  return {'bounds':box,'sources':sources,'complete':all(v is not None for v in sources)}
 def allsource(q,z):return q['complete'] and all(v==z for v in q['sources'])
 seams=[]
 for x in spec['seamCandidates']:
  A=mapped(x['ceiling']);B=mapped(x['wall']);p,q=x['sampleAboveBelow'];aa=ray(*p);bb=ray(*q)
  seams.append({'anchor':x,'expectedCeiling':A,'expectedWall':B,'actualAbove':aa,'actualBelow':bb,'qualified':aa==A and bb==B})
 contacts=[];used=set()
 for x in spec['contactCandidates']:
  a=mapped(x['bumper']);b=mapped(x['floor']);p=patch(x['foot'],3);q=patch(x['nearFloor'],3)
  def pixels(g):
   x1,y1,x2,y2=g['bounds'];return {(i,j)for j in range(y1,y2)for i in range(x1,x2)}
  coords=pixels(p)|pixels(q)if p['bounds'] and q['bounds']else set()
  valid=allsource(p,a)and allsource(q,b)and len(coords)==18 and not coords.intersection(used)
  if valid:used.update(coords)
  contacts.append({'anchor':x,'expectedBumper':a,'expectedFloor':b,'bumperPatch':p,'floorPatch':q,'qualified':valid})
 tables=[];used=set()
 for x in spec['tabletopCandidates']:
  a=mapped(x['tabletop']);p=patch(x['point'],9);coords=pixels(p)if p['bounds']else set()
  valid=allsource(p,a)and len(coords)==81 and not coords.intersection(used)
  if valid:used.update(coords)
  tables.append({'anchor':x,'expectedTable':a,'actualPatch':p,'qualified':valid})
 gate={'seams':sum(x['qualified']for x in seams)>=3,'contact':sum(x['qualified']for x in contacts)>=2,'tabletop':sum(x['qualified']for x in tables)>=3}
 proof={'terminal':'FRAME144_SUPPLEMENT_SOURCE_ANCHORS_STATIC_PASS_ONLY'if all(gate.values())else'HOLD_FRAME144_SUPPLEMENT_SOURCE_ANCHORS','sourceSpecSha':H(anchorpath),'oldV3SourceHOLD':'745d016e12b0af2f83c52e3a0160feb958e8ec9cce48c46df727dadc04bf6ee7','gates':gate,'counts':{'seams':sum(x['qualified']for x in seams),'contact':sum(x['qualified']for x in contacts),'tabletop':sum(x['qualified']for x in tables)},'seams':seams,'contact':contacts,'tabletop':tables,'oldFullHdrV3HOLDUnchanged':True,'rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False}
 with (OUT/'supplement-actual-source.json').open('x')as f:f.write(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
 return proof
src=ORIG.read_text()
def replace(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b,1)
replace("g.hashfile(Path(__file__))","g.hashfile(ORIGINAL_SOURCE)")
replace("return {'sourceTriangleCount':len(tri),'unnamedSourceIdentityWitness':unnamed","SUPPLEMENT(hit,eye,f,right,up,hh,vv,imported,base)\n return {'sourceTriangleCount':len(tri),'unnamedSourceIdentityWitness':unnamed")
# Explicit no render; all static setup and exact old geometry/lighting witnesses run.
# Preserve the old B-only render driver and old full V3 source HOLD.
replace("  sync_guard=lambda:need(camera_state()==camera_fixed,'fixed camera during every arm')","  need(canonical(proof)==canonical(PRIOR_TERMINAL['actualLightingPreflight']),'historical original ray proof unchanged');supp=json.loads((a.out/'supplement-actual-source.json').read_text());o.update({'terminal':supp['terminal'],'scope':'supplemental actual BVH source anchors only; old HDR V3 HOLD unchanged; no render','originalStaticExact':True,'supplementGates':supp['gates'],'supplementCounts':supp['counts']});adj.receipt(rp,o);print(o['terminal']);return 0 if all(supp['gates'].values())else 2\n  sync_guard=lambda:need(camera_state()==camera_fixed,'fixed camera during every arm')")
ast.parse(src)
exec(compile(src,str(ORIG),'exec'),{'__name__':'__main__','__file__':__file__,'ORIGINAL_SOURCE':ORIG,'SUPPLEMENT':supplement,'PRIOR_TERMINAL':old})
