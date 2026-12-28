import json,hashlib,struct, pathlib,runpy
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=P('/tmp/mugi-glass-closure-roughness-actual-v2');a=P('/tmp/mugi-glass-closure-roughness-audit-v2.json')
assert H(a)=='4f6d5d49aec317c895eb166c92ce02e909a944e640fddd5a7abf3d859f4bc0fd'
assert H(p/'source-ray-pixels.json')=='4384180e630f109ab0e3cd95f55c710dda2c21b7680713f8f6660ec33ce89687'
d=P('/tmp/mugi-closure-crop-control-decoder-v1.py');assert H(d)=='aff4da8298d24955102a59a1ef757b434e615f161f51c959d44fbe7413dbfe6e'
g=runpy.run_path(str(d)); exr=g['exr_float']; audit=json.loads(a.read_text())
assert audit['terminal']=='HOLD_GLASS_CLOSURE_RANGE_PERSISTS_AT_ROUGHNESS_030'
arrays={};masks={}
for arm in ('A0','B','A1'):
 arrays[arm]={}
 for k in ('beauty','albedo','normal'):
  z=exr(p/f'glass-{arm}-guides/{k}-0001.exr',k)
  assert hashlib.sha256(z).hexdigest()==audit['arms'][arm][k]['floatSHA'];arrays[arm][k]=list(struct.iter_unpack('<fff',z))
 masks[arm]={i for i,q in enumerate(arrays[arm]['albedo'])if any(x<0 or x>1 for x in q)}
assert len(masks['B'])==2 and masks['B']<=masks['A0']==masks['A1'] and len(masks['A0'])==233
rays=json.loads((p/'source-ray-pixels.json').read_text())['regions']['glass']['pixels'];owners={(r[0],r[1]):r[2:] for r in rays}
out=[]
for i in sorted(masks['B']):
 x=i%120;y=i//120;coords=(x+240,y+155)
 near=[j for j in range(4200) if max(abs(j%120-x),abs(j//120-y))<=1]
 out.append({'pixelXY':coords,'rawFirstHit':owners[coords],'A0':{k:v[i]for k,v in arrays['A0'].items()},'B':{k:v[i]for k,v in arrays['B'].items()},'A1':{k:v[i]for k,v in arrays['A1'].items()},'neighbourhood3x3':{'A0InvalidXY':[(j%120+240,j//120+155)for j in near if j in masks['A0']],'BInvalidXY':[(j%120+240,j//120+155)for j in near if j in masks['B']]}})
print(json.dumps({'terminal':'TWO_RESIDUAL_PIXEL_READONLY_DIAGNOSTIC_NO_CAUSAL_PROOF','scope':'first hit only; no path-event/per-sample provenance; no valid guide, no clamp, no rerender, no B guide for original beauty','auditSHA':H(a),'pixels':out},indent=2,ensure_ascii=False))
