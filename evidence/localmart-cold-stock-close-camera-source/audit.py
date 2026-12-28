#!/usr/bin/env python3
"""Independent camera-only product framing audit; no whole scene visual certification."""
import json,hashlib,sys
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
D,C,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh output')
r={'terminal':'HOLD_LOCALMART_CAMERA_ONLY','qualityAdmission':False,'nativeAdmission':False,'physicalAdmission':False}
try:
 c=C.read_bytes();need(H(c)=='72cc9d8aaa982e5fd17991994430a9df4b50ebe3a785d7f58f94e923e62676aa','exact prereg camera')
 source=json.loads(c);p=json.loads((D/'receipt.json').read_bytes());need(p['terminal']=='LOCALMART_COLD_BANK_CAMERA_ONLY_ACTUAL_REVIEW_PENDING','actual render terminal')
 need(p['planSHA']=='86347214e2bc8f44fc7d87aca33e82a44f63b0a771bbdf0c2022914d730f3bd6'and p['import']['sourceFingerprint']=='5b7c871fb788d7977e2f216d32c168aabb9821dbc50b902e73b781f562023d92'and p['import']['actualTriangles']==103406,'actual immutable source import')
 stock=p['stockScope'];scope=p['cameraOnlyScope'];need(stock['allStockArms']and stock['actualTriangles']==10920 and len(stock['actualRows'])==126 and [q['stockMeshCount']for q in stock['phaseRows']]==[18,18,18]and all(q['sourceActorsExact']for q in stock['phaseRows']),'same actual stock/actors in all arms')
 s=scope['phaseCameraSignatures'];need(s[0]['signature']==s[2]['signature']and s[0]['signature']!=s[1]['signature']and scope['noSceneOrSampleChange'],'only camera exact rollback')
 shots=p['cameraProof'];need(len(shots)==2 and all(x['nearestM']>=.23 and all(z['raw']is None and z['actual']is None for z in x['near5'])for x in shots),'actual source camera clear near5')
 need({q['ownerId']for q in shots[1]['targetWitness']}=={'fx-mart-chilled2','fx-mart-chilled3','fx-mart-chilled4'}and all(q['raw']['uniqueSourceOwner']==q['ownerId'] and q['actual']['owner']==q['ownerId']for q in shots[1]['targetWitness']),'three explicit actual source owner rays')
 files={}
 for f in p['frames']:
  file=D/f['file'];need(H(file.read_bytes())==f['sha256'],'actual PNG bytes');a=np.array(Image.open(file).convert('RGB'));need(a.shape==(360,640,3)and H(a.tobytes())==f['decodedRGBSHA'],'actual RGB');files[f['phase']]=a
 a,b,z=[files[q]for q in ('A0','B','A1')];need(np.array_equal(a,z)and H(a.tobytes())=='7061013af95ed8771319164007c0a4b7f2d164b8569376e867e8ee0b703fea0d'and not np.array_equal(a,b),'historical stocked camera exact and rollback; close differs')
 close=source['shots'][1];mask=np.zeros((360,640),bool)
 for q in close['stockProjection']:
  if q['owner']not in ('fx-mart-chilled2','fx-mart-chilled3','fx-mart-chilled4') or not(q['clearRawCenter']and q['fullFrameMargin5Pct']):continue
  lo,hi=q['boxNdc'];x0=int(np.floor(320*(1+lo[0])));x1=int(np.ceil(320*(1+hi[0])));y0=int(np.floor(180*(1-hi[1])));y1=int(np.ceil(180*(1-lo[1])));mask[y0:y1,x0:x1]=True
 n=int(mask.sum());need(n==29605 and n>=4*4862 and close['clearFullFramePackageCenters']==75,'predeclared central case projected occupancy gain')
 chroma=np.ptp(b.astype(int),axis=2);signal=float(np.mean(chroma[mask]>=25));need(signal>=.15,'actual close projected package region coarse color signal')
 r.update(centralThreeProjectedPixels=n,previousCentralThreeProjectedPixels=4862,projectedGainRatio=n/4862,stockCenterVisibilityCount=75,actualChroma25DNFraction=signal,A0A1PriorExact=True,sourceCameraRayActual=True,scope='camera-only source framing and coarse actual visible signal, human composition audit required; no route or whole AAA admission')
 r['terminal']='LOCALMART_COLD_BANK_CAMERA_ONLY_SOURCE_FRAMING_PASS_HUMAN_REVIEW_PENDING'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('HUMAN_REVIEW_PENDING')else 2)
