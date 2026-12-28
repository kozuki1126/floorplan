#!/usr/bin/env python3
"""Independent fixed-source XFX12 analytic ON/OFF actual image audit; display DN not lux."""
import argparse,hashlib,json
from pathlib import Path as P
import numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
ap=argparse.ArgumentParser();ap.add_argument('--actual',type=P,required=True);ap.add_argument('--plan',type=P,required=True);ap.add_argument('--out',type=P,required=True);a=ap.parse_args();need(not a.out.exists(),'fresh output')
report={'terminal':'HOLD_XFX12_ACTOR_LOCAL_DIAGNOSTIC','qualityAdmission':False,'nativeAdmission':False,'electricalLuxInstallationAdmission':False,'visualHumanReviewRequired':True}
try:
 pb=a.plan.read_bytes();p=json.loads(pb);rb=(a.actual/'receipt.json').read_bytes();r=json.loads(rb)
 need(r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING' and H(pb)==r['planSHA'] and r['import']['rawTriangles']==r['import']['actualTriangles']==103406 and len(r['import']['fixtures'])==33,'actual exact native OFF import and fixed plan')
 sc=r['actorScope'];need(sc['sourceGeometryAndMaterialsUnchanged'] and sc['noHiddenFill'] and sc['physicalElectricalLoadIESLuxInstallationUnverified'] and sc['sourceWitnesses']==36,'source actor scope')
 phases=sc['phases'];need([q['phase']for q in phases]==['A0','B','A1']and len({q['nativeFingerprint']for q in phases})==1 and [len(q['sourceActors'])for q in phases]==[0,12,0] and all(q['originalRigLights']==3 for q in phases),'explicit actor lifecycle and immutable native')
 act={q['sourceOwnerId']:q for q in phases[1]['sourceActors']};exp={q['sourceOwnerId']:q for q in p['xfxActors']};need(act.keys()==exp.keys(),'actor source exact IDs')
 for k,q in act.items():
  e=exp[k];need(q['shape']=='RECTANGLE'and np.max(np.abs(np.array(q['locationM'])-e['centerWorldM']))<2e-6 and np.max(np.abs(np.array(q['sizeM'])-e['sizeM']))<2e-6 and abs(q['CGReferenceEnergy']-e['illustrativeEnergyW'])<1e-8 and q['colorRGB']==e['colorRGB'],'actor geometry/energy/profile exact')
  need(abs(q['rotationRad'][0])<2e-6 and abs(q['rotationRad'][1])<2e-6 and abs(q['rotationRad'][2]+np.deg2rad(e['rotationDeg']))<2e-6,'actor exact orientation downward')
 images={}
 for q in r['frames']:
  b=(a.actual/q['file']).read_bytes();need(H(b)==q['sha256']and len(b)==q['bytes'],'actual PNG hash');im=Image.open(a.actual/q['file']);need(im.size==(640,360)and im.mode=='RGB','fixed profile');images[q['phase']]=np.array(im)
 need(set(images)=={'A0','B','A1'} and len(r['frames'])==3,'three actual images')
 need(np.array_equal(images['A0'],images['A1']),'OFF A0/A1 decoded exact, no tolerance')
 y0=images['A0'].astype(float)@np.array([.2126,.7152,.0722]);yb=images['B'].astype(float)@np.array([.2126,.7152,.0722])
 # Frozen in source before new actual, from prior current CEIL1 dark image physical regions.
 areas={'chilled':([165,160,400,255],20),'floor':([200,265,400,350],20),'gondolaLeft':([30,235,85,295],10),'gondolaRight':([500,235,610,295],10),'ceiling':([165,0,600,65],10)}
 rows=[]
 for k,(box,threshold) in areas.items():
  x,y,X,Y=box;aa=float(np.median(y0[y:Y,x:X]));bb=float(np.median(yb[y:Y,x:X]));rows.append({'id':k,'boxXYXY':box,'A0MedianDN':aa,'BMedianDN':bb,'gainDN':bb-aa,'minimumGainDN':threshold,'pass':bb-aa>=threshold})
 white=float(np.mean((np.max(images['B'],axis=2)>=250)&(np.max(images['A0'],axis=2)<250)));globalB=float(np.median(yb))
 report.update(actualReceiptSha=H(rb),A0A1DecodedExact=True,actors12SourceExact=True,rows=rows,priorDarkHoldRetained=True,globalMedianB=globalB,minimumGlobalMedianB=60,newNearWhiteFractionObserved=white,maximumNewNearWhiteFraction=.01)
 need(all(q['pass']for q in rows)and globalB>=60 and white<=.01,'frozen local visibility/clipping thresholds')
 report['terminal']='LOCALMART_1255_XFX12_SOURCE_ACTORS_LOCAL_VISIBILITY_PASS_HUMAN_REVIEW_PENDING'
except Exception as e:report['error']=str(e)
a.out.write_text(json.dumps(report,indent=2)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].endswith('HUMAN_REVIEW_PENDING') else 2)
