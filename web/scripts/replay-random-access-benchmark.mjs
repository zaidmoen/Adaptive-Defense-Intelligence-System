import {readFileSync,readdirSync} from "node:fs";
import {isDeepStrictEqual} from "node:util";
import {packReplay,createReplayReader} from "../src/replayCodec.mjs";
const root=new URL("../public/replays/",import.meta.url),rows=[];
for(const name of readdirSync(root).filter(n=>n.endsWith(".json"))){
 const source=JSON.parse(readFileSync(new URL(name,root),"utf8"));
 const packed=JSON.parse(JSON.stringify(packReplay(source)));let max=0,total=0;
 for(let i=0;i<source.frames.length;i++){
   const reader=createReplayReader(packed,0);
   if(!isDeepStrictEqual(reader.getFrame(i),source.frames[i]))throw Error("Mismatch: "+name+" "+i);
   const n=reader.stats().decodedEntries;max=Math.max(max,n);total+=n;
 }
 rows.push({name,frames:source.frames.length,maxColdEntries:max,avgColdEntries:(total/source.frames.length).toFixed(2),lessReconstructionWorkPercent:(100*(1-total/source.frames.length**2)).toFixed(2)});
}
console.table(rows);
