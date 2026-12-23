const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// name, watts, hours a day, motor, cycles on and off
const DB=[['LED bulb',10,5],['Tube light',20,5],['Security light',30,11],['Ceiling fan',70,8],['Standing fan',55,8],['LED TV',100,5],['Decoder',20,5],['Wi-Fi router',10,24],['Laptop',65,5],['Desktop computer',200,6],['Phone charger',10,3],['Printer',300,.3],['CCTV system',40,24],['Sound system',100,3],['Games console',150,2],['Fridge',150,8,1,1],['Chest freezer',200,10,1,1],['Inverter AC, 1 HP',900,6],['Standard AC, 1 HP',1000,6,1],['Standard AC, 1.5 HP',1500,6,1],['Water pump, 1 HP',750,.5,1],['Borehole pump, 1.5 HP',1100,1,1],['Washing machine',500,1,1],['Microwave',1200,.3],['Electric kettle',2000,.3],['Iron',1000,.5],['Blender',400,.2,1],['Rice cooker',700,.7],['Hot plate',1500,1],['Water heater',3000,.7],['Hair dryer',1500,.2],['Vacuum cleaner',1000,.3,1]];
const mk=(n,q=1,b=true)=>{const d=DB.find(x=>x[0]===n);return{n,w:d[1],q,h:d[2],m:!!d[3],c:!!d[4],b}};
const PRE={room:[['LED bulb',3],['Standing fan'],['LED TV'],['Laptop'],['Phone charger',2]],
home:[['LED bulb',8],['Ceiling fan',3],['LED TV'],['Wi-Fi router'],['Laptop',2],['Phone charger',3],['Fridge'],['Washing machine',1,false],['Water pump, 1 HP',1,false],['Iron',1,false],['Inverter AC, 1 HP',1,false]],
ac:[['LED bulb',20],['Ceiling fan',5],['LED TV',2],['Wi-Fi router'],['Laptop',3],['Phone charger',5],['CCTV system'],['Fridge'],['Chest freezer'],['Inverter AC, 1 HP',3,false],['Washing machine',1,false],['Water pump, 1 HP',1,false],['Microwave',1,false]],
shop:[['LED bulb',8],['Ceiling fan',2],['Desktop computer',2],['Printer',1,false],['Wi-Fi router'],['CCTV system'],['Fridge']]};
const load=k=>PRE[k].map(a=>mk(...a)).map(r=>k==='home'&&r.n==='LED bulb'?{...r,g:[{q:2,h:11,l:'Outside, at night'}]}:r),DEF={bat:'li',cut:8,days:1,sun:4.5,div:100,mar:25,pan:550},KEY='solar-load-1';
let S={rows:load('home'),o:{...DEF}},undo=null;
const num=(v,lo,hi,d)=>{const x=parseFloat(v);return isFinite(x)?Math.min(hi,Math.max(lo,x)):d};
const opt=()=>{const r={bat:S.o.bat==='pb'?'pb':'li'};for(const k of Object.keys(DEF))if(k!=='bat')r[k]=num(S.o[k],+$(k).min,+$(k).max,DEF[k]);return r};
const f=(x,d=1)=>(+x.toFixed(d)).toLocaleString('en',{maximumFractionDigits:d}),pw=w=>w<1000?f(w,0)+' W':f(w/1000,2)+' kW',ceil=x=>Math.ceil(x-1e-9);
const val=r=>({w:num(r.w,0,1e5,0),q:num(r.q,0,999,0),h:num(r.h,0,24,0)});
// r.g holds groups taken out of the total quantity: {q, h, l: where}. The rest run for r.h hours.
const parts=r=>{const v=val(r);let left=v.q;const p=(r.g||[]).map(g=>{const q=Math.min(left,num(g.q,0,999,0));left-=q;return{q,h:num(g.h,0,24,0)}});return[...p,{q:left,h:v.h}]};
const kwh=r=>parts(r).reduce((t,p)=>t+p.q*p.h,0)*val(r).w/1000;
const SIZES=[1,1.5,2,3,4,5,6,8,10,12,15,20];
function size(rows,o,hrs){
 let all=0,big=0,one=0,e=0;
 for(const r of rows){const v=val(r),t=v.w*v.q;if(!t)continue;all+=t;one=Math.max(one,v.w);if(r.m)big=Math.max(big,v.w);
  for(const p of parts(r))e+=v.w*p.q*(hrs?(r.c?p.h*hrs/24:Math.min(p.h,hrs)):p.h)/1000}
 if(!all)return null;
 const run=Math.max(all*o.div/100,one),peak=run+2*big,need=Math.max(run*(1+o.mar/100),peak/2)/1000;
 let kw=SIZES.find(s=>s>=need-1e-9),n=1;if(!kw){kw=[10,12,15,20].find(s=>need/s<=3)||20;n=ceil(need/kw)}
 const tot=kw*n,store=e*(hrs?1:o.days)/.9,li=o.bat==='li',dod=li?.9:.5,rate=li?.5:.2;
 const byE=store/dod,byP=run/1000/.9/rate,req=Math.max(byE,byP),V=tot>3||(tot===3&&req>10)?48:tot<=1.5&&req<=3?12:24;
 let b;
 if(li){const v=V/12*12.8,base=v/10;b=(V===48?[1,2,3]:[1,2]).map(m=>{const c=ceil(req/(base*m));return{c,ah:m*100,v,k:c*m*base,s:c*m+c*.5}}).sort((a,z)=>a.s-z.s)[0];b.t=`${b.c} × ${f(v)} V ${b.ah} Ah lithium`}
 else{const st=ceil(req/(V*.2)),ser=V/12;b={c:st*ser,k:st*V*.2,t:`${st*ser} × 12 V 200 Ah lead-acid`,s2:ser>1||st>1?`${st} ${st>1?'strings':'string'} of ${ser}`:'',st}}
 const pw=e/.9*1000/(o.sun*.75),pn=ceil(pw/o.pan);
 return{all,run,peak,e,kw,n,tot,V,b,byP:byP>byE,use:b.k*dod*.9,pn,pk:pn*o.pan/1000}}
const inv=r=>(r.n>1?r.n+' × ':'')+f(r.kw)+' kW';
function scene(id,r,grid){
 let s=`<circle cx="${grid?352:60}" cy="36" r="22" fill="${grid?'#ffd23f':'#fff3c4'}"/>`;
 s+=grid?'<path d="M0 206Q90 188 190 204T400 196V236H0Z" fill="var(--land)"/><path d="M42 214V74M22 88H62M26 102H58" stroke="#4a3527" stroke-width="6" fill="none"/><path d="M24 86Q80 130 134 138M60 86Q100 122 134 138" stroke="#13212c" stroke-width="1.5" fill="none"/>'
 :'<path d="M0 176Q60 118 130 164T290 150T400 168V236H0Z" fill="#c98412"/><path d="M0 206Q90 188 190 204T400 196V236H0Z" fill="var(--land)"/><path d="M48 212V172" stroke="#4a3527" stroke-width="7"/><path d="M48 104C78 104 84 146 72 166Q48 186 24 166C12 146 18 104 48 104Z" fill="#24573a"/><path d="M48 104C78 104 84 146 72 166Q62 176 48 178Z" fill="#1a4430"/>';
 s+='<path d="M134 122H356V216H134Z" fill="var(--wall)"/><path d="M320 122H356V216H320Z" fill="#c4ced3"/><path d="M134 122H356V130H134Z" fill="#13212c" opacity=".18"/><path d="M116 124L146 48H344L374 124Z" fill="#9c3f2b"/><path d="M116 124H374V129H116Z" fill="#6f2a1c"/>';
 const n=r?Math.min(r.pn,12):0;
 for(let i=0;i<n;i++){const row=i/6|0,c=i%6,a=54+row*33,z=a+29,x=(k,y)=>{const t=(y-48)/76;return 160-26*t+(k*(170+52*t)/6)};
  s+=`<path d="M${x(c+.05,a)} ${a}H${x(c+.95,a)}L${x(c+.95,z)} ${z}H${x(c+.05,z)}Z" fill="#17345c" stroke="#dfe8ec" stroke-width="1.2"/><path d="M${x(c+.5,a)} ${a}L${x(c+.5,z)} ${z}M${x(c+.05,(a+z)/2)} ${(a+z)/2}H${x(c+.95,(a+z)/2)}" stroke="#6f94bd" stroke-width=".8"/>`}
 s+=`<path d="M184 129V146M222 176H244V196" stroke="#d8361b" stroke-width="3" fill="none"/><rect x="146" y="146" width="78" height="50" rx="5" fill="#f3f5f6" stroke="#13212c" stroke-width="1.8"/><rect x="153" y="152" width="64" height="24" rx="2" fill="#13212c"/><text x="185" y="169" text-anchor="middle" fill="#fff" style="font-size:14px">${r?f(r.tot)+' kW':'–'}</text><path d="M156 186H186" stroke="#13212c" stroke-width="2"/><circle cx="211" cy="186" r="3.5" fill="#d8361b"/>`;
 const b=r?Math.min(r.b.c,8):0,cols=Math.ceil(b/2);
 for(let i=0;i<b;i++){const x=234+(i/2|0)*20,y=192-(i%2)*24;s+=`<rect x="${x}" y="${y}" width="18" height="22" rx="2" fill="#24313a" stroke="#8b9aa3"/><path d="M${x+4} ${y+6}H${x+14}" stroke="#ffd23f" stroke-width="2.5"/>`}
 if(r)s+=`<text x="234" y="${160}" fill="#13212c" style="font-size:14px">${f(r.b.k)} kWh</text>`;
 $(id).innerHTML=s}
function out(id,r,grid,o){
 if(!r){$(id).innerHTML=`<div><dd><b>No load yet</b><span>${grid&&S.rows.length?'Tick “In basic” for the appliances to keep on in a power cut.':'Add an appliance below to size this system.'}</span></dd></div>`;return}
 $(id).innerHTML=`<div><dt>Load covered</dt><dd><b>${pw(r.all)}</b><span>${f(r.e,2)} kWh ${grid?`over ${f(o.cut)} hours`:'a day'}</span></dd></div>
<div><dt>Inverter</dt><dd><b>${inv(r)}</b><span>${grid?'Hybrid':'Off-grid or hybrid'}, pure sine wave, ${r.V} V battery${r.n>1?', parallel-capable':''}</span></dd></div>
<div><dt>Battery</dt><dd><b>${f(r.b.k)} kWh</b><span>${r.b.t}${r.b.s2?', '+r.b.s2:''}. ${f(r.use)} kWh usable.${r.byP?' Sized by the running load, not the hours.':''}${r.b.st>3?' That is many strings in parallel, so lithium is a better fit.':''}</span></dd></div>
<div><dt>Solar panels</dt><dd><b>${f(r.pk,2)} kW</b><span>${r.pn} × ${f(o.pan,0)} W</span></dd></div>`}
let last='';
function calc(){
 const o=opt(),a=size(S.rows,o,0),b=size(S.rows.filter(r=>r.b),o,o.cut);
 $('tw').textContent=pw(a?a.all:0);$('te').textContent=f(a?a.e:0,2)+' kWh';$('ts').textContent=pw(a?a.peak:0);
 $('bd').textContent=`Grid connected. Ticked appliances last ${f(o.cut)} hours.`;$('od').textContent=`No grid. Runs everything, with ${f(o.days)} ${o.days===1?'day':'days'} of battery.`;
 scene('bs',b,true);scene('os',a,false);out('bo',b,true,o);out('oo',a,false,o);
 const t=(n,r)=>n+': '+(r?`${inv(r)}, ${f(r.b.k)} kWh`:'no load');
 $('dock').innerHTML=[`Load ${pw(a?a.all:0)}`,t('Basic',b),t('Off grid',a)].map(x=>`<span>${x}</span>`).join('');
 const l=(n,r)=>r?`${n}\n  Load: ${pw(r.all)}, ${f(r.e,2)} kWh\n  Inverter: ${inv(r)}, ${r.V} V\n  Battery: ${f(r.b.k)} kWh (${r.b.t})\n  Panels: ${r.pn} x ${f(o.pan,0)} W`:`${n}: no load`;
 last=`Solar load: ${pw(a?a.all:0)}, ${f(a?a.e:0,2)} kWh a day\n\n${l(`Basic setup (${f(o.cut)} h power cut)`,b)}\n\n${l(`Off grid (${f(o.days)} days of battery)`,a)}`;
 document.querySelectorAll('[data-k]').forEach(e=>e.textContent=f(kwh(S.rows[e.dataset.k]),2));
 S.rows.forEach((r,i)=>{const n=val(r).q,p=parts(r),left=p[p.length-1].q,g=p.length-1;$('more'+i).hidden=n<2&&!g;$('split'+i).hidden=left<1;
  $('rest'+i).textContent=!g?'':left?`The other ${f(left)} ${left===1?'runs':'run'} for ${f(val(r).h,2)} hours a day.`:`All ${f(n)} have their own hours, so “Hours a day” above is not used.`});
 try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}
}
function draw(){
 $('rows').innerHTML=S.rows.map((r,i)=>{const t=(k,l,m,s)=>`<label class="v"><i>${l}</i><input id="${k}${i}" data-i="${i}" data-f="${k}" type="number" min="0" max="${m}" step="${s}" inputmode="decimal" aria-label="${l}, ${esc(r.n)}" value="${esc(r[k])}"></label>`,c=(k,l)=>`<label class="c"><i>${l}</i><input id="${k}${i}" data-i="${i}" data-f="${k}" type="checkbox" aria-label="${l}, ${esc(r.n)}"${r[k]?' checked':''}></label>`;
 return`<div class="item"><div class="row"><label class="n"><i>Appliance</i><input id="n${i}" data-i="${i}" data-f="n" aria-label="Appliance name" value="${esc(r.n)}"></label>${t('w','Watts each',1e5,'any')}${t('q','Quantity',999,1)}${t('h','Hours a day',24,'any')}${c('m','Motor')}${c('b','In basic')}<label class="kwh"><i>kWh a day</i><span data-k="${i}"></span></label><button class="x" data-x="${i}" aria-label="Remove ${esc(r.n)}">×</button></div>${(r.g||[]).map((g,j)=>{const a=(k,l,x)=>`<input id="g${k}${i}_${j}" data-i="${i}" data-j="${j}" data-f="${k}" aria-label="${l}, ${esc(r.n)} group ${j+1}" value="${esc(g[k]??'')}" ${x}>`;
 return`<div class="sub">${a('q','Quantity','type="number" min="1" max="999" step="1" inputmode="numeric"')}<span>of these for</span>${a('h','Hours a day','type="number" min="0" max="24" step="any" inputmode="decimal"')}<span>hours a day</span>${a('l','Where or when','class="w" placeholder="Where, e.g. outside"')}<button class="x" data-x="${i}" data-j="${j}" aria-label="Remove ${esc(r.n)} group ${j+1}">×</button></div>`}).join('')}<div class="more" id="more${i}"><button id="split${i}" data-s="${i}">Set different hours for some</button><span class="soft" id="rest${i}"></span></div></div>`}).join('')||'<p class="row" style="display:block">No appliances yet. Add one above.</p>';
 for(const k in DEF)$(k).value=S.o[k];calc()}
function note(t,u){$('note').textContent=t;undo=u||null;if(u){const b=document.createElement('button');b.id='undo';b.textContent='Undo';b.onclick=()=>{S.rows=undo;note('Restored.');draw()};$('note').append(b)}}
$('add').innerHTML='<option value="">Choose…</option><option value="*">Something else (enter your own)</option>'+DB.map(d=>`<option value="${esc(d[0])}">${esc(d[0])}, ${d[1]} W</option>`).join('');
$('add').onchange=e=>{const v=e.target.value;if(!v)return;S.rows.push(v==='*'?{n:'My appliance',w:100,q:1,h:1,m:false,c:false,b:true}:mk(v));e.target.value='';draw();note(`Added ${v==='*'?'a new row at the end of the list':v}.`);if(v==='*'){const x=$('n'+(S.rows.length-1));x.focus();x.select()}};
$('pre').onchange=e=>{const v=e.target.value;if(!v)return;const old=S.rows;S.rows=load(v);e.target.value='';draw();note('List replaced.',old)};
$('clear').onclick=()=>{const old=S.rows;if(!old.length)return;S.rows=[];draw();note('List cleared.',old)};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(last);note('Results copied.')}catch{note('Your browser blocked copying. Select the results on the page instead.')}};
const at=d=>d.j===undefined?S.rows[d.i]:S.rows[d.i].g[d.j],taken=(r,skip)=>(r.g||[]).reduce((t,g,j)=>t+(j===skip?0:num(g.q,0,999,0)),0);
$('rows').oninput=e=>{const d=e.target.dataset;if(!d.f)return;at(d)[d.f]=e.target.type==='checkbox'?e.target.checked:e.target.value;calc()};
$('rows').onchange=e=>{const d=e.target.dataset,r=S.rows[d.i];if(!'wqh'.includes(d.f||'-'))return;
 let v;
 if(d.j===undefined){v=val(r)[d.f];const t=taken(r);if(d.f==='q'&&v<t){v=t;note(`${r.n}: ${t} already have their own hours, so the total can’t go below ${t}. Remove a group first.`)}}
 else if(d.f==='h')v=num(r.g[d.j].h,0,24,0);
 else{const max=Math.max(1,val(r).q-taken(r,+d.j));v=Math.round(num(r.g[d.j].q,1,999,1));if(v>max){v=max;note(`${r.n}: only ${max} left out of ${f(val(r).q)}. Raise the total quantity to add more.`)}}
 at(d)[d.f]=v;e.target.value=v;calc()};
$('rows').onclick=e=>{const s=e.target.closest('[data-s]');
 if(s){const i=+s.dataset.s,r=S.rows[i];r.g=[...(r.g||[]),{q:1,h:val(r).h,l:''}];draw();const x=$(`gq${i}_${r.g.length-1}`);x.focus();x.select();return}
 const b=e.target.closest('[data-x]');if(!b)return;const old=structuredClone(S.rows),i=+b.dataset.x,r=S.rows[i];
 if(b.dataset.j===undefined){S.rows.splice(i,1);draw();note(`Removed ${r.n}.`,old)}else{r.g.splice(+b.dataset.j,1);draw();note(`${r.n}: group removed. Those now use the normal hours.`,old)}
 $('undo').focus({preventScroll:true})};
$('opts').oninput=e=>{S.o[e.target.id]=e.target.value;calc()};
$('opts').onchange=e=>{if(e.target.id==='bat')return;const v=opt()[e.target.id];S.o[e.target.id]=v;e.target.value=v;calc()};
const start=d=>{let s=d;if(!Array.isArray(s?.rows))try{s=JSON.parse(localStorage.getItem(KEY))}catch{}
 if(Array.isArray(s?.rows))S={rows:s.rows,o:{...DEF,...s.o}};draw()};
start({});
