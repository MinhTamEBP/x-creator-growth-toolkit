import {fields,zones,resolveTime,localStamp,summarize,parseCSV,formatPost,codePoints,renderHook,buildPlan,planCSV} from './core.mjs';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const num=n=>n.toLocaleString('en-US');
let hooks=[], currentTimes='', currentPlan=[], toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)}
async function copy(text){try{if(!text)throw Error('Nothing to copy');if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else{const input=el('textarea');input.value=text;input.style.cssText='position:fixed;opacity:0';document.body.append(input);input.select();const ok=document.execCommand('copy');input.remove();if(!ok)throw Error('Copy failed')}toast('Copied to clipboard.')}catch(e){toast('Could not copy. Select the text and copy manually.')}}
function show(name,changeURL=true){if(!document.querySelector('[data-panel]#'+name))name='scheduler';document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.id!==name);document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===name;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});if(changeURL && location.hash!=='#'+name)history.replaceState(null,'','#'+name);}
const names=['scheduler','analytics','hooks','planner','formatter'];
function route(){const name=location.hash.slice(1);show(names.includes(name)?name:'scheduler',false)}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));
window.addEventListener('hashchange',route);route();
const now=new Date(), today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
$('source-date').value=today;$('plan-date').value=today;
const defaults=['Asia/Ho_Chi_Minh','America/New_York','Asia/Tokyo','America/Sao_Paulo'];
for(const [zone,label] of zones){const option=el('option',label+' · '+zone);option.value=zone;$('source-zone').append(option);const box=el('label');const input=el('input');input.type='checkbox';input.value=zone;input.checked=defaults.includes(zone);box.append(input,el('span',label));$('targets').append(box)}
$('source-zone').value='Asia/Ho_Chi_Minh';
function convert(){
 $('time-error').textContent='';$('time-results').replaceChildren();currentTimes='';$('copy-times').disabled=true;
 try{const ms=resolveTime($('source-date').value,$('source-time').value,$('source-zone').value,$('fold').value);
 const selected=[...$('targets').querySelectorAll('input:checked')];if(!selected.length)throw Error('Select at least one audience.');
 const lines=[];for(const item of selected){const label=zones.find(z=>z[0]===item.value)[1],stamp=localStamp(ms,item.value);const row=el('div',undefined,'clock'),left=el('div'),right=el('div');left.append(el('b',label),el('small',item.value+' · '+stamp.offset));right.append(el('strong',stamp.time),el('div',stamp.date,'date'));row.append(left,right);$('time-results').append(row);lines.push(label+': '+stamp.date+' '+stamp.time+' ('+stamp.offset+')')}
 currentTimes=lines.join('\n');$('copy-times').disabled=false;
 }catch(err){$('time-error').textContent=err.message}
}
$('time-form').addEventListener('submit',e=>{e.preventDefault();convert()});$('copy-times').addEventListener('click',()=>copy(currentTimes));convert();
function showAnalytics(result,label){
 $('rate').textContent=result.rate===null?'N/A':result.rate.toFixed(2)+'%';$('metric-label').textContent=label;$('metric-impressions').textContent=num(result.impressions);$('metric-engagements').textContent=num(result.engagements);$('metric-bars').replaceChildren();
 for(const f of fields.slice(1)){const row=el('div',undefined,'bar-row'),head=el('div'),track=el('div',undefined,'bar-track'),fill=el('div',undefined,'bar-fill');head.append(el('span',f[0].toUpperCase()+f.slice(1)),el('b',num(result[f])));fill.style.width=(result.engagements?100*result[f]/result.engagements:0)+'%';track.append(fill);row.append(head,track);$('metric-bars').append(row)}
}
function metricError(){ $('rate').textContent='—';$('metric-label').textContent='No result';$('metric-impressions').textContent='—';$('metric-engagements').textContent='—';$('metric-bars').replaceChildren(); }
function manual(label='Manual counts'){$('analytics-error').textContent='';try{showAnalytics(summarize([Object.fromEntries(fields.map(f=>[f,$(f).value]))]),label)}catch(e){metricError();$('analytics-error').textContent=e.message}}
$('analytics-form').addEventListener('submit',e=>{e.preventDefault();manual()});manual('Synthetic sample');
const sample='impressions,likes,replies,reposts,bookmarks\n1000,20,5,2,3\n2000,30,8,4,8';
$('sample-csv').addEventListener('click',()=>{$('analytics-error').textContent='';showAnalytics(summarize(parseCSV(sample)),'Synthetic · 2 posts')});
$('csv-file').addEventListener('change',async(e)=>{$('analytics-error').textContent='';try{const file=e.target.files[0];if(!file)return;if(file.size>5*1024*1024)throw Error('Choose a CSV file below 5 MB.');const result=summarize(parseCSV(await file.text()));showAnalytics(result,'CSV · '+result.posts+' posts')}catch(err){metricError();$('analytics-error').textContent=err.message}});
function renderHooks(){
 const topic=$('hook-topic').value.trim();$('hook-grid').replaceChildren();
 if(!topic)return;
 for(const hook of hooks){const draft=renderHook(hook,topic),card=el('article',undefined,'card hook-card'),button=el('button','Copy draft','button small');button.type='button';button.addEventListener('click',()=>copy(draft));card.append(el('h3',hook.format),el('p',draft),button);$('hook-grid').append(card)}
}
$('hook-topic').addEventListener('input',renderHooks);
function generate(){
 $('plan-error').textContent='';currentPlan=[];$('plan-body').replaceChildren();$('export-plan').disabled=true;$('plan-count').textContent='No plan yet.';
 try{currentPlan=buildPlan($('plan-date').value,$('topics').value.split('\n'),Number($('plan-days').value),hooks);
 for(const row of currentPlan){const tr=el('tr');for(const k of ['date','topic','draft_hook'])tr.append(el('td',row[k]));$('plan-body').append(tr)}
 $('plan-count').textContent=currentPlan.length+' days · Draft suggestions';$('export-plan').disabled=false;
 }catch(err){$('plan-error').textContent=err.message}
}
$('planner-form').addEventListener('submit',e=>{e.preventDefault();generate()});
$('export-plan').addEventListener('click',()=>{if(!currentPlan.length)return;const blob=new Blob([planCSV(currentPlan)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='creator-content-plan.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('CSV export prepared.')});
function updateDraft(){const formatted=formatPost($('draft-post').value);$('formatted').value=formatted;$('char-count').textContent=num(codePoints(formatted))}
$('draft-post').addEventListener('input',updateDraft);$('copy-draft').addEventListener('click',()=>copy($('formatted').value));$('clear-draft').addEventListener('click',()=>{$('draft-post').value='';updateDraft()});updateDraft();
try{const response=await fetch('./hooks.json');if(!response.ok)throw Error('Hook library could not be loaded.');hooks=await response.json();renderHooks();generate()}catch(err){$('hook-error').textContent=err.message;$('plan-error').textContent='Hook library unavailable. Refresh the page to retry.'}
