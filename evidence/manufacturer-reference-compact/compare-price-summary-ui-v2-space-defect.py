"""Frozen local price summary gates; no full viewport pixel test or rendering certification."""
import json,sys,hashlib
from pathlib import Path
p=Path(sys.argv[1]);out=Path(sys.argv[2]);assert not out.exists()
A=json.loads((p/'A0/receipt.json').read_text());B=json.loads((p/'B/receipt.json').read_text())
o={'scope':'separate baseline Space defect observation and strict candidate native keyboard correction; prior A0 HOLD unchanged; exact price and local UI hierarchy','outcome':'HOLD','widths':{},'errors':[]}
try:
 assert A['outcome']in ('BASELINE_REFERENCE_WITH_SPACE_DEFECT','BASELINE_REFERENCE_OBSERVED') and B['outcome']=='STRICT_LOCAL_PRICE_UI_PASS'
 assert A['lane']=='A0'and B['lane']=='B'and A['build']!=B['build']
 assert all(A[k]==B[k]for k in ('inputSha','widths','cases','clock','baseBuild'))and A['build']==A['baseBuild']
 for w,ac in A['runs'].items():
  assert set(ac)==set(B['runs'][w])==set(A['cases'])
  o['widths'][w]={}
  for case,ar in ac.items():
   br=B['runs'][w][case];assert not ar['errors']and not br['errors']and all(ar['checks'].values())and all(br['checks'].values())
   q={}
   for scope in ('active','building'):
    a=ar['metrics'][scope];b=br['metrics'][scope]
    for k in ('subtotal','counts','note','tableHtml','summaryAccessible','other'):assert a[k]==b[k],(w,case,scope,k)
    if a['tableHtml'] is not None:
     x=a['spaceKeyboardObservation'];y=b['spaceKeyboardObservation']
     assert x=={'trusted':True,'target':'SUMMARY','code':'Space','defaultPrevented':True,'detailsOpen':True},(w,case,scope,'baseline defect')
     assert y=={'trusted':True,'target':'SUMMARY','code':'Space','defaultPrevented':False,'detailsOpen':False},(w,case,scope,'candidate native correction')
    advance=a['relativeSubtotalTop']-b['relativeSubtotalTop'];reduction=a['visibleCountChars']-b['visibleCountChars']
    q[scope]={'counts':b['counts'],'subtotal':b['subtotal'],'note':b['note'],'subtotalAdvancePx':advance,'visibleCountCharReduction':reduction,'allDataExact':True,'summaryHeight':b['summaryRect']['height']if b['summaryRect']else None}
    assert advance>0,(w,case,scope,'subtotal not earlier',advance)
    if b['counts'][3:]==[0,0,0]:
     assert reduction>=15,(w,case,scope,'text reduction',reduction)
     if w=='1440':assert advance>=40,(w,case,scope,'subtotal advance',advance)
    else:assert b['zeroVisible']is None and b['zeroFull']is None
   q['allRawExportsExact']=set(ar['exports'])==set(br['exports']) and len(ar['exports'])==12 and all((p/'A0'/w/case/f).read_bytes()==(p/'B'/w/case/f).read_bytes()for f in ar['exports'])
   assert q['allRawExportsExact'],(w,case,'raw exports')
   o['widths'][w][case]=q
 assert set(o['widths'])==set(map(str,A['widths']))
 full=set(A['widths'])=={1440,1281,390,320}and set(A['cases'])=={'unknown-zero','known-zero','nonzero','multi-level'}
 o['outcome']='STRICT_LOCAL_PRICE_UI_AND_KEYBOARD_CORRECTION_PASS'if full else 'SCOPED_LOCAL_PRICE_UI_AND_KEYBOARD_CORRECTION_PASS_NOT_FULL_MATRIX'
except (AssertionError,KeyError,ValueError,OSError)as e:o['errors'].append(str(e))
out.write_text(json.dumps(o,ensure_ascii=False,indent=2));print(o['outcome'],o['errors']);raise SystemExit(0 if o['outcome']!='HOLD'else 2)
