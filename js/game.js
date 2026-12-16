(function(root){
const REC=['Warm-up','Stretching','Mobility','Cardio'],per=t=>REC.includes(t)?5:10;
const add=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
const badges=[['First set','Complete your first set',g=>g.sets>=1],['Getting started','Train on 5 different days',g=>g.days>=5],['Century','Complete 100 sets',g=>g.sets>=100],['On a roll','Reach a 7-day streak',g=>g.streak>=7],['Heavy','Lift 10,000 kg in total',g=>g.vol>=1e4],['Flexible','Complete 20 stretching or warm-up sets',g=>g.rsets>=20],['Level 5','Reach level 5',g=>g.level>=5]];
function summary(state,today){const days={},rest=new Set();let sets=0,rsets=0,vol=0;
state.workoutSessions.forEach(w=>w.exercises.forEach(x=>x.sets.forEach(t=>{if(!t.completed)return;sets++;if(REC.includes(x.type))rsets++;else vol+=(t.reps||0)*(t.weight||0);days[w.date]=(days[w.date]||0)+per(x.type)})));
state.programs.forEach(p=>Object.entries(p.dayTypes||{}).forEach(([d,v])=>v==='rest'&&rest.add(d)));
const xp=Object.values(days).reduce((a,v)=>a+v+25,0);let streak=0;
for(let i=0;i<400;i++){const d=add(today,-i);if(days[d])streak++;else if(!rest.has(d)&&d!==today)break}
const level=Math.floor(Math.sqrt(xp/60))+1,g={xp,level,floor:60*(level-1)**2,next:60*level**2,streak,sets,rsets,vol,days:Object.keys(days).length,title:level<3?'Rookie':level<6?'Regular':level<10?'Athlete':'Elite'};
g.badges=badges.map(([name,desc,f])=>({name,desc,earned:f(g)}));return g}
function exercises(state){const m={};state.workoutSessions.forEach(w=>w.exercises.forEach(x=>x.sets.forEach(t=>{if(!t.completed)return;const e=m[x.nameSnapshot]||={name:x.nameSnapshot,muscle:x.muscle,type:x.type,sets:0,reps:0,volume:0,best:0,last:'',days:{}},rc=REC.includes(x.type),v=rc?0:(t.reps||0)*(t.weight||0),dd=e.days[w.date]||={sets:0,top:0,volume:0};
e.sets++;e.reps+=t.reps||0;e.volume+=v;if(!rc&&t.reps>0)e.best=Math.max(e.best,t.weight||0);if(w.date>e.last)e.last=w.date;dd.sets++;dd.volume+=v;dd.top=Math.max(dd.top,t.weight||0)})));
return Object.values(m).map(e=>{const rc=REC.includes(e.type);e.xp=e.sets*(rc?5:10)+Math.round(e.volume/50);e.level=Math.floor(Math.sqrt(e.xp/40))+1;e.floor=40*(e.level-1)**2;e.next=40*e.level**2;return e})}
function report(state,today){const days={},muscles={};state.workoutSessions.forEach(w=>w.exercises.forEach(x=>{let n=0;x.sets.forEach(t=>{if(!t.completed)return;n++;const d=days[w.date]||={sets:0,reps:0,volume:0};d.sets++;d.reps+=t.reps||0;if(!REC.includes(x.type))d.volume+=(t.reps||0)*(t.weight||0)});if(n)muscles[x.muscle]=(muscles[x.muscle]||0)+n}));
const keys=Object.keys(days).sort(),sum=k=>keys.reduce((a,d)=>a+days[d][k],0),mon=d=>add(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7));
const weeks=[...Array(8)].map((_,i)=>{const s=add(mon(today),-7*(7-i)),v={date:s,volume:0,sets:0,days:0};for(let j=0;j<7;j++){const d=days[add(s,j)];if(d){v.volume+=d.volume;v.sets+=d.sets;v.days++}}return v});
let best=0,run=0,prev='';keys.forEach(d=>{run=prev&&add(prev,1)===d?run+1:1;best=Math.max(best,run);prev=d});
return{workouts:keys.length,sets:sum('sets'),reps:sum('reps'),volume:sum('volume'),bestStreak:best,weeks,muscles,heat:days,recent:keys.slice(-8).reverse().map(d=>({date:d,...days[d]}))}}
const api={REC,summary,exercises,report};if(typeof module!=='undefined')module.exports=api;else root.PPGame=api})(this);
