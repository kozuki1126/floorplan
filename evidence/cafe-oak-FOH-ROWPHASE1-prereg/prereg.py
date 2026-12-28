"""Raw-only exact oak finish/UV/tile audit and deterministic source map phase commissioning."""
import json,struct,hashlib,io,math
from pathlib import Path
from collections import Counter
import numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
G=Path('/tmp/offline-skia-cafe-p0-v4-serial/offline-diagnostic.glb');S=Path('/tmp/cafe-P0-service-redesign-source.floorplan.json');P=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/src')
assert H(G.read_bytes())=='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d' and H(S.read_bytes())=='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244'
assert H((P/'components/ThreePreview.tsx').read_bytes())=='19ec2bd27206ed646b18ea458591676ba31d8e5915ddffbbc743f40ed8efffc6' and H((P/'lib/threeMaterials.ts').read_bytes())=='6660f1d71038fb67189fd12ccdcb01620e92cf29e240d77213d8e245bafc4bfb'
d=json.loads(S.read_text());assert d['project']['floorFinish']=='oak' and (d['project']['frontage'],d['project']['depth'])==(9,11.5)
k=next(x for x in d['zones'] if x['kind']=='kitchen');assert (k['x'],k['y'],k['width'],k['depth'])==(0,0,9,3.25)
with G.open('rb')as f:
 assert struct.unpack('<4sII',f.read(12))[:2]==(b'glTF',2);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));raw=f.read(n)
node=j['nodes'][2];assert node['name']=='Shell_Floor' and node['mesh']==0 and node['extras']['footprintSlab']
q=j['meshes'][0]['primitives'][0];assert q['material']==0
users=[i for i,x in enumerate(j['nodes'])if 'mesh'in x and any(y.get('material')==0 for y in j['meshes'][x['mesh']]['primitives'])];assert users==[2]
m=j['materials'][0];assert m['extras']['architecturalMacroResponseProfile']=='floor-mineral'
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];nc={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']];ofs=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(raw,dtype=dt,count=a['count']*nc,offset=ofs).reshape(-1,nc)
v=acc(q['attributes']['POSITION']);uv=acc(q['attributes']['TEXCOORD_0']);ix=acc(q['indices']).ravel().reshape(-1,3);top=[i for i,t in enumerate(ix)if all(v[x,1]>.07 for x in t)];assert top==[4,5] and len(v)==24 and len(ix)==12
for i in top:
 for z in ix[i]:assert np.max(abs(uv[z]-np.array([(v[z,0]+4.5)/9,(5.75-v[z,2])/11.5])))<1e-7
maps={};arr={}
for role,t in [('albedo',m['pbrMetallicRoughness']['baseColorTexture']),('metalRough',m['pbrMetallicRoughness']['metallicRoughnessTexture']),('normal',m['normalTexture'])]:
 assert t['texCoord']==0 and t['extensions']['KHR_texture_transform']['scale']==[5,6.388888888888888]
 im=j['images'][j['textures'][t['index']]['source']];b=j['bufferViews'][im['bufferView']];data=raw[b.get('byteOffset',0):b.get('byteOffset',0)+b['byteLength']];a=np.array(Image.open(io.BytesIO(data)).convert('RGB'));assert a.shape==(512,512,3);arr[role]=a
 f=a.astype(float);maps[role]={'textureIndex':t['index'],'pngSHA':H(data),'rgbMean':f.mean((0,1)).tolist(),'meanAbsXDelta':float(abs(np.diff(f,axis=1)).mean()),'meanAbsYDelta':float(abs(np.diff(f,axis=0)).mean())}
rawSeams=[];rawContrast=[]
for i in range(12):
 y0=int(i*512/12)+5;y1=int((i+1)*512/12)-5;x=arr['albedo'][y0:y1].mean((0,2));s=int(np.argmin(x[4:-4]))+4;rawSeams.append(s);rawContrast.append(float(np.median(x)-x[s]))
assert rawSeams==[430,348,184]*4 and min(rawContrast)>10
# GLTF transformed V=6.388888...*(1-y/11.5). Each logical row r=floor((11.5-y)/.15).
# Source kitchen y<3.25 corresponds r>=55. Row boundary y3.25 exact; target FOH r0..54.
assert abs(11.5-55*.15-3.25)<1e-12
def gap(a,b):return min((a-b)%512,(b-a)%512)
prior=rawSeams[55%12];used=set();rows={}
for row in range(54,-1,-1):
 # Fixed source-ID seeded deterministic ordering, not tuned to a rendered image.
 choices=sorted(range(512),key=lambda x:hashlib.sha256(f'P0-FOH-oak-rowphase-v1:{row}:{x}'.encode()).digest())
 target=next(x for x in choices if gap(x,prior)>=143 and x not in used and x!=rawSeams[row%12])
 orig=rawSeams[row%12];shift=(orig-target)%512;rows[row]={'logicalGltfRow':row,'sourceTileRow':row%12,'originalSeamPx':orig,'targetSeamPx':target,'sampleUOffsetTexels':shift,'adjacentJointGapM':gap(target,prior)*1.8/512};used.add(target);prior=target
assert len(rows)==55 and len(used)==55 and all(x['adjacentJointGapM']>=.5 for x in rows.values())
# Prove pixel multiset exact for all three source maps under integer circular U remap, no recolor.
for row,x in rows.items():
 y0=int(x['sourceTileRow']*512/12);y1=int((x['sourceTileRow']+1)*512/12)
 for role,a in arr.items():
  original=a[y0:y1];shifted=np.roll(original,-x['sampleUOffsetTexels'],axis=1)
  assert np.array_equal(np.roll(shifted,x['sampleUOffsetTexels'],axis=1),original) and np.array_equal(np.sort(original,axis=1),np.sort(shifted,axis=1))
 # seam target derived exactly from integer roll, and all three maps use same UV remap
 assert (x['originalSeamPx']-x['sampleUOffsetTexels'])%512==x['targetSeamPx']
out={'terminal':'PASS_STATIC_P0_OAK_SOURCE_ROLE_AND_FOH_ROWMAP_ONLY','sourceNativeSHA':H(S.read_bytes()),'sourceGLBSHA':H(G.read_bytes()),'actualFinish':'oak','otherMugiFinish':'concrete independent; no edit','sourceMaterialIndex':0,'sourceNodeIndex':2,'sourceMaterialUsers':users,'sourceMaterial':m,'maps':maps,'rawImageShortJointPx':rawSeams,'rawShortJointContrastDN':rawContrast,'originalRowStaggerMinM':min(gap(rawSeams[i],rawSeams[(i+1)%12])*1.8/512 for i in range(12)),'newMinTargetAndKitchenBoundaryStaggerM':min(x['adjacentJointGapM']for x in rows.values()),'originalMapTileM':1.8,'boardWidthM':.15,'boardRepeatLengthM':1.8,'targetTopLogicalRows':list(range(55)),'targetPlanYRangeM':[3.25,11.5],'untouchedKitchenPlanYRangeM':[0,3.25],'topTriangleIndices':top,'sourceUVMapping':'top u=(x+4.5)/9,v=(5.75-z)/11.5; glTF transformed U=5*u,V=6.388888*v; row=floor(12*V); x seam raw image rows reversed vs author order; actual importer mapping probe mandatory','rowPhaseTable':[rows[i]for i in sorted(rows)],'staticChecks':{'all55TargetJointPhasesUnique':True,'allTargetAdjacentAndBoundaryOffsetsAtLeast500mm':True,'allThreeMapRowPixelValuesPreserved':True,'kitchenRowsNoRemap':True,'sideBottomNoRemap':True,'ordinaryGLBNoChange':True},'manufacturerReference':[{'url':'https://www.nissin-ex.co.jp/products/3ply-oak-150','scope':'manufacturer reference actual board width150mm length1818mm, close to author illustrative150×1800; no product identity or price claim'},{'url':'https://www.kahrs.com/global/b2b/how-to/install-wood-floors-commercial','scope':'manufacturer commercial wood flooring illustrative 500mm staggering guidance; no construction approval for this fictional floor'}],'scope':'raw maps are oak, mineral macro label is WebGL onBeforeCompile metadata; no actual concrete material mismatch. Independent presentation U-phase only across front-of-house top complete rows, preserve raw textures and all PBR values, original kitchen/sides/bottom, source geometry and canonical design. This reduces adjacent repeated short-joint alignment, not all grain periodicity or actual visual quality.'}
print(json.dumps(out,indent=2,ensure_ascii=False))
