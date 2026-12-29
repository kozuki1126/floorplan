"""Paired benchmark only; existing actual OFF + EXTERNAL outputs.
Fresh child per arm, warm natural OS cache, no new Vite, no cache dropping.
No writes, no current gate change, no memory/time admission threshold.
"""
import argparse, hashlib, importlib.util, json, os, pathlib, resource, statistics, subprocess, sys, time
P=pathlib.Path
H=lambda b:hashlib.sha256(b).hexdigest()
PLAN_SHA='2ca34bdfc0f0eecfd2035fa57c77b336e8036ed3572a4d91dc469898044b6eb6'
VERIFY_SHA='ae5c235bc2fa69d557c5d8dfb60b0b58490d6a188e187207eaff070d78c60c25'
HELPER_SHA='26f004a9692491f018ff2f9879788c8da9aa133ab30dcac468e1319f3e6b3c66'
BASE=[1454,'f5539da9f43cefa0823fe4b8ae2f0a3213b54e74d769ce00b461ee134a7b3b8f']
CAND=[1458,'8f5a7a07bc2c4026b908744c3b9306d71822c6b241717ee5edface897f9511d2']
MODES={'off':(8,38453353),'external':(259,32049924)}
MODES_ORDER=('off','external')
ORDER=(('old','new'),('new','old'),('new','old'),('old','new'))

def avail():
    return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def check_resource():
    m=avail();assert m>=4194304,'RESOURCE_PRELAUNCH_HOLD'
    assert len(os.sched_getaffinity(0))==1,'SINGLE_CPU_REQUIRED'
    return m

def exact(p,h):
    b=p.read_bytes();assert H(b)==h;return b
def prepare(a,mode):
    p=json.loads(exact(a.plan,PLAN_SHA));exact(a.verify,VERIFY_SHA);exact(a.helper,HELPER_SHA)
    assert p['baseSource']==BASE and p['candidateSource']==CAND and p['priorBuildSource'][mode]==BASE
    st=json.loads((a.work/'stage.json').read_bytes());assert st['terminal']=='SOURCE_EXACT_STAGE_ONLY'and st['source']==CAND
    br=json.loads((a.work/('build-'+mode+'.json')).read_bytes())
    ir=json.loads((a.work/('build-'+mode+'-independent.json')).read_bytes())
    assert br['actualExit']==0 and br['source']==CAND and H((a.work/('build-'+mode+'.log')).read_bytes())==br['logSHA']
    assert ir['terminal']=='PASS_BUILD_BOUNDARY_ONLY'and ir['mode']==mode and ir['source']==CAND and ir['priorModeSource']==BASE and ir['allPriorByteExact']
    expected=p['priorBuildFiles'][mode];assert (len(expected),sum(x['bytes']for x in expected.values()))==MODES[mode]
    return P(p['priorBuildDirs'][mode]), a.work/('dist-'+mode),expected

def blob(p):
    b=p.read_bytes()
    return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()}

def original_files(root):
    return {p.relative_to(root).as_posix():blob(p)for p in root.rglob('*')if p.is_file()and not p.is_symlink()}

def old_exact(old,new,expected):
    # Mirrors current compact verify.py build(mode) positive branch, not subprocess git.
    a=original_files(old);b=original_files(new)
    assert a==expected and b==expected
    eq={k:(old/k).read_bytes()==(new/k).read_bytes()for k in expected}
    assert all(eq.values())
    return {'oldManifest':a,'newManifest':b,'directByteEqual':eq,
            'logicalBytesRead':4*sum(v['bytes']for v in expected.values())}

def new_module(p):
    spec=importlib.util.spec_from_file_location('pair_helper',p)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    return m

def worker(a,mode,algorithm):
    old,new,expected=prepare(a,mode);m=new_module(a.helper)
    before=check_resource();rss0=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    start=time.perf_counter_ns();cpu=time.process_time_ns()
    r=old_exact(old,new,expected) if algorithm=='old' else m.compare_tree(old,new,expected)
    cpu_ns=time.process_time_ns()-cpu;elapsed_ns=time.perf_counter_ns()-start
    rss1=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss;after=avail()
    # Full output digests/direct parity every arm, before and after resource metrics.
    assert r['oldManifest']==r['newManifest']==expected and set(r['directByteEqual'])==set(expected) and all(r['directByteEqual'].values())
    digest=H(json.dumps(expected,sort_keys=True,separators=(',',':')).encode())
    return {'mode':mode,'algorithm':algorithm,'paths':len(expected),'expectedManifestSHA':digest,
            'directAll':True,'wallNs':elapsed_ns,'processCpuNs':cpu_ns,'processPeakRSSKiB':rss1,
            'preCompareProcessHwmKiB':rss0,'hostMemAvailableBeforeKiB':before,'hostMemAvailableAfterKiB':after,
            'logicalBytesRead':r['logicalBytesRead'],'cpuAffinity':sorted(os.sched_getaffinity(0))}

def main(a):
    check_resource();stats={};allrows=[]
    for mode in MODES_ORDER:
        prepare(a,mode)
        # Two natural warm-ups (not included in timing summary). No forced cache.
        # Reverse warmup order across modes to prevent always favoring one algorithm.
        warm=('old','new')if mode=='off'else('new','old')
        pairs=[];warms=[]
        def one(algo):
            check_resource()
            cmd=[sys.executable,'-B',str(P(__file__).resolve()),'--helper',str(a.helper),'--plan',str(a.plan),'--verify',str(a.verify),'--work',str(a.work),'--worker','--mode',mode,'--algorithm',algo]
            out=subprocess.run(cmd,check=True,capture_output=True,text=True,timeout=90)
            r=json.loads(out.stdout);assert r['algorithm']==algo and r['mode']==mode and r['directAll'] and r['cpuAffinity']==sorted(os.sched_getaffinity(0))
            if algo=='old':assert r['logicalBytesRead']==4*MODES[mode][1]
            else:assert r['logicalBytesRead']==2*MODES[mode][1]
            return r
        for algo in warm:warms.append(one(algo))
        for order in ORDER:
            pair=[one(algo)for algo in order];assert pair[0]['expectedManifestSHA']==pair[1]['expectedManifestSHA']==warms[0]['expectedManifestSHA']==warms[1]['expectedManifestSHA']
            pairs.append(pair);allrows.extend(pair)
        old=[next(x for x in pair if x['algorithm']=='old')for pair in pairs]
        new=[next(x for x in pair if x['algorithm']=='new')for pair in pairs]
        def vals(rows,k):return [x[k]for x in rows]
        speed=[o['wallNs']/n['wallNs']for o,n in zip(old,new)]
        stats[mode]={'warmupExcluded':warms,'measuredPairs':pairs,
            'medianWallNsOldNew':[statistics.median(vals(old,'wallNs')),statistics.median(vals(new,'wallNs'))],
            'medianCpuNsOldNew':[statistics.median(vals(old,'processCpuNs')),statistics.median(vals(new,'processCpuNs'))],
            'medianProcessPeakRSSKiBOldNew':[statistics.median(vals(old,'processPeakRSSKiB')),statistics.median(vals(new,'processPeakRSSKiB'))],
            'pairedWallRatioOldDivNew':speed,'pairedWallRatioMedian':statistics.median(speed),
            'pairedWallRatioMinMax':[min(speed),max(speed)],
            'allSampleHashesAndDirectCompareExact':True}
    assert len(allrows)==16
    return {'terminal':'EXACT_PAIR_COMPARATOR_WARM_CACHE_PAIRED_BENCHMARK_ONLY','sourceModeStats':stats,
        'measuredCount':16,'warmupCount':4,'actualViteNewBuildCount':0,'sourceOrRuntimeChange':False,'cacheDropOrForce':False,
        'scope':'Wall/CPU times measured inside fresh one-CPU child only, interpreter/import/preflight excluded. Natural warm page cache, ordinary filesystem state. HWM is full child process including preflight/import; host memory before/after snapshots are not min/VRAM. No full workflow speed extrapolation, no runtime adoption.'}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--helper',type=P,required=True);p.add_argument('--plan',type=P,required=True);p.add_argument('--verify',type=P,required=True);p.add_argument('--work',type=P,required=True);p.add_argument('--worker',action='store_true');p.add_argument('--mode',choices=MODES);p.add_argument('--algorithm',choices=('old','new'));a=p.parse_args()
    print(json.dumps(worker(a,a.mode,a.algorithm)if a.worker else main(a),indent=2))
