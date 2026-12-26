import {readFileSync,existsSync} from "node:fs";
import path from "node:path";
import {decodeDocumentationMarkdown} from "../ui-qa-pose-oven-current/scripts/decode-documentation-markdown.mjs";
const base="/tmp/floorplan-20261223/repo";
const baseline=readFileSync("baseline-paths.txt","utf8").trimEnd().split("\n");
const added=JSON.parse(readFileSync("delta-paths.json","utf8"));
const remote=new Set([...baseline,...added]);
const dirs=new Set(["."]);
for(const p of remote){let d=path.posix.dirname(p);while(d!=="."){dirs.add(d);d=path.posix.dirname(d);}}
const indexes=[...remote].filter(p=>p==="README.md" || (/^(docs|evidence)\//.test(p)&&/\.md$/.test(p)));
let bad=[],invalid=[],targets=0;
for(const p of indexes){
 const local=existsSync("md/"+p)?"md/"+p:base+"/"+p;
 let src; try{src=decodeDocumentationMarkdown(readFileSync(local))}catch(e){invalid.push([p,String(e)]);continue}
 const links=[...src.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(m=>m[1].trim().replace(/^<|>$/g,"")).filter(t=>!t.startsWith("#")&&!/^[a-z]+:/i.test(t)).map(t=>decodeURIComponent(t.split("#")[0]));
 for(const link of links){targets++;const target=path.posix.normalize(path.posix.join(path.posix.dirname(p),link));if(!remote.has(target)&&!dirs.has(target))bad.push([p,link,target]);}
}
const result={baselinePaths:baseline.length,deltaPaths:added.length,uniqueRemotePaths:remote.size,indexes:indexes.length,changedMarkdown:indexes.filter(p=>added.includes(p)).length,targets,bad,invalid};
console.log(JSON.stringify(result,null,2));if(bad.length||invalid.length)process.exitCode=1;
