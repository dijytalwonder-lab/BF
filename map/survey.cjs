const d=JSON.parse(require('fs').readFileSync(process.argv[2])),E=d.elements,c={},lat0=12.97475,lon0=77.60725;
const X=o=>Math.round((o.lon-lon0)*111320*Math.cos(lat0*Math.PI/180)),Z=o=>Math.round(-(o.lat-lat0)*110574);
for(const e of E){const t=e.tags||{},k=e.type+':'+(t.highway?'hw='+t.highway:t.building?'building':t.leisure||t.landuse||t.natural||t.place);c[k]=(c[k]||0)+1}
console.log(c);
const r={};for(const e of E)if(e.type==='way'&&e.tags?.highway&&e.tags.name){const n=e.tags.name;const q=(r[n]||={k:new Set,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,one:0,n:0,w:new Set});q.k.add(e.tags.highway);q.n++;if(e.tags.oneway==='yes')q.one++;if(e.tags.lanes)q.w.add(e.tags.lanes);for(const g of e.geometry){q.x0=Math.min(q.x0,X(g));q.x1=Math.max(q.x1,X(g));q.z0=Math.min(q.z0,Z(g));q.z1=Math.max(q.z1,Z(g))}}
for(const [n,q] of Object.entries(r).sort((a,b)=>b[1].n-a[1].n).slice(0,75))console.log(n,'|',[...q.k].join(),'| x',q.x0,q.x1,'z',q.z0,q.z1,'| ways',q.n,'oneway',q.one,'lanes',[...q.w].join());
