import fs from 'node:fs';
import {CELLS,BASE,TYPICAL,AGES,INCOMES,METROS,STATES,LANGS,sources} from '../data/reference.mjs';
import {enrichment,OVERLAP} from '../data/enrichment.mjs';
const num=v=>{v=String(v??'').replace(/[,\s]/g,'');return v!==''&&isFinite(+v)?+v:null};
export function parseCSV(t){return t.replace(/\r/g,'').trim().split('\n').map((l,i)=>[l,i+1]).slice(1).filter(([l])=>!/^[\s,]*$/.test(l)).map(([l,row])=>{const c=[...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(m=>m[2]??m[1]);return{csvRow:row,name:(c[0]||'').trim(),type:(c[1]||'').trim(),cpm:num(c[2]),users:num(c[3])}})}
const sum=a=>a.reduce((x,y)=>x+y,0), norm=a=>{const s=sum(a);return a.map(x=>x/s)};
const med=a=>{a=[...a].sort((x,y)=>x-y);const n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2};
const sig=x=>1/(1+Math.exp(-x)), logit=p=>Math.log(p/(1-p));
// round shares to whole-number tenths of a percent that add to exactly 100.0
export const round1000=a=>{const r=a.map(x=>x*1000),f=r.map(Math.floor);let left=1000-sum(f);r.map((x,i)=>[x-f[i],i]).sort((p,q)=>q[0]-p[0]).slice(0,left).forEach(([,i])=>f[i]++);return f.map(x=>x/1000)};
const pc=x=>(x*100).toFixed(x<.1?1:0)+'%';
const fmtM=n=>n>=1e6?+(n/1e6).toFixed(n<1e7?2:1)+'M':Math.round(n/1e3)+'K';
export function build(csv){
  const rows=parseCSV(csv);
  const N=sum(CELLS.map(c=>c.n)), pop=CELLS.map(c=>c.n/N);
  for(const r of rows){if(!['OTT','CTV','Web','App'].includes(r.type))throw Error(`CSV row ${r.csvRow} (${r.name}): type "${r.type}" is not OTT, CTV, App or Web`);if(!enrichment[r.name+'|'+r.type])throw Error(`CSV row ${r.csvRow}: no entry for "${r.name}|${r.type}" in data/enrichment.mjs`)}
  const medCpm={}; for(const t of ['OTT','CTV','Web','App']){const p=rows.filter(r=>r.type===t&&r.cpm!=null).map(r=>r.cpm);if(p.length)medCpm[t]=med(p)}
  // visits per user on the web rows where the two figures agree
  const ratio=rows.filter(r=>r.type==='Web').map(r=>{const e=enrichment[r.name+'|Web'];return{r,e,v:e.visits*1e6*(e.india??1)}});
  const okRatio=ratio.filter(x=>x.r.users>0&&x.v/x.r.users>=1).map(x=>x.v/x.r.users), vpu=med(okRatio);
  const lines=rows.map(r=>{
    const e=enrichment[r.name+'|'+r.type];
    const screen=e.screen||(r.type==='App'?'OTT':r.type), B=BASE[screen], flags=[], F={};
    // users
    let users=r.users, uStatus='given', uConf=e.reachConf||'Medium', uMethod=`${fmtM(r.users)} given in the CSV.`, uSrc=[...(e.reachSrc||[])];
    if(users==null){uStatus='missing';uConf='Low';uMethod='Not given in the CSV. Reach is shown as not given and left out of totals; it is never treated as zero.';uSrc=[];
      flags.push({type:'missing',short:'Users missing',text:`Monthly users not given in the CSV for the ${r.type} row`})}
    else if(e.reachNote) uMethod+=' '+e.reachNote;
    if(users!=null&&e.visits){
      const v=e.visits*1e6*(e.india??1), k=v/r.users; uSrc=[e.visSrc];
      const vTxt=`${fmtM(v)} monthly visits${e.india?' from India':''} (${sources[e.visSrc][0].split(',')[0]})`;
      if(k<1/3){users=Math.round(v/vpu/1e4)*1e4;uStatus='estimated';uConf='Low';
        uMethod=`Corrected. The CSV gives ${fmtM(r.users)} users but the site gets only ${vTxt}. Users cannot be many times the visits, and no measurement gap explains ${Math.round(1/k)}×. Replaced with visits ÷ ${vpu.toFixed(1)}, the median visits per user on the sites here that pass this check.`;
        flags.push({type:'users',short:'Users corrected',text:`Given ${fmtM(r.users)}, corrected to ${fmtM(users)}`});}
      else if(k<1){uConf='Low';uMethod=`${fmtM(r.users)} given in the CSV and kept, but it is above ${vTxt}. Two tools can disagree by this much, so it is flagged, not changed. Ask the publisher for analytics.`;
        flags.push({type:'users',short:'Check users',text:`${fmtM(r.users)} users is above ${fmtM(v)} measured visits`});}
      else uMethod=`${fmtM(r.users)} given in the CSV. ${vTxt}, so about ${k.toFixed(1)} visits per user. Consistent.`;
    }
    F.users={status:uStatus,conf:uConf,method:uMethod,src:uSrc};
    // geography: language mix × internet users per place × metro lift × home-state lift
    const K=B.metroK*(e.metroK||1), langs=Object.keys(e.lang);
    const natural=CELLS.map(c=>c.n);
    let geo=CELLS.map(()=>0);
    if(e.natural) geo=natural.slice(); else for(const l of langs){const d=CELLS.map(c=>c.n*(c.l[l]||0)),s=sum(d);d.forEach((x,i)=>geo[i]+=e.lang[l]*x/s)}
    geo=norm(geo.map((x,i)=>x*(CELLS[i].metro?K:1)*((e.home||{})[CELLS[i].state]||1)));
    const metro=sum(geo.filter((_,i)=>CELLS[i].metro));
    const stShare=s=>sum(geo.filter((_,i)=>CELLS[i].state===s)), stPop=s=>sum(pop.filter((_,i)=>CELLS[i].state===s));
    const idx=Object.fromEntries(STATES.map(s=>[s,stShare(s)/stPop(s)]));
    const strong=STATES.filter(s=>idx[s]>=.5), cover=sum(strong.map(stPop)), national=cover>=.6;
    const mIdx=Object.fromEntries(METROS.map(m=>{const i=CELLS.findIndex(c=>c.id===m);return[m,geo[i]/pop[i]]}));
    const geoTags=[...(national?['National']:[]),'Top 8 metros',...METROS.filter(m=>mIdx[m]>=.5),...strong.map(s=>s==='Delhi NCR'?null:s).filter(Boolean)];
    F.geo={status:'estimated',conf:(e.home||langs.length===1)?'Medium':(e.market==='India audience unverified'?'Low':'Medium'),src:['iamai25','iamai24m'],
      method:(e.natural?`Follows where internet users live, because ${e.natWhy}.`:`Each language’s audience is spread over the places where that language is used online.`)+(e.home?` Then lifted in ${Object.entries(e.home).filter(x=>x[1]>1).map(x=>x[0]).join(', ')}, its home markets.`:'')+` Tagged to a place when its share there is at least half of that place’s share of Indian internet users.${national?` Tagged National: strong places hold ${pc(cover)} of internet users.`:` Not tagged National: strong places hold only ${pc(cover)} of internet users.`}`};
    F.metro={status:'estimated',conf:e.market==='India audience unverified'?'Low':'Medium',src:screen==='CTV'?['iamai24m','wppCtv','kantarCtv']:['iamai24m','ormaxMetro'],
      method:`${pc(metro)} of users in the top 8 metros. Metros hold about 13% of internet users; ${screen==='CTV'?'smart TVs lift that 2.6×':screen==='Web'?'web news and services lift that 1.2×':'OTT viewing is spread about the same'}, then ×${(e.metroK||1).toFixed(2)} for this property.`};
    // gender (known-gender share of women), then unknown
    let women,gm,gs,gconf;
    if(Array.isArray(e.g)){let x=logit(B.women);const parts=[];let prev=B.women;for(const[d,w]of e.g){x+=d;const n=sig(x);parts.push(`${n>=prev?'+':'−'}${Math.abs((n-prev)*100).toFixed(1)} points for ${w}`);prev=n}women=sig(x);
      gm=`Starts at ${pc(B.women)} women among ${B.label}. ${parts.join('; ')}. Result ${pc(women)}.`;gs=[screen==='CTV'?'kantarCtv':'iamai24',...(e.gSrc||[])];gconf=e.gConf||(e.market==='India audience unverified'?'Low':'Medium');
      F.gender={status:'estimated',conf:gconf,method:gm,src:gs}}
    else{women=e.g.women;F.gender={status:'known',conf:'Medium',src:[e.g.src],method:`Similarweb measures ${(women*100).toFixed(1)}% women on this site. Medium, because it is a panel that can miss in-app browsers.`}}
    const unk=e.unknown; const g=round1000([(1-women)*(1-unk),women*(1-unk),unk]);
    F.gender.method+=` ${pc(unk)} left as unknown: ${e.unkWhy}.`;
    // age
    const ya=[.6,.25,-.1,-.4,-.7],ma=[-.3,.5,.4,-.3,-.6];
    const age=round1000(norm(B.age.map((b,i)=>b*Math.exp(e.y*ya[i]+(e.mid||0)*ma[i]))));
    const top=AGES[age.indexOf(Math.max(...age))];
    F.age={status:'estimated',conf:e.market==='India audience unverified'||e.minors||screen==='OTT'?'Low':'Medium',src:[...(screen==='CTV'?['kantarCtv']:[]),...(e.g.src?[e.g.src]:[])],
      method:`Starts from ${screen==='CTV'?'an age mix set near Kantar’s':'an assumed age mix'} for ${B.label} (${B.age.map(pc).join(', ')}). Moved ${Math.abs(e.y)<.03?'very little':e.y>0?'younger':'older'}: ${e.yWhy}.${e.mid>.1?' Extra weight on 25–44.':''} Largest group ${top}${e.g.src?', which matches Similarweb':''}.${e.minors?' Many real visitors are under 18; they are not in these bands and should not be targeted.':''}`};
    // income
    const mBase=.13*B.metroK/(.13*B.metroK+.87), dm=metro-mBase, ra=[.9,.5,0,-.4,-.9], mt=[2.5,1.6,.4,-.9,-1.6];
    const inc=round1000(norm(B.inc.map((b,i)=>b*Math.exp(e.rich*ra[i])*Math.max(.3,1+mt[i]*dm))));
    F.income={status:'estimated',conf:'Low',src:screen==='CTV'?['kantarCtv']:[],
      method:`Starts from an assumed household income mix for ${B.label}${screen==='CTV'?' (Kantar: 60% are NCCS A)':''}. Moved ${Math.abs(e.rich)<.03?'very little':e.rich>0?'up':'down'}: ${e.richWhy}. Then adjusted for its metro share. No public source gives income by property, so this is always Low.`};
    // price
    const m=medCpm[r.type], out=r.cpm==null||m==null?null:r.cpm>=1.5*m?'high':r.cpm<=.5*m?'low':null, cap=1.5*m, d=e.disc;
    const floor=r.cpm==null?null:Math.floor(Math.min(r.cpm,cap)*(1-d)/5)*5;
    if(r.cpm==null) flags.push({type:'missing',short:'Price missing',text:`CPM not given in the CSV for the ${r.type} row`});
    if(out) flags.push({type:'cpm',short:'Price outlier',text:`₹${r.cpm} is ${(r.cpm/m).toFixed(2)}× the ${r.type} median of ₹${m}`});
    F.cpm=r.cpm==null?{status:'missing',conf:'Low',src:[],method:`Not given in the CSV. Left out of the ${r.type} median and every average CPM, and never matches a price filter.`}:{status:'given',conf:out?'Low':'High',src:[],method:`₹${r.cpm} given in the CSV. ${(r.cpm/m).toFixed(2)}× the ${r.type} median of ₹${m}.${out?' At or above 1.5×, so it is flagged: the price is kept as quoted, but the floor is worked out from the 1.5× limit and the results show the average without it.':' Inside the normal range (0.5× to 1.5×).'}`};
    F.floor=r.cpm==null?{status:'missing',conf:'Low',src:[],method:'Not worked out, because the CSV gives no CPM.'}:{status:'estimated',conf:out?'Low':'Medium',src:[],method:`${out&&r.cpm>cap?`Quoted price limited to ₹${cap} (1.5× median), then `:'Quoted CPM '}less ${Math.round(d*100)}%: ${e.discWhy}. Rounded down to ₹5. Never above the quoted CPM.`};
    // tags
    const envs=e.envs||(r.type==='OTT'?['OTT','App']:r.type==='CTV'?['CTV']:r.type==='App'?['App']:['Web/mWeb']);
    const media=e.media||(r.type==='Web'||r.type==='App'?['Display']:['Video']);
    F.platform={status:'known',conf:e.platConf,src:e.platSrc||[],method:r.type==='Web'?'Website, on desktop and mobile browsers. Any separate app is not in this price list.':'From its app store or product pages.'+(e.prop==='JioTV+'?' It has no phone app: JioTV is the separate phone product.':'')};
    F.env={status:'known',conf:'High',src:[],method:e.prop==='JioTV+'?'Listed as both OTT and CTV in the file. It runs only on TVs.':`Listed as ${r.type} in the CSV.${r.type==='OTT'?' OTT apps also count as in-app inventory.':''}`};
    F.media={status:'estimated',conf:r.type==='Web'?'Medium':r.type==='App'?'Low':'High',src:[],method:e.mediaWhy?e.mediaWhy+'.':r.type==='App'?'In-app ad slots. The file does not say display or video, so Display is assumed; set media in data/enrichment.mjs if the price is for video.':r.cpm==null&&r.type==='Web'?'Website display inventory.':r.type==='Web'?`₹${r.cpm} is a display price, so only Display is tagged. Video on this site needs its own quote.`:'In-stream video is what this price buys.'};
    F.category={status:'known',conf:e.market==='India audience unverified'?'Medium':'High',src:[],method:'Set from what the property mainly carries.'};
    F.language={status:'known',conf:e.langConf,src:e.langSrc,method:e.langNote+' The split between languages is an estimate and does not change reach.'}; if(e.langConf==='Low')F.language.status='estimated';
    F.tier={status:'estimated',conf:'Medium',src:[],method:e.tierWhy+'.'};
    // affinities by rule
    const aff=new Map(e.aff.map(a=>[a,'what it carries']));
    if(screen!=='Web'&&e.cats.includes('Entertainment')&&!['Long tail'].includes(e.tier)) aff.set('Movie buffs',aff.get('Movie buffs')||'film catalogue');
    if(inc[0]+inc[1]>=.36&&(1-women)>=.5&&(screen==='CTV'||e.cats.some(x=>['Finance','News','Sports'].includes(x)))) aff.set('Auto intenders','36%+ in homes above ₹60,000 and half or more men');
    if(inc[0]>=.16) aff.set('Premium shoppers','16%+ in homes above ₹1,00,000');
    if(e.cats.includes('Kids')&&age[1]+age[2]>=.5) aff.set('Young parents','kids’ content and half or more aged 25–44');
    if(age[1]+age[2]>=.54&&inc[0]+inc[1]>=.3) aff.set('Working professionals','54%+ aged 25–44 and 30%+ above ₹60,000');
    F.affinity={status:'estimated',conf:e.market==='India audience unverified'?'Low':'Medium',src:[],method:'Content and audience rules: '+[...aff].map(([a,w])=>`${a} (${w})`).join('; ')+'.'};
    if(e.market==='India audience unverified') flags.push({type:'market',short:'India unverified',text:e.marketWhy});
    else if(e.market==='Global, serves India') flags.push({type:'global',short:'Global service',text:e.marketWhy});
    F.market={status:'known',conf:e.market==='India audience unverified'?'Low':'High',src:[],method:(e.marketWhy||'Built for Indian audiences')+'.'};
    return{csvRow:r.csvRow,csvName:r.name,csvType:r.type,prop:e.prop,users,givenUsers:r.users,cpm:r.cpm,floor,cpmOutlier:!!out,plat:e.plat,env:envs,media,cats:e.cats,langs,langMix:e.lang,geo:(()=>{const g=geo.map(x=>+x.toFixed(9));g[0]+=1-sum(g);return g})(),geoTags,metro,gender:g,women,age,inc,aff:[...aff.keys()],tier:e.tier,market:e.market,minors:!!e.minors,overlapWith:e.overlapWith,flags,F};
  });
  const props=[...new Set(lines.map(l=>l.prop))].map(p=>{const L=lines.filter(l=>l.prop===p).sort((a,b)=>(b.users??-1)-(a.users??-1));return{id:p.toLowerCase().replace(/\+/g,'plus').replace(/[^a-z0-9]+/g,'-'),name:p,overlap:OVERLAP[p]??0,lines:L}});
  return{props,meta:{ages:AGES,incomes:INCOMES,incomeRanges:['₹1,00,000 and above','₹60,000–99,999','₹30,000–59,999','₹15,000–29,999','Under ₹15,000'],metros:METROS,states:STATES.filter(s=>s!=='Delhi NCR'),langs:LANGS,cells:CELLS.map((c,i)=>({id:c.id,state:c.state,metro:c.metro,pop:+pop[i].toFixed(5)})),typical:TYPICAL,universe:958e6,medCpm,vpu,sources,csvRows:rows.length}};
}
if(process.argv[1].endsWith('model.mjs')){
  const d=build(fs.readFileSync(new URL('../data/input.csv',import.meta.url),'utf8'));
  for(const p of d.props)for(const l of p.lines)console.log(p.name.padEnd(17),l.csvType,String((l.users/1e6).toFixed(2)).padStart(7),l.cpm,l.floor,'metro',(l.metro*100).toFixed(1),'W',(l.women*100).toFixed(0),'age',l.age.map(x=>(x*100).toFixed(0)).join('/'),'inc',l.inc.map(x=>(x*100).toFixed(0)).join('/'),l.geoTags.includes('National')?'NAT':'---',l.geoTags.length,l.aff.join(','),l.flags.map(f=>f.short).join('|'));
  console.log(d.meta.medCpm,d.meta.vpu, d.meta.cells.filter(c=>c.metro).reduce((a,c)=>a+c.pop,0));
  for(const n of ['Jagran','Live Hindustan','Navbharat Times','Aaj Tak','Eenadu','Sun NXT','Viki'])console.log(n,d.props.find(p=>p.name===n).lines[0].F.geo.method.slice(-70),d.props.find(p=>p.name===n).lines[0].geoTags.join(','));
}
