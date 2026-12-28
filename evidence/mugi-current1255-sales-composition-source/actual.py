"""Exact current MUGI sales native source setup derivative, separate camera-only package scene."""
import pathlib,hashlib,ast
P=pathlib.Path;HERE3=P(__file__).resolve().parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
current=P('/tmp/mugi-current1255-requalification-source/current-sales-actual.py');ext=HERE3/'actual-extension.py'
assert H(current)=='a29f78d54ad061d0318d4fb0e1f72d55028f070dd244147fccdb149cfe948503'and H(ext)=='e99d6c48acf1ffe8dc1487f74728b05c3643dbe93550c468f4b9d9a83c41ca7b'
s=current.read_text();old="exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old),'HERE2':HERE2})"
new="""marker=' for key in selected:'
assert s.count(marker)==1
s=s[:s.index(marker)]+P('/tmp/mugi-current1255-sales-composition-source/actual-extension.py').read_text()
ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old),'HERE2':HERE2})"""
assert s.count(old)==1;s=s.replace(old,new);ast.parse(s)
exec(compile(s,str(current),'exec'),{'__name__':'__main__','__file__':str(current)})
