# MBCO-5E source-based modeling, UI baseline accessibility, and QA

MBCO-5E is a separate SKU, not a scaled or modified MBCO-4E. The original 2017 fixed drawing reference gives 925×900×705 mm including projections; current catalog nominal is 900×800×705 mm. Current actual occupied envelope and installation remain unknown. The Blender candidate passes raw geometry at Near/Mid/Far (1102/638/378 triangles, five draws each; five rail pairs at 88 mm pitch, closed door/cavity, fixed projections). Actual Blender front and oblique images were reviewed. Overall visual quality HOLD: red saturation, steel/door glass and rails are not convincing enough. Unregistered; no installed fit, support, operation, utility, safety, or load claim.

- [MBCO-5E static authored source](./mbco5e-static.zip)
- [Blender and raw GLB verification](./mbco5e-raw.zip)
- [Actual studio and visual HOLD](./mbco5e-studio-HOLD.zip)

The NKB accessibility baseline showed a 34 px detail disclosure after a +0.1 mm dimension edit causes a generic fallback. This is an existing issue, not an invalid test oracle. Candidate compact styles not applied; next candidate explicitly addresses fallback and keeps 44 px strict target. [Baseline evidence](./nkb-generic-34px-HOLD.zip).

The strict Markdown admission checker separately audited the remote delta: 338 docs, 23 changed Markdown blobs verified exactly, 114 links, zero broken/invalid. [Receipt](./remote-document-audit.json).
