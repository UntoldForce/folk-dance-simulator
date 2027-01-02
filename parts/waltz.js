parts.check('waltz', 'a6ba53c6');
const Waltz=(()=>{
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u,ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);},turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const span=(x,a,b)=>ease((x-a)/(b-a));
const dice=seed=>()=>{seed=(seed+0x6d2b79f5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
const LEVELS={
easy:{name:'Easy',about:'Step on the one of each bar, with either foot. Plenty of time to be right.',win:[0.085,0.14,0.2],gain:2.7,feet:'any',every:8,ahead:4.6,figures:['twirl','promenade','away']},
medium:{name:'Medium',about:'All three steps, left and right, and a figure to lead in every eight bars.',win:[0.065,0.115,0.17],gain:1,every:8,ahead:4.6,figures:['twirl','promenade','away','goes','sweetheart','cross']},
hard:{name:'Hard',about:'Your feet follow the tune’s own rhythm, with twice the figures and less room for error.',win:[0.045,0.08,0.115],gain:0.85,every:4,ahead:3.9,tune:1,figures:['twirl','promenade','away','goes','sweetheart','cross','spins','pivots']},
expert:{name:'Expert',about:'A faster band, trickier rhythms and less warning, and a slip costs twice as much.',win:[0.034,0.062,0.095],gain:0.8,every:4,ahead:3.3,tune:2,speed:1.15,slip:2,figures:['goes','sweetheart','cross','spins','pivots','twirl','away']},
};
const THREE=[[0,0],[1,0],[2,0]],HOLD=[[0,2.4]],CANTER=[[0,0],[2,0]],RUN=[[0,0],[1,0],[1.5,0],[2,0]];
const FIGURES={
box:{name:'Box step',bars:2,far:0.45},travel:{name:'Travelling',bars:2,far:1.7},turn:{name:'Turning',bars:2,far:2.35},sail:{name:'Sailing',bars:2,far:3},
twirl:{name:'Twirl',bars:2,far:2,hand:[[-1,4.5]],worth:300,say:'The hands go up on three, and the robin turns underneath.'},
promenade:{name:'Promenade',bars:4,far:2.1,hand:[[-1,0],[8,0]],worth:400,say:'Side by side, both facing the way you’re going.'},
away:{name:'Away and together',bars:4,far:1.3,steps:HOLD,last:THREE,hand:[[-1,0]],worth:400,say:'Step and wait: open out, and in, and out. Then three steps to close.'},
goes:{name:'Lark goes, robin goes',bars:4,far:2,hand:[[-1,4.5],[5,4.5]],worth:600,say:'The lark turns under, and then the robin.'},
sweetheart:{name:'Sweetheart',bars:4,far:1.9,hand:[[-1,1],[8,1]],worth:500,say:'The robin rolls in to the lark’s arm, and out again.'},
cross:{name:'Cross-step',bars:4,far:2.1,hand:[[-1,0],[3,0],[6,0]],worth:500,say:'The first step of each bar crosses in front.'},
spins:{name:'Two twirls',bars:2,far:2.1,hand:[[-1,1.5],[2,1.5]],worth:500,say:'Once round in each bar. Small steps.'},
pivots:{name:'Pivots',bars:2,far:1.7,steps:CANTER,hand:[[-1,0]],worth:600,say:'Step on one and three, and turn all the way round in each bar.'},
dip:{name:'Dip',bars:2,far:0.35,steps:[[0,5]],worth:300,say:'Hold on to the last note.'},
};
const TIERS=[{id:'box',name:'Finding the beat',at:0},{id:'travel',name:'Travelling',at:0.22},{id:'turn',name:'Turning',at:0.5},{id:'sail',name:'Sailing',at:0.82}];
const tierOf=flow=>{let k=0;TIERS.forEach((t,i)=>{if(flow>=t.at-1e-9)k=i;});return k;};
const isWaltz=s=>!!s&&s.bar===3&&Array.isArray(s.tracks)&&s.tracks.some(t=>t.notes.length)&&s.bars>=8;
const stepsTrack=s=>s.tracks.find(t=>/^\s*steps\s*$/i.test(t.name)&&t.notes.length);
function read(song,start=0,beat=480){
const bars=Math.floor((song.bars*3-start)/3),own=song.tracks.filter(t=>t.inst!=='drums'&&t.notes.length),lead=own.find(t=>!t.auto)||own[0],on=Array.from({length:bars},()=>new Set());
for(const n of lead?lead.notes:[]){const q=Math.round((n.t/beat-start)*4)/4,b=Math.floor(q/3);if(on[b])on[b].add(q-b*3);}
const kind=on.map(o=>(o.has(1)&&o.has(1.5)&&o.has(2)?'run':o.has(2)&&!o.has(1)?'lilt':[...o].every(x=>x<0.6)?'long':'step')),mine=stepsTrack(song),steps=[];
if(mine)for(const n of mine.notes){const t=Math.round(n.t/beat*4)/4;if(t>=start-1e-6&&!(steps.length&&t-steps[steps.length-1].t<0.49))steps.push({t,len:n.d/beat>1.6?n.d/beat*0.9:0,foot:mine.inst==='drums'&&n.m===36?'L':mine.inst==='drums'&&n.m===38?'R':''});}
return{start,bars,kind,steps,end:start+bars*3};
}
function plan(tune,level,seed=1){
const L=LEVELS[level],r=dice(seed),slots=[],last=tune.bars-2;let bag=[];
for(let b=L.every;b+L.every<=last+2;b+=L.every){const room=L.every===8?4:b/4%2?4:2,to=Math.min(b+L.every,last);if(to-room<b)continue;slots.push({i:slots.length,room,to,fig:null});}
for(const s of slots){const ok=f=>FIGURES[f].bars<=s.room;if(!bag.some(ok))bag=[...bag,...L.figures.map(f=>[r(),f]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])];const i=bag.findIndex(ok);s.fig=bag.splice(i,1)[0];}
return{level,seed,slots,last};
}
function unitsOf(tune,p){
const out=[],at=b=>tune.start+b*3;let b=0;const figs=[...p.slots.map(s=>({b:s.to-FIGURES[s.fig].bars,fig:s.fig,slot:s.i})),{b:p.last,fig:'dip',slot:-1}].sort((x,y)=>x.b-y.b);
for(const f of figs){while(b<f.b){const n=Math.min(2,f.b-b);out.push({t:at(b),bars:n,fig:'',slot:-1});b+=n;}out.push({t:at(b),bars:FIGURES[f.fig].bars,fig:f.fig,slot:f.slot});b+=FIGURES[f.fig].bars;}
return out;
}
function rhythm(tune,u,level){
const F=FIGURES[u.fig],out=[];
if(F&&F.steps){if(u.fig==='dip')return[[u.t,5]];for(let b=0;b<u.bars;b++)for(const[x,len]of b===u.bars-1&&F.last||F.steps)out.push([u.t+b*3+x,len]);return out;}
const b0=Math.round((u.t-tune.start)/3),fast=LEVELS[level].tune>0,free=!u.fig||(fast&&/promenade|sweetheart/.test(u.fig));
for(let b=0;b<u.bars;b+=2){
const[k0,k1]=[tune.kind[b0+b],tune.kind[b0+b+1]];let two=[THREE,THREE];
if(free&&u.bars-b>=2){if(k1==='long'&&(fast||(b0+b+2)%8===0))two=[THREE,HOLD];else if(fast)two=k0==='run'&&k1==='run'?[RUN,RUN]:k0==='run'?[RUN,CANTER]:k1==='run'?[CANTER,RUN]:k0==='long'?[HOLD,THREE]:k0==='lilt'&&k1==='lilt'&&((b0+b)%4===0||LEVELS[level].tune>1)?[CANTER,CANTER]:two;}
two.slice(0,u.bars-b).forEach((bar,i)=>{for(const[x,len]of bar)out.push([u.t+(b+i)*3+x,len]);});
}
return out;
}
function chart(tune,p,o={}){
const L=LEVELS[p.level],units=unitsOf(tune,p),notes=[],first=o.role==='robin'?'R':'L',other={L:'R',R:'L'};
if(L.feet==='any'){
for(const u of units){const F=FIGURES[u.fig];for(let b=0;b<u.bars;b++){const t=u.t+b*3,long=u.fig==='dip'?(b?-1:5):(u.fig==='away'&&b<3)||(/twirl|goes/.test(u.fig)&&b%2===0)?2.4:0;if(long>=0)notes.push({t,len:long,lane:'A',one:true,fig:u.fig,slot:u.slot,name:F&&!b});}}
}else{
let foot=first;const mine=tune.steps.length?tune.steps:null,put=(t,len,u,f)=>{const lane=f||foot;foot=other[lane];notes.push({t,len,lane,one:Math.abs((t-tune.start)%3)<0.01,fig:u.fig,slot:u.slot});};
for(const u of units){
const end=u.t+u.bars*3;if(mine&&u.fig!=='dip'){for(const s of mine)if(s.t>=u.t-1e-6&&s.t<end-1e-6)put(s.t,s.len,u,s.foot&&first==='R'?other[s.foot]:s.foot);}
else{if(!mine)foot=first;for(const[t,len]of rhythm(tune,u,p.level))put(t,len,u);}
const F=FIGURES[u.fig];if(F&&F.hand)F.hand.forEach(([x,len],i)=>notes.push({t:u.t+x,len,lane:'H',one:false,fig:u.fig,slot:u.slot,name:!i}));
}
}
notes.sort((a,b)=>a.t-b.t||(a.lane<b.lane?-1:1));notes.forEach((n,i)=>{n.i=i;n.got=null;});
return{notes,units};
}
const GOT={perfect:{q:1,flow:0.013,name:'In time'},good:{q:0.75,flow:0.009,name:'Good'},ok:{q:0.45,flow:0.003,name:''},other:{q:0.2,flow:-0.012,name:'Other foot'},miss:{q:0,flow:-0.038,name:'Missed'}};
const WRONG_AT=0.3;
function play(tune,p,o={}){
const L=LEVELS[p.level],secs=60/(o.bpm||120),me={tune,plan:p,...chart(tune,p,o),flow:0,combo:0,best:0,score:0,got:{perfect:0,good:0,ok:0,other:0,miss:0},late:[],log:[],danced:[],stray:0,wild:[],loose:[],trip:-99,now:-99,down:{}};
const win=L.win.map(w=>w/secs),wide=Math.min(win[2],0.7),any=L.feet==='any';me.win=win;let from=0,name=0;
const say=e=>{me.log.push(e);if(me.log.length>400)me.log.shift();},tier=()=>tierOf(me.flow),times=()=>tier()+1,fits=(n,lane)=>n.lane===lane||n.lane==='A';
const flow=d=>{const was=tier();me.flow=clamp(me.flow+d*L.gain,0,1);const now=tier();if(now!==was)say({kind:now>was?'up':'down',t:me.now,tier:now});};
me.tier=tier;me.times=times;
function judge(n,kind,off){
n.got=kind;n.off=off;me.got[kind]++;if(off!=null)me.late.push(off*secs);const G=GOT[kind],in1=kind==='perfect'||kind==='good'||kind==='ok';
if(in1){me.combo++;me.best=Math.max(me.best,me.combo);}else if(kind==='miss'){if(me.combo>7)say({kind:'lost',t:me.now,n:me.combo});me.combo=0;me.trip=me.now;}
me.score+=Math.round(100*G.q*times()*(n.lane==='H'?1.5:1));flow(G.flow*(kind==='miss'&&any?0.7:1)*(G.flow<0?L.slip||1:1));say({kind,t:me.now,n,off});
if(in1&&me.combo&&me.combo%25===0)say({kind:'run',t:me.now,n:me.combo});
}
me.press=(lane,t)=>{
me.now=Math.max(me.now,t);me.down[lane]=true;let hit=null,near=null;
for(let i=from;i<me.notes.length;i++){const n=me.notes[i],d=t-n.t;if(d<-wide)break;if(n.got||d>wide)continue;if(fits(n,lane)){if(!hit||Math.abs(d)<Math.abs(t-hit.t))hit=n;}else if(n.lane!=='H'&&lane!=='H'&&Math.abs(d)<win[1]&&(!near||Math.abs(d)<Math.abs(t-near.t)))near=n;}
if(hit){const d=t-hit.t,a=Math.abs(d);judge(hit,a<=win[0]?'perfect':a<=win[1]?'good':'ok',d);if(hit.len){hit.by=lane;hit.held=0;hit.from=Math.max(t,hit.t);}return hit;}
if(near){judge(near,'other',t-near.t);return near;}
{let d=null;for(let i=Math.max(0,from-6);i<me.notes.length&&me.notes[i].t<t+0.75;i++){const n=me.notes[i],x=t-n.t;if(!n.got||n.got==='miss')if(fits(n,lane)&&Math.abs(x)<0.75&&(d==null||Math.abs(x)<Math.abs(d)))d=x;}if(d!=null)me.wild.push(d*secs);}
me.loose=[...me.loose.filter(x=>x>t-6),t];if(me.loose.length>2){me.loose=[];me.combo=0;}me.stray++;if(me.flow>WRONG_AT)flow(-0.012);else me.flow=Math.max(0,me.flow-0.004);say({kind:'stray',t});return null;
};
const ended=(n,t)=>{const share=clamp((Math.min(t,n.t+n.len)-n.from)/(n.len-(n.from-n.t)-0.4),0,1);n.held=share;n.by=null;me.score+=Math.round(60*n.len*share*times());say({kind:share>0.9?'held':'let go',t,n});};
me.release=(lane,t)=>{me.down[lane]=false;for(let i=Math.max(0,from-12);i<me.notes.length;i++){const n=me.notes[i];if(n.t>t+1)break;if(n.by===lane)ended(n,t);}};
me.tick=t=>{
me.now=Math.max(me.now,t);while(from<me.notes.length&&(me.notes[from].got||t-me.notes[from].t>wide)){const n=me.notes[from++];if(!n.got)judge(n,'miss',null);}
for(let i=Math.max(0,from-12);i<me.notes.length&&me.notes[i].t<t;i++){const n=me.notes[i];if(n.by&&t>=n.t+n.len)ended(n,t);}
for(;name<me.units.length&&t>me.units[name].t+me.units[name].bars*3-0.6;name++){const u=me.units[name];if(u.fig)figure(u);}
me.over=t>tune.end+0.5;
};
function figure(u){
const mine=me.notes.filter(n=>n.fig===u.fig&&n.t>=u.t-1.5&&n.t<u.t+u.bars*3),q=mine.reduce((a,n)=>a+(n.got?GOT[n.got].q:0),0)/(mine.length||1),again=me.danced.slice(-3).filter(d=>d.fig===u.fig).length,fresh=u.fig!=='dip'&&!me.danced.some(d=>d.fig===u.fig),well=q>=0.55;
const pts=well?Math.round(FIGURES[u.fig].worth*q*times()*[1,0.6,0.4,0.3][again]):0;me.score+=pts;me.danced.push({fig:u.fig,q,pts});say({kind:'figure',t:me.now,fig:u.fig,q,pts,fresh,again,well});
}
me.next=t=>p.slots.find(s=>(s.to-FIGURES[s.fig].bars)*3+tune.start>t+4.2);
me.choose=(slot,fig,t)=>{
const F=FIGURES[fig],start=b=>tune.start+(slot.to-b)*3;if(!F||F.bars>slot.room||Math.min(start(F.bars),start(FIGURES[slot.fig].bars))<t+4.2)return false;
slot.fig=fig;const fresh=chart(tune,p,o);fresh.notes.forEach((n,i)=>{const w=me.notes[i];if(w&&w.t===n.t&&w.lane===n.lane&&w.got)fresh.notes[i]=w;});me.notes=fresh.notes;me.units=fresh.units;return true;
};
me.other=t=>{const s=me.next(t);if(!s)return null;const ok=L.figures.filter(f=>FIGURES[f].bars<=s.room),i=ok.indexOf(s.fig);for(let k=1;k<ok.length;k++)if(me.choose(s,ok[(i+k)%ok.length],t))return s;return null;};
me.drift=since=>{const all=[...me.late,...me.wild],v=(since?[...me.late.slice(-since),...me.wild.slice(-since)]:all).sort((a,b)=>a-b);return v.length>8?{by:v[v.length>>1],spread:v[Math.floor(v.length*0.75)]-v[Math.floor(v.length*0.25)],n:v.length}:null;};
me.result=()=>{const n=Object.values(me.got).reduce((a,b)=>a+b,0)||1,share=Object.entries(me.got).reduce((a,[k,v])=>a+GOT[k].q*v,0)/n,tidy=clamp(1-me.stray/n*0.5,0.4,1),all=share*tidy,off=me.drift();return{score:me.score,best:me.best,got:me.got,share:all,stars:all>=0.95?5:all>=0.82?4:all>=0.66?3:all>=0.45?2:1,late:off?off.by:0,danced:me.danced,steps:n,stray:me.stray};};
return me;
}
function lane(box,inset){
const X=(box.x1-box.x0)/2-inset,Y=(box.y1-box.y0)/2-inset,cx=(box.x0+box.x1)/2,cy=(box.y0+box.y1)/2,r=Math.min(X,Y)*0.92,a=X-r,b=Y-r,q=r*Math.PI/2,long=4*(a+b+q),legs=[[a,0],[q,1],[2*b,0],[q,1],[2*a,0],[q,1],[2*b,0],[q,1],[a,0]];
const at=s=>{s=((s%long)+long)%long;let x=cx,y=cy-Y,w=0;for(const[len,bend]of legs){const k=Math.min(s,len);if(bend){const t=k/r;x+=r*(Math.sin(w+t)-Math.sin(w));y+=r*(Math.cos(w)-Math.cos(w+t));w+=t;}else{x+=k*Math.cos(w);y+=k*Math.sin(w);}s-=k;if(s<=1e-9)break;}return[x,y,w];};
return{at,long,X,Y,cx,cy};
}
function clearing(x0,y0,x1,y1,solid,step=0.25){
const nx=Math.floor((x1-x0)/step),ny=Math.floor((y1-y0)/step),high=new Int32Array(nx+1);let best=null;
for(let j=0;j<ny;j++){for(let i=0;i<nx;i++)high[i]=solid(x0+(i+0.5)*step,y0+(j+0.5)*step)?0:high[i]+1;
const st=[];for(let i=0;i<=nx;i++){let s=i;while(st.length&&st[st.length-1][1]>=(i<nx?high[i]:0)){const[a,h]=st.pop(),w=i-a,size=Math.min(w,h)*3+Math.max(w,h);if(h&&w&&(!best||size>best.size))best={size,x0:x0+a*step,x1:x0+i*step,y1:y0+(j+1)*step,y0:y0+(j+1-h)*step};s=a;}st.push([s,i<nx?high[i]:0]);}}
return best;
}
function around(x0,y0,x1,y1,solid,wide=1.9,step=0.5){
const nx=Math.floor((x1-x0)/step),ny=Math.floor((y1-y0)/step),N=nx+1,sum=new Int32Array(N*(ny+1)),w=Math.ceil(wide/step);let best=null;
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let hit=0;for(const a of[0.25,0.75])for(const b of[0.25,0.75])if(solid(x0+(i+a)*step,y0+(j+b)*step))hit=1;sum[(j+1)*N+i+1]=hit+sum[j*N+i+1]+sum[(j+1)*N+i]-sum[j*N+i];}
const all=(a,b,c,d)=>(c>a&&d>b?sum[d*N+c]-sum[b*N+c]-sum[d*N+a]+sum[b*N+a]:0),least=Math.ceil(5/step);
for(let a=0;a<nx;a++)for(let c=a+least;c<=nx;c++)for(let b=0;b<ny;b++)for(let d=b+least;d<=ny;d++){const size=Math.min(c-a,d-b)*3+Math.max(c-a,d-b);if((best&&size<=best.size)||all(a,b,c,d)-all(a+w,b+w,c-w,d-w))continue;best={size,x0:x0+a*step,x1:x0+c*step,y0:y0+b*step,y1:y0+d*step};}
if(best)best.size*=step;return best;
}
const FAR=0.245,OFF=0.045,lilt=v=>v+0.095*Math.sin(TAU*v);
const go=b=>{const n=Math.floor(b/3+1e-9);return n+lilt(b/3-n);};
const wait=(u,b)=>{const n=Math.min(u.bars-1,Math.floor(b/3+1e-9)),from=u.t+n*3;if(u.fig==='dip'||!u.steps||u.steps.some(s=>s[0]>from+0.4&&s[0]<from+2.6)||!u.steps.some(s=>Math.abs(s[0]-from)<0.2))return b;return n*3+3*span(b-n*3,-0.35,1.9);};
const HOLDS=d=>({lark:{L:[0,0.44,1.3],R:[d+0.03,-0.185,1.17]},robin:{R:[0,0.44,1.3],L:[-d+0.05,-0.2,1.38]}});
const SHAPES={
box:b=>{const v=b%6,f=0.2*(span(v,0,1)-span(v,3,4)),l=0.2*(span(v,1,2)-span(v,4,5));return{mid:[f,l],spin:0.1*Math.sin(TAU*b/6)};},
travel:b=>({spin:0.16*Math.sin(TAU*b/6)}),
turn:b=>({spin:-Math.PI*go(b)}),
sail:b=>({spin:-Math.PI*go(b),d:0.265,lean:0.05}),
pivots:b=>({spin:-TAU*(b/3-0.03*Math.sin(TAU*b/3)),d:0.24,lean:0.09}),
twirl:(b,n=1)=>{const open=span(b,0,1.2)-span(b,4.6,6),k=span(b,0.4,5.2),up=span(b,-0.4,0.8)-span(b,4.7,5.7),w={f:FAR+0.12*open,l:-0.05},top=[mix(0,w.f-0.12,up),mix(0.44,w.l+0.08,up),mix(1.3,1.86,up)];
return{spin:0,lark:{f:-FAR-0.1*open,l:OFF+0.05*open,a:0},robin:{...w,a:Math.PI-TAU*n*k},hands:{lark:{L:top,R:open>0.35?null:'hold'},robin:{R:top,L:open>0.35?null:'hold'}}};},
spins:b=>SHAPES.twirl(b,2),
goes:b=>{if(b>=6)return SHAPES.twirl(b-6);const open=span(b,0,1.2)-span(b,4.6,6),k=span(b,0.4,5.2),up=span(b,-0.4,0.8)-span(b,4.7,5.7),w={f:-FAR-0.06*open,l:OFF},top=[mix(0,w.f+0.2,up),mix(0.44,w.l+0.06,up),mix(1.3,1.84,up)];
return{spin:0,lark:{...w,a:-TAU*k},robin:{f:FAR+0.06*open,l:-OFF,a:Math.PI},hands:{lark:{L:top,R:open>0.35?null:'hold'},robin:{R:top,L:open>0.35?null:'hold'}}};},
promenade:b=>{const k=span(b,0,2.6),z=span(b,9.2,11.8),side=k-z;return{spin:0,lark:{f:-FAR*(1-side),l:mix(OFF,0.27,side),a:0},robin:{f:FAR*(1-side),l:mix(-OFF,-0.27,side),a:Math.PI-Math.PI*k-Math.PI*z},hands:side>0.5?{lark:{L:[0.3,0.14,1.06],R:[-0.13,-0.36,1.02]},robin:{L:[0.3,0.14,1.06],R:[-0.13,-0.42,1]}}:null};},
away:b=>{const k=span(b,-0.3,1.7),z=span(b,9,11.7),side=k-z,v=-Math.cos(Math.PI*(b-1.4)/3)*(span(b,0.4,1.7)-span(b,8.6,10.6)),out=-v;return{spin:0,lark:{f:-FAR*(1-side),l:mix(OFF,0.4,side),a:0.8*out*side},robin:{f:FAR*(1-side),l:mix(-OFF,-0.4,side),a:Math.PI*(1-side)-0.8*out*side},
hands:side>0.5?{lark:{R:[0.1+0.26*out,0,1.06+0.1*Math.abs(out)],L:[0.12-0.1*out,0.86,1.12]},robin:{L:[0.1+0.26*out,0,1.06+0.1*Math.abs(out)],R:[0.12-0.1*out,-0.86,1.12]}}:null};},
sweetheart:b=>{const k=span(b,0,2.6),z=span(b,9.2,11.8),side=k-z;return{spin:0,lark:{f:-FAR*(1-side)-0.07*side,l:mix(OFF,0.17,side),a:-0.1*side},robin:{f:FAR*(1-side)+0.07*side,l:mix(-OFF,-0.19,side),a:Math.PI+Math.PI*k-Math.PI*z+0.1*side},hands:side>0.45?{lark:{R:[0.27,-0.33,0.98],L:[0.36,0.02,1.08]},robin:{L:[0.27,-0.33,0.98],R:[0.36,0.02,1.08]}}:null};},
cross:b=>{const v=(b%6)/3,k=0.5*Math.sin(Math.PI*(v%1))**2*(v<1?1:-1);return{spin:-Math.PI*go(b),d:0.28,twist:k};},
dip:b=>{const k=span(b,0.2,2.2);return{spin:-0.5*k,d:0.25,dip:k};},
};
function moment(u,t,way){
const b=clamp(t-u.t,0,u.bars*3),went=wait(u,b),S=SHAPES[u.fig](u.fig==='away'?b:went),n=u.bars*3,[cx0,cy0,w]=way.at(u.s+u.ds*go(went)/u.bars),spin=w+(S.spin||0),d=S.d||FAR,H=HOLDS(d),put=(f,l)=>{const c=Math.cos(spin),s=Math.sin(spin);return[cx+c*f-s*l,cy+s*f+c*l];};
let cx=cx0,cy=cy0;if(S.mid){cx+=Math.cos(w)*S.mid[0]-Math.sin(w)*S.mid[1];cy+=Math.sin(w)*S.mid[0]+Math.cos(w)*S.mid[1];}
const L=S.lark||{f:-d,l:OFF,a:S.twist||0},R=S.robin||{f:d,l:-OFF,a:Math.PI-(S.twist||0)},out={},sway=0.045*Math.sin(TAU*(b%6)/6+0.5);
for(const[who,q]of[['lark',L],['robin',R]]){
const[x,y]=put(q.f,q.l),hands={},mine=S.hands&&S.hands[who];for(const h of['L','R']){let v=mine?mine[h]:'hold';if(v===undefined)v=null;if(v==='hold')v=H[who][h];hands[h]=v?[...put(v[0],v[1]),v[2]-(S.dip?0.24*S.dip:0)]:null;}
const a=spin+q.a,away=S.lean?Math.atan2(y-cy,x-cx):0,lean=[-Math.sin(w)*sway+Math.cos(away)*(S.lean||0),Math.cos(w)*sway+Math.sin(away)*(S.lean||0)];if(S.dip){const k=S.dip*(who==='robin'?-0.62:0.26);lean[0]+=Math.cos(a)*k;lean[1]+=Math.sin(a)*k;}
out[who]={x,y,a,hands,lean,low:S.dip?S.dip*(who==='robin'?0.13:0.12):0};
}
for(const[who,other]of[['lark','robin'],['robin','lark']]){const p=out[who],q=out[other];p.gaze=clamp(turn(Math.atan2(q.y-p.y,q.x-p.x)-p.a),-0.8,0.8)*(/promenade|away|travel|box/.test(u.fig)&&who==='lark'?0.55:0.8);}
return out;
}
function party(room,o={}){
const r=dice(o.seed||7),small=Math.min(room.x1-room.x0,room.y1-room.y0),lanes=[lane(room,0.95)];for(let k=1;k<3&&small/2-0.95-k*2.6>1;k++){const l=lane(room,0.95+k*2.6);let clear=true;if(o.solid)for(let s=0;s<l.long&&clear;s+=0.4){const[x,y]=l.at(s);for(let a=0;a<8;a++)if(o.solid(x+0.75*Math.cos(a*Math.PI/4),y+0.75*Math.sin(a*Math.PI/4)))clear=false;}if(clear)lanes.push(l);}
const couples=[{lane:0,seat:0,units:[]}],gap=5.4,want=o.others==null?7:o.others,seats=[1,-1,2,-2,3,-3,4].filter(k=>{const n=Math.floor(lanes[0].long/4.4);return k>0?k<=Math.ceil((n-1)/2):-k<=Math.floor((n-1)/2);}),pace=Math.min(gap,lanes[0].long/(seats.length+1)),inner=lanes.slice(1).map(l=>Math.max(2,Math.min(5,Math.floor(l.long/4.6))));
for(let i=0,a=0,b=0;i<want;i++){const mid=lanes.length>1&&i%2&&b<inner.reduce((x,y)=>x+y,0);if(mid){let k=1,q=b;while(q>=inner[k-1])q-=inner[k++-1];couples.push({lane:k,seat:q,units:[]});b++;}else if(a<seats.length)couples.push({lane:0,seat:seats[a++],units:[]});}
couples.forEach((c,i)=>{c.i=i;c.way=lanes[c.lane];c.wait=Math.floor(r()*3);c.s=c.lane?c.seat*c.way.long/inner[c.lane-1]+1.3*c.lane:c.seat*pace;});
const me={couples,lanes,room,start:o.start||0,until:o.start||0},others=['turn','turn','sail','travel','turn'],extra=['twirl','twirl','promenade','cross','sweetheart','away','goes'];
const steps=(u,foot)=>{const F=FIGURES[u.fig],out=[];if(u.fig==='dip')out.push([u.t,5]);else for(let b=0;b<u.bars;b++)for(const[x,len]of b===u.bars-1&&F.last||F.steps||THREE)out.push([u.t+b*3+x,len]);return out;};
const add=(c,u)=>{u.s=c.s;u.ds=u.far*u.bars/2;c.s+=u.ds;u.steps=u.steps||steps(u);c.units.push(u);if(c.units.length>9)c.units.shift();c.to=u.t+u.bars*3;};
me.plan=mine=>{
const t=me.until,c0=couples[0],from=c0.s,bars=mine.bars||FIGURES[mine.fig].bars,slow=/turn|sail/.test(mine.fig)&&mine.steps&&mine.steps.some(s=>s[1]>1.6),f=slow?'travel':mine.fig;
add(c0,{t,bars,fig:f,far:FIGURES[f].far*(slow?0.9:mine.big||1),steps:mine.steps});me.until=t+bars*3;
for(const c of couples.slice(1))while((c.to==null?me.start:c.to)<me.until-1e-6){
const at=c.to==null?me.start:c.to,room1=Math.round((me.until-at)/3);let fig=others[Math.floor(r()*others.length)];if(c.wait--<=0&&r()<0.6){const f=extra[Math.floor(r()*extra.length)];if(FIGURES[f].bars<=room1){fig=f;c.wait=1+Math.floor(r()*3);}}
if(mine.fig==='dip')fig='dip';const n=FIGURES[fig].bars;let far=c.lane?(fig==='away'?1.3:1.75):null;if(far==null){const share=(at+n*3-t)/(bars*3),target=from+(c0.s-from)*share+c.seat*pace;far=clamp((target-c.s)/(n/2),0.3,3.4);if(far<0.9&&n===2&&fig!=='dip')fig='box';if(fig==='away'&&far>1.6)fig='promenade';}if(fig==='dip')far=0.3;add(c,{t:at,bars:n,fig,far});}
};
const unit=(c,t)=>{for(let i=c.units.length-1;i>0;i--)if(t>=c.units[i].t-1e-9)return c.units[i];return c.units[0];};
const N=4,D=0.13,near=Array.from({length:2*N+1},(_,i)=>{const u=(i-N)*D,w=v=>{const q=1-(u/v)**2;return q>0?q**3:0;};return[u,w(0.42),w(0.6)];}),sum=k=>near.reduce((a,n)=>a+n[k],0),S1=sum(1),S2=sum(2);
const raw=(c,t)=>moment(unit(c,t),t,c.way);
function pose(c,t){
const rows=near.map(([u])=>raw(c,t+u)),mid=rows[N],out={};
for(const who of['lark','robin']){
const o1={x:0,y:0,a:0,gaze:0,lean:[0,0],low:0,hands:{}},m=mid[who];let was=m.a,up=m.a;const angle=Array(rows.length);angle[N]=m.a;for(let i=N+1;i<rows.length;i++){up+=turn(rows[i][who].a-was);was=rows[i][who].a;angle[i]=up;}was=up=m.a;for(let i=N-1;i>=0;i--){up+=turn(rows[i][who].a-was);was=rows[i][who].a;angle[i]=up;}
rows.forEach((q,i)=>{const p=q[who],w=near[i][1]/S1;o1.x+=w*p.x;o1.y+=w*p.y;o1.a+=w*angle[i];o1.low+=w*p.low;const v=near[i][2]/S2;o1.gaze+=v*p.gaze;o1.lean[0]+=v*p.lean[0];o1.lean[1]+=v*p.lean[1];});
for(const h of['L','R']){let W=0;const v=[0,0,0];rows.forEach((q,i)=>{const p=q[who].hands[h],w=near[i][2]/S2;if(p){W+=w;for(let k=0;k<3;k++)v[k]+=w*(p[k]-(k<2?q[who][k?'y':'x']:0));}});o1.hands[h]=W>0.02?{x:o1.x+v[0]/W,y:o1.y+v[1]/W,z:v[2]/W,w:ease(W)}:null;}
out[who]=o1;
}
return out;
}
function falls(c){
if(c.fallsFor===c.units[c.units.length-1])return c.falls;const all=[];let foot='L';for(const u of c.units){foot=u.foot||'L';for(const[t,len,f]of u.steps){const h=f||foot;all.push({t,h,len});foot=h==='L'?'R':'L';}}
const out=[];all.forEach((s,i)=>{const next=all[i+1]?all[i+1].t:s.t+1;out.push({...s,next});if(next-s.t>1.6&&all[i+1]&&all[i+1].h!==s.h)out.push({t:s.t+1,h:s.h==='L'?'R':'L',touch:true,next});});
c.falls={L:out.filter(s=>s.h==='L'),R:out.filter(s=>s.h==='R'),all};c.fallsFor=c.units[c.units.length-1];return c.falls;
}
const spots=new WeakMap();
function spot(c,s,who,side){let m=spots.get(s);if(!m)spots.set(s,m={});if(m[who])return m[who];const tm=s.t+(s.touch?0.1:(s.len>1.6?1.05:Math.min(0.62,(s.next-s.t)*0.5))),p=pose(c,tm)[who],k=side==='L'?1:-1,u=unit(c,s.t+0.05),over=u.fig==='cross'&&Math.abs((s.t-u.t)%3)<0.01,wide=over?-0.1:0.082,on=over?0.17:0.02;from=pose(c,s.t)[who],x=p.x-Math.sin(p.a)*k*wide+Math.cos(p.a)*on,y=p.y+Math.cos(p.a)*k*wide+Math.sin(p.a)*on,far=Math.hypot(x-from.x,y-from.y),z=far>0.52?0.52/far:1;
return(m[who]={x:from.x+(x-from.x)*z,y:from.y+(y-from.y)*z,a:p.a+k*0.14});}
function feet(c,t,who,p){
const F=falls(c),out={};
for(const h of['L','R']){
const list=F[who==='lark'?h:h==='L'?'R':'L'],k=h==='L'?1:-1;let i=-1;while(i+1<list.length&&list[i+1].t<=t+1e-9)i++;const now=list[i],next=list[i+1],rest={x:p.x-Math.sin(p.a)*k*0.09,y:p.y+Math.cos(p.a)*k*0.09,a:p.a+k*0.14};
const A=now?spot(c,now,who,h):rest,lift=next?Math.max(next.t-0.8,now?(now.touch?now.t+0.3:Math.min(now.next+0.18,next.t-0.35)):-1e9):1e9;let f;
if(next&&t>lift){const u=clamp((t-lift)/(next.t-lift),0,1),e=ease(u),B=spot(c,next,who,h);f={x:mix(A.x,B.x,e),y:mix(A.y,B.y,e),a:A.a+turn(B.a-A.a)*e,up:0.5*Math.sin(Math.PI*u),load:0,roll:0.45*Math.sin(Math.PI*Math.min(1,u*1.5))*(1-u)};}
else{const since=now?t-now.t:9;f={...A,up:0,load:!now?0.5:now.touch?0.12:1-0.95*span(t,now.next-0.05,now.next+0.3),roll:0};if(now&&!now.touch)f.roll=0.32*span(t,now.next,Math.max(now.next+0.05,lift));f.a+=clamp(turn(p.a+k*0.14-f.a),-0.55,0.55)*span(since,0.1,0.9);}
out[h]=f;
}
return out;
}
const rise=(c,t)=>{const u=unit(c,t),v=(((t-u.t)%3)+3)%3;return u.fig==='dip'?0:(span(v,0.5,1.6)-span(v,2.35,3))*(u.fig==='sail'||u.fig==='pivots'?1.15:1);};
me.pose=pose;me.feet=feet;me.unit=unit;me.falls=falls;me.rise=rise;return me;
}
const WALK=[
{bars:8,level:'easy',say:'Listen for the one: ONE two three. Step on it with either foot.'},{bars:8,level:'medium',say:'Now all three steps: left, right, left. Then right, left, right.'},
{bars:8,level:'medium',fig:'twirl',say:'A twirl: press the lead on three, and keep the hands up.'},{bars:8,level:'medium',fig:'away',say:'Away and together: one long step to each bar, and hold it.'},{bars:0,level:'medium',say:'That’s waltzing. Keep going to the end.'}];
function walk(tune,o={}){
const p={level:'medium',seed:1,slots:[],last:tune.bars-2,walk:true};let b=0;const at=[];for(const w of WALK){const to=w.bars?b+w.bars:tune.bars;if(w.fig&&to<=p.last)p.slots.push({i:p.slots.length,room:4,to,fig:w.fig});at.push({...w,b,to,t:tune.start+b*3});b=to;if(b>=tune.bars)break;}
const g=play(tune,p,o),easy=tune.start+WALK[0].bars*3;g.notes=g.notes.filter(n=>n.t>=easy||n.one).map(n=>(n.t<easy?{...n,lane:'A'}:n));g.notes.forEach((n,i)=>{n.i=i;});g.walk=at;g.next=()=>null;g.other=()=>null;return g;
}
return{LEVELS,FIGURES,TIERS,GOT,SHAPES,WALK,isWaltz,stepsTrack,read,plan,unitsOf,rhythm,chart,play,walk,lane,clearing,around,party,moment,tierOf,dice,clamp,mix,ease,span,turn};
})();
const waltz=(()=>{
const el=$('waltz'),ink=$('wzInk'),KEY='contra.waltz',B=Score.BEAT,me={on:false,mode:'',beat:0,bps:2,g:null,party:null};
const kept=(()=>{const o={tune:'southwind',hall:'',level:'easy',role:'lark',band:'',speed:1,view:'auto',taps:true,delay:0,crowd:7,look:1,best:{},walked:false};try{const k=JSON.parse(recall(KEY)||'{}');for(const n in o)if(typeof k[n]===typeof o[n]&&k[n]!==null)o[n]=k[n];}catch(e){}{const now={gentle:'easy',flowing:'medium',flying:'hard'};o.level=now[o.level]||o.level;for(const k of Object.keys(o.best)){const[,id,l]=k.match(/^(.*) (\w+)$/)||[];if(now[l]){o.best[`${id} ${now[l]}`]=o.best[k];delete o.best[k];}}}
if(!Object.hasOwn(Waltz.LEVELS,o.level))o.level='easy';o.delay=Waltz.clamp(o.delay,-0.3,0.5);return o;})(),keep=()=>store(KEY,JSON.stringify(kept));
me.kept=kept;const{clamp,mix,ease,turn}=Waltz,TAU=2*Math.PI,role=k=>roleSet()[k==='lark'?2:3],plural=(n,w)=>`${n.toLocaleString('en')} ${w}${n===1?'':'s'}`;
const pieces=()=>PIECES.filter(t=>t.bar===3),mine=()=>musicBox.all().filter(Waltz.isWaltz),tuneOf=v=>(v.startsWith('song:')?mine().find(s=>'song:'+s.id===v):pieces().find(t=>t.id===v))||null;
const LAYER={chuck:0,boom:0,low:0,walk:0,pump:0,pick:0,drums:1,held:2,roll:2,drone:2,harmony:2,counter:3,tune:3,part:0};
function songFor(v,band=''){
const t=tuneOf(v);if(!t)return null;let song,players=null;
if(t.tracks){song=t;players=BANDS[t.band]&&BANDS[t.band].players;}else{const b=BANDS[band]||BANDS[t.band]||(t.players?t:BANDS.small);players=b.players;song=arrange(t,{...b,players:b.players.map(p=>[p[0],p[1],{...p[2],on:null}])});}
let first=true;const layers=song.tracks.map(q=>{const p=players&&q.part&&(q.auto||!t.tracks)&&players[q.part-1];if(!p)return 0;if(p[1]==='tune'&&first){first=false;return 0;}return LAYER[p[1]]||0;});
return{song,layers,band:t.tracks?t.band:BANDS[band]?band:BANDS[t.band]?t.band:t.players?'':'small',start:t.tracks?songLayout(t).lead:tuneLayout(t).lead,name:t.name,about:t.tracks?'One of yours.':`${t.by?t.by+'. ':''}${t.about||''}`};
}
const sound={desk:null,chans:[],taps:null,t0:0,next:0,was:0,at:0,timer:0,
get ac(){return music.ctx&&music.ctx.state==='running'?music.ctx:null;},lag(){const a=this.ac;return kept.delay+(a?Math.min(0.4,(a.outputLatency||0)||(a.baseLatency||0)):0);},
now(p=performance.now()){return this.at+(p-this.was)/1000;},
follow(){const p=performance.now(),a=this.ac;let t=this.now(p);if(a){const off=a.currentTime-t;t+=Math.abs(off)>0.08?off:off*0.08;}this.at=t;this.was=p;},
async wake(){startAudio(true);const a=music.ctx;if(a&&a.state!=='running')await Promise.race([a.resume().catch(()=>{}),new Promise(ok=>setTimeout(ok,600))]);this.follow();if(this.ac&&(!this.desk||this.desk.ac!==a)){this.desk=Band.desk(a,music.out,1.5);this.taps=Band.channel(this.desk,'drums',62,0);}return!!this.ac;},
begin(beat){this.follow();this.t0=this.now()+0.12-beat/me.bps;this.next=beat;this.joined=true;this.level=-1;clearInterval(this.timer);this.timer=setInterval(()=>this.more(),40);this.more();},
beat(p){return(this.now(p)-this.lag()-this.t0)*me.bps;},
more(){if(!this.ac||!me.tune||!/count|play/.test(me.mode))return;this.follow();const far=(this.now()+(document.hidden?1.2:0.3)-this.t0)*me.bps,end=me.read.end+0.01,to=Math.min(far,end);if(to>this.next){const a=Math.max(0,this.next),when=this.t0+a/me.bps;if(to>a){playSpan(me.tune.song,this.chans,a*B,to*B,when,me.bps*B,this.joined);this.joined=false;}
for(let b=Math.ceil(this.next-1e-6);b<to&&b<me.go;b++)if(b>=me.from)this.tick(b,this.t0+b/me.bps);this.next=to;}},
tick(b,when){const one=((b-me.read.start)%3+3)%3===0;if(this.taps)Band.note(this.taps,one?76:77,when,0.1,one?112:84);},
play(level){if(level===this.level||!this.chans.length)return;this.level=level;me.tune.song.tracks.forEach((t,i)=>this.chans[i].set(me.tune.layers[i]<=level?t.vol:0,t.pan));},
tap(kind,lane){if(!kept.taps||!this.ac||!this.taps)return;const a=this.ac.currentTime;if(kind==='miss')return;if(lane==='H')Band.note(this.taps,81,a,0.1,kind==='perfect'?64:44);else{Band.note(this.taps,37,a,0.1,kind==='perfect'?84:kind==='other'||kind==='stray'?30:60);if(kind==='perfect')Band.note(this.taps,36,a,0.1,58);}},
clap(){if(!this.ac||!this.taps)return;const a=this.ac.currentTime+0.2,r=Waltz.dice(5);for(let i=0;i<90;i++){const u=r();Band.note(this.taps,39,a+3.4*u**0.8,0.1,26+50*r()*Math.sin(Math.PI*Math.min(1,0.15+u*0.85)));}},
stop(){clearInterval(this.timer);this.timer=0;for(const c of this.chans){c.stop();setTimeout(()=>c.close(),400);}this.chans=[];if(this.taps)this.taps.stop();}};
me.sound=sound;
let three=null,room=null;const looked=new Map();
function clearOf(hall){
const key=hall.key+'|'+(hall.side?1:0);if(looked.has(key))return looked.get(key);const X=hall.W/2,L=hall.L,S=0.25,nx=Math.ceil(hall.W/S),ny=Math.ceil(L/S),taken=new Uint8Array(nx*ny),v=hall.v,top=1.95,front=-(hall.h.apron||0)-Math.max(0.5,(hall.h.band||0)-(hall.h.apron||0)+0.9);
const A=0.4,ax=Math.ceil(hall.W/A),ay=Math.ceil(L/A),air=new Uint16Array(ax*ay);
const mark=(x,y,z)=>{const i=Math.floor((x+X)/S),j=Math.floor((y+L)/S);if(z>0.12&&z<top&&i>=0&&j>=0&&i<nx&&j<ny)taken[j*nx+i]=1;const a=Math.floor((x+X)/A),b=Math.floor((y+L)/A),c=Math.floor((z-0.8)/A);if(c>=0&&c<11&&a>=0&&b>=0&&a<ax&&b<ay)air[b*ax+a]|=1<<c;};
for(const n in hall.groups){if(n==='lines')continue;const[from,count]=hall.groups[n];for(let q=from;q<from+count;q+=3){const P=[0,1,2].map(k=>[v[(q+k)*6],v[(q+k)*6+1],v[(q+k)*6+2]]),lo=Math.min(P[0][2],P[1][2],P[2][2]),hi=Math.max(P[0][2],P[1][2],P[2][2]);if(hi<0.12||lo>5)continue;const far=Math.max(Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]),Math.hypot(P[2][0]-P[0][0],P[2][1]-P[0][1]),Math.hypot(P[2][0]-P[1][0],P[2][1]-P[1][1])),step=Math.max(1,Math.ceil(far/0.2),Math.ceil((hi-lo)/0.35));
for(let a=0;a<=step;a++)for(let b=0;a+b<=step;b++){const u=a/step,w=b/step;mark(P[0][0]+u*(P[1][0]-P[0][0])+w*(P[2][0]-P[0][0]),P[0][1]+u*(P[1][1]-P[0][1])+w*(P[2][1]-P[0][1]),P[0][2]+u*(P[1][2]-P[0][2])+w*(P[2][2]-P[0][2]));}}}
const solid=(x,y)=>y>front||!!taken[clamp(Math.floor((y+L)/S),0,ny-1)*nx+clamp(Math.floor((x+X)/S),0,nx-1)],open1=Waltz.clearing(-X,-L,X,0,solid,S),ring=Waltz.around(-X,-L,X,0,solid);
const c={box:ring&&(!open1||ring.size>open1.size*S*1.12)?ring:open1,solid,air:(x,y,z)=>{const a=Math.floor((x+X)/A),b=Math.floor((y+L)/A),c=Math.floor((z-0.8)/A);return a<0||b<0||a>=ax||b>=ay||(c>=0&&c<11&&(air[b*ax+a]>>c&1)===1);}};looked.set(key,c);return c;
}
const floorOf=id=>{const h=HALLS[id],x=h?(h.beside?2:Math.max(2,h.W/2-2.2)):7,y=h?3:9;return{bounds:{minX:-x,maxX:x,minY:-y,maxY:y},dancers:[],couples:[],calls:[],total:1e9,kind:'square waltz'};};
function enter(id){
if(HALLS[id]&&!HALLS[id].build){parts.use(`hall-${id}`,()=>{if(me.mode==='setup'&&kept.hall===id)rest();}).catch(()=>{});id='plain';}
const c=floorOf(id),hall=hallPlace(id,c.bounds,c,settings.hallNight);let box={x0:-6.8,x1:6.8,y0:-8.8,y1:8.8},walls={x0:-11,x1:11,y0:-13,y1:11,z:8},solid=null,air=null;
if(hall){const f=clearOf(hall),k=f.box||{x0:-3,x1:3,y0:-hall.L/2-3,y1:-hall.L/2+3},O=hall.at(0,0),I=hall.at(1,0),J=hall.at(0,1),back=(x,y)=>[(x-O[0])*(I[0]-O[0])+(y-O[1])*(I[1]-O[1]),(x-O[0])*(J[0]-O[0])+(y-O[1])*(J[1]-O[1])],p=hall.at(k.x0,k.y0),q=hall.at(k.x1,k.y1),a=hall.at(-hall.W/2,-hall.L),b=hall.at(hall.W/2,0);box={x0:Math.min(p[0],q[0]),x1:Math.max(p[0],q[0]),y0:Math.min(p[1],q[1]),y1:Math.max(p[1],q[1])};walls={x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),y0:Math.min(a[1],b[1]),y1:Math.max(a[1],b[1]),z:hall.H};solid=(x,y)=>f.solid(...back(x,y));air=(x,y,z)=>f.air(...back(x,y),z);}
room={id,c,hall,box,walls,solid,air};me.room=room;
}
function gather(start,seed){
const p=me.party=Waltz.party(room.box,{others:kept.crowd,start,seed,solid:room.solid}),c=room.c;c.dancers=p.couples.flatMap((k,i)=>['lark','robin'].map(r=>({id:`${i+1}${r==='lark'?'L':'R'}`,num:i?i*2+7:kept.look,role:r,couple:'w'+i,line:0})));
if(typeof folks!=='undefined'&&folks.seat){try{const you=folks.primary(),them=folks.partner(),lark=kept.role==='lark';folks.seat(c,{'1L':lark?you:them,'1R':lark?them:you});}catch(e){console.error('Your dancers could not come to the waltz:',e);}}
c.dancers.forEach(d=>{d.look=null;});cam.set=false;prints.length=0;
}
const lookOf=d=>(d.look&&d.v===WARDROBE.v?d.look:(d.v=WARDROBE.v,d.look=wearing(d)));
function people(t){
const p=me.party,out=[],g=me.g,trip=g&&me.mode==='play'?t-g.trip:99,wob=trip<2.4?0.075*Math.sin(trip*7)*Math.exp(-trip*1.6):0;
p.couples.forEach((k,i)=>{
const two=(lookOf(room.c.dancers[i*2]).s+lookOf(room.c.dancers[i*2+1]).s)/2,now=p.pose(k,t),was=p.pose(k,t-0.35),up=p.rise(k,t);
for(const[w,who]of['lark','robin'].entries()){
const d=room.c.dancers[i*2+w],L=lookOf(d),s=L.s,q=now[who],b=was[who],feet=p.feet(k,t,who,q),skirt=!!DRAPE[L.kind],v=[(q.x-b.x)/0.35,(q.y-b.y)/0.35],spin=turn(q.a-b.a)/0.35,a=q.a,ca=Math.cos(a),sa=Math.sin(a);if(!i&&wob){q.x-=sa*wob;q.y+=ca*wob;q.lean[0]-=sa*wob*1.6;q.lean[1]+=ca*wob*1.6;}
for(const h of['L','R']){const f=feet[h];f.roll=Math.max(f.roll,0.36*up*Math.min(1,f.load*1.5));}
const hz=hipsOver(q.x,q.y,a,s,feet)-q.low+0.012*up,stride=clamp(((feet.R.x-feet.L.x)*ca+(feet.R.y-feet.L.y)*sa)*0.4,-0.16,0.16),hands={};
for(const[h,side]of[['L',1],['R',-1]]){const m=q.hands[h],o=(skirt?0.3:0.25)*s,on=(0.05+side*stride)*s,rest=[q.x-sa*side*o+ca*on,q.y+ca*side*o+sa*on,hz-0.09*s],u=m?m.w:0;hands[h]={x:mix(rest[0],m?m.x:0,u),y:mix(rest[1],m?m.y:0,u),z:mix(rest[2],m?m.z*(0.5+0.5*two):0,u),w:1};}
const fast=Math.hypot(...v),trail=fast>1e-6?0.24*Math.tanh(fast*0.22/0.24)/fast:0;
out.push({d,i:i*2+w,lark:!w,look:L,feet,hands,x:q.x,y:q.y,a,s,girth:L.girth,lean:q.lean,gaze:q.gaze,swing:stride*0.5,hz,hipTurn:0,sway:0,hem:skirt?{x:-v[0]*trail,y:-v[1]*trail,twist:clamp(-spin*0.3,-0.9,0.9),fly:Math.atan(0.2*spin*spin)}:null});
}
});
return out;
}
me.people=people;
const prints=[];me.prints=prints;
const SOLE=[[0.125,0],[0.11,0.032],[0.07,0.045],[0.02,0.038],[-0.005,0.03],[-0.005,-0.03],[0.02,-0.038],[0.07,-0.045],[0.11,-0.032]],HEEL=[[-0.03,0.028],[-0.075,0.03],[-0.1,0],[-0.075,-0.03],[-0.03,-0.028]];
const TINT={perfect:[1,0.78,0.25],good:[0.98,0.95,0.86],ok:[0.8,0.84,0.86],other:[0.62,0.62,0.68]};
function print(n){
const p=me.party,k=p.couples[0],t=n.t+0.03,now=p.pose(k,t),you=kept.role,them=you==='lark'?'robin':'lark',foot=n.lane==='A'?null:n.lane;
for(const who of[you,them]){const F=p.feet(k,t,who,now[who]),h=foot?(who===you?foot:foot==='L'?'R':'L'):F.L.load>F.R.load?'L':'R',f=F[h];prints.push({x:f.x,y:f.y,a:f.a,t:n.t,c:TINT[n.got]||TINT.ok,k:who===you?1:0.45});}
}
function paint(t){
const out=[],long=me.g?14+26*me.g.flow:20,put=(P,f,c,al)=>{const co=Math.cos(f.a),s=Math.sin(f.a),at=([x,y])=>[f.x+x*co-y*s,f.y+x*s+y*co,0.011,...c,al],V=[];for(let i=0,j=P.length-1;i<=j;i++,j--){V.push(at(P[i]));if(i<j)V.push(at(P[j]));}if(out.length)out.push(...out.slice(-7),...V[0]);for(const v of V)out.push(...v);};
for(let i=Math.max(0,prints.length-90);i<prints.length;i++){const f=prints[i],age=t-f.t,al=f.k*0.9*clamp(1-age/long,0,1);if(al>0.02){put(SOLE,f,f.c,al);put(HEEL,f,f.c,al);}}
return out;
}
const SHOTS={middle:{back:0.8,in:4.5,up:2.3},follow:{back:4.6,in:1.3,up:2.15},ahead:{back:-4.5,in:1.3,up:2.05},wide:{back:6,in:5,up:3.1}},ROUND=['middle','follow','ahead','wide','follow','ahead'],cam={set:false,shot:'middle',was:null,k:1},WAYS=[0,-0.4,0.45,-0.7].flatMap(z=>[1,0.65,1.35,0.35].map(i=>[z,i])),NEAR=[[0,0,0],[0.4,0,0],[-0.4,0,0],[0,0.4,0],[0,-0.4,0],[0,0,0.35],[0,0,-0.3]];
function camera(t,dt,asp,high,side=0){
const p=me.party.pose(me.party.couples[0],t),k=me.party.couples[0],u=me.party.unit(k,t),s=u.s+u.ds*clamp((t-u.t)/(u.bars*3),0,1),c=[(p.lark.x+p.robin.x)/2,(p.lark.y+p.robin.y)/2],W=room.walls,slow=v=>(cam.set?1-Math.exp(-dt*v):1),tall=asp<0.8,tan=tall?0.62:0.55;
if(!cam.set){cam.c=[...c];cam.s=s;cam.k=1;cam.was=null;cam.near=1;cam.over=0;cam.way=0;cam.dz=0;cam.di=1;}cam.c[0]+=(c[0]-cam.c[0])*slow(2.6);cam.c[1]+=(c[1]-cam.c[1])*slow(2.6);cam.s+=(s-cam.s)*slow(2);
if(kept.view==='still'||calm.matches){cam.set=true;const e=[W.x0+(W.x1-W.x0)*0.12,W.y0+(W.y1-W.y0)*0.06,clamp(W.z-0.6,2.6,4)],m=[(W.x0+W.x1)/2,mix(W.y0,W.y1,0.6)],far=Math.hypot(m[0]-e[0],m[1]-e[1]);return{eye:e,at:[m[0],m[1],1-far*tan*high*0.9],tan:tan*1.15};}
const phrase=Math.floor((t-(me.read?me.read.start:0))/24),want=kept.view==='auto'?ROUND[((phrase%ROUND.length)+ROUND.length)%ROUND.length]:kept.view in SHOTS?kept.view:'middle';if(want!==cam.shot){cam.was=cam.now||null;cam.shot=want;cam.k=0;}cam.k=Math.min(1,cam.k+dt/5);
cam.near+=((/twirl|spins|goes|dip|sweetheart/.test(u.fig)?0.88:1)-cam.near)*slow(1.4);const S=SHOTS[want],e1=ease(cam.k),shot=e=>{if(!cam.was)return S;const a=cam.was,r0=Math.hypot(a.back,a.in),r1=Math.hypot(S.back,S.in),g=mix(Math.atan2(a.in,a.back),Math.atan2(S.in,S.back),e),d=mix(r0,r1,e);return{back:d*Math.cos(g),in:d*Math.sin(g),up:mix(a.up,S.up,e)};};cam.now=shot(e1);
const z=cam.near*(tall?1.18:1),deep=Math.min(k.way.X,k.way.Y)*1.15,least=tall?5.2:4.3;
const place=(s1,c1,di,now=cam.now)=>{const q=k.way.at(s1-now.back*z),inn=Math.min(now.in*z*di,deep),e=[q[0]-Math.sin(q[2])*inn,q[1]+Math.cos(q[2])*inn],X=e[0]-c1[0],Y=e[1]-c1[1],d=Math.hypot(X,Y)||1;if(d<least){e[0]=c1[0]+X/d*least;e[1]=c1[1]+Y/d*least;}return[clamp(e[0],W.x0+0.5,W.x1-0.5),clamp(e[1],W.y0+0.5,W.y1-0.5)];};
if(room.air){
const pace=u.ds/(u.bars*3)*me.bps,over=1.25*cam.over,when=[0,0.7,1.5].map(v=>{const s1=cam.s+pace*v;return[s1,v?k.way.at(s1):cam.c,v?shot(ease(Math.min(1,cam.k+v/5))):cam.now];});let best=1e9,pick=0,here=0;
WAYS.forEach(([dz,di],i)=>{let cost=Math.abs(dz)*0.7+Math.abs(di-1)*0.9-(i===cam.way?0.5:0);for(const[s1,c1,now]of when){const e=place(s1,c1,di,now),h=Math.min(now.up+dz+over*(1-0.7*clamp(-dz/0.4,0,1)),W.z-0.4),X=c1[0]-e[0],Y=c1[1]-e[1],far=Math.hypot(X,Y)||1;for(const[a,b,g]of NEAR)if(room.air(e[0]+a,e[1]+b,h+g))cost+=1.4;for(let d=0.6;d<far-0.9;d+=0.3)if(room.air(e[0]+X*d/far,e[1]+Y*d/far,h+(1.2-h)*d/far))cost+=0.35+1.1*(1-d/far);}if(cost<best){best=cost;pick=i;}});
{const e=place(cam.s,cam.c,cam.di),h=Math.min(cam.now.up+cam.dz+over,W.z-0.4);for(const[a,b,g]of NEAR)here+=room.air(e[0]+a,e[1]+b,h+g);}
const rate=here?4.5:1.7;cam.way=pick;cam.dz+=(WAYS[pick][0]-cam.dz)*slow(rate);cam.di+=(WAYS[pick][1]-cam.di)*slow(rate);
}
const eye=place(cam.s,cam.c,cam.di);if(cam.set){const X=eye[0]-cam.e[0],Y=eye[1]-cam.e[1],d=Math.hypot(X,Y),most=2.6*dt;if(d>most){eye[0]=cam.e[0]+X/d*most;eye[1]=cam.e[1]+Y/d*most;}}cam.e=[eye[0],eye[1]];
let over=0;const X=cam.c[0]-eye[0],Y=cam.c[1]-eye[1],far=Math.hypot(X,Y)||1;for(const o of me.party.couples.slice(1)){const v=me.party.unit(o,t),[x,y]=o.way.at(v.s+v.ds*clamp((t-v.t)/(v.bars*3),0,1)),along=((x-eye[0])*X+(y-eye[1])*Y)/far,off=Math.abs((x-eye[0])*Y-(y-eye[1])*X)/far;if(along>-0.8&&along<far-0.6)over=Math.max(over,1-ease((off-0.7)/1.3));}
cam.over+=(over-cam.over)*slow(1.7);cam.set=true;eye.push(Math.min(cam.now.up+cam.dz+1.25*cam.over*(1-0.7*clamp(-cam.dz/0.4,0,1)),W.z-0.4));const w=k.way.at(cam.s)[2];
return{eye,at:[cam.c[0]+Math.cos(w)*0.4,cam.c[1]+Math.sin(w)*0.4,1-Math.hypot(far,eye[2]-1)*tan*high].map((v,i)=>v+(side&&i<2?side*tan*asp*[-Y,X][i]:0)),tan};
}
const FD='"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif',FB='"Instrument Sans", system-ui, sans-serif',floats=[],big={text:'',small:'',t:-9},rgba=(c,a)=>`rgba(${rgb(c).join(',')},${a})`,GOLD='#ffcf5a';
const shout=(text,small='',gold=false)=>{Object.assign(big,{text,small,gold,t:performance.now()/1000});};
function track(w,h){const phone=w<640,wide=phone?Math.min(w*0.94,420):Math.min(460,w*0.42),y0=h-(phone?Math.max(118,h*0.17):Math.max(82,h*0.13)),y1=h*(phone?0.5:0.585),K=1.7,end=1/(1+K);return{phone,wide,y0,y1,at:(x,z)=>{const s=1/(1+K*z),u=(1-s)/(1-end);return[w/2+x*wide/2*mix(1,s,0.9),y0-(y0-y1)*u,mix(1,s,0.9)];}};}
const LANES={L:-0.62,H:0,R:0.62,A:0};
function shoe(g,x,y,r,side,fill,line){
g.save();g.translate(x,y);g.rotate(side*0.12);g.scale(r*(side<0?1:-1),r);const p=new Path2D('M-.12 -.98C.3 -1.02 .5 -.62 .46 -.2 .43 .08 .3 .2 .28 .38L-.3 .38C-.34 .16 -.52 -.02 -.52 -.36 -.52 -.72 -.4 -.95 -.12 -.98Z M-.27 .52L.27 .52C.32 .86 .2 1.02 0 1.02 -.2 1.02 -.32 .86 -.27 .52Z');if(fill){g.fillStyle=fill;g.fill(p);}if(line){g.strokeStyle=line;g.lineWidth=2.2/r;g.stroke(p);}g.restore();
}
function hand(g,x,y,r,fill,line){
g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*0.86,y-r*0.1);g.lineTo(x+r*0.4,y-r*0.1);g.lineTo(x+r*0.4,y+r*0.72);g.lineTo(x-r*0.4,y+r*0.72);g.lineTo(x-r*0.4,y-r*0.1);g.lineTo(x-r*0.86,y-r*0.1);g.closePath();g.lineJoin='round';if(fill){g.fillStyle=fill;g.fill();}if(line){g.strokeStyle=line;g.lineWidth=2.2;g.stroke();}
}
function hud(g,w,h,t){
const G=me.g,T=track(w,h),mineC=tokens[kept.role]||'#f08d72',any=Waltz.LEVELS[me.level].feet==='any',ahead=Waltz.LEVELS[me.level].ahead,now=performance.now()/1000,dark='rgba(12,16,20,';
{const a=T.at(-1,-0.3),b=T.at(1,-0.3),c=T.at(1,1),d=T.at(-1,1),f=g.createLinearGradient(0,T.y1,0,T.y0);f.addColorStop(0,dark+'0)');f.addColorStop(0.25,dark+'.62)');f.addColorStop(1,dark+'.78)');g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fillStyle=f;g.fill();}
const s0=me.read.start,z=n=>(n-t)/ahead;g.lineCap='round';
for(let b=Math.ceil(t-0.4);b<t+ahead;b++){const one=((b-s0)%3+3)%3,u=z(b);if(u<-0.08||u>1)continue;const p=T.at(-0.97,u),q=T.at(0.97,u),fade=Math.min(1,(1-u)*4);g.strokeStyle=`rgba(255,255,255,${(one?0.13:0.42)*fade})`;g.lineWidth=one?1:2.4*p[2];g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();g.fillStyle=`rgba(255,255,255,${(one?0.5:0.95)*fade})`;g.font=`${one?500:700} ${(one?13:19)*p[2]}px ${FD}`;g.textAlign='right';g.textBaseline='middle';g.fillText(String(one+1),p[0]-7,p[1]);}
const beatNow=Math.max(0,1-((t%1)+1)%1*2.2),R=(T.phone?27:25),press=L=>G&&G.down[L];
if(any){const p=T.at(0,0),on=press('A')||press('L')||press('R')||press('H');g.strokeStyle=on?mineC:`rgba(255,255,255,${0.7+0.3*beatNow})`;g.lineWidth=3;g.fillStyle=on?rgba(mineC,0.4):dark+'.5)';pill(g,p[0],p[1],T.wide*0.4,R);g.fill();g.stroke();}
else{for(const[L,side]of[['L',-1],['R',1]]){const p=T.at(LANES[L],0),on=press(L);g.beginPath();g.arc(p[0],p[1],R*1.32,0,TAU);g.fillStyle=on?rgba(mineC,0.42):dark+'.55)';g.fill();g.strokeStyle=on?mineC:`rgba(255,255,255,${0.55+0.35*beatNow})`;g.lineWidth=2.4;g.stroke();shoe(g,p[0],p[1],R*0.86,side,null,`rgba(255,255,255,${on?1:0.6})`);}
const p=T.at(0,0),on=press('H');g.fillStyle=on?rgba(GOLD,0.45):dark+'.55)';g.strokeStyle=on?GOLD:`rgba(255,255,255,${0.45+0.3*beatNow})`;g.lineWidth=2.4;pill(g,p[0],p[1],R*1.5,R);g.fill();g.stroke();hand(g,p[0],p[1],R*0.62,null,`rgba(255,255,255,${on?1:0.5})`);}
if(G){const list=G.notes;let last=list.length-1;while(last>0&&list[last].t>t+ahead)last--;for(let i=last;i>=0&&list[i].t+list[i].len>t-1;i--){const n=list[i],hold=n.len&&n.by;if(n.got&&!hold)continue;const x=LANES[n.lane],u0=hold?0:z(n.t),u=Math.max(-0.1,u0),p=T.at(x,u),fade=Math.min(1,(1-u)*5)*(u0<0?clamp(1+u0*7,0,1):1),col=n.lane==='H'?GOLD:mineC;if(fade<=0||u>1)continue;g.globalAlpha=fade;
if(n.len){const e=clamp(z(n.t+n.len),0,1),k=n.lane==='A'?0.34:n.lane==='H'?0.12:0.13,A=T.at(x-k,u),B1=T.at(x+k,u),C=T.at(x+k,e),D=T.at(x-k,e);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B1[0],B1[1]);g.lineTo(C[0],C[1]);g.lineTo(D[0],D[1]);g.closePath();g.fillStyle=rgba(col,hold?0.8:0.42);g.fill();}
const r=R*p[2]*(n.one?1.02:0.76);
if(n.lane==='A'){pill(g,p[0],p[1],T.wide*0.37*p[2],R*0.72*p[2]);g.fillStyle=col;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.fillStyle=tokens.panel;g.font=`700 ${20*p[2]}px ${FD}`;g.textAlign='center';g.fillText(n.len?'Hold':'One',p[0],p[1]+1);}
else if(n.lane==='H'){pill(g,p[0],p[1],r*1.75,r*1.02);g.fillStyle=GOLD;g.fill();hand(g,p[0],p[1],r*0.72,'#3a2a08');}
else{g.beginPath();g.arc(p[0],p[1],r*1.22,0,TAU);g.fillStyle=n.one?'#fff':rgba(col,1);g.fill();if(n.one){g.strokeStyle=col;g.lineWidth=3.4*p[2];g.stroke();}shoe(g,p[0],p[1],r*0.86,n.lane==='L'?-1:1,n.one?col:tokens.panel);}
if(n.name&&n.fig&&u>0.02){g.fillStyle='#fff';g.font=`600 ${Math.max(11,16*p[2])}px ${FD}`;g.textAlign='left';const q=T.at(1,u);g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=5;g.fillText(Waltz.FIGURES[n.fig].name,q[0]+8,q[1]);g.shadowBlur=0;}g.globalAlpha=1;}}
for(let i=floats.length-1;i>=0;i--){const f=floats[i],age=now-f.t;if(age>0.75){floats.splice(i,1);continue;}const p=T.at(LANES[f.lane],0),k=age/0.75,c=f.kind==='perfect'?GOLD:f.kind==='good'?'#ffffff':f.kind==='ok'?'#c9d2d8':'#ff9d8a';if(/perfect|good|ok/.test(f.kind)&&!calm.matches){g.strokeStyle=c;g.globalAlpha=(1-k)*0.9;g.lineWidth=4*(1-k)+0.5;g.beginPath();g.arc(p[0],p[1],R*(1.3+1.1*ease(k)),0,TAU);g.stroke();if(f.kind==='perfect')for(let j=0;j<8;j++){const a=j/8*TAU+f.t,r=R*(1.5+2*ease(k));g.fillStyle=c;g.beginPath();g.arc(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r*0.7,3*(1-k),0,TAU);g.fill();}}
g.globalAlpha=1-k*k;if(T.phone||f.lane==='A'||f.lane==='H'){if(f.lane!=='H'||f.kind!=='perfect')text(g,f.text,p[0],p[1]-R*1.75-16*ease(k),15,c,700);}else{const side=f.lane==='L'?-1:1;text(g,f.text,p[0]+side*(R*1.6+14),p[1]-10*ease(k),16,c,700,side<0?'right':'left');}g.globalAlpha=1;}
if(!G)return;
{const x=w/2-Math.min(150,w*0.36),W=2*(w/2-x),y=T.y0+R*1.32+(T.phone?34:28),k=G.tier(),Ts=Waltz.TIERS;g.lineCap='butt';Ts.forEach((s,i)=>{const a=s.at,b=Ts[i+1]?Ts[i+1].at:1,x0=x+W*a+(i?2:0),x1=x+W*b;g.fillStyle='rgba(12,16,20,.6)';bar1(g,x0,y,x1-x0,7);const u=clamp((G.flow-a)/(b-a),0,1);if(u>0){g.fillStyle=i===3?GOLD:mineC;bar1(g,x0,y,(x1-x0)*u,7);}});text(g,Ts[k].name,w/2,y-13,T.phone?15:16,k===3?GOLD:'#fff',700);}
{const x=T.phone?18:Math.max(18,w/2-T.wide/2-150),y=T.phone?92:T.y0-60;g.textAlign='left';if(G.combo>3){const pop=1+0.16*Math.max(0,1-(now-(me.hitAt||0))*7);text(g,String(G.combo),x,y,(T.phone?30:44)*pop,'#fff',700,'left');text(g,'in a row',x,y+(T.phone?22:32),13,'rgba(255,255,255,.85)',500,'left');}
const X=T.phone?w-18:Math.min(w-18,w/2+T.wide/2+150);text(g,G.score.toLocaleString('en'),X,y,T.phone?24:32,'#fff',700,'right');if(G.times()>1)text(g,`× ${G.times()}`,X,y+(T.phone?22:30),T.phone?16:19,GOLD,700,'right');}
if(three&&three.on&&three.VP&&(me.mode==='count'||kept.view==='still'||calm.matches)){const q=me.party.pose(me.party.couples[0],t)[kept.role],V=three.VP,z=1.98,c=[0,1,3].map(k=>V[k]*q.x+V[4+k]*q.y+V[8+k]*z+V[12+k]);if(c[2]>0.5){const X=clamp((c[0]/c[2]+1)/2*w,24,w-24),Y=clamp((1-c[1]/c[2])/2*h,40,h);text(g,'You',X,Y-15,T.phone?15:17,'#fff',700);g.fillStyle=mineC;g.beginPath();g.moveTo(X-7,Y-4);g.lineTo(X+7,Y-4);g.lineTo(X,Y+5);g.closePath();g.fill();}}
const age=now-big.t;if(age<1.9&&big.text){const a=Math.min(1,age*7,(1.9-age)*2.5),y=h*(T.phone?0.2:0.14);g.globalAlpha=a;text(g,big.text,w/2,y,(T.phone?30:44)*(calm.matches?1:1+0.12*Math.max(0,1-age*6)),big.gold?GOLD:'#fff',700);if(big.small)text(g,big.small,w/2,y+(T.phone?26:36),T.phone?15:18,'#fff',500);g.globalAlpha=1;}
if(me.mode==='count'){const b=Math.floor(t+1e-6),n=((b-s0)%3+3)%3;if(b>=me.from&&t<me.go){const k=t-b;g.globalAlpha=clamp(1.5-k*1.3,0,1);text(g,String(n+1),w/2,mix(T.y0,T.y1,0.52),(n?60:84)*(calm.matches?1:1+0.15*(1-ease(k*3))),n?'#fff':GOLD,700);g.globalAlpha=1;}}
if(G.walk){const s=[...G.walk].reverse().find(q=>t>=q.t-4);if(s)lines(g,s.say,w/2,h*(T.phone?0.21:0.12),T.phone?17:21,Math.min(w-40,820));}
}
function pill(g,x,y,rx,ry){g.beginPath();const r=Math.min(rx,ry);g.moveTo(x-rx+r,y-ry);g.lineTo(x+rx-r,y-ry);g.arc(x+rx-r,y,r,-Math.PI/2,Math.PI/2);g.lineTo(x-rx+r,y+ry);g.arc(x-rx+r,y,r,Math.PI/2,Math.PI*1.5);g.closePath();}
function bar1(g,x,y,w,h){g.beginPath();g.rect(x,y,Math.max(0,w),h);g.fill();}
function text(g,s,x,y,size,col,weight=600,align='center'){g.font=`${weight} ${size}px ${FD}`;g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='rgba(8,12,16,.72)';g.lineWidth=Math.max(2.5,size*0.14);g.strokeText(s,x,y);g.fillStyle=col;g.fillText(s,x,y);}
function lines(g,s,x,y,size,wide){g.font=`600 ${size}px ${FD}`;const out=[''];for(const k of s.split(' ')){const q=out[out.length-1];if(q&&g.measureText(q+' '+k).width>wide)out.push(k);else out[out.length-1]=q?q+' '+k:k;}out.forEach((q,i)=>text(g,q,x,y+i*size*1.35,size,'#fff',600));}
function glow(g,w,h,t){
const k=me.g?me.g.flow:0.3,f=g.createRadialGradient(w/2,h*0.42,Math.min(w,h)*0.35,w/2,h*0.45,Math.hypot(w,h)*0.6);f.addColorStop(0,'rgba(255,190,90,0)');f.addColorStop(1,`rgba(60,24,10,${0.16+0.26*k})`);g.fillStyle=f;g.fillRect(0,0,w,h);
const n=Math.round(clamp((k-0.8)*5,0,1)*34);if(!n||calm.matches||!three||!three.VP)return;const V=three.VP,W=room.walls;for(let i=0;i<n;i++){const r=Waltz.dice(i*77+5),x=mix(W.x0+1,W.x1-1,r()),y=mix(W.y0+1,W.y1-1,r()),z0=1.6+r()*Math.min(3,W.z-2),p=[x+0.3*Math.sin(t*0.3+i),y+0.3*Math.cos(t*0.26+i*2),z0+0.2*Math.sin(t*0.5+i*3)],c=[0,1,3].map(q=>V[q]*p[0]+V[4+q]*p[1]+V[8+q]*p[2]+V[12+q]);if(c[2]<1)continue;const X=(c[0]/c[2]+1)/2*w,Y=(1-c[1]/c[2])/2*h,s=clamp(26/c[2],1.5,7)*(0.7+0.3*Math.sin(t*2+i));g.globalAlpha=0.5;g.fillStyle='#ffd98a';g.beginPath();g.arc(X,Y,s,0,TAU);g.fill();g.globalAlpha=0.95;g.fillStyle='#fff6dc';g.beginPath();g.arc(X,Y,s*0.42,0,TAU);g.fill();g.globalAlpha=1;}
}
function flat(g,w,h,t){const W=room.walls,k=Math.min(w/(W.x1-W.x0+1),h/(W.y1-W.y0+1)),X=x=>w/2+(x-(W.x0+W.x1)/2)*k,Y=y=>h/2-(y-(W.y0+W.y1)/2)*k;g.fillStyle=tokens.floor;g.fillRect(0,0,w,h);g.strokeStyle=tokens.rule;g.lineWidth=2;g.strokeRect(X(W.x0),Y(W.y1),(W.x1-W.x0)*k,(W.y1-W.y0)*k);me.party.couples.forEach((c,i)=>{const p=me.party.pose(c,t);for(const r of['lark','robin']){const q=p[r];g.fillStyle=tokens[r];g.globalAlpha=i?0.5:1;g.beginPath();g.arc(X(q.x),Y(q.y),0.24*k,0,TAU);g.fill();g.strokeStyle=tokens.ink;g.beginPath();g.moveTo(X(q.x),Y(q.y));g.lineTo(X(q.x+0.36*Math.cos(q.a)),Y(q.y+0.36*Math.sin(q.a)));g.stroke();}});g.globalAlpha=1;}
function plan(t){
const p=me.party,g=me.g;for(let guard=0;p.until<t+3.1&&guard<40;guard++){
if(!g||!/count|play|pause|load/.test(me.mode)){p.plan({fig:['turn','sail','twirl','turn','promenade','sail','goes'][((Math.floor(p.until/6)%7)+7)%7]});continue;}
const u=g.units.find(q=>Math.abs(q.t-p.until)<0.01);if(!u){if(p.until>=me.read.end-0.01)break;p.plan({fig:'box'});continue;}
const own=g.notes.filter(n=>/[LR]/.test(n.lane)&&n.t>=u.t-0.01&&n.t<u.t+u.bars*3-0.01),flip=kept.role==='robin',steps=own.length>1||u.fig==='dip'&&own.length?own.map(n=>[n.t,n.len,flip?(n.lane==='L'?'R':'L'):n.lane]):undefined;
p.plan({fig:u.fig||(u.bars<2?'travel':Waltz.TIERS[g.tier()].id),bars:u.bars,steps,big:1+0.12*g.flow});
}
}
function told(){
const g=me.g,now=performance.now()/1000;for(const e of g.log.splice(0)){
if(Waltz.GOT[e.kind]){const late=e.off>0;floats.push({kind:e.kind,lane:e.n.lane,t:now,text:e.kind==='ok'?(late?'A little late':'A little early'):Waltz.GOT[e.kind].name});if(e.kind!=='miss'){me.hitAt=now;if(e.n.lane!=='H')print(e.n);}sound.tap(e.kind,e.n.lane);}
else if(e.kind==='stray')sound.tap('stray','L');
else if(g.walk)continue;
else if(e.kind==='up')shout(Waltz.TIERS[e.tier].name,['','Off you go, round the hall','And now you turn as you go','The whole band is with you'][e.tier],e.tier===3);
else if(e.kind==='run')shout(`${e.n} in a row`);
else if(e.kind==='figure'&&e.well)shout(Waltz.FIGURES[e.fig].name,`+${e.pts.toLocaleString('en')}${e.fresh?', a new figure':''}`,e.q>0.9);
}
if(!me.moved&&me.mode==='play'&&g.late.length+g.wild.length>=12){const d=g.drift(14);if(d&&Math.abs(d.by)>0.065&&d.spread<0.075){me.moved=d.by;kept.delay=clamp(kept.delay+d.by,-0.3,0.5);keep();g.late.length=g.wild.length=0;shout('There','The beat has moved to meet your steps');}}
sound.play(g.walk?3:g.tier());showNext();
}
function showNext(){const g=me.g,s=g&&me.mode!=='pause'&&g.next(me.beat),b=$('wzNext'),key=s?s.i+s.fig:'';if(b.dataset.k===key)return;b.dataset.k=key;b.hidden=!s;if(s){$('wzNextName').textContent=Waltz.FIGURES[s.fig].name;b.title=roleWords(Waltz.FIGURES[s.fig].say);}}
async function start(o={}){
const id=tuneOf(kept.tune)?kept.tune:pieces()[0].id,v=o.walk?'southwind':id,tune=songFor(v,kept.band);if(!tune)return;
quiet();el.dataset.mode=me.mode='load';me.walk=!!o.walk;me.tune=tune;me.id=v;me.level=o.walk?'medium':kept.level;me.bps=tune.song.bpm/60*(o.walk?0.78:kept.speed*(Waltz.LEVELS[me.level].speed||1));me.read=Waltz.read(tune.song,tune.start,B);if(o.walk)me.read={...me.read,bars:Math.min(48,me.read.bars),end:tune.start+3*Math.min(48,me.read.bars)};
const seed=o.walk?1:Math.floor(Math.random()*1e6),opt={role:kept.role,bpm:me.bps*60};me.g=o.walk?Waltz.walk(me.read,opt):Waltz.play(me.read,Waltz.plan(me.read,me.level,seed),opt);
await sound.wake();if(sound.ac){await Band.ready(sound.ac,tune.song);await Band.ready(sound.ac,{tracks:[{inst:'drums',notes:[36,37,39,76,77,81].map(m=>({m}))}]});if(me.mode!=='load')return;sound.chans=tune.song.tracks.map(t=>Band.channel(sound.desk,t.inst,0,t.pan));}
me.from=tune.start-6;me.go=tune.start;gather(me.from,seed);plan(me.from);floats.length=0;big.t=-9;me.moved=0;$('wzName').textContent=o.walk?tune.name:`${tune.name} · ${Waltz.LEVELS[me.level].name}`;el.dataset.mode=me.mode='count';sound.begin(me.from-0.2);show();says('Get ready.');$('wzPlay').focus({preventScroll:true});
}
function pause(on=true){
if(on){if(!/count|play/.test(me.mode))return;me.held=me.beat;el.dataset.mode=me.mode='pause';clearInterval(sound.timer);for(const c of sound.chans)c.stop();for(const k in me.g.down)if(me.g.down[k])me.g.release(k,me.beat);show();$('wzOn').focus();return;}
if(me.mode!=='pause')return;const s=me.read.start,bar=s+Math.floor((me.held-s)/3)*3;me.from=bar-3;me.go=Math.max(bar,Math.min(me.held,bar+3));el.dataset.mode=me.mode='count';sound.wake().then(()=>{sound.begin(me.from);show();$('wzPlay').focus({preventScroll:true});});
}
function done(){
const g=me.g,r=me.last=g.result(),key=`${me.id} ${me.level}`,was=kept.best[key]||{score:0,stars:0},record=!me.walk&&r.score>was.score;me.record=record&&was.score>0;if(me.walk)kept.walked=true;else kept.best[key]={score:Math.max(was.score,r.score),stars:Math.max(was.stars,r.stars)};const all=Object.keys(kept.best);if(all.length>300)delete kept.best[all[0]];keep();
el.dataset.mode=me.mode='done';clearInterval(sound.timer);if(r.share>0.3)sound.clap();results(r);show();$('wzAgain').focus({preventScroll:true});
}
function quiet(){sound.stop();me.g=null;floats.length=0;big.t=-9;}
function rest(){quiet();if(room&&room.id!==kept.hall&&(!HALLS[kept.hall]||HALLS[kept.hall].build))enter(kept.hall);el.dataset.mode=me.mode='setup';me.read=null;me.bps=1.75;me.t0=performance.now();gather(0,11);plan(0);setup();show();}
let raf=0,last=0;
function frame(now){
if(!me.on){raf=0;return;}raf=requestAnimationFrame(frame);guarded('the waltz',()=>step(now));
}
function step(now){
const dt=Math.min(0.1,(now-last)/1000);last=now;if(me.mode==='load')return;const playing=/count|play/.test(me.mode);
if(playing){sound.follow();if(!sound.ac&&sound.timer)sound.more();me.beat=sound.beat();if(me.mode==='count'&&me.beat>=me.go-0.6){el.dataset.mode=me.mode='play';}if(me.beat>me.go-1.5||me.mode==='play')me.g.tick(me.beat);told();if(me.beat>me.read.end+1.5){done();return;}}
else if(me.mode==='pause')me.beat=me.held;else if(me.mode==='done')me.beat=Math.min(me.beat+dt*me.bps,me.read.end+30);else me.beat=(now-me.t0)/1000*me.bps;
if(me.mode==='tap')tapping(now);picture(dt);
}
const stand={key:'',tune:null};
function stageBand(t){
if(!me.tune&&stand.key!==kept.tune+kept.band){stand.key=kept.tune+kept.band;stand.tune=songFor(tuneOf(kept.tune)?kept.tune:pieces()[0].id,kept.band);}const tune=me.tune||stand.tune;if(!tune)return null;
const live=/count|play|pause/.test(me.mode)&&me.g,level=live&&!me.walk?me.g.tier():9;return{song:tune.song,band:tune.band,at:live?t:-9,silent:tune.layers.flatMap((l,i)=>(l>level?[i]:[]))};
}
function picture(dt){
const t=me.beat;plan(t);const r=el.getBoundingClientRect(),w=Math.max(2,r.width),h=Math.max(2,r.height),dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(w*dpr),H=Math.round(h*dpr);if(ink.width!==W||ink.height!==H){ink.width=W;ink.height=H;}
const game=/count|play|pause/.test(me.mode),g=ink.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
if(three&&three.on)three.draw(room.c,t,{people:people(t),place:camera(t,dt,w/h,game?(w<640?0.27:0.17):w<640?0.42:me.mode==='setup'?-0.3:0,me.mode==='setup'&&w>640?440/w:0),hall:room.id,night:settings.hallNight,bounds:room.c.bounds,paint:paint(t),names:false,band:stageBand(t)});else flat(g,w,h,t);
glow(g,w,h,t);if(game)hud(g,w,h,t);if(game)$('wzBar').style.transform=`scaleX(${clamp((t-me.read.start)/(me.read.end-me.read.start),0,1).toFixed(4)})`;
}
me.picture=picture;me.step=step;me.track=track;me.plan=plan;me.camera=camera;
const KEYS={KeyF:'L',KeyD:'L',KeyS:'L',KeyA:'L',ArrowLeft:'L',KeyJ:'R',KeyK:'R',KeyL:'R',ArrowRight:'R',Space:'H',ArrowUp:'H',KeyG:'H',KeyH:'H'},fingers=new Map();
const when=e=>sound.beat(e&&e.timeStamp>1e3&&Math.abs(performance.now()-e.timeStamp)<400?e.timeStamp:undefined);
const down=(lane,e)=>{if(me.mode==='tap'){tapped(e);return;}if(!/count|play/.test(me.mode))return;const t=when(e);if(t<me.go-1.2)return;me.g.press(lane,t);told();},up=(lane,e)=>{if(me.g&&/count|play/.test(me.mode))me.g.release(lane,when(e));};
const another=()=>{if(me.g&&/count|play/.test(me.mode)&&me.g.other(me.beat))showNext();};
addEventListener('keydown',e=>{
if(!me.on)return;const typing=/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&e.target.type!=='radio'&&e.target.type!=='checkbox',live=/count|play|tap/.test(me.mode);
if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(/count|play/.test(me.mode))pause();else if(me.mode==='pause')pause(false);else if(/tap|done/.test(me.mode))rest();else close();return;}
e.stopImmediatePropagation();
if(!live||typing||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='KeyP'&&me.mode!=='tap'){e.preventDefault();pause();return;}if(e.code==='ArrowDown'||e.code==='KeyN'){e.preventDefault();if(!e.repeat)another();return;}
const lane=KEYS[e.code];if(!lane||(e.target.closest&&e.target.closest('button')&&e.target.id!=='wzPlay'&&e.code==='Space'&&me.mode==='tap'))return;e.preventDefault();if(!e.repeat)down(lane,e);
},true);
addEventListener('keyup',e=>{if(!me.on)return;const lane=KEYS[e.code];if(lane&&/count|play/.test(me.mode)){e.preventDefault();up(lane,e);}},true);
const laneAt=x=>{const w=el.clientWidth||innerWidth;return x<w*0.38?'L':x>w*0.62?'R':'H';};
$('wzPlay').addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();const lane=laneAt(e.clientX);fingers.set(e.pointerId,lane);down(lane,e);});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{const lane=fingers.get(e.pointerId);if(!lane)return;fingers.delete(e.pointerId);if(![...fingers.values()].includes(lane))up(lane,e);});
$('wzPlay').addEventListener('contextmenu',e=>e.preventDefault());
const tap={hits:[],next:0,t0:0};
async function tapStart(){quiet();await sound.wake();el.dataset.mode=me.mode='tap';me.read={start:0,end:1e9,bars:1e6};tap.hits=[];tap.next=0;tap.t0=sound.now()+0.6;$('wzTapSays').textContent=sound.ac?'Tap along with the clicks: any key, or anywhere on the screen.':'There’s no sound here to be late.';show();$('wzPlay').focus({preventScroll:true});}
function tapping(){sound.follow();if(!sound.ac)return;const each=0.5;while(tap.next<40&&tap.t0+tap.next*each<sound.now()+0.3){Band.note(sound.taps,tap.next%3?77:76,tap.t0+tap.next*each,0.1,tap.next%3?84:112);tap.next++;}if(tap.next>=40&&sound.now()>tap.t0+41*each)tapDone();}
function tapped(e){const lat=sound.lag()-kept.delay,p=e&&Math.abs(performance.now()-e.timeStamp)<400?e.timeStamp:performance.now(),t=sound.now(p)-lat-tap.t0,k=Math.round(t/0.5),off=t-k*0.5;if(k<1)return;tap.hits.push(off);$('wzTapSays').textContent=`${tap.hits.length} of 16`;if(tap.hits.length>=16)tapDone();}
function tapDone(){const l=tap.hits.slice(3).sort((a,b)=>a-b);if(l.length>5){const m=l[l.length>>1];kept.delay=Math.round(clamp(m,-0.3,0.5)*1000)/1000;keep();}rest();$('wzMore').open=true;$('wzDelaySays').textContent=l.length>5?`Set from your taps: ${ms(kept.delay)}.`:'Not enough taps to tell. Nothing was changed.';}
const ms=s=>`${Math.abs(s).toFixed(2)} seconds ${s<0?'early':'late'}`;
const says=t=>{$('wzSays').textContent=t;},dusk=()=>{const h=HALLS[kept.hall];$('wzNightRow').hidden=!(h&&h.night);$('wzNight').checked=settings.hallNight;};
function show(){$('wzSetup').hidden=$('wzTitle').hidden=me.mode!=='setup';$('wzPaused').hidden=me.mode!=='pause';$('wzDone').hidden=me.mode!=='done';$('wzTap').hidden=me.mode!=='tap';const game=/count|play|pause/.test(me.mode);$('wzTop').hidden=!game;$('wzPlay').hidden=!/count|play|tap/.test(me.mode);if(!game){$('wzNext').hidden=true;$('wzNext').dataset.k='';}}
const stars=n=>'★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n);
function setup(){
const sel=$('wzTune'),group=(label,list)=>{const o=document.createElement('optgroup');o.label=label;o.append(...list.map(([v,n])=>{const b=kept.best[`${v} ${kept.level}`];return new Option(n+(b?`  ${stars(b.stars)}`:''),v);}));return o;},own=mine();
sel.replaceChildren(...(own.length?[group('Your waltzes',own.map(s=>['song:'+s.id,s.name]))]:[]),group('Ready to waltz to',pieces().map(t=>[t.id,t.name])));if(!tuneOf(kept.tune))kept.tune=pieces()[0].id;sel.value=kept.tune;
const h=$('wzHall');h.replaceChildren(...[...$('hall').options].map(o=>new Option(o.textContent,o.value)));if(![...h.options].some(o=>o.value===kept.hall))kept.hall=settings.hall;h.value=kept.hall;dusk();
const b=$('wzBand');b.replaceChildren(new Option('The one that suits the tune',''),...[...$('band').children].map(c=>c.cloneNode(true)));b.value=kept.band;if(b.selectedIndex<0)b.value=kept.band='';
for(const r of document.querySelectorAll('input[name="wzLevel"]'))r.checked=r.value===kept.level;for(const r of $('wzRole').children){r.textContent=role(r.dataset.v);r.setAttribute('aria-pressed',String(r.dataset.v===kept.role));}
$('wzSpeed').value=String(kept.speed);$('wzView3').value=kept.view;$('wzCrowd').value=String(kept.crowd);$('wzTaps').checked=kept.taps;$('wzDelay').value=Math.round(kept.delay*1000);about();
}
function about(){
const t=tuneOf(kept.tune),b=kept.best[`${kept.tune} ${kept.level}`],s=t&&t.tracks,song=songFor(kept.tune,kept.band),secs=song?Math.round(Score.beatsOf(song.song)/song.song.bpm*60/kept.speed/(Waltz.LEVELS[kept.level].speed||1)):0;$('wzLevelSays').textContent=Waltz.LEVELS[kept.level].about;$('wzAbout').textContent=song?`${song.about} ${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}.${s&&Waltz.stepsTrack(t)&&kept.level!=='easy'?' The steps are the ones written in it.':''}${b?` Your best: ${b.score.toLocaleString('en')}.`:''}`:'';
$('wzBand').disabled=!!s;$('wzEdit').textContent=s?'Open it in Music':'Change this tune';$('wzStart').textContent=kept.walked||Object.keys(kept.best).length?'Waltz':'Start waltzing';$('wzDelaySays').textContent=kept.delay?`Now: ${ms(kept.delay)}.`:'';
const you=typeof folks!=='undefined'&&folks.primary&&folks.primary();$('wzWho').textContent=you?`You’re ${you.name}${folks.partner()?`, waltzing with ${folks.partner().name}`:''}.`:'';$('wzLook').hidden=!!you;
}
function results(r){
const n=r.steps,inTime=r.got.perfect+r.got.good,late=r.late;$('wzDoneLevel').textContent=me.walk?'':`${me.tune.name} · ${Waltz.LEVELS[me.level].name}`;$('wzDoneTitle').textContent=me.walk?'That’s the walk-through':['A brave start','You found the beat','A good waltz','A lovely waltz','You floated'][r.stars-1];
$('wzStars').textContent=stars(r.stars);$('wzStars').setAttribute('aria-label',`${plural(r.stars,'star')} out of 5`);$('wzScore').textContent=r.score.toLocaleString('en');$('wzRecord').hidden=!me.record;
$('wzFacts').replaceChildren(...[['In time',`${Math.round(inTime/n*100)}%`],['Best run',plural(r.best,'step')],['Round the hall',`${(me.party.couples[0].s/me.party.couples[0].way.long).toFixed(1)} times`]].map(([k,v])=>{const d=document.createElement('div'),a=document.createElement('b'),c=document.createElement('span');a.textContent=v;c.textContent=k;d.append(a,c);return d;}));
const by=new Map();for(const d of r.danced){const o=by.get(d.fig)||{n:0,q:0};o.n++;o.q+=d.q;by.set(d.fig,o);}$('wzFigures').replaceChildren(...[...by].map(([k,o])=>{const li=document.createElement('li');li.textContent=`${roleWords(Waltz.FIGURES[k].name)}${o.n>1?` × ${o.n}`:''}`;const s=document.createElement('small');s.textContent=o.q/o.n>0.9?'beautifully':o.q/o.n>0.7?'well':o.q/o.n>0.45?'nearly':'next time';li.append(' ',s);return li;}));
const off=Math.abs(late)>0.022&&inTime+r.got.ok>12;$('wzLateBox').hidden=!off&&!me.moved;if(me.moved)$('wzLate').textContent=`Your steps were ${ms(me.moved)} at first, so the beat moved to meet them, and it’s kept that way. “Music, camera and timing” has the setting.`;else if(off)$('wzLate').textContent=`You were ${ms(late)} on average. If it felt right to you, the sound may be reaching you late.`;$('wzLateFix').hidden=!!me.moved;$('wzLateFix').dataset.by=late;$('wzKeepSteps').hidden=me.walk;map();
}
function map(){
const cv=$('wzMap'),g=cv.getContext('2d'),W=room.walls,dpr=Math.min(2,window.devicePixelRatio||1),h=190,k=Math.min((h-12)/(W.y1-W.y0),300/(W.x1-W.x0)),w=(W.x1-W.x0)*k+12;cv.width=w*dpr;cv.height=h*dpr;cv.style.width=w+'px';cv.style.height=h+'px';g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=tokens.floor;g.fillRect(0,0,w,h);g.strokeStyle=tokens.rule;g.lineWidth=1.5;g.strokeRect(6,6,w-12,(W.y1-W.y0)*k);const light=rgb(tokens.floor).reduce((a,b)=>a+b)>380;
for(const f of prints){if(f.k<1)continue;const c=f.c===TINT.perfect?(light?'#b87a00':'#ffc740'):tokens.muted;g.fillStyle=c;g.beginPath();g.arc(6+(f.x-W.x0)*k,6+(W.y1-f.y)*k,f.c===TINT.perfect?1.9:1.4,0,TAU);g.fill();}
}
async function keepSteps(){
const g=me.g||me.kept1,t=tuneOf(me.id);if(!g||!t)return;const base=t.tracks?t:tuneSong(t,Object.hasOwn(BANDS,kept.band)?kept.band:t.band||'small');let foot='L';const notes=g.notes.filter(n=>n.lane!=='H'&&/perfect|good|ok/.test(n.got||'')).map(n=>{const f=n.lane==='A'?foot:n.lane;foot=f==='L'?'R':'L';return{t:Math.round(n.t*B),d:Math.max(120,Math.round(n.len*B)),m:f==='L'?36:38,v:n.one?104:80};});
const song=Score.tidy({...base,id:Score.newId(),name:Score.words(`${t.name.slice(0,44)} (my steps)`),tracks:[...base.tracks.filter(q=>!/^\s*steps\s*$/i.test(q.name)).slice(0,Score.MAX.tracks-1),Score.track('drums',{name:'Steps',vol:60,notes})],updated:Date.now()});kept.tune='song:'+song.id;keep();await close();setMode('music');parts.use('music',()=>maker.begin(song,'Your steps are the last part, Steps: the kick drum is your left foot and the snare your right. Move them, add some, and press Waltz to it.'));
}
async function toEditor(fresh){const t=tuneOf(kept.tune);await close();setMode('music');parts.use('music',()=>{if(fresh){document.querySelector('.mustart [data-new="waltzband"]').click();return;}if(t.tracks)maker.edit(t);else maker.edit(maker.fromTune(t,true,kept.band),'Change anything you like. Your version is saved from the first change, and then it’s in Waltz Break! too.');});}
let behind=[];
async function open(o={}){
if(me.on)return;if(dancePlayer.playing)setPlaying(false);for(const d of document.querySelectorAll('dialog[open]'))d.close();await musicBox.ready();if(o.tune){kept.tune=o.tune;keep();}
readTokens();me.on=true;el.hidden=false;document.body.classList.add('waltzing');behind=[...document.body.children].filter(x=>x!==el&&!x.inert&&!/^(SCRIPT|STYLE)$/.test(x.tagName));for(const x of behind)x.inert=true;me.back=document.activeElement;
if(!three){three=new View3D($('wzScene'),{stage:true});three.cv.tabIndex=-1;me.three=three;}if(!three.show(true))three.on=false;if(!Object.hasOwn(HALLS,kept.hall)&&kept.hall!=='plain')kept.hall=settings.hall;enter(kept.hall);rest();last=performance.now();if(!raf)raf=requestAnimationFrame(frame);$('wzStart').focus({preventScroll:true});
}
async function close(){if(!me.on)return;quiet();me.on=false;me.mode='';el.hidden=true;document.body.classList.remove('waltzing');for(const x of behind)x.inert=false;behind=[];if(three)three.show(false);looked.clear();if(me.back&&me.back.isConnected)me.back.focus({preventScroll:true});requestAnimationFrame(()=>{fitFloor();});}
me.open=open;me.close=close;me.start=start;me.pause=pause;me.rest=rest;me.enter=enter;me.gather=gather;me.songFor=songFor;me.clearOf=clearOf;me.pieces=pieces;me.keepSteps=keepSteps;me.tap=tap;me.down=down;me.up=up;me.told=told;
const set=(k,v)=>{kept[k]=v;keep();about();};
$('wzLevels').append(...Object.entries(Waltz.LEVELS).map(([id,L],n)=>{const l=document.createElement('label'),i=document.createElement('input'),d=document.createElement('span'),b=document.createElement('b'),s=document.createElement('small');i.type='radio';i.name='wzLevel';i.value=id;i.onchange=()=>{set('level',id);setup();};b.textContent=L.name;s.className='wzpips';s.setAttribute('aria-hidden','true');for(let k=0;k<4;k++){const p=document.createElement('i');if(k<=n)p.className='on';s.append(p);}d.append(b,s);l.append(i,d);return l;}));
$('wzTune').onchange=e=>set('tune',e.target.value);$('wzHall').onchange=e=>{set('hall',e.target.value);dusk();enter(kept.hall);rest();};$('wzNight').onchange=e=>{settings.set('hallNight',e.target.checked);enter(kept.hall);rest();};$('wzBand').onchange=e=>set('band',e.target.value);$('wzSpeed').onchange=e=>set('speed',+e.target.value);$('wzView3').onchange=e=>set('view',e.target.value);$('wzCrowd').onchange=e=>{set('crowd',+e.target.value);rest();};$('wzTaps').onchange=e=>set('taps',e.target.checked);$('wzDelay').onchange=e=>set('delay',clamp(Math.round(+e.target.value)||0,-300,500)/1000);
for(const b of $('wzRole').children)b.onclick=()=>{set('role',b.dataset.v);gather(0,11);me.t0=performance.now();setup();};
$('wzLook').onclick=()=>{set('look',kept.look%97+1);room.c.dancers.slice(0,2).forEach(d=>{d.num=kept.look;d.look=null;});};
$('wzStart').onclick=()=>start();$('wzWalk').onclick=()=>start({walk:true});$('wzClose').onclick=()=>close();$('wzTapGo').onclick=tapStart;$('wzTapStop').onclick=()=>rest();$('wzEdit').onclick=()=>toEditor(false);$('wzNew').onclick=()=>toEditor(true);
$('wzStop').onclick=()=>pause();$('wzOn').onclick=()=>pause(false);$('wzRestart').onclick=()=>start({walk:me.walk});$('wzQuit').onclick=()=>rest();$('wzNext').onclick=e=>{e.preventDefault();another();};
$('wzAgain').onclick=()=>start({walk:me.walk});$('wzOther').onclick=()=>rest();$('wzKeepSteps').onclick=keepSteps;$('wzLateFix').onclick=()=>{kept.delay=clamp(kept.delay+ +$('wzLateFix').dataset.by,-0.3,0.5);keep();$('wzLate').textContent='Done. The steps wait for the sound now.';$('wzLateFix').hidden=true;};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&me.on)pause();});addEventListener('blur',()=>{if(me.on&&/count|play/.test(me.mode))pause();});
$('waltzOpen').onclick=()=>{$('menu').close();open();};$('muWaltzOpen').onclick=()=>open();
return me;
})();
parts.came('waltz');
