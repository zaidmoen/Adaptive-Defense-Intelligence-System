type IconName = "grid"|"activity"|"list"|"upload"|"layers"|"sliders"|"reset"|"back"|"next"|"play"|"pause";
export function Brand(){return <svg className="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 3 37 13v14L20 37 3 27V13L20 3Z" stroke="currentColor" strokeWidth="1.4"/><path d="m11 27 9-17 9 17m-15-5h12M20 10v7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
export function Glyph({name}:{name:IconName}){const paths:Record<IconName,React.ReactNode>={
grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
activity:<path d="M3 12h4l3-7 4 14 3-7h4"/>,
list:<><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.1M3 12h.1M3 18h.1"/></>,
upload:<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>,
layers:<><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></>,
sliders:<><path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="var(--panel)"/><circle cx="15" cy="12" r="2" fill="var(--panel)"/><circle cx="10" cy="18" r="2" fill="var(--panel)"/></>,
reset:<path d="M3 11a9 9 0 1 1 3 7M3 4v7h7"/>,
back:<path d="M7 5v14m12-14-9 7 9 7Z"/>,
next:<path d="M17 5v14M5 5l9 7-9 7Z"/>,
play:<path d="m8 5 12 7-12 7Z" fill="currentColor" stroke="none"/>,
pause:<><path d="M9 5v14M15 5v14" strokeWidth="3"/></>};return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>}
