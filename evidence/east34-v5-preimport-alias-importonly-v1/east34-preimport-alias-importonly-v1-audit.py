"""Independent East34 importer-only exact and memory audit. No render admission."""
from pathlib import Path as P
import json,hashlib
R=P('/tmp/east34-preimport-alias-importonly-v1');H=lambda b:hashlib.sha256(b).hexdigest()
PINS=['b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755','93311613b762e15ee06843de3f2b90ab061501772ed8073aa67367d445828791','b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755']
def main():
 dest=R/'independent.json';assert not dest.exists();res={'terminal':'HOLD_EAST34_IMPORT_ONLY_LOCAL_MEMORY','renderAdmission':False,'nativeMutation':False,'videoAdmission':False,'GPUClaim':False};g={}
 try:
  q=[];ext=[];raw=[]
  for i,arm in enumerate(('A0','B','A1')):
   a=(R/(arm+'-internal.json')).read_bytes();b=(R/(arm+'-external.json')).read_bytes();s=json.loads(a);e=json.loads(b);q.append(s);ext.append(e);raw.append({'internalSHA':H(a),'externalSHA':H(b)})
   assert s['terminal']=='PASS_EAST34_PREIMPORT_ALIAS_IMPORT_ONLY'and e['terminal']=='PASS_EAST34_EXTERNAL_IMPORT_ONLY_ARM'and s['arm']==e['arm']==arm and s['rawSHA']==e['sourceSHA']==PINS[i]and e['internalReceiptSHA']==H(a)and e['logSHA']==H((R/(arm+'.log')).read_bytes())and e['exitCode']==0
   g[arm+'ResourceFloorExact']=s['mem']['beforeImport']['MemAvailableKiB']>=4500000 and e['prelaunchAvailableKiB']>=4500000 and min(e['trace'])==e['minimumAvailableKiB']>=3145728 and min(v['MemAvailableKiB']for v in s['mem'].values())>=3145728
  g['ActualImageCount293to16Rollback']=[x['imageObjects']for x in q]==[293,16,293]
  g['ActualAll435SemanticImageUsesExact']=all(x['textureNodeSlots']==435 and len(x['semanticImageUseDigests'])==435 for x in q)and q[0]['semanticImageUseDigests']==q[1]['semanticImageUseDigests']==q[2]['semanticImageUseDigests']
  g['ActualMaterialGraphSamplerAndGeometryExact']=all(q[0][k]==q[1][k]==q[2][k]for k in ('blenderVersion','materialDigests','objectDigests'))
  sig=lambda z:json.dumps(z,sort_keys=True,separators=(',',':'))
  g['AllDecodedUniqueFloatPayloadColorAlphaExact']=q[0]['images']==q[2]['images']and len({sig(x)for x in q[0]['images']})==16 and {sig(x)for x in q[0]['images']}=={sig(x)for x in q[1]['images']}
  # Separate actual observations; no claim render resident memory, video, or GPU.
  metrics={'afterImportRSS':[z['mem']['afterImport']['VmRSS']for z in q],'afterForcedPixelsRSS':[z['mem']['afterForcedPixels']['VmRSS']for z in q],'afterAuditInternalHWM':[z['mem']['afterAudit']['ruMaxRssKiB']for z in q],'externalWait4HWM':[z['externalPeakRssKiB']for z in ext]}
  decisions={}
  for k,v in metrics.items():
   spread=abs(v[0]-v[2]);baseline=min(v[0],v[2]);gain=baseline-v[1];pct=gain/baseline
   decisions[k]={'actualKiB':v,'controlSpreadKiB':spread,'minimumGainKiB':gain,'minimumGainFraction':pct}
   if k!='afterImportRSS':
    g[k+'ControlStable']=spread<=max(32768,.05*baseline)
    g[k+'GainAtLeast32MiBAnd10pct']=gain>=max(32768,2*spread)and pct>=.10
  res.update(raw=raw,metrics=decisions,sourceImageObjects=[z['imageObjects']for z in q],materialCount=len(q[0]['materialDigests']),objectCount=len(q[0]['objectDigests']),semanticUseCount=435,importSeconds=[z['elapsedImportSeconds']for z in q],scope='Only genuine Blender import/first-touch of every image datablock once, same logical material use, no renderer/GPU/video/whole-store admission. After-import RSS descriptive; after-forced-decode/internal/external peak gates decide.')
 except Exception as e:g['CompleteActualAudit']=False;res['failure']=repr(e)
 g={k:bool(v)for k,v in g.items()};res['gates']=g;ok=bool(g)and all(g.values());res['terminal']='PASS_EAST34_IMPORT_ONLY_LOCAL_MEMORY'if ok else'HOLD_EAST34_IMPORT_ONLY_LOCAL_MEMORY'
 with dest.open('x')as f:json.dump(res,f,indent=2,allow_nan=False);f.write('\n')
 print(res['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
