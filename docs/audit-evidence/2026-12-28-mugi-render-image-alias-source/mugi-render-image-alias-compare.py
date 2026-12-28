"""Independent actual nonrender comparator. No renderer or memory claim unless gates hold."""
import sys,pathlib,json,hashlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
a=sys.argv[1:];assert len(a)==4
out=P(a[3]);assert not out.exists()
r={'terminal':'HOLD_RENDER_IMAGE_ALIAS_IMPORT_COMPARE','scope':'actual per-arm import only, not public/visual/render/GPU admission'}
try:
 fs=[P(x)for x in a[:3]];raw=[f.read_bytes()for f in fs];q=[json.loads(x)for x in raw]
 r['receiptSHA']=[H(x)for x in raw];assert [x['arm']for x in q]==['A0','B','A1']
 assert [x['rawSHA']for x in q]==['c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e','c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09']
 assert all(x['terminal']=='PASS_RENDER_IMAGE_ALIAS_IMPORT_ONLY' for x in q)
 for key in ('blenderVersion','materials','objects','textureNodeSlots'):assert q[0][key]==q[1][key]==q[2][key],key
 assert q[0]['images']==q[2]['images'] and q[0]['imageObjects']==q[2]['imageObjects']
 sig=lambda x:json.dumps(x,sort_keys=True)
 assert {sig(x)for x in q[0]['images']}=={sig(x)for x in q[1]['images']},'unique actual pixels/colorspace/alpha equivalence'
 assert q[1]['imageObjects']<=q[0]['imageObjects'],'actual resource increase'
 r['actualGeometryMaterialPixelsExact']=True;r['imageObjects']=[x['imageObjects']for x in q];r['textureNodeSlots']=q[0]['textureNodeSlots'];r['memory']=[x['mem']for x in q]
 peak=[x['mem']['afterAudit']['ruMaxRssKiB'] for x in q];spread=abs(peak[0]-peak[2]);margin=max(32768,2*spread)
 r['memoryDecision']={'actualPeakRssKiB':peak,'controlSpreadKiB':spread,'requiredMarginKiB':margin,'minimumObservedGainKiB':min(peak[0],peak[2])-peak[1]}
 r['memoryBenefit']=q[1]['imageObjects']<q[0]['imageObjects'] and r['memoryDecision']['minimumObservedGainKiB']>=margin
 r['terminal']='PASS_RENDER_IMAGE_ALIAS_ACTUAL_IMPORT_LOCAL_MEMORY_ONLY' if r['memoryBenefit'] else 'HOLD_RENDER_IMAGE_ALIAS_NO_MEASURED_MEMORY_BENEFIT'
except Exception as e:r['error']=repr(e)
out.write_text(json.dumps(r,indent=2,sort_keys=True)+'\n');print(r['terminal']);sys.exit(0 if r['terminal'].startswith('PASS') else 2)
