#!/usr/bin/env python3
"""Fresh private ATELIER B-only source requalification stage; no worker execution."""
import pathlib,hashlib,shutil,json
P=pathlib.Path;R=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo');OLD=P('/tmp/offline-cg-source-atelier-authority-1226-v3');OUT=P('/tmp/offline-cg-source-atelier-industry-1255')
H=lambda b:hashlib.sha256(b).hexdigest()
PIN='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'
def inv(r):
 h=hashlib.sha256();n=0
 for p in sorted((r/'src').rglob('*'),key=lambda p:p.relative_to(r).as_posix()):
  assert not p.is_symlink()
  if p.is_file():
   b=p.read_bytes();n+=1;h.update((p.relative_to(r).as_posix()+chr(0)+str(len(b))+chr(0)+H(b)+chr(10)).encode())
 return [n,h.hexdigest()]
assert inv(R)==[1255,PIN] and inv(OLD)==[1226,'2cd36c503253f9c972d6848dde36e335e0e14e2eb15e246f3b52ebd73663dae0']
assert not OUT.exists()
f='scripts/offline-cg/atelierAuthorityArm.worker.ts';g='scripts/offline-cg/vitest.atelier-authority.config.ts';c='scripts/offline-cg/contract.mjs'
b=(OLD/f).read_bytes();assert H(b)=='2d29a917ba74e08c43db91385b6845266fec546813dbf829aa9d6da4ef274aca'
q=[(b"check(['A0','B','A1','O0','O1','NEG'].includes(arm),'explicit arm');",b"check(arm==='B','explicit current-source B-only arm');"),(b"const expectedInventory={files:oldArm?1224:1226,sha256:oldArm?'6c7a6a52ce3eac05370870065297b32382473778b19a72d1f2236f1c409ca5a1':'2cd36c503253f9c972d6848dde36e335e0e14e2eb15e246f3b52ebd73663dae0',algorithm:SOURCE_INVENTORY.algorithm};",b"const expectedInventory={files:1255,sha256:'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb',algorithm:SOURCE_INVENTORY.algorithm};")]
for a,z in q:assert b.count(a)==1;b=b.replace(a,z)
assert H(b)=='e98bf4ef16e5e1a662d74e9bb8581c216ddc621130217ef5e37600649303ad47'
assert H((OLD/g).read_bytes())=='83ade504be19e190d4674d61240ee54177644b9c2272f13175b0da2aedd31c0c'
assert H((R/c).read_bytes())=='4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d'
# Fresh private stage, real current src and current standalone scripts, actual known old asset/backend symlink layout.
OUT.mkdir()
for name in ('README.md','index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'):
 shutil.copy2(R/name,OUT/name)
for name in ('assets','artifacts','docs','evidence','node_modules','public'):
 (OUT/name).symlink_to((OLD/name).resolve(),target_is_directory=True)
shutil.copytree(R/'src',OUT/'src',symlinks=True)
shutil.copytree(R/'scripts',OUT/'scripts',symlinks=True)
assert not (OUT/f).exists() and not (OUT/g).exists()
(OUT/f).write_bytes(b);shutil.copy2(OLD/g,OUT/g)
assert inv(OUT)==inv(R)==[1255,PIN] and not (OUT/'dist').exists()
print(json.dumps({'terminal':'ATELIER_1255_B_SOURCE_STAGE_ONLY','source':inv(OUT),'workerSha':H((OUT/f).read_bytes()),'configSha':H((OUT/g).read_bytes()),'contractSha':H((OUT/c).read_bytes()),'stage':str(OUT),'ordinaryAppEdited':False,'workerRun':False},indent=2))
