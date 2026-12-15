import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {packReplay,unpackReplay,createReplayReader} from "../src/replayCodec.mjs";
const root=new URL("../public/replays/",import.meta.url);
for(const name of readdirSync(root).filter(n=>n.endsWith(".json"))){
 test("random access: "+name,()=>{
   const source=JSON.parse(readFileSync(new URL(name,root),"utf8"));
   const packed=JSON.parse(JSON.stringify(packReplay(source)));
   assert.deepEqual(unpackReplay(packed),source);
   const reader=createReplayReader(packed,8);
   for(let i=source.frames.length-1;i>=0;i--){
     const cold=createReplayReader(packed,0);
     assert.deepEqual(cold.getFrame(i),source.frames[i]);
     assert.ok(cold.stats().decodedEntries<=packed.interval);
     assert.deepEqual(reader.getFrame(i),source.frames[i]);
     assert.deepEqual(reader.getFrame(i),source.frames[i]);
     assert.ok(reader.stats().cachedFrames<=8);
   }
   assert.ok(reader.stats().hits>=source.frames.length);
   assert.throws(()=>reader.getFrame(-1),RangeError);
   assert.throws(()=>reader.getFrame(reader.length),RangeError);
   reader.clear();assert.equal(reader.stats().cachedFrames,0);
 });
}
test("malformed checkpoint and patch rejection",()=>{
 const source={schemaVersion:1,frames:[{tick:0,squads:[{id:"a",x:0}]},{tick:1,squads:[{id:"a",x:1}]}]};
 const packed=packReplay(source,2);
 packed.entries[1].patches=[[99,{x:1}]];
 assert.throws(()=>createReplayReader(packed).getFrame(1));
 const broken=packReplay(source,1);broken.entries[1]={meta:{tick:1},patches:[]};
 assert.throws(()=>createReplayReader(broken));
});
