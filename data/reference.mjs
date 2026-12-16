// Shared reference tables. Every number here is either sourced (see `sources`) or marked as an assumption.
export const sources = {
  iamai25:  ['IAMAI–Kantar, Internet in India 2025 (958M active users, 57% rural)', 'https://yourstory.com/2026/01/indias-internet-user-base-crosses-950-million-2025-iamai-report'],
  iamai24:  ['IAMAI–Kantar, Internet in India 2024, in Business Standard (53:47 men:women)', 'https://www.business-standard.com/industry/news/india-to-exceed-900mn-internet-users-by-2025-125011600669_1.html'],
  iamai24m: ['IAMAI–Kantar, Internet in India 2024, in Outlook Money (top 9 metros 14% of users)', 'https://www.outlookmoney.com/news/bharat-overtakes-india-in-adding-new-internet-users-for-the-fourth-consecutive-year-in-2024-iamai-kantar'],
  kantarCtv:['Kantar Media Compass Q1 2026 (CTV: 53:47, 46% aged 25–44, 60% NCCS A, one in three rural)', 'https://www.afaqs.com/news/media/connected-tv-reaches-166-million-viewers-in-india-kantar-media-compass-12170501'],
  ormax26:  ['Ormax OTT Audience Report 2026 (665M OTT, 207M CTV viewers)', 'https://www.ormaxmedia.com/stories/the-ormax-ott-audience-report-2026.html'],
  wppCtv:   ['WPP Media and The Trade Desk, CTV India 2026 (47% CTV penetration in metros)', 'https://www.afaqs.com/news/media/rural-india-fuels-3x-ctv-growth-wpp-media-the-trade-desk-report-12400419'],
  ormaxMetro:['Ormax OTT Report 2022 (top 6 metros: 10% of OTT users, 33% of paid subscriptions)', 'https://indiantelevision.com/?p=23131'],
  ficciMicro:['FICCI–EY 2026 on micro-drama (over 70% male, 60–75% from tier 2 and 3 cities)', 'https://www.medianews4u.com/?p=2496754'],
  jhMau:    ['JioStar Q2 FY27 results (JioHotstar 440M monthly users)', 'https://www.exchange4media.com/media-tv-news/jiostar-reports-10-revenue-growth-in-q2-jiohotstar-reaches-440-million-monthly-users-159688.html'],
  jhLang:   ['JioHotstar press note, January 2026 (19 languages)', 'https://cdn.jiostar.com/jiostar/wp-content/uploads/2026/01/JioHotstar-Introduces-Monthly-Plans.pdf'],
  zeeLang:  ['Zee annual report 2025 (ZEE5: content in 12 languages)', 'https://www.zee.com/investor-relations/annual-report-2025/pdf/digital.pdf'],
  zeeWiki:  ['ZEE5 on Wikipedia (119.5M monthly users, December 2022)', 'https://en.wikipedia.org/wiki/ZEE5'],
  sunStore: ['Sun NXT App Store listing (Tamil, Telugu, Kannada, Malayalam, Hindi, Marathi, Bengali)', 'https://apps.apple.com/app/id1219675433'],
  jtvHelp:  ['Jio help page (JioTV+ runs on the set-top box, Android TV, Apple TV, Fire TV)', 'https://www.jio.com/help/faq/jiofiber/set-top-box/ott-apps/can-i-use-jiotv-on-other-devices-also'],
  jtvPlus:  ['Jio JioTV+ page (preinstalled on the Jio set-top box, 800+ channels)', 'https://www.jio.com/jiohome/services/jiotvplus/'],
  samsung:  ['Samsung newsroom, April 2026 (180+ channels, 14 languages in India)', 'https://news.samsung.com/in/from-kapil-sharma-to-khatra-khatra-khatra-samsung-tv-plus-brings-kings-of-comedy-to-free-streaming'],
  samsungTv:['Samsung newsroom on creator channels (14M+ Samsung smart TVs in India)', 'https://news.samsung.com/in/samsung-tv-plus-inks-first-of-its-kind-content-deal-with-a-lineup-of-top-creators'],
  samsung200:['Samsung newsroom, August 2026 (200 channels in India)', 'https://news.samsung.com/in/samsung-tv-plus-india-expands-to-200-channels-partners-with-nh-studioz'],
  lumikai:  ['Lumikai figures in Entrepreneur India (100M monthly micro-drama users)', 'https://india.entrepreneur.com/?p=97828'],
  coolita:  ['QYOU Media on Coolita (India channels on Croma, Thomson, Panasonic, Lloyd TVs)', 'https://www.afaqs.com/news/ott-streaming/qyou-media-indias-q-play-announces-global-distribution-partnership-with-coolita'],
  browse:   ['36Kr on BrowseHere (14M downloads worldwide, led by Brazil)', 'https://eu.36kr.com/en/p/3014479001806343'],
  tcl:      ['FFalcon profile (TCL Channel: ad-funded streaming, 24M users worldwide)', 'https://app.dealroom.co/companies/ffalcon'],
  movieark: ['MovieArk listing (Falcon Global Tech, 3,000+ free films)', 'https://www.bluestacks.com/apps/entertainment/movieark-stream-movies-live-on-pc.html'],
  viki:     ['Rakuten Viki on Wikipedia (global service, 70M+ users)', 'https://en.wikipedia.org/wiki/Rakuten_Viki'],
  soda:     ['Soda Reels App Store listing (20 languages including Hindi and Bengali)', 'https://apps.apple.com/gb/app/id6758488784'],
  fun:      ['Fun Drama App Store listing (English only; listing removed since checked, December 2026)', 'https://apps.apple.com/us/app/-/id6758428838'],
  swMoney:['Similarweb, moneycontrol.com','https://www.similarweb.com/website/moneycontrol.com/'],
  swNews: ['Similarweb, newsbytesapp.com','https://www.similarweb.com/website/newsbytesapp.com/'],
  swCric: ['Similarweb, cricbuzz.com','https://www.similarweb.com/website/cricbuzz.com/'],
  swNbt:  ['Similarweb, navbharattimes.indiatimes.com','https://www.similarweb.com/website/navbharattimes.indiatimes.com/'],
  swCbse: ['Similarweb, learncbse.in','https://www.similarweb.com/website/learncbse.in/'],
  swHt:   ['Similarweb, hindustantimes.com','https://www.similarweb.com/website/hindustantimes.com/'],
  swLh:   ['Similarweb, livehindustan.com','https://www.similarweb.com/website/livehindustan.com/'],
  swJag:  ['Similarweb, jagran.com','https://www.similarweb.com/website/jagran.com/'],
  swEen:  ['Similarweb, eenadu.net','https://www.similarweb.com/website/eenadu.net/'],
  swAaj:  ['Similarweb, aajtak.in','https://www.similarweb.com/website/aajtak.in/'],
};
export const LANGS = ['Hindi','English','Tamil','Telugu','Kannada','Malayalam','Bengali','Marathi','Gujarati','Punjabi','Odia','Bhojpuri','Assamese'];
export const AGES = ['18–24','25–34','35–44','45–54','55+'];
export const INCOMES = ['Premium','Upper-Middle','Middle','Lower-Middle','Value'];
export const METROS = ['Mumbai','Delhi NCR','Bengaluru','Hyderabad','Chennai','Pune','Kolkata','Ahmedabad'];

// India split into 8 metros + rest of each state, so metro and state filters never double count.
// n = active internet users in millions (my allocation; scaled to 958M, metros ≈ 13% to match IAMAI–Kantar).
// l = share of internet use by language in that place (assumption from census mother tongue + English use).
const c=(id,state,n,l,metro=false)=>({id,state,n,l,metro});
export const CELLS = [
  c('Mumbai','Maharashtra',27,{Hindi:.48,English:.16,Marathi:.27,Gujarati:.06,Tamil:.015,Telugu:.015},true),
  c('Delhi NCR','Delhi NCR',27,{Hindi:.78,English:.16,Punjabi:.04,Bengali:.02},true),
  c('Bengaluru','Karnataka',14,{Kannada:.38,English:.22,Hindi:.15,Tamil:.1,Telugu:.12,Malayalam:.03},true),
  c('Hyderabad','Telangana',13,{Telugu:.58,Hindi:.22,English:.18,Tamil:.01,Marathi:.01},true),
  c('Chennai','Tamil Nadu',12,{Tamil:.72,English:.17,Telugu:.07,Hindi:.03,Malayalam:.01},true),
  c('Pune','Maharashtra',8,{Marathi:.5,Hindi:.3,English:.18,Gujarati:.02},true),
  c('Kolkata','West Bengal',14,{Bengali:.6,Hindi:.26,English:.14},true),
  c('Ahmedabad','Gujarat',8,{Gujarati:.6,Hindi:.28,English:.12},true),
  c('mh','Maharashtra',72,{Marathi:.66,Hindi:.29,English:.05}),
  c('ka','Karnataka',40,{Kannada:.78,Telugu:.06,Hindi:.07,English:.06,Marathi:.03}),
  c('tg','Telangana',21,{Telugu:.87,Hindi:.08,English:.05}),
  c('tn','Tamil Nadu',52,{Tamil:.9,English:.06,Telugu:.03,Hindi:.01}),
  c('wb','West Bengal',49,{Bengali:.85,Hindi:.11,English:.04}),
  c('gj','Gujarat',46,{Gujarati:.72,Hindi:.24,English:.04}),
  c('up','Uttar Pradesh',126,{Hindi:.88,Bhojpuri:.08,English:.04}),
  c('br','Bihar',62,{Hindi:.78,Bhojpuri:.19,English:.03}),
  c('mp','Madhya Pradesh',53,{Hindi:.95,English:.04,Marathi:.01}),
  c('rj','Rajasthan',54,{Hindi:.96,English:.04}),
  c('ap','Andhra Pradesh',41,{Telugu:.93,English:.05,Hindi:.02}),
  c('kl','Kerala',29,{Malayalam:.87,English:.1,Tamil:.02,Hindi:.01}),
  c('od','Odisha',29,{Odia:.82,Hindi:.14,English:.04}),
  c('jh','Jharkhand',23,{Hindi:.84,Bengali:.08,Bhojpuri:.05,English:.03}),
  c('as','Assam',22,{Assamese:.6,Bengali:.2,Hindi:.15,English:.05}),
  c('pb','Punjab',24,{Punjabi:.6,Hindi:.33,English:.07}),
  c('hr','Haryana',18,{Hindi:.94,English:.06}),
  c('cg','Chhattisgarh',20,{Hindi:.96,English:.04}),
  c('uk','Uttarakhand',8,{Hindi:.94,English:.06}),
  c('ot','Other states and UTs',36,{Hindi:.55,English:.3,Punjabi:.05,Bengali:.1}),
];
export const STATES=[...new Set(CELLS.map(x=>x.state))].sort((a,b)=>a.startsWith('Other')?1:b.startsWith('Other')?-1:a.localeCompare(b));

// Audience starting points by screen.
export const BASE = {
  Web:{women:.47,age:[.24,.30,.22,.14,.10],inc:[.06,.13,.28,.30,.23],metroK:1.2, label:'Indian internet users'},
  OTT:{women:.46,age:[.25,.30,.22,.13,.10],inc:[.07,.14,.29,.29,.21],metroK:1.0, label:'Indian OTT viewers'},
  CTV:{women:.47,age:[.20,.26,.23,.17,.14],inc:[.15,.25,.33,.19,.08],metroK:2.6, label:'Indian CTV viewers'},
};
// "Typical" = internet base, used for every index (100 = average Indian internet user)
export const TYPICAL = {women:.47,men:.53,age:BASE.Web.age,inc:BASE.Web.inc};
