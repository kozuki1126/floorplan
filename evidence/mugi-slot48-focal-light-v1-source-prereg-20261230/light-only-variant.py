"""Future isolated presentation-light delta, not a renderer or permit.
Do not call in the existing driver; new independent permit, same-VM fresh A0/B/A1
preflight, source/camera and resource gates are required by the external runner.
Pure serialization/strict four-energy edit only after authentic original rig created.
"""
import copy,json,hashlib,math
from pathlib import Path
TARGET="PRESENTATION_ONLY__fixture-fictional-bakery-mugi-xfx-03-02"
DONORS=tuple("PRESENTATION_ONLY__fixture-fictional-bakery-mugi-xfx-01-0"+str(i) for i in (1,2,3))
CHANGES={TARGET:72.0,**{n:24.0 for n in DONORS}}
def validate_expected(expected):
 A=expected["A"];B=expected["B"];assert expected["changes"]==CHANGES
 a=copy.deepcopy(A);b=copy.deepcopy(B);old=a.pop("rig");new=b.pop("rig")
 assert b.pop("lightingScope")=="same 3 diagnostic neutral lights plus 12 source-bound CG-only proxies; 03-02 energy 72, 01-01/02/03 energy 24, other 8 energy 36, total proxy 432; native lights authored OFF; no physical lux claim; no CG bread props"
 a.pop("lightingScope") # descriptive metadata follows the exact changed energy record
 assert a==b and len(old)==len(new)==15 and len(set(r[0] for r in old))==15
 assert len([r for r in old if r[0].startswith("PRESENTATION_ONLY__")])==12
 assert len([r for r in old if r[0].startswith("DIAGNOSTIC ")])==3
 assert sum(r[3] for r in old)==sum(r[3] for r in new)==5932
 proxy=lambda rows:sum(r[3] for r in rows if r[0].startswith("PRESENTATION_ONLY__"))
 assert proxy(old)==proxy(new)==432
 for x,y in zip(old,new):
  assert x[:3]==y[:3] and x[4:]==y[4:]
  if x[0] in CHANGES:assert x[3]==36 and y[3]==CHANGES[x[0]]
  else:assert x==y
 return old,new
def serialize_rig(scene,names):
 """Actual Blender object roster, no geometry or camera access.
 The caller must separately prove source-native/GLB/renderer configuration.
 """
 objects={o.name:o for o in scene.objects if o.type=="LIGHT"}
 assert set(objects)==set(names) and len(objects)==15
 # Distinct actual datablocks: never modify a shared energy value.
 assert len({o.data.as_pointer() for o in objects.values()})==15
 rows=[]
 for name in names:
  o=objects[name];d=o.data
  assert o.parent is None and d.type=="AREA"
  rows.append([name,list(o.location),list(o.rotation_euler),float(d.energy),d.shape,float(d.size),float(d.size_y),list(d.color)])
 return rows,objects
def apply_after_independent_preflight(scene,expected,arm):
 """Future runner-only. A0/A1 are read-only. Fresh process for every arm.
 No auth, command, file, render, native design, model, light-type or queue action.
 """
 assert arm in ("A0","B","A1")
 old,new=validate_expected(expected);names=[r[0] for r in old]
 before,objects=serialize_rig(scene,names)
 assert before==old,"actual original rig differs; do not normalize or silently fit"
 if arm in ("A0","A1"):return {"arm":arm,"before":before,"after":before,"changed":[]}
 try:
  for n,v in CHANGES.items():objects[n].data.energy=v
  after,_=serialize_rig(scene,names)
  assert after==new,"actual B light delta is not exact"
 except Exception:
  for n in CHANGES:objects[n].data.energy=36.0
  restored,_=serialize_rig(scene,names)
  assert restored==old,"rollback failed; discard process"
  raise
 return {"arm":arm,"before":before,"after":after,"changed":list(CHANGES)}
