#!/usr/bin/env python3
"""External RSS confirmation, never converts internal HOLD to PASS."""
import hashlib,json,pathlib,sys
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
args=sys.argv[1:];assert len(args)==8
ia=[P(x)for x in args[:3]];ea=[P(x)for x in args[3:6]];compare=P(args[6]);out=P(args[7]);assert not out.exists()
r={'terminal':'HOLD_EXTERNAL_RSS_CONFIRMATION','scope':'Linux child peak RSS independent from Blender pre-exit internal peak, no GPU/render claim'}
try:
 i=[x.read_bytes()for x in ia];e=[json.loads(x.read_bytes())for x in ea];c=json.loads(compare.read_bytes())
 assert [x['arm']for x in e]==['A0','B','A1']and all(x['terminal']=='PASS_EXTERNAL_RSS_IMPORT_ARM_ONLY'for x in e)
 assert [x['internalReceiptSHA']for x in e]==[H(x)for x in i]==c['receiptSHA']
 assert c['actualGeometryMaterialPixelsExact']is True
 assert [x['internalPeakRssKiB']for x in e]==c['memoryDecision']['actualPeakRssKiB']
 peaks=[x['externalPeakRssKiB']for x in e];spread=abs(peaks[0]-peaks[2]);margin=max(32768,2*spread);gain=min(peaks[0],peaks[2])-peaks[1]
 r.update(internalTerminal=c['terminal'],imageObjects=c['imageObjects'],externalPeakRssKiB=peaks,internalPeakRssKiB=c['memoryDecision']['actualPeakRssKiB'],externalMinusInternalKiB=[x['externalMinusInternalKiB']for x in e],externalControlSpreadKiB=spread,requiredMarginKiB=margin,minimumObservedGainKiB=gain)
 assert c['terminal']=='PASS_RENDER_IMAGE_ALIAS_ACTUAL_IMPORT_LOCAL_MEMORY_ONLY'and c['memoryBenefit']is True and c['imageObjects'][1]<c['imageObjects'][0]and gain>=margin
 r['terminal']='PASS_EXTERNAL_AND_INTERNAL_LOCAL_MEMORY_ONLY'
except Exception as e:r['error']=repr(e)
out.write_text(json.dumps(r,indent=2,sort_keys=True)+'\n');print(r['terminal']);sys.exit(0 if r['terminal'].startswith('PASS')else 2)
