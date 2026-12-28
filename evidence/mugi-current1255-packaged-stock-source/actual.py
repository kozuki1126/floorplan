"""Exact current1255 sales setup derivative; separate sealed packages A0/B/A1 only."""
import pathlib,hashlib,ast
P=pathlib.Path;HERE3=P(__file__).resolve().parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
current=P('/tmp/mugi-current1255-requalification-source/current-sales-actual.py');ext=HERE3/'actual-extension.py'
assert H(current)=='a29f78d54ad061d0318d4fb0e1f72d55028f070dd244147fccdb149cfe948503'and H(ext)=='7e9237e10b87c4f9de063171ceac4aa10044824063c6fee113d3140b65e7a8e2'
s=current.read_text();old="exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old),'HERE2':HERE2})"
new="""marker=' for key in selected:'
assert s.count(marker)==1
s=s[:s.index(marker)]+P('/tmp/mugi-current1255-packaged-stock-source/actual-extension.py').read_text()
ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old),'HERE2':HERE2})"""
assert s.count(old)==1;s=s.replace(old,new);ast.parse(s)
exec(compile(s,str(current),'exec'),{'__name__':'__main__','__file__':str(current)})
