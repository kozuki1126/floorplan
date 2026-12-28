# N180 full-scene geometry V2 correction, no visibility threshold change

Original V1 source Git 80d1f0f4e2727878ad5218c6f9876c974d21f133, SHA256 2ce4bd4a65b5cf8bdfca7bf0876f851909263696bdd0953731c3ecb3411922ed. Root actual session60163 exited 1 at line27 mode==4 assertion. This is original HOLD, not a visibility result. No actual receipt was produced. Preserve root literal session output independently.

Frozen app source ThreePreview.tsx SHA256 e8f8ab567fec2ba893812d7b3c0294bbffebad400bc83c100b3d0978bd88e878, lines17238–17252: host adds physical segment Mesh first; optionally adds LineSegments(EdgesGeometry(mesh.geometry), LineBasicMaterial color #43504b transparent opacity .36) with same position. Both exact A0 and B expose these three nontriangle primitives only:
- node849 / mesh831 / material182 / physical sibling848 mesh830 mat181
- node851 / mesh833 / material184 / physical sibling850 mesh832 mat183
- node854 / mesh835 / material186 / physical sibling853 mesh834 mat185

All parent847, owned by wall-fictional-cafe-service-redesign-kitchen-front; all mode1, POSITION only, no indices, 24 line segment endpoints; exact same transforms as physical triangle sibling. Independent raw accessor readback for both A0/B: max endpoint distance to sibling vertices 0.0m for all six copies; 24 line and 24 solid vertices each; min segment length 0.09000000357627869m. Material exact glTF compatibility source LineBasicMaterial, unlit-basic, KHR_materials_unlit, BLEND. This decoration has no physical surface; its underlying wall triangles remain included. Every other nontriangle mode is a HOLD. No GLB edits.

V2 source Git f9387d9a7fc22cf6468fc1477c6c9201a5f075fc SHA256 3531899ee3e788c6d9b92a8c60044d27343fcf4f7aa91ffe5a5b6e1ce5efd5fa AST PASS. Exact same viewpoints, marker, 1µm ray distance thresholds and four-front-role gate; explicit A0/B exclusion list equivalence. No actual execution yet, no operation/visibility admission.
