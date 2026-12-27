"""Static ROI admission on historical actual owner map and predicted new material/support, no image."""
import runpy,contextlib,io,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
with contextlib.redirect_stdout(io.StringIO()):r=runpy.run_path(str(Path(__file__).with_name('mask-prediction.py')))
src=Path(__file__).with_name('audit.py').read_text();ns={'__file__':str(Path(__file__).with_name('audit.py'))};exec(src[:src.index("if sys.argv[1]=='--prereg':")],ns)
for k in ['pairs','erode','rectmask','RECT','TH','T','ROLL','hm','pairs_sha']:globals()[k]=ns[k]
o,m,expected,support,ids=r['o'],r['m'],r['expected'],r['support'],r['r']['propIds'];target=o==ids.index(T)+1;roll=o==ids.index(ROLL)+1;unchanged=erode(target&(m==expected));pp=[pairs(i,support,expected,target)for i in(1,2)];native={k:rectmask(v)&(o==0)for k,v in RECT.items()}
gates={'unchangedCore':int(unchanged.sum())>=TH['unchangedCoreMin'],'roll':int(roll.sum())>=TH['rollCountMin'],'native':min(int(v.sum())for v in native.values())>=TH['nativeCountMin'],'pairs':min(map(len,pp))>=TH['pairMinSamples']}
assert all(gates.values())
print(json.dumps({'terminal':'PASS_STATIC_SCOREASSIGN_ROI_CAPACITY_SOURCE_ONLY','gates':gates,'unchangedCore':int(unchanged.sum()),'roll':int(roll.sum()),'nativeCounts':{k:int(v.sum())for k,v in native.items()},'matchedCollars':list(map(len,pp)),'pairHashes':list(map(pairs_sha,pp)),'unchangedCoreSHA':hm(unchanged),'scope':'static predicted material/source mask and actual historical owner only, no actual B image'},indent=2))
