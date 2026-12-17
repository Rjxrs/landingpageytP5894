(function(root){
const KEY='pulsepath_v3',BACKUP='pulsepath_v3_backup',V2='pulsepath_v2_local',V1='pulse_path_v1';
const uid=p=>p+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
const isDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
function parse(text){if(!text||!text.trim())throw Error('The file is empty.');let d;try{d=JSON.parse(text)}catch{throw Error('The file is not valid JSON.')}if(!obj(d))throw Error('Not a PulsePath backup.');return d}
function validate(s){const e=[],seen=new Set();const id=x=>{if(!x?.id)e.push('missing id');else if(seen.has(x.id))e.push('duplicate id '+x.id);else seen.add(x.id)};
const sets=a=>Array.from(a||[]).forEach(x=>{if(!obj(x)||!(x.reps>=0)||!(x.weight>=0))e.push('invalid set')});
if(s?.schemaVersion!==3)return['unsupported schema version'];
if(!Array.isArray(s.library)||!Array.isArray(s.programs)||!s.programs.length||!Array.isArray(s.workoutSessions)||!Array.isArray(s.tags)||!obj(s.profile)||!obj(s.preferences))return['required sections are missing'];
s.library.forEach(id);s.programs.forEach(p=>{id(p);Object.entries(p.days||{}).forEach(([d,a])=>{if(!isDate(d))e.push('invalid date '+d);a.forEach(x=>{id(x);sets(x.sets)})})});
s.workoutSessions.forEach(w=>{id(w);if(!isDate(w.date))e.push('invalid session date');(w.exercises||[]).forEach(x=>sets(x.sets))});
if(!s.programs.some(p=>p.id===s.activeProgramId))e.push('active program not found');return e}
function migrate(input,base,{completed=false}={}){
const src=JSON.parse(JSON.stringify(input)),warnings=[];
if(src.schemaVersion===3){const e=validate(src);if(e.length)throw Error(e.slice(0,3).join('; '));return{state:src,warnings}}
const v2=src.schemaVersion===2,v1=src.schemaVersion===undefined&&(obj(src.program)||Array.isArray(src.customExercises));
if(!v1&&!v2)throw Error('Unknown schema version or file type.');
const s=JSON.parse(JSON.stringify(base));s.schemaVersion=3;s.workoutSessions=[];
const known=v1?['program','customExercises','settings','theme']:['schemaVersion','profile','preferences','library','programs','activeProgramId','sessions','tags'];
Object.keys(src).filter(k=>!known.includes(k)).forEach(k=>{s[k]=src[k];warnings.push('Unsupported field kept: '+k)});
if(v2){Object.assign(s.profile,src.profile);Object.assign(s.preferences,src.preferences);s.library=src.library||s.library;s.tags=src.tags||s.tags;s.programs=src.programs||[];s.activeProgramId=src.activeProgramId;if(src.sessions?.length){s.legacySessions=src.sessions;warnings.push('Old sessions kept as legacySessions.')}}
else{(src.customExercises||[]).forEach(x=>s.library.push({...x,id:x.id?String(x.id):uid('ex'),custom:true}));
const {customTags,language,...rest}=src.settings||{};s.tags=customTags||s.tags;if(language)s.preferences.language=language;if(Object.keys(rest).length)s.legacySettings=rest;
s.preferences.theme=src.theme||src.settings?.theme||'dark';
const {name,logs,...more}=src.program||{},p=s.programs[0];p.name=name||p.name;Object.assign(p,more);p.days=logs||{};
warnings.push('Weights are read as kg.')}
if(!s.programs.length){s.programs=base.programs;warnings.push('No programs found; an empty one was added.')}
if(!s.programs.some(p=>p.id===s.activeProgramId))s.activeProgramId=s.programs[0].id;
s.programs.forEach(p=>Object.entries(p.days||={}).forEach(([date,list])=>{const done=[];p.days[date]=list.map(x=>{
let lib=s.library.find(l=>l.name.toLowerCase()===String(x.name).toLowerCase());
if(!lib){lib={id:uid('ex'),name:x.name,muscle:x.muscle||'General',type:x.type||'Standard',custom:true};s.library.push(lib)}
const sets=(x.sets||[]).filter(Boolean).map(t=>({...t,id:t.id||uid('set'),reps:Number(t.reps||0),weight:Number(t.weight||0),completed:v1?completed:!!t.completed}));
const entry={...x,id:v1?uid('entry'):x.id||uid('entry'),exerciseId:x.exerciseId||lib.id,sets};
if(sets.some(t=>t.completed))done.push({exerciseId:entry.exerciseId,nameSnapshot:x.name,muscle:x.muscle,type:x.type,tags:x.customTags||[],sets:JSON.parse(JSON.stringify(sets))});return entry});
if(done.length)s.workoutSessions.push({id:uid('session'),programId:p.id,date,status:'completed',exercises:done})}));
const e=validate(s);if(e.length)throw Error(e.slice(0,3).join('; '));return{state:s,warnings}}
function repository(store){let locked=null;return{
load(base){const raw=store.getItem(KEY)??store.getItem(V2);if(raw===null)return{state:base,v1:store.getItem(V1)};
try{const d=parse(raw);if(![2,3].includes(d.schemaVersion))throw Error('Unknown schema version.');return{state:migrate(d,base).state}}catch(e){locked=raw;return{state:base,error:e.message,raw}}},
save(s){if(locked!==null||validate(s).length)return false;try{store.setItem(KEY,JSON.stringify(s));return true}catch{return false}},
apply(next,current){const e=validate(next);if(e.length)throw Error(e[0]);const before=store.getItem(KEY);
try{store.setItem(BACKUP,locked??JSON.stringify(current));store.setItem(KEY,JSON.stringify(next));locked=null}catch(err){try{if(before!==null)store.setItem(KEY,before)}catch{}throw Error('Not enough browser storage; nothing was changed.')}},
v1:()=>store.getItem(V1)}}
const api={KEY,BACKUP,V1,V2,parse,validate,migrate,repository};
if(typeof module!=='undefined')module.exports=api;else root.PPData=api})(this);
