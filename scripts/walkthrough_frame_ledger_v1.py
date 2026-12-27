#!/usr/bin/env python3
"""W5 offline frame ledger: blocked receipt bookkeeping, never a render/video executor.
Only existing files are inspected; the only write is an atomic local journal."""
import argparse
import contextlib
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import struct
import sys
import tempfile
import zlib

SCHEMA='floorplan-frame-ledger-v1'
JOB_SCHEMA='floorplan-blocked-render-job-fingerprint-v1'
RENDERER_SCHEMA='floorplan-existing-frame-producer-receipt-v1'
FRAME_SCHEMA='floorplan-existing-frame-receipt-v1'
PNG_MAX=64*1024*1024
RECEIPT_MAX=8*1024*1024
JOURNAL_MAX=32*1024*1024
MAX_FRAMES=36000
NAME=re.compile(r'^frame-([0-9]{6})\.(png|json)$')
SHA=re.compile(r'^[a-f0-9]{64}$')
ID=re.compile(r'^[A-Za-z0-9_.:-]{1,128}$')
PNG_SIG=b'\x89PNG\r\n\x1a\n'
# Known non-executed metadata only. No APNG, palettes, unknown chunks, profiles
# requiring external decoding or decompression of arbitrary text/ICC chunks.
ANCILLARY={b'sRGB',b'gAMA',b'cHRM',b'pHYs',b'oFFs',b'eXIf',b'tEXt'}
GATES=['collision','door-state','geometry-quality','render-quality','renderer execution admission']
class Hold(ValueError):pass
def need(v,code):
    if not v:raise Hold(code)
def hashed(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def sha_ok(x):return type(x) is str and SHA.fullmatch(x) is not None
def id_ok(x):return type(x) is str and ID.fullmatch(x) is not None
def int_ok(x,lo=0,hi=2**53-1):return type(x) is int and lo<=x<=hi
def shape(x,keys):return type(x) is dict and set(x)==set(keys.split())
def same(a,b):return canonical(a)==canonical(b)
def strict_json(raw,code):
    def pairs(items):
        out={}
        for k,v in items:need(k not in out,code);out[k]=v
        return out
    def bad(_):raise Hold(code)
    try:return json.loads(raw.decode('utf-8'),object_pairs_hook=pairs,parse_constant=bad)
    except (UnicodeError,ValueError,RecursionError)as e:raise Hold(code)from e
def job_from_receipt(raw,expected_receipt,expected_job):
    need(sha_ok(expected_receipt) and sha_ok(expected_job) and hashed(raw)==expected_receipt,'preflight-receipt-sha')
    r=strict_json(raw,'preflight-json')
    need(shape(r,'terminal rendererAdmission scope jobFingerprintSha256 job structuralCounts remainingGates') and r['terminal']=='PREFLIGHT_PASS_RENDER_BLOCKED' and r['rendererAdmission'] is False and r['jobFingerprintSha256']==expected_job and type(r['remainingGates']) is list and all(g in r['remainingGates']for g in GATES),'preflight-profile')
    j=r['job']
    need(shape(j,'schema source archiveSha256 manifestSha256 sceneSha256 sidecarSha256 readmeSha256 coordinates cg settings frameRate frameCount frameRange frameRangeSemantics shots rendererAdmission audio video') and j['schema']==JOB_SCHEMA and j['rendererAdmission'] is False and j['audio']==j['video']=='none' and hashed(canonical(j))==expected_job,'job-fingerprint')
    source=j['source'];need(shape(source,'projectId documentVersion profile sha256') and id_ok(source['projectId']) and source['documentVersion']==4 and type(source['documentVersion']) is int and source['profile']=='native-v4-scene-no-view-time-sha256-v1' and sha_ok(source['sha256']),'job-source')
    need(all(sha_ok(j[k])for k in ['archiveSha256','manifestSha256','sceneSha256','sidecarSha256','readmeSha256']),'job-artifact-hash')
    settings=j['settings'];need(shape(settings,'width height samples profile') and settings['profile']=='planned-blender-cycles-v1-not-admitted' and int_ok(settings['width'],320,3840) and int_ok(settings['height'],180,2160) and int_ok(settings['samples'],1,4096),'job-settings')
    cg=j['cg'];need(type(cg) is dict and cg.get('binarySerializationPolicy')=='stable-image-order-v1' and cg.get('ceilingPolicy') in ('include-registered','omit-cutaway') and 'passiveCeiling' not in cg,'job-cg-policy')
    fps=j['frameRate'];count=j['frameCount'];need(int_ok(fps,1,60) and int_ok(count,1,min(MAX_FRAMES,600*fps)) and same(j['frameRange'],[0,count]) and j['frameRangeSemantics']=='zero-based half-open; local shot time=localFrame/frameRate; hard cuts; no camera interpolation across shots','job-frame-range')
    shots=j['shots'];coords=j['coordinates'];need(type(coords) is dict and type(coords.get('levels')) is list and type(shots) is list and 1<=len(shots)<=32,'job-shots')
    levels={x['id']for x in coords['levels']if type(x)is dict and id_ok(x.get('id'))};need(len(levels)==len(coords['levels']) and levels,'job-levels')
    seen=set();end=0;previous=None
    for sh in shots:
        need(shape(sh,'shotId levelId firstFrame endFrameExclusive localTimeNumeratorRange localTimeDenominator transition') and id_ok(sh['shotId']) and sh['shotId'] not in seen and sh['levelId'] in levels and int_ok(sh['firstFrame'],0,count-1) and sh['firstFrame']==end and int_ok(sh['endFrameExclusive'],end+1,count) and same(sh['localTimeNumeratorRange'],[0,sh['endFrameExclusive']-end]) and type(sh['localTimeDenominator'])is int and sh['localTimeDenominator']==fps,'job-shot-interval')
        tr=sh['transition']
        if previous is None:need(tr=={'kind':'start'},'job-cut')
        elif previous!=sh['levelId']:need(tr=={'kind':'hard-cut','reason':'level-change'},'job-cut')
        else:need(tr=={'kind':'hard-cut','reason':'editorial'} or (shape(tr,'kind reason openingId')and tr['kind']=='hard-cut'and tr['reason']=='closed-door-reference'and id_ok(tr['openingId'])),'job-cut')
        end=sh['endFrameExclusive'];previous=sh['levelId'];seen.add(sh['shotId'])
    need(end==count,'job-shot-coverage')
    return j
def specs(job):
    for sh in job['shots']:
        for i in range(sh['firstFrame'],sh['endFrameExclusive']):
            stem='frame-%06d'%i
            yield {'index':i,'shotId':sh['shotId'],'levelId':sh['levelId'],'localFrame':i-sh['firstFrame'],'localTimeDenominator':job['frameRate'],'path':'frames/'+stem+'.png','receiptPath':'receipts/'+stem+'.json','width':job['settings']['width'],'height':job['settings']['height']}
def renderer_binding(raw,expected_sha,job_hash,job):
    need(sha_ok(expected_sha) and hashed(raw)==expected_sha,'renderer-receipt-sha')
    r=strict_json(raw,'renderer-receipt-json')
    need(shape(r,'schema jobFingerprintSha256 source sceneSha256 sidecarSha256 settings renderer rendererAdmission scope audio video') and r['schema']==RENDERER_SCHEMA and r['jobFingerprintSha256']==job_hash and same(r['source'],job['source']) and r['sceneSha256']==job['sceneSha256'] and r['sidecarSha256']==job['sidecarSha256'] and same(r['settings'],job['settings']) and r['rendererAdmission']is False and r['scope']=='declared-existing-frame-producer-only-not-authenticated' and r['audio']==r['video']=='none','renderer-receipt-job')
    engine=r['renderer']
    need(shape(engine,'name version buildSha256 configurationSha256') and engine['name']=='Blender Cycles' and type(engine['version'])is str and re.fullmatch(r'[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}(?:[-+][A-Za-z0-9.-]{1,40})?',engine['version'])and sha_ok(engine['buildSha256'])and sha_ok(engine['configurationSha256']),'renderer-profile')
    return {'sha256':expected_sha,'renderer':engine,'scope':r['scope']}
def png_structure(data,width,height):
    need(33<=len(data)<=PNG_MAX and data[:8]==PNG_SIG,'png-signature')
    off=8;ihdr=None;ended=False;idats=[];phase='header';meta=0;seen=set();chunks=0
    while off<len(data):
        need(off+12<=len(data),'png-chunk-range')
        n,kind=struct.unpack_from('>I4s',data,off);end=off+12+n
        need(end<=len(data) and n<=PNG_MAX and re.fullmatch(b'[A-Za-z]{4}',kind) is not None and 65<=kind[2]<=90,'png-chunk-range')
        part=memoryview(data)[off+8:off+8+n];crc=struct.unpack_from('>I',data,off+8+n)[0]
        need(zlib.crc32(part,zlib.crc32(kind))&0xffffffff==crc,'png-crc')
        chunks+=1;need(chunks<=16384,'png-chunk-count')
        if kind==b'IHDR':
            need(phase=='header' and off==8 and n==13,'png-ihdr')
            ihdr=struct.unpack('>2I5B',part)
            w,h,depth,color,compression,filter_method,interlace=ihdr
            need((w,h)==(width,height),'png-dimensions')
            need(depth==8 and color in (2,6)and compression==filter_method==interlace==0,'png-profile')
            phase='pre-idat'
        elif kind==b'IDAT':
            need(phase in ('pre-idat','idat')and n>0,'png-idat-order')
            phase='idat';idats.append(part)
        elif kind==b'IEND':
            need(phase=='idat' and n==0 and end==len(data)and idats,'png-iend')
            ended=True;off=end;break
        else:
            need(phase=='pre-idat' and kind in ANCILLARY,'png-unsupported-chunk')
            meta+=n;need(meta<=1024*1024,'png-metadata-size')
            if kind!=b'tEXt':need(kind not in seen,'png-duplicate-metadata');seen.add(kind)
            fixed={b'sRGB':1,b'gAMA':4,b'cHRM':32,b'pHYs':9,b'oFFs':9}
            if kind in fixed:need(n==fixed[kind],'png-metadata-size')
        off=end
    need(ended and off==len(data)and ihdr is not None,'png-incomplete')
    channels=3 if ihdr[3]==2 else 4;row=1+width*channels;expected=row*height
    # Strict zlib end-of-stream, exact expected scanline count/bytes and filter
    # bytes. No visual, color-management or unfiltered-pixel quality claim.
    dec=zlib.decompressobj();decoded=bytearray()
    try:
        for part in idats:
            need(not dec.eof,'png-idat-trailing')
            decoded.extend(dec.decompress(part,expected-len(decoded)+1))
            need(len(decoded)<=expected and not dec.unconsumed_tail and not dec.unused_data,'png-inflate-size')
        decoded.extend(dec.flush(expected-len(decoded)+1))
    except zlib.error as e:raise Hold('png-zlib')from e
    need(dec.eof and not dec.unused_data and not dec.unconsumed_tail and len(decoded)==expected,'png-inflate-size')
    need(all(decoded[y*row]<=4 for y in range(height)),'png-row-filter')
    return {'width':width,'height':height,'colorType':ihdr[3],'bitDepth':8,'inflatedScanlineBytes':expected,'inflatedScanlinesSha256':hashed(decoded),'fileBytes':len(data),'fileSha256':hashed(data)}
def inspect_frame(spec,job_hash,binding,png,receipt,prior):
    accepted=prior.get('accepted')if prior else None
    result={**spec,'status':'pending','issue':None,'accepted':accepted}
    if png is None:
        if receipt is not None or accepted is not None:result.update(status='missing',issue='frame-missing')
        return result
    if receipt is None:
        result.update(status='failed',issue='frame-receipt-missing');return result
    try:
        need(binding is not None,'renderer-receipt-required')
        rr=strict_json(receipt,'frame-receipt-json')
        need(shape(rr,'schema jobFingerprintSha256 rendererReceiptSha256 index shotId levelId localFrame localTimeDenominator path width height bytes sha256 rendererAdmission')and rr['schema']==FRAME_SCHEMA and rr['jobFingerprintSha256']==job_hash and rr['rendererReceiptSha256']==binding['sha256'] and rr['rendererAdmission'] is False,'frame-receipt-job')
        for k in ('index','shotId','levelId','localFrame','localTimeDenominator','path','width','height'):need(same(rr[k],spec[k]),'frame-receipt-slot')
        need(int_ok(rr['bytes'],1,PNG_MAX) and rr['bytes']==len(png) and rr['sha256']==hashed(png),'frame-receipt-hash')
        raw=png_structure(png,spec['width'],spec['height']);new={**raw,'receiptSha256':hashed(receipt),'rendererReceiptSha256':binding['sha256']}
        need(accepted is None or same(accepted,new),'frame-accepted-collision')
        result.update(status='verified',issue=None,accepted=new)
    except Hold as e:result.update(status='failed',issue=str(e))
    except (ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,struct.error):result.update(status='failed',issue='frame-malformed')
    return result
def row_valid(row,spec,binding):
    need(shape(row,'index shotId levelId localFrame localTimeDenominator path receiptPath width height status issue accepted')and all(same(row[k],v)for k,v in spec.items()),'journal-slot')
    need(row['status'] in ('pending','verified','missing','failed') and ((row['status']in ('pending','verified')and row['issue']is None)or(row['status']in ('missing','failed')and id_ok(row['issue']))),'journal-status')
    acc=row['accepted']
    if acc is None:need(row['status']!='verified','journal-accepted')
    else:
        need(binding is not None and shape(acc,'width height colorType bitDepth inflatedScanlineBytes inflatedScanlinesSha256 fileBytes fileSha256 receiptSha256 rendererReceiptSha256')and acc['width']==spec['width']and acc['height']==spec['height']and int_ok(acc['colorType'],2,6)and acc['colorType']in (2,6)and acc['bitDepth']==8 and int_ok(acc['inflatedScanlineBytes'],1)and acc['inflatedScanlineBytes']==(1+spec['width']*(3 if acc['colorType']==2 else 4))*spec['height']and int_ok(acc['fileBytes'],1,PNG_MAX)and all(sha_ok(acc[x])for x in ('inflatedScanlinesSha256','fileSha256','receiptSha256'))and acc['rendererReceiptSha256']==binding['sha256'] and row['status']!='pending','journal-accepted')
def count_status(rows):
    counts={k:0 for k in ('pending','verified','missing','failed')}
    for row in rows:counts[row['status']]+=1
    return counts
def journal_body(job,job_hash,receipt_sha,binding,rows,revision,previous,cancelled):
    counts=count_status(rows)
    status='CANCELLED' if cancelled else 'ALL_FRAMES_VERIFIED_RENDER_BLOCKED' if counts['verified']==len(rows)else 'HOLD_MISSING_OR_FAILED' if counts['missing']or counts['failed']else 'DRAFT_PENDING'
    body={'schema':SCHEMA,'jobFingerprintSha256':job_hash,'preflightReceiptSha256':receipt_sha,'job':job,'rendererBinding':binding,'revision':revision,'previousJournalSha256':previous,'cancelled':cancelled,'status':status,'counts':counts,'frames':rows,'rendererAdmission':False,'videoAdmission':False,'audio':'none','video':'none','scope':'local existing-file observations only; not authenticated render, collision, quality or video admission'}
    return {**body,'journalIntegritySha256':hashed(canonical(body))}
def validate_journal(raw,job,job_hash,receipt_sha):
    j=strict_json(raw,'journal-json')
    need(shape(j,'schema jobFingerprintSha256 preflightReceiptSha256 job rendererBinding revision previousJournalSha256 cancelled status counts frames rendererAdmission videoAdmission audio video scope journalIntegritySha256')and j['schema']==SCHEMA and j['jobFingerprintSha256']==job_hash and j['preflightReceiptSha256']==receipt_sha and same(j['job'],job)and j['rendererAdmission']is False and j['videoAdmission']is False and j['audio']==j['video']=='none'and type(j['cancelled'])is bool and int_ok(j['revision']) and (j['previousJournalSha256']is None if j['revision']==0 else sha_ok(j['previousJournalSha256'])),'journal-job')
    binding=j['rendererBinding']
    if binding is not None:
        need(shape(binding,'sha256 renderer scope')and sha_ok(binding['sha256'])and binding['scope']=='declared-existing-frame-producer-only-not-authenticated'and shape(binding['renderer'],'name version buildSha256 configurationSha256')and binding['renderer']['name']=='Blender Cycles'and type(binding['renderer']['version'])is str and sha_ok(binding['renderer']['buildSha256'])and sha_ok(binding['renderer']['configurationSha256']),'journal-binding')
    need(type(j['frames'])is list and len(j['frames'])==job['frameCount'],'journal-frame-count')
    for row,spec in zip(j['frames'],specs(job)):row_valid(row,spec,binding)
    need(same(j,journal_body(job,job_hash,receipt_sha,binding,j['frames'],j['revision'],j['previousJournalSha256'],j['cancelled'])),'journal-integrity')
    return j
def lstat_regular(path):
    s=path.lstat();need(stat.S_ISREG(s.st_mode)and not stat.S_ISLNK(s.st_mode),'path-not-regular')
    return s
def sig(s):return (s.st_dev,s.st_ino,s.st_size,s.st_mtime_ns,s.st_ctime_ns)
def safe_read(path,limit):
    before=lstat_regular(path);need(0<before.st_size<=limit,'file-size')
    fd=os.open(path,os.O_RDONLY|getattr(os,'O_NOFOLLOW',0))
    try:
        need(sig(os.fstat(fd))==sig(before),'file-race')
        with os.fdopen(fd,'rb',closefd=False)as f:raw=f.read(limit+1)
        need(len(raw)==before.st_size and sig(os.fstat(fd))==sig(before) and sig(lstat_regular(path))==sig(before),'file-race')
        return raw
    finally:os.close(fd)
def directory(path):
    # No symlink root or ancestor; lexical absolute path, not resolve().
    p=Path(os.path.abspath(path))
    for ancestor in [*reversed(p.parents),p]:
        s=ancestor.lstat();need(stat.S_ISDIR(s.st_mode)and not stat.S_ISLNK(s.st_mode),'directory-not-real')
    return p
def snapshot(frames,receipts,count):
    out={}
    for folder,suffix in ((frames,'png'),(receipts,'json')):
        for x in folder.iterdir():
            m=NAME.fullmatch(x.name);need(m is not None and m[2]==suffix and int(m[1])<count,'unexpected-frame-path')
            out[(suffix,int(m[1]))]=sig(lstat_regular(x))
    return out
@contextlib.contextmanager
def lock(root):
    path=root/'.frame-ledger.lock'
    try:fd=os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY|getattr(os,'O_NOFOLLOW',0),0o600)
    except FileExistsError as e:raise Hold('journal-locked')from e
    try:
        with os.fdopen(fd,'wb')as f:f.write(b'frame-ledger-v1\n');f.flush();os.fsync(f.fileno())
        yield
    finally:path.unlink()
def atomic_write(path,journal,previous):
    raw=json.dumps(journal,ensure_ascii=False,indent=2,allow_nan=False).encode()+b'\n'
    need(len(raw)<=JOURNAL_MAX,'journal-size')
    if previous is None:need(not path.exists()and not path.is_symlink(),'journal-exists')
    else:need(hashed(safe_read(path,JOURNAL_MAX))==previous,'journal-race')
    fd,tmp=tempfile.mkstemp(prefix='.frame-ledger-',suffix='.tmp',dir=path.parent)
    try:
        with os.fdopen(fd,'wb')as f:f.write(raw);f.flush();os.fsync(f.fileno())
        if previous is None:
            # Exclusive first creation, no overwrite even if another process
            # ignores the cooperative lock. Hard link is atomic on this filesystem.
            os.link(tmp,path);os.unlink(tmp)
        else:
            need(hashed(safe_read(path,JOURNAL_MAX))==previous,'journal-race')
            os.replace(tmp,path)
        # Local rename is atomic; directory fsync on platforms that support it.
        if hasattr(os,'O_DIRECTORY'):
            dfd=os.open(path.parent,os.O_RDONLY|os.O_DIRECTORY)
            try:os.fsync(dfd)
            finally:os.close(dfd)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
def update(root,operation,preflight,receipt_sha,job_hash,renderer_raw=None,renderer_sha=None):
    job=job_from_receipt(preflight,receipt_sha,job_hash);root=directory(root);frames=directory(root/'frames');receipts=directory(root/'receipts')
    journal_path=root/'ledger.json';count=job['frameCount']
    with lock(root):
        # Cancellation does not inspect or claim any frame data; even a bad
        # producer file must not prevent stopping a valid journal.
        before=None if operation=='cancel' else snapshot(frames,receipts,count)
        if operation=='init':
            need(renderer_raw is None and renderer_sha is None,'init-no-producer')
            need(not before,'init-existing-frames')
            j=journal_body(job,job_hash,receipt_sha,None,[inspect_frame(sp,job_hash,None,None,None,None)for sp in specs(job)],0,None,False);previous=None
        else:
            raw=safe_read(journal_path,JOURNAL_MAX);previous=hashed(raw);old=validate_journal(raw,job,job_hash,receipt_sha)
            need(not old['cancelled'],'journal-cancelled')
            if operation=='cancel':
                need(renderer_raw is None and renderer_sha is None,'cancel-no-producer')
                j=journal_body(job,job_hash,receipt_sha,old['rendererBinding'],old['frames'],old['revision']+1,previous,True)
            elif operation=='resume':
                need(renderer_raw is not None and renderer_sha is not None,'renderer-receipt-required')
                binding=renderer_binding(renderer_raw,renderer_sha,job_hash,job)
                need(old['rendererBinding'] is None or same(old['rendererBinding'],binding),'renderer-receipt-collision')
                rows=[]
                for sp,prior in zip(specs(job),old['frames']):
                    i=sp['index'];png=None;rr=None
                    try:
                        if ('png',i)in before:png=safe_read(root/sp['path'],PNG_MAX)
                        if ('json',i)in before:rr=safe_read(root/sp['receiptPath'],RECEIPT_MAX)
                        rows.append(inspect_frame(sp,job_hash,binding,png,rr,prior))
                    except Hold as e:rows.append({**sp,'status':'failed','issue':str(e),'accepted':prior['accepted']})
                j=journal_body(job,job_hash,receipt_sha,binding,rows,old['revision']+1,previous,False)
            else:raise Hold('operation')
        if before is not None:need(snapshot(frames,receipts,count)==before,'frame-directory-race')
        atomic_write(journal_path,j,previous)
        return j
def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('operation',choices=['init','resume','cancel']);p.add_argument('--root',type=Path,required=True);p.add_argument('--preflight',type=Path,required=True);p.add_argument('--expected-preflight-sha256',required=True);p.add_argument('--expected-job-fingerprint',required=True);p.add_argument('--renderer-receipt',type=Path);p.add_argument('--expected-renderer-receipt-sha256')
    a=p.parse_args(argv)
    try:
        need((a.renderer_receipt is None)==(a.expected_renderer_receipt_sha256 is None),'renderer-receipt-required')
        if a.operation!='resume':need(a.renderer_receipt is None,'operation-no-producer')
        r=update(a.root,a.operation,safe_read(a.preflight,RECEIPT_MAX),a.expected_preflight_sha256,a.expected_job_fingerprint,safe_read(a.renderer_receipt,RECEIPT_MAX)if a.renderer_receipt else None,a.expected_renderer_receipt_sha256)
        print(json.dumps({k:r[k]for k in ('status','counts','revision','jobFingerprintSha256','journalIntegritySha256','rendererAdmission','videoAdmission','audio','video')},ensure_ascii=False))
        return 2 if r['status']=='HOLD_MISSING_OR_FAILED'else 0
    except Hold as e:issue=str(e)
    except (OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,struct.error):issue='malformed-or-unreadable-input'
    print(json.dumps({'status':'HOLD','issue':issue,'rendererAdmission':False,'videoAdmission':False,'audio':'none','video':'none'}));return 1
if __name__=='__main__':raise SystemExit(main())
