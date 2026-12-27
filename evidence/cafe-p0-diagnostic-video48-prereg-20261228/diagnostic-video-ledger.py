#!/usr/bin/env python3
"""Fail-closed diagnostic-only frame ledger / deterministic encoder coordinator.
No renderer invocation. Audit may run before batches exist; encode requires all48 and Git backups.
"""
import argparse,collections,gzip,hashlib,importlib.util,json,os,pathlib,re,shutil,subprocess,sys
from fractions import Fraction
P=pathlib.Path
MANIFEST='9aa24958bcd54186c7284b4be253c77b51d598ec17dd49a18e6a3d0c14974cd6'
SHA_RE=re.compile(r'^[a-f0-9]{64}$');GIT_RE=re.compile(r'^[a-f0-9]{40}$')
def sha(b):return hashlib.sha256(b).hexdigest()
def gitsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def need(v,msg):
 if not v:raise ValueError(msg)
def file(p,expected=None):
 need(p.is_file() and not p.is_symlink() and p.resolve()==p,'not exact regular absolute file '+str(p));b=p.read_bytes()
 if expected:need(sha(b)==expected,'file SHA mismatch '+str(p))
 return b
def exact_dir(p,required=True):
 if not p.exists():
  need(not required,'missing dir '+str(p));return False
 need(p.is_dir() and not p.is_symlink() and p.resolve()==p,'noncanonical dir '+str(p));return True
def module(p,h):
 file(p,h);s=importlib.util.spec_from_file_location('reviewed_png_ledger',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def stable_json(o):return (json.dumps(o,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode()
def write_new(p,b):
 need(not p.exists(),'output exists '+str(p))
 with p.open('xb') as f:f.write(b);f.flush();os.fsync(f.fileno())
def verify_manifest(m):
 need(m['schemaVersion']==1 and m['scope']=='p0-source-bound-diagnostic-silent-video-48-v1' and m['quality'].startswith('HOLD_'),'manifest scope')
 seed=[x['frame'] for x in m['seed']['frames']];batches=m['batches'];missing=[x for v in batches.values() for x in v]
 need(seed==[0,23,47] and list(batches)==['B%02d'%i for i in range(1,10)] and all(len(v)==5 for v in batches.values()) and len(missing)==len(set(missing))==45 and sorted(seed+missing)==list(range(48)),'frame allocation exact')
 need(m['timeline']['frameCount']==48 and m['timeline']['frameRate']=={'numerator':24,'denominator':1} and m['timeline']['duration']=={'numerator':2,'denominator':1} and m['timeline']['audio']=='none','timeline')
def audit(m,seed_dir,batch_root,static_path,ledger_path,backup_path=None):
 verify_manifest(m);need(exact_dir(seed_dir),'seed directory');root_present=exact_dir(batch_root,False)
 need(sorted(p.name for p in seed_dir.glob('*.png'))==['frame-000000.png','frame-000023.png','frame-000047.png'],'unknown or duplicate seed PNG')
 if root_present:need(all(p.name in m['batches'] and p.is_dir() and not p.is_symlink() for p in batch_root.iterdir()),'unknown/duplicate batch directory entry; failed attempts archived outside active batch-root')
 ledger=module(ledger_path,m['renderer']['pngLedgerSha256']);static=json.loads(file(static_path,m['source']['staticSha256']));seed_bytes=file(seed_dir/'receipt.json',m['seed']['receiptSha256']);base=json.loads(seed_bytes)
 need(base['terminal']==m['seed']['technicalTerminal'] and base['all48StaticActualTerminal']==m['seed']['actualAll48Terminal'] and len(base['all48BlenderBvhBeforeRender'])==48 and [x['frame']for x in base['frames']]==[0,23,47],'seed receipt exact')
 s=base['source'];r=m['source'];need(s['nativeSHA']==r['nativeSha256'] and s['canonicalSHA']==r['canonicalSha256'] and s['glbSHA']==r['glbSha256'] and s['sourceReceiptSHA']==r['rawReceiptSha256'] and s['staticSHA']==r['staticSha256'] and s['planSHA']==r['planSha256'] and s['bijectionSHA']==r['bijectionSha256'] and s['importedFingerprintBefore']==r['importedFingerprint'] and s['triangles']==r['importedTriangles'],'seed source lineage')
 need(base['rendererAdmission'] is base['videoAdmission'] is base['packageAdmission'] is False,'seed admission')
 need(base['settings']['resolution']==[640,360] and base['settings']['samples']==32 and base['settings']['seed']==17 and base['settings']['threads']==1 and base['settings']['denoise'] is False and base['settings']['engine']=='Cycles','seed renderer profile')
 need(base['actualSegments']=={'count':80,'hits':0,'maxStepM':base['actualSegments']['maxStepM']} and base['actualSegments']['maxStepM']<=.05,'seed trajectory proof')
 lookup={};bstatus={};bReceipts={}
 def register(frame,folder,kind):
  i=frame['frame'];need(type(i) is int and 0<=i<48 and i not in lookup,'duplicate or invalid frame')
  fn='frame-%06d.png'%i;need(frame['file']==fn,'filename/index')
  data=file(folder/fn);png=ledger.png_structure(data,640,360);need(png==frame['png'] and png['fileSha256']==sha(data),'PNG exact receipt')
  w=base['all48BlenderBvhBeforeRender'][i];rs=static['frames'][i]
  need(w['frame']==i and rs['frame']==i and frame['cameraLocation']==w['cameraLocation'] and frame['cameraQuatWXYZ']==w['cameraQuatWXYZ'] and frame['projectedBBoxNormalized']==w['projectedBBoxNormalized'] and frame['sourceStaticCenterHit']==rs['centerFirstHit'] and frame['sampleGridTargetHits']==rs['targetRayCount'],'exact source pose/frame lineage '+str(i))
  need(frame['visualReview']=='PENDING','diagnostic status only')
  lookup[i]={'frame':i,'timeSecondsExact':{'numerator':i,'denominator':24},'source':kind,'file':str(folder/fn),'rawBytes':len(data),'sha256':sha(data),'gitSha1':gitsha(data),'cameraLocation':frame['cameraLocation'],'cameraQuatWXYZ':frame['cameraQuatWXYZ'],'projectedBBoxNormalized':frame['projectedBBoxNormalized']}
 for f,decl in zip(base['frames'],m['seed']['frames']):
  register(f,seed_dir,'seed');i=f['frame'];need(lookup[i]['sha256']==decl['sha256'] and lookup[i]['gitSha1']==decl['gitSha1'],'seed raw hash')
 for bid,indices in m['batches'].items():
  d=batch_root/bid
  if not exact_dir(d,False):bstatus[bid]={'state':'missing','indices':indices};continue
  rp=d/'receipt.json'
  if not rp.exists():bstatus[bid]={'state':'partial-HOLD-no-receipt','indices':indices};continue
  rb=file(rp);b=json.loads(rb)
  if b.get('terminal')!='DIAGNOSTIC_BATCH_TECHNICAL_PASS_ONLY':
   bstatus[bid]={'state':'HOLD-not-accepted','indices':indices,'receiptSha256':sha(rb),'observedFrames':[x.get('frame') for x in b.get('frames',[])]};continue
  need(b['batchId']==bid and b['expectedFrameIndices']==indices and [f['frame']for f in b['frames']]==indices,'exact batch frame allocation')
  need(b['driverSha256']==m['renderer']['batchDriverSha256'] and b['baselineThreeStillsSha256']==m['seed']['receiptSha256'] and b['rendererProtocol']==m['renderer']['protocol'] and b['blenderVersion']==m['renderer']['blender'] and b['sceneFrameCurrent']==1 and b['cyclesSeed']==17,'exact batch driver/renderer provenance')
  need(b['source']==base['source'] and b['all48StaticActualTerminal']==base['all48StaticActualTerminal'] and b['all48BlenderBvhBeforeRender']==base['all48BlenderBvhBeforeRender'] and b['actualSegments']==base['actualSegments'] and b['all48RoleCounts']==base['all48RoleCounts'],'exact repeat source/actual full path proof')
  need(b['rendererAdmission'] is b['videoAdmission'] is b['packageAdmission'] is False,'batch admission')
  old=dict(base['settings']);new=dict(b['settings']);old.pop('frames');new.pop('frames');need(old==new,'exact actual render profile')
  need(sorted(p.name for p in d.glob('*.png'))==sorted('frame-%06d.png'%i for i in indices),'no extra/missing PNG')
  for f in b['frames']:
   i=f['frame'];need(f['timeSecondsExact']=={'numerator':i,'denominator':24} and f['sceneFrameCurrent']==1 and f['cyclesSeed']==17,'frame time/seed provenance');register(f,d,bid)
  bReceipts[bid]={'sha256':sha(rb),'gitSha1':gitsha(rb),'bytes':len(rb),'file':str(rp)}
  bstatus[bid]={'state':'complete-verified','indices':indices,**bReceipts[bid]}
 missing=[i for i in range(48) if i not in lookup];backed=[];backup_status='not-supplied'
 if backup_path:
  bkp=json.loads(file(backup_path));need(bkp['schemaVersion']==1 and bkp['seedCommit']==m['seed']['gitCommit'] and isinstance(bkp['batches'],dict),'backup index scope')
  for bid,entry in bkp['batches'].items():
   need(bid in bReceipts and entry['remoteByteReadbackWitness'] is True and GIT_RE.fullmatch(entry['commit']) and entry['rawReceiptSha256']==bReceipts[bid]['sha256'] and len(entry['frames'])==5,'invalid Git root witness')
   rp=P(bReceipts[bid]['file']);rb=file(rp,bReceipts[bid]['sha256']);enc=entry['receiptEncoding'];packed=rb if enc=='raw' else gzip.compress(rb,6,mtime=0) if enc=='gzip-6-mtime0' else None
   need(packed is not None and gitsha(packed)==entry['receiptGitSha1'] and sha(packed)==entry['receiptStoredSha256'],'receipt Git stored exact')
   need([v['frame']for v in entry['frames']]==m['batches'][bid],'Git frame allocation')
   for v in entry['frames']:
    d=lookup[v['frame']];need(v['sha256']==d['sha256'] and v['gitSha1']==d['gitSha1'] and isinstance(v['path'],str) and v['path'] and not v['path'].startswith('/'),'Git PNG witness mismatch')
   need(isinstance(entry['receiptPath'],str) and entry['receiptPath'] and not entry['receiptPath'].startswith('/'),'Git receipt path')
   backed.append(bid)
  backup_status='root-readback-witness-recorded' # not network access by this local ledger
 allcomplete=not missing and all(bstatus[x]['state']=='complete-verified' for x in m['batches'])
 fullbackup=set(backed)==set(m['batches'])
 return {'terminal':'ALL48_EXACT_DIAGNOSTIC_FRAMES_READY_FOR_SEPARATE_ENCODE' if allcomplete and fullbackup else 'DIAGNOSTIC_FRAME_LEDGER_INCOMPLETE_OR_BACKUP_PENDING','scope':'diagnostic only; previous visual HOLD, no AAA/operational/video package admission','quality':m['quality'],'source':m['source'],'completedFrames':len(lookup),'missingFrames':missing,'batches':bstatus,'backupStatus':backup_status,'remoteBackedBatches':sorted(backed),'fullGitBackupWitness':fullbackup,'all48FrameCoverageExact':allcomplete,'frameRoster':[lookup[k]for k in sorted(lookup)],'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
def encoder(m,a):
 need(a['terminal']=='ALL48_EXACT_DIAGNOSTIC_FRAMES_READY_FOR_SEPARATE_ENCODE' and a['all48FrameCoverageExact'] and a['fullGitBackupWitness'] and [x['frame']for x in a['frameRoster']]==list(range(48)),'full frame/backup gate')
 e=m['encoder']
 for p,h in [(e['ffmpeg'],e['ffmpegSha256']),(e['ffprobe'],e['ffprobeSha256']),*e['libraries'].items()]:need(sha(P(p).read_bytes())==h,'encoder binary/lib pin '+p)
 for exe in (e['ffmpeg'],e['ffprobe']):need(e['version'] in subprocess.check_output([exe,'-version'],text=True).splitlines()[0],'encoder version')
def encode(m,a,out):
 encoder(m,a);need(not out.exists() and exact_dir(out.parent),'fresh encode directory');out.mkdir();stage=out/'exact-input-frames';stage.mkdir()
 for rec in a['frameRoster']:
  raw=file(P(rec['file']),rec['sha256']);dest=stage/('frame-%06d.png'%rec['frame']);write_new(dest,raw);need(sha(dest.read_bytes())==rec['sha256'],'staged frame exact')
 write_new(out/'verified-frame-ledger.json',stable_json(a))
 e=m['encoder'];args=[e['ffmpeg'],'-hide_banner','-nostdin','-n','-fflags','+bitexact','-framerate','24','-start_number','0','-i',str(stage/'frame-%06d.png'),'-map','0:v:0','-frames:v','48','-fps_mode','passthrough','-an','-sn','-dn','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-threads:v','1','-x264-params','threads=1:lookahead_threads=1:sliced_threads=0','-flags:v','+bitexact','-map_metadata','-1','-metadata','creation_time=1970-01-01T00:00:00Z','-movflags','+faststart']
 outs=[]
 for tag in ('A','B'):
  target=out/('diagnostic-'+tag+'.mp4');p=subprocess.run(args+[str(target)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,check=False);write_new(out/('encode-'+tag+'.log'),p.stdout);need(p.returncode==0 and target.is_file(),'ffmpeg failed '+tag);outs.append(target)
 aa=outs[0].read_bytes();bb=outs[1].read_bytes();need(aa==bb,'two exact encode byte parity failed')
 cmd=[e['ffprobe'],'-v','error','-count_frames','-show_streams','-show_format','-of','json',str(outs[0])];proberaw=subprocess.check_output(cmd);write_new(out/'ffprobe.json',proberaw);p=json.loads(proberaw);streams=p['streams'];need(len(streams)==1 and streams[0]['codec_type']=='video','video only no audio/subtitle/data')
 v=streams[0];need(v['codec_name']=='h264' and v['pix_fmt']=='yuv420p' and v['width']==640 and v['height']==360 and Fraction(v['r_frame_rate'])==Fraction(24) and Fraction(v['avg_frame_rate'])==Fraction(24) and int(v['nb_read_frames'])==48 and Fraction(v['duration'])==2 and Fraction(p['format']['duration'])==2,'exact dimensions/rate/frame count/duration')
 tcmd=[e['ffprobe'],'-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp','-of','json',str(outs[0])];tbytes=subprocess.check_output(tcmd);write_new(out/'ffprobe-frame-pts.json',tbytes);pts=json.loads(tbytes)['frames'];tb=Fraction(v['time_base']);need(len(pts)==48 and all(Fraction(int(x['best_effort_timestamp']))*tb==Fraction(i,24) for i,x in enumerate(pts)),'exact PTS coverage no interpolation')
 for rec in a['frameRoster']:need(sha(file(P(rec['file'])))==rec['sha256'],'source image mutation')
 result={'terminal':'DIAGNOSTIC_SILENT_2S_VIDEO_TECHNICAL_ONLY_VISUAL_HOLD','source':m['source'],'quality':m['quality'],'frameCount':48,'frameRate':'24/1','duration':'2/1','resolution':[640,360],'audioStreams':0,'ptsAll48Exact':True,'twoEncodesByteExact':True,'videoSha256':sha(aa),'videoBytes':len(aa),'videoFile':outs[0].name,'encoderCommand':args,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'scope':'actual technical diagnostic encoded from all48 verified frames; no AAA/production app or operation parity'}
 write_new(out/'encode-receipt.json',stable_json(result));return result
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--mode',choices=['audit','encode'],required=True)
 for k in ['manifest','seed-dir','batch-root','static','png-ledger']:ap.add_argument('--'+k,type=P,required=True)
 ap.add_argument('--backup-index',type=P);ap.add_argument('--out',type=P);a=ap.parse_args();m=json.loads(file(a.manifest,MANIFEST));o=audit(m,a.seed_dir,a.batch_root,a.static,a.png_ledger,a.backup_index)
 if a.mode=='audit':
  if a.out:write_new(a.out,stable_json(o))
  print(json.dumps({k:o[k]for k in ('terminal','completedFrames','missingFrames','backupStatus','all48FrameCoverageExact')},ensure_ascii=False));return 0
 need(a.out is not None and a.backup_index is not None,'explicit output and Git backup index required for encode')
 # Encoder never invoked until exact full ledger. Preserve any partial new dir on encoder failure.
 z=encode(m,o,a.out);print(json.dumps(z,ensure_ascii=False));return 0
if __name__=='__main__':raise SystemExit(main())
