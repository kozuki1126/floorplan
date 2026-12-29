"""Root-only fixed output metrics for 28 CG pouch material family experiment. No image edits or source writes."""
from pathlib import Path as P
import json,hashlib,struct,collections,numpy as np,sys
from PIL import Image
D=P('/tmp/fos6-pouch-family-v1');O=D/'actual';H=lambda b:hashlib.sha256(b).hexdigest();s=json.loads((D/'source-audit.json').read_bytes());assert H((D/'source-audit.json').read_bytes())=='5fe2f2b19214aadc442beed6b1804bba570da974e07afad144c25ca7db1ba921'
def png(p):
 with Image.open(p)as x:assert x.mode=='RGB'and x.size==(640,360);return np.asarray(x)
def idat(p):
 b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;d=[];chunks=[]
 while i<len(b):
  n=struct.unpack('>I',b[i:i+4])[0];t=b[i+4:i+8];v=b[i+8:i+8+n];assert i+12+n<=len(b);i+=12+n;chunks.append([t.decode(),H(v)])
  if t==b'IDAT':d.append(v)
 assert i==len(b)and d;return H(b''.join(d)),chunks
assert sys.argv[1:]==['root-authorized-fos6-pouch-family-v1'];g={};out={'terminal':'HOLD_FOS6_POUCH_FAMILY_LOCAL','wholeQualityAdmission':False,'nativeMutation':False,'stockPriceAdmission':False,'sourceROIIsSampleGridNotDense':True}
try:
 rs={};im={};pi={}
 for k in ('A0','B','A1'):
  r=json.loads((O/k/'receipt.json').read_bytes());rs[k]=r;p=O/k/(k+'.png');assert r['terminal']=='CAPTURED_FOS6_POUCH_FAMILY_PENDING_INDEPENDENT'and r['arm']==k and r['freshPostRenderExact']and r['sourceGeometryRolesRigCameraExact']and r['packedImageClosureExact']and r['snapshotSHA']==s['pins']['currentAliasSnapshot']and H(p.read_bytes())==r['frames'][0]['sha256'];im[k]=png(p);pi[k]=idat(p)
 a,b,c=[rs[k]['pouchPolicy']for k in ('A0','B','A1')];assert a['effectiveOriginal']==a['effectiveExpected']==b['effectiveOriginal']==c['effectiveOriginal']==c['effectiveExpected'];expected=json.loads(json.dumps(b['effectiveOriginal']))
 for t in s['targets']:expected[t['id']]=[['OBJECT',t['variant']]]
 g['Effective28SlotsOnly']=b['effectiveExpected']==expected and len(b['newMaterialNames'])==4 and all(x['newImages']==0 for x in (a,b,c)) and a['dataSlotsUnchanged']==b['dataSlotsUnchanged']==c['dataSlotsUnchanged'];g['SourceGeometryRigMaterialDataAndImageExact']=all(rs['A0'][k]==rs['B'][k]==rs['A1'][k]for k in ('sourceMaterialSHA','staticSourceGeometrySHA','propGeometrySHA','canonicalFloatDecodeSHA'))
 g['IndependentA0A1DecodedAndIDATExact']=np.array_equal(im['A0'],im['A1']) and pi['A0'][0]==pi['A1'][0];out['rawPngExactInformational']=(O/'A0/A0.png').read_bytes()==(O/'A1/A1.png').read_bytes();out['pngChunkSignatures']=pi
 delta=(im['B'].astype(float)-im['A0'].astype(float))@np.array([.2126,.7152,.0722]);stats={}
 for family in ('center','upper'):
  accent=[v for v in s['selectedGridPoints']if v['family']==family and v['band']=='accent'];base=[v for v in s['selectedGridPoints']if v['family']==family and v['band']=='base'];sign=1 if family=='center'else -1;dv=np.array([delta[x['xy'][1],x['xy'][0]]*sign for x in accent]);bv=np.abs([delta[x['xy'][1],x['xy'][0]]for x in base]);g[family+'AccentMedianAtLeast6DN']=np.median(dv)>=6;g[family+'AccentCorrectSignAtLeast70pct']=np.mean(dv>0)>=.70;g[family+'BaseMedianMax3DN']=np.median(bv)<=3;g[family+'BaseP90Max15DN']=np.quantile(bv,.9)<=15;stats[family]={'accentCount':len(dv),'accentSignedMedianDN':float(np.median(dv)),'accentCorrectSignFraction':float(np.mean(dv>0)),'baseCount':len(bv),'baseMedianAbsDN':float(np.median(bv)),'baseP90AbsDN':float(np.quantile(bv,.9))}
 for typ in ('otherCG','sourceOrWorld'):
  x=[v for v in s['controls']if v['kind']==typ];dv=np.abs([delta[v['xy'][1],v['xy'][0]]for v in x]);g[typ+'MedianAbsMax2DN']=np.median(dv)<=2;g[typ+'P90AbsMax12DN']=np.quantile(dv,.9)<=12;stats[typ]={'n':len(x),'medianAbsDN':float(np.median(dv)),'p90AbsDN':float(np.quantile(dv,.9))}
 out['metrics']=stats
except Exception as e:out['error']=repr(e);g['CompleteAudit']=False
out['gates']={k:bool(v)for k,v in g.items()};out['terminal']='FOS6_POUCH_FAMILY_LOCAL_SIGNAL_PASS_PENDING_VISUAL'if g and all(g.values())else'HOLD_FOS6_POUCH_FAMILY_LOCAL';o=O/'independent.json';assert not o.exists();o.write_text(json.dumps(out,indent=2,allow_nan=False)+'\n');print(out['terminal']);sys.exit(0 if 'PASS' in out['terminal'] else 2)
