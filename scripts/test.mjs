// Checks the data against the brief's rules, then the filter logic. Run: npm test
import fs from 'node:fs';import assert from 'node:assert/strict';import {build} from './model.mjs';import {enrichment} from '../data/enrichment.mjs';
const R=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const E=new Function(R('src/engine.js')+';return Engine')(),d=build(R('data/input.csv')),X=E.make(d),M=d.meta;
let n=0;const t=(name,fn)=>{fn();n++;console.log('ok  '+name)};
const L=d.props.flatMap(p=>p.lines),sum=a=>a.reduce((x,y)=>x+y,0),near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
const F=o=>({...E.EMPTY(),...o}),names=f=>X.run(f).hits.map(h=>h.name);
t('30 rows in, 26 properties out, no repeated names',()=>{assert.equal(L.length,30);assert.equal(d.props.length,26);assert.equal(new Set(d.props.map(p=>p.name)).size,26)});
t('every split adds to exactly 100%',()=>L.forEach(l=>{near(sum(l.gender),1);near(sum(l.age),1);near(sum(l.inc),1);near(sum(l.geo),1);near(sum(Object.values(l.langMix)),1,1e-6)}));
t('floor is never above CPM and always above zero',()=>L.forEach(l=>assert.ok(l.floor>0&&l.floor<=l.cpm)));
t('no two properties share an audience split',()=>{for(const k of['gender','age','inc'])for(let i=0;i<d.props.length;i++)for(let j=0;j<i;j++){const a=d.props[i].lines[0],b=d.props[j].lines[0];assert.notEqual([a.gender,a.age,a.inc].join(),[b.gender,b.age,b.inc].join());if(k!=='gender')assert.notEqual(a[k].join(),b[k].join(),`${k}: ${a.prop} and ${b.prop}`)}});
t('no live property ever shows zero reach',()=>{for(const g of[[],...M.metros.map(x=>[x]),['Top 8 metros'],['Bihar']])for(const a of[[],...M.ages.map(x=>[x])])for(const i of[[],...M.incomes.map(x=>[x])])X.run(F({geo:g,age:a,income:i,weak:true})).hits.forEach(h=>assert.ok(h.reach>=1))});
t('reach with no filters equals India users',()=>X.run(F({})).hits.forEach(h=>assert.equal(h.reach,h.users)));
t('JioHotstar appears for every language it carries',()=>['Tamil','Telugu','Kannada','Malayalam','Bengali','Marathi','Hindi','English'].forEach(l=>assert.ok(names(F({language:[l]})).includes('JioHotstar'))));
t('Tamil returns Sun NXT and ZEE5, never Jagran or Eenadu',()=>{const r=names(F({language:['Tamil']}));assert.ok(r.includes('Sun NXT')&&r.includes('ZEE5')&&!r.includes('Jagran')&&!r.includes('Eenadu'))});
const opts={platform:['Android','iOS','Web','CTV/Smart TV'],media:['Display','Video'],env:['App','OTT','CTV','Web/mWeb'],geo:['National','Top 8 metros',...M.metros,...M.states],category:['Sports','News','Kids','Finance'],language:M.langs,affinity:['Cricket fans','Movie buffs','Auto intenders'],gender:E.GENDERS,age:M.ages,income:M.incomes,tier:['Premium','Standard','Long tail']};
t('inside a filter choices are OR: pair = union of singles',()=>{for(const k in opts)for(const a of opts[k])for(const b of opts[k]){const u=new Set([...names(F({[k]:[a]})),...names(F({[k]:[b]}))]);assert.deepEqual(names(F({[k]:[a,b]})).sort(),[...u].sort())}});
t('across filters is AND, checked on the same row',()=>{for(const a of opts.language)for(const b of opts.env)for(const q of opts.age){const r=names(F({language:[a],env:[b],age:[q]}));const want=d.props.filter(p=>p.lines.some(l=>l.langs.includes(a)&&l.env.includes(b)&&X.index.age(l,q)>=E.FIT)).map(p=>p.name);assert.deepEqual(r,want)}});
t('average CPM is the mean of the CPM column',()=>{const r=X.run(F({env:['CTV']}));near(r.avgCpm,sum(r.hits.map(h=>h.cpm))/r.hits.length)});
t('a CTV filter uses the TV price and users only',()=>{const h=X.run(F({env:['CTV']})).hits.find(h=>h.name==='JioHotstar');assert.equal(h.cpm,220);assert.equal(h.users,35e6)});
t('women 25–34 in metros is smaller than women in metros, smaller than metros',()=>{const g=o=>X.run(F({geo:['Top 8 metros'],weak:true,...o})).hits[0].reach;assert.ok(g({gender:['Female'],age:['25–34']})<g({gender:['Female']})&&g({gender:['Female']})<g({}))});
t('metro plus rest of state equals the state, with no double count',()=>{const g=o=>X.run(F({geo:o})).hits[0].reach;assert.equal(g(['Maharashtra']),g(['Maharashtra','Mumbai','Pune']))});
t('website age peaks match Similarweb',()=>L.filter(l=>l.csvType==='Web').forEach(l=>assert.equal(l.age.indexOf(Math.max(...l.age)),l.prop==='Learn CBSE'?0:1)));
t('every field has a status, method and confidence; every source exists',()=>L.forEach(l=>Object.entries(l.F).forEach(([k,f])=>{assert.ok(['given','known','estimated'].includes(f.status)&&['High','Medium','Low'].includes(f.conf)&&f.method.length>10,l.prop+k);f.src.forEach(s=>assert.ok(M.sources[s],s))})));
t('the test brief is read correctly and returns a defensible list',()=>{const f=E.readBrief('Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM.',M);assert.deepEqual([f.gender,f.age,f.geo,f.language,f.media,f.tier,f.cpmMax],[['Female'],['25–34'],['Top 8 metros'],['Hindi','English'],['Video'],['Premium'],250]);
  const r=X.run(f).hits.sort((a,b)=>b.reach-a.reach);r.forEach(h=>assert.ok(h.cpm<=250));console.log('    '+r.map(h=>h.name+' '+(h.reach/1e6).toFixed(2)+'M').join(', '))});
t('an impossible mix returns nothing and names a filter to loosen',()=>{const f=F({category:['Education'],env:['CTV'],language:['Hindi']});assert.equal(X.run(f).hits.length,0);assert.ok(X.loosen(f)[0].n>0)});
// brief reader
const B=t=>E.readBrief(t,M);
t('a price range sets quoted or floor CPM, and an age range stays an age',()=>{let f=B('CPM 150-250, news, web');assert.deepEqual([f.cpmMin,f.cpmMax,f.floorMin,f.floorMax],[150,250,null,null]);
  f=B('floor ₹100 to ₹150, CTV');assert.deepEqual([f.cpmMin,f.cpmMax,f.floorMin,f.floorMax],[null,null,100,150]);f=B('women 25-34, CPM under 250');assert.deepEqual([f.age,f.cpmMin,f.cpmMax],[['25–34'],null,250])});
t('a negated language or gender is not selected, and is named as not used',()=>{let f=B('Not Hindi, only Tamil');assert.deepEqual(f.language,['Tamil']);assert.ok(f.skip.some(x=>/not hindi/.test(x)));f=B('women, not men');assert.deepEqual(f.gender,['Female'])});
t('a plain-number budget is read, and lakh still works',()=>{assert.equal(B('Budget 1000000').budget,1e6);assert.equal(B('₹10,00,000 budget').budget,1e6);assert.equal(B('budget 12 lakh').budget,12e5);assert.equal(B('CPM 150-250, budget 1000000').budget,1e6)});
t('non-metros is named as not supported and sets no place',()=>{const f=B('women in non-metros');assert.deepEqual(f.geo,[]);assert.ok(f.skip.some(x=>/non-metros/.test(x)))});
// bad CSV input
const csv=R('data/input.csv'),Xof=c=>{const b=build(c);return{b,X:E.make(b)}},jh=r=>r.hits.find(h=>h.name==='JioHotstar');
t('a missing CPM is not ₹0: left out of averages, flagged, and never meets a price filter',()=>{const{b,X:Y}=Xof(csv.replace('JioHotstar,OTT,155,','JioHotstar,OTT,,'));const l=b.props.find(p=>p.name==='JioHotstar').lines.find(x=>x.csvType==='OTT');
  assert.equal(l.cpm,null);assert.equal(l.floor,null);assert.equal(l.F.cpm.status,'missing');assert.ok(l.flags.some(x=>x.short==='Price missing'));assert.equal(jh(Y.run(F({}))).cpm,220);
  const o=Y.run(F({env:['OTT']}));assert.equal(jh(o).cpm,null);near(o.avgCpm,sum(o.hits.filter(h=>h.cpm!=null).map(h=>h.cpm))/(o.hits.length-1));assert.ok(!Y.run(F({env:['OTT'],cpmMax:250})).hits.some(h=>h.name==='JioHotstar'))});
t('missing users are not 0: flagged, no reach from that row, and null when no row has users',()=>{const{b,X:Y}=Xof(csv.replace('JioHotstar,OTT,155,"350,000,000"','JioHotstar,OTT,155,'));const l=b.props.find(p=>p.name==='JioHotstar').lines.find(x=>x.csvType==='OTT');
  assert.equal(l.users,null);assert.equal(l.F.users.status,'missing');assert.ok(l.flags.some(x=>x.short==='Users missing'));assert.equal(jh(Y.run(F({}))).users,35e6);const h=jh(Y.run(F({env:['OTT']})));assert.equal(h.users,null);assert.equal(h.reach,null)});
t('blank lines in the CSV are skipped',()=>assert.deepEqual(build(csv.replace('\nViki','\n\n , ,\nViki')+'\n\n').props.map(p=>p.name),d.props.map(p=>p.name)));
t('an App row builds; a row with no enrichment stops the build and names the row',()=>{const k='Viki: Asian Dramas & Movies';enrichment[k+'|App']={...enrichment[k+'|OTT']};
  try{const{b,X:Y}=Xof(csv.replace(k+',OTT',k+',App'));const l=b.props.find(p=>p.name==='Viki').lines[0];assert.equal(l.csvType,'App');assert.deepEqual(l.env,['App']);assert.ok(Y.run(F({env:['App']})).hits.some(h=>h.name==='Viki'))}finally{delete enrichment[k+'|App']}
  assert.throws(()=>build(csv.trim()+'\nfoo.com,Web,70,"1,000"'),/CSV row 32: no entry for "foo.com\|Web"/);assert.throws(()=>build(csv.trim()+'\nFoo,App,70,"1,000"'),/CSV row 32/)});
console.log(n+' checks passed');
