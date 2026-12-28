#!/usr/bin/env python3
"""Independent V2 sequence audit: changed control contract, strict existing geometry/range gates unchanged."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base=P('/tmp/mugi-six-frame-original-material-audit-v1.py');assert H(base)=='b78c224e35d8d03fb7807c84e7f7406eb24010633056d29d3b95d68daf67e9f6'
s=base.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b)
rep("r['terminal']=='MUGI_SIX_FRAME_ORIGINAL_MATERIAL_CAPTURE_REVIEW_PENDING'","r['terminal']=='MUGI_SIX_V2_CURRENT_PIPELINE_SEQUENCE_REVIEW_PENDING' and r['studyArm']=='sequence'")
rep("r['frame0ControlExact']","r['freshRepeatControlExact']")
rep("  if i==0:\n   p=P('/tmp/mugi-xfx-presentation-actual/B.png');assert H(p)==r['priorB4PNGSHA']=='dd1dc5c2c791ce8e5e0c8f2e843c2b5672ac74ebf5b70b5208bed3c7843457ac' and np.array_equal(im,decoded(p)) and r['priorB4DecodedSHA']==row['decodedRGBSHA']",r"""  if i==0:
   gate=P('/tmp/mugi-six-current-repeat-audit-v2.json');assert H(gate)==r['repeatGateSHA'];ga=json.loads(gate.read_text())
   assert ga['terminal']=='PASS_CURRENT_PIPELINE_REPEAT_EXACT_ONLY'and ga['allDecodedAndFloatExact']and ga['bothFreshControlsSourceExact']
   assert r['historicalV1HoldReceiptSHA']=='2687c5386e542f06633a348270d613d767f9e2802f1b73dd323bb1bcf774228e'
   for arm in ('A0','A1'):
    p0=P('/tmp/mugi-six-current-control-'+arm+'-v2');assert H(p0/'receipt.json')==ga['controls'][arm]['receiptSHA'];rr=json.loads((p0/'receipt.json').read_text())
    assert rr['sourceFingerprint']==r['sourceFingerprint']and rr['sourceSupplementaryFinal']==r['sourceSupplementaryFinal']and rr['sceneLights']==r['sceneLights']
    f0=rr['frames'][0];assert np.array_equal(im,decoded(p0/f0['file']))
    for f in [f0,f0['ownerRays'],*f0['guideFiles']]:assert H(p0/f['file'])==f['sha256'] and (p0/f['file']).stat().st_size==f['bytes']
    if arm=='A0':
     assert row==f0
     for f in [f0,f0['ownerRays'],*f0['guideFiles']]:assert (out/f['file']).read_bytes()==(p0/f['file']).read_bytes()
    else:
     assert (out/row['ownerRays']['file']).read_bytes()==(p0/f0['ownerRays']['file']).read_bytes()
     for z in f0['guideFiles']:
      k=z['kind'];u=next(q for q in row['guideFiles']if q['kind']==k);assert exr(out/u['file'],k).tobytes()==exr(p0/z['file'],k).tobytes()
   report['freshExactRepeatGateSHA']=H(gate);report['historicalB4StrictV1HoldRetained']=True""")
rep("report['frame0HistoricalDecodedExact']=True","report['frame0FreshCurrentPipelineDecodedAndFloatExact']=True")
ast.parse(s)
exec(compile(s,str(base),'exec'),{'__name__':'__main__','__file__':str(base)})
