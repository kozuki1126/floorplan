"""Independent image readback only; source role masks frozen before candidate pixels."""
import pathlib,sys,hashlib,json,numpy as np
from PIL import Image
P=pathlib.Path;D=P(sys.argv[1]);stage=sys.argv[2];H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();r=json.loads((D/'receipt.json').read_text());G=json.loads((D/'source-preflight.json').read_text());assert all(G['gates'].values())and H(D/'source-masks.npz')==G['maskSHA'];z=np.load(D/'source-masks.npz',allow_pickle=False)
img={}
for q in r['frames']:
 p=D/q['path'];assert H(p)==q['sha256'];a=np.asarray(Image.open(p));assert a.shape==(360,640,3)and a.dtype==np.uint8;img[q['arm'],q['role']]=a
h=P('/tmp/east-court-PLANT1-studio-render-actual/whole.png');assert H(h)=='e57d4525d6c5077a437f107907d880b25db3f1b9deefc6c00d6fd6070efd5a5f'
g={'historicalWholeA0DecodedExact':np.array_equal(img['A0','whole'],np.asarray(Image.open(h)))};metrics={}
if stage in ('B','A1'):
 for k in ('whole','detail'):
  a=img['A0',k];b=img['B',k];s=z['background-'+k];mA=z['A-'+k]==2;mB=z['B-'+k]==2
  g[k+'UnchangedCommonPureBackground']=np.array_equal(a[s],b[s]);g[k+'ActualChanged']=not np.array_equal(a,b)
  # Source-owned direct ray pixel luma/color diagnostics, not false physical material/optical equivalence.
  metrics[k]={'backgroundPixels':int(s.sum()),'oldLeafDisplayMedianRGB':np.median(a[mA],axis=0).tolist(),'newLeafDisplayMedianRGB':np.median(b[mB],axis=0).tolist(),'wholeRGBChangedPixels':int(np.any(a!=b,axis=2).sum()),'actualLeafRoleCoverage':G['metrics'][k]}
if stage=='A1':
 for k in ('whole','detail'):g[k+'A0A1DecodedExact']=np.array_equal(img['A0',k],img['A1',k])
g={k:bool(v)for k,v in g.items()};term='PASS_PLANT3_49_'+stage+'_IMAGE_READBACK_LOCAL_ONLY'if all(g.values())else'HOLD_PLANT3_49_STRICT_IMAGE_READBACK'
(D/(stage+'-audit.json')).write_text(json.dumps({'terminal':term,'gates':g,'metrics':metrics,'scope':'actual isolated source geometry silhouette + fixed studio visual review required; detail49 new A0 not historical50'},indent=2)+'\n');print(term,sum(g.values()),len(g));sys.exit(0 if all(g.values())else 2)
