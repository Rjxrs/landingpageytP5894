(function(root){
const C=typeof module!=='undefined'?require('./csv.js'):root.PPCsv;
const uid=p=>p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2);
const DAY=864e5,addDays=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DAY).toISOString().slice(0,10);
const text=(v,n=80)=>String(v??'').slice(0,n).trim(),num=v=>Math.min(9999,Math.max(0,Number(v)||0));
function check(s){if(!s||!text(s.n)||!Array.isArray(s.d)||!s.d.length||s.d.length>100)throw Error('That is not a PulsePath program.');
return{n:text(s.n),d:s.d.map(([o,list])=>{if(!Number.isInteger(o)||o<0||o>366)throw Error('Invalid day number.');return[o,list.slice(0,40).map(([name,muscle,sets])=>{if(!text(name))throw Error('An exercise has no name.');return[text(name),text(muscle,30)||'General',sets.slice(0,30).map(([r,w,e,t,n])=>[num(r),num(w),num(e),num(t),text(n,200)])]})]})}}
function pack(p){const dates=Object.keys(p.days).filter(d=>p.days[d].length).sort();if(!dates.length)throw Error('Add an exercise first.');
return{n:p.name,d:dates.map(d=>[Math.round((Date.parse(d)-Date.parse(dates[0]))/DAY),p.days[d].map(x=>[x.name,x.muscle,x.sets.map(s=>[s.reps,s.weight,s.rpe,s.restSeconds,s.notes])])])}}
const encode=p=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(pack(p))))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function decode(code){code=code.trim().split('#p=').pop();if(code.length>60000)throw Error('Link is too long.');let s;try{s=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch{throw Error('The link or code is damaged.')}return check(s)}
function fromTemplate(csv){const{rows,sep}=C.parse(csv),h=rows.shift().map(x=>x.trim().toLowerCase()),days={};let name='';
rows.filter(r=>r.some(v=>v.trim())).forEach((r,i)=>{const g=k=>(r[h.indexOf(k)]||'').trim(),n=k=>Number(sep===';'?g(k).replace(',','.'):g(k)),day=n('day'),sets=n('sets');
if(!Number.isInteger(day)||day<1||!g('exercise')||!Number.isInteger(sets)||sets<1||!(n('reps')>=0)||!(n('weight')>=0))throw Error('Check line '+(i+2)+' of the file.');
name||=g('program');(days[day-1]||=[]).push([g('exercise'),g('muscle'),Array.from({length:Math.min(sets,30)},()=>[n('reps'),n('weight')])])});
return check({n:name||'My program',d:Object.entries(days).map(([o,l])=>[+o,l])})}
function fromPlan(csv){const{rows,sep}=C.parse(csv),h=rows.shift().map(x=>x.trim().toLowerCase());if(!['date','exercise','set_number','reps','weight'].every(k=>h.includes(k)))return null;
const all=rows.filter(r=>r.some(v=>v.trim())).map(r=>k=>(r[h.indexOf(k)]||'').trim());if(!all.length||all.some(g=>['true','1','yes'].includes(g('completed').toLowerCase())))return null;
const n=v=>Number(sep===';'?v.replace(',','.'):v),days={};let first;all.map(g=>g('date')).sort().forEach(d=>first||=d);
all.forEach((g,i)=>{const o=Math.round((Date.parse(g('date'))-Date.parse(first))/DAY),reps=n(g('reps')),w=n(g('weight'));if(!(o>=0)||!g('exercise')||!(reps>=0)||!(w>=0))throw Error('Check line '+(i+2)+' of the file.');
const day=days[o]||=[];let x=day.find(x=>x[0]===g('exercise'));if(!x)day.push(x=[g('exercise'),g('muscle'),[]]);x[2].push([reps,g('unit')==='lb'?w/2.2046226218:w,n(g('rpe')),n(g('rest_seconds')),g('notes')])});
return{...check({n:all[0]('program')||'My program',d:Object.entries(days).map(([o,l])=>[+o,l])}),start:first}}
function add(state,spec,start){const p={id:uid('program'),name:spec.n,days:{}};spec.d.forEach(([o,list])=>p.days[addDays(start,o)]=list.map(([name,muscle,sets])=>{let lib=state.library.find(x=>x.name.toLowerCase()===name.toLowerCase());if(!lib){lib={id:uid('ex'),name,muscle,type:'Standard',custom:true};state.library.push(lib)}return{id:uid('entry'),exerciseId:lib.id,name,muscle:lib.muscle,type:lib.type,sets:sets.map(([reps,weight,rpe,rest,notes])=>({id:uid('set'),reps,weight,rpe:rpe||null,restSeconds:rest||null,notes:notes||''}))}}));state.programs.push(p);state.activeProgramId=p.id;return p}
function log(state,date,e,set,done){const pid=state.activeProgramId;let w=state.workoutSessions.find(w=>w.date===date&&w.programId===pid);if(!w)state.workoutSessions.push(w={id:uid('session'),programId:pid,date,exercises:[]});w.status='completed';
let x=w.exercises.find(x=>x.sets.some(s=>e.sets.some(t=>t.id===s.id)));if(!x)w.exercises.push(x={exerciseId:e.exerciseId,nameSnapshot:e.name,muscle:e.muscle,type:e.type,tags:e.customTags||[],sets:[]});
let s=x.sets.find(s=>s.id===set.id);if(!s)x.sets.push(s={id:set.id});Object.assign(s,{reps:set.reps,weight:set.weight,completed:done})}
const template='program,day,exercise,muscle,sets,reps,weight\r\nStarter,1,Barbell Bench Press,Chest,3,8,40\r\nStarter,1,Pull-Ups (Wide Grip),Back,3,6,0\r\nStarter,3,Barbell Back Squat (High Bar),Quads,3,5,60\r\n';
const api={fromPlan,encode,decode,fromTemplate,add,log,addDays,template};
if(typeof module!=='undefined')module.exports=api;else root.PPShare=api})(this);
