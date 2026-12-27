from pathlib import Path
import json,hashlib,decimal
D=decimal.Decimal
src=Path('/workspace/scratch/ccdb7c42ce26/fictional-cafe-ramen-1842/native-output/cafe.floorplan.json')
out=Path('/tmp/cafe-ceiling-source-variant')
H=lambda b:hashlib.sha256(b).hexdigest()
a=src.read_bytes();assert H(a)=='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
A=json.loads(a);p=A['project'];assert A['version']==4 and (p['frontage'],p['depth'],p['ceilingHeight'],p['floorElevation'])==(9,11.5,2.8,0)
assert A['ceilings']==[] and A['viewSettings']['layers']['ceilings'] is False
assert len(A['levels'])==1 and A['levels'][0]['id']=='level_ground' and A['levels'][0]['height']==2.8
assert len(A['fixtures'])==30 and len(A['openings'])==3
mat=next(m for m in A['materials'] if m['id']=='mat_ceiling_white');assert mat['category']=='ceiling' and mat['unitCostYen']==6200
ceiling={'id':'ceiling-fictional-cafe-morning-light-reference-v1','name':'主天井（架空意匠参考・FL2740）','levelId':'level_ground','x':0,'y':0,'width':9,'depth':11.5,'elevation':2.74,'thickness':0.06,'materialId':'mat_ceiling_white','locked':False}
assert all(ceiling['id']!=x.get('id') for k in ['levels','zones','walls','openings','fixtures','ceilings','obstacles','materials','assets','fixtureTypes'] for x in A.get(k,[]))
old_ceiling=b'"ceilings":[]';new_ceiling=b'"ceilings":['+json.dumps(ceiling,ensure_ascii=False,separators=(',',':')).encode()+b']'
old_layer=b'"ceilings":false';new_layer=b'"ceilings":true'
assert a.count(old_ceiling)==1 and a.count(old_layer)==1
b=a.replace(old_ceiling,new_ceiling,1).replace(old_layer,new_layer,1);B=json.loads(b)
assert [k for k in A if A[k]!=B[k]]==['ceilings','viewSettings'] or set(k for k in A if A[k]!=B[k])=={'ceilings','viewSettings'}
assert B['ceilings']==[ceiling] and {k:v for k,v in B['viewSettings']['layers'].items() if k!='ceilings'}=={k:v for k,v in A['viewSettings']['layers'].items() if k!='ceilings'}
assert {k:v for k,v in A['viewSettings'].items() if k!='layers'}=={k:v for k,v in B['viewSettings'].items() if k!='layers'}
assert B['project']==A['project'] and B['updatedAt']==A['updatedAt']
assert b.count(new_ceiling)==1 and b.count(new_layer)==1
restore=b.replace(new_ceiling,old_ceiling,1).replace(new_layer,old_layer,1);assert restore==a
floor=D(str(ceiling['elevation']));top=floor+D(str(ceiling['thickness']));level=D(str(A['levels'][0]['height']));assert top==level
fixtures={f['id']:f for f in A['fixtures']}
def topf(f):
 parent=fixtures.get(f.get('supportFixtureId'))
 return D(str(f.get('height',0)))+(topf(parent) if parent else D('0'))
maxfixture=max(topf(f) for f in fixtures.values());assert maxfixture==D('1.91') and floor-maxfixture==D('0.83')
area=D(str(ceiling['width']))*D(str(ceiling['depth']));cost=area*D(str(mat['unitCostYen']));assert area==D('103.5') and cost==D('641700.0')
receipt={'profile':'cafe-authored-ceiling-reference-v1','outcome':'STATIC_SOURCE_VARIANT_ONLY_NOT_RUNTIME_OR_VALIDATOR_PASS','parentAdoptedSource':'4c73086 (parent reported)','source':str(src),'A0':{'file':'cafe-A0-original.floorplan.json','sha256':H(a),'bytes':len(a)},'B':{'file':'cafe-B-ceiling-reference.floorplan.json','sha256':H(b),'bytes':len(b)},'restore':{'reverseExactBytePatches':[{'path':'viewSettings.layers.ceilings','from':new_layer.decode(),'to':old_layer.decode()},{'path':'ceilings','from':new_ceiling.decode(),'to':old_ceiling.decode()}],'restoredSha256':H(restore),'byteExactOriginal':True},'semanticChangedPaths':['ceilings[0]','viewSettings.layers.ceilings'],'allOtherFieldsAndRawBytesPreserved':True,'ceiling':ceiling,'staticCalculations':{'projectCeilingHeightMmUnchanged':2800,'levelHeightMmUnchanged':2800,'ceilingUndersideMm':2740,'ceilingTopMm':2800,'thicknessMm':60,'differenceFromProjectReferenceMm':-60,'maxFixtureTopMm':1910,'clearGeometricHeightMm':830,'areaSqm':103.5,'existingEstimateRateYenPerSqm':6200,'estimatedCeilingCostDeltaYen':641700,'notQuoteOrConstructionCost':True,'expectedGLBWorldBBoxMeters':[[-4.5,2.74,-5.75],[4.5,2.8,5.75]],'expectedBoxTriangles':12,'sourceLevelAndProjectHeightNotChanged':True},'caveat':'Synthetic authored ceiling finish reference, not exterior roof/structure/fire/MEP/installation/safety certification. Runtime validator, actual public export/render and geometry comparator not run. Existing A0 remains unchanged; prior entry/fixture source evidence separate. Project revision retained for byte-exact experiment; independent file/source SHA only; public import may normalize documented metadata.'}
out.mkdir(exist_ok=False)
(out/'cafe-A0-original.floorplan.json').write_bytes(a)
(out/'cafe-B-ceiling-reference.floorplan.json').write_bytes(b)
(out/'receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'out':str(out),'A0':receipt['A0'],'B':receipt['B'],'receiptSHA':H((out/'receipt.json').read_bytes()),'restoreExact':True,'static':receipt['staticCalculations']},ensure_ascii=False))
