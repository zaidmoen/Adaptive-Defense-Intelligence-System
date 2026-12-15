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
      entries.push({meta,patches});
    }
    previous=frame;
  }
  return {format:"aegis-delta-v1",interval,header,entries};
}

export function unpackReplay(value) {
  if (!value || value.format!=="aegis-delta-v1") return value;
  const {header,entries,interval}=value;
  if(!header || typeof header!=="object" || header.schemaVersion!==1 || !Array.isArray(entries) || entries.length<1 || entries.length>10001 || !Number.isSafeInteger(interval) || interval<1 || interval>10000) throw Error("Invalid delta replay");
  const frames=[];
  let previous;
  for(let i=0;i<entries.length;i++){
    const entry=entries[i];
    if (!entry || typeof entry!=="object") throw Error("Invalid delta entry");
    let frame;
    if(Object.hasOwn(entry,"snapshot")){
      frame=entry.snapshot;
      if(!frame || !Array.isArray(frame.squads) || frame.squads.length>200) throw Error("Invalid checkpoint");
    }else{
      if(!previous || i%interval===0 || !entry.meta || typeof entry.meta!=="object" || Array.isArray(entry.meta) || !Array.isArray(entry.patches) || entry.patches.length>previous.squads.length) throw Error("Invalid delta patch");
      const squads=previous.squads.slice(), seen=new Set();
      for(const patch of entry.patches){
        if(!Array.isArray(patch)||patch.length!==2) throw Error("Invalid squad patch");
        const [j,changes]=patch;
        if(!Number.isSafeInteger(j)||j<0||j>=squads.length||seen.has(j)||!changes||typeof changes!=="object"||Array.isArray(changes)||Object.keys(changes).some(k=>k==="id"||!Object.hasOwn(squads[j],k))) throw Error("Invalid squad patch");
        seen.add(j);
        squads[j]={...squads[j],...changes};
      }
      frame={...entry.meta,squads};
    }
    frames.push(frame);
    previous=frame;
  }
  return {...header,frames};
}
