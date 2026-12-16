// Pure filter and reach logic. Shared by the page and the tests.
const Engine=(()=>{
const EMPTY=()=>({platform:[],media:[],env:[],geo:[],category:[],language:[],floorMin:null,floorMax:null,affinity:[],gender:[],age:[],income:[],tier:[],market:[],cpmMin:null,cpmMax:null,weak:false});
const FIT=.8; // an audience counts as a match when its share is at least 80% of the average Indian internet user's
const sum=a=>a.reduce((x,y)=>x+y,0);
const any=(sel,has)=>!sel.length||sel.some(v=>has.includes(v));
const GENDERS=['Male','Female'];
function make(data){
  const M=data.meta,T=M.typical;
  const cellsFor=geo=>{ if(!geo.length||geo.includes('National')) return M.cells.map(()=>1);
    return M.cells.map(c=>geo.some(g=>g==='Top 8 metros'?c.metro:c.id===g||c.state===g)?1:0)};
  const women=l=>l.gender[1]/(l.gender[0]+l.gender[1]);
  const index={gender:(l,v)=>v==='Female'?women(l)/T.women:(1-women(l))/T.men,
    age:(l,v)=>l.age[M.ages.indexOf(v)]/T.age[M.ages.indexOf(v)], income:(l,v)=>l.inc[M.incomes.indexOf(v)]/T.inc[M.incomes.indexOf(v)]};
  const share={gender:(l,v)=>l.gender[GENDERS.indexOf(v)],age:(l,v)=>l.age[M.ages.indexOf(v)],income:(l,v)=>l.inc[M.incomes.indexOf(v)]};
  const fit=(l,k,sel,weak)=>!sel.length||weak||sel.some(v=>index[k](l,v)>=FIT);
  // names of the filters a line fails
  function fails(l,f){const o=[];
    if(!any(f.platform,l.plat))o.push('platform'); if(!any(f.media,l.media))o.push('media'); if(!any(f.env,l.env))o.push('env');
    if(!any(f.geo,l.geoTags))o.push('geo'); if(!any(f.category,l.cats))o.push('category'); if(!any(f.language,l.langs))o.push('language');
    if((f.floorMin!=null||f.floorMax!=null)&&(l.floor==null||(f.floorMin!=null&&l.floor<f.floorMin)||(f.floorMax!=null&&l.floor>f.floorMax)))o.push('floor');
    if((f.cpmMin!=null||f.cpmMax!=null)&&(l.cpm==null||(f.cpmMin!=null&&l.cpm<f.cpmMin)||(f.cpmMax!=null&&l.cpm>f.cpmMax)))o.push('cpm');
    if(!any(f.affinity,l.aff))o.push('affinity');
    for(const k of['gender','age','income'])if(!fit(l,k,f[k],f.weak))o.push(k);
    if(!any(f.tier,[l.tier]))o.push('tier'); if(!any(f.market,[l.market]))o.push('market'); return o}
  function parts(l,f){const on=cellsFor(f.geo);return{
    geo:sum(l.geo.map((x,i)=>x*on[i])), gender:f.gender.length?sum(f.gender.map(v=>share.gender(l,v))):1,
    age:f.age.length?sum(f.age.map(v=>share.age(l,v))):1, income:f.income.length?sum(f.income.map(v=>share.income(l,v))):1}}
  const mult=p=>p.geo*p.gender*p.age*p.income;
  // merged view of one property over the given lines; the biggest line counts fully, others only for people not already reached
  function merge(p,lines,f){
    // a row without users adds no reach and is never counted as zero users: with no users at all, users and reach are null
    const L=[...lines].sort((a,b)=>(b.users??-1)-(a.users??-1)), known=L.some(l=>l.users!=null), w=L.map((l,i)=>l.users==null?0:i?1-p.overlap:1), U=l=>l.users??0, tot=sum(L.map((l,i)=>w[i]*U(l)));
    const avg=get=>{const n=get(L[0]).length,o=Array(n).fill(0);L.forEach((l,i)=>get(l).forEach((x,j)=>o[j]+=x*(tot?w[i]*U(l)/tot:1/L.length)));return o};
    const on=cellsFor(f.geo), seg=L.map((l,i)=>{const q=parts(l,f);return{q,r:w[i]*U(l)*mult(q)}});
    const reach=known?Math.max(1,Math.min(Math.round(tot),Math.round(sum(seg.map(s=>s.r))))):null;
    const cells=M.cells.map((_,c)=>sum(L.map((l,i)=>w[i]*U(l)*l.geo[c]*on[c]*seg[i].q.gender*seg[i].q.age*seg[i].q.income)));
    // price weighted by users over rows that give one; null when no row gives a price
    const wp=k=>{const P=L.filter(l=>l[k]!=null);if(!P.length)return null;const v=sum(P.map(U));return Math.round(v?sum(P.map(l=>l[k]*U(l)))/v:sum(P.map(l=>l[k]))/P.length)};
    const uniq=k=>[...new Set(L.flatMap(l=>l[k]))];
    return{prop:p,id:p.id,name:p.name,lines:L,users:known?Math.round(tot):null,reach,cells,cpm:wp('cpm'),floor:wp('floor'),gender:avg(l=>l.gender),age:avg(l=>l.age),inc:avg(l=>l.inc),
      env:uniq('env'),media:uniq('media'),plat:uniq('plat'),cats:uniq('cats'),langs:M.langs.filter(x=>L.some(l=>l.langs.includes(x))),aff:uniq('aff'),
      cpmOutlier:L.some(l=>l.cpmOutlier),flags:[...new Map(L.flatMap(l=>l.flags).map(x=>[x.short+x.text,x])).values()],tier:L[0].tier,market:L[0].market,parts:seg.map(s=>s.q),w}}
  function run(f){
    const hits=[],near=[];
    for(const p of data.props){
      const r=p.lines.map(l=>({l,x:fails(l,f)})), ok=r.filter(o=>!o.x.length).map(o=>o.l);
      if(ok.length)hits.push(merge(p,ok,f));
      else{const best=r.sort((a,b)=>a.x.length-b.x.length)[0];if(best.x.length===1)near.push({p,line:best.l,why:best.x[0]})}
    }
    const priced=hits.filter(h=>h.cpm!=null),c=priced.filter(h=>!h.cpmOutlier),R=hits.map(h=>h.reach).filter(r=>r!=null);
    return{hits,near,priced:priced.length,avgCpm:priced.length?sum(priced.map(h=>h.cpm))/priced.length:null,
      avgClean:c.length&&c.length<priced.length?sum(c.map(h=>h.cpm))/c.length:null,
      gross:sum(R),unique:unique(R,f)}}
  // people reached at least once if audiences overlap at random inside the target group
  function unique(list,f){ if(!list.length)return 0;
    const on=cellsFor(f.geo); let U=M.universe*sum(M.cells.map((c,i)=>c.pop*on[i]));
    if(f.gender.length)U*=sum(f.gender.map(v=>v==='Female'?T.women:T.men)); if(f.age.length)U*=sum(f.age.map(v=>T.age[M.ages.indexOf(v)])); if(f.income.length)U*=sum(f.income.map(v=>T.inc[M.incomes.indexOf(v)]));
    const mx=Math.max(...list); U=Math.max(U,mx*1.1); return Math.round(Math.max(mx,U*(1-list.reduce((a,r)=>a*(1-r/U),1))))}
  // which single filter, if cleared, brings back the most results
  const CLEAR={platform:['platform'],media:['media'],env:['env'],geo:['geo'],category:['category'],language:['language'],floor:['floorMin','floorMax'],cpm:['cpmMin','cpmMax'],affinity:['affinity'],gender:['gender'],age:['age'],income:['income'],tier:['tier'],market:['market']};
  const active=(f,k)=>CLEAR[k].some(x=>Array.isArray(f[x])?f[x].length:f[x]!=null);
  const without=(f,k)=>{const g={...f},e=EMPTY();CLEAR[k].forEach(x=>g[x]=e[x]);return g};
  const loosen=f=>Object.keys(CLEAR).filter(k=>active(f,k)).map(k=>({k,n:run(without(f,k)).hits.length})).sort((a,b)=>b.n-a.n);
  const loosenPairs=f=>{const a=Object.keys(CLEAR).filter(k=>active(f,k)),o=[];a.forEach((x,i)=>a.slice(i+1).forEach(y=>o.push({k:[x,y],n:run(without(without(f,x),y)).hits.length})));return o.sort((p,q)=>q.n-p.n)};
  return{run,merge,fails,parts,index,share,unique,loosen,loosenPairs,without,active,CLEAR,cellsFor}}

// Plain-rule brief reader. No AI call: every word it understood is shown back to the planner.
function readBrief(text,M){
  const f=EMPTY(),got=[],skip=[];let t=' '+text.toLowerCase().replace(/[–—]/g,'-').replace(/₹\s*/g,'₹').replace(/\b(?:rs\.?|inr)\s*(?=\d)/g,'₹')+' ';
  const push=(k,v,l)=>{[].concat(v).forEach(x=>{if(!f[k].includes(x))f[k].push(x)});got.push(l)};
  let m;
  if(m=t.match(/(?:₹\s*)?\b([\d,.]+)\s*(lakhs?|lacs?|l|crores?|cr)\b/)){const n=parseFloat(m[1].replace(/,/g,''));f.budget=n*(m[2][0]==='c'?1e7:1e5);got.push('Budget ₹'+f.budget.toLocaleString('en-IN'));t=t.replace(m[0],' ')}
  else if(m=t.match(/\bbudget\b(?:\s*(?:of|is|:|=))?\s*₹?\s*(\d+(?:,\d+)*)(?![\d,]*\s*(?:-|to)\s*\d)/)||t.match(/₹?\s*\b()(\d+(?:,\d+)*)\s*budget\b/)){const n=+(m[1]||m[2]).replace(/,/g,'');if(n>=1000){f.budget=n;got.push('Budget ₹'+n.toLocaleString('en-IN'));t=t.replace(m[0],' ')}}
  // a price range: needs ₹ or the word CPM, floor or price next to it, so "25-34" stays an age range
  for(const r of t.matchAll(/(₹)?(?<!\d|\d,)(\d{2,4})\s*(?:-|to|and)\s*(₹)?(\d{2,4})(?!\d|,\d)/g)){
    const lo=+r[2],hi=+r[4],before=t.slice(0,r.index),after=t.slice(r.index+r[0].length),near=/(cpm|floor|price|rate)[^.;,\d]{0,15}$/.test(before)||/^\s*(floor|cpm)/.test(after);
    if(lo>hi||!(r[1]||r[3]||near&&hi>=100))continue;
    const fl=/floor[^.;,\d]{0,15}$/.test(before)||/^\s*floor/.test(after),a=fl?'floorMin':'cpmMin',b=fl?'floorMax':'cpmMax';
    if(f[a]!=null||f[b]!=null)continue;f[a]=lo;f[b]=hi;got.push((fl?'Floor':'Quoted')+` CPM ₹${lo}–${hi}`);t=t.slice(0,r.index)+' '.repeat(r[0].length)+after}
  const price=t.match(/()(?:under|below|less than|up to|upto|max(?:imum)?|within|<=?|≤)\s*(?:a\s*)?(floor)?\s*(?:cpm)?\s*(?:of\s*)?₹?\s*(\d{2,4})(?!\s*-?\s*(?:\d|year|yr|age))/);
  if(price){const n=+price[3],fl=/floor/.test(price[0])||/floor[^.;,]{0,10}$/.test(t.slice(0,price.index))||/^\s*floor/.test(t.slice(price.index+price[0].length));if(f[fl?'floorMax':'cpmMax']==null){f[fl?'floorMax':'cpmMax']=n;got.push((fl?'Floor':'Quoted')+' CPM up to ₹'+n)}t=t.replace(price[0],' ')}
  // filters can only include, so a negated language or gender is left out and said so
  const LN='(?:'+M.langs.map(l=>l.toLowerCase()).join('|')+'|bangla|women|woman|females?|ladies|men|man|males?)';
  for(const n of t.matchAll(new RegExp('\\b(?:not|no|except|excluding|exclude|without|avoid|skip)\\s+(?:in\\s+)?('+LN+'(?:\\s*(?:/|\\bor\\b|\\bnor\\b)\\s*'+LN+')*)\\b','g'))){
    skip.push(`“${n[0].trim()}”: filters can only include, so pick what you want instead`);t=t.replace(n[0],' '.repeat(n[0].length))}
  if(/\bnon-?\s?metros?\b/.test(t))skip.push('“non-metros”: there is no filter for places outside the metros, so pick states instead');
  if(/\b(women|woman|females?|ladies|moms?|mothers?|housewives|homemakers)\b/.test(t))push('gender','Female','Gender: Female');
  if(/\b(men|man|males?|dads?|fathers?)\b/.test(t))push('gender','Male','Gender: Male');
  const bands=[[18,24],[25,34],[35,44],[45,54],[55,99]];
  for(const a of t.matchAll(/\b(\d{2})\s*(?:-|to)\s*(\d{2})\b/g)){const lo=+a[1],hi=+a[2];const s=M.ages.filter((_,i)=>bands[i][0]<=hi&&bands[i][1]>=lo);if(s.length)push('age',s,'Age: '+s.join(', '))}
  if(a=t.match(/\b(\d{2})\s*\+|\babove (\d{2})\b/)){const lo=+(a[1]||a[2]);const s=M.ages.filter((_,i)=>bands[i][1]>=lo);push('age',s,'Age: '+s.join(', '))}
  var a; if(/\b(gen ?z|youth|college|students?)\b/.test(t))push('age','18–24','Age: 18–24'); if(/\bmillennials?\b/.test(t))push('age',['25–34','35–44'],'Age: 25–34, 35–44');
  if(/\b(top 8|metros?|big cities|tier ?1)\b/.test(t)&&!/non-?\s?metros?/.test(t))push('geo','Top 8 metros','Geography: Top 8 metros');
  const alias={'Delhi NCR':/\b(delhi|ncr|gurgaon|gurugram|noida)\b/,Bengaluru:/\b(bengaluru|bangalore)\b/,Mumbai:/\b(mumbai|bombay)\b/,Chennai:/\b(chennai|madras)\b/,Kolkata:/\b(kolkata|calcutta)\b/};
  for(const c of M.metros)if((alias[c]||new RegExp('\\b'+c.toLowerCase()+'\\b')).test(t))push('geo',c,'Geography: '+c);
  for(const s of M.states)if(new RegExp('\\b'+s.toLowerCase()+'\\b').test(t)||(s==='Uttar Pradesh'&&/\bup\b(?! to)/.test(t)))push('geo',s,'Geography: '+s);
  if(/\b(national|all india|pan-?\s?india|nationwide)\b/.test(t))push('geo','National','Geography: National');
  if(/\bsouth(ern)?( india)?\b/.test(t))push('geo',['Tamil Nadu','Karnataka','Kerala','Andhra Pradesh','Telangana'],'Geography: five southern states');
  t=t.replace(/\btamil nadu\b/g,' ');
  for(const l of M.langs)if(new RegExp('\\b'+l.toLowerCase()+'\\b').test(t)||(l==='Bengali'&&/\bbangla\b/.test(t)))push('language',l,'Language: '+l);
  if(/\bpremium (video|ott|ctv|inventory|content|streaming)\b/.test(t)){push('tier','Premium','Quality: Premium')}
  if(/\bvideos?\b/.test(t))push('media','Video','Media type: Video'); if(/\b(display|banners?)\b/.test(t))push('media','Display','Media type: Display');
  if(/\bott\b|\bstreaming\b/.test(t))push('env','OTT','Environment: OTT'); if(/\b(ctv|connected tv|smart tv|big screen)\b/.test(t))push('env','CTV','Environment: CTV'); if(/\b(web|websites?|mweb)\b/.test(t))push('env','Web/mWeb','Environment: Web/mWeb');
  if(/\bandroid\b/.test(t))push('platform','Android','Platform: Android'); if(/\b(ios|iphone)\b/.test(t))push('platform','iOS','Platform: iOS');
  if(/\b(affluent|hni|high income|premium (households?|homes|audience|women|men|families))\b/.test(t))push('income',['Premium','Upper-Middle'],'Income: Premium, Upper-Middle');
  const cat={Sports:/\bsports?\b/,News:/\bnews\b/,Kids:/\bkids?|children\b/,Music:/\bmusic\b/,Finance:/\b(finance|financial|banking)\b/,Education:/\beducation\b/,Lifestyle:/\blifestyle\b/,Gaming:/\bgaming\b/,Entertainment:/\bentertainment\b/};
  for(const k in cat)if(cat[k].test(t))push('category',k,'Category: '+k);
  const aff={'Cricket fans':/\b(cricket|ipl)\b/,'Movie buffs':/\b(movies?|films?)\b/,'Auto intenders':/\b(auto|cars?|suv|two-?wheelers?)\b/,'Young parents':/\b(parents|mothers|moms)\b/,'Investors':/\b(invest\w*|demat|mutual funds?)\b/,'Working professionals':/\bprofessionals\b/};
  for(const k in aff)if(aff[k].test(t))push('affinity',k,'Affinity: '+k);
  f.got=[...new Set(got)];f.skip=skip;return f}
return{EMPTY,FIT,make,readBrief,GENDERS}})();
if(typeof module!=='undefined')module.exports=Engine;
