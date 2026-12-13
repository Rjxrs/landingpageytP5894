(function(root){
const H=['date','program','exercise','muscle','type','set_number','reps','weight','completed'],X=['record_type','session_id','status','unit','rpe','rest_seconds','notes'];
const uid=p=>p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2);
const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
function toCSV(s){const rows=[[...H,...X]];const add=(date,prog,e,name,list,rec,sid,status)=>list.forEach((t,i)=>rows.push([date,prog,name,e.muscle,e.type,t.csvSet??i+1,t.reps,t.weight,rec==='session'&&!!t.completed,rec,sid,status,'kg',t.rpe,t.restSeconds,t.notes]));
s.programs.forEach(p=>Object.entries(p.days).forEach(([d,l])=>l.forEach(e=>add(d,p.name,e,e.name,e.sets,'planned','',''))));
s.workoutSessions.forEach(w=>w.exercises.forEach(e=>add(w.date,s.programs.find(p=>p.id===w.programId)?.name||'',e,e.nameSnapshot,e.sets,'session',w.id,w.status)));
return rows.map(r=>r.map(q).join(',')).join('\r\n')}
function parse(text){text=text.replace(/^\uFEFF/,'');const first=text.split(/\r?\n/)[0],sep=first.split(';').length>first.split(',').length?';':',';const rows=[];let row=[],c='',quoted=false;
for(let i=0;i<text.length;i++){const x=text[i];if(quoted){if(x==='"'&&text[i+1]==='"'){c+='"';i++}else if(x==='"')quoted=false;else c+=x}else if(x==='"')quoted=true;else if(x===sep){row.push(c);c=''}else if(x==='\n'){row.push(c);rows.push(row);row=[];c=''}else if(x!=='\r')c+=x}
if(quoted)throw Error('A quoted field is not closed.');if(c||row.length){row.push(c);rows.push(row)}return{rows,sep}}
function importRows(state,text,{overwrite=false}={}){const{rows,sep}=parse(text),head=(rows.shift()||[]).map(x=>x.trim());const missing=H.filter(h=>!head.includes(h));if(missing.length)throw Error('Missing columns: '+missing.join(', '));
const next=JSON.parse(JSON.stringify(state)),out={next,added:0,updated:0,duplicates:0,errors:[]},seen=new Set();
rows.forEach((r,i)=>{if(r.every(v=>!v.trim()))return;const g=k=>(r[head.indexOf(k)]||'').trim(),num=k=>Number(sep===';'?g(k).replace(',','.'):g(k));
const date=g('date'),name=g('exercise'),n=num('set_number'),reps=num('reps'),done=g('completed').toLowerCase(),rec=g('record_type')||(['true','1','yes'].includes(done)?'session':'planned');let weight=num('weight');
const bad=!(/^\d{4}-\d{2}-\d{2}$/.test(date)&&!isNaN(Date.parse(date))&&new Date(date).toISOString().startsWith(date))?'invalid date':!name?'missing exercise':!(Number.isInteger(n)&&n>0)?'invalid set_number':!(g('reps')&&Number.isInteger(reps)&&reps>=0)?'invalid reps':!(g('weight')&&weight>=0)?'invalid weight':!['true','false','1','0','yes','no'].includes(done)?'invalid completed':!['planned','session'].includes(rec)?'invalid record_type':rec==='planned'&&!g('program')?'missing program':'';
if(bad){out.errors.push(`Line ${i+2}: ${bad}`);return}
if(g('unit')==='lb')weight/=2.2046226218;
let p=next.programs.find(x=>x.name===g('program'));if(!p&&g('program')){p={id:uid('program'),name:g('program'),days:{}};next.programs.push(p)}
let lib=next.library.find(x=>x.name.toLowerCase()===name.toLowerCase());if(!lib){lib={id:uid('ex'),name,muscle:g('muscle')||'General',type:g('type')||'Standard',custom:true};next.library.push(lib)}
let list,ex,sid=g('session_id');
if(rec==='planned'){list=p.days[date]||=[];ex=list.find(x=>x.name===name);if(!ex)list.push(ex={id:uid('entry'),exerciseId:lib.id,name,muscle:lib.muscle,type:lib.type,sets:[]})}
else{let w=next.workoutSessions.find(x=>sid?x.id===sid:x.date===date&&x.programId===(p?.id??null));if(!w)next.workoutSessions.push(w={id:sid||uid('session'),programId:p?.id??null,date,status:g('status')==='in-progress'?'in-progress':'completed',exercises:[]});sid=w.id;ex=w.exercises.find(x=>x.nameSnapshot===name);if(!ex)w.exercises.push(ex={exerciseId:lib.id,nameSnapshot:name,muscle:lib.muscle,type:lib.type,tags:[],sets:[]})}
const key=[rec,date,p?.id,sid,name,n].join('|');if(seen.has(key)){out.duplicates++;return}seen.add(key);
const old=ex.sets.find((t,k)=>(t.csvSet??k+1)===n),val={reps,weight,completed:rec==='session'&&['true','1','yes'].includes(done),rpe:g('rpe')?num('rpe'):null,restSeconds:g('rest_seconds')?num('rest_seconds'):null,notes:g('notes')};
if(old){if(overwrite){Object.assign(old,val);out.updated++}else out.duplicates++}else{const t={id:uid('set'),...val};if(n!==ex.sets.length+1)t.csvSet=n;ex.sets.push(t);out.added++}});
return out}
const api={parse,toCSV,importRows,template:[...H,...X].join(',')+'\r\n2026-01-05,My Program,Barbell Bench Press,Chest,Compound,1,8,60,true,session,,completed,kg,,,\r\n'};
if(typeof module!=='undefined')module.exports=api;else root.PPCsv=api})(this);
