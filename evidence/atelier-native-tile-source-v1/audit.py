'''Independent audit of captured tile resource diagnostic; no renderer or unbounded raw decode.'''
import sys,json,hashlib,importlib.util
from pathlib import Path as P
import numpy as np
from PIL import Image
D=P('/tmp/atelier-native-tile-source-v1');O=P('/tmp/atelier-native-tile-actual-v1')
sp=importlib.util.spec_from_file_location('stream',D/'stream-exr.py');s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s)
N=2560*1440;SZ=(2560,1440);CH=['ViewLayer.Combined.'+c for c in 'RGBA']+['ViewLayer.Debug Sample Count.X']
def need(v,m):
 if not v:raise ValueError(m)
def arm(a):
 p=O/a;r=json.loads((p/'receipt.json').read_text());perf=json.loads((O/(a+'-perf.json')).read_text());need(r['terminal']=='CAPTURED_ATELIER_NATIVE_TILE_RESOURCE_ONLY' and perf['returncode']==0,'capture '+a)
 png=p/(a+'.png');exr=p/(a+'.exr')
 need(s.file_sha(png)==r['frames'][0]['sha256'] and s.file_sha(exr)==r['multiEXR']['sha256'],'exact receipt hashes')
 im=Image.open(png);need(im.size==SZ and im.mode=='RGB','full RGB output');decoded=hashlib.sha256(im.tobytes()).hexdigest();im.close()
 h=hashlib.sha256();counter=0
 def block(y,b):
  nonlocal counter
  need(np.all(b[:,4,:]==1),'fixed4 normalized Sample Count exact')
  h.update(np.ascontiguousarray(b,dtype='<f4').tobytes());counter+=b.shape[0]*b.shape[2]
 head=s.stream(exr,SZ,CH,block);need(set(head['channels'])==set(CH) and head['dataWindow']==head['displayWindow']==[0,0,2559,1439] and counter==N,'exact full raw pass inventory and domain')
 return {'receipt':r,'perf':perf,'decodedPNGSHA':decoded,'decodedAllFiveFLOATSHA':h.hexdigest(),'sampleCountHistogram':{'4':counter},'bytes':[png.stat().st_size,exr.stat().st_size]}
def canonical(r):
 p=r['preflight'];return {k:v for k,v in p.items()if k not in ('maskSHA','nativeOFFMaterials')}|{'offRows':sorted(json.dumps(x,sort_keys=True)for x in p['nativeOFFMaterials']),'actors':r['analyticActors'],'signature':r['diagnosticSignature'],'policy':{k:v for k,v in r['tilePolicy'].items()if k!='tileSize'}}
def main():
 a0='--a0-only'in sys.argv;rows={a:arm(a)for a in (('A0',)if a0 else('A0','B','A1'))};g={}
 if a0:g['A0FullCaptureAndSampleCount']=True
 else:
  A,B,C=[rows[k] for k in ('A0','B','A1')]
  g['sourceAndPolicyExact']=canonical(A['receipt'])==canonical(B['receipt'])==canonical(C['receipt'])
  g['tileSizeOnly']= [x['receipt']['tilePolicy']['tileSize']for x in (A,B,C)]==[2048,512,2048]
  g['baselineDecodedExact']=all(A[k]==C[k]for k in ('decodedPNGSHA','decodedAllFiveFLOATSHA','sampleCountHistogram'))
  g['candidateDecodedExact']=all(A[k]==B[k]for k in ('decodedPNGSHA','decodedAllFiveFLOATSHA','sampleCountHistogram'))
  peak=[x['receipt']['resourceStages']['afterRenderAndPNG']['waitStylePeakKiB']for x in (A,B,C)]
  total=[x['perf']['peakRssKiB']for x in (A,B,C)]
  t=[x['receipt']['frames'][0]['seconds']for x in (A,B,C)]
  wall=[x['perf']['childWallSeconds']for x in (A,B,C)]
  g['baselinePeakRepeatWithin10pct']=max(peak[0],peak[2])/min(peak[0],peak[2])<=1.10
  g['baselineWallRepeatWithin20pct']=max(wall[0],wall[2])/min(wall[0],wall[2])<=1.20
  g['renderPeakMeaningful15pctAnd64MiB']=peak[1]<=.85*min(peak[0],peak[2]) and min(peak[0],peak[2])-peak[1]>=65536
  g['totalPeakNoRegression']=total[1]<=1.05*min(total[0],total[2])
  g['renderAndWallCostBound']=t[1]<=1.5*min(t[0],t[2]) and wall[1]<=1.5*min(wall[0],wall[2])
  rows['metrics']={'stagePeakKiB':peak,'totalPeakKiB':total,'renderSeconds':t,'wallSeconds':wall,'relativeStagePeakVsMinBaseline':peak[1]/min(peak[0],peak[2]),'relativeWallVsMinBaseline':wall[1]/min(wall[0],wall[2])}
 print(json.dumps({'terminal':('PASS_A0_CAPTURE_ONLY'if a0 else 'PASS_NATIVE_TILE_RESOURCE_ONLY')if all(g.values())else'HOLD_NATIVE_TILE_RESOURCE','gates':g,'rows':{k:({x:y for x,y in v.items()if x!='receipt'} if isinstance(v,dict) else v)for k,v in rows.items()},'noImageQualityClaim':True,'noRendererAdmission':True},indent=2));return 0 if all(g.values())else 2
if __name__=='__main__':
 try:raise SystemExit(main())
 except Exception as e:print(json.dumps({'terminal':'HOLD_NATIVE_TILE_RESOURCE','failure':str(e)}));raise SystemExit(2)
