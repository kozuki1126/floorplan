#!/usr/bin/env python3
"""Create only private import provenance plan for same completed FOS6 B render; no camera/light changes."""
import sys,json,hashlib
from pathlib import Path as P
H=lambda x:hashlib.sha256(x).hexdigest()
base=P('/tmp/localmart-fos6-camera-v1/B-plan.json').read_bytes();assert H(base)=='2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965'
audit=P(sys.argv[1]).read_bytes();r=json.loads(audit);dest=P(sys.argv[2]);assert not dest.exists()
assert r['terminal']=='PRIVATE_IMAGE_ALIAS_EXACT_IMPORT_DERIVATIVE_PASS_ONLY'and r['kind']=='FOS6'and r['rawSourceSha256']=='e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d'and r['physicalTriangles']==99710 and r['geometryRestoredCount']==0 and r['canonicalImageCount']==16 and r['binaryChunkByteExact']and r['fullOtherJsonStructuralExact']
plan=json.loads(base);plan['source']['privateImport']={'derivativeSha256':r['derivativeSha256'],'auditReceiptSha256':H(audit),'terminal':r['terminal'],'rawField':'rawSourceSha256','derivativeField':'derivativeSha256','triangleCountField':'physicalTriangles','restoredCountField':'geometryRestoredCount','expectedRestoredCount':0}
b=(json.dumps(plan,ensure_ascii=False,indent=2)+'\n').encode();dest.write_bytes(b);print(H(b))
