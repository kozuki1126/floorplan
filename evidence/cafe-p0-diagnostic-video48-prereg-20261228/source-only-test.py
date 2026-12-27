import json,sys,pathlib,copy,hashlib
ns={'__name__':'source_only_test'};exec(sys.argv[1],ns);raw=sys.argv[2];m=json.loads(raw);assert hashlib.sha256(raw.encode()).hexdigest()==ns['MANIFEST'];P=pathlib.Path
seed=P('/tmp/cafe-p0-straight-2s-three-stills-actual');static=P('/tmp/cafe-p0-straight-2s-source/static-camera-receipt.json');ledger=P('/tmp/W5-camera-math-v1/walkthrough_frame_ledger_v1.py');missing=P('/tmp/cafe-p0-diagnostic-video-source-test-no-batch-dir-218945');assert not missing.exists()
a=ns['audit'](m,seed,missing,static,ledger);assert a['completedFrames']==3 and len(a['missingFrames'])==45 and a['fullGitBackupWitness'] is False and not a['all48FrameCoverageExact'] and [x['frame'] for x in a['frameRoster']]==[0,23,47]
try:ns['encoder'](m,a);raise AssertionError('incomplete encode must fail')
except ValueError as e:assert str(e)=='full frame/backup gate'
bad=copy.deepcopy(m);bad['batches']['B01'][0]=0
try:ns['verify_manifest'](bad);raise AssertionError('duplicate frame must fail')
except ValueError as e:assert str(e)=='frame allocation exact'
print(json.dumps({'scope':'source-only seed actual reuse and failclosed incomplete/duplicate proof; no renderer/encoder/write','terminal':a['terminal'],'verifiedSeedFrames':a['frameRoster'],'missingFrames':a['missingFrames'],'incompleteEncodeRejected':True,'duplicateAllocationRejected':True,'noBatchDirCreated':not missing.exists(),'actualVideo':False},ensure_ascii=False,indent=2))
