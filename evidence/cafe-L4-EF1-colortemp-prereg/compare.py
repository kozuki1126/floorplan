import sys,json,pathlib,hashlib,numpy as np
from PIL import Image
R=pathlib.Path(sys.argv[1]);OLD=pathlib.Path('/tmp/ef1-E24-visual-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();dirs=[OLD,R/'A0',R/'B',R/'A1'];rs=[json.loads((d/'walkthrough-receipt.json').read_text())for d in dirs];hs=[r['header']for r in rs];assert all(r['terminal']=='PARTIAL_CHECKPOINT'and len(r['frames'])==1 and r['frames'][0]['camera']==rs[0]['frames'][0]['camera'] and r['frames'][0]['sourceFingerprintUnchanged'] for r in rs)
keys=['projectSHA','glbSHA','rawReceiptSHA','sourceFingerprint','renderer','resolution','samples','denoise','cameraBvh','lightingPlanSHA','unchangedExternalLights','pathRecipeSHA','nativeOFFUpperImageFirstHitSamples','nativeCheckoutLowerImageFirstHitSamples','physicalFloorFirstHitSampleCounts'];assert all(all(x[k]==hs[0][k] for k in keys)for x in hs)
assert [x['scenarioMode']for x in hs[1:]]==['neutral-reference','D50-illustrative','neutral-reference'] and all(x['analyticEnergySettingTotalW']==162 and x['sourceDiffuseRolesUnmodified']and len(x['fixtureLightIDs'])==9 for x in hs[1:])
assert hs[0]['proposedInternalLights']==hs[1]['proposedInternalLights']==hs[3]['proposedInternalLights']
for a,b in zip(hs[1]['proposedInternalLights'],hs[2]['proposedInternalLights']): assert {k:v for k,v in a.items()if k!='colorLinearRGB'}=={k:v for k,v in b.items()if k!='colorLinearRGB'}
fs=[x/'frame-000001.png'for x in dirs];assert all(H(p)==x['frames'][0]['sha256']for p,x in zip(fs,rs));im=[np.array(Image.open(p).convert('RGB'))for p in fs];assert np.array_equal(im[0],im[1])and np.array_equal(im[1],im[3]),'historical E-F1 fresh A0/A1 exact RGB HOLD';assert len({H(d/'physical-floor-rays.json')for d in dirs})==1
base,test=im[1],im[2];Y=lambda x:x.astype(float)@np.array([.2126,.7152,.0722]);defq=lambda x:float(x)
def stat(p):
 x=p.reshape(-1,3).astype(float);rgb=x.mean(axis=0);return {'meanRGB':rgb.tolist(),'meanEncodedLuma':float(Y(x).mean()),'meanRoverB':float(rgb[0]/max(rgb[2],1e-9)),'encodedLumaClipGt250Fraction':float((Y(x)>250).mean()),'encodedLumaBelow20Fraction':float((Y(x)<20).mean())}
def pair(a,b):
 x,y=stat(a),stat(b);return {'A0':x,'B':y,'lumaRelativeDelta':y['meanEncodedLuma']/x['meanEncodedLuma']-1,'RoverBRelativeDelta':y['meanRoverB']/x['meanRoverB']-1}
rois={'ceiling':[330,40,430,100],'left_green_wall':[100,180,220,290],'central_floor':[400,420,540,500],'checkout_window_bbox':[236,292,380,416]};metrics={}
for k,(x0,y0,x1,y1)in rois.items():metrics[k]=pair(base[y0:y1,x0:x1],test[y0:y1,x0:x1])
rays=json.loads((OLD/'physical-floor-rays.json').read_text());
for k,p in rays['samples'].items():
 xy=np.array(p)[:,:2].astype(int);x,y=xy.T;metrics[k]=pair(base[y,x],test[y,x])
xy=np.array(hs[0]['nativeCheckoutLowerImageFirstHitSamples']);x,y=xy.T;metrics['native_checkout_exact']=pair(base[y,x],test[y,x]);metrics['whole']=pair(base,test)
# Predeclared illustrative design acceptance, NOT physical compliance: enough warm-shift to evaluate, preserve useful kitchen encoded visibility and limit clipping.
checks={'checkoutR_B_shift_at_least_3pct':metrics['native_checkout_exact']['RoverBRelativeDelta']>=.03,'kitchen_tileLuma_loss_no_more_10pct':metrics['authored:finish-fictional-cafe-kitchen-reference-v1']['lumaRelativeDelta']>=-.10,'global_oakLuma_loss_no_more_10pct':metrics['global']['lumaRelativeDelta']>=-.10,'whole_encodedLumaClip_no_more_1pct':metrics['whole']['B']['encodedLumaClipGt250Fraction']<=.01,'ceiling_clip_no_more_1pct':metrics['ceiling']['B']['encodedLumaClipGt250Fraction']<=.01}
result={'terminal':'L4_ILLUSTRATIVE_COLOR_STUDY_LOCAL_METRICS_PASS_ONLY'if all(checks.values())else'L4_ILLUSTRATIVE_COLOR_STUDY_HOLD','checks':checks,'metrics':metrics,'oldA0A1ExactRGB':True,'sourceFingerprint':hs[0]['sourceFingerprint'],'energySettingTotalW':162,'scope':'fixed rendered encoded RGB comparative design reference only; no actual luminaire state, SPD/IES, CCT calibration, lux, physical light output, no room quality certification. No source/geometry/material alteration. Independent subjective whole scene review still required.'};(R/'comparison.json').write_text(json.dumps(result,indent=2)+'\n');print(result['terminal'])
