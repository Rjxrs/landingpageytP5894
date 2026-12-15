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
const api={REC,summary};if(typeof module!=='undefined')module.exports=api;else root.PPGame=api})(this);
