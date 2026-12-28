export const fields = ['impressions', 'likes', 'replies', 'reposts', 'bookmarks'];
export const zones = [
 ['Asia/Ho_Chi_Minh','Vietnam'], ['America/New_York','New York'], ['America/Los_Angeles','Los Angeles'],
 ['Europe/London','London'], ['Asia/Tokyo','Tokyo'], ['America/Sao_Paulo','São Paulo'],
 ['Asia/Singapore','Singapore'], ['Asia/Kolkata','India'], ['Australia/Sydney','Sydney'],
 ['Etc/UTC','UTC']
];
const formatters = new Map();
function partsAt(ms, zone) {
 if (!formatters.has(zone)) formatters.set(zone, new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
 const p = Object.fromEntries(formatters.get(zone).formatToParts(ms).filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]));
 return [p.year,p.month,p.day,p.hour,p.minute,p.second];
}
function utc(parts){const d=new Date(0); d.setUTCFullYear(parts[0],parts[1]-1,parts[2]);d.setUTCHours(parts[3],parts[4],parts[5]||0,0);return d.getTime()}
function wall(date,time){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time)) throw Error('Enter a valid date and time.');
 const p=[...date.split('-').map(Number),...time.split(':').map(Number),0], ms=utc(p), d=new Date(ms);
 if(d.getUTCFullYear()!==p[0]||d.getUTCMonth()+1!==p[1]||d.getUTCDate()!==p[2]||d.getUTCHours()!==p[3]||d.getUTCMinutes()!==p[4]||p[0]<1000||p[0]>9999) throw Error('Enter a valid date and time.');
 return p;
}
export function resolveTime(date,time,zone,fold=''){
 const p=wall(date,time), naive=utc(p), offsets=new Set();
 // Sample both sides of DST changes; each candidate must round-trip exactly.
 for(let h=-48;h<=48;h+=4){const instant=naive+h*3600000; offsets.add(utc(partsAt(instant,zone))-instant);}
 const candidates=[...offsets].map(off=>naive-off).filter(ms=>partsAt(ms,zone).every((x,i)=>x===p[i])).sort((a,b)=>a-b);
 if(!candidates.length) throw Error('This local time does not exist because of a time-zone transition.');
 if(candidates.length>1 && !['0','1'].includes(String(fold))) throw Error('That time occurs twice. Choose first or second occurrence.');
 return candidates.length>1?candidates[Number(fold)]:candidates[0];
}
export function localStamp(ms,zone){
 const p=partsAt(ms,zone), [y,m,d,h,min,s]=p, pad=n=>String(n).padStart(2,'0'), off=Math.round((utc(p)-ms)/60000);
 return {date:`${y}-${pad(m)}-${pad(d)}`, time:`${pad(h)}:${pad(min)}`, offset:`UTC${off<0?'-':'+'}${pad(Math.floor(Math.abs(off)/60))}:${pad(Math.abs(off)%60)}`};
}
export function count(v,field){if(typeof v==='string'&&!/^\s*\d+\s*$/.test(v)) throw Error(`Invalid ${field}: enter a non-negative whole number.`); const n=Number(v);if(v===null||v===undefined||!Number.isSafeInteger(n)||n<0)throw Error(`Invalid ${field}: enter a non-negative whole number.`);return n;}
export function summarize(rows){
 const totals=Object.fromEntries(fields.map(f=>[f,0])); 
 for(const row of rows) for(const f of fields){totals[f]+=count(row[f],f);if(!Number.isSafeInteger(totals[f]))throw Error('Totals exceed the safe integer range.');}
 const engagements=fields.slice(1).reduce((s,k)=>s+totals[k],0);if(!Number.isSafeInteger(engagements))throw Error('Engagements exceed the safe integer range.');
 return {posts:rows.length,...totals,engagements,rate:totals.impressions?Math.round(engagements/totals.impressions*10000)/100:null};
}
export function parseCSV(text){
 text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false;
 function pushCell(){row.push(cell);cell='';closed=false}function pushRow(){pushCell();if(row.some(v=>v.trim()!==''))rows.push(row);row=[]}
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true}}else cell+=c;continue}
 if(c===','){pushCell();continue}if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;pushRow();continue}
 if(closed)throw Error('Unexpected character after quoted CSV field.');
 if(c==='"'){if(cell!=='')throw Error('Unexpected quote in CSV field.');quoted=true}else cell+=c}
 if(quoted)throw Error('Unclosed quote in CSV.');if(cell!==''||row.length||closed)pushRow();
 if(!rows.length)throw Error('CSV is empty.');
 const header=rows.shift().map(h=>h.trim());if(new Set(header).size!==header.length)throw Error('Duplicate CSV headers.');
 for(const field of fields)if(!header.includes(field))throw Error('Missing CSV column: '+field);
 return rows.map((r,i)=>{if(r.length!==header.length)throw Error('Incorrect number of columns in row '+(i+2));return Object.fromEntries(header.map((h,j)=>[h,r[j]]))});
}
export function formatPost(text){return text.replace(/\r\n?/g,'\n').split('\n').map(l=>l.trimEnd()).join('\n').trim()}
export function codePoints(text){return [...text].length}
export function renderHook(hook,topic){return hook.template.replaceAll('{topic}',topic.trim())}
export function buildPlan(start,topics,days,hooks){
 const clean=topics.map(x=>x.trim()).filter(Boolean);if(!clean.length||!hooks.length)throw Error('Add at least one topic and hook.');
 if(!Number.isInteger(days)||days<1||days>366)throw Error('Choose between 1 and 366 days.');
 const first=utc(wall(start,'00:00'));
 return Array.from({length:days},(_,i)=>{const h=hooks[i%hooks.length],topic=clean[i%clean.length];return {date:new Date(first+i*86400000).toISOString().slice(0,10),topic,format:h.format,draft_hook:renderHook(h,topic),status:'draft'}});
}
export function planCSV(rows){
 const headers=['date','topic','format','draft_hook','status'];
 const cell=value=>{let s=String(value);if(/^[\t\r\n ]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 return '\uFEFF'+[headers.join(','),...rows.map(row=>headers.map(h=>cell(row[h])).join(','))].join('\r\n')+'\r\n';
}
