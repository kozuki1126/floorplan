"""Exact anchored source Vite derivative. Does not edit base."""
from pathlib import Path
import hashlib,json
D=Path(__file__).parent;B=Path('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work/candidate-private')
p=B/'vite.config.ts';original=p.read_bytes();assert hashlib.sha256(original).hexdigest()=='bb458c9de7733bd54b6a86f6a16e871249bb74480de33776615f5f246e77ff55'
s=original.decode();edits=[
("import {resolveArchiveGeneratedPrivateBuildV2,transformArchiveGeneratedPrivateAppV2,BAGGING_PRIVATE_TRANSPORTS_V2,baggingPrivateTransportFileV2} from './src/lib/archiveGeneratedPrivateBuildTransformV2';","import {resolveArchiveGeneratedPrivateBuildV2,transformArchiveGeneratedPrivateAppV2,BAGGING_PRIVATE_TRANSPORTS_V2,baggingPrivateTransportFileV2} from './src/lib/archiveGeneratedPrivateBuildTransformV2';\nimport {resolveArchiveGeneratedPrivateBuildV3,transformArchiveGeneratedPrivateAppV3,EQUIPMENT_PRIVATE_TRANSPORTS_V3,equipmentPrivateTransportFileV3} from './src/lib/archiveGeneratedPrivateBuildTransformV3';"),
("const archiveGeneratedV2Private=resolveArchiveGeneratedPrivateBuildV2(process.env);","const archiveGeneratedV2Private=resolveArchiveGeneratedPrivateBuildV2(process.env);\nconst archiveGeneratedV3Private=resolveArchiveGeneratedPrivateBuildV3(process.env);"),
("(archiveGeneratedV2Private?transformArchiveGeneratedPrivateAppV2:transformArchiveGeneratedPrivateAppV1)","(archiveGeneratedV3Private?transformArchiveGeneratedPrivateAppV3:archiveGeneratedV2Private?transformArchiveGeneratedPrivateAppV2:transformArchiveGeneratedPrivateAppV1)"),
("const externalBuiltinDeliveryPlugin:Plugin=", "const equipmentPrivateTransportPlugin:Plugin={name:'floorplan-private-equipment-transport-v3',apply:'build',buildStart(){for(const p of EQUIPMENT_PRIVATE_TRANSPORTS_V3){const source=readFileSync(new URL('./'+p.source,import.meta.url));if(source.length!==p.bytes||createHash('sha256').update(source).digest('hex')!==p.sha256)throw Error('Private equipment transport mismatch');this.emitFile({type:'asset',fileName:equipmentPrivateTransportFileV3(p.id),source});}}};\nconst externalBuiltinDeliveryPlugin:Plugin="),
("...(archiveGeneratedV2Private?[baggingPrivateTransportPlugin]:[]),","...(archiveGeneratedV2Private?[baggingPrivateTransportPlugin]:[]),...(archiveGeneratedV3Private?[equipmentPrivateTransportPlugin]:[]),")
]
for a,b in edits:assert s.count(a)==1 and b not in s;s=s.replace(a,b,1)
back=s
for a,b in reversed(edits):assert back.count(b)==1;back=back.replace(b,a,1)
assert back.encode()==original
(D/'payload/vite.config.ts').write_bytes(s.encode())
print(json.dumps({'status':'PASS_EXACT_VITE_SOURCE_ANCHORS_AND_INVERSE_ONLY','baseSHA':hashlib.sha256(original).hexdigest(),'candidateSHA':hashlib.sha256(s.encode()).hexdigest(),'edits':len(edits),'baseUnchanged':p.read_bytes()==original,'newFlagDefaultFalse':True,'buildActual':False},indent=2))
