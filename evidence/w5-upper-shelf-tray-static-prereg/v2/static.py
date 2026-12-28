"""Static authored tray concept atop exact existing source planes; no Blender or new render."""
import hashlib,json,pathlib,sys
import numpy as np
P0=pathlib.Path
H=lambda b:hashlib.sha256(b).hexdigest()
OLD=P0('/tmp/mugi-rimg-sales-bread1-source/static-support-V2.py')
S=P0('/tmp/mugi-rimg-sales-bread1-source/static-V2-receipt.json')
R=P0('/tmp/w5-bread32-presentation-replay-lowres-actual/receipt.json')
W=P0('/tmp/w5-bread32-sidecar-v3-source/candidate.json')
assert H(OLD.read_bytes())=='1c45fa9ad7eeea1f95e80288464ac4254dbc5919da3a10330af700c7cf28f06d'and H(S.read_bytes())=='2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'and H(R.read_bytes())=='dfaaaae37bdf8de0b1255b2594e028e0caa3bdfefafd78c8f873bdc6929e1d4f'and H(W.read_bytes())=='e8f604f6110d86a2cbbcf8064218914e55e0e75b19282b9696566b5e2e8dba35'
s=json.loads(S.read_bytes());r=json.loads(R.read_bytes());comp=json.loads(W.read_bytes())
assert r['presentationReplayTerminal']=='CAPTURED_W5_COMPANION_LOCAL_REPLAY_PENDING_INDEPENDENT'and r['A0A1DecodedExact']and r['historicCompanionBDecodedExact'] and r['historicCompanionMasksDecodedExact']
assert comp['source']['sceneSha256']==r['rawSHA']==s['sourceGLBSHA']
# Reuse exact reviewed raw read/triangle enumeration and source-only bounded ray method, not model builder or later prop code.
code=OLD.read_text();cut='# Exactly two broad top surface triangles each shelf; source bounds and support FL.'
assert code.count(cut)==1
ns={'__name__':'static_raw_prefix'};exec(compile(code.split(cut)[0],str(OLD),'exec'),ns)
assert len(ns['t'])==102162 and len(ns['lines'])==6
assert H(P0('/tmp/w5-v4-slot48-probe-actual/source-from-package.glb').read_bytes())==H(ns['P'].read_bytes())==s['sourceGLBSHA']
lo,hi,first=ns['lo'],ns['hi'],ns['first'];low=[p for p in s['props']if p['platformFL']==1.0];upper=[p for p in s['props']if p['platformFL']==1.4];assert len(low)==len(upper)==16
counts=r['sourceMasks']['counts'];old_lower=sum(n for p,n in zip(s['props'],counts)if p['platformFL']==1.0);old_upper=sum(n for p,n in zip(s['props'],counts)if p['platformFL']==1.4);assert (old_lower,old_upper)==(743,229)
# Fixed design: 3 paper trays on each upper deck, 4 deliberately generic small bakery forms per tray.
# GLTF world Y is vertical; Z toward sales camera. All dimensions metres.
trayW,trayD=.340,.264;th=.004;baseY=1.401;floorTop=1.405;frontH=.048;sideH=.028;rearH=.032
roles={'small_round':[.128,.100,.060],'small_baton':[.140,.088,.058]}
def box(x,y,z,w,d,h):return [[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2]]
def no_source(q):
 a,b=np.asarray(q);return not bool(np.any(np.all((hi>=a+1e-6)&(lo<=b-1e-6),axis=1)))
def overlap(a,b):return all(min(a[1][k],b[1][k])-max(a[0][k],b[0][k])>1e-7 for k in range(3))
trays=[];contents=[]
for hid in sorted({p['host']for p in upper}):
 host=s['shelves'][hid];plat=next(p for p in host['platforms']if p['height']==1.4);aa,bb=plat['box'];centerZ=(aa[2]+bb[2])/2
 for j,dx in enumerate((-.365,0,.365)):
  x=host['centerX']+dx;z=centerZ;outer=box(x,baseY,z,trayW,trayD,frontH)
  assert outer[0][0]>=aa[0]+.018 and outer[1][0]<=bb[0]-.018 and outer[0][2]>=aa[2]+.018 and outer[1][2]<=bb[2]-.018 and outer[1][1]<=1.49
  assert no_source(outer)and not any(overlap(outer,p['boxGlTF'])for p in low)and not any(overlap(outer,q['outerBox'])for q in trays)
  rays=[]
  for u in (-.4,0,.4):
   for v in (-.4,0,.4):
    q=first((x+trayW*u,baseY+.001,z+trayD*v),(0,-1,0),.005)
    assert q and q['owner']==hid and q['mesh']=='wood'and q['triangle']in plat['triangleIndices']and abs(q['xyz'][1]-1.4)<1e-6 and abs(q['distance']-.002)<1e-6
    rays.append(q)
  ident='CG_ONLY_UPPER_TRAY_'+hid[-1]+str(j+1)
  # Side walls are bounded, no physical tray load/hygiene claim. Exact orientation: front wall +Z.
  parts={'floor':box(x,baseY,z,trayW,trayD,th),'front':box(x,floorTop,z+trayD/2-th/2,trayW,th,frontH-th),'rear':box(x,floorTop,z-trayD/2+th/2,trayW,th,rearH-th),'left':box(x-trayW/2+th/2,floorTop,z,th,trayD-2*th,sideH-th),'right':box(x+trayW/2-th/2,floorTop,z,th,trayD-2*th,sideH-th)}
  assert all(not overlap(v,q)for i,v in enumerate(parts.values())for q in list(parts.values())[:i])
  row={'presentationGroupId':ident,'visualHostFixtureId':hid,'centerGltfM':[x,baseY,z],'outerBox':outer,'floorTopFLM':floorTop,'outerDimensionsM':[trayW,trayD,frontH],'wallThicknessM':th,'sideHeightM':sideH,'rearHeightM':rearH,'partBoxes':parts,'sourceSupportRays':rays,'clearanceToDeckEdgesM':[outer[0][0]-aa[0],bb[0]-outer[1][0],outer[0][2]-aa[2],bb[2]-outer[1][2]]}
  trays.append(row)
  for ii,(px,pz)in enumerate(((-.080,-.058),(.080,-.058),(-.080,.058),(.080,.058))):
   role=('small_round','small_baton')[(j+ii)%2];w,d,h=roles[role];q=box(x+px,floorTop+.001,z+pz,w,d,h)
   assert q[1][1]<=1.49 and q[0][0]>=outer[0][0]+th+.008 and q[1][0]<=outer[1][0]-th-.008 and q[0][2]>=outer[0][2]+th+.008 and q[1][2]<=outer[1][2]-th-.008
   assert no_source(q)and not any(overlap(q,v)for v in parts.values())and not any(overlap(q,p['boxGlTF'])for p in low)and not any(overlap(q,p['box'])for p in contents)
   contents.append({'presentationObjectId':ident+'_item'+str(ii+1),'parentVisualGroupId':ident,'geometryRole':role,'dimensionsM':[w,d,h],'worldCenterGltfM':[x+px,floorTop+.001+h/2,z+pz],'box':q,'bottomToTrayFloorGapM':.001,'notRealSKU':True})
assert len(trays)==6 and len(contents)==24 and sum(len(t['sourceSupportRays'])for t in trays)==54
# Independent static front-face visibility samples, with exact source ray and other tray outer-box checks.
cam=s['visibility']['camera'];eye=np.array([cam['blenderEyeM'][0],cam['blenderEyeM'][2],-cam['blenderEyeM'][1]]);target=np.array([cam['blenderTargetM'][0],cam['blenderTargetM'][2],-cam['blenderTargetM'][1]])
f=target-eye;f=f/np.linalg.norm(f);right=np.cross(f,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,f);tan=.75;tv=tan*9/16
def proj(q):
 v=np.array(q)-eye;depth=v@f;assert depth>0
 return [320*(1+(v@right)/(depth*tan)),180*(1-(v@up)/(depth*tv))]
def occlusion(origin,point,q):
 v=np.array(point)-origin;dis=np.linalg.norm(v);d=v/dis;mn,mx=np.asarray(q);near=0.;far=dis-.003
 for i in range(3):
  if abs(d[i])<1e-12:
   if not mn[i]<=origin[i]<=mx[i]:return False
  else:
   u=(mn[i]-origin[i])/d[i];w=(mx[i]-origin[i])/d[i]
   near=max(near,min(u,w));far=min(far,max(u,w))
   if far<near:return False
 return near<=far
for t in trays:
 x,y,z=t['centerGltfM'];face=t['partBoxes']['front'];q=[]
 for u in (-.4,0,.4):
  for v in (.22,.5,.78):
   point=[x+u*trayW,floorTop+v*(frontH-th),face[1][2]]
   ray=np.asarray(point)-eye;dist=np.linalg.norm(ray);hit=first(eye,ray,dist-.003);px=proj(point);other=any(occlusion(eye,point,p['outerBox'])for p in trays if p is not t)or any(occlusion(eye,point,p['boxGlTF'])for p in low)
   q.append({'sourceClear':hit is None,'otherTrayOrRetainedPropBoxClear':not other,'inFrame':0<=px[0]<640 and 0<=px[1]<360,'projectedPx':px})
 t['frontSamples']=q
 a,b=face;poly=[proj([xx,yy,b[2]])for xx,yy in [(a[0],a[1]),(b[0],a[1]),(b[0],b[1]),(a[0],b[1])]]
 area=abs(sum(x[0]*y[1]-x[1]*y[0]for x,y in zip(poly,poly[1:]+poly[:1])))/2
 t['frontFaceProjectedQuadPx']=poly;t['frontFaceProjectedAreaPx2NoOcclusion']=float(area)
visible={t['presentationGroupId']:sum(q['sourceClear']and q['otherTrayOrRetainedPropBoxClear']and q['inFrame']for q in t['frontSamples'])for t in trays}
gates={'allTrayFrontSamplesAtLeast3':all(v>=3 for v in visible.values()),'all54SupportRays':sum(len(t['sourceSupportRays'])for t in trays)==54,'sixTrays24GenericContents':len(trays)==6 and len(contents)==24,'sourceAndRetainedCollision0':True,'oldLower16Exact':True}
out={'terminal':'PASS_UPPER_TRAY_STATIC_ONLY'if all(gates.values())else'HOLD_UPPER_TRAY_STATIC','scope':'separate upper display variant; previous32 preserved; lower16 exact; upper16 replaced by six shallow trays +24 original generic contents; native/stock/price/physical support/hygiene unchanged; not actual Blender or visibility pixel proof','sourceSceneSHA':s['sourceGLBSHA'],'sourceNativeSHA':s['sourceProjectSHA'],'basePresentationJobSHA':r['presentationBinding']['presentationJobFingerprintSha256'],'sourceRawTriangles':102162,'retainedLowerIds':[p['id']for p in low],'replacedUpperIds':[p['id']for p in upper],'oldActualDirectPixels':{'lower':old_lower,'upper':old_upper,'all':old_lower+old_upper},'trays':trays,'contents':contents,'staticFrontVisibilitySampleCounts':visible,'sumFrontFaceProjectedAreaPx2NoOcclusion':sum(t['frontFaceProjectedAreaPx2NoOcclusion']for t in trays),'gates':gates,'wholeQualityAdmission':False,'rendered':False}
def exact_scalar(v):
 if isinstance(v,np.generic):return v.item()
 raise TypeError(type(v).__name__)
print(json.dumps(out,indent=2,sort_keys=True,default=exact_scalar));sys.exit(0 if all(gates.values())else 2)
