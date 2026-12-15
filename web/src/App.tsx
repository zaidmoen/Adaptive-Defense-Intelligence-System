import { useEffect, useMemo, useRef, useState } from "react";
import Battlefield from "./Battlefield";
import { type ReplayTimeline } from "./types";
import { decodeReplay } from "./decodeReplay";
import { Brand, Glyph } from "./Icons";

export default function App() {
  const [replay, setReplay] = useState<ReplayTimeline | null>(null),
    [error, setError] = useState("");
  const [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1),
    [selected, setSelected] = useState("A01");
  const [vision, setVision] = useState(true),
    [paths, setPaths] = useState(true),
    [intel, setIntel] = useState(true);
  const [demo, setDemo] = useState("ridge-selective");
  const file = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const activeLoad = useRef<AbortController | null>(null);
  const [loadStats, setLoadStats] = useState<{ bytes: number; fullBytes: number; format: string; decodeMs: number } | null>(null);
  useEffect(() => {
    activeLoad.current?.abort();
    const abort = new AbortController();
    activeLoad.current = abort;
    setPlaying(false);
    setLoading(true);
    fetch(`./replays-v2/${demo}.json`, { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error("Demo could not be loaded");
        return r.text();
      })
      .then((text) => decodeReplay(text, abort.signal))
      .then(({replay: r, stats}) => {
        if (abort.signal.aborted) return;
        setLoadStats(stats);
        setReplay(r);
        setIndex(0);
        setSelected(r.getFrame(0).squads[0]?.id ?? "");
        setError("");
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      }).finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [demo]);
  useEffect(() => {
    if (!playing || !replay) return;
    const id = setInterval(
      () =>
        setIndex((i) => {
          if (i >= replay.frameCount - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        }),
      250 / speed,
    );
    return () => clearInterval(id);
  }, [playing, speed, replay]);
  const load = async (f: File) => {
    activeLoad.current?.abort();
    const abort = new AbortController();
    activeLoad.current = abort;
    setPlaying(false);
    setLoading(true);
    try {
      if (f.size > 40 * 1024 * 1024) throw Error("Replay limit is 40 MB");
      const {replay: r, stats} = await decodeReplay(await f.text(), abort.signal);
      if (abort.signal.aborted) return;
      setLoadStats(stats);
      setReplay(r);
      setIndex(0);
      setPlaying(false);
      setSelected(r.getFrame(0).squads[0]?.id ?? "");
      setError("");
    } catch (e) {
      if (!abort.signal.aborted) setError((e as Error).message);
    } finally { if (!abort.signal.aborted) setLoading(false); }
  };
  useEffect(() => () => activeLoad.current?.abort(), []);
  const eventIndex = useMemo(() => {
    const events = replay?.events.filter(e => e.kind !== "fire") ?? [];
    return { events, sorted: events.every((e, i) => i === 0 || e.tick >= events[i-1].tick) };
  }, [replay]);
  if (!replay)
    return (
      <main className="loading"><div className="loading-mark"><Brand /></div><span className="overline">AEGIS / RESEARCH CONSOLE</span><h1>{error ? "Replay unavailable" : "Preparing your workspace"}</h1><p>{error || "Validating the recorded dataset and preparing the visualization."}</p>{error && <button className="secondary" onClick={() => window.location.reload()}>Retry loading</button>}</main>
    );
  const frame = replay.getFrame(Math.min(index, replay.frameCount - 1)),
    squad = frame.squads.find((s) => s.id === selected);
  const count = (side: string) =>
    frame.squads
      .filter((s) => s.side === side)
      .reduce((n, s) => n + s.alive.length, 0);
  let events;
  if (eventIndex.sorted) {
    let lo = 0, hi = eventIndex.events.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (eventIndex.events[mid].tick <= frame.tick) lo = mid + 1; else hi = mid; }
    events = eventIndex.events.slice(Math.max(0, lo - 7), lo).reverse();
  } else {
    events = eventIndex.events.filter(e => e.tick <= frame.tick).slice(-7).reverse();
  }
  const initial = replay.getFrame(0);
  const allyCount = count("ally"), enemyCount = count("enemy");
  const startCount = (side: string) => initial.squads.filter(s => s.side === side).reduce((n,s) => n+s.alive.length,0);
  const progress = replay.frameCount > 1 ? 100 * index / (replay.frameCount - 1) : 100;
  const saved = loadStats && loadStats.format === "delta v1" ? Math.max(0, 100 * (1-loadStats.bytes/loadStats.fullBytes)) : null;
  const seek = (n: number) => { setPlaying(false); setIndex(Math.max(0,Math.min(replay.frameCount-1,n))); };
  const togglePlay = () => { if (index >= replay.frameCount-1) setIndex(0); setPlaying(p=>!p); };
  const stats = [
    { label:"Base integrity", value:frame.baseHealth.toFixed(0), unit:"%", note:"Recorded state", tone:"cyan", percent:frame.baseHealth, icon:"activity" },
    { label:"Friendly units", value:allyCount, unit:"", note:`${startCount("ally")} at start`, tone:"mint", percent:startCount("ally") ? 100*allyCount/startCount("ally") : 0, icon:"layers" },
    { label:"Hostile units", value:enemyCount, unit:"", note:`${startCount("enemy")} at start`, tone:"rose", percent:startCount("enemy") ? 100*enemyCount/startCount("enemy") : 0, icon:"layers" },
    { label:"Messages", value:frame.messages, unit:"", note:`${frame.dispatches} support assignments`, tone:"violet", percent:null, icon:"activity" }
  ] as const;
  return (
    <div className="shell">
      <header className="topbar">
        <a className="brand" href="#overview" aria-label="AEGIS overview"><Brand /><div><strong>AEGIS<span>.</span></strong><small>RESEARCH SYSTEMS</small></div></a>
        <nav className="nav" aria-label="Workspace navigation">
          <a href="#overview" className="nav-primary"><Glyph name="grid"/> Workspace</a>
          <a href="#performance"><Glyph name="activity"/> Performance</a>
          <a href="#events"><Glyph name="list"/> Event log</a>
        </nav>
        <div className="top-actions"><span className="version">V0.4</span><button className="secondary import" onClick={()=>file.current?.click()}><Glyph name="upload"/> Import replay</button></div>
        <input ref={file} type="file" accept=".json" hidden onChange={e=>{if(e.target.files?.[0])void load(e.target.files[0]); e.target.value="";}}/>
      </header>
      <main id="overview">
        <section className="workspace-bar">
          <div><div className="overline"><span className="accent-line"/> SIMULATION LAB <span className="slash">/</span> 01</div><h1>Replay workspace<span>.</span></h1><p>Inspect recorded simulation states, replay timelines and data-engine performance.</p></div>
          <div className="workspace-status"><span className="status-dot"/>{loading ? "Loading dataset" : playing ? "Replay running" : "Replay ready"}<small>RECORDED DATA · LOCAL SESSION</small></div>
        </section>
        {error && <div className="error" role="alert">{error}</div>}
        <section className="metrics" aria-label="Simulation overview">
          {stats.map(s=><article key={s.label} className={`metric tone-${s.tone}`}><div className="metric-head"><span>{s.label}</span><Glyph name={s.icon}/></div><div className="metric-value">{s.value}<small>{s.unit}</small></div><div className="metric-note">{s.note}</div>{s.percent!==null && <div className="meter"><i style={{width:`${Math.max(0,Math.min(100,s.percent))}%`}}/></div>}</article>)}
        </section>
        <div className="layout">
          <section className="map-panel" aria-label="Replay visualization">
            <div className="panel-heading"><div><div className="overline">01 / VISUALIZATION</div><h2>Simulation viewport</h2></div><div className="viewport-meta"><span className="tag">60 × 40 GRID</span><span className="tag">OBSERVER</span></div></div>
            <div className="viewport">
              <Battlefield replay={replay} frame={frame} selected={selected} onSelect={setSelected} vision={vision} paths={paths} intel={intel}/>
            </div>
            <div className="legend"><span><i className="dot ally"/> Friendly</span><span><i className="dot enemy"/> Hostile</span><span>▲ Scout</span><span>● Infantry</span><span>■ Heavy</span><span className="muted terrain-legend">Recorded terrain / top-down view</span></div>
            <div className="timeline">
              <div className="timeline-top"><div><span className="overline">PLAYBACK TIMELINE</span><div className="tick"><span>{String(frame.tick).padStart(3,"0")}</span><small> / {String(replay.lastTick).padStart(3,"0")} ticks</small></div></div><div className="timeline-right"><span>{Math.round(progress)}% complete</span><select aria-label="Replay speed" value={speed} onChange={e=>setSpeed(+e.target.value)}>{[0.5,1,2,4].map(n=><option key={n} value={n}>{n}× speed</option>)}</select></div></div>
              <input aria-label="Replay timeline" className="scrubber" type="range" min="0" max={replay.frameCount-1} value={Math.min(index,replay.frameCount-1)} onChange={e=>seek(+e.target.value)} style={{background:`linear-gradient(to right, var(--accent) ${progress}%, var(--line) ${progress}%)`}}/>
              <div className="transport"><button className="icon-button" aria-label="Restart replay" title="Restart" onClick={()=>seek(0)}><Glyph name="reset"/></button><button className="icon-button" aria-label="Previous frame" title="Previous frame" onClick={()=>seek(index-1)}><Glyph name="back"/></button><button className="play" aria-label={playing?"Pause replay":"Play replay"} onClick={togglePlay}><Glyph name={playing?"pause":"play"}/><span>{playing?"Pause":"Play"}</span></button><button className="icon-button" aria-label="Next frame" title="Next frame" onClick={()=>seek(index+1)}><Glyph name="next"/></button><span className="frame-counter">FRAME {index+1} / {replay.frameCount}</span></div>
            </div>
          </section>
          <aside className="inspector">
            <section className="card"><div className="panel-heading"><div><div className="overline">02 / DATASET</div><h2>Experiment</h2></div><Glyph name="layers"/></div><div className="card-body">
              <label className="field-label" htmlFor="scenario">Recorded scenario</label>
              <select id="scenario" value={demo} onChange={e=>setDemo(e.target.value)}><option value="ridge-selective">Ridge / Selective coordination</option><option value="ridge-periodic">Ridge / Periodic broadcast</option><option value="ridge-isolated">Ridge / Isolated squads</option><option value="stress-selective">Stress / 1,000 initial units</option></select>
              <dl><dt>Loaded scenario</dt><dd>{replay.scenario}</dd><dt>Policy</dt><dd>{replay.policy}</dd><dt>Seed</dt><dd>{replay.seed}</dd><dt>Frames</dt><dd>{replay.frameCount}</dd></dl>
              <p className="hint">Each preset loads a separate recorded run. Imported replay metadata is shown above.</p>
            </div></section>
            <section className="card"><div className="panel-heading"><div><div className="overline">03 / INSPECTOR</div><h2>Selected squad</h2></div><span className="tag">{selected || "—"}</span></div><div className="card-body">
              <label className="field-label" htmlFor="squad">Squad ID</label><select id="squad" value={selected} onChange={e=>setSelected(e.target.value)}>{frame.squads.map(s=><option key={s.id} value={s.id}>{s.id} · {s.kind}</option>)}</select>
              {squad && <><div className="squad-summary"><div><span className="overline">{squad.side}</span><h3>{squad.kind}</h3></div><strong className={squad.side==="ally"?"green":"red"}>{squad.alive.length}<small> / {initial.squads.find(s=>s.id===squad.id)?.alive.length ?? 25}</small></strong></div><dl><dt>State</dt><dd>{squad.state}</dd><dt>Support target</dt><dd>{squad.target ?? "—"}</dd><dt>Position</dt><dd>{squad.x.toFixed(1)}, {squad.y.toFixed(1)}</dd></dl></>}
              <p className="hint">Select a squad from the list or viewport. Formation offsets are illustrative.</p>
            </div></section>
            <section className="card"><div className="panel-heading"><div><div className="overline">04 / DISPLAY</div><h2>View options</h2></div><Glyph name="sliders"/></div><div className="card-body toggles">
              {([["Vision radius",vision,setVision],["Planned routes",paths,setPaths],["Contact links",intel,setIntel]] as const).map(([label,value,set])=><label key={label}><span>{label}</span><input type="checkbox" checked={value} onChange={e=>set(e.target.checked)}/></label>)}
              <p className="hint">Observer view; radius is not a guarantee of line of sight.</p>
            </div></section>
          </aside>
        </div>
        <section id="performance" className="performance">
          <div className="panel-heading"><div><div className="overline">05 / ENGINE TELEMETRY</div><h2>Replay performance</h2><p>Measured for the currently loaded replay.</p></div><span className="tag">{loadStats?.format ?? "No data"}</span></div>
          {loadStats ? <div className="perf-grid"><div className="perf-feature"><span className="overline">RAW PAYLOAD REDUCTION</span><strong>{saved===null?"—":`${saved.toFixed(1)}%`}</strong><div className="comparison"><div><span>Full JSON</span><b>{(loadStats.fullBytes/1024).toFixed(1)} KiB</b></div><div className="compare-track"><i style={{width:"100%"}}/></div><div><span>Loaded payload</span><b>{(loadStats.bytes/1024).toFixed(1)} KiB</b></div><div className="compare-track actual"><i style={{width:`${Math.min(100,100*loadStats.bytes/Math.max(1,loadStats.fullBytes))}%`}}/></div></div></div><div className="perf-detail"><div><span>Worker decode / validation</span><strong>{loadStats.decodeMs.toFixed(1)} <small>ms</small></strong></div><div><span>Replay format</span><strong className="text-value">{loadStats.format}</strong></div><div><span>Reconstructed-frame cache</span><strong>{loadStats.format==="delta v1"?"8":"—"} <small>{loadStats.format==="delta v1"?"max frames":""}</small></strong></div><p className="hint">Raw UTF-8 JSON before HTTP compression. Worker time excludes startup, transfer and rendering; full validation occurs before lazy playback.</p></div></div> : <p className="empty">Load a replay to inspect measured payload and decode statistics.</p>}
        </section>
        <section id="events" className="event-panel"><div className="panel-heading"><div><div className="overline">06 / RECORDED EVENTS</div><h2>Decision stream</h2></div><span className="tag">UP TO T+{frame.tick}</span></div>{events.length ? <div className="event-table"><div className="event-columns"><span>Tick</span><span>Type</span><span>Entities</span><span>Recorded detail</span></div>{events.map((e,i)=><div className="event" key={`${e.tick}-${i}`}><code>T+{String(e.tick).padStart(3,"0")}</code><span className={`badge ${e.kind}`}>{e.kind}</span><b>{e.source} → {e.target}</b><span>{e.reason}</span></div>)}</div> : <div className="empty"><Glyph name="list"/><p>No report or support events at this position. Move the timeline to inspect recorded events.</p></div>}</section>
      </main>
      <footer><span>AEGIS / RESEARCH PROTOTYPE</span><span>Recorded fictional simulation · No real-world performance claims</span></footer>
    </div>
  );
}
