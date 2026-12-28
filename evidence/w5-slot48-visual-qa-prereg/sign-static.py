"""Read-only projection diagnosis for proposed MUGI interior brand graphic, not actual rendering."""
import collections,hashlib,json,pathlib,struct
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
rpath=P('/tmp/w5-v4-slot48-probe-actual/receipt.json');mpath=rpath.parent/'owner-mask-i16le.bin';npath=P('/tmp/mugi-bl039-link-v1.floorplan.json')
rb=rpath.read_bytes();mb=mpath.read_bytes();nb=npath.read_bytes()
assert H(rb)=='c6a68f9015386a9a0118d04a2599c132c8814378d4c3e49422a855dfe9c045ed' and H(mb)=='afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59'and H(nb)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
r=json.loads(rb);n=json.loads(nb);p=r['slot']['pose'];names=r['owner']['ownerNames'];W,Ht=1280,720
wallid='wall-fictional-bakery-mugi-20261227-partition'
wall=next(w for w in n['walls']if w['id']==wallid)
assert wall['start']=={'x':0,'y':5.3} and wall['end']=={'x':9.6,'y':5.3} and wall['thickness']==.14 and wall['height']==3
op=[q for q in n['openings']if q['hostWallId']==wallid]
span=sorted([q['offset']-q['width']/2,q['offset']+q['width']/2]for q in op)
assert all(abs(a-b)<1e-9 for a,b in zip([x for q in span for x in q],[1.1,4.1,7.25,8.65]))
fac=n['project']['facade'];assert fac['signText']=='MUGI NO NIWA'and fac['frameColor']=='#24322f'and fac['panelColor']=='#ddd8cc' and fac['accentColor']=='#b9874e'
# Explicit new fictional interior graphic candidate; exterior signage unchanged.
# Dimensions fixed before evaluating the project mask.
x0,x1,z0,z1=4.35,6.95,2.42,2.88
y=wall['start']['y']+wall['thickness']/2
assert x0-span[0][1]>=.249999 and span[1][0]-x1>=.299999 and wall['height']-z1>=.119999
E=p['blenderEyeM'];F=p['blenderForward'];U=p['blenderUp'];R=[q[0]for q in p['blenderCameraBasisRows']]
def proj(x,z):
 a=[x-4.8-E[0],-(y-6.4)-E[1],z-E[2]]
 dot=lambda b:sum(v*w for v,w in zip(a,b));d=dot(F);assert d>0
 return [W*(.5+.5*dot(R)/(d*.75)),Ht*(.5-.5*dot(U)/(d*.75*Ht/W))]
poly=[proj(x,z)for x,z in ((x0,z0),(x1,z0),(x1,z1),(x0,z1))]
def inside(x,y):
 s=[(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])for a,b in zip(poly,poly[1:]+poly[:1])]
 return min(s)>=0 or max(s)<=0
c=collections.Counter();allc=collections.Counter(v for v, in struct.iter_unpack('<h',mb))
for py in range(max(0,int(min(v[1]for v in poly))-1),min(Ht,int(max(v[1]for v in poly))+2)):
 for px in range(max(0,int(min(v[0]for v in poly))-1),min(W,int(max(v[0]for v in poly))+2)):
  if inside(px+.5,py+.5):c[struct.unpack_from('<h',mb,2*(py*W+px))[0]]+=1
count=sum(c.values());assert count>=10000 and set(c)=={names.index(wallid)} and all(0<=a<W and 0<=b<Ht for a,b in poly)
print(json.dumps({'terminal':'PASS_SIGN_STATIC_NOMINAL_FACE_PROJECTED_OWNER_ONLY','nativeRawSHA':H(nb),'probeSHA':H(rb),'ownerMaskSHA':H(mb),'presentationOnly':True,'sourceFacadeSignText':fac['signText'],'proposedNonEmittingInteriorInkReference':[fac['frameColor'],fac['panelColor'],fac['accentColor']],'sourceWallId':wallid,'nominalSalesFacePlanYM':y,'candidateWallXzM':[[x0,z0],[x1,z1]],'widthHeightM':[x1-x0,z1-z0],'openingSpansM':span,'nominalHorizClearanceM':[x0-span[0][1],span[1][0]-x1],'nominalCeilingMarginM':wall['height']-z1,'projectedQuadPx':poly,'primaryOwnerPixelsInCandidate':{names[i]:v for i,v in c.items()},'candidatePixels':count,'candidateWholeFrameFraction':count/(W*Ht),'fullSourceOwnerPixels':{names[i]:v for i,v in allc.most_common()},'remaining':'actual world wall-face geometry/normal/UV/source binding, glyph design and mask, actual render and quality verification; no native/site/installation claim','rendered':False},sort_keys=True,indent=2))
