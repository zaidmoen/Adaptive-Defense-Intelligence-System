import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual} from "node:util";
import {packReplay,unpackReplay} from "../src/replayCodec.mjs";
const here=dirname(fileURLToPath(import.meta.url));
const args=process.argv.slice(2);
if(args.length===2){const source=JSON.parse(readFileSync(args[0],"utf8"));const packed=packReplay(source);const json=JSON.stringify(packed);if(!isDeepStrictEqual(source,unpackReplay(JSON.parse(json))))throw Error("Round trip failed");writeFileSync(args[1],json,{flag:"wx"});console.log("Packed",Buffer.byteLength(json),"bytes");}
else if(!args.length){const root=resolve(here,"../public/replays");const rows=[];for(const name of readdirSync(root).filter(n=>n.endsWith(".json"))){const source=JSON.parse(readFileSync(resolve(root,name),"utf8"));const packed=packReplay(source);const json=JSON.stringify(packed);if(!isDeepStrictEqual(source,unpackReplay(JSON.parse(json))))throw Error("Round trip failed: "+name);const original=Buffer.byteLength(JSON.stringify(source)),delta=Buffer.byteLength(json);rows.push({name,frames:source.frames.length,original,delta,reductionPercent:((1-delta/original)*100).toFixed(2),ratio:(original/delta).toFixed(2)});}console.table(rows);}
else throw Error("Usage: node scripts/replay-benchmark.mjs [input.json output.json]");
