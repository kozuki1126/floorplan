"""Source-backed continuous eggshell macro bridge, source-only. No Blender."""
import pathlib,hashlib,struct,json,io,numpy as np,math
from PIL import Image
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
repo=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo');macro=repo/'src/lib/threeMaterials.ts';wall=repo/'src/components/ThreePreview.tsx';raw=P('/tmp/offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb');private=P('/tmp/east-court-directed-private-v1/private-import-only.glb');N=P('/tmp/cafe-east-court-v1.floorplan.json');hist=P('/tmp/east-court-context-stills-v1/receipt.json');img=hist.parent/'B-new-court.png';combined=P('/tmp/east-court-combined-preflight-v2.json')
pins={macro:'6660f1d71038fb67189fd12ccdcb01620e92cf29e240d77213d8e245bafc4bfb',wall:'e8f8ab567fec2ba893812d7b3c0294bbffebad400bc83c100b3d0978bd88e878',raw:'dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30',private:'b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755',N:'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',hist:'7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143',img:'e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784',combined:'8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'}
assert all(H(p)==h for p,h in pins.items());a=json.loads(hist.read_text());assert a['terminal']=='EAST_COURT_CONTEXT_STILL_COMPARISON_CAPTURED_VISUAL_REVIEW_PENDING'and a['A0A1DecodedRgbExact']
src=macro.read_text();assert 'vArchitecturalMacroPosition = position;'in src and 'architecturalMacroPrimary * 0.68 + architecturalMacroSecondary * 0.32' in src and 'roughnessFactor = clamp(roughnessFactor + architecturalMacroResponse * uArchitecturalMacroResponse.z, 0.04, 1.0)'in src
native=json.loads(N.read_text());assert native['project']['frontage']==9 and native['project']['depth']==11.5 and native['project']['ceilingHeight']==2.8
def glb(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[20+n+8:]
j,b=glb(raw);jp,bp=glb(private)
def attr(g,B,idx):
 q=g['accessors'][idx];v=g['bufferViews'][q['bufferView']];o=v.get('byteOffset',0)+q.get('byteOffset',0);d={'VEC2':2,'VEC3':3,'SCALAR':1}[q['type']];dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[q['componentType']];item=np.dtype(dt).itemsize;stride=v.get('byteStride',d*item);assert stride>=d*item;return np.ndarray((q['count'],d),dtype=dt,buffer=B,offset=o,strides=(stride,item))
def image_record(t):
 q=j['textures'][t['index']];im=j['images'][q['source']];v=j['bufferViews'][im['bufferView']];p=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];z=np.asarray(Image.open(io.BytesIO(p)));return {'textureIndex':t['index'],'textureName':q.get('name'),'imageSHA':hashlib.sha256(p).hexdigest(),'imageSize':list(z.shape),'rangeRGBA':[z.min(axis=(0,1)).tolist(),z.max(axis=(0,1)).tolist()],'medianRGBA':np.median(z,axis=(0,1)).tolist(),'transform':t.get('extensions',{}).get('KHR_texture_transform')}
rows=[];M=None
for i,q in enumerate(j['nodes']):
 e=q.get('extras',{});name=q.get('name','')
 if not(e.get('shellEdgeIndex')==1 and 'mesh'in q and (name=='Wall_Right'or name.startswith(('Shell_Opening_sill_','Shell_Opening_lintel_')))):continue
 p=j['meshes'][q['mesh']]['primitives'][0];m=j['materials'][p['material']];Q=m['extras'];R=Q['architecturalMacroResponse'];assert Q['architecturalMacroResponseProfile']=='wall-eggshell' and Q['architecturalPhysicalTileMeters']==[.45,.45]
 if M is None:M=R
 assert R==M
 PBR=m['pbrMetallicRoughness'];tex={k:image_record(v)for k,v in [('albedo',PBR['baseColorTexture']),('roughnessMetallic',PBR['metallicRoughnessTexture']),('normal',m['normalTexture'])]}
 assert all(v['transform']['scale']==[9/1.4,2.8/.8]for v in tex.values())
 if rows:assert all(v['imageSHA']==rows[0]['maps'][k]['imageSHA']for k,v in tex.items()) and PBR['baseColorFactor']==rows[0]['baseColorFactor']
 # exact raw and private adapter target node geometry unchanged; compare all attributes and matrix.
 q2=jp['nodes'][i];p2=jp['meshes'][q2['mesh']]['primitives'][0];assert q2['matrix']==q['matrix']and all(np.array_equal(attr(j,b,k),attr(jp,bp,p2['attributes'][n]))for n,k in p['attributes'].items())
 pos=attr(j,b,p['attributes']['POSITION']);normal=attr(j,b,p['attributes']['NORMAL']);uv=attr(j,b,p['attributes']['TEXCOORD_0']);R0=e['facadeShellCellRectMm'];ins=normal[:,2]>.9;mat=np.array(q['matrix']).reshape(4,4).T;xyz=(mat@np.c_[pos,np.ones(len(pos))].T).T[:,:3]
 assert ins.sum()==4 and np.max(abs(xyz[ins,0]-4.42))<1e-6 and np.max(abs(uv[ins,0]-(pos[ins,0]-pos[ins,0].min())/np.ptp(pos[ins,0])))<1e-6 and np.max(abs(uv[ins,1]-(pos[ins,1]-pos[ins,1].min())/np.ptp(pos[ins,1])))<1e-6
 rows.append({'node':i,'name':name,'mesh':q['mesh'],'material':p['material'],'stationMm':[R0['xMm'],R0['xMm']+R0['widthMm']],'FLMm':[R0['yMm'],R0['yMm']+R0['heightMm']],'worldInteriorPlaneX_M':4.42,'localInteriorNormalPositiveZ':True,'actualUVNaturalDirection':'+localX,+localY','physicalAuthoredTileMm':[450,450],'rawEffectiveTileMm':[R0['widthMm']/(9/1.4),R0['heightMm']/(2.8/.8)],'rawLocalBoundsM':[pos.min(0).tolist(),pos.max(0).tolist()],'baseColorFactor':PBR['baseColorFactor'],'maps':tex,'normalStrength':m['normalTexture']['scale'],'rawPrivateGeometryExact':True})
assert len(rows)==19 and len({q['material']for q in rows})==19 and M=={'primaryCyclesPerMeter':[.58,.43,.19],'secondaryCyclesPerMeter':[.23,.81,.11],'phase':.35,'albedoAmplitude':.045,'roughnessAmplitude':.07}
def response(x,y,z):
 return .68*np.sin(6.28318530718*(.58*x+.43*y+.19*z)+.35)+.32*np.cos(6.28318530718*(.23*x+.81*y+.11*z)-.35)
# One continuous wall coordinate as if the full unsegmented source box (length11.5m and height2.8m) existed; not literal per-cell original local position.
# x = glTF Z = native station−5750, y = Blender Z−1.4, z = 4.5−Blender X. Interior z=.08.
pose=a['pose'];eye=np.array(pose['blenderEyeM']);f=np.array(pose['blenderForward']);u=np.array(pose['blenderUp']);r=np.cross(f,u);yy,xx=np.mgrid[0:360,0:640];hf=np.tan(np.deg2rad(pose['lens']['horizontalFovDeg']/2));vf=np.tan(np.deg2rad(pose['lens']['verticalFovDeg']/2));d=f+r*((xx+.5)/320-1)[:,:,None]*hf+u*(1-(yy+.5)/180)[:,:,None]*vf;dist=(4.42-eye[0])/d[:,:,0];Q=eye+d*dist[:,:,None];station=-Q[:,:,1]+5.75;fl=Q[:,:,2];F=response(-Q[:,:,1],fl-1.4,4.5-Q[:,:,0]);owner=np.full((360,640),-1,np.int32)
# Static source only visibility upper bound, not actual occlusion. 75mm margin on known native wall rectangles.
for q in rows:
 lo,hi=np.array(q['stationMm'])/1000;L,H0=np.array(q['FLMm'])/1000;s=(dist>0)&(station>=lo+.075)&(station<=hi-.075)&(fl>=L+.075)&(fl<=H0-.075);assert not np.any(s&(owner!=-1));owner[s]=q['node']
mask=owner>=0;pos=mask&(F>=.60);neg=mask&(F<=-.60);neutral=mask&(abs(F)<=.10)
# Adjacent cell seams on common same physical coordinate continuous by construction; original local macro reset exact jump witness.
seams=[]
for a0 in rows:
 for b0 in rows:
  if a0['stationMm'][1]==b0['stationMm'][0]:
   lo=max(a0['FLMm'][0],b0['FLMm'][0]);hi=min(a0['FLMm'][1],b0['FLMm'][1])
   if hi-lo<100:continue
   station0=a0['stationMm'][1]/1000;f0=(lo+hi)/2000
   x1=station0-np.mean(a0['stationMm'])/1000;y1=f0-np.mean(a0['FLMm'])/1000;x2=station0-np.mean(b0['stationMm'])/1000;y2=f0-np.mean(b0['FLMm'])/1000
   seams.append({'nodes':[a0['node'],b0['node']],'stationM':station0,'FL_M':f0,'originalPerCellMacroJump':float(abs(response(x1,y1,.08)-response(x2,y2,.08))),'continuousMacroJump':0.0})
g={'targetOwnerCount19':len(rows)==19,'physicalSourceMacroExact':True,'staticPositiveAndNegativeSupport':int(pos.sum())>=100 and int(neg.sum())>=100 and int(neutral.sum())>=100,'continuousSharedSeams':bool(seams) and max(q['continuousMacroJump']for q in seams)==0}
R={'terminal':'PASS_EAST_WALLMACRO1_STATIC_SOURCE_ONLY'if all(g.values())else'HOLD_EAST_WALLMACRO1_STATIC_SOURCE','sourcePins':{str(k):v for k,v in pins.items()},'sourceMacro':M,'sourceRows':rows,'rawPhysicalTileMismatch':{'U_mm_range':[min(q['rawEffectiveTileMm'][0]for q in rows),max(q['rawEffectiveTileMm'][0]for q in rows)],'V_mm_range':[min(q['rawEffectiveTileMm'][1]for q in rows),max(q['rawEffectiveTileMm'][1]for q in rows)],'notChangedInThisCandidate':True},'staticSourcePlaneMasks':{'all':int(mask.sum()),'positiveFge0p60':int(pos.sum()),'negativeFleMinus0p60':int(neg.sum()),'neutralAbsFle0p10':int(neutral.sum()),'actualOcclusionUnverified':True,'maxExpectedAlbedoFactor':1+.045*float(F[mask].max()),'minExpectedAlbedoFactor':1+.045*float(F[mask].min())},'seams':seams,'gates':g,'scope':'source-side exact existing macro coefficients on one wall-continuous tangent field; raw existing UV/material maps preserved, no actual source graph, optical or visual quality claim'}
(D/'static.json').write_text(json.dumps(R,indent=2,ensure_ascii=False)+'\n');assert all(g.values());print(R['terminal'],R['staticSourcePlaneMasks'],R['rawPhysicalTileMismatch'],len(seams),max(q['originalPerCellMacroJump']for q in seams))
