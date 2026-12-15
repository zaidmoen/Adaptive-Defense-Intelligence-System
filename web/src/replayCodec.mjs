// Lossless checkpoint + field-delta replay codec. Treat decoded objects as immutable.
export function packReplay(replay, interval = 32) {
  if (!Number.isSafeInteger(interval) || interval < 1 || interval > 10000) throw Error("Invalid checkpoint interval");
  const {frames, ...header} = replay;
  const entries = [];
  let previous;
  for (let i=0;i<frames.length;i++) {
    const frame=frames[i], {squads,...meta}=frame;
    if (!previous || i%interval===0 || previous.squads.length!==squads.length ||
       squads.some((s,j)=>s.id!==previous.squads[j].id || Object.keys(s).join("\0")!==Object.keys(previous.squads[j]).join("\0"))) {
      entries.push({snapshot:frame});
    } else {
      const patches=[];
      for(let j=0;j<squads.length;j++){
        const before=previous.squads[j], after=squads[j], changes={};
        for(const key of Object.keys(after)) {
          if (JSON.stringify(before[key])!==JSON.stringify(after[key])) changes[key]=after[key];
        }
        if(Object.keys(changes).length) patches.push([j,changes]);
      }
      const delta = {meta,patches}, snapshot = {snapshot:frame};
      // Choose the smaller representation; periodic checkpoints still bound seek work.
      entries.push(JSON.stringify(delta).length < JSON.stringify(snapshot).length ? delta : snapshot);
    }
    previous=frame;
  }
  return {format:"aegis-delta-v1",interval,header,entries};
}

function readHeader(value) {
  const {header,entries,interval}=value;
  if(!header || typeof header!=="object" || header.schemaVersion!==1 || !Array.isArray(entries) || entries.length<1 || entries.length>10001 || !Number.isSafeInteger(interval) || interval<1 || interval>10000) throw Error("Invalid delta replay");
  return {header,entries,interval};
}

function applyEntry(entry, previous, i, interval) {
  if (!entry || typeof entry!=="object") throw Error("Invalid delta entry");
  if(Object.hasOwn(entry,"snapshot")){
    const frame=entry.snapshot;
    if(!frame || !Array.isArray(frame.squads) || frame.squads.length>200) throw Error("Invalid checkpoint");
    return frame;
  }
  if(!previous || i%interval===0 || !entry.meta || typeof entry.meta!=="object" || Array.isArray(entry.meta) || !Array.isArray(entry.patches) || entry.patches.length>previous.squads.length) throw Error("Invalid delta patch");
  const squads=previous.squads.slice(), seen=new Set();
  for(const patch of entry.patches){
    if(!Array.isArray(patch)||patch.length!==2) throw Error("Invalid squad patch");
    const [j,changes]=patch;
    if(!Number.isSafeInteger(j)||j<0||j>=squads.length||seen.has(j)||!changes||typeof changes!=="object"||Array.isArray(changes)||Object.keys(changes).some(k=>k==="id"||!Object.hasOwn(squads[j],k))) throw Error("Invalid squad patch");
    seen.add(j);
    squads[j]={...squads[j],...changes};
  }
  return {...entry.meta,squads};
}

export function unpackReplay(value) {
  if (!value || value.format!=="aegis-delta-v1") return value;
  const {header,entries,interval}=readHeader(value);
  const frames=[];
  for(let i=0;i<entries.length;i++) frames.push(applyEntry(entries[i],frames[i-1],i,interval));
  return {...header,frames};
}

// Trusted, immutable packed data. Validates checkpoints at construction and patches on demand.
// For untrusted file imports, retain full replay validation before display.
export function createReplayReader(value, capacity=8) {
  if(!value || value.format!=="aegis-delta-v1") throw Error("Expected delta replay");
  if(!Number.isSafeInteger(capacity)||capacity<0||capacity>256) throw Error("Invalid cache capacity");
  const {header,entries,interval}=readHeader(value);
  const checkpoints=new Int32Array(entries.length);
  let last=-1;
  for(let i=0;i<entries.length;i++){
    const e=entries[i];
    if(!e||typeof e!=="object")throw Error("Invalid delta entry");
    if(Object.hasOwn(e,"snapshot")) {applyEntry(e,undefined,i,interval);last=i;}
    if(last<0 || (i%interval===0&&last!==i))throw Error("Missing checkpoint");
    checkpoints[i]=last;
  }
  const cache=new Map();
  let decodedEntries=0, hits=0, misses=0;
  const remember=(i,frame)=>{
    if(!capacity)return;
    cache.delete(i);cache.set(i,frame);
    if(cache.size>capacity)cache.delete(cache.keys().next().value);
  };
  return {
    header, length:entries.length,
    getFrame(i){
      if(!Number.isSafeInteger(i)||i<0||i>=entries.length)throw RangeError("Invalid frame index");
      if(cache.has(i)){const frame=cache.get(i);remember(i,frame);hits++;return frame;}
      misses++;
      let start=checkpoints[i],frame;
      for(let j=i-1;j>=start;j--)if(cache.has(j)){frame=cache.get(j);start=j+1;break;}
      for(let j=start;j<=i;j++){frame=applyEntry(entries[j],frame,j,interval);decodedEntries++;remember(j,frame);}
      return frame;
    },
    stats(){return {decodedEntries,hits,misses,cachedFrames:cache.size};},
    clear(){cache.clear();}
  };
}
