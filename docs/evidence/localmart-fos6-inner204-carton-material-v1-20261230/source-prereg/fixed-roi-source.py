"""Read-only historical actual grid4 projection for carton-only material bands. No Blender/render."""
import json,hashlib,collections,numpy as np
from pathlib import Path as P
D=P('/tmp/fos6-inner204-material-v1');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
R=D/'historical-stock-B-receipt.json';S=D/'static-props-receipt.json';I=D/'historical-stock-B.png'
assert H(R)=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f' and H(S)=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'and H(I)=='392b4d051095739571f83c9c806f4569c9c2789efd3c53fd4c347fcc88770e01'
r=json.loads(R.read_bytes());pm=json.loads(S.read_bytes());scope=r['merchScope'];g=scope['grid4'];c=r['cameraProof'][0]
assert scope['actualSelectedInnerInstances']==204 and scope['actualTriangleCount']==4128 and len(scope['supportWitnesses'])==2040 and all(x['pass']for x in scope['supportWitnesses']) and scope['group18Hits']==18 and len(g)==14400
props={q['id']:q for q in pm['props'] if q['faceContext']=='aisle-inner'};carton={k:q for k,q in props.items()if q['template']['archetype']=='carton'};assert len(props)==204 and len(carton)==42 and collections.Counter(q['template']['material']for q in carton.values())=={'slate':24,'ochre':18}
eye=np.array(c['eyeWorldM']);aim=np.array(c['aimWorldM']);F=(aim-eye);F/=np.linalg.norm(F);RT=np.cross(F,[0,0,1]);RT/=np.linalg.norm(RT);UP=np.cross(RT,F)
m=np.zeros((90,160),np.int8);rows=[];groups=collections.defaultdict(list);controls=[]
for x,y,old,od,new,dd in g:
 if new not in carton:continue
 q=carton[new];u=(x+.5)*2/640-1;v=1-(y+.5)*2/360;d=F+RT*u*.75+UP*v*.75*9/16;d/=np.linalg.norm(d);z=(eye+d*dd)[2];lo=q['worldAabbM'][2];hi=q['worldAabbM'][5];t=(z-lo)/(hi-lo);color=q['template']['material'];band='lower'if .04<=t<=.24 else'upper'if .76<=t<=.96 else'center'if .34<=t<=.66 else'uncertain';key=color+'-'+band
 j=(y-2)//4;i=(x-2)//4;m[j,i]=1
 row={'xy':[x,y],'id':new,'owner':q['fixtureOwnerId'],'material':color,'normalizedZ':float(t),'band':band,'distance':dd,'group':key};rows.append(row);groups[key].append(row)
# Fixed non-target control 8px exclusion around any selected carton sample.
p=np.pad(m>0,2);near=np.zeros(m.shape,bool)
for dy in range(5):
 for dx in range(5):near|=p[dy:dy+90,dx:dx+160]
for x,y,old,od,new,dd in g:
 j=(y-2)//4;i=(x-2)//4
 if not near[j,i] and new not in carton:controls.append({'xy':[x,y],'firstOwner':new,'sourceOwner':old,'kind':'otherSyntheticProp'if new in props else'nativeSourceOrWorld'})
cnt={k:len(v)for k,v in groups.items()};assert cnt=={'ochre-lower':86,'ochre-upper':100,'ochre-center':162,'ochre-uncertain':144,'slate-lower':25,'slate-upper':78,'slate-center':66,'slate-uncertain':124},cnt
assert len(rows)==785 and len(controls)>8500
out={'terminal':'PASS_HISTORICAL_ACTUAL_FIXED_SAMPLE_ROI_ONLY','scope':'Recovered actual historical B first-hit grid projection. 4px sample grid, not dense segmentation. No new render/material or physical/stock/native/real product approval.','priorImageSHA':H(I),'priorActualReceiptSHA':H(R),'staticSourceSHA':H(S),'sourceRawSHA':scope['sourceRawSha'],'sourceNativeSHA':scope['sourceNativeSha'],'sourceMeshSignature':scope['sourceMeshSignatureAfter'],'priorMerchSignature':scope['merchMeshSignature'],'camera':{k:c[k]for k in ('eyeWorldM','aimWorldM','lensMm','quaternionWXYZ')},'selectedCartonCount':42,'selectedCartonIDs':sorted(carton),'allInnerProps':204,'allPropTriangles':4128,'sourcePhysicalTriangles':99710,'historicalGridRows':14400,'historicalCartonHitSamples':len(rows),'fixedGroupCounts':cnt,'ownerCountsByGroup':{k:len(set(q['owner']for q in v))for k,v in groups.items()},'propCountsByGroup':{k:len(set(q['id']for q in v))for k,v in groups.items()},'fixedTargetRows':rows,'fixedNonTargetControls':controls,'controlCount':len(controls),'controlSubcounts':dict(collections.Counter(x['kind']for x in controls))}
(D/'fixed-roi-source.json').write_text(json.dumps(out,indent=2)+'\n');print({k:out[k]for k in ('terminal','fixedGroupCounts','ownerCountsByGroup','propCountsByGroup','controlCount','controlSubcounts')})
