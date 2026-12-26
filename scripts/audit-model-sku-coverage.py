#!/usr/bin/env python3
"""Read-only SKU discovery across source, ledger, docs and evidence archive indexes.

A hit is a lead, not proof of model equivalence or registration. Absence of a hit
is not proof that a SKU is ungenerated. Check authoritative archive identity,
raw manifest, and source before choosing a new manufacturing/modeling task.
"""
from __future__ import annotations

import argparse
import json
import re
import zipfile
from collections import defaultdict
from pathlib import Path

TEXT_EXT = {'.ts','.tsx','.js','.mjs','.py','.json','.jsonl','.csv','.md','.txt','.yaml','.yml','.xml'}
META = re.compile(r'(?:manifest|source|research|catalog|ledger|audit|readme|plan|report|metadata|model|validation|receipt|proof|scope|summary|index)',re.I)
ROOTS = ('src','assets/catalog','assets/pilots','evidence','docs')

def sku_pattern(sku: str) -> re.Pattern[str]:
    # Case-insensitive literal with ASCII alphanumeric boundary; Japanese context is accepted.
    return re.compile(r'(?<![A-Za-z0-9])'+re.escape(sku)+r'(?![A-Za-z0-9])',re.I)

def main() -> None:
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--sku',action='append',required=True)
    p.add_argument('--out',type=Path);p.add_argument('--text-cap',type=int,default=4*1024*1024)
    p.add_argument('--member-cap',type=int,default=500000);p.add_argument('--archive-cap',type=int,default=1800000)
    a=p.parse_args();root=a.root.resolve(strict=True);assert a.text_cap>0 and a.member_cap>0 and a.archive_cap>0
    skus=list(dict.fromkeys(x.strip() for x in a.sku if x.strip()));assert skus
    patterns={x:sku_pattern(x) for x in skus}; hits=defaultdict(list); stats=defaultdict(int); skips=[]
    def hit(kind, label, text):
        for sku,rx in patterns.items():
            m=rx.search(text)
            if m:
                before=text[max(0,m.start()-65):m.end()+85].replace('\n',' ').replace('\r',' ')
                hits[sku].append({'kind':kind,'path':label,'snippet':before})
    def readtext(buf):return buf.decode('utf-8','replace')
    for sub in ROOTS:
        directory=root/sub
        if not directory.is_dir():continue
        for f in sorted(directory.rglob('*')):
            if not f.is_file() or f.is_symlink():continue
            rel=str(f.relative_to(root));stats['files_indexed']+=1; hit('path',rel,rel)
            if f.suffix.lower()=='.zip':
                stats['zip_indexed']+=1
                try:
                    with zipfile.ZipFile(f) as z:
                        count=0
                        for item in z.infolist():
                            if item.is_dir():continue
                            label=rel+'!'+item.filename;stats['zip_member_names_indexed']+=1;hit('archive-member-name',label,item.filename)
                            name=Path(item.filename).name
                            if Path(name).suffix.lower() not in TEXT_EXT or not META.search(name):continue
                            if item.file_size>a.member_cap or count+item.file_size>a.archive_cap or item.flag_bits&1:
                                stats['zip_metadata_skipped']+=1;continue
                            if item.compress_size and item.file_size/item.compress_size>1000:
                                stats['zip_metadata_skipped']+=1;continue
                            data=z.read(item);count+=len(data);stats['zip_metadata_read']+=1;hit('archive-metadata',label,readtext(data))
                except (zipfile.BadZipFile,OSError,RuntimeError,NotImplementedError) as e:
                    stats['zip_unreadable']+=1;skips.append({'path':rel,'reason':type(e).__name__})
                continue
            if '.zip.part' in f.name or f.suffix.lower() in {'.7z','.tar','.gz'}:
                stats['split_or_other_archives_not_reconstructed']+=1
            if f.suffix.lower() not in TEXT_EXT:continue
            if f.stat().st_size>a.text_cap:stats['text_skipped_size']+=1;continue
            try:
                text=readtext(f.read_bytes());stats['text_read']+=1;hit('text',rel,text)
            except OSError as e:
                stats['text_unreadable']+=1;skips.append({'path':rel,'reason':type(e).__name__})
    results={sku:{'count':len(hits[sku]),'hits':hits[sku]} for sku in skus}
    out={'scope':'read-only exact literal SKU leads; no modeling, registration, or demand changes','searchedRoots':list(ROOTS),'stats':dict(stats),'unreadable':skips,'results':results,'limits':['case-insensitive literal matching, not aliases','archive member names indexed; only bounded metadata text read','split/other archives not reconstructed; consult exact manifest','no hit is not proof of ungenerated; source + registry + archive identity required']}
    data=json.dumps(out,ensure_ascii=False,indent=2)+'\n'
    if a.out:
        assert not a.out.exists(), 'refuse to overwrite audit'
        a.out.write_text(data,encoding='utf-8')
    else:print(data,end='')
    print('indexed',stats['files_indexed'],'zip',stats['zip_indexed'],'metadata',stats['zip_metadata_read'],'hits',[(s,results[s]['count']) for s in skus])
if __name__=='__main__':main()
