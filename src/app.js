{
const M=DATA.meta,X=Engine.make(DATA),$=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2','#ec4647'];
const metroI=M.metros.map(m=>M.cells.findIndex(c=>c.id===m));
const n0=n=>n.toLocaleString('en-IN'), inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const big=n=>{const t=(x,d)=>String(+x.toFixed(d));return n>=1e8?t(n/1e6,0)+'M':n>=1e7?t(n/1e6,1)+'M':n>=1e6?t(n/1e6,2)+'M':n>=1e3?t(n/1e3,n<1e4?1:0)+'K':String(Math.round(n))};
const NG='Not given',bigN=n=>n==null?NG:big(n),rs=n=>n==null?NG:'₹'+n;
const pct=x=>{const v=x*100;return v>0&&v<.1?'<0.1%':v<10?+v.toFixed(1)+'%':Math.round(v)+'%'};
const sum=a=>a.reduce((x,y)=>x+y,0);
const splitInt=(total,shares)=>{const s=sum(shares),r=shares.map(x=>x/s*total),f=r.map(Math.floor);let l=total-sum(f);r.map((x,i)=>[x-f[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,l).forEach(([,i])=>f[i]++);return f};
const RANGE=Object.fromEntries(M.incomes.map((x,i)=>[x,M.incomeRanges[i]]));
const states=M.states.filter(s=>!s.startsWith('Other'));
const DEF={
 platform:{n:'Platform',o:['Android','iOS','Web','CTV/Smart TV']}, media:{n:'Media type',o:['Display','Video']},
 env:{n:'Environment',o:['App','OTT','CTV','Web/mWeb']},
 geo:{n:'Geography',g:[['',['National','Top 8 metros']],['One metro',M.metros],['State (includes its metro)',states]],h:'Keeps properties that are strong there, and limits reach to people there.'},
 category:{n:'Content category',o:['Sports','News','Kids','Entertainment','Music','Regional','Finance','Lifestyle','Gaming','Education','Shopping','Utilities']},
 language:{n:'Language',o:M.langs,h:'Picks properties that carry the language. Reach is not cut to one language.'},
 floor:{n:'Floor CPM',r:['floorMin','floorMax'],q:[100,150,200,250],h:'Our estimate of the lowest price worth asking for.'},
 affinity:{n:'Affinity',o:[...new Set(DATA.props.flatMap(p=>p.lines.flatMap(l=>l.aff)))].sort()},
 gender:{n:'Gender',o:Engine.GENDERS,w:1}, age:{n:'Age',o:M.ages,w:1}, income:{n:'Household income',o:M.incomes,w:1},
 tier:{n:'Quality',o:['Premium','Standard','Long tail'],h:'Premium means licensed long-form or broadcast content. Website display is Standard.'},
 cpm:{n:'Quoted CPM',r:['cpmMin','cpmMax'],q:[100,150,200,250],h:'The price in the file. Use this for a hard price limit.'},
 market:{n:'India audience',o:['Indian service','Global, serves India','India audience unverified']},
};
const ROWS={rowInv:['platform','media','env','geo','category','language','floor'],rowAud:['affinity','gender','age','income'],rowChk:['tier','cpm','market']};
let draft=Engine.EMPTY(),live=Engine.EMPTY(),res=null,sort={k:'reach',d:-1},open=null,drawer=null,shown=null;
let pick=new Set(),plan={budget:1000000,freq:3,split:'reach'};
try{const s=JSON.parse(localStorage.getItem('inv-plan')||'{}');if(Array.isArray(s.pick))pick=new Set(s.pick.filter(id=>DATA.props.some(p=>p.id===id)));if(s.plan&&s.plan.budget>0)plan={...plan,...s.plan}}catch(e){}
const save=()=>{try{localStorage.setItem('inv-plan',JSON.stringify({pick:[...pick],plan}))}catch(e){}};
const clone=f=>JSON.parse(JSON.stringify(f));
const changed=()=>Object.keys(DEF).filter(k=>X.CLEAR[k].some(x=>JSON.stringify([].concat(draft[x]).slice().sort())!==JSON.stringify([].concat(live[x]).slice().sort()))).length+(draft.weak!==live.weak?1:0);
const label=(k,f)=>{const d=DEF[k];if(d.r){const[a,b]=d.r.map(x=>f[x]);return a!=null&&b!=null?`₹${a}–${b}`:b!=null?`up to ₹${b}`:a!=null?`from ₹${a}`:''}const v=f[k];return v.length>2?v.length+' selected':v.join(', ')};

// ---------- filters
function drawChips(){for(const r in ROWS)$(r).innerHTML=ROWS[r].map(k=>{const t=label(k,draft);return`<div class="fx" data-k="${k}"><button class="chip${t?' on':''}" aria-expanded="${open===k}" aria-haspopup="true"><span>${DEF[k].n}${t?': '+esc(t):''}</span><svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>${open===k?pop(k):''}</div>`}).join('');drawApply()}
function drawApply(){const c=changed();briefNote();$('apply').textContent=c?`Apply (${c})`:'Apply';$('apply').className='apply'+(c?'':' same');
  $('pend').innerHTML=c&&res?`<div class="pend">These results use the filters from before your last ${c===1?'change':c+' changes'}. Press Apply to update.</div>`:''}
const countIf=(k,v)=>X.run({...draft,[k]:[v]}).hits.length;
function pop(k){const d=DEF[k];
  if(d.r){const[a,b]=d.r;return`<div class="pop wide" role="group" aria-label="${d.n}"><p class="hint">${d.h}</p><div class="rng"><label>From ₹<input inputmode="numeric" data-r="${a}" value="${draft[a]??''}" placeholder="0"></label><label>Up to ₹<input inputmode="numeric" data-r="${b}" value="${draft[b]??''}" placeholder="any"></label></div><div class="quick">${d.q.map(q=>`<button data-q="${q}">≤ ${q}</button>`).join('')}</div></div>`}
  const opt=v=>`<label><input type="checkbox" value="${esc(v)}"${draft[k].includes(v)?' checked':''}><span>${esc(v)}${k==='income'?`<br><span class="sub">${RANGE[v]}</span>`:''}</span><i title="Properties that match if you pick only this, with your other filters">${countIf(k,v)}</i></label>`;
  return`<div class="pop" role="group" aria-label="${d.n}">${d.h?`<p class="hint">${d.h}</p>`:''}${(d.g||[['',d.o]]).map(([h,o])=>(h?`<h4>${h}</h4>`:'')+o.map(opt).join('')).join('')}${d.w?`<label style="border-top:1px solid var(--line);border-radius:0;margin-top:4px;align-items:flex-start"><input type="checkbox" data-weak${draft.weak?' checked':''}><span>Include weak matches<br><span class="sub">Off: keeps properties where the group’s share is at least 80% of the average Indian internet user’s.</span></span></label>`:''}</div>`}
for(const r in ROWS){const el=$(r);
  el.addEventListener('click',e=>{const c=e.target.closest('.chip');if(c){const k=c.parentNode.dataset.k;open=open===k?null:k;drawChips();if(open){document.querySelector('.pop')?.classList.add('in');placePop()}else focusChip(k);return}
    const q=e.target.closest('[data-q]');if(q){const k=q.closest('.fx').dataset.k,[a,b]=DEF[k].r;draft[a]=null;draft[b]=+q.dataset.q;drawChips();placePop()}});
  el.addEventListener('change',e=>{const k=e.target.closest('.fx')?.dataset.k;if(!k)return;const top=e.target.closest('.pop').scrollTop;let foc;
    if('weak'in e.target.dataset){draft.weak=e.target.checked;foc='[data-weak]'}
    else if(e.target.dataset.r)return;
    else{const v=e.target.value;draft[k]=e.target.checked?[...draft[k],v]:draft[k].filter(x=>x!==v);foc=`[value="${CSS.escape(v)}"]`}
    drawChips();const p=document.querySelector('.pop');if(p){p.scrollTop=top;p.querySelector(foc)?.focus({preventScroll:true})}placePop()});
  // price boxes update the chip text in place, so typing and the next click are never interrupted
  el.addEventListener('input',e=>{const key=e.target.dataset.r;if(!key)return;const raw=e.target.value.replace(/[^\d.]/g,'');draft[key]=raw===''||!isFinite(+raw)?null:+raw;const fx=e.target.closest('.fx'),k=fx.dataset.k,t=label(k,draft),c=fx.querySelector('.chip');c.classList.toggle('on',!!t);c.firstElementChild.textContent=DEF[k].n+(t?': '+t:'');drawApply()});
  el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.r)apply()})}
const focusChip=k=>document.querySelector(`.fx[data-k=${k}] .chip`)?.focus();
function placePop(){const p=document.querySelector('.pop');if(!p||innerWidth<=760)return;const b=p.getBoundingClientRect();if(b.right>innerWidth-12){p.style.left='auto';p.style.right='0'}}
document.addEventListener('mousedown',e=>{if(open&&!e.target.closest('.fx')){open=null;setTimeout(drawChips,0)}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(open){const k=open;open=null;drawChips();focusChip(k)}else if(drawer)closeSide()});
function apply(){open=null;for(const[a,b]of[['floorMin','floorMax'],['cpmMin','cpmMax']])if(draft[a]!=null&&draft[b]!=null&&draft[a]>draft[b])[draft[a],draft[b]]=[draft[b],draft[a]];live=clone(draft);refresh()}
$('apply').onclick=apply;
$('clear').onclick=()=>{draft=Engine.EMPTY();$('brief').value='';briefSet=null;offerTest();apply()};
$('briefForm').onsubmit=e=>{e.preventDefault();useBrief($('brief').value)};
const TEST='Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM.';
// the brief line stays true: it says what was not used, and says so once the filters are changed by hand
let briefSet=null;const norm=f=>JSON.stringify(Object.keys(f).sort().map(k=>[k,Array.isArray(f[k])?[...f[k]].sort():f[k]]));
function briefNote(){if(!briefSet)return;$('got').textContent=briefSet.text+(norm(draft)!==briefSet.f?' You have changed filters since, so this list is no longer exact.':'')}
function useBrief(t){if(!t.trim()){t=TEST;$('brief').value=t}const f=Engine.readBrief(t,M),got=f.got,b=f.budget,skip=f.skip;delete f.got;delete f.budget;delete f.skip;
  const no=skip.length?' Not used: '+skip.join('; ')+'.':'';
  if(!got.length){briefSet=null;$('got').textContent='No filters found in that text.'+no+' Try naming a gender, age range, place, language, format or price.';return}
  if(b){plan.budget=b;save()}draft=f;briefSet={f:norm(f),text:'Set from your brief: '+got.join(', ')+'.'+no+' Anything else in the text was not used.'};apply()}
function offerTest(){$('got').innerHTML='<button class="link" id="tryB" style="margin:0">Use the test brief</button>: '+esc(TEST);
$('tryB').onclick=()=>{$('brief').value=TEST;useBrief(TEST)}}
offerTest();

// ---------- results
const SHARES=[...Engine.GENDERS.map((g,i)=>['g'+i,g,h=>h.gender[i]]),...M.ages.map((a,i)=>['a'+i,'Age '+a,h=>h.age[i]]),...M.incomes.map((a,i)=>['i'+i,a+' income',h=>h.inc[i]])];
function cols(){const f=live,ix=(o,s)=>s.map(v=>o.indexOf(v));
  const g=f.gender.length===1?ix(Engine.GENDERS,f.gender):[1],a=f.age.length?ix(M.ages,f.age):[0,1],i=f.income.length?ix(M.incomes,f.income):[0,1];
  const an=f.age.length?(f.age.length===1?f.age[0]:'Chosen ages'):'18–34', inn=f.income.length?(f.income.length===1?f.income[0]:'Chosen incomes'):'₹60,000+ homes';
  return[{k:'users',t:'India users',v:h=>h.users,s:h=>bigN(h.users)},{k:'cpm',t:'CPM',v:h=>h.cpm,s:h=>rs(h.cpm)},{k:'floor',t:'Floor',v:h=>h.floor,s:h=>rs(h.floor)},
   {k:'cg',t:g[0]?'Women':'Men',v:h=>h.gender[g[0]],s:h=>pct(h.gender[g[0]])},{k:'ca',t:an,v:h=>sum(a.map(x=>h.age[x])),s:h=>pct(sum(a.map(x=>h.age[x])))},{k:'ci',t:inn,v:h=>sum(i.map(x=>h.inc[x])),s:h=>pct(sum(i.map(x=>h.inc[x])))}]}
const valueOf=k=>k==='reach'?h=>h.reach:k==='name'?h=>h.name.toLowerCase():(cols().find(c=>c.k===k)?.v||SHARES.find(s=>s[0]===k)?.[2]);
// missing values sort last in both directions
const sorted=()=>{const v=valueOf(sort.k);return[...res.hits].sort((a,b)=>{const x=v(a),y=v(b);return(x==null)-(y==null)||(x==null?0:(x<y?-1:x>y?1:0)*sort.d)||(b.reach??-1)-(a.reach??-1)})};
const hasF=f=>Object.keys(DEF).some(k=>X.active(f,k));
const metroBar=h=>{const t=sum(h.cells)||1;return`<div class="bar" aria-hidden="true">${metroI.map((c,i)=>h.cells[c]/t>.002?`<i style="width:${h.cells[c]/t*100}%;background:${COL[i]}" title="${M.metros[i]}: ${big(h.cells[c])}"></i>`:'').join('')}</div>`};
const ORDER=['High','Medium','Low'],worst=a=>a.sort((x,y)=>ORDER.indexOf(y)-ORDER.indexOf(x))[0];
const conf=(h,k)=>worst(h.lines.map(l=>l.F[k].conf));
const MINOR=.05;
function langNote(h){const s=live.language;if(!s.length)return null;const l=h.lines[0],t=sum(s.map(x=>l.langMix[x]||0));return t<.15?`${s.filter(x=>l.langMix[x]).join(' and ')} is only about ${pct(t)} of viewing here`:null}
function rowFlags(h){const o=h.flags.map(f=>f.type==='missing'?f.text:f.type==='cpm'?'Price outlier: '+f.text:f.type==='users'?f.text:f.type==='market'?'India audience not verified':'Global service with Indian users');
  if(live.floorMax!=null&&h.cpm>live.floorMax)o.push(`Quoted ₹${h.cpm} is above your ₹${live.floorMax} floor limit, so you must negotiate`);const n=langNote(h);if(n)o.push(n);return o}
function refresh(){res=X.run(live);drawChips();drawRes();if(drawer)drawSide();drawTray();try{const s=JSON.stringify(live)===JSON.stringify(Engine.EMPTY())?'':'#q-'+btoa(unescape(encodeURIComponent(JSON.stringify(live)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');history.replaceState(null,'',location.pathname+location.search+s)}catch(e){}}
function drawRes(){const h=res.hits,f=live;
  const cs=cols();
  $('sum').innerHTML=`<h2>${h.length} ${h.length===1?'property matches':'properties match'}</h2>`+(h.length?`<div class="s"><b class="num">${res.avgCpm==null?NG:'₹'+Math.round(res.avgCpm)}</b>average CPM${res.priced<h.length?` of the ${res.priced} with a price`:''}${res.avgClean?`, ₹${Math.round(res.avgClean)} without flagged prices`:''}</div><div class="s" title="Assumes audiences overlap at random inside the chosen group"><b class="num">${big(res.unique)}</b>estimated unique people (${big(res.gross)} added up)</div>`:'');
  const tools=`<div class="tools"><label>Sort by <select id="sortS"><option value="reach">Reach in filters</option><option value="users">India users</option><option value="cpm">CPM</option><option value="floor">Floor CPM</option><option value="name">Name</option>${SHARES.map(s=>`<option value="${s[0]}">${s[1]} share</option>`).join('')}</select></label><button class="btn" id="dir" aria-label="Reverse sort order">${sort.d<0?'High to low':'Low to high'}</button><button class="btn" id="csv">Export CSV</button></div>`;
  if(!h.length){const L=X.loosen(f),hit=L.filter(x=>x.n),P=hit.length?[]:X.loosenPairs(f).filter(x=>x.n).slice(0,3);
    const li=(ks,n)=>`<li><span>Clear <b>${ks.map(k=>DEF[k].n+' ('+esc(label(k,f))+')').join(' and ')}</b></span><button class="btn" data-loose="${ks.join(',')}">Show ${n} ${n===1?'property':'properties'}</button></li>`;
    $('results').innerHTML=`<div class="empty"><h3>${hit.length?`${DEF[hit[0].k].n} is the filter to loosen`:'No single filter fixes this. Loosen two.'}</h3><p class="mute" style="margin-bottom:14px">Each button clears only what it names and keeps your other filters.</p><ul>${hit.length?hit.slice(0,4).map(x=>li([x.k],x.n)).join(''):P.map(x=>li(x.k,x.n)).join('')||'<li>Use Clear all to start again.</li>'}</ul></div>`+nearList();return bindRes()}
  const geo=f.geo.length&&!f.geo.includes('National');
  const th=(k,t,n)=>`<th${n?' class="n"':''} aria-sort="${sort.k===k?(sort.d<0?'descending':'ascending'):'none'}"><button data-s="${k}">${t}${sort.k===k?(sort.d<0?' ↓':' ↑'):''}</button></th>`;
  $('results').innerHTML=`<div class="bar2"><div class="key"><span>Where that reach is:</span>${M.metros.map((m,i)=>`<span><i style="background:${COL[i]}"></i>${m}</span>`).join('')}${res.hits.some(x=>x.reach!=null&&sum(metroI.map(c=>x.cells[c]))<x.reach*.995)?`<span><i style="background:#cfd9db"></i>Rest of ${geo?'chosen places':'India'}</span>`:''}</div>${tools}</div>
  <div class="scroll"><table class="res"><thead><tr><th><span class="sr">Shortlist</span></th>${th('name','Property')}${th('reach','Reach in filters')}${cs.map(c=>th(c.k,'<span class="'+(c.t.length<8?'nw':'')+'">'+c.t+'</span>',1)).join('')}<th>Environment</th><th>Media</th><th>Language</th></tr></thead><tbody>${sorted().map(x=>{const fl=rowFlags(x),soft=x.flags.every(q=>q.type==='global')&&fl.length===x.flags.length;
    return`<tr data-id="${x.id}"${drawer===x.id?' class="sel"':''}><td><input type="checkbox" aria-label="Shortlist ${esc(x.name)}"${pick.has(x.id)?' checked':''}></td><td><button class="nm">${esc(x.name)}</button><div class="sub">${x.lines.length>1?'Merged from '+x.lines.length+' rows. ':''}Audience ${x.lines.some(l=>l.F.gender.status==='known')?'part measured':'estimated'}. Confidence: gender ${conf(x,'gender').toLowerCase()}, age ${conf(x,'age').toLowerCase()}, income ${conf(x,'income').toLowerCase()}</div>${fl.map(t=>`<div class="fl${soft?' q':''}">${esc(t)}</div>`).join('')}</td><td class="reach"><div class="rt"><b class="num">${bigN(x.reach)}</b><span class="num">${x.reach==null?'users not given':`${pct(x.reach/x.users)} of ${big(x.users)}`}</span></div>${metroBar(x)}</td>${cs.map(c=>`<td class="n num">${c.s(x)}</td>`).join('')}<td>${x.env.join(', ')}</td><td>${x.media.join(', ')}</td><td title="${x.langs.join(', ')}">${langCell(x)}</td></tr>`}).join('')}</tbody></table></div>`+nearList();bindRes()}
const langCell=x=>{const m=x.lines[0].langMix,s=[...x.langs].sort((a,b)=>(live.language.includes(b)-live.language.includes(a))||(m[b]||0)-(m[a]||0));return s.slice(0,2).join(', ')+(s.length>2?` +${s.length-2}`:'')};
function nearWhy(o){const{line:l,why:k}=o,f=live;
  if(k==='gender'||k==='age'||k==='income')return`Weak match. ${f[k].map(v=>`${v} is ${pct(X.share[k](l,v))} of users, ${Math.round(X.index[k](l,v)*100)} against an average of 100`).join('; ')}`;
  if(k==='cpm')return l.cpm==null?'No CPM in the file':`Quoted CPM is ₹${l.cpm} (floor ₹${l.floor})`; if(k==='floor')return l.floor==null?'No CPM in the file, so no floor':`Floor CPM is ₹${l.floor} (quoted ₹${l.cpm})`;
  if(k==='tier')return`Quality is ${l.tier}. ${l.F.tier.method}`; if(k==='market')return l.F.market.method; if(k==='geo')return`Not strong in ${label('geo',f)}`;
  const g={platform:l.plat,media:l.media,env:l.env,category:l.cats,language:l.langs,affinity:l.aff}[k];return`${DEF[k].n} is ${g.join(', ')}`}
function nearList(){const n=res.near;if(!n.length||!hasF(live))return'<div class="near"></div>';const weak=n.filter(o=>['gender','age','income'].includes(o.why)).length;
  return`<section class="near"><h3>${n.length} more ${n.length===1?'misses':'miss'} by one filter</h3>${weak&&!live.weak?`<p style="padding-bottom:8px">${weak} of them reach your audience, but in a lower share than average. <button class="link" data-weakon>Include weak matches</button></p>`:''}<ul>${n.map(o=>`<li><b><button class="link" data-open="${o.p.id}">${esc(o.p.name)}</button></b><span>${esc(nearWhy(o))}</span></li>`).join('')}</ul></section>`}
function bindRes(){const s=$('sortS');if(s){if(![...s.options].some(o=>o.value===sort.k))s.add(new Option(cols().find(c=>c.k===sort.k)?.t+' share',sort.k));s.value=sort.k;s.onchange=()=>{sort={k:s.value,d:s.value==='name'?1:-1};drawRes();$('sortS').focus()};$('dir').onclick=()=>{sort.d*=-1;drawRes();$('dir').focus()};$('csv').onclick=()=>exportCSV()}}
$('results').addEventListener('click',e=>{const t=e.target,s=t.closest('[data-s]');
  if(s){const k=s.dataset.s;sort=sort.k===k?{k,d:-sort.d}:{k,d:k==='name'?1:-1};drawRes();document.querySelector(`[data-s="${k}"]`)?.focus();return}
  if(t.closest('[data-weakon]')){draft.weak=true;return apply()}
  const l=t.closest('[data-loose]');if(l){l.dataset.loose.split(',').forEach(k=>draft=X.without(draft,k));return apply()}
  const o=t.closest('[data-open]');if(o)return openSide(o.dataset.open);
  const tr=t.closest('tr[data-id]');if(!tr)return;if(t.type==='checkbox'||t.closest('td')===tr.cells[0]){const c=tr.querySelector('input');if(t!==c)c.checked=!c.checked;c.checked?pick.add(tr.dataset.id):pick.delete(tr.dataset.id);save();drawTray();if(drawer)drawSide();return}openSide(tr.dataset.id)});

// ---------- export
const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function give(name,rows){const text='\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\n');let ok=false;
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=name;a.click();ok=true}catch(e){}
  const framed=window.self!==window.top;if(framed||!ok)navigator.clipboard?.writeText(text.slice(1)).then(()=>toast('CSV copied. Paste it into a sheet.'),()=>toast('This preview blocks downloads. Open the hosted link to export.'));else toast('Exported '+(rows.length-1)+' rows')}
function exportCSV(){give('inventory-results.csv',[['Property','CSV rows','Environment','Media type','Platform','Category','Languages','Quality','India audience','CPM (given)','Floor CPM (estimated)','India users','Reach in filters (estimated)','Male %','Female %','Unknown %',...M.ages.map(a=>a+' %'),...M.incomes.map(a=>a+' income %'),'Affinities','Users confidence','Gender confidence','Age confidence','Income confidence','Flags'],
  ...sorted().map(h=>[h.name,h.lines.map(l=>l.csvRow).join(' + '),h.env.join('; '),h.media.join('; '),h.plat.join('; '),h.cats.join('; '),h.langs.join('; '),h.tier,h.market,h.cpm,h.floor,h.users,h.reach,...[...h.gender,...h.age,...h.inc].map(x=>(x*100).toFixed(1)),h.aff.join('; '),conf(h,'users'),conf(h,'gender'),conf(h,'age'),conf(h,'income'),h.flags.map(x=>x.short+': '+x.text).join('; ')])])}
let tt;function toast(t){$('toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',3500)}

// ---------- detail panel
const propOf=id=>DATA.props.find(p=>p.id===id);
const srcLinks=ids=>ids.length?` Source: ${ids.map(i=>`<a href="${M.sources[i][1]}" target="_blank" rel="noopener">${esc(M.sources[i][0])}</a>`).join('; ')}.`:'';
const rowName=l=>({OTT:l.prop==='JioTV+'?'OTT row':l.plat.includes('CTV/Smart TV')?'App, web and TV row':l.plat.includes('Web')?'App and web row':'App row',CTV:'TV row',Web:'Website row'})[l.csvType];
const tag=(F)=>`<span class="tag ${F.conf}">${{given:'Given',known:'Known',estimated:'Estimated',missing:'Not given'}[F.status]}, ${F.conf.toLowerCase()} confidence</span>`;
function how(h,k){const L=h.lines,same=L.every(l=>l.F[k].method===L[0].F[k].method);return(same?[L[0]]:L).map(l=>`<p class="how">${same?'':`<b>${rowName(l)}:</b> `}${esc(l.F[k].method)}${srcLinks([...new Set(l.F[k].src)])}</p>`).join('')}
const headTag=(h,k)=>{const a=h.lines.map(l=>l.F[k]);return tag({status:a.some(x=>x.status==='missing')?'missing':a.some(x=>x.status==='estimated')||(k==='users'&&a.length>1&&h.prop.overlap<1)?'estimated':a[0].status,conf:worst(a.map(x=>x.conf))})};
function bars(h,names,shares,total,sel){const c=total==null?shares.map(()=>null):splitInt(total,shares),mx=Math.max(...shares);return names.map((n,i)=>`<div class="br${sel.includes(n)?' on':''}"><span>${n}${RANGE[n]?`<small>${RANGE[n]}</small>`:''}</span><div class="t"><i style="width:${shares[i]/mx*100}%"></i></div><span class="c num"${c[i]==null?'':` title="${n0(c[i])} people"`}>${c[i]==null?'–':big(c[i])}</span><b class="num">${(shares[i]*100).toFixed(1)}%</b></div>`).join('')}
function fits(h){const f=live,o=[],w=[],l=h.lines[0];if(!hasF(f))return'';
  for(const k of['gender','age','income'])for(const v of f[k]){const ix=Math.round(sum(h.lines.map((q,i)=>X.index[k](q,v)*q.users))/sum(h.lines.map(q=>q.users))*100),s=h[{gender:'gender',age:'age',income:'inc'}[k]][{gender:Engine.GENDERS,age:M.ages,income:M.incomes}[k].indexOf(v)];(ix>=95?o:w).push(`${v} ${k==='income'?'homes are':'users are'} ${pct(s)} of its audience, ${ix} against an average of 100`)}
  if(f.geo.length&&!f.geo.includes('National')){const on=X.cellsFor(f.geo),g=sum(h.lines[0].geo.map((x,i)=>x*on[i])),p=sum(M.cells.map((c,i)=>c.pop*on[i])),ix=Math.round(g/p*100);(ix>=95?o:w).push(`${pct(g)} of users are in ${label('geo',f)}, ${ix} against an average of 100`)}
  if(f.tier.length||f.media.includes('Video'))(h.tier==='Long tail'?w:o).push(`${h.tier} quality: ${l.F.tier.method}`);
  const n=langNote(h);if(f.language.length)(n?w:o).push(n||`Carries ${f.language.filter(x=>h.langs.includes(x)).join(' and ')}: about ${pct(sum(f.language.map(x=>l.langMix[x]||0)))} of viewing`);
  const cap=f.cpmMax??f.floorMax;if(cap!=null&&h.cpm==null)w.push('No CPM in the file. Ask the seller for a price');else if(cap!=null)(h.cpm<=cap?o:w).push(h.cpm<=cap?`₹${h.cpm} quoted, ₹${cap-h.cpm} under your limit. Floor ₹${h.floor}`:`₹${h.cpm} quoted is above ₹${cap}. Works only near its ₹${h.floor} floor`);
  const sh=h.reach/h.users;if(h.reach!=null&&h.cpm!=null&&(f.gender.length||f.age.length||f.income.length||f.geo.length))w.push(`Only ${pct(sh)} of its users are your target. Ask for targeting: bought untargeted, ₹${h.cpm} becomes ${inr(h.cpm/sh)} per 1,000 target impressions`);
  if(l.gender[2]>=.14)w.push('Shared screen: one ad view may reach several people, and gender is hard to target');
  if(h.market==='India audience unverified')w.push('Ask the seller for an India-only user report before buying');
  return`<div class="sec"><h3>Case for this plan</h3><ul class="fits">${o.map(t=>`<li>${esc(t)}</li>`).join('')}${w.map(t=>`<li class="w">${esc(t)}</li>`).join('')}</ul></div>`}
function openSide(id){shown=document.activeElement;drawer=id;drawSide();$('side').classList.add('open');$('side').scrollTop=0;$('side').focus({preventScroll:true});document.querySelectorAll('.res tr').forEach(t=>t.classList.toggle('sel',t.dataset.id===id))}
function closeSide(){const id=drawer;drawer=null;$('side').classList.remove('open');document.querySelectorAll('.res tr.sel').forEach(t=>t.classList.remove('sel'));(document.querySelector(`tr[data-id="${id}"] .nm`)||document.querySelector(`[data-open="${id}"]`)||(id==='plan'?$('trayB'):null)||(shown&&shown.isConnected&&shown!==document.body?shown:null))?.focus({preventScroll:true})}
// while the panel is open, Tab and Shift+Tab stay inside it
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||!drawer)return;const side=$('side'),a=document.activeElement,
  f=[...side.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.getClientRects().length);
  if(!f.length){e.preventDefault();side.focus();return}const first=f[0],last=f[f.length-1];
  if(!side.contains(a)){e.preventDefault();(e.shiftKey?last:first).focus()}else if(e.shiftKey&&(a===first||a===side)){e.preventDefault();last.focus()}else if(!e.shiftKey&&a===last){e.preventDefault();first.focus()}});
function drawSide(){if(drawer==='plan')return drawPlan();const p=propOf(drawer),hit=res.hits.find(h=>h.id===p.id),h=hit||X.merge(p,p.lines,live),all=X.merge(p,p.lines,Engine.EMPTY());
  const f=live,geoOnly={...Engine.EMPTY(),geo:f.geo},base=X.merge(p,h.lines,geoOnly).reach,place=f.geo.length&&!f.geo.includes('National')?' in '+label('geo',f):' in India';
  const mt=metroI.map(c=>h.cells[c]),rest=h.reach-sum(mt);
  const warn=h.flags.filter(x=>x.type!=='global');
  const q=h.parts, fx=(i)=>{const a=[[`${pct(q[i].geo)} in ${f.geo.length?label('geo',f):'India'}`,f.geo.length],[`${pct(q[i].gender)} ${f.gender.join(' or ')}`,f.gender.length],[`${pct(q[i].age)} aged ${f.age.join(' or ')}`,f.age.length],[`${pct(q[i].income)} ${f.income.join(' or ')} income`,f.income.length]].filter(x=>x[1]).map(x=>x[0]);return a};
  $('side').innerHTML=`<div class="sh"><div><h2>${esc(p.name)}</h2><p class="mute">${h.env.join(', ')}. ${h.media.join(' and ')}. ${h.cats.join(', ')}.</p></div><button class="btn" id="sPick">${pick.has(p.id)?'Remove':'Shortlist'}</button><button class="x" aria-label="Close">×</button></div>
  ${hit?'':'<div class="note"><p>This property does not match your current filters. Figures below show what it would reach.</p></div>'}
  ${warn.length?`<div class="note">${warn.map(x=>`<p><b>${x.short}.</b> ${esc(x.text)}.</p>`).join('')}</div>`:''}
  <div class="two"><div class="a"><span>Reach in current filters</span><b class="num">${bigN(h.reach)}</b></div><div><span>Total India users</span><b class="num">${bigN(all.users)}</b></div></div>
  ${fits(h)}
  <div class="sec"><h3>How this reach is worked out ${headTag(h,'users')}</h3><div class="formula">${h.lines.map((l,i)=>`<div><b>${rowName(l)}:</b> ${l.users==null?'users not given in the CSV, so this row adds no reach':`${big(l.users)} users${i&&p.overlap?`, less ${pct(p.overlap)} already counted above`:''}${fx(i).map(t=>' × '+esc(t)).join('')} = <b class="num">${big(h.w[i]*l.users*q[i].geo*q[i].gender*q[i].age*q[i].income)}</b>`}</div>`).join('')}</div>${how(h,'users')}${p.lines.length>1?`<p class="how">${p.overlap===1?'The two rows describe the same users, so they are counted once.':`The ${pct(p.overlap)} overlap between rows is an assumption, low confidence.`}</p>`:''}<p class="how">Gender, age, income and place are treated as independent of each other. Language, category, affinity and price choose the property; they do not cut its reach.</p></div>
  <div class="sec"><h3>Price</h3><table class="mini num"><thead><tr><th>CSV row</th><th class="n">Given users</th><th class="n">CPM</th><th class="n">Floor</th></tr></thead><tbody>${p.lines.map(l=>`<tr><td>${l.csvRow}. ${esc(l.csvName)} (${l.csvType})${h.lines.includes(l)?'':' <span class="mute">not in filters</span>'}</td><td class="n">${bigN(l.givenUsers)}</td><td class="n">${rs(l.cpm)}</td><td class="n">${rs(l.floor)}</td></tr>`).join('')}</tbody></table>${h.lines.length>1&&h.cpm!=null?`<p class="how">The list shows ₹${h.cpm}, the average of these rows weighted by users.</p>`:''}<p class="val">CPM ${headTag(h,'cpm')}</p>${how(h,'cpm')}<p class="val" style="margin-top:10px">Floor CPM ${headTag(h,'floor')}</p>${how(h,'floor')}</div>
  <div class="sec"><h3>Gender ${headTag(h,'gender')}</h3><p class="sub">of ${bigN(base)} users${esc(place)}</p>${bars(h,['Male','Female','Unknown'],h.gender,base,f.gender)}${how(h,'gender')}</div>
  <div class="sec"><h3>Age ${headTag(h,'age')}</h3><p class="sub">of ${bigN(base)} users${esc(place)}</p>${bars(h,M.ages,h.age,base,f.age)}${how(h,'age')}</div>
  <div class="sec"><h3>Household income, monthly ${headTag(h,'income')}</h3><p class="sub">of ${bigN(base)} users${esc(place)}</p>${bars(h,M.incomes,h.inc,base,f.income)}${how(h,'income')}</div>
  <div class="sec"><h3>Reach by metro ${headTag(h,'metro')}</h3>${h.reach==null?'<p class="how">Not worked out, because the CSV gives no users.</p>':`<p class="sub">of ${big(h.reach)} in current filters</p>${M.metros.map((m,i)=>`<div class="br mrow"><span><i style="background:${COL[i]}"></i>${m}</span><div class="t"><i style="display:block;margin:0;width:${mt[i]/Math.max(...mt,1)*100}%;background:${COL[i]}"></i></div><span class="c num">${big(mt[i])}</span><b class="num">${pct(mt[i]/h.reach)}</b></div>`).join('')}${rest>h.reach*.001?`<p class="how">${big(rest)} more outside the top 8 metros.</p>`:''}`}${how(h,'metro')}</div>
  ${[['geo','Geography',l=>{const n=l.geoTags.includes('National'),s=l.geoTags.filter(g=>g!=='National'&&!M.metros.includes(g)&&g!=='Top 8 metros');return(n?'National, ':'')+'Top 8 metros. Strong states: '+s.filter(x=>!x.startsWith('Other')).join(', ')}],['platform','Platform',l=>l.plat.join(', ')],['env','Environment',l=>l.env.join(', ')],['media','Media type',l=>l.media.join(', ')],['category','Content category',l=>l.cats.join(', ')],['language','Languages',l=>M.langs.filter(x=>l.langs.includes(x)).sort((a,b)=>l.langMix[b]-l.langMix[a]).map(x=>`${x} ${pct(l.langMix[x])}`).join(', ')],['affinity','Affinities',l=>l.aff.join(', ')],['tier','Quality',l=>l.tier],['market','India audience',l=>l.market]].map(([k,t,v])=>{const vs=[...new Set(h.lines.map(v))];return`<div class="sec"><h3>${t} ${headTag(h,k)}</h3>${vs.map((x,i)=>`<p class="val">${vs.length>1?`<b>${rowName(h.lines[i])}:</b> `:''}${esc(x)}</p>`).join('')}${how(h,k)}</div>`}).join('')}`;
  $('sPick').onclick=()=>{pick.has(p.id)?pick.delete(p.id):pick.add(p.id);save();drawRes();drawSide();drawTray();$('sPick').focus()}}
$('side').addEventListener('click',e=>{if(e.target.closest('.x'))closeSide()});

// ---------- shortlist plan
function drawTray(){$('tray').hidden=!pick.size||!$('notes').hidden;$('trayT').textContent=`${pick.size} shortlisted`}
$('trayB').onclick=()=>openSide('plan');
function planRows(){const ok=[],out=[],gap=[];for(const id of pick){const h=res.hits.find(x=>x.id===id);!h?out.push(propOf(id).name):h.cpm==null||h.reach==null?gap.push(h.name):ok.push(h)}
  const W=ok.map(h=>plan.split==='even'?1:h.reach),T=sum(W)||1;
  return{out,gap,rows:ok.map((h,i)=>{const spend=plan.budget*W[i]/T,imps=spend/h.cpm*1000,people=Math.min(h.reach,imps/plan.freq);return{h,spend,imps,people,full:imps/plan.freq>=h.reach}})}}
function drawPlan(){const{rows,out,gap}=planRows(),S=k=>sum(rows.map(r=>r[k]));const uniq=X.unique(rows.map(r=>r.people),live);
  $('side').innerHTML=`<div class="sh"><div><h2>Budget plan</h2><p class="mute">Uses your current filters and quoted CPM.</p></div><button class="x" aria-label="Close">×</button></div>
  <div class="inp"><label>Budget (₹)<input id="pB" inputmode="numeric" value="${n0(plan.budget)}"></label><label>Views per person<input id="pF" type="number" min="1" max="20" value="${plan.freq}"></label><label>Split<select id="pS"><option value="reach">By reach</option><option value="even"${plan.split==='even'?' selected':''}>Evenly</option></select></label></div>
  ${rows.length?`<div class="two"><div class="a"><span>Impressions</span><b class="num">${big(S('imps'))}</b></div><div><span>Estimated people reached</span><b class="num">${big(uniq)}</b></div></div>
  <div class="scroll" style="border:0"><table class="mini num"><thead><tr><th>Property</th><th class="n">Spend</th><th class="n">CPM</th><th class="n">Impressions</th><th class="n">People</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.h.name)}${r.full?'<div class="fl">Budget exceeds its reach</div>':''}</td><td class="n">${inr(r.spend)}</td><td class="n">₹${r.h.cpm}</td><td class="n">${big(r.imps)}</td><td class="n">${big(r.people)}</td><td class="n"><button class="link" data-rm="${r.h.id}" aria-label="Remove ${esc(r.h.name)}">Remove</button></td></tr>`).join('')}<tr><td><b>Total</b></td><td class="n"><b>${inr(S('spend'))}</b></td><td class="n">₹${S('imps')?Math.round(S('spend')/S('imps')*1000):0}</td><td class="n"><b>${big(S('imps'))}</b></td><td class="n">${big(uniq)}</td><td></td></tr></tbody></table></div>
  <p class="how">Impressions are budget ÷ CPM × 1,000. People are impressions ÷ views per person, never above the property’s reach. The total removes overlap, assuming audiences overlap at random.</p><p class="how">This assumes each seller can target your audience. Ask for that in writing, and expect a higher price when they can.</p><p style="margin-top:14px"><button class="btn main" id="pX">Export plan as CSV</button></p>`:`<p style="margin-top:16px">${gap.length?'None of your shortlisted properties can be planned with the current filters, for the reasons below.':'None of your shortlisted properties match the current filters. Change the filters or shortlist others.'}</p>`}
  ${out.length?`<div class="note"><p>Left out because they do not match the current filters: ${esc(out.join(', '))}.</p></div>`:''}${gap.length?`<div class="note"><p>Left out because the CSV gives no price or no users for them: ${esc(gap.join(', '))}.</p></div>`:''}`;
  $('pB').onchange=e=>{plan.budget=Math.max(1,+e.target.value.replace(/[^\d]/g,'')||1000000);save();drawPlan();$('pB').focus()};$('pF').onchange=e=>{plan.freq=Math.min(20,Math.max(1,+e.target.value||3));save();drawPlan();$('pF').focus()};$('pS').onchange=e=>{plan.split=e.target.value;save();drawPlan();$('pS').focus()};
  $('side').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{pick.delete(b.dataset.rm);save();drawRes();drawTray();pick.size?(drawPlan(),$('side').focus()):closeSide()});
  if($('pX'))$('pX').onclick=()=>give('budget-plan.csv',[['Property','Spend (₹)','CPM','Impressions (estimated)','People reached (estimated)'],...rows.map(r=>[r.h.name,Math.round(r.spend),r.h.cpm,Math.round(r.imps),Math.round(r.people)]),['Total',Math.round(S('spend')),'',Math.round(S('imps')),uniq]])}

// ---------- notes
const line=(n,t)=>propOf(n).lines.find(l=>l.csvType===t);
const nb=line('newsbytes','Web');
$('tagline').textContent=`${DATA.props.length} Indian media properties, cleaned from ${M.csvRows} price-list rows. Every estimate shows its method.`;
$('notes').innerHTML=`<h2>How the data was cleaned and estimated</h2><p>The file gave a name, type, price and monthly users. Everything else here is known from a public source or estimated by one set of rules, applied the same way to every property.</p>
<h3>${M.csvRows} rows became ${DATA.props.length} properties</h3><div class="scroll"><table class="mini"><thead><tr><th>Problem</th><th>Where</th><th>What was done</th></tr></thead><tbody>
<tr><td>Same property, two screens</td><td>JioHotstar, ZEE5</td><td>Merged. Each screen keeps its own price, users and audience. A CTV filter uses only the TV row.</td></tr>
<tr><td>Name variants</td><td>“Hindi News:Aaj Tak Live TV App” and “aajtak.in”</td><td>Merged as Aaj Tak, app and website.</td></tr>
<tr><td>One audience listed twice</td><td>“JioTV+: LiveTV &amp; OTTs” and “Jiotv+”</td><td>Both say 18M users. JioTV+ runs only on TVs, so it is one audience, counted once.</td></tr>
<tr><td>Possible double count</td><td>Jio Set Top Box and JioTV+</td><td>Kept apart, because a box home screen and an app are bought separately. JioTV+ is preinstalled on the box, so do not add their reach.</td></tr>
<tr><td>Users cannot be right</td><td>NewsBytes</td><td>${big(nb.givenUsers)} users given, about 1.1M Indian visits measured. Corrected to ${big(nb.users)}.</td></tr>
<tr><td>Users look high</td><td>Navbharat Times, Learn CBSE, Live Hindustan</td><td>Above measured visits, but within what two tools can disagree by. Kept and flagged.</td></tr>
<tr><td>Price outliers</td><td>Samsung TV Plus ₹330, Plex ₹265, Sun NXT ₹245</td><td>At least 1.5× the median for their type. Price kept and flagged, floor worked out from the limit, average CPM also shown without them.</td></tr>
<tr><td>Global services</td><td>Viki, Plex, DramaBox, TCL Channel, Coolita Channel</td><td>They have Indian users. Kept and labelled.</td></tr>
<tr><td>India audience not verified</td><td>BrowseHere, MovieArk, Soda Reels, Fun Drama</td><td>No public evidence for their India base. Flagged, low confidence. Filter them out with “India audience”.</td></tr></tbody></table></div>
<h3>The rules</h3><ul class="rules">
<li><b>Matching</b><span>Choices inside one filter mean “any of these”. Different filters must all match, and on the same row: a ₹155 app price never satisfies a CTV filter.</span></li>
<li><b>Audience match</b><span>Every property has some women aged 25–34. To be useful, the filter keeps properties where the group’s share is at least 80% of the average Indian internet user’s. “Include weak matches” turns this off.</span></li>
<li><b>Reach in filters</b><span>Users × share in chosen places × gender × age × income. Never zero.</span></li>
<li><b>Places</b><span>India is split into 8 metros and the rest of each state. IAMAI–Kantar gives the total users and the metro share; the split by state and language is my allocation. A property’s language mix decides where its users are, then smart TV use and home markets adjust it. Metro lift is 2.6× for CTV, which puts about 28% of CTV viewers in the top 8 metros.</span></li>
<li><b>Gender</b><span>Measured by Similarweb for websites. CTV starts at Kantar’s 47% women. OTT starts at 46%, one point under IAMAI–Kantar’s internet figure (assumed). Then it moves with content: cricket down, serials up, K-drama far up. Indian micro-drama is over 70% male, unlike other countries.</span></li>
<li><b>Age</b><span>Starts from one mix per screen, then shifts with content. CTV starts near Kantar’s 46% aged 25–44. The web and OTT starting mixes are my assumption. Website results are checked against Similarweb’s largest age group.</span></li>
<li><b>Income</b><span>Starts from an assumed mix per screen, then moves with device price, paid access and metro share. Always low confidence.</span></li>
<li><b>Floor CPM</b><span>Quoted CPM less 12–40%, depending on demand and supply. Small, remnant or no-login inventory gets the biggest cut.</span></li>
<li><b>Website users</b><span>Checked against monthly visits. Corrected only when users are more than 3× visits.</span></li>
<li><b>Unique people</b><span>Assumes audiences overlap at random within the chosen group. Treat it as a guide.</span></li></ul>
<h3>Confidence</h3><p><b>High:</b> stated by the company or the file, with nothing against it. <b>Medium:</b> measured by a panel, or estimated from a published benchmark. <b>Low:</b> assumption, or the sources disagree.</p>
<h3>What would improve it most</h3><p>Seller logs for users by city, and one panel source for age and income. JioHotstar, ZEE5 and JioTV+ come first, because most video reach sits there. Overlap between app and TV users (60% assumed) is the next weakest number.</p>
<h3>Sources</h3><ul class="src">${Object.values(M.sources).map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}</ul><h3>About this build</h3><p>Take-home assignment by Yashraj Yadav for SpendOptix.ai, December 2026, built with AI help (Claude). Not a SpendOptix product.</p>`;
function tab(n){$('notes').hidden=!n;$('explore').hidden=n;$('filters').hidden=n;$('tabN').setAttribute('aria-pressed',n);$('tabE').setAttribute('aria-pressed',!n);if(drawer)closeSide();drawTray();scrollTo(0,0)}
$('tabN').onclick=()=>tab(true);$('tabE').onclick=()=>tab(false);

try{const m=location.hash.match(/^#q-([\w-]+)$/);if(m){const o=JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g,'+').replace(/_/g,'/'))))),e=Engine.EMPTY();
  for(const k in e){const v=o[k];if(Array.isArray(e[k])){const ok=DEF[k].g?DEF[k].g.flatMap(g=>g[1]):DEF[k].o;if(Array.isArray(v))e[k]=v.filter(x=>ok.includes(x))}else if(k==='weak')e[k]=v===true;else if(typeof v==='number'&&isFinite(v))e[k]=v}draft=e;live=clone(e)}}catch(e){}
refresh();
}
