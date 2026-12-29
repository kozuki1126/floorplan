from pathlib import Path as P
from pypdf import PdfReader
from pypdf.generic import ContentStream
import json,sys,hashlib
old=P('/tmp/a3-primary-native-pdf-v1-1433-v2-actual');new=P(sys.argv[1]);T=P('/tmp/a3-primary-native-vector-v1-1429-v2-actual');out=new/'independent-v2-v3-parity.json';assert not out.exists()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(old/'FP-01-native-trial.pdf')=='0209c6ee5eb9e4ad7afa954b27603513bc56aeb52c0b10c2cb386c723f129b96'
assert json.loads((new/'independent-native-operators.json').read_bytes())['terminal']=='PRIMARY_NATIVE_PDF_OPERATOR_SCOPE_ONLY'
ops=json.loads((T/'actual-tape.json').read_bytes())['ops'];central={i for i,o in enumerate(ops)if o['kind']=='text'and o['style']['baseline']=='central'};assert len(central)==14
def blocks(p):
 r=PdfReader(p);out=[];cur=None
 for a,k in ContentStream(r.pages[0].get_contents(),r).operations:
  if k==b'q':assert cur is None;cur=[]
  elif k==b'Q':assert cur is not None;out.append(cur);cur=None
  elif cur is not None:cur.append((k,repr(a)))
 assert cur is None and len(out)==484;return out
a,b=blocks(old/'FP-01-native-trial.pdf'),blocks(new/'FP-01-native-trial.pdf')
assert all(a[i]==b[i]for i in range(484)if i not in central)
assert all(a[i]!=b[i]for i in central)
x,y=[json.loads((d/'actual-result.json').read_bytes())['manifest']for d in (old,new)]
for k in ['sourceSvgSHA256','sourceDocumentSHA256','sourceRevision','sourceMapSHA256','sourceIds','sourceReferences','scale','paperMm','nativeGeometryOps','nativeTextRuns','nativeHaloPaths','clipApplications','maxCurveErrorBoundMm','declaredImageOps']:assert x[k]==y[k]
for u,v in zip(x['textAudit'],y['textAudit']):
 assert {k:a for k,a in u.items()if k!='baselineSvg'}=={k:a for k,a in v.items()if k!='baselineSvg'}
 if u['sourceBaseline']=='central':assert abs(v['baselineSvg']-u['baselineSvg']+.784)<1e-8
 else:assert v['baselineSvg']==u['baselineSvg']
with out.open('x')as f:json.dump({'terminal':'PRIMARY_NATIVE_PDF_V3_CENTRAL_ONLY_OPERATOR_PARITY_SCOPE','oldV2PdfSHA256':H(old/'FP-01-native-trial.pdf'),'newV3PdfSHA256':H(new/'FP-01-native-trial.pdf'),'nonCentralBlocksByteOperatorExact':470,'centralBlocksOnlyChanged':14,'centralShiftSvg':-.784,'allGeometrySourceAndScaleExact':True,'rasterVisualGateRequired':True,'jisCertification':False,'primaryReferenceApproved':False},f,indent=2);f.write('\n')
