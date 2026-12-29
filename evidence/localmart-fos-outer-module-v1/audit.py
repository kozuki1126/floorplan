"""Independent exact actual Blender receipt and image audit; one B studio capture only."""
import sys,json,hashlib,collections
from pathlib import Path
from PIL import Image
import numpy as np
D=Path(__file__).resolve().parent
O=Path(sys.argv[1]);r=json.loads((O/'receipt.json').read_bytes());p=json.loads((D/'module-static.json').read_bytes());v=json.loads((D/'visibility-v2.json').read_bytes())
assert r['arm']=='B' and r['sourceOriginalSHA']==p['sourceGLBSHA'] and r['sourceOriginalTriangles']==492 and r['actualCombinedTriangles']==5460
assert r['sourceMeshSignatureAfter']==r['sourceMeshSignature'] and r['sourceRoleTriangles']==p['sourceRoleTriangles']
a={q['id']:q for q in p['matchedPriorStaticTemplateIDs']};assert len(r['propRows'])==len(a)==34
for obj in r['propRows']:
 q=a[obj['id']];assert np.max(abs(np.array(obj['boundsM'])-q['boxM']))<=2e-6 and obj['triangles']==q['actualNewMeshMath']['triangles']
assert len(r['sourceContactWitnesses'])==170
seen=collections.Counter()
for q in r['sourceContactWitnesses']:
 assert q['propId']in a and q['sourceRole']=='SOURCE:deck'
 assert abs(q['sourceDistanceM']-.001)<2e-6 and abs(q['newBottomDistanceM']-.001)<2e-6
 assert any(np.max(abs(np.array(z['contactM'])-q['pointM']))<2e-6 for z in a[q['propId']]['support'])
 seen[q['propId']]+=1
assert len(seen)==34 and set(seen.values())=={5} and r['unexpectedSourceOverlap']==0
assert len(r['ownerMask64'])==len(v['rows'])==4096
counts=collections.Counter();max_err=0.
for x,y in zip(r['ownerMask64'],v['rows']):
 assert x[:3]==y[:3]
 if x[2] is not None:
  max_err=max(max_err,abs(x[3]-y[3]))
  if x[2] in a:counts[x[2]]+=1
assert max_err<=2e-5 and len(counts)==34 and sum(counts.values())==519
assert r['sharedPropMeshDatablocks']==9 and r['sharedPropMaterials']<=14 and r['textureImages']==0
assert all(r[k]==False for k in ['nativeMutation','physicalSupportAdmission','stockPriceAdmission','visualAdmission'])
report={'terminal':'PASS_FOS6_OUTER_MODULE_ACTUAL_BLENDER_GEOMETRY_ONLY','sourceOriginalTriangles':492,'newPropTriangles':4968,'actualSupportRows':len(r['sourceContactWitnesses']),'all34AabbExact':True,'ownerGridExact':True,'maxOwnerDistanceErrorM':max_err,'all34Visible':True,'newPropGridFirstHits':519,'textureImages':0,'physicalSupportAdmission':False,'wholeVisualAdmission':False}
if r['renderProfile']['rendered']:
 f=O/'module.png';assert r['terminal']=='CAPTURED_FOS6_OUTER_MODULE_STUDIO_ONLY_HUMAN_REVIEW_PENDING' and hashlib.sha256(f.read_bytes()).hexdigest()==r['imageSHA']
 im=np.array(Image.open(f).convert('RGB'));assert im.shape==(768,768,3)
 pix=[im[int((y+.5)*768/64),int((x+.5)*768/64)]for x,y,k,d in r['ownerMask64'] if k in a]
 pix=np.array(pix,int);luma=pix@np.array([.2126,.7152,.0722]);chroma=np.ptp(pix,axis=1)
 assert len(pix)==519 and np.std(luma)>8 and np.ptp(luma)>50
 report.update(terminal='PASS_FOS6_OUTER_MODULE_ACTUAL_TECHNICAL_STUDIO_ONLY_HUMAN_REVIEW_PENDING',imageSHA=r['imageSHA'],renderSeconds=r['renderSeconds'],dimensionsPx=[768,768],propMaskSamplePixels=len(pix),propMaskLumaStdDN=float(luma.std()),propMaskLumaRangeDN=float(np.ptp(luma)),propMaskChromaMedianDN=float(np.median(chroma)),noHistoricalComparisonClaim=True)
out=O/'independent.json';assert not out.exists();out.write_text(json.dumps(report,indent=2)+'\n');print(report['terminal'])
