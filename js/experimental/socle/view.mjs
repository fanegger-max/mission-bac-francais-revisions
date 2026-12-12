export function view(groups,moduleId,{preview=false}={}){return (groups[moduleId]??[]).map(g=>({...g,series:g.series.filter(s=>preview||s.active)})).filter(g=>preview||g.series.length);}
