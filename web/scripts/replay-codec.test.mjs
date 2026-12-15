import test from "node:test";
import assert from "node:assert/strict";
import {packReplay,unpackReplay} from "../src/replayCodec.mjs";
const sample={schemaVersion:1,seed:42,grid:[[0]],events:[],frames:Array.from({length:70},(_,tick)=>({tick,baseHealth:100,squads:[{id:"a",x:tick%3,alive:[1,2],path:[]},{id:"b",x:0,alive:[3],path:[]}]}))};
test("lossless round trip across checkpoints",()=>{const packed=packReplay(sample);assert.ok(packed.entries[32].snapshot);assert.deepEqual(unpackReplay(JSON.parse(JSON.stringify(packed))),sample);});
test("unchanged objects are shared",()=>{const decoded=unpackReplay(packReplay(sample));assert.equal(decoded.frames[0].squads[1],decoded.frames[1].squads[1]);});
test("legacy format is supported",()=>assert.equal(unpackReplay(sample),sample));
test("reject invalid indices and missing checkpoints",()=>{const a=packReplay(sample);a.entries[1].patches=[[999,{x:2}]];assert.throws(()=>unpackReplay(a));const b=packReplay(sample);b.entries[32]={meta:{tick:32},patches:[]};assert.throws(()=>unpackReplay(b));});
