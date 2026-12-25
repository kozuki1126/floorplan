/** Catalog presentation only: the full identity remains in the parent
 * accessible button label and this metadata title. Only exact, already visible
 * ASCII product-code tokens are eligible; never infer a suffix or normalize. */
const boundary=(char:string|undefined)=>char===undefined||/[\s()（）\[\]【】、，,:：・]/u.test(char);
export function catalogLabelAlreadyShowsModel(label:string,model:string):boolean{
 if(!/^[A-Za-z0-9][A-Za-z0-9 ._/#-]+[A-Za-z0-9]$/.test(model)||!/[0-9]/.test(model))return false;
 for(let i=label.indexOf(model);i>=0;i=label.indexOf(model,i+1)){
  if(boundary(i===0?undefined:label[i-1])&&boundary(i+model.length===label.length?undefined:label[i+model.length]))return true;
 }
 return false;
}
export function CatalogPresetIdentity({label,manufacturer,model}:{label:string;manufacturer:string;model:string}){
 const full=`${manufacturer} / ${model}`;
 const compact=manufacturer.trim().length>0&&catalogLabelAlreadyShowsModel(label,model);
 if(!compact)return <span className="asset-preset-model" title={full}>{full}</span>;
 // Manufacturer and dimensions can share the line when space permits.
 // Model itself is already present in the untruncated product-name line.
 return <span className="asset-preset-model" title={full} data-catalog-model-in-name="true" style={{flex:'0 1 auto'}}>{manufacturer}</span>;
}
