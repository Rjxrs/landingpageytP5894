(function(root){
const uid=p=>p+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
const copy=x=>JSON.parse(JSON.stringify(x)),LB=2.2046226218;
const toDisplay=(kg,u)=>u==='lb'?Math.round(kg*LB*100)/100:kg;
const fromDisplay=(v,u)=>Math.max(0,u==='lb'?v/LB:v)||0;
const exercise=x=>({exerciseId:x.exerciseId||x.id,nameSnapshot:x.name,muscle:x.muscle,type:x.type,tags:[...(x.customTags||[])],sets:(x.sets?.length?x.sets:[{}]).map(s=>({id:uid('set'),reps:s.reps||0,weight:s.weight||0,completed:false,rpe:null,restSeconds:null,notes:''}))});
function start(state,date,planned){const s={id:uid('session'),programId:planned?state.activeProgramId:null,date,status:'in-progress',exercises:copy(planned||[]).map(exercise)};state.workoutSessions.push(s);return s}
const fresh=list=>copy(list).map(x=>({...x,id:uid('entry'),sets:x.sets.map(s=>({...s,id:uid('set'),completed:false}))}));
function duplicate(state,id){const p=copy(state.programs.find(x=>x.id===id));p.id=uid('program');p.name+=' copy';for(const d in p.days)p.days[d]=fresh(p.days[d]);state.programs.push(p);state.activeProgramId=p.id;return p}
function copyWeek(program,dates){let n=0,skipped=0;dates.forEach(d=>{const list=program.days[d];if(!list?.length)return;const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+7);const k=t.toISOString().slice(0,10);if(program.days[k]?.length){skipped++;return}program.days[k]=fresh(list);n++});return{n,skipped}}
function move(a,i,step){const j=i+step;if(j>=0&&j<a.length)[a[i],a[j]]=[a[j],a[i]]}
function adopt(state){state.programs.forEach(p=>Object.entries(p.days).forEach(([date,list])=>{if(state.workoutSessions.some(w=>w.programId===p.id&&w.date===date))return;const done=list.filter(x=>x.sets?.some(s=>s?.completed));if(done.length)state.workoutSessions.push({id:uid('session'),programId:p.id,date,status:'completed',exercises:done.map(x=>({...exercise(x),sets:copy(x.sets.filter(Boolean))}))})}))}
const api={toDisplay,fromDisplay,start,duplicate,copyWeek,move,adopt};
if(typeof module!=='undefined')module.exports=api;else root.PPServices=api})(this);
// Statistics: completed sets in finished sessions only.
(function(root){const api=typeof module!=='undefined'?module.exports:root.PPServices;
api.stats=function(sessions){const out={sessions:0,sets:0,volume:0,weeks:{},muscles:{},exercises:{}};
sessions.filter(w=>w.status==='completed').forEach(w=>{const d=new Date(w.date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);const week=d.toISOString().slice(0,10);let any=false;
w.exercises.forEach(x=>x.sets.filter(t=>t.completed).forEach(t=>{any=true;out.sets++;const lifted=!['Cardio','Mobility','Stretching','Warm-up'].includes(x.type)&&!/plank/i.test(x.nameSnapshot),v=lifted?t.reps*t.weight:0;out.volume+=v;out.muscles[x.muscle]=(out.muscles[x.muscle]||0)+1;
const e=out.exercises[x.nameSnapshot]||={best:0,days:{}},day=e.days[w.date]||={top:0,volume:0,sets:0};day.sets++;day.volume+=v;if(lifted&&t.reps>0){day.top=Math.max(day.top,t.weight);e.best=Math.max(e.best,t.weight)}}));
if(any){out.sessions++;out.weeks[week]=(out.weeks[week]||0)+1}});return out}})(this);
