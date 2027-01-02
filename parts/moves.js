parts.check('moves', '1b6afb90');
const moveLab=(()=>{
const ed={move:null,kind:'',def:null,m:null,sig:'',first:'',c:null,bounds:null,i:0,tab:'path',node:null,hand:'R',key:null,step:null,hold:null,t:0,playing:false,undo:[],redo:[],token:null,zoom:1,note:'',saved:'',tool:'move',reach:{0:0,4:4,all:Infinity}[recall('contra.moves.reach')]??2,drawn:null,more:false};
const showing=()=>document.body.classList.contains('mode-moves'),calmly=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,B=()=>ed.move.beats,S=()=>Contra.solveMove(ed.move),me=()=>ed.move.people[ed.i];
const el=(tag,o={},...kids)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(o))if(k in e)e[k]=v;else e.setAttribute(k,v);e.append(...kids.filter(k=>k!=null&&k!==false));return e;};
const btn=(text,onclick,o={})=>el('button',{type:'button',textContent:text,onclick,...o});
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),near=(a,b,e=0.06)=>Math.abs(a-b)<e,plain=x=>String(Math.round(x*100)/100);
const snap=(t,by=+$('mvSnap').value)=>Math.max(0,Math.min(B(),by?Math.round(t/by)*by:Math.round(t*48)/48));
const roleOf=i=>ed.move.people[i].key[0],numOf=i=>ed.move.people[i].key.slice(1);
const nameOf=i=>{const R=roleSet(),w=roleOf(i)==='L'?R[2]:R[3];return ed.move.size===1?'Dancer':ed.move.size===2&&roleOf(0)!==roleOf(1)?w:`${w} ${numOf(i)}`;};
const themOf=i=>(ed.move.size>2?nameOf(i):'the '+nameOf(i).toLowerCase()),Them=i=>(w=>w[0].toUpperCase()+w.slice(1))(themOf(i));
const count=t=>{const n=Math.floor(t+1e-6),f=['','¼','½','¾'][(t-n)*4+0.001|0];return near(t*4,Math.round(t*4),0.03)?n+f:t.toFixed(1);};
const beatName=t=>(t<0.02?'the start':t>B()-0.02?'the end':`beat ${count(t+1)}`);
function twins(m,i){
const n=m.size,by=k=>m.people.findIndex(p=>p.key===k),out=[];
if(n===2)return[{to:1-i,map:j=>1-j,th:Math.PI}];
if(n===4||n===8)for(let q=1;q<n/2;q++){const mod=n/2,half=n===4,map=j=>by(m.people[j].key[0]+((+m.people[j].key.slice(1)-1+q)%mod+1));if(m.people.some((p,j)=>map(j)<0))return[];const a=m.people[i].path[0],b=m.people[map(i)].path[0];out.push({to:map(i),map,th:half?Math.PI:Math.round(wrapA(Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x))/(Math.PI/2))*Math.PI/2});}
return out;
}
const canMatch=m=>[2,4,8].includes(m.size)&&twins(m,0).length>0;
function match(m,i){for(const T of twins(m,i)){const c=Math.cos(T.th),s=Math.sin(T.th),w=m.people[i],was=m.people[T.to].path[0].a,turn=w.path[0].a!=null&&was!=null?Math.round((was-w.path[0].a-T.th)/(2*Math.PI))*2*Math.PI:0;
m.people[T.to]={...structuredClone(w),key:m.people[T.to].key,path:w.path.map(q=>({...q,x:q.x*c-q.y*s,y:q.x*s+q.y*c,...(q.vx!=null?{vx:q.vx*c-q.vy*s,vy:q.vx*s+q.vy*c}:{}),...(q.a!=null?{a:q.a+T.th+turn}:{}),...(typeof q.look==='number'?{look:T.map(q.look)}:{})}))};}}
const holdKey=h=>{const q=h.b!=null&&h.b<h.a&&!/^(back|shoulder)/.test(h.bh)?{...h,a:h.b,ah:h.bh,b:h.a,bh:h.ah}:h;return[q.a,q.ah,q.b,q.bh].join();};
const holdTwins=(m,h)=>(m.sym?twins(m,h.a).map(T=>({...h,a:T.map(h.a),b:h.b==null?null:T.map(h.b)})).filter(q=>holdKey(q)!==holdKey(h)):[]);
function change(f,o={}){const next=structuredClone(ed.move);return f(next)!==false&&become(next,o);}
function become(next,{token=null,who=ed.i,keep=false}={}){
if(!next)return false;if(next.sym&&who!=null){next=structuredClone(next);match(next,who);}let m=Contra.tidyMove(next);if(!m)return false;
if(m.ties){const T=P=>Contra.solveMove(P).people[ed.i].T,t=ed.node!=null?T(m)[ed.node]:null,n=m.people[ed.i].path.length;m=Contra.keepTogether(m);if(t!=null&&m.people[ed.i].path.length!==n)ed.node=T(m).reduce((b,x,k,A)=>(Math.abs(x-t)<Math.abs(A[b]-t)?k:b),0);}
if(!token||token!==ed.token){ed.undo.push(ed.move);if(ed.undo.length>200)ed.undo.shift();}ed.token=token;ed.redo=[];put(m,keep);return true;
}
const tieOf=(i,t=ed.t,m=ed.move)=>(m.ties||[]).find(q=>q.a===i&&t>q.t0-0.02&&t<q.t1+0.02)||null,leadOf=(i,t)=>{for(let k=0;k<8;k++){const q=tieOf(i,t);if(!q)break;i=q.b;}return i;};
const ownNode=(i,n)=>!tieOf(i,S().people[i].T[n]);
function put(m,keep){ed.move=m;ed.c=null;ed.trace=null;ed.dirty=keep?ed.dirty:true;ed.bad=null;const P=me();if(!P)ed.i=0;if(ed.node!=null&&ed.node>=me().path.length)ed.node=null;ed.t=Math.min(ed.t,B());soon();heads();}
const step=by=>{const from=by<0?ed.undo:ed.redo,to=by<0?ed.redo:ed.undo;if(!from.length)return;to.push(ed.move);ed.token=null;ed.key=ed.step=ed.hold=null;put(from.pop());fit();};
let later=null;
const soon=()=>{if(ed.kind==='basic'&&!moveBox.fix(ed.sig))return;clearTimeout(later);later=setTimeout(save,350);};
async function save(){clearTimeout(later);later=null;if(!ed.move)return;const m=ed.move;if(ed.kind==='basic'){if(!moveBox.fix(ed.sig))return;const ok=await moveBox.putFix(ed.sig,ed.def.label,m);ed.saved=ok?'Your version, saved on this device':'Your version, until this page closes';runText();}else{const ok=await moveBox.put(m);ed.saved=ok?'Saved on this device':window.claude?'It isn’t being kept here: share it, or copy it as text':'This browser isn’t keeping it';}if(ed.move===m)heads();list();}
const flush=()=>(later?save():Promise.resolve());
const SMALL=window.matchMedia('(max-width: 640px), (max-height: 480px)'),toTop=()=>scrollTo(0,$('movesPage').getBoundingClientRect().top+scrollY-$('modeSeg').offsetHeight-10);let listAt=0;
const settleIn=()=>{const more=$('mvMore'),snap=$('mvSnap').closest('label');if(SMALL.matches)more.append($('mvOpts'),$('mvMainActs'),snap,$('mvSpeed'));else{document.querySelector('.mvacts').append($('mvMainActs'));document.querySelector('.mvhead').after($('mvOpts'));document.querySelector('#mvMain .lctl').append(snap,$('mvSpeed'));}};
const LOW=window.matchMedia('(max-height: 480px)'),tools=()=>(LOW.matches?$('mvMore').prepend($('mvTools'),$('mvTip')):$('mvFloor').append($('mvTools'),$('mvTip')));
settleIn();SMALL.addEventListener('change',settleIn);tools();LOW.addEventListener('change',tools);
function start(move,kind,o={}){
tipUntil=0;flush();Object.assign(ed,{move,kind,def:null,m:null,sig:'',i:0,node:null,key:null,step:null,hold:null,t:0,undo:[],redo:[],tool:'move',drawn:null,token:null,c:null,trace:null,bad:null,zoom:1,note:'',saved:''},o);ed.first=Contra.packMove(move);fit();ed.dirty=true;heads();mark();reveal();
if(SMALL.matches&&!document.body.classList.contains('at-move'))listAt=scrollY;document.body.classList.add('at-move');if(SMALL.matches&&showing())toTop();play(!calmly());store('contra.moves.last',kind==='mine'?'my:'+move.id:kind==='basic'?'basic:'+ed.def.label:'');
}
const openMine=id=>{const m=moveBox.get(id);if(m)start(m,'mine');};
const upTo=(k,h)=>(HANDS_OVER.has(k.fig)&&h.b!=null?1.8:HOLD_UP[k.fig]||null),ownSteps=k=>/^(balance|balanceRing|balanceWave|set|swing)$/.test(k.fig);
function openBasic(label,m){
const def=POOL.find(d=>d.label===label&&!d.made);if(!def)return;const mods={...def.d,...(m||{})},beats=usualFor(def,mods),pv=previewOf(def,mods,beats);if(!pv)return;
const c=pv.c,last=c.calls[c.calls.length-1],ks=c.calls.filter(q=>q.src===last.src&&q.pass===last.pass&&q.t1>q.t0),k={...ks[0],t1:last.t1,holds:ks.flatMap(q=>q.holds||[])},ids=Contra.tracers(c,k),sig=Contra.sayOf(ks[0]),fix=moveBox.fix(sig);
const move=fix?fix.move:ids&&Contra.traceMove(c,k,ids,{name:sayMove(def,mods).slice(0,40),about:aboutMove(def),height:upTo,feet:ownSteps,from:{label:def.label,m:mods}});
const plainer=m=>{const done=new Set();for(const i of m.people.keys()){if(done.has(i))continue;m=Contra.fewerNodes(m,i,0.05);if(m.sym){const q=structuredClone(m);match(q,i);m=Contra.tidyMove(q);for(const T of twins(m,i))done.add(T.to);}}return m;};
if(!move){ed.note=`${roleWords(def.label)} is for six dancers together, which can’t be changed here yet.`;if(!ed.move)openBasic('Swing');heads();return;}
start(fix?move:plainer(move),'basic',{def,m:mods,sig,saved:fix?'Your version, saved on this device':''});
}
const again=v=>openBasic(ed.def.label,{...ed.m,...v});
function list(){
const q=$('mvSearch').value.trim().toLowerCase(),box=$('mvList'),hit=s=>!q||s.toLowerCase().includes(q),top=box.scrollTop;box.replaceChildren();
const group=(name,rows,empty)=>{if(!rows.length&&!empty)return;box.append(el('h3',{textContent:name}),...(rows.length?rows:[el('p',{className:'hint',textContent:empty})]));};
const row=(def,key,small,onclick)=>{const b=btn('',onclick,{className:`lmove cat${def.cat}`});b.dataset.key=key;b.innerHTML=signOf(def,{...def.d}).svg;b.append(el('span',{},roleWords(def.label),small&&el('small',{textContent:small})));return b;};
const says=m=>`${m.beats} beats, for ${['','one','two','three','four','','','','a square'][m.size]}`;
group('My moves',moveBox.all().filter(m=>hit(m.name)).map(m=>row(madeDef(m),'my:'+m.id,says(m),()=>openMine(m.id))),q?'':'None yet. Make a new one, or open a basic move and save it as your own.');
const theirs=floorDance.written?(floorDance.written.made||[]).filter(m=>!moveBox.get(m.id)&&hit(m.name)):[];group('In the dance on the floor',theirs.map(m=>row(madeDef(m),'theirs:'+m.id,says(m),()=>start(m,'theirs'))));
const changed=new Set(moveBox.fixes().map(f=>f.label));
for(const c of CATEGORIES)if(c.id!==10)group(c.name,POOL.filter(d=>d.cat===c.id&&d.fig&&!d.made&&(hit(roleWords(d.label))||hit(d.label))).sort((a,b)=>a.label.localeCompare(b.label)).map(d=>row(d,'basic:'+d.label,changed.has(d.label)?'your version':'',()=>openBasic(d.label))));
if(!box.children.length)box.append(el('p',{className:'hint',textContent:'No move by that name yet.'}));box.scrollTop=top;mark();
}
const mark=()=>{const k=!ed.move?'':ed.kind==='basic'?'basic:'+ed.def.label:(ed.kind==='theirs'?'theirs:':'my:')+ed.move.id;for(const b of $('mvList').querySelectorAll('.lmove'))b.setAttribute('aria-current',String(b.dataset.key===k));};
const reveal=()=>{const box=$('mvList'),b=box.querySelector('[aria-current="true"]');if(!b)return;const r=b.getBoundingClientRect(),q=box.getBoundingClientRect();if(r.top<q.top||r.bottom>q.bottom)box.scrollTop+=r.top-q.top-q.height/3;};
const inDance=()=>(floorDance.written&&ed.kind!=='basic'?floorDance.written.parts.flatMap(p=>p.calls.filter(k=>k.made&&k.made.id===ed.move.id)):[]);
function heads(){
const m=ed.move,basic=ed.kind==='basic',fix=basic&&moveBox.fix(ed.sig),touched=Contra.packMove(m)!==ed.first,old=inDance().some(k=>Contra.packMove(k.made)!==Contra.packMove(m)),nm=$('mvName');
if(document.activeElement!==nm)nm.value=basic?roleWords(ed.def.label):m.name;nm.readOnly=ed.kind!=='mine';nm.title=basic?'A basic move: save it as your own to give it a name':'';
$('mvSub').classList.toggle('note',!!ed.note);$('mvSub').textContent=ed.note||(basic?`${sayMove(ed.def,ed.m)}. ${ed.saved||(touched?'Changed, not kept yet':'A basic move')}`:ed.kind==='theirs'?(ed.move===ed.gift||!$('mvGift').hidden?'Shared with you':'Came with the dance on the floor'):ed.saved||'Your move');
$('mvSign').innerHTML=signOf(basic?ed.def:madeDef(m),basic?ed.m:madeDef(m).d).svg;$('mvUndo').disabled=!ed.undo.length;$('mvRedo').disabled=!ed.redo.length;
const acts=[];
if(basic){if(fix)acts.push(btn('Put the original back',async()=>{await moveBox.delFix(ed.sig);openBasic(ed.def.label,ed.m);runText();list();}));else if(touched)acts.push(btn('Dance it this way',async()=>{await moveBox.putFix(ed.sig,ed.def.label,ed.move);ed.saved='Your version, saved on this device';ed.note='';runText();heads();list();},{className:'primary',title:'Use your version wherever this move comes up, in every dance on this device'}));acts.push(btn('Save as my own move',asMine));}
else if(ed.kind==='theirs'){if($('mvGift').hidden)acts.push(btn('Keep it in my moves',async()=>{await moveBox.put(m);start(m,'mine');list();},{className:'primary'}));}
else{if(old)acts.push(btn('Update it in the dance',refresh,{title:'The dance on the floor has an earlier version of this move'}));acts.push(btn('Add to the dance',intoDance,{className:'primary'}),btn('Share',share));}
$('mvMainActs').replaceChildren(...acts);for(const b of $('mvTabs').children)b.setAttribute('aria-pressed',String(b.dataset.tab===ed.tab));
$('mvTools').hidden=ed.tab!=='path';for(const b of $('mvTools').querySelectorAll('[data-way]'))b.setAttribute('aria-pressed',String(b.dataset.way===ed.tool));$('mvReach').hidden=ed.tool!=='move';
$('mvWho').replaceChildren(...m.people.map((p,i)=>btn('',()=>{ed.i=i;ed.node=ed.key=ed.step=null;ed.dirty=true;heads();},{'aria-pressed':String(i===ed.i)})).map((b,i)=>{b.append(el('i',{className:roleOf(i)==='L'?'':'r'}),nameOf(i));return b;}));$('mvWho').hidden=m.size===1;
const o=$('mvOpts');o.hidden=!basic;if(basic){const d=ed.def,bits=[],pick=(label,items,on,set)=>bits.push(el('label',{className:'lopt'},el('span',{textContent:label}),(()=>{const s=el('select',{onchange:e=>set(e.target.value)});for(const[v,t]of items)s.append(new Option(t,v,false,String(v)===String(on)));return s;})()));
if(d.who&&d.who.length>1){const some=d.who===PAIR?['partners','neighbors','robins','larks']:d.who;pick('Danced by',some.map(w=>[w,roleWords(WHO_LABEL[w]||w)]),ed.m.who,v=>again({who:v}));}if(d.side&&ed.m.side)pick('Way',['L','R'].map((v,i)=>[v,SIDES[d.side].labels[i]]),ed.m.side,v=>again({side:v}));if(d.amount)pick('How far',AMOUNTS[d.amount],ed.m.amt,v=>again({amt:+v}));o.replaceChildren(...bits);o.hidden=!bits.length;}
}
const freeName=n=>{const has=new Set([...moveBox.all().map(m=>m.name.toLowerCase()),...POOL.filter(d=>!d.made).map(d=>d.label.toLowerCase())]);n=Contra.moveName(n)||'My move';if(!has.has(n.toLowerCase()))return n;for(let k=2;;k++){const t=`${n.slice(0,36)} ${k}`;if(!has.has(t.toLowerCase()))return t;}};
const badName=(n,id)=>(!Contra.moveName(n)?'A move needs a name.':moveBox.all().some(m=>m.id!==id&&m.name.toLowerCase()===Contra.moveName(n).toLowerCase())?'You have a move by that name already.':(Contra.useMoves([]),Contra.parseFigure(Contra.moveName(n)).fig)?'That’s what a basic move is called. Add a word of your own to it.':'');
const nameTrouble=(n,id)=>{const w=badName(n,id);moveBox.tell();return w;};
async function asMine(){const base=ed.kind==='basic'?'My '+ed.def.label.toLowerCase():ed.move.name+' again',m=Contra.tidyMove({...ed.move,id:newMoveId(),name:freeName(base)});await moveBox.put(m);start(m,'mine');ed.saved='Saved on this device';heads();list();$('mvName').focus();$('mvName').select();}
$('mvName').addEventListener('change',()=>{const n=$('mvName').value,why=nameTrouble(n,ed.move.id);if(why){ed.note=why;$('mvName').value=ed.move.name;heads();return;}ed.note='';change(m=>{m.name=n;},{who:null});});$('mvName').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur();});
async function intoDance(){await flush();const def=madeDef(ed.move);setMode('edit');editor.sel=null;editor.held=null;editor.adding={def,m:{...def.d},beats:def.beats};renderBuilder();}
async function refresh(){await flush();const m=ed.move,all=inDance(),names=new Set(all.map(k=>k.made.name));floorDance.written.made=[...(floorDance.written.made||[]).filter(q=>q.id!==m.id),m];for(const k of all){for(const n of names)k.text=k.text.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),()=>m.name);k.made=m;}commit(true);heads();}
async function share(){await flush();const m=ed.move,link=linkHome()+'#move='+Contra.packMove(m);showLink({title:'Share this move',link,subject:m.name,name:`“${m.name}”`,thing:'the move',what:`Anyone who opens this link can see “${m.name}” danced, keep it, and put it in a dance.`,about:'The link is the move itself: its paths, hands, steps and name are packed into the address. Nothing is stored on a website. (A dance’s own link carries the moves you made for it, so there’s no need to send both.)'});}
const flat=new FlatView($('mvCanvas'),{pad:{l:0.55,r:0.55,t:0.5,b:0.5}});
function fit(){const b=Contra.stageMove(ed.move).bounds,w=Math.max(0,1.2-(b.maxX-b.minX))/2,h=Math.max(0,1.2-(b.maxY-b.minY))/2;ed.bounds={minX:b.minX-w,maxX:b.maxX+w,minY:b.minY-h,maxY:b.maxY+h};}
const stage=()=>ed.c||(ed.c=Object.assign(Contra.stageMove(ed.move),{}));
const clear=()=>{const b=ed.bounds;if(LOW.matches)return b;const r=$('mvFloor'),top=SMALL.matches?54:58,s=Math.min(r.clientWidth/(b.maxX-b.minX+1.1),(r.clientHeight-top)/(b.maxY-b.minY+1));return s>0?{...b,maxY:b.maxY+top/s}:b;};
const shown=()=>{const k=1/ed.zoom;if(ed.zoom===1)return clear();const b=ed.bounds;const at=ed.node!=null&&ed.tab==='path'?me().path[ed.node]:S().people[ed.i].at(ed.t),w=(b.maxX-b.minX)/2*k,h=(b.maxY-b.minY)/2*k;ed.look=drag?ed.look:{x:at.x,y:at.y};return{minX:ed.look.x-w,maxX:ed.look.x+w,minY:ed.look.y-h,maxY:ed.look.y+h};};
function geo(){
const r=$('mvFloor').getBoundingClientRect(),w=r.width,h=r.height;
if(!in3D||!three||!three.VP){const v=flat.place(stage(),ed.t,{bounds:shown()}),x0=v.X(0),y0=v.Y(0);return{w,h,s:v.s,at:p=>[v.X(p.x),v.Y(p.y),1],un:(x,y)=>({x:(x-x0)/v.s,y:(y0-y)/v.s})};}
const M=three.VP,A=three.camera.now,sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);},f=norm(sub(A.eye,A.at)),rt=norm([-f[1],f[0],0]),up=cross3(f,rt);
return{w,h,s:h/2/A.tan/Math.max(0.5,Math.hypot(...sub(A.eye,A.at))),at:(p,z=0)=>{const q=[0,1,2,3].map(i=>M[i]*p.x+M[4+i]*p.y+M[8+i]*z+M[12+i]);return q[3]<0.1?null:[(q[0]/q[3]+1)/2*w,(1-q[1]/q[3])/2*h,q[3]];},
un:(x,y,z=0)=>{const X=2*x/w-1,Y=1-2*y/h,a=M[0]-X*M[3],b=M[4]-X*M[7],c=X*(M[11]*z+M[15])-(M[8]*z+M[12]),d=M[1]-Y*M[3],e=M[5]-Y*M[7],g=Y*(M[11]*z+M[15])-(M[9]*z+M[13]),D=a*e-b*d;return Math.abs(D)<1e-6?null:{x:(c*e-b*g)/D,y:(a*g-c*d)/D};},
lift:(dx,dy,depth)=>{const k=2*depth*A.tan/h;return rt.map((v,i)=>(v*dx-up[i]*dy)*k);}};
}
const trace=()=>ed.trace||(ed.trace=S().people.map(q=>{const n=Math.max(24,Math.round(B()*10));return Array.from({length:n+1},(_,k)=>({...q.pos(B()*k/n),t:B()*k/n}));}));
const handAt=(i,h,t=ed.t)=>{const c=stage(),H=Contra.handsAt(c,t,{fives:false})[c.dancers[i].id][h],z=H.free?H.free.z:H.with?(H.z||1.1):0.82;return{x:H.x,y:H.y,z,held:!!H.with&&H.reach>0.3,H};};
const footSpot=(i,q)=>{const p=S().people[i].at(q.t),s=q.h==='L'?q.s:-q.s;return{x:p.x+q.f*Math.cos(p.a)-s*Math.sin(p.a),y:p.y+q.f*Math.sin(p.a)+s*Math.cos(p.a),a:p.a+(q.h==='L'?q.a:-q.a)};};
const local=(i,t,p)=>{const q=S().people[i].at(t),x=p.x-q.x,y=p.y-q.y;return{f:x*Math.cos(q.a)+y*Math.sin(q.a),left:y*Math.cos(q.a)-x*Math.sin(q.a),a:q.a};};
const FLIP=0.62;
let hits=[];
function ink(){
const cv=$('mvInk'),r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;if(cv.width!==Math.round(r.width*dpr)||cv.height!==Math.round(r.height*dpr)){cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);}
const g=cv.getContext('2d'),G=geo(),m=ed.move,N=m.size,col=i=>(roleOf(i)==='L'?tokens.lark:tokens.robin);g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,G.w,G.h);hits=[];g.lineJoin=g.lineCap='round';g.textAlign='center';g.textBaseline='middle';
const line=(pts,color,w,a=1,dash)=>{g.globalAlpha=a;g.strokeStyle=color;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();let on=false;for(const p of pts){const q=p&&(p.length?p:G.at(p));if(!q){on=false;continue;}if(on)g.lineTo(q[0],q[1]);else g.moveTo(q[0],q[1]);on=true;}g.stroke();g.setLineDash([]);g.globalAlpha=1;};
const dot=(p,rad,fill,ring,w=2)=>{g.beginPath();g.arc(p[0],p[1],rad,0,7);g.fillStyle=fill;g.fill();if(ring){g.strokeStyle=ring;g.lineWidth=w;g.stroke();}};
if(!in3D){const b=shown(),x0=Math.floor(G.un(0,0).x),x1=G.un(G.w,0).x,y1=G.un(0,0).y,y0=Math.floor(G.un(0,G.h).y);g.globalAlpha=0.09;g.strokeStyle=tokens.ink;g.lineWidth=1;g.beginPath();for(let x=x0;x<=x1;x+=0.5){const q=G.at({x,y:0})[0];g.moveTo(q,0);g.lineTo(q,G.h);}for(let y=y0;y<=y1;y+=0.5){const q=G.at({x:0,y})[1];g.moveTo(0,q);g.lineTo(G.w,q);}g.stroke();g.globalAlpha=1;}
const order=[...Array(N).keys()].filter(i=>i!==ed.i).concat(ed.i),quiet=ed.playing||ed.tab!=='path';
for(const i of order){
const P=trace()[i],mine=i===ed.i,W=m.people[i],T=S().people[i].T;
if(mine)line(P,tokens.floor,7,0.75);
if(mine&&!quiet&&ed.tool==='move'&&ed.reach&&!tieOf(i))line(P.filter(p=>Math.abs(p.t-ed.t)<=ed.reach),tokens.accent,10,0.28);
for(const q of m.ties||[])if(q.a===i&&!quiet)line(P.filter(p=>p.t>=q.t0&&p.t<=q.t1),col(q.b),9,0.3);line(P,col(i),mine?3.2:2.2,mine?(quiet?0.6:1):0.4);
const e=P[P.length-1],far=P.slice().reverse().find(p=>Math.hypot(p.x-e.x,p.y-e.y)>0.12),Q=G.at(e),F=far&&G.at(far);if(Q&&F){const a=Math.atan2(Q[1]-F[1],Q[0]-F[0]),s=mine?11:8;g.globalAlpha=mine?1:0.5;g.fillStyle=col(i);g.beginPath();g.moveTo(Q[0]+s*Math.cos(a),Q[1]+s*Math.sin(a));for(const k of[2.5,-2.5])g.lineTo(Q[0]+s*Math.cos(a+k),Q[1]+s*Math.sin(a+k));g.fill();g.globalAlpha=1;}
if(mine&&ed.tab==='path'){g.font='600 10.5px "JetBrains Mono", monospace';let was=null;for(let b=1;b<B();b++){const p=S().people[i].pos(b),q=G.at(p);if(!q)continue;if(was&&Math.hypot(q[0]-was[0],q[1]-was[1])<7)continue;dot(q,2.6,tokens.ink);if(!W.path.some((z,n)=>near(T[n],b,0.12))&&(!was||Math.hypot(q[0]-was[0],q[1]-was[1])>20)){const z=G.at(S().people[i].pos(b+0.05))||q,a=Math.atan2(z[1]-q[1],z[0]-q[0])+Math.PI/2;g.globalAlpha=0.75;g.fillStyle=tokens.ink;g.fillText(b+1,q[0]+12*Math.cos(a),q[1]+12*Math.sin(a));g.globalAlpha=1;}was=q;}}
{const h=P.map(p=>({p,q:G.at(p)})).filter(z=>z.q);hits.push({kind:'path',i,h});}
if(ed.tab==='path'&&mine)W.path.forEach((q,n)=>{const p=ownNode(i,n)&&G.at(q);if(!p)return;const on=mine&&n===ed.node,rad=mine?(on?9:7):4;
hits.push({kind:'node',i,n,x:p[0],y:p[1],r:mine?16:9});g.globalAlpha=(mine?1:0.6)*(ed.playing?0.75:1);
if(mine&&on&&!ed.playing){const a=S().people[i].a(T[n]),k=G.at({x:q.x+FLIP*Math.cos(a),y:q.y+FLIP*Math.sin(a)});if(k){line([p,k],tokens.ink,2);dot(k,7,tokens.panel,tokens.ink);hits.unshift({kind:'face',i,n,x:k[0],y:k[1],r:16});}
if(q.vx!=null)for(const s of[1,-1]){const z=G.at({x:q.x+s*q.vx*FLIP,y:q.y+s*q.vy*FLIP});if(z){line([p,z],tokens.accent,1.6,1,[4,3]);dot(z,5.5,tokens.accent,tokens.panel);hits.unshift({kind:'bend',i,n,s,x:z[0],y:z[1],r:14});}}}
const fixed=q.pin||n===0||n===W.path.length-1,fill=on?tokens.accent:fixed?col(i):tokens.panel;if(q.stop||n===0||n===W.path.length-1){g.beginPath();g.rect(p[0]-rad,p[1]-rad,2*rad,2*rad);g.fillStyle=fill;g.fill();g.strokeStyle=mine?(on?tokens.ink:tokens.panel):col(i);g.lineWidth=2;g.stroke();if(!fixed){g.strokeStyle=col(i);g.stroke();}}else dot(p,rad,fill,on?tokens.ink:fixed?tokens.panel:col(i),fixed||on?2:2.5);g.globalAlpha=1;});
}
for(let i=0;i<N;i++){const p=S().people[i].at(ed.t),q=G.at(p,in3D?1:0);if(q)hits.push({kind:'body',i,x:q[0],y:q[1],r:in3D?Math.max(18,0.28*G.s):Math.max(15,0.2*G.s)});}
if(ed.tab==='hands'&&!ed.playing){
for(const i of order)if(i!==ed.i)for(const h of['L','R']){const w=handAt(i,h),q=G.at(w,w.z);if(!q)continue;dot(q,7,tokens.panel,w.held?tokens.muted:col(i),2);g.font='700 9px "Instrument Sans", sans-serif';g.fillStyle=tokens.ink;g.fillText(h,q[0],q[1]+0.5);hits.push({kind:'hand',i,h,x:q[0],y:q[1],r:13,z:w.z,depth:q[2],held:w.held||holdAt(i,h)>=0});}
for(const h of['L','R']){const K=me()[h];if(K&&K.length){const pts=[];for(let t=K[0].t;t<=K[K.length-1].t+1e-6;t+=0.125){const f=S().people[ed.i].hands[h](t);if(!f)continue;const w=placeOf(ed.i,h,t,f);pts.push(G.at(w,f.z));}line(pts,tokens.accent,2,0.7,[3,4]);}const w=handAt(ed.i,h),q=G.at(w,w.z),on=ed.hand===h;if(!q)continue;if(in3D){const f=G.at(w,0);if(f){line([q,f],tokens.ink,1.2,0.5,[3,4]);dot(f,2.5,tokens.ink);}}
dot(q,on?12:10,on?tokens.accent:tokens.panel,w.held?tokens.muted:tokens.ink,2);g.font='700 11px "Instrument Sans", sans-serif';g.fillStyle=on?tokens.panel:tokens.ink;g.fillText(h,q[0],q[1]+0.5);hits.unshift({kind:'hand',i:ed.i,h,x:q[0],y:q[1],r:20,z:w.z,depth:q[2],held:w.held||holdAt(ed.i,h)>=0});}
}
if(ed.tab==='feet'&&!ed.playing&&me().feet)me().feet.forEach((q,n)=>{const w=footSpot(ed.i,q),on=n===ed.step,p=G.at(w),toe=G.at({x:w.x+0.12*Math.cos(w.a),y:w.y+0.12*Math.sin(w.a)}),k=G.at({x:w.x+0.36*Math.cos(w.a),y:w.y+0.36*Math.sin(w.a)});if(!p||!toe)return;
const heel=G.at({x:w.x-0.06*Math.cos(w.a),y:w.y-0.06*Math.sin(w.a)})||p,soon=Math.abs(q.t-ed.t)<0.3;g.globalAlpha=on?1:soon?0.95:0.5;line([heel,toe],tokens.floor,Math.max(8,0.12*G.s),0.9);line([heel,toe],on?tokens.accent:q.h==='L'?tokens.lark:tokens.robin,Math.max(5,0.085*G.s),on?1:soon?0.95:0.5,q.kind?[2,7]:null);
g.font='700 10px "JetBrains Mono", monospace';g.fillStyle=tokens.ink;g.globalAlpha=on||soon?1:0.7;g.fillText(n+1,p[0]+(q.h==='L'?-1:1)*0,p[1]-Math.max(8,0.09*G.s));g.globalAlpha=1;hits.push({kind:'step',n,x:(p[0]+toe[0])/2,y:(p[1]+toe[1])/2,r:13,ox:0});if(on&&k){line([toe,k],tokens.ink,1.6);dot(k,6,tokens.panel,tokens.ink);hits.unshift({kind:'toe',n,x:k[0],y:k[1],r:14});}});
if(ed.tab==='path')for(const i of order){const q=tieOf(i);if(q)line([S().people[q.a].at(ed.t),S().people[q.b].at(ed.t)],tokens.accent,5,0.9);}
if(ed.drawn)line(ed.drawn,tokens.accent,4);
if(drag&&drag.reachTo){line([drag.reachFrom,drag.reachTo],tokens.accent,3,1,[6,5]);if(drag.over){g.beginPath();g.arc(drag.over.x,drag.over.y,17,0,7);g.strokeStyle=tokens.accent;g.lineWidth=4;g.stroke();}}
for(const p of problems())if(Math.abs(p.t-ed.t)<0.3)for(const i of p.who){const q=G.at(S().people[i].at(ed.t));if(q){g.beginPath();g.arc(q[0],q[1],0.3*G.s,0,7);g.strokeStyle=p.level==='bad'?tokens.bad:tokens.warn;g.lineWidth=3;g.stroke();}}
ed.G=G;
}
const placeOf=(i,h,t,f)=>{const p=S().people[i].at(t),s=h==='L'?f.s:-f.s;return{x:p.x+f.f*Math.cos(p.a)-s*Math.sin(p.a),y:p.y+f.f*Math.sin(p.a)+s*Math.cos(p.a)};};
const problems=()=>ed.bad||(ed.bad=drag?[]:Contra.moveProblems(ed.move));
let drag=null,ate=false;
const floor=$('mvFloor'),spot=e=>{const r=floor.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
function find([x,y],touch){
const more=touch?8:0,by=k=>hits.filter(h=>h.kind===k&&Math.hypot(h.x-x,h.y-y)<h.r+more).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
if(ed.tab==='hands'){const L=by('hand'),h=L.find(q=>q.i===ed.i&&Math.hypot(q.x-x,q.y-y)<14)||L[0];if(h)return h;}if(ed.tab==='feet'){const h=by('toe')[0]||by('step')[0];if(h)return h;}
if(ed.tab==='path'){const h=by('face')[0]||by('bend')[0]||by('node').filter(q=>q.i===ed.i)[0]||by('body').sort((a,b)=>(b.i===ed.i)-(a.i===ed.i))[0]||by('node')[0];if(h)return h;}
let best=null;for(const p of hits.filter(h=>h.kind==='path'))for(const z of p.h){const d=Math.hypot(z.q[0]-x,z.q[1]-y)+(p.i===ed.i?0:3);if(d<11+more&&(!best||d<best.d))best={kind:'path',i:p.i,t:z.p.t,d,x:z.q[0],y:z.q[1]};}return best||by('body')[0]||null;
}
const nodeAt=(m,i,t)=>{const T=Contra.solveMove(m).people[i].T;return T.findIndex(x=>near(x,t,0.13));};
function addNode(t,{i=ed.i,token=null,pin=true}={}){
const T=S().people[i].T,at=T.findIndex(x=>near(x,t,0.06));if(at>=0){ed.node=at;return at;}const n=T.findIndex(x=>x>t),p=S().people[i].pos(t),a=ed.move.people[i].path[n-1],b=ed.move.people[i].path[n];if(ed.move.people[i].path.length>=Contra.MOVE_MAX.nodes){say('That’s as many points as one path can have.');return null;}
ed.node=n;change(m=>{m.people[i].path.splice(n,0,{t,x:p.x,y:p.y,...(pin?{pin:true}:{}),...(a.look!=null&&a.look===b.look?{look:a.look}:{})});},{token,who:i});return n;
}
floor.addEventListener('pointerdown',e=>{
if(e.target.closest('.fbar, .mvtools')||e.button||!ed.move)return;const at=spot(e);
if(ed.tab==='path'&&ed.tool==='draw'){e.stopPropagation();e.preventDefault();ate=true;try{floor.setPointerCapture(e.pointerId);}catch(x){}play(false);ed.t=drawFrom();const p=ed.G.un(...at);drag={draw:true,id:e.pointerId,from:at,moved:false,h:{kind:'draw'}};ed.drawn=p?[S().people[ed.i].pos(ed.t),p]:[];return;}
const h=find(at,e.pointerType!=='mouse');ate=false;if(!h){if(!in3D&&ed.node!=null){ed.node=null;ed.dirty=true;}return;}
e.stopPropagation();e.preventDefault();try{floor.setPointerCapture(e.pointerId);}catch(x){}ate=true;if(ed.playing)play(false);
if(h.i!=null&&h.i!==ed.i){ed.i=h.i;ed.node=ed.key=ed.step=null;heads();}
drag={h,id:e.pointerId,from:at,moved:false,token:'drag'+performance.now()};if(h.kind==='node'){ed.node=h.n;ed.t=S().people[ed.i].T[h.n];}if(h.kind==='hand'){ed.hand=h.h;ed.key=keyAt(h.h,ed.t);}if(h.kind==='step'||h.kind==='toe'){ed.step=h.n;ed.t=me().feet[h.n].t;}ed.dirty=true;
const w=h.kind==='node'?me().path[h.n]:h.kind==='body'?S().people[ed.i].at(ed.t):h.kind==='path'?S().people[ed.i].pos(h.t):h.kind==='step'?footSpot(ed.i,me().feet[h.n]):null,q=w&&ed.G.at(w);if(q)drag.off=[at[0]-q[0],at[1]-q[1]];
if(h.kind==='hand'){const k=handAt(ed.i,h.h);drag.hand=[k.x,k.y,k.z];drag.base=ed.move;drag.reachFrom=[h.x,h.y];if(h.held){const n=holdAt(ed.i,h.h);if(n>=0)ed.hold=n;}else ed.hold=null;}
},true);
floor.addEventListener('pointermove',e=>{
if(!drag){if(e.pointerType==='mouse'&&ed.move&&!e.buttons){const h=!e.target.closest('.fbar, .mvtools')&&(ed.tab==='path'&&ed.tool==='draw'?{kind:'draw'}:find(spot(e)));floor.style.cursor=h&&h.kind==='draw'?'crosshair':h?(h.kind==='path'?'copy':'grab'):'';if(three)three.cv.style.cursor=floor.style.cursor;}return;}
if(e.pointerId!==drag.id)return;const at=spot(e);if(!drag.moved&&Math.hypot(at[0]-drag.from[0],at[1]-drag.from[1])<4)return;const G=ed.G;if(drag.draw){drag.moved=true;const p=G.un(...at);if(p)ed.drawn.push(p);return;}const h=drag.h,token=drag.token,floorAt=(x=0,y=0)=>G.un(at[0]-x,at[1]-y);
if(!drag.moved){drag.moved=true;if(/^(node|body|path)$/.test(h.kind)&&!takeHold(h,token)){drag=null;return;}}
if(h.kind==='node'||h.kind==='body'||h.kind==='path'){const[x,y]=drag.off||[0,0],p=G.un(at[0]-x,at[1]-y),q=G.un(drag.from[0]-x,drag.from[1]-y);if(!p||!q)return;become(Contra.pullMove(drag.base,drag.lead,drag.t,p.x-q.x,p.y-q.y,ed.reach),{token,who:drag.lead});ed.t=drag.t;}
else if(h.kind==='face'){const p=floorAt();if(!p)return;turnTo(Math.atan2(p.y-me().path[h.n].y,p.x-me().path[h.n].x),token);}
else if(h.kind==='bend'){const p=floorAt();if(!p)return;const q=me().path[h.n];change(m=>{const z=m.people[ed.i].path[h.n];z.vx=(p.x-q.x)/FLIP*h.s;z.vy=(p.y-q.y)/FLIP*h.s;},{token});}
else if(h.kind==='hand'){
drag.over=hits.filter(q=>q.kind==='hand'&&q.i!==ed.i&&Math.hypot(q.x-at[0],q.y-at[1])<q.r+9).sort((a,b)=>Math.hypot(a.x-at[0],a.y-at[1])-Math.hypot(b.x-at[0],b.y-at[1]))[0]||null;const far=Math.hypot(at[0]-drag.from[0],at[1]-drag.from[1])>34;drag.reachTo=drag.over||h.held?at:null;drag.off=h.held&&!drag.over&&far;
if(drag.over){if(ed.move!==drag.base){ed.move=drag.base;put(drag.base,true);}say(`Let go here to hold ${themOf(drag.over.i)}’s ${HANDS[drag.over.h]} hand.`);return;}if(h.held){say(far?'Let go here to let go of that hand.':'Drag it to another hand to hold that instead, or away to let go.');return;}
let w;if(in3D){const d=G.lift(at[0]-drag.from[0],at[1]-drag.from[1],h.depth);w=drag.hand.map((v,i)=>v+d[i]);}else{const p=floorAt();w=[p.x,p.y,drag.hand[2]];}const q=local(ed.i,ed.t,{x:w[0],y:w[1]});setHand(h.h,ed.t,{f:q.f,s:h.h==='L'?q.left:-q.left,z:w[2]},token);}
else if(h.kind==='step'){const p=floorAt(...(drag.off||[0,0]));if(!p)return;const q=me().feet[h.n],l=local(ed.i,q.t,p);change(m=>{const z=m.people[ed.i].feet[ed.step];z.f=l.f;z.s=z.h==='L'?l.left:-l.left;},{token});}
else if(h.kind==='toe'){const p=floorAt();if(!p)return;const q=me().feet[h.n],w=footSpot(ed.i,q),a=wrapA(Math.atan2(p.y-w.y,p.x-w.x)-S().people[ed.i].at(q.t).a);change(m=>{const z=m.people[ed.i].feet[ed.step];z.a=z.h==='L'?a:-a;},{token});}
});
function takeHold(h,token){
const t=h.kind==='node'?S().people[ed.i].T[h.n]:snap(h.kind==='path'?h.t:ed.t),lead=leadOf(ed.i,t),T=S().people[lead].T,n=T.reduce((b,x,k)=>(Math.abs(x-t)<Math.abs(T[b]-t)?k:b),0);
if(Math.abs(T[n]-t)>(h.kind==='path'?0.13:0.3)){if(addNode(t,{i:lead,token})==null)return false;drag.t=t;}else drag.t=T[n];if(lead!==ed.i)ed.node=null;else ed.node=nodeAt(ed.move,lead,drag.t);ed.t=drag.t;
drag.lead=lead;drag.base=ed.move;return true;
}
const drawFrom=()=>(ed.t>B()-1?0:snap(ed.t));
function drawn(points){
const w=tieOf(ed.i,ed.t)||(ed.move.ties||[]).find(q=>q.a===ed.i&&q.t1>ed.t),from=ed.t,who=themOf(ed.i);if(w){say(`${Them(ed.i)} goes with ${themOf(w.b)} here. Draw ${themOf(w.b)}’s path, or let them go their own way first.`);return;}
const m=Contra.drawMove(ed.move,ed.i,points,from);if(!m)return;ed.tool='move';ed.node=null;become(m);heads();say(`That’s ${ed.move.size>1?who+'’s':'the'} path now, from ${beatName(from)}. Play it, or drag any part of it.`);
}
const drop=e=>{if(!drag||e&&e.pointerId!==drag.id)return;const d=drag;drag=null;
if(d.draw){const P=ed.drawn;ed.drawn=null;ate=true;if(d.moved&&e&&e.type==='pointerup'){drawn(P);fit();}ed.dirty=true;return;}
if(d.h.kind==='hand'&&d.moved){ed.token=null;if(d.over)join([{a:ed.i,ah:d.h.h,b:d.over.i,bh:d.over.h}]);else if(d.off===true&&ed.hold!=null){dropHold();say('Let go.');}}ed.token=null;ed.bad=null;ed.dirty=true;if(!d.moved){if(d.h.kind==='path')ed.t=snap(d.h.t);if(d.h.kind==='body'){const n=nodeAt(ed.move,ed.i,ed.t);if(n>=0)ed.node=n;}}else{const b=ed.bounds;fit();if(ed.zoom===1){const n=ed.bounds;if(n.minX>b.minX-0.02&&n.maxX<b.maxX+0.02&&n.minY>b.minY-0.02&&n.maxY<b.maxY+0.02&&(b.maxX-b.minX)*(b.maxY-b.minY)<1.7*(n.maxX-n.minX)*(n.maxY-n.minY))ed.bounds=b;}}};
floor.addEventListener('pointerup',drop);floor.addEventListener('pointercancel',drop);floor.addEventListener('click',e=>{if(ate){e.stopPropagation();ate=false;}},true);
const fingers=new Map();let pinch=0;const lift=e=>{fingers.delete(e.pointerId);pinch=0;};
floor.addEventListener('touchstart',e=>{if(!in3D&&(drag||e.touches.length>1)&&e.cancelable)e.preventDefault();},{passive:false});
floor.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||in3D||e.target.closest('.fbar, .mvtools'))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(fingers.size>1){if(drag)drop();floor.setPointerCapture(e.pointerId);}},true);
floor.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size<2)return;const[a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(d/pinch);pinch=d;});
for(const n of['pointerup','pointercancel','lostpointercapture'])floor.addEventListener(n,lift);
function turnTo(a,token){const n=ed.node,T=S().people[ed.i].T,was=S().people[ed.i].a(T[n]);const e=Math.round(a/(Math.PI/4))*Math.PI/4;if(Math.abs(wrapA(a-e))<0.09)a=e;change(m=>{const q=m.people[ed.i].path[n];delete q.look;q.a=was+wrapA(a-was);},{token});}
const keyAt=(h,t)=>{const K=me()[h]||[],n=K.findIndex(q=>near(q.t,t,0.13));return n<0?null:n;};
function setHand(h,t,f,token){t=snap(t,0.25);const z=Contra.handLimit(f);change(m=>{const w=m.people[ed.i],K=w[h]=w[h]||[],n=K.findIndex(q=>near(q.t,t,0.13));if(n>=0)K[n]={...K[n],...z};else{if(K.length>=Contra.MOVE_MAX.hands)return false;K.push({t,...z});K.sort((a,b)=>a.t-b.t);}},{token});ed.key=keyAt(h,t);}
const POSES={'By your side':[0.05,0.27,0.8],'On your hip':[0.03,0.24,1.0],'Out in front':[0.5,0.14,1.15],'Out to the side':[0.05,0.7,1.3],'Up high':[0.12,0.24,1.86],'Behind your back':[-0.17,0.12,1.0],'Across your front':[0.26,-0.12,1.15],'Holding a skirt':[0.12,0.46,0.86]};
const HANDS={L:'left',R:'right',near:'nearest'},SPOTS={...HANDS,back:'back',shoulderR:'right shoulder',shoulderL:'left shoulder'};
const HEIGHTS=[['','As usual'],['0.85','Low'],['1','Waist'],['1.2','Chest'],['1.4','Shoulder'],['1.6','Eyes'],['1.82','Overhead']];
const holdName=h=>`${nameOf(h.a)}’s ${HANDS[h.ah]} hand ${h.b==null?'in the middle':/^(back|shoulder)/.test(h.bh)?`on ${nameOf(h.b)}’s ${SPOTS[h.bh]}`:h.ah==='near'&&h.bh==='near'?`and ${nameOf(h.b)}’s`:`in ${nameOf(h.b)}’s ${HANDS[h.bh]}`}`;
const holdAt=(i,h,t=ed.t)=>ed.move.holds.findIndex(q=>q.t0<=t+0.02&&q.t1>t-0.02&&(q.a===i&&(q.ah===h||q.ah==='near')||q.b===i&&(q.bh===h||q.bh==='near')));
const everyTwin=(list,m=ed.move)=>{const have=new Set(),out=[];for(const h of list)for(const q of[h,...holdTwins(m,h)])if(!have.has(holdKey(q))){have.add(holdKey(q));out.push(q);}return out;};
function join(list,other=null){const m=ed.move,t=snap(ed.t,0.25),pairs=other==null?[]:[[ed.i,other],...(m.sym?twins(m,ed.i).map(T=>[T.map(ed.i),T.map(other)]):[])],full=everyTwin(list);become(Contra.takeHands(m,full,t,pairs),{who:null});ed.hold=full.length?ed.move.holds.findIndex(h=>holdKey(h)===holdKey(full[0])&&h.t0<=Math.max(t,0)+0.02&&h.t1>t-0.02):null;if(ed.hold<0)ed.hold=null;ed.key=null;ed.dirty=true;}
function setHold(v,token){const h=ed.move.holds[ed.hold],was=[h,...holdTwins(ed.move,h)].map(q=>holdKey(q)+q.t0),next={...h,...v};change(m=>{m.holds=m.holds.filter(q=>!was.includes(holdKey(q)+q.t0));for(const q of[next,...holdTwins(m,next)])m.holds.push(q);},{who:null,token});ed.hold=ed.move.holds.findIndex(q=>holdKey(q)===holdKey(next)&&near(q.t0,next.t0,0.03));if(ed.hold<0)ed.hold=null;}
function dropHold(){const h=ed.move.holds[ed.hold],was=[h,...holdTwins(ed.move,h)].map(q=>holdKey(q)+q.t0);ed.hold=null;change(m=>{m.holds=m.holds.filter(q=>!was.includes(holdKey(q)+q.t0));},{who:null});}
const round=()=>{const p=S().people.map(q=>q.pos(ed.t));return p.map((q,i)=>({i,a:Math.atan2(q.y,q.x)})).sort((a,b)=>b.a-a.a).map(q=>q.i);};
function writeSteps(){const c=stage();change(m=>{m.people.forEach((w,i)=>{if(i===ed.i||m.sym&&twins(m,ed.i).some(T=>T.to===i))w.feet=Contra.writtenSteps(c,c.dancers[i].id,0,B());});});}
function addStep(kind='step'){const t=snap(ed.t,0.25),F=me().feet||[],before=F.filter(q=>q.t<=t).pop(),h=before&&before.h==='R'?'L':'R';change(m=>{const w=m.people[ed.i];w.feet=[...(w.feet||[]),{t,h,f:kind==='kick'?0.4:0.05,s:0.1,a:0.12,kind}].sort((a,b)=>a.t-b.t);});ed.step=me().feet.findIndex(q=>near(q.t,t,0.02)&&q.h===h);}
const TOP=24,LANE=27,RIGHT=16,left=()=>(SMALL.matches?66:92);
function lanes(){
if(ed.tab==='path')return ed.move.people.map((w,i)=>({i,label:nameOf(i),items:w.path.map((q,n)=>({t:S().people[i].T[n],n,i,dim:i!==ed.i,solid:!!q.pin||n===0||n===w.path.length-1,square:!!q.stop||n===0||n===w.path.length-1,on:i===ed.i&&n===ed.node})).filter(q=>ownNode(i,q.n)),ties:(ed.move.ties||[]).filter(q=>q.a===i)}));
if(ed.tab==='feet')return['L','R'].map(h=>({h,label:h==='L'?'Left foot':'Right foot',items:(me().feet||[]).map((q,n)=>({t:q.t,n,h:q.h,solid:!q.kind,foot:true,on:n===ed.step})).filter(q=>q.h===h)}));
const uses=(h,x)=>(h.a===ed.i&&(h.ah===x||h.ah==='near'&&x==='R'))||(h.b===ed.i&&(h.bh===x||h.bh==='near'&&x==='R'));
return['L','R'].map(h=>({h,label:h==='L'?'Left hand':'Right hand',bars:ed.move.holds.map((q,n)=>({...q,n,on:n===ed.hold})).filter(q=>uses(q,h)),items:(me()[h]||[]).map((q,n)=>({t:q.t,n,h,solid:true,on:ed.hand===h&&n===ed.key}))}));
}
function drawTime(){
const cv=$('mvTime'),Ls=lanes(),H=TOP+Ls.length*LANE+6,w=$('mvTimeBox').clientWidth,dpr=window.devicePixelRatio||1;if(cv.style.height!==H+'px')cv.style.height=H+'px';if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(H*dpr);}
const g=cv.getContext('2d'),L=left(),n=B(),X=t=>L+t/n*(w-L-RIGHT);g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,H);g.textBaseline='middle';g.lineCap='butt';
const each=(X(1)-X(0))<17?4:1;for(let b=0;b<=n;b++){g.globalAlpha=b%8===0||b===n?0.5:b%4===0?0.3:0.14;g.fillStyle=tokens.ink;g.fillRect(Math.round(X(b)),TOP-5,1,H);g.globalAlpha=1;if(b<n&&b%each===0){g.font=`${b%8===0?700:500} 11px "JetBrains Mono", monospace`;g.fillStyle=tokens.muted;g.textAlign='center';g.fillText(b+1,each>1?X(b)+7:(X(b)+X(b+1))/2,11);}}
Ls.forEach((q,k)=>{const y=TOP+k*LANE,m=y+LANE/2,mine=q.i==null||q.i===ed.i,col=q.i==null?(roleOf(ed.i)==='L'?tokens.lark:tokens.robin):roleOf(q.i)==='L'?tokens.lark:tokens.robin;q.y=m;
if(mine&&q.i!=null&&Ls.length>1){g.globalAlpha=0.1;g.fillStyle=tokens.accent;g.fillRect(0,y,w,LANE);g.globalAlpha=1;}g.fillStyle=mine?tokens.ink:tokens.muted;g.textAlign='left';g.font=`${mine?600:500} 12.5px "Instrument Sans", sans-serif`;g.fillText(q.label,9,m,L-14);
if(q.i!=null){const N=Math.round(n*6),P=S().people[q.i],sp=Array.from({length:N+1},(_,j)=>{const t=n*j/N,a=P.pos(t-0.05),b=P.pos(t+0.05);return Math.hypot(a.x-b.x,a.y-b.y)/(Math.min(n,t+0.05)-Math.max(0,t-0.05));});g.beginPath();g.moveTo(X(0),y+LANE-1);sp.forEach((v,j)=>g.lineTo(X(n*j/N),y+LANE-1-Math.min(1,v/1.8)*(LANE-4)));g.lineTo(X(n),y+LANE-1);const top=Math.max(...sp);g.globalAlpha=mine?0.3:0.16;g.fillStyle=top>1.8?tokens.bad:top>1.3?tokens.warn:col;g.fill();g.globalAlpha=1;}else{g.globalAlpha=0.25;g.fillStyle=tokens.ink;g.fillRect(L,m,w-L-RIGHT,1);g.globalAlpha=1;}
for(const b of q.bars||[]){g.globalAlpha=b.on?0.95:0.55;g.fillStyle=b.on?tokens.accent:col;g.beginPath();g.roundRect?g.roundRect(X(b.t0),m-7,Math.max(6,X(b.t1)-X(b.t0)),14,5):g.rect(X(b.t0),m-7,X(b.t1)-X(b.t0),14);g.fill();g.globalAlpha=1;}
for(const b of q.ties||[]){g.globalAlpha=mine?0.9:0.5;g.fillStyle=tokens.accent;g.fillRect(X(b.t0),m-2,X(b.t1)-X(b.t0),4);g.globalAlpha=1;}
for(const z of q.items){const x=X(z.t),s=z.on?7:z.dim?3:5.5;g.globalAlpha=z.dim?0.55:1;g.beginPath();if(z.square)g.rect(x-s+1,m-s+1,2*s-2,2*s-2);else if(z.foot)g.ellipse(x,m,s*0.8,s*1.25,0,0,7);else{g.moveTo(x,m-s-1);g.lineTo(x+s+1,m);g.lineTo(x,m+s+1);g.lineTo(x-s-1,m);g.closePath();}g.fillStyle=z.on?tokens.accent:z.solid?col:tokens.panel;g.fill();g.lineWidth=2;g.strokeStyle=z.on?tokens.ink:z.solid?tokens.panel:col;g.stroke();g.globalAlpha=1;}});
for(const p of problems()){const x=X(p.t);g.fillStyle=p.level==='bad'?tokens.bad:tokens.warn;g.beginPath();g.moveTo(x-5,1);g.lineTo(x+5,1);g.lineTo(x,8);g.fill();}
g.fillStyle=tokens.ink;g.fillRect(X(ed.t)-1,0,2,H);g.beginPath();g.arc(X(ed.t),TOP-5,5,0,7);g.fill();ed.X=X;ed.lanes=Ls;
cv.setAttribute('aria-valuemax',n);cv.setAttribute('aria-valuenow',Math.min(n,Math.floor(ed.t+1e-6)+1));cv.setAttribute('aria-valuetext',beatName(ed.t));
}
const tcv=$('mvTime'),tAt=e=>{const r=tcv.getBoundingClientRect(),x=e.clientX-r.left,L=left();return{x,y:e.clientY-r.top,t:Math.max(0,Math.min(B(),(x-L)/(r.width-L-RIGHT)*B()))};};
let slide=null;
tcv.addEventListener('pointerdown',e=>{if(e.button)return;const p=tAt(e),L=ed.lanes.find(q=>Math.abs(q.y-p.y)<=LANE/2),more=e.pointerType==='mouse'?9:15;try{tcv.setPointerCapture(e.pointerId);}catch(x){}play(false);tcv.focus({preventScroll:true});
if(L&&L.i!=null&&L.i!==ed.i){ed.i=L.i;ed.node=null;heads();}const it=L&&L.items.map(q=>({q,d:Math.abs(ed.X(q.t)-p.x)})).filter(z=>z.d<more).sort((a,b)=>a.d-b.d)[0],bar=L&&!it&&(L.bars||[]).find(b=>p.x>ed.X(b.t0)-6&&p.x<ed.X(b.t1)+6),token='time'+performance.now();ed.dirty=true;
if(it){const q=it.q;if(ed.tab==='path')ed.node=q.n;else if(ed.tab==='hands'){ed.hand=L.h;ed.key=q.n;ed.hold=null;}else ed.step=q.n;ed.t=q.t;slide={q,L,token,x:p.x};}else if(bar){ed.hold=bar.n;ed.key=null;ed.hand=L.h;const a=p.x-ed.X(bar.t0),b=ed.X(bar.t1)-p.x;slide={bar,edge:a<10&&a<=b?'t0':b<10?'t1':'',t:p.t,token,x:p.x};}else{ed.t=p.y<TOP?p.t:snap(p.t);slide={scrub:true};}});
tcv.addEventListener('pointermove',e=>{if(!slide)return;const p=tAt(e);if(slide.scrub){ed.t=p.t;return;}if(!slide.moved&&Math.abs(p.x-slide.x)<4)return;slide.moved=true;const{token}=slide;
if(slide.bar){const b=slide.bar,d=p.t-slide.t;if(slide.edge==='t0')setHold({t0:Math.min(snap(b.t0+d),b.t1-0.25)},token);else if(slide.edge==='t1')setHold({t1:Math.max(snap(b.t1+d),b.t0+0.25)},token);else{const len=b.t1-b.t0,t0=Math.max(0,Math.min(B()-len,snap(b.t0+d)));setHold({t0,t1:t0+len},token);}return;}
const n=slide.q.n;if(ed.tab==='path'){if(n===0||n===me().path.length-1){say('The first and last points are the start and the end. To make it longer, change its beats.');return;}const T=S().people[ed.i].T,t=Math.max(T[n-1]+0.125,Math.min(T[n+1]-0.125,snap(p.t)));change(m=>{Object.assign(m.people[ed.i].path[n],{t,pin:true});},{token});ed.t=t;}
else{const f=ed.tab==='feet'?'feet':ed.hand,A=me()[f],i=ed.tab==='feet'?ed.step:ed.key,lo=i&&f!=='feet'?A[i-1].t+0.125:0,hi=i<A.length-1&&f!=='feet'?A[i+1].t-0.125:B(),t=Math.max(lo,Math.min(hi,snap(p.t))),one=A[i];change(m=>{m.people[ed.i][f][i].t=t;},{token});ed.t=t;if(f==='feet'){const k=me().feet.findIndex(q=>q.h===one.h&&near(q.t,t,0.02)&&near(q.f,one.f,0.02));if(k>=0)ed.step=k;}}});
const settle=()=>{if(slide){slide=null;ed.token=null;ed.bad=null;ed.dirty=true;}};tcv.addEventListener('pointerup',settle);tcv.addEventListener('pointercancel',settle);
tcv.addEventListener('touchstart',e=>{if(slide&&!slide.scrub&&e.cancelable)e.preventDefault();},{passive:false});
tcv.addEventListener('dblclick',e=>{const p=tAt(e),L=ed.lanes.find(q=>Math.abs(q.y-p.y)<=LANE/2);if(!L||p.x<left())return;ed.t=snap(p.t);addHere(L.h);});
function addHere(h){if(ed.tab==='path')addNode(ed.t);else if(ed.tab==='hands'){if(h)ed.hand=h;const w=handAt(ed.i,ed.hand),l=local(ed.i,ed.t,w);if(!w.held)setHand(ed.hand,ed.t,{f:l.f,s:ed.hand==='L'?l.left:-l.left,z:w.z});else say('That hand is holding on there.');}else addStep();ed.dirty=true;}
function remove(){if(ed.tab==='path'&&ed.node!=null){const n=ed.node;if(n===0||n===me().path.length-1){say('The start and the end stay: drag them where you want them.');return;}ed.node=null;change(m=>{m.people[ed.i].path.splice(n,1);});}else if(ed.tab==='hands'&&ed.hold!=null)dropHold();else if(ed.tab==='hands'&&ed.key!=null){const k=ed.key,h=ed.hand;ed.key=null;change(m=>{m.people[ed.i][h].splice(k,1);});}else if(ed.tab==='feet'&&ed.step!=null){const k=ed.step;ed.step=null;change(m=>{m.people[ed.i].feet.splice(k,1);});}fit();}
const row=(label,...kids)=>{const r=el(kids.length===1&&/^(INPUT|SELECT|TEXTAREA)$/.test(kids[0].tagName)?'label':'div',{className:'mvrow'},el('span',{textContent:label}));r.append(...kids);return r;};
const num=(v,set,o={})=>el('input',{type:'number',value:plain(v),step:0.05,...o,onchange:e=>{const x=parseFloat(e.target.value);if(Number.isFinite(x))set(x);ed.dirty=true;}});
const pickOne=(items,on,set,o={})=>{const s=el('select',{...o,onchange:e=>{set(e.target.value);ed.dirty=true;}});for(const[v,t]of items)s.append(new Option(t,v,false,String(v)===String(on)));return s;};
const tickBox=(text,on,set)=>el('label',{className:'check'},el('input',{type:'checkbox',checked:on,onchange:e=>{set(e.target.checked);ed.dirty=true;}}),el('span',{textContent:text}));
const slider=(v,lo,hi,set,label)=>{let token=null;return el('input',{type:'range',min:lo,max:hi,step:0.01,value:v,'aria-label':label,onpointerdown:()=>{token='slide'+performance.now();},oninput:e=>{token=token||'slide'+performance.now();set(+e.target.value,token);},onchange:()=>{ed.token=token=null;ed.dirty=true;}});};
const chips=(items,on,pick,name)=>el('div',{className:'mvnodes',role:'group','aria-label':name},...items.map(([text,title],n)=>btn(text,()=>{pick(n);ed.dirty=true;},{title,'aria-label':title,'aria-pressed':String(n===on)})));
const lookName=v=>(v==='way'?'The way they’re going':v==='back'?'Backwards, away from it':v==='mid'?'The middle':nameOf(+v)),looks=i=>['way','back','mid',...ed.move.people.map((p,j)=>j).filter(j=>j!==i)].map(v=>[String(v),lookName(v)]);
const lookAt=v=>(/^\d$/.test(v)?+v:v);
const fold=(title,...kids)=>{const d=el('details',{className:'mvfold',ontoggle:()=>{ed.more=d.open;}},el('summary',{textContent:title}),...kids);d.open=ed.more;return d;};
function sidePath(){
const w=me(),T=S().people[ed.i].T,n=ed.node,q=n!=null&&w.path[n],ends=n===0||n===w.path.length-1,own=w.path.map((z,k)=>k).filter(k=>ownNode(ed.i,k)),out=[el('h3',{textContent:ed.move.size>1?`${nameOf(ed.i)}’s path`:'The path'}),chips(own.map(k=>[k===0?'Start':k===w.path.length-1?'End':count(T[k]+1),k===0?'The start':k===w.path.length-1?'The end':`The point at ${beatName(T[k])}`]),own.indexOf(n),k=>{ed.node=own[k];ed.t=T[own[k]];play(false);},'The points on the path, by beats')];
out.push(el('div',{className:'mvbtns'},btn(ed.playing?'＋ Point here':`＋ Point at ${beatName(snap(ed.t))}`,()=>{play(false);ed.t=snap(ed.t);addNode(ed.t);ed.dirty=true;},{id:'mvAdd',disabled:!!tieOf(ed.i)}),btn('Delete point',()=>{remove();ed.dirty=true;},{disabled:!q||ends})));
if(q){const setQ=(f,token)=>change(m=>f(m.people[ed.i].path[n]),{token});
const kind=q.a!=null?'fixed':q.look!=null?String(q.look):ends?'way':'';out.push(row('Facing',pickOne([...(ends?[]:[['','Turning smoothly']]),['fixed','This way exactly'],...looks(ed.i)],kind,v=>setQ(z=>{const a=S().people[ed.i].a(T[n]);delete z.a;delete z.look;if(v==='fixed')z.a=a;else if(v)z.look=lookAt(v);}))));
if(q.a!=null&&n>0){const more=by=>{const from=n;change(m=>{m.people[ed.i].path.forEach((z,k)=>{if(k>=from&&z.a!=null)z.a+=by*2*Math.PI;});});ed.dirty=true;};out.push(row('Spin',el('div',{className:'mvbtns'},btn('↻ 1 more',()=>more(-1),{title:'Another whole turn clockwise by here'}),btn('↺ 1 more',()=>more(1),{title:'Another whole turn counter-clockwise by here'}))));}
if(!ends)out.push(tickBox('Stop here for a moment',!!q.stop,on=>setQ(z=>{if(on){z.stop=true;delete z.vx;delete z.vy;}else delete z.stop;})));
out.push(fold('Exact beat, place and curve',...(ends?[]:[row('On beat',num(T[n]+1,v=>{setQ(z=>{z.t=Math.max(T[n-1]+0.1,Math.min(T[n+1]-0.1,v-1));z.pin=true;});ed.t=S().people[ed.i].T[n];},{min:1,max:B()+1,step:0.25})),tickBox('Keep it on that beat (if not, it’s timed by how far it is from the others)',!!q.pin,on=>setQ(z=>{if(on){z.t=T[n];z.pin=true;}else delete z.pin;}))]),
row('Place',el('div',{className:'two'},num(q.x,v=>{setQ(z=>{z.x=v;});fit();},{'aria-label':'Metres across the hall from the middle',title:'Metres across the hall from the middle'}),num(q.y,v=>{setQ(z=>{z.y=v;});fit();},{'aria-label':'Metres up the hall from the middle',title:'Metres up the hall from the middle'}))),
...(q.a!=null?[row('Turned',slider(wrapA(q.a),-Math.PI,Math.PI,(v,token)=>setQ(z=>{z.a=Math.round((q.a-v)/(2*Math.PI))*2*Math.PI+v;},token),'Which way they face'))]:[]),
...(ends?[]:[tickBox('Shape the curve here by hand',q.vx!=null,on=>setQ(z=>{if(on){const a=S().people[ed.i].pos(T[n]-0.05),b=S().people[ed.i].pos(T[n]+0.05);z.vx=(b.x-a.x)/0.1;z.vy=(b.y-a.y)/0.1;delete z.stop;}else{delete z.vx;delete z.vy;}}))])));
}
if(ed.move.size>1)out.push(...sideTie());
const same=w.path.every(z=>z.look!=null&&z.look===w.path[0].look)?String(w.path[0].look):'';out.push(el('h3',{textContent:'All along the path'}),row('Facing',pickOne([['','Point by point'],...looks(ed.i)],same,v=>change(m=>{const P=S().people[ed.i];m.people[ed.i].path.forEach((z,k)=>{if(v){delete z.a;z.look=lookAt(v);}else{delete z.look;z.a=P.a(P.T[k]);}});}))),el('div',{className:'mvbtns'},btn('Fewer points',()=>{const was=me().path.length;ed.node=null;const m=Contra.fewerNodes(ed.move,ed.i,0.08);if(m===ed.move)say('Every point here is needed to keep the path as it is.');else{become(m);say(`${was} points are ${me().path.length} now, and the path is as it was, to within a hand’s width.`);}ed.dirty=true;},{title:'Leaves out the points the path would hardly change without',disabled:w.path.length<3}),btn('Walk it at an even pace',()=>{change(m=>{for(const z of m.people[ed.i].path){delete z.pin;delete z.vx;delete z.vy;}});ed.dirty=true;},{title:'Lets go of every beat on this path, so it’s timed by distance alone'})));
return out;
}
const TIE_WORDS={behind:'Right behind them',left:'At their left side',right:'At their right side',facing:'Facing them'},across=(p,q)=>p.t0<q.t1-0.02&&q.t0<p.t1-0.02,alike=(p,q)=>p.a===q.a&&p.b===q.b&&near(p.t0,q.t0,0.02);
function setTie(was,next,token){
const m=ed.move,all=q=>(q?[q,...(m.sym?twins(m,q.a).map(T=>({...q,a:T.map(q.a),b:T.map(q.b)})):[])]:[]),old=all(was);let add=all(next),loose=false;
if(add.some(p=>add.some(q=>p.a===q.b&&across(p,q)))){add=[next];loose=true;}
change(z=>{z.ties=[...(z.ties||[]).filter(q=>!old.some(p=>alike(p,q))&&!add.some(p=>across(p,q)&&(p.a===q.a||p.a===q.b&&p.b===q.a))),...add];if(loose)delete z.sym;},{who:null,token});ed.dirty=true;
if(loose)say('The two halves of this move don’t match any more: one goes with the other instead.');
}
function startTie(b){
const a=ed.i,n=B(),P=S().people,away=t=>{const p=P[a].pos(t),q=P[b].pos(t);return Math.hypot(p.x-q.x,p.y-q.y);},t=ed.t>n-1?0:snap(ed.t),p=P[a].at(t),q=P[b].at(t),x=(p.x-q.x)*Math.cos(q.a)+(p.y-q.y)*Math.sin(q.a),y=(p.y-q.y)*Math.cos(q.a)-(p.x-q.x)*Math.sin(q.a);
const how=away(t)>1.6?'behind':Math.abs(y)>Math.abs(x)?(y>0?'left':'right'):x>0&&Math.cos(p.a-q.a)<0?'facing':'behind',close=t=>Math.abs(away(t)-Contra.TIE_GAP[how])<0.2;
ed.node=null;setTie(null,{a,b,how,gap:Contra.TIE_GAP[how],t0:t>=1?t:close(0)?0:Math.min(1,n/4),t1:close(n)?n:Math.max(n-1,n*0.75)});if(!tieOf(a))ed.t=Math.min(n,(ed.move.ties||[]).find(q=>q.a===a).t0+0.5);say(`${Them(a)} goes with ${themOf(b)} now. Drag either of them, and both go.`);
}
function sideTie(){
const out=[el('h3',{textContent:'Move as one'})],mine=(ed.move.ties||[]).filter(q=>q.a===ed.i),q=tieOf(ed.i)||mine[0]||null,with_=(ed.move.ties||[]).filter(z=>z.b===ed.i),who=ed.move.people.map((p,i)=>i).filter(i=>i!==ed.i),beats=z=>`${beatName(z.t0)} to ${beatName(z.t1)}`;
if(mine.length>1)out.push(chips(mine.map(z=>[`${count(z.t0+1)}–${count(z.t1+1)}`,`With ${nameOf(z.b)}, ${beats(z)}`]),mine.indexOf(q),k=>{ed.t=mine[k].t0+0.25;ed.node=null;play(false);},'When they go with somebody'));
if(q){const set=(o,token)=>setTie(q,{...q,...o},token);out.push(row('Goes with',pickOne([['','Nobody'],...who.map(i=>[i,nameOf(i)])],q.b,v=>(v===''?setTie(q,null):set({b:+v})))),row('How',pickOne(Object.entries(TIE_WORDS),q.how,v=>set({how:v,gap:Contra.TIE_GAP[v]}))),row('How close',slider(q.gap,0.35,1.4,(v,token)=>set({gap:v},token),'How far apart they are')),
row('From beat',num(q.t0+1,v=>set({t0:Math.max(0,Math.min(v-1,q.t1-0.5))}),{min:1,max:B()+1,step:0.5})),row('To beat',num(q.t1+1,v=>set({t1:Math.min(B(),Math.max(v-1,q.t0+0.5))}),{min:1,max:B()+1,step:0.5,title:`The end is ${plain(B()+1)}: when beat ${plain(B())} is over`})),el('div',{className:'mvbtns'},btn('Let them go their own way',()=>setTie(q,null),{title:'Their path stays as it is now, with points of its own'}),...(tieOf(ed.i)?[]:[btn(`Go with somebody from ${beatName(snap(ed.t))}`,()=>startTie(q.b))])));}
else out.push(row('Goes with',pickOne([['','Nobody'],...who.map(i=>[i,nameOf(i)])],'',v=>{if(v!==''){play(false);startTie(+v);}})),el('p',{className:'mvok',textContent:'Choose somebody, and the two move as one: right behind them, beside them or facing them.'}));
for(const z of with_)out.push(btn(`${nameOf(z.a)} goes with them, ${beats(z)}`,()=>{ed.i=z.a;ed.node=null;ed.t=Math.max(z.t0,Math.min(z.t1,ed.t));play(false);heads();ed.dirty=true;},{className:'mvbad mvhold'}));return out;
}
function sideHands(){
const m=ed.move,out=[],h=ed.hold!=null&&m.holds[ed.hold],who=m.people.map((p,i)=>i).filter(i=>i!==ed.i),other=who.includes(ed.with)?ed.with:who.length?(p=>who.slice().sort((a,b)=>p(a)-p(b))[0])(i=>{const a=S().people[i].pos(ed.t),b=S().people[ed.i].pos(ed.t);return Math.hypot(a.x-b.x,a.y-b.y);}):null;
if(m.size>1){
const a=ed.i,t=snap(ed.t,0.25),ring=round(),next=ring.map((i,k)=>({a:i,ah:'L',b:ring[(k+1)%ring.length],bh:'R'})),[l,r]=roleOf(a)==='L'||roleOf(other)!=='L'?[a,other]:[other,a],on=q=>q.t0<=t+0.02&&q.t1>t+0.02;
const GRIPS={'Right hands':[{a,ah:'R',b:other,bh:'R'}],'Left hands':[{a,ah:'L',b:other,bh:'L'}],'Both hands':[{a,ah:'L',b:other,bh:'R'},{a,ah:'R',b:other,bh:'L'}],'Nearest hands':[{a,ah:'near',b:other,bh:'near'}],'Swing hold':[{a:l,ah:'L',b:r,bh:'R'},{a:l,ah:'R',b:r,bh:'back'},{a:r,ah:'L',b:l,bh:'shoulderR'}]};
const held=m.holds.filter(q=>on(q)&&(q.a===a&&q.b===other||q.a===other&&q.b===a)),now=held.map(holdKey).sort().join('|'),is=L=>L.map(holdKey).sort().join('|')===now;
out.push(el('h3',{textContent:'Holding hands'}));if(who.length>1)out.push(row('With',pickOne(who.map(i=>[i,nameOf(i)]),other,v=>{ed.with=+v;})));
out.push(el('p',{className:'mvok',textContent:held.length?`${ed.playing?'Now':`At ${beatName(t)}`}, they hold on from ${beatName(Math.min(...held.map(q=>q.t0)))} to ${beatName(Math.max(...held.map(q=>q.t1)))}. Choose another way to change it:`:`Take hands ${ed.playing?'from here':t>B()-0.75||t<0.02?'from the start':`by ${beatName(t)}`}:`}));
out.push(el('div',{className:'mvbtns mvgrips'},...Object.entries(GRIPS).map(([n,L])=>btn(n,()=>{play(false);join(L,other);},{'aria-pressed':String(!!held.length&&is(L))})),...(held.length?[btn('Let go',()=>{play(false);join([],other);}),btn('Hold on all the way through',()=>{play(false);const all=new Set(everyTwin(held).map(holdKey));change(q=>{for(const z of q.holds)if(all.has(holdKey(z))&&on(z)){z.t0=0;z.t1=q.beats;}},{who:null});ed.dirty=true;})]:[]),...(m.size>2?[btn('A ring',()=>{play(false);join(next);}),btn('Right-hand star',()=>{play(false);join(ring.map(i=>({a:i,ah:'R',b:null})));}),btn('Left-hand star',()=>{play(false);join(ring.map(i=>({a:i,ah:'L',b:null})));})]:[])));
if(m.holds.length)out.push(el('p',{className:'mvok',textContent:'All the hands held in this move:'}),...m.holds.map((q,n)=>btn(`${holdName(q)} · ${beatName(q.t0)} to ${beatName(q.t1)}`,()=>{ed.hold=n===ed.hold?null:n;ed.key=null;if(ed.hold!=null){ed.t=q.t0+Math.min(1,(q.t1-q.t0)/2);play(false);}ed.dirty=true;},{className:'mvbad mvhold','aria-pressed':String(n===ed.hold)})));
if(h)out.push(row('Hand',pickOne(Object.entries(HANDS).map(([v,t])=>[v,`${nameOf(h.a)}’s ${t}`]),h.ah,v=>setHold({ah:v}))),...(h.b==null?[]:[row('Holds',pickOne(Object.entries(SPOTS).map(([v,t])=>[v,`${nameOf(h.b)}’s ${t}`]),h.bh,v=>setHold({bh:v})))]),row('From beat',num(h.t0+1,v=>setHold({t0:Math.max(0,Math.min(v-1,h.t1-0.25))}),{min:1,max:B()+1,step:0.25})),row('To beat',num(h.t1+1,v=>setHold({t1:Math.min(B(),Math.max(v-1,h.t0+0.25))}),{min:1,max:B()+1,step:0.25,title:`The end is ${plain(B()+1)}: when beat ${plain(B())} is over`})),row('Height',pickOne(h.z&&!HEIGHTS.some(z=>+z[0]===h.z)?[...HEIGHTS,[String(h.z),`${Math.round(h.z*100)} cm`]]:HEIGHTS,h.z||'',v=>setHold({z:v?+v:null}))),el('div',{className:'mvbtns'},btn('Let go',()=>{dropHold();ed.dirty=true;})));
}
const K=me()[ed.hand]||[],k=ed.key!=null&&K[ed.key],nm=m.size>1?`${nameOf(ed.i)}’s `:'The ';out.push(el('h3',{textContent:`${nm}free hands`}),el('div',{className:'seg',role:'group','aria-label':'Which hand'},...['L','R'].map(x=>btn(x==='L'?'Left hand':'Right hand',()=>{ed.hand=x;ed.key=null;ed.dirty=true;},{'aria-pressed':String(ed.hand===x)}))));
if(K.length)out.push(chips(K.map((q,n)=>[plain(q.t+1),`At ${beatName(q.t)}`]),ed.key,n=>{ed.key=n;ed.hold=null;ed.t=K[n].t;play(false);},'Where the hand goes, by beats'));
out.push(row(k?'Put it':`At ${beatName(snap(ed.t,0.25))}`,pickOne([['',k?'Another way…':'Put it…'],...Object.keys(POSES).map(p=>[p,p])],'',p=>{if(!p)return;play(false);if(handAt(ed.i,ed.hand).held){say('That hand is holding on at this beat.');return;}const[f,s,z]=POSES[p];setHand(ed.hand,ed.t,{f,s,z});})));
if(k){const set=(o,token)=>{setHand(ed.hand,k.t,{...(me()[ed.hand][ed.key]||k),...o},token);};out.push(row('Forward',slider(k.f,-0.35,0.62,(v,t)=>set({f:v},t),'How far forward')),row('Out',slider(k.s,-0.3,0.76,(v,t)=>set({s:v},t),'How far out to the side')),row('Up',slider(k.z,0.6,1.92,(v,t)=>set({z:v},t),'How high')));}
out.push(el('div',{className:'mvbtns'},btn('Delete this',()=>{remove();ed.dirty=true;},{disabled:!k}),btn('Leave this hand alone',()=>{const h=ed.hand;ed.key=null;change(q=>{delete q.people[ed.i][h];});ed.dirty=true;},{disabled:!K.length})));return out;
}
function sideFeet(){
const F=me().feet,out=[el('h3',{textContent:ed.move.size>1?`${nameOf(ed.i)}’s feet`:'The feet'})];
if(!F||!F.length)return[...out,el('p',{textContent:'The feet step by themselves, on the beat, wherever the path goes. For a balance, a kick, or a step of your own, write the steps out: you’ll get the ones being danced now, to change as you like.'}),el('div',{className:'mvbtns'},btn('Write out the steps',()=>{writeSteps();ed.step=0;if(me().feet)ed.t=me().feet[0].t;play(false);ed.dirty=true;},{className:'primary'}),btn('Start with none',()=>{play(false);addStep();ed.dirty=true;}))];
const q=ed.step!=null&&F[ed.step],set=(o,token)=>change(m=>{Object.assign(m.people[ed.i].feet[ed.step],o);},{token});out.push(chips(F.map((s,n)=>[`${s.h==='L'?'L':'R'}${plain(s.t+1)}`,`Step ${n+1}: the ${s.h==='L'?'left':'right'} foot, at ${beatName(s.t)}`]),ed.step,n=>{ed.step=n;ed.t=F[n].t;play(false);},'Steps'),el('div',{className:'mvbtns'},btn(ed.playing?'＋ Step here':`＋ Step at ${beatName(snap(ed.t,0.25))}`,()=>{play(false);addStep();ed.dirty=true;}),btn('Delete step',()=>{remove();ed.dirty=true;},{disabled:!q})));
if(q)out.push(row('Foot',pickOne([['L','Left'],['R','Right']],q.h,v=>set({h:v}))),row('Does what',pickOne([['step','Steps, and takes the weight'],['touch','Touches the floor'],['kick','Kicks, low']],q.kind||'step',v=>set({kind:v}))),row('On beat',num(q.t+1,v=>{set({t:Math.max(0,Math.min(B(),v-1))});},{min:1,max:B()+1,step:0.25})),row('Forward',slider(q.f,-0.4,0.5,(v,t)=>set({f:v},t),'How far forward')),row('Out',slider(q.s,-0.2,0.5,(v,t)=>set({s:v},t),'How far out to the side')),row('Toes',slider(q.a,-0.35,1.05,(v,t)=>set({a:v},t),'How far the toes turn out')));
out.push(el('div',{className:'mvbtns'},btn('Let the feet step by themselves',()=>{ed.step=null;change(m=>{delete m.people[ed.i].feet;});ed.dirty=true;})));return out;
}
const flip=m=>{const o={L:'R',R:'L',shoulderL:'shoulderR',shoulderR:'shoulderL'};for(const p of m.people){for(const q of p.path){q.x=-q.x;if(q.vx!=null)q.vx=-q.vx;if(q.a!=null)q.a=Math.PI-q.a;}const L=p.L;p.L=p.R;p.R=L;if(!p.L)delete p.L;if(!p.R)delete p.R;for(const q of p.feet||[])q.h=o[q.h];}for(const h of m.holds){h.ah=o[h.ah]||h.ah;h.bh=o[h.bh]||h.bh;}for(const q of m.ties||[])q.how={left:'right',right:'left'}[q.how]||q.how;};
const stretch=(m,b)=>{const k=b/m.beats,T=S().people.map(q=>q.T);m.beats=b;m.people.forEach(p=>{for(const q of p.path){q.t*=k;if(q.vx!=null){q.vx/=k;q.vy/=k;}}for(const f of['L','R','feet'])for(const q of p[f]||[])q.t*=k;});for(const h of[...m.holds,...(m.ties||[])]){h.t0*=k;h.t1*=k;}};
let sure=false;
function sideMove(){
const m=ed.move,out=[],P=problems(),bad=P.slice(0,8);out.push(el('h3',{textContent:'Can it be danced?'}));if(!P.length)out.push(el('p',{className:'mvok',textContent:'Yes: nobody runs, bumps into anyone, or reaches further than arms go.'}));else out.push(...bad.map(p=>btn(p.text.replace(/\b(Lark|Robin|lark|robin)( \d)?/g,(x,w,n)=>{const R=roleSet(),t=/lark/i.test(w)?R[2]:R[3];return(/[a-z]/.test(w[0])?t.toLowerCase():t)+(n||'');}),()=>{ed.t=p.t;if(p.who[0]!=null)ed.i=p.who[0];play(false);ed.dirty=true;heads();},{className:`mvbad ${p.level}`})),P.length>8?el('p',{className:'mvok',textContent:`And ${P.length-8} more.`}):null);
const set=f=>change(f,{who:null});out.push(el('h3',{textContent:'The whole move'}),row('Beats',num(m.beats,v=>{const b=Math.max(1,Math.min(64,Math.round(v*2)/2));set(q=>stretch(q,b));},{min:1,max:64,step:1,id:'mvBeats'})));
if(m.size!==4&&m.size!==8)out.push(row('Usually by',pickOne(Contra.MOVE_WHO[m.size].filter(w=>!/^(heads|sides|along|across)$/.test(w)).map(w=>[w,roleWords(w==='four'?'three of a hands-four':w==='lines'?'lines of three':WHO_LABEL[w]||w)]),m.who,v=>set(q=>{q.who=v;}))));
if(canMatch(m))out.push(tickBox(m.size===2?'The other one does the same, half way round':m.size===4?'Whoever’s opposite does the same, half way round':'Every couple does the same, a quarter further round',!!m.sym,on=>change(q=>{if(on)q.sym=true;else delete q.sym;if(on&&m.size>2)for(const i of[ed.i,m.people.findIndex(p=>p.key[0]!==me().key[0])])if(i>=0)match(q,i);})));
if(m.size===2||m.size===4)out.push(tickBox('Either role can dance either part',!!m.any,on=>set(q=>{if(on)q.any=true;else delete q.any;})));
out.push(row('About it',el('textarea',{value:roleWords(m.about),maxLength:400,placeholder:'What it feels like, or how to teach it',readOnly:ed.kind!=='mine',onchange:e=>set(q=>{q.about=e.target.value;})})));
out.push(el('div',{className:'mvbtns'},btn('Mirror it',()=>{set(flip);fit();ed.dirty=true;},{title:'Left becomes right, for everybody'}),btn('Copy it as text',async e=>{const text=`${m.name}, ${m.beats} beats${ed.sig?`\n${ed.sig}`:''}\n${Contra.packMove(m)}`;try{await navigator.clipboard.writeText(text);say('Copied: paste it anywhere to keep it or send it.');}catch(x){window.prompt('Copy this:',text);}}),...(ed.kind==='mine'?[btn('Make a copy',asMine),btn(sure?'Really delete it?':'Delete',async()=>{if(!sure){sure=true;ed.dirty=true;setTimeout(()=>{if(sure){sure=false;ed.dirty=true;}},4000);return;}sure=false;clearTimeout(later);later=null;const gone=ed.move;await moveBox.del(gone.id);ed.move=null;const l=moveBox.all()[0];if(l)openMine(l.id);else openBasic('Swing');ed.note=`Deleted “${gone.name}”.`;heads();$('mvSub').append(' ',btn('Undo',async()=>{await moveBox.put(gone);openMine(gone.id);list();}));list();})]:[])));
return out;
}
function side(){ed.dirty=false;const box=$('mvSide'),top=box.scrollTop,had=document.activeElement&&box.contains(document.activeElement)?[...box.querySelectorAll('button, input, select, textarea')].indexOf(document.activeElement):-1;box.replaceChildren(...(ed.tab==='path'?sidePath():ed.tab==='hands'?sideHands():sideFeet()),...sideMove().filter(Boolean));box.scrollTop=top;if(had>=0){const f=box.querySelectorAll('button, input, select, textarea')[had];if(f)f.focus({preventScroll:true});}sideAt=Math.round(ed.t*4);}
let sideAt=0;
let tipUntil=0;const say=text=>{$('mvTip').textContent=text;tipUntil=performance.now()+5000;};
const hint=()=>{const w=themOf(ed.i),others=ed.move.size>1?' Tap anybody else to change theirs.':'';
if(ed.tab==='hands')return ed.move.size>1?'Drag a hand onto somebody else’s to hold it, or anywhere else to put it there. Drag a held hand away to let go.':'Drag a hand to put it somewhere at this beat.';if(ed.tab==='feet')return'Drag a footprint to move a step; the handle turns the toes.';
if(ed.tool==='draw')return`Draw where ${w} goes, from ${beatName(drawFrom())} to the end.`;const q=tieOf(ed.i);if(q)return`${Them(ed.i)} goes with ${themOf(q.b)} here. Drag either of them, and both go.`;return`Drag ${w} to where they should be at ${beatName(ed.t)}. The path bends to follow.${others}`;};
function play(on){if(on&&ed.move&&ed.t>=B()-0.01)ed.t=0;if(ed.playing!==on)ed.dirty=true;ed.playing=on;$('mvPlay').textContent=on?'Pause':'Play';$('mvPlay').setAttribute('aria-pressed',String(on));}
function tick(dt,bps){
if(!showing()||!ed.move)return;const n=B();if(ed.playing){ed.t+=dt*bps*+$('mvSpeed').value;if(ed.t>n+1.2)ed.t=0;}const t=Math.min(ed.t,n),c=stage(),was=ed.t;ed.t=t;
const solid=in3D&&(three||make()).on;(solid?three:flat).draw(c,t,{trailFrom:t,focusId:c.dancers[ed.i].id,bounds:solid?ed.bounds:shown(),hands:true});
ink();drawTime();$('mvBeat').textContent=t>=n-0.01?'The end':`Beat ${Math.floor(t+1e-6)+1} of ${n}`;const now=performance.now();if(now>tipUntil){const h=ed.playing||drag||ed.undo.length>4?(ed.tool==='draw'&&ed.tab==='path'&&!ed.playing&&!drag?hint():''):hint();if($('mvTip').textContent!==h)$('mvTip').textContent=h;}
const typing=document.activeElement&&$('mvSide').contains(document.activeElement)&&(document.activeElement.type==='range'&&ed.token||/^(text|number|textarea)$/.test(document.activeElement.type)&&!ed.dirty);if(!drag&&!slide&&!typing&&(ed.dirty&&!ed.token||!ed.playing&&Math.round(t*4)!==sideAt))side();ed.t=was;
}
let three=null,in3D=false;
const make=()=>{three=new View3D($('mvFloor'),{stage:false,roles:true,before:$('mvInk'),keep:'contra.view3d.moves',onPick:()=>null});three.show(true);return three;};
const show3D=on=>{in3D=on;$('mvFloor').classList.toggle('in3d',on);$('mv3d').setAttribute('aria-pressed',String(on));$('mv3d').disabled=$('view3d').disabled;if(three)three.show(on);};
const zoom=k=>{if(in3D&&three)three.nearer(k);else ed.zoom=Math.max(1,Math.min(5,ed.zoom*k));};
const DEF=Contra.DEFAULTS,gx=DEF.partnerGap/2,gy=DEF.neighborGap/2,up=Math.PI/2,turn4=(x,y,a,k)=>{const c=Math.cos(k*up),s=Math.sin(k*up);return[x*c-y*s,x*s+y*c,a+k*up];};
const STARTS={1:[['Facing up the hall',[[0,0,up]]]],2:[['Facing each other',[[-gx*0.9,0,0],[gx*0.9,0,Math.PI]]],['Side by side',[[-0.32,0,up],[0.32,0,up]]],['Close, as for a swing',[[-0.24,0,0],[0.24,0,Math.PI]]]],3:[['In a line of three',[[-0.7,0,up],[0,0,up],[0.7,0,up]]],['In a ring',[0,1,2].map(k=>[0.75*Math.cos(up+k*2.094),0.75*Math.sin(up+k*2.094),up+k*2.094+Math.PI])]],
4:[['Facing across, in a hands-four',[[gx,gy,Math.PI],[-gx,gy,0],[-gx,-gy,0],[gx,-gy,Math.PI]]],['In a ring',[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>[x*0.68,y*0.68,Math.atan2(-y,-x)])],['Facing their neighbors',[[gx,gy,-up],[-gx,gy,-up],[-gx,-gy,up],[gx,-gy,up]]],['In a line of four',[[-0.35,0,up],[0.35,0,up],[1.05,0,up],[-1.05,0,up]].map(([x,y,a],i)=>[[-1.05,-0.35,1.05,0.35][i],y,a])]],8:[['In a square',null]]};
const square=()=>{const c=Contra.compile(Contra.parseDance('FormationBase: Square\nA1\n(8) Circle left once'),{lines:1,sets:1,passes:1,loop:false}),all=c.dancers.map(d=>c.start[d.id]),x=all.reduce((s,p)=>s+p.x,0)/8,y=all.reduce((s,p)=>s+p.y,0)/8;return Contra.MOVE_KEYS[8].map(k=>{const p=c.start[c.dancers.find(d=>d.num===+k[1]&&(d.role==='lark')===(k[0]==='L')).id];return[p.x-x,p.y-y,p.a];});};
let size=2;const ENDS={same:'Where they began',trade:'In each other’s places',left:'One place to the left',right:'One place to the right',across:'Opposite where they began'};
function newForm(){
$('mnSize').replaceChildren(...[[1,'One'],[2,'Two'],[3,'Three'],[4,'Four'],[8,'A square']].map(([n,t])=>btn(t,()=>{size=n;newForm();},{'aria-pressed':String(n===size)})));$('mnFrom').replaceChildren(...STARTS[size].map(([t],i)=>new Option(t,i)));$('mnTo').replaceChildren(...(size===1?['same']:size===2?['same','trade']:size===3?['same','left','right']:['same','left','right','across']).map(k=>new Option(ENDS[k],k)));
}
function openNew(){$('mnName').value='';$('mnBeats').value=8;$('mnPaste').value='';$('mnSays').textContent='';newForm();$('moveNewDialog').showModal();$('mnName').focus();}
async function makeNew(){
const from=STARTS[size][+$('mnFrom').value][1]||square(),to=$('mnTo').value,beats=Math.max(1,Math.min(64,+$('mnBeats').value||8)),n=from.length,at=from.map((p,i)=>({i,a:Math.atan2(p[1],p[0])})).sort((x,y)=>x.a-y.a).map(q=>q.i),go=i=>{if(to==='same'||n===1)return i;if(n===2)return 1-i;const k=at.indexOf(i),by=n===8?2:1;return at[(k+(to==='left'?-by:to==='right'?by:n/2)+n)%n];},why=$('mnName').value.trim()&&nameTrouble($('mnName').value,'');
if(why){$('mnName').focus();$('mnName').setCustomValidity(why);$('mnName').reportValidity();return;}
const people=from.map((p,i)=>{const e=from[go(i)],node=(q,a)=>({x:q[0],y:q[1],a}),P=[node(p,p[2]),node(e,p[2]+wrapA(e[2]-p[2]))];if(go(i)!==i&&n===2){const dx=e[0]-p[0],dy=e[1]-p[1],l=Math.hypot(dx,dy)||1;P.splice(1,0,{x:(p[0]+e[0])/2-dy/l*0.3,y:(p[1]+e[1])/2+dx/l*0.3,t:beats/2,pin:true});}if(go(i)!==i&&n>3&&to==='across')P.splice(1,0,{x:(p[0]+e[0])/2-(e[1]-p[1])*0.33,y:(p[1]+e[1])/2+(e[0]-p[0])*0.33,t:beats/2,pin:true});return{key:Contra.MOVE_KEYS[n][i],path:P};});
const m=Contra.tidyMove({id:newMoveId(),name:freeName($('mnName').value||'My move'),beats,size:n,people,sym:false});if(canMatch(m)&&$('mnFrom').selectedIndex!==3){const s=structuredClone(m),i=0;match(s,i);if(n>2)match(s,s.people.findIndex(p=>p.key[0]==='R'));if(s.people.every((p,k)=>p.path.every((q,j)=>m.people[k].path[j]&&Math.hypot(q.x-m.people[k].path[j].x,q.y-m.people[k].path[j].y)<0.03)))m.sym=true;}
$('moveNewDialog').close();const mm=Contra.tidyMove(m);await moveBox.put(mm);start(mm,'mine');play(false);ed.saved='Saved on this device';heads();list();
}
$('mvNew').onclick=openNew;$('moveNewClose').onclick=()=>$('moveNewDialog').close();$('mnMake').onclick=makeNew;$('mnName').oninput=()=>$('mnName').setCustomValidity('');
$('mnTake').onclick=()=>{const q=$('mnPaste').value.match(/[A-Za-z0-9_-]{12,}/g)||[],m=q.map(Contra.unpackMove).find(Boolean);if(!m){$('mnSays').textContent='That isn’t a move, or part of it is missing. Check that all of it was copied.';return;}$('moveNewDialog').close();gift(m);};
function gift(m){setMode('moves',false);$('mvGift').hidden=false;if(!m){document.body.classList.add('at-move');$('mvGiftName').textContent='That link to a move is incomplete.';$('mvGiftSays').textContent=' Ask for it again, and check that all of it was copied.';$('mvGiftKeep').hidden=true;return;}const had=moveBox.get(m.id);$('mvGiftName').textContent=m.name;$('mvGiftSays').textContent=had&&Contra.packMove(had)===Contra.packMove(m)?' You have this move already.':' Someone shared this move with you.';$('mvGiftKeep').hidden=!!had&&Contra.packMove(had)===Contra.packMove(m);start(m,'theirs');ed.gift=m;}
$('mvGiftKeep').onclick=async()=>{const m=ed.gift,had=moveBox.get(m.id),k=Contra.tidyMove({...m,...(had?{id:newMoveId()}:{}),name:freeName(m.name)});$('mvGift').hidden=true;await moveBox.put(k);start(k,'mine');list();};$('mvGiftNo').onclick=()=>{$('mvGift').hidden=true;if(ed.kind==='theirs'&&ed.move===ed.gift)openBasic('Swing');};
$('mvSearch').addEventListener('input',list);$('mvUndo').onclick=()=>step(-1);$('mvRedo').onclick=()=>step(1);for(const b of $('mvTabs').children)b.onclick=()=>{ed.tab=b.dataset.tab;ed.dirty=true;heads();};
for(const b of $('mvTools').querySelectorAll('[data-way]'))b.onclick=()=>{ed.tool=b.dataset.way;if(ed.tool==='draw'){play(false);ed.node=null;}ed.dirty=true;heads();};
$('mvReach').value=ed.reach===Infinity?'all':String(ed.reach);$('mvReach').onchange=()=>{const v=$('mvReach').value;store('contra.moves.reach',v);ed.reach=v==='all'?Infinity:+v;};
$('mvPlay').onclick=()=>play(!ed.playing);const beat=by=>{play(false);const t=ed.t+1e-6;ed.t=Math.max(0,Math.min(B(),by>0?Math.floor(t)+1:Math.ceil(ed.t-1e-6)-1));};$('mvPrev').onclick=()=>beat(-1);$('mvNext').onclick=()=>beat(1);$('mvIn').onclick=()=>zoom(1.35);$('mvOut').onclick=()=>zoom(1/1.35);$('mv3d').onclick=()=>$('view3dBtn').click();
$('mvBack').onclick=()=>{document.body.classList.remove('at-move');play(false);if(SMALL.matches&&showing())scrollTo(0,listAt);};$('mvSnap').value=recall('contra.moves.snap')||'0.5';if(!$('mvSnap').value)$('mvSnap').value='0.5';$('mvSnap').onchange=()=>store('contra.moves.snap',$('mvSnap').value);
$('mvCanvas').addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*0.0015));},{passive:false});
addEventListener('keydown',e=>{
if(!showing()||!ed.move||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&e.target.type!=='range'&&e.target.type!=='checkbox'||document.querySelector('dialog[open]')||!$('tour').hidden)return;const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),nudge={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,1],arrowdown:[0,-1]}[k];
if(mod&&k==='z')step(e.shiftKey?1:-1);else if(mod&&k==='y')step(1);else if(mod)return;
else if(e.altKey&&nudge&&ed.tab==='path'&&ed.node!=null){const d=e.shiftKey?0.1:0.02;become(Contra.pullMove(ed.move,ed.i,S().people[ed.i].T[ed.node],nudge[0]*d,nudge[1]*d,ed.reach),{token:'nudge'});}else if(e.target.type==='range')return;
else if(k===' '){if(e.target.tagName==='BUTTON')return;play(!ed.playing);}else if(k==='arrowleft'||k==='arrowright'){if(three&&e.target===three.cv)return;beat(k==='arrowright'?1:-1);}else if(k==='delete'||k==='backspace'){remove();ed.dirty=true;}else if(k==='escape'){if(ed.tool==='draw'){ed.tool='move';heads();}ed.node=ed.key=ed.step=ed.hold=null;ed.dirty=true;}else if(k==='n'&&e.target.tagName!=='BUTTON'){play(false);ed.t=snap(ed.t);addHere();}else return;e.preventDefault();});
async function enter(){await moveBox.ready();if(!showing())return;list();if(!ed.move){const l=recall('contra.moves.last')||'';if(l.startsWith('my:')&&moveBox.get(l.slice(3)))openMine(l.slice(3));else openBasic(l.startsWith('basic:')&&POOL.some(d=>d.label===l.slice(6))?l.slice(6):'Do-si-do');if(SMALL.matches&&!ed.gift)$('mvBack').onclick();}else{heads();ed.dirty=true;}reveal();}
const leave=()=>{if(ed.playing)play(false);flush();};
return{ed,enter,leave,tick,show3D,open:openMine,basic:(label,m)=>{setMode('moves');openBasic(label,m);},start,gift,list,change,addNode,view:()=>three,redress:()=>{if(three)three.redraw();},find,hits:()=>hits,set:o=>{Object.assign(ed,o);ed.dirty=true;heads();},save,problems};
})();
parts.came('moves');
