import bakeryNkb120Text from '../../assets/samples/bakery-nkb120-display-trial.json?raw';
import ramenVtb20Text from '../../assets/samples/ramen-vtb20-estimated-ticket-trial.json?raw';
import miniSuperMpr3Text from '../../assets/samples/mini-super-mpr3-receiving-trial.json?raw';
import sampleText from '../../assets/samples/business-samples-linked.json?raw';
import cafeEspressoText from '../../assets/samples/cafe-espresso-extension.json?raw';
import bakeryWorklineText from '../../assets/samples/bakery-workline-width-variants.json?raw';
import bakeryMixerText from '../../assets/samples/bakery-mixer-line.json?raw';
import ramenFryerText from '../../assets/samples/ramen-fryer-extension.json?raw';
import apparelSmalltopText from '../../assets/samples/apparel-smalltop-checkout.json?raw';
import ramenBs096Text from '../../assets/samples/ramen-bs096-width-trial.json?raw';
import convenienceSar350Text from '../../assets/samples/convenience-open-chilled-trial.json?raw';
import convenienceKzBoardText from '../../assets/samples/convenience-board-gondola-trial.json?raw';
import bakeryTreNbText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import ramenHr120btText from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
import ramenMrycl06Text from '../../assets/samples/ramen-mrycl06-fixed-trial.json?raw';
import convenienceMrs060Text from '../../assets/samples/convenience-mrs060-closed-freezer-trial.json?raw';
import ramenMihl10Text from '../../assets/samples/ramen-mihl10-reference-trial.json?raw';
import bakeryMbk4Text from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
import bakeryEquipmentText from '../../assets/samples/bakery-equipment-line.json?raw';
import {buildBusinessSampleDocument, type BusinessSampleManifest} from './businessSampleDocument';
const manifest=JSON.parse(sampleText) as {scenes:BusinessSampleManifest[]};
manifest.scenes.push(JSON.parse(cafeEspressoText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(bakeryWorklineText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(bakeryEquipmentText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(bakeryMixerText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(ramenFryerText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(apparelSmalltopText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(ramenBs096Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(convenienceSar350Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(convenienceKzBoardText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(bakeryTreNbText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(ramenHr120btText) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(ramenMrycl06Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(bakeryMbk4Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(ramenMihl10Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(convenienceMrs060Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(miniSuperMpr3Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(ramenVtb20Text) as BusinessSampleManifest);
manifest.scenes.push(JSON.parse(bakeryNkb120Text) as BusinessSampleManifest);
export const BUSINESS_SAMPLE_CHOICES=manifest.scenes.map(s=>({id:s.id,title:s.title,footprintMm:s.footprintMm,fixtureCount:s.fixtures.length,gapCount:s.gaps.length}));
export function resolveBusinessSampleSelection(id:string){return BUSINESS_SAMPLE_CHOICES.find(s=>s.id===id)??null;}
/** Uses the ordinary import confirmation; does not modify a current document. */
export async function loadBusinessSample(id:string,readOnly:boolean,onImport:(raw:string)=>boolean|Promise<boolean>):Promise<boolean>{
 if(readOnly)return false;const sample=manifest.scenes.find(s=>s.id===id);if(!sample)return false;
 const {document,diagnostics}=buildBusinessSampleDocument(sample);
 if(diagnostics.issues.length)throw Error('業態サンプルの検証要確認: '+diagnostics.issues.join(' / '));
 return await onImport(JSON.stringify(document));
}
