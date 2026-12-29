import json,hashlib,collections,numpy as np
from pathlib import Path as P
D=P('/tmp/fos6-inner204-material-v1');W=P('/tmp/fos6-pouch-family-v1');A=P('/workspace/scratch/ccdb7c42ce26/fos6-stocked-preimport-alias-v1/materialized-alias');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
S=D/'static-props-receipt.json';R=D/'historical-stock-B-receipt.json';I=D/'historical-stock-B.png';M=A/'receipt.json';assert (H(S),H(R),H(I),H(M))==('a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb','ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f','392b4d051095739571f83c9c806f4569c9c2789efd3c53fd4c347fcc88770e01','c38c283f41db8c577f53629c7adcda30ceaa677685ffb07c247e57051ae11006');assert H(A/'fos6-stocked-B-alias-only.blend')=='99fa7e360ff4587eb64918a89c87f7ab0f3209908a2651beb75e836df2ece144'
sy=json.loads(S.read_bytes());r=json.loads(R.read_bytes());a=json.loads(M.read_bytes());g=r['merchScope']['grid4'];p={v['id']:v for v in sy['props']if v['faceContext']=='aisle-inner'};assert len(p)==204 and len(g)==14400 and a['aliasStatic']['grid4HistoricalMismatches']==0 and a['aliasStatic']['supportWitnesses']==2040
allPouches={k:v for k,v in p.items()if v['template']['archetype']=='pouch'};assert len(allPouches)==42 and collections.Counter(v['template']['material']for v in allPouches.values())=={'slate':24,'ochre':18};q={k:v for k,v in allPouches.items()if v['fixtureOwnerId'][-1]in ('2','3')};assert len(q)==28
ro=a['aliasContract']['roster'];rr={v['cgPropId']:v for v in ro if v['group']=='oldInnerProps'};assert set(rr)==set(p);meshes=set(rr[k]['data']for k in q);assert meshes=={'CG_ONLY_pouch_slate','CG_ONLY_pouch_ochre'}and not meshes&set(rr[k]['data']for k in p if k not in allPouches)
# Fixed authored module families by paired longitudinal bay, not arbitrary per-product random: 3 decorative zones, pair opposite rows.
family={'1':{'name':'lower','band':[.12,.36],'inner':[.16,.32],'factor':.60},'2':{'name':'center','band':[.38,.62],'inner':[.42,.58],'factor':1.40},'3':{'name':'upper','band':[.64,.88],'inner':[.68,.84],'factor':.60}}
rows=[]
for k,v in sorted(q.items()):
 f=family[v['fixtureOwnerId'][-1]];mat=v['template']['material'];assert rr[k]['materials']==['CG_ONLY_PROP_'+mat];rows.append(dict(id=k,owner=v['fixtureOwnerId'],tier=v['template']['tierFLReferenceMm'],family=f['name'],base=mat,mesh=rr[k]['data'],originalDataSlot=rr[k]['materials'][0],variant='CG_ONLY_POUCH_FAMILY_'+mat+'_'+f['name'],band=f['band'],inner=f['inner'],factor=f['factor']))
# Repeated source templates across all 6 owners (same role sequence up to opposite facing sign), current pouches no brand/texture.
seq={}
for owner in sorted(sy['sourceRoots']):seq[owner]=[(v['template']['tierFLReferenceMm'],v['template']['row'],v['template']['slot'],v['template']['archetype'],v['template']['material'])for v in sorted(p.values(),key=lambda v:(v['template']['tierFLReferenceMm'],v['template']['row'],v['template']['slot']))if v['fixtureOwnerId']==owner]
assert len({tuple(v)for v in seq.values()})==1
c=r['cameraProof'][0];eye=np.array(c['eyeWorldM']);aim=np.array(c['aimWorldM']);fw=aim-eye;fw/=np.linalg.norm(fw);rt=np.cross(fw,[0,0,1]);rt/=np.linalg.norm(rt);up=np.cross(rt,fw);by={v['id']:v for v in rows};hit=[];m=np.zeros((90,160),bool)
for x,y,old,od,new,dd in g:
 if new not in q:continue
 v=q[new];f=by[new];u=(x+.5)*2/640-1;vv=1-(y+.5)*2/360;direction=fw+rt*u*.75+up*vv*.75*9/16;direction/=np.linalg.norm(direction);z=float((eye+direction*dd)[2]);lo=v['worldAabbM'][2];hi=v['worldAabbM'][5];t=(z-lo)/(hi-lo);band='accent'if f['inner'][0]<=t<=f['inner'][1]else'base'if t<f['band'][0]-.04 or t>f['band'][1]+.04 else'boundaryExcluded';hit.append(dict(xy=[x,y],id=new,owner=f['owner'],tier=f['tier'],family=f['family'],base=f['base'],band=band,normalizedZ=t,factor=f['factor']if band=='accent'else 1.0));m[(y-2)//4,(x-2)//4]=True
assert len(hit)==522
near=np.zeros(m.shape,bool);z=np.pad(m,2)
for dy in range(5):
 for dx in range(5):near|=z[dy:dy+90,dx:dx+160]
controls=[]
for x,y,old,od,new,dd in g:
 if not near[(y-2)//4,(x-2)//4]and new not in q:controls.append(dict(xy=[x,y],owner=new,kind='otherCG'if new in p else 'sourceOrWorld'))
counts=collections.Counter((v['family'],v['band'])for v in hit);familyCounts={f:{k:counts[(f,k)]for k in ('accent','base','boundaryExcluded')}for f in ('center','upper')};print(familyCounts);print(collections.Counter(v['owner']for v in hit if v['band']=='accent'));print(len(controls));assert all(familyCounts[f]['accent']>=12 and familyCounts[f]['base']>=20 for f in familyCounts);assert len(controls)>8500
out=dict(terminal='PASS_FIXED_POUCH_MID_NEAR_FAMILY_SOURCE_HYPOTHESIS_ONLY',scope='Existing private illustrative pouch material variation only; no SKU, branding, stock, price, operation, support, rendering or AAA admission.',pins={'static':H(S),'actual':H(R),'image':H(I),'currentAliasReceipt':H(M),'currentAliasSnapshot':H(A/'fos6-stocked-B-alias-only.blend')},allSixExactTemplateSequences=seq,all204Props=True,targets=rows,targetCount=28,untouchedExistingFarPouches=14,sharedOriginalPouchMeshes=sorted(meshes),requiredNewMaterialCount=4,newTextures=0,selectedGridPoints=hit,fixedFamilyCounts=familyCounts,controlCount=len(controls),controls=controls,priorSourceImageCount=16,priorSupportWitnesses=2040,priorFirstHitRows=14400,actualRender=False)
(W/'source-audit.json').write_text(json.dumps(out,indent=2)+'\n')
