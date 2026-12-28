"""Exact historic MUGI lighting setup imported as source, then a different source-only still-capture scope."""
import pathlib,hashlib,sys,os,ast
HERE2=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
old=pathlib.Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/MUGI-xfx-presentation-prereg/studio.py');assert H(old)=='c0a48c87f5c057e46c5101249785ce06d22c3b3d3fe0486100c761cb6583154b'
s=old.read_text();marker="for arm in ['A0','B','A1']:";assert s.count(marker)==1;s=s[:s.index(marker)]+(HERE2/'extension.py').read_text();ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old),'HERE2':HERE2})
