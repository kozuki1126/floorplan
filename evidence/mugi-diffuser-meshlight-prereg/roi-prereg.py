"""Static source-only frozen raw image metrics and prior geometry count; no renderer."""
import json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;O=Path('/tmp/mugi-shelf-dressing-HD-actual-NEW')
assert H(O/'B.png')=='ec930c2fd43e3169079c522198a51bb7e31d2f9ab63c0deb3048c2d1b5f7eb52'
assert H(O/'receipt.json')=='18eed732d09bfeb38a3356cdd57d2e4726711d5368748fd256990dc864a9cb92'
r=json.loads((O/'receipt.json').read_text());assert r['propEvidence']['objects']==48 and len(r['priorRig'])==15
FLAT={'ceiling':[273,17,366,47],'partitionWall':[300,140,366,200],'centerAisleFloor':[280,297,366,343]}
EDGE={'leftBreadDisplayRightUpright':[243,188,254,217],'rightBreadDisplayLeftUpright':[386,188,395,217],'productionWindowRightJamb':[263,121,272,164]}
GLASS=[173,109,223,118]
TH={'directEmitterMinPixels':30,'directEmitterFixtureMin':2,'housingMinPixels':10,'emitterMedianGainMinDN':40,'emitterMedianMinDN':220,'emitter200FracMin':.7,'housingClipMax':.01,'roomMeanAbsMaxDN':3,'roomLinearMeanRatioMin':.8,'roomLinearMeanRatioMax':1.25,'roomMADRatioMax':1.2,'roomClipMax':.01,'glassMeanAbsMaxDN':3,'edgeRatioMin':.8,'edgeShiftMaxPx':1}
def roi(a,b):x,y,X,Y=b;return a[y:Y,x:X]
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def flat(a):
 h=a[1:-1,1:-1]-(a[:-2,1:-1]+a[2:,1:-1]+a[1:-1,:-2]+a[1:-1,2:])/4
 return {'mean':float(a.mean()),'mad':float(np.median(abs(h-np.median(h)))),'whiteFraction':float((a>250).mean())}
def edge(a,b):
 d=np.diff(roi(a,b).mean(axis=0));i=int(np.argmax(abs(d)));return {'x':b[0]+i,'gradient':float(d[i])}
a=luma(np.asarray(Image.open(O/'B.png').convert('RGB')))
out={'terminal':'PREREG_MESH_L1_SOURCE_LIGHT_REPRESENTATION_ONLY_NO_RENDER','historicalImageSHA':H(O/'B.png'),'historicalReceiptSHA':H(O/'receipt.json'),'staticSourceSHA':H(P/'source-receipt.json'),'flatROIs':FLAT,'edgeROIs':EDGE,'glassROI':GLASS,'thresholds':TH,'historicalStats':{'flat':{k:flat(roi(a,b))for k,b in FLAT.items()},'edge':{k:edge(a,b)for k,b in EDGE.items()},'glassMean':float(roi(a,GLASS).mean())},'maskRule':'actual source+prop nearest camera center rays all640x360 before B, native exact geom source role. Emitter=registered diffuser triangle outward normal dot down>.5 and front visible; housing=other registered XFX first hits; source owner maps identical all arms. No image-selected ROI.','scope':'fictional renderer light-source representation, not photometric/electrical/physical compliance or AAA'}
print(json.dumps(out,indent=2))
