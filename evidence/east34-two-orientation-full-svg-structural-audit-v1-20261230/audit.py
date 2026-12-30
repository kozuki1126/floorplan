from pathlib import Path
import xml.etree.ElementTree as E,json,hashlib
P=Path(__file__).parent;R=Path('/tmp/rt120-east34-native-worker-actual-v1/output');J=Path('/tmp/jwe400-east34-b1-native-worker-actual-v1/output');H=lambda b:hashlib.sha256(b).hexdigest();rr=json.loads((R/'east34-receipt.json').read_text());jr=json.loads((J/'east34-receipt.json').read_text())
for d,r in [(R,rr),(J,jr)]:
 for mode in ['jis','fit']:
  for s in ['A0','B','A1']:
   n=f'east34-{s}-{mode}.svg';assert H((d/n).read_bytes())==r['files'][n]['sha256']
  assert (d/f'east34-A0-{mode}.svg').read_bytes()==(d/f'east34-A1-{mode}.svg').read_bytes()
  assert (R/f'east34-B-{mode}.svg').read_bytes()==(J/f'east34-A0-{mode}.svg').read_bytes()
def root(b):return E.fromstring(b)
def flat(root):
 out={}
 def walk(n,p):
  out[p]=(n.tag,n.attrib,n.text,n.tail)
  for i,c in enumerate(n):walk(c,p+(i,))
 walk(root,());return out
def node(r,p):
 for i in p:r=r[i]
 return r
records=[]
for mode,count in [('jis',600),('fit',657)]:
 ro=root((R/f'east34-A0-{mode}.svg').read_bytes()); b1=root((R/f'east34-B-{mode}.svg').read_bytes());b2=root((J/f'east34-B-{mode}.svg').read_bytes())
 def diff(a,b,owners):
  x,y=flat(a),flat(b);assert len(x)==len(y)==count and set(x)==set(y);changes=[]
  expected={}
  for p,u in x.items():
   if u[1].get('data-fixture-id') in owners:
    fid=u[1]['data-fixture-id'];assert node(a,p[:-1]).attrib.get('id')=='fixtures'
    expected[p]=('polygon',{'points'},fid);expected[p[:-1]+(p[-1]+1,)]=('line',{'x1','x2','y1','y2'},fid);expected[p[:-1]+(p[-1]+2,)]=('g',{'transform'},fid)
  assert len(expected)==3*len(owners)
  for p in x:
   if x[p]==y[p]:continue
   u,v=x[p],y[p];assert u[0]==v[0] and u[2:]==v[2:];changed={k for k in set(u[1])|set(v[1])if u[1].get(k)!=v[1].get(k)};t,fields,fid=expected[p];assert u[0].split('}')[-1]==t and changed==fields;changes.append({'path':list(p),'fixtureId':fid,'tag':t,'attributeKeys':sorted(changed)})
  assert len(changes)==len(expected);return {'elementCount':count,'changedElements':changes,'unchangedElements':count-len(changes),'unchangedTextAndTailAll':True,'scope':'exact structural whole-SVG XML element/attributes/text; not material/site/safety or formal JIS'}
 rt=rr['fixtureId'];j=jr['fixtureId'];records.append({'mode':mode,'originalToB1':diff(ro,b1,[rt]),'B1ToB2':diff(b1,b2,[j]),'originalToB2':diff(ro,b2,[rt,j])})
result={'terminal':'PASS_FULL_NATIVE_SVG_STRUCTURAL_ONLY_ORIENTATION_TARGETS','records':records,'source1504':rr['source'],'A0A1BothModesEachWorkerByteExact':True,'B1RtoA0JBothModesByteExact':True,'noNewRender':True,'noBrowser':True,'formalJIS':False};(P/'receipt.json').open('x').write(json.dumps(result,indent=2)+'\n');print([(v['mode'],v['originalToB2']['elementCount'],v['originalToB2']['unchangedElements'],len(v['originalToB2']['changedElements']))for v in records])
