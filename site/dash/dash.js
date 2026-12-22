
"use strict";
/* ================= icons ================= */
var P={
 home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
 card:'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 15h4"/>',
 percent:'<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="17" r="2.6"/>',
 receipt:'<path d="M6 2.5h12V21l-2-1.4-2 1.4-2-1.4L10 21l-2-1.4L6 21z"/><path d="M9 7.5h6M9 11.5h6"/>',
 refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3.5v4h-4"/>',
 building:'<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-3.5h4V21"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9z"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.3M18.5 15.4c1.7.8 2.7 2.3 3.1 4.6"/>',
 star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
 grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-8"/><path d="M2.5 20h19"/>',
 palette:'<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.1" fill="currentColor"/><circle cx="12" cy="7.5" r="1.1" fill="currentColor"/><circle cx="16" cy="10" r="1.1" fill="currentColor"/><path d="M12 21c4 0 9-2.4 9-6.5"/>',
 shield:'<path d="M12 3 5 5.5v5c0 4.6 3 8.4 7 10 4-1.6 7-5.4 7-10v-5z"/><path d="m9 11.5 2.2 2.2L15.5 9.5"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
 key:'<circle cx="8" cy="15.5" r="4.5"/><path d="m11.2 12.3 8.3-8.3M17 6.5l2.5 2.5M14 9.5l2 2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 cart:'<circle cx="9.5" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/><path d="M2.5 3.5h2l2.6 12.5h10.6L20.5 7H6"/>',
 bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
 spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
 message:'<path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.6-5.4A8.5 8.5 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.5v1.2"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3"/>',
 eye:'<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>',
 dots:'<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 minus:'<path d="M5 12h14"/>',
 check:'<path d="m4.5 12.5 5 5 10-11"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 chev:'<path d="m9 5 7 7-7 7"/>',
 chevd:'<path d="m5 9 7 7 7-7"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 fold:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9.5 4v16M15.5 9.5 13 12l2.5 2.5"/>',
 download:'<path d="M12 4v11M7 11l5 5 5-5"/><path d="M4.5 20h15"/>',
 edit:'<path d="M4 20h4.5L20 8.5a2.1 2.1 0 0 0-3-3L5.5 17z"/><path d="m14.5 7 3 3"/>',
 phone:'<path d="M5 3.5h4l1.5 5-2.5 2a13 13 0 0 0 5.5 5.5l2-2.5 5 1.5v4a2 2 0 0 1-2.2 2A18.5 18.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5z"/>',
 mail:'<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
 cal:'<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 arrow:'<path d="M4 12h15M13.5 6l6 6-6 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".7" fill="currentColor"/>',
 alert:'<path d="M12 3.5 2.8 20h18.4z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".7" fill="currentColor"/>',
 pause:'<path d="M9 5v14M15 5v14"/>',
 link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.5 1.5"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8l1.2 2.7 2.8-1 1 2.8 2.9.6-.8 2.9 2.3 1.9-2 2.1.8 2.9-2.9.6-1 2.8-2.8-1L12 21.2l-1.2-2.7-2.8 1-1-2.8-2.9-.6.8-2.9-2.3-1.9 2-2.1-.8-2.9 2.9-.6 1-2.8 2.8 1z"/>',
 store:'<path d="M4 7.5 5.5 3.5h13L20 7.5a3.4 3.4 0 0 1-6.8.6 3.4 3.4 0 0 1-6.4 0A3.4 3.4 0 0 1 4 7.5z"/><path d="M5.5 12.5V21h13v-8.5M9.5 21v-5h5v5"/>',
 wallet:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="15" r="1" fill="currentColor"/>',
 send:'<path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8z"/>',
 trash:'<path d="M4 7h16M9.5 7V4h5v3M6.5 7l1 13.5h9l1-13.5"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
 filter:'<path d="M4 6h16M7 12h10M10 18h4"/>',
 sliders:'<path d="M5 7h9M18 7h1M5 17h3M12 17h7"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
 idcard:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2.2"/><path d="M5.8 16.5c.6-1.6 1.5-2.3 2.7-2.3s2.1.7 2.7 2.3M14.5 9.5H18M14.5 13H18"/>',
 briefcase:'<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V6a3 3 0 0 1 3-3 3 3 0 0 1 3 3v2M3 13.5h18"/>',
 crown:'<path d="m4 18-1.2-9L8 13l4-6.5L16 13l5.2-4L20 18z"/><path d="M4.5 21h15"/>',
 layers:'<path d="m12 3.5 9 4.5-9 4.5-9-4.5z"/><path d="m3.5 12.5 8.5 4.2 8.5-4.2M3.5 16.8l8.5 4.2 8.5-4.2"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/>',
 moon:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
 scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.8 20 19M8.5 16.2 20 5"/>',
 music:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.8"/><circle cx="17.5" cy="16" r="2.8"/>',
 utensils:'<path d="M7 3v7M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 12.5V21M17.5 3c-1.8 1.8-2.5 4.5-2.5 7h2.5v11M17.5 3v18"/>',
 doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
 layout:'<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M9.5 9.5V20"/>',
 mega:'<path d="m4 11 14-5v12L4 13z"/><path d="M7 13.5V19a1.8 1.8 0 0 0 3.6 0v-4.4M20.5 9.5a4 4 0 0 1 0 5"/>',
 box:'<path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9"/>',
 heart:'<path d="M12 20.5C6 16.5 3.5 13.2 3.5 9.8A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 3.2c0 3.4-2.5 6.7-8.5 10.7z"/>',
 qr:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M13.5 13.5h3v3h-3zM20.5 13.5v.01M13.5 20.5v.01M17.5 17.5h3v3h-3z"/>',
 scan:'<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16"/>',
 logout:'<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M3 12h11M10.5 7.5 15 12l-4.5 4.5"/>',
 dumbbell:'<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>'
};
function ic(n,cls){return '<svg class="ic '+(cls||'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(P[n]||P.info)+'</svg>'}
function inr(n){return '₹'+Math.round(n).toLocaleString('en-IN')}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
/* Tap handling: NO inline handlers anywhere (they are dead in the phone
   preview). Every control carries data-act/data-arg and one delegated
   listener at the bottom dispatches to a real function. */
function actAttr(act,arg,arg2,arg3,pre){var t=' data-act="'+act+'"';
 if(arg!=null&&arg!=='')t+=' data-arg="'+esc(arg)+'"';
 if(arg2!=null&&arg2!=='')t+=' data-arg2="'+esc(arg2)+'"';
 if(arg3!=null&&arg3!=='')t+=' data-arg3="'+esc(arg3)+'"';
 if(pre)t+=' data-pre="'+pre+'"';return t}
function fnAttr(fn,pre){if(!fn)return '';var i=fn.indexOf(':');
 return i<0?actAttr(fn,null,null,null,pre):actAttr(fn.slice(0,i),fn.slice(i+1),null,null,pre)}


/* ================= roles & staff session =================
   Owner = full access to everything. Staff log in with their own
   credentials (mobile + PIN the owner creates) and see only the
   dashboard sections and app tabs their role allows, plus their own
   My team page (attendance, leave, hours, profile, documents,
   payslips, ID card). Owner-only sections can never be granted. */
var SESSION={as:'owner',idx:-1};
var OWNER_ONLY=['plan','package','invoices','autopay','roles','business','settings'];
var DASH_SECTIONS=[['overview','Overview'],['apps','Software'],['revenue','Revenue'],['ai','AI'],
 ['website','Website'],['builder','Builder'],['themes','Themes'],['enquiries','Enquiries'],
 ['crm','Customers · CRM'],['whatsapp','WhatsApp'],['reviews','Reviews'],
 ['staff','Team list'],['documents','Documents'],['clockin','Attendance · everyone'],
 ['profile','Personal'],['help','Help']];
var PERM_DEFS=[['billing','Billing & sell'],['discount','Discounts up to 10%'],
 ['refund','Refunds & returns'],['stock','Stock & purchase'],['price','Edit prices / menu'],
 ['customers','Customer credit & dues'],['reports','Reports & GST'],['leaveApprove','Approve leave']];
function appTabsFor(nicheId){
 if(nicheId==='restaurant')return [['pos','POS billing'],['tables','Tables'],['menu','Menu'],['orders','Orders & kitchen'],['admin','Admin console']];
 if(nicheId==='salon')return [['bookings','Bookings'],['services','Services'],['checkin','Check-in'],['admin','Salon admin']];
 if(nicheId==='dance')return [['batches','Batches'],['fees','Fees'],['attendance','Attendance'],['admin','Admin']];
 return [['sell','Sell'],['stock','Stock'],['bills','Bills'],['admin','Admin']];
}
function roleAppDefaults(name){
 var all={retail:['sell','stock','bills'],restaurant:['pos','tables','menu','orders'],
  salon:['bookings','services','checkin'],dance:['batches','fees','attendance']};
 if(name==='Manager')return all;
 if(name==='Cashier')return {retail:['sell','bills'],restaurant:['pos','tables','orders'],salon:['bookings','checkin'],dance:['fees','attendance']};
 if(name==='Sales')return {retail:['sell','bills'],restaurant:['pos','tables'],salon:['bookings','services'],dance:['batches','attendance']};
 return {retail:['stock'],restaurant:['orders','menu'],salon:['checkin'],dance:['attendance']};
}
function defaultRoles(){
 function r(name,dash,perms){return {name:name,dash:dash,app:roleAppDefaults(name),perms:perms}}
 return [
  r('Manager',['overview','apps','revenue','ai','crm','whatsapp','reviews','staff','documents','clockin','profile','help'],
    {billing:1,discount:1,refund:1,stock:1,price:1,customers:1,reports:1,leaveApprove:1}),
  r('Cashier',['apps','profile','help'],{billing:1,customers:1}),
  r('Sales',['apps','crm','reviews','profile','help'],{billing:1,customers:1}),
  r('Stock',['apps','profile','help'],{stock:1})
 ];
}
function roleOf(name){ensureTeam();return S.roles.filter(function(r){return r.name===name})[0]||S.roles[0]}
function isStaff(){return SESSION.as==='staff'&&!!S.staff[SESSION.idx]}
function me(){return isStaff()?S.staff[SESSION.idx]:null}
function myRole(){var m=me();return m?roleOf(m.role):null}
function canSee(id){
 if(!isStaff())return id!=='myteam';
 if(id==='myteam')return true;
 if(id==='app')return myRole().dash.indexOf('apps')>-1;
 if(OWNER_ONLY.indexOf(id)>-1)return false;
 return myRole().dash.indexOf(id)>-1;
}
function canAppTab(tab){
 if(!isStaff())return true;
 if(tab==='admin')return false;
 var tabs=myRole().app[S.niche]||myRole().app.retail||[];
 return tabs.indexOf(tab)>-1;
}
function initials(name){return String(name||'?').split(' ').map(function(w){return w[0]}).join('').slice(0,2).toUpperCase()}
function ensureTeam(){
 if(!S.roles||!S.roles.length)S.roles=defaultRoles();
 if(!S.attEvents)S.attEvents=[];
 if(!S.leaveReqs)S.leaveReqs=[];
 if(!S.corrections)S.corrections=[];
 S.staff.forEach(function(x,i){
  if(x.id)return;
  x.id='AUZ-'+(1001+i);
  x.pin=String(1234+i*1111).slice(0,4);
  x.email=x.name.toLowerCase().replace(/[^a-z]+/g,'.')+'@example.in';
  x.joined=['Aug 2025','Nov 2025','Jan 2026','Mar 2026'][i%4];
  x.address='Jaipur, Rajasthan';x.emergency='+91 98XXX 0000'+i;
  x.bank='HDFC •••• '+(4200+i*137);
  x.pay=x.role==='Manager'?32000:x.role==='Cashier'?22000:21000;
  x.onBreak=false;x.breakSince='';x.breakMins=0;
  x.docs={photo:'Uploaded',aadhaar:'Verified',pan:i===3?'Pending':'Uploaded',offer:'Signed',bank:'Uploaded'};
  x.leave={casual:12,casualUsed:2+(i%3),sick:6,sickUsed:i%2};
 });
}
/* December 2026 month pattern (sample): Sundays off, a leave day and
   an absent day seeded per person, today = 17 Dec. */
function attDay(x,i,d){
 var dow=new Date(2026,11,d).getDay();
 if(d>17)return 'future';
 if(dow===0)return 'off';
 if(d===17)return x.status==='in'?'present':'absent';
 if(d===(5+i*3)%16+1)return 'leave';
 if(d===(11+i*2)%16+1)return 'absent';
 return 'present';
}
function attStats(x,i){
 var st={present:0,leave:0,absent:0,off:0,hours:0};
 for(var d=1;d<=17;d++){var t=attDay(x,i,d);
  if(t==='present'){st.present++;st.hours+=8.5+((d+i)%3)*0.5}
  else if(t==='leave')st.leave++;else if(t==='absent')st.absent++;else if(t==='off')st.off++;}
 st.hours=Math.round(st.hours*10)/10;
 st.overtime=Math.max(0,Math.round((st.hours-st.present*8.5)*10)/10);
 return st;
}
function nowTime(){return new Date().toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})}
function qrSVG(text){
 try{var q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag(6,0)}
 catch(e){return '<div style="width:196px;height:196px;display:grid;place-items:center;color:#111;font-weight:700">'+esc(text)+'</div>'}
}

/* ================= state (sample data, this session only) ================= */
var S={
  page:'overview', folded:false, niche:'retail',
  plan:'package',
  softwareTier:'Growth',
  shareDays:30, sharePct:2.5, shareLocked:true, shareNext:'18 Jan 2027',
  autopay:true, staffPause:true, paused:false, overdueDays:0, alertsRead:false,
  path:'business', theme:'Minimal', adminAs:'owner', lastInGroup:{}, appearance:document.documentElement.getAttribute('data-appearance')||'light',
  owner:{name:'Demo Owner',email:'owner@demostore.in',phone:'+91 98XXX XXXXX',city:'Jaipur'},
  biz:{name:'Demo Fashion Store',type:'Clothing & footwear',gstin:'08ABCDE1234F1Z5',address:'',city:'Jaipur',state:'Rajasthan',pin:'',hours:'10 AM – 9 PM',upi:'demostore@okhdfc'},
  bizDone:{name:true,type:true,gstin:true,address:false,city:true,upi:true,hours:false},
  invoices:[
    {id:'AUZ-1042',kind:'Revenue share',period:'19 Nov – 18 Dec 2026',rev:582600,pct:2.5,amt:14565,due:'21 Dec 2026',status:'due'},
    {id:'AUZ-1017',kind:'Revenue share',period:'20 Oct – 18 Nov 2026',rev:452800,pct:2.5,amt:11320,due:'21 Nov 2026',status:'paid'},
    {id:'AUZ-0991',kind:'Revenue share',period:'20 Sep – 19 Oct 2026',rev:418450,pct:2.5,amt:10461,due:'22 Oct 2026',status:'paid'},
    {id:'AUZ-0960',kind:'Software add-on',period:'Extra staff seats × 2',rev:0,pct:0,amt:1198,due:'02 Oct 2026',status:'paid'}
  ],
  staff:[
    {name:'Priya Sharma',role:'Manager',phone:'+91 98XXX 11111',status:'in',since:'9:58 AM'},
    {name:'Rohan Verma',role:'Cashier',phone:'+91 98XXX 22222',status:'in',since:'10:04 AM'},
    {name:'Sana Khan',role:'Sales',phone:'+91 98XXX 33333',status:'out',since:'—'},
    {name:'Arjun Mehta',role:'Stock',phone:'+91 98XXX 44444',status:'out',since:'—'}
  ],
  cart:[{name:'Extra staff seat',sub:'Per year, per seat',price:599,qty:2},{name:'WhatsApp message pack',sub:'1,000 messages',price:499,qty:1}],
  domain:'demostore.in', domainConnected:true, sitePublished:true, siteTheme:'Minimal', themeInstalls:{},
  waWallet:1240, waUtility:1842, waPromo:618,
  rev:486200, unitCount:1284, usage:'1,284 bills · 3,842 products',
  siteRev:96400, siteOrders:212, siteVisitors:18420,
  custTotal:3842, custNew:128, custRepeat:'41%', rating:'4.8', reviewsCount:612,
  renews:'Aug 2027', renewDate:'14 Aug 2027',
  customers:[
    {name:'Kavita Rao',seg:'Repeat',spent:18450,last:'2 days ago',due:2450},
    {name:'Hotel Orchid',seg:'Bulk buyer',spent:65960,last:'Today',due:0},
    {name:'Meera Joshi',seg:'New',spent:3299,last:'Yesterday',due:0},
    {name:'FitZone Gym',seg:'Bulk buyer',spent:69935,last:'9 Dec',due:12000},
    {name:'Rahul Singh',seg:'Win-back',spent:8999,last:'64 days ago',due:0}
  ],
  campaigns:[
    {name:'Weekend offer · 15% off',type:'Promotional',sent:1240,read:'68%',status:'Live'},
    {name:'Dues reminder',type:'Utility',sent:214,read:'94%',status:'Auto'},
    {name:'New collection launch',type:'Promotional',sent:0,read:'—',status:'Draft'}
  ],
  roles:defaultRoles(), attEvents:[{who:'Priya Sharma',what:'Checked in · QR at POS',when:'9:58 AM'},{who:'Rohan Verma',what:'Checked in · QR at POS',when:'10:04 AM'}],
  leaveReqs:[{who:'Sana Khan',type:'Casual leave',from:'24 Dec 2026',to:'26 Dec 2026',reason:'Family function',status:'Pending'}],
  corrections:[{who:'Arjun Mehta',day:'15 Dec 2026',note:'Checked in 9:55 AM, marked absent — QR scan failed',status:'Pending'}],
  expanded:{}, payMethod:'upi', couponOpen:false, gstinOpen:false, coupon:'',
  toggles:{wa_receipts:true,n_bills:true,n_stock:true,n_offers:false,n_weekly:true,ai_chat:true,ai_stock:false,wa_bills:true,wa_remind:true,wa_promo:false,twofa:true,pin:true,priv_share:false,priv_ads:false,priv_analytics:true,wa_dues:true,wa_order:true,wa_booking:true,site_orders:true,site_pickup:true,site_delivery:false,crm_auto:true},
  faq:-1
};

var NICHES=[
 {id:'retail',label:'Retail store',app:'AUZsStyle',sub:'Retail POS · UPI billing, stock & GST',icon:'store',biz:'Demo Fashion Store',type:'Clothing & footwear',rev:486200,bills:1284,unit:'bills',usage:'1,284 bills · 3,842 products',feats:'UPI QR billing, stock, GST, staff PIN & reports'},
 {id:'salon',label:'Salon & spa',app:'Salon Console',sub:'Salon site, console & admin · bookings & check-in',icon:'scissors',biz:'Demo Salon & Spa',type:'Salon & spa',rev:312800,bills:964,unit:'appointments',usage:'964 bookings · 18 services',feats:'Bookings, service menu, check-in, stylists & payroll'},
 {id:'dance',label:'Dance studio',app:'Dance Studio',sub:'Batches, fees & attendance',icon:'music',biz:'Demo Dance Studio',type:'Dance studio',rev:186400,bills:412,unit:'fee receipts',usage:'412 students · 9 batches',feats:'Batches, fees, attendance & trials'},
 {id:'restaurant',label:'Restaurant',app:'AUZsPOS',sub:'Restaurant POS · tables, kitchen & loyalty',icon:'utensils',biz:'Demo Restaurant',type:'Restaurant & café',rev:524600,bills:2136,unit:'orders',usage:'2,136 orders · 14 tables · loyalty on',feats:'POS, Admin console, bill page, loyalty, tables & KOT'},
 {id:'grocery',label:'Grocery & kirana',app:'AUZsRetail',sub:'Fast billing, stock & credit',icon:'cart',biz:'Demo Kirana Store',type:'Grocery & kirana',rev:398200,bills:3418,unit:'bills',usage:'3,418 bills · 5,120 products',feats:'Fast billing, expiry, credit & stock'},
 {id:'gym',label:'Gym & fitness',app:'AUZsFitness',sub:'Members, plans & renewals',icon:'dumbbell',biz:'Demo Fitness Studio',type:'Gym & fitness',rev:228900,bills:386,unit:'memberships',usage:'386 members · 6 plans',feats:'Members, plans, trainers & renewals'},
 {id:'clinic',label:'Clinic',app:'AUZsClinic',sub:'Appointments & patient billing',icon:'heart',biz:'Demo Clinic',type:'Clinic',rev:264300,bills:728,unit:'visits',usage:'728 visits · 3 doctors',feats:'Appointments, patients & billing'}
];
function nicheBase(id){return NICHES.filter(function(n){return n.id===id})[0]||NICHES[0]}
/* The active business owns its numbers: niche() merges the niche/app
   definition with this business's own revenue, usage and name, so two
   businesses on the same niche never share figures. */
function niche(){
 var n=nicheBase(S.niche),o={},k;
 for(k in n)o[k]=n[k];
 o.rev=S.rev;o.bills=S.unitCount;o.usage=S.usage;o.biz=S.biz.name;o.type=S.biz.type;
 return o;
}
function siteRev(){return S.siteRev}
function syncNiche(){
 var n=niche();
 APPS[0].name=n.app;APPS[0].sub=n.sub;APPS[0].icon=n.icon;APPS[0].rev=n.rev;APPS[0].bills=n.bills;
 APPS[1].rev=S.siteRev;APPS[1].bills=S.siteOrders;
}
var APPS=[
 {id:'style',name:'AUZsStyle',sub:'Clothing & footwear POS',icon:'store',rev:486200,bills:1284,status:'Active'},
 {id:'site',name:'Website',sub:'Online store & orders',icon:'globe',rev:96400,bills:212,status:'Active',gated:true},
 {id:'crm',name:'CRM',sub:'Customers & follow-ups',icon:'target',rev:0,bills:0,status:'Active',gated:true},
 {id:'rev',name:'Reviews',sub:'Google review requests',icon:'star',rev:0,bills:0,status:'Active',gated:true}
];
var TIERS=[
 {name:'Starter',price:5999,feat:['1 app, 1 branch','2 staff logins','Billing, stock & reports','Email support'],no:['Website & CRM','WhatsApp campaigns']},
 {name:'Growth',price:11999,feat:['1 app, 2 branches','8 staff logins','Billing, stock, GST & reports','WhatsApp billing','Priority support'],no:['Website & CRM']},
 {name:'Pro',price:19999,feat:['All apps, 5 branches','Unlimited staff logins','Everything in Growth','AI connectors included','Dedicated support'],no:['Website & CRM']}
];

/* ================= multi-business tenants =================
   One AUZslab account, many businesses. Each business is a fully
   isolated tenant: own niche/app, revenue, data, plan/subscription,
   invoices, Autopay, revenue share, website + builder, CRM and team.
   The active tenant's fields live in S (every view reads S), so
   switching swaps the whole state — nothing mixes, totals are only
   ever within the active business. */
var TENANT_KEYS=['niche','plan','softwareTier','shareDays','sharePct','shareLocked','shareNext',
 'autopay','staffPause','paused','overdueDays','alertsRead','path','theme','adminAs',
 'biz','bizDone','invoices','staff','cart','domain','domainConnected','sitePublished','siteTheme','themeInstalls',
 'waWallet','waUtility','waPromo','customers','campaigns','payMethod','toggles','roles','attEvents','leaveReqs','corrections',
 'rev','unitCount','usage','siteRev','siteOrders','siteVisitors',
 'custTotal','custNew','custRepeat','rating','reviewsCount','renews','renewDate'];
function clone(o){return JSON.parse(JSON.stringify(o))}
function baseTenant(over){
 var d={niche:'retail',plan:'software',softwareTier:'Starter',
  shareDays:30,sharePct:2.5,shareLocked:false,shareNext:'18 Jan 2027',
  autopay:false,staffPause:true,paused:false,overdueDays:0,alertsRead:true,
  path:'business',theme:'Minimal',adminAs:'owner',
  biz:{name:'',type:'',gstin:'',address:'',city:'Jaipur',state:'Rajasthan',pin:'',hours:'10 AM – 9 PM',upi:''},
  bizDone:{name:true,type:true,gstin:false,address:false,city:true,upi:false,hours:false},
  invoices:[],cart:[],customers:[],campaigns:[],
  staff:[{name:'Demo Owner',role:'Manager',phone:'+91 98XXX XXXXX',status:'in',since:'10:00 AM'}],
  domain:'',domainConnected:false,sitePublished:false,siteTheme:'Minimal',themeInstalls:{},
  roles:defaultRoles(),attEvents:[],leaveReqs:[],corrections:[],
  waWallet:0,waUtility:0,waPromo:0,payMethod:'upi',toggles:clone(S.toggles),
  rev:0,unitCount:0,usage:'Just set up',siteRev:0,siteOrders:0,siteVisitors:0,
  custTotal:0,custNew:0,custRepeat:'—',rating:'—',reviewsCount:0,
  renews:'Dec 2027',renewDate:'17 Dec 2027'};
 if(over)for(var k in over)d[k]=over[k];
 return d;
}
function tenantFromS(){var d={};TENANT_KEYS.forEach(function(k){d[k]=S[k]});return d}
var BUSINESSES=[
 {id:'b-retail',builder:null,data:tenantFromS()},
 {id:'b-restaurant',builder:null,data:baseTenant({
   niche:'restaurant',plan:'software',softwareTier:'Growth',autopay:true,
   rev:524600,unitCount:2136,usage:'2,136 orders · 14 tables · loyalty on',
   siteRev:58200,siteOrders:164,siteVisitors:12180,
   custTotal:5210,custNew:214,custRepeat:'38%',rating:'4.6',reviewsCount:894,
   renews:'Aug 2027',renewDate:'14 Aug 2027',
   biz:{name:'Demo Restaurant',type:'Restaurant & café',gstin:'08ABCDE5678F1Z2',address:'',city:'Jaipur',state:'Rajasthan',pin:'',hours:'11 AM – 11 PM',upi:'demorestaurant@okhdfc'},
   bizDone:{name:true,type:true,gstin:true,address:false,city:true,upi:true,hours:true},
   invoices:[
     {id:'AUZ-1031',kind:'Software yearly · Growth',period:'AUZsPOS · 1 year',rev:0,pct:0,amt:11999,due:'14 Aug 2026',status:'paid'},
     {id:'AUZ-0988',kind:'Software add-on',period:'Extra KOT printer',rev:0,pct:0,amt:1499,due:'02 Sep 2026',status:'paid'}],
   staff:[
     {name:'Vikram Singh',role:'Manager',phone:'+91 98XXX 33331',status:'in',since:'10:45 AM'},
     {name:'Neha Gupta',role:'Cashier',phone:'+91 98XXX 33332',status:'in',since:'11:02 AM'},
     {name:'Imran Sheikh',role:'Sales',phone:'+91 98XXX 33333',status:'in',since:'11:15 AM'},
     {name:'Deepak Yadav',role:'Stock',phone:'+91 98XXX 33334',status:'out',since:'—'}],
   customers:[
     {name:'Sharma Family',seg:'Repeat',spent:24680,last:'Yesterday',due:0},
     {name:'City Office Lunch',seg:'Bulk buyer',spent:48300,last:'Today',due:9200},
     {name:'Ananya Gupta',seg:'New',spent:1450,last:'2 days ago',due:0}],
   campaigns:[{name:'Weekend thali offer',type:'Promotional',sent:0,read:'—',status:'Draft'}],
   cart:[{name:'Extra staff seat',sub:'Per year, per seat',price:599,qty:1}],
   domain:'demorestaurant.in',siteTheme:'Kiln',theme:'Kiln',waWallet:640,waUtility:2210,waPromo:430})},
 {id:'b-salon',builder:null,data:baseTenant({
   niche:'salon',plan:'package',softwareTier:'Growth',autopay:false,
   sharePct:1.5,shareDays:15,shareLocked:true,shareNext:'2 Jan 2027',
   rev:312800,unitCount:964,usage:'964 bookings · 18 services',
   siteRev:41800,siteOrders:96,siteVisitors:8940,
   custTotal:1964,custNew:86,custRepeat:'47%',rating:'4.9',reviewsCount:428,
   biz:{name:'Demo Salon & Spa',type:'Salon & spa',gstin:'08ABCDE9012F1Z8',address:'',city:'Jaipur',state:'Rajasthan',pin:'',hours:'10 AM – 8 PM',upi:'demosalon@okhdfc'},
   bizDone:{name:true,type:true,gstin:true,address:false,city:true,upi:true,hours:true},
   invoices:[
     {id:'AUZ-1055',kind:'Revenue share',period:'3 – 17 Dec 2026',rev:177200,pct:1.5,amt:2658,due:'20 Dec 2026',status:'due'},
     {id:'AUZ-1029',kind:'Revenue share',period:'18 Nov – 2 Dec 2026',rev:168400,pct:1.5,amt:2526,due:'5 Dec 2026',status:'paid'}],
   staff:[
     {name:'Kavita Menon',role:'Manager',phone:'+91 98XXX 44441',status:'in',since:'9:50 AM'},
     {name:'Ritu Malhotra',role:'Sales',phone:'+91 98XXX 44442',status:'in',since:'10:05 AM'},
     {name:'Sameer Khan',role:'Cashier',phone:'+91 98XXX 44443',status:'out',since:'—'}],
   customers:[
     {name:'Pooja Agarwal',seg:'Repeat',spent:12800,last:'3 days ago',due:0},
     {name:'Bridal Party · Verma',seg:'Bulk buyer',spent:38500,last:'Yesterday',due:6000},
     {name:'Naina Kapoor',seg:'New',spent:2100,last:'Today',due:0}],
   campaigns:[
     {name:'Festive glow offer',type:'Promotional',sent:860,read:'71%',status:'Live'},
     {name:'Appointment reminder',type:'Utility',sent:412,read:'96%',status:'Auto'}],
   domain:'demosalon.in',domainConnected:true,sitePublished:true,siteTheme:'Salon',theme:'Salon',
   waWallet:980,waUtility:1120,waPromo:860})},
 {id:'b-dance',builder:null,data:baseTenant({
   niche:'dance',plan:'software',softwareTier:'Starter',autopay:false,
   rev:186400,unitCount:412,usage:'412 students · 9 batches',
   siteRev:12400,siteOrders:38,siteVisitors:3260,
   custTotal:412,custNew:34,custRepeat:'62%',rating:'4.7',reviewsCount:156,
   renews:'Dec 2026',renewDate:'24 Dec 2026',
   biz:{name:'Demo Dance Studio',type:'Dance studio',gstin:'',address:'',city:'Jaipur',state:'Rajasthan',pin:'',hours:'4 PM – 9 PM',upi:'demodance@okhdfc'},
   bizDone:{name:true,type:true,gstin:false,address:false,city:true,upi:true,hours:true},
   invoices:[
     {id:'AUZ-1058',kind:'Software yearly · Starter',period:'Dance Studio · renewal',rev:0,pct:0,amt:5999,due:'24 Dec 2026',status:'due'},
     {id:'AUZ-0912',kind:'Software yearly · Starter',period:'Dance Studio · 1 year',rev:0,pct:0,amt:5999,due:'24 Dec 2025',status:'paid'}],
   staff:[
     {name:'Anjali Rao',role:'Manager',phone:'+91 98XXX 55551',status:'in',since:'3:45 PM'},
     {name:'Karan Malhotra',role:'Sales',phone:'+91 98XXX 55552',status:'out',since:'—'}],
   customers:[
     {name:'Mehta Family',seg:'Repeat',spent:9600,last:'5 days ago',due:0},
     {name:'School Annual Day',seg:'Bulk buyer',spent:22000,last:'12 Dec',due:4000}],
   campaigns:[{name:'New batch admissions',type:'Promotional',sent:0,read:'—',status:'Draft'}],
   domain:'demodance.in',siteTheme:'Studs',theme:'Studs',waWallet:320,waUtility:540,waPromo:210})}
];
var activeBizId='b-retail';
function bizById(id){return BUSINESSES.filter(function(b){return b.id===id})[0]||BUSINESSES[0]}
function activeBiz(){return bizById(activeBizId)}
function tenantNiche(t){return nicheBase(t.data.niche)}
function tenantRev(t){return t.data.rev+(t.data.plan==='package'?t.data.siteRev:0)}
function tenantDue(t){return t.data.invoices.filter(function(i){return i.status==='due'})[0]}
function tenantPlanLabel(t){return t.data.plan==='package'
 ?('Website + CRM · '+t.data.sharePct+'% / '+t.data.shareDays+' days')
 :('Software only · '+t.data.softwareTier+' yearly')}
function saveTenant(){
 var t=activeBiz();
 if(typeof B!=='undefined'&&B.brand){
  var inst=installFor(S.siteTheme);
  if(inst)inst.settings={accent:B.brand.accent,font:B.brand.font,radius:B.brand.radius};
 }
 TENANT_KEYS.forEach(function(k){t.data[k]=S[k]});
 if(typeof B!=='undefined')t.builder=B;
}
function seedBuilderFor(t){
 var b=clone(B),n=tenantNiche(t);
 b.projectId='p1';b.pageId='home';b.sel=null;b.selEl=null;b.undo=[];b.redo=[];
 b.enquiries=[];b.enqOpen=null;b.cms=null;b.cmsFields=null;
 b.brand.logoText=t.data.biz.name;
 b.projects=[{id:'p1',name:t.data.biz.name,slug:(t.data.domain||'business').replace(/\.in$/,''),
   theme:t.data.siteTheme,install:themeInstallId(themeByName(t.data.siteTheme),t.id),published:t.data.sitePublished?'v1':'Draft',
   domain:t.data.domainConnected?t.data.domain:'—',updated:'Today',pages:seedPages(n.label,n.id)}];
 var _ad=adapterFor(n.id),_th=themeByName(t.data.siteTheme);
 b.menu=[{label:_ad.nav[0],page:'home'},{label:_ad.nav[1],page:'shop'},{label:_ad.nav[2],page:'about'},{label:_ad.nav[3],page:'contact'}];
 b.header.announce=_ad.announce;
 b.brand={accent:_th.accent==='#ffffff'?'#1a1a1a':_th.accent,font:_th.font,radius:_th.radius,logoText:t.data.biz.name};
 b.versions=[{id:'v1',label:'v1 · '+(t.data.sitePublished?'Published':'Draft'),when:'Today',kind:'release',snap:null}];
 if(b.backend){b.backend.pending=null;b.backend.draft=null;b.backend.errors=[]}
 return b;
}
function loadTenant(t){
 TENANT_KEYS.forEach(function(k){S[k]=t.data[k]});
 if(!S.themeInstalls)S.themeInstalls={};
 S.coupon='';S.couponOpen=false;S.gstinOpen=false;S.faq=-1;
 THEME_UI.niche=null;
 if(typeof B!=='undefined')B=t.builder||seedBuilderFor(t);
 syncNiche();
 var inst=ensureInstall(S.siteTheme);
 if(typeof B!=='undefined'&&B.projects&&bProj().theme===S.siteTheme)bProj().install=inst.id;
 adaptDocToNiche();
}
function switchBusiness(id){
 if(id===activeBizId){closeSheet();closeDrawer();return}
 saveTenant();
 activeBizId=id;
 loadTenant(activeBiz());
 if(((navItem(S.page)||{}).gated||S.page==='package')&&S.plan!=='package')S.page='overview';
 closeSheet();closeDrawer();closeMenu();
 scrollPageTop();
 renderAll();renderPaused();
 toast(S.biz.name+' · '+niche().app+' active');
}
function bizRowHTML(t){
 var n=tenantNiche(t),due=tenantDue(t),on=t.id===activeBizId;
 var planShort=t.data.plan==='package'
  ?('Website + CRM · '+t.data.sharePct+'% / '+t.data.shareDays+'d')
  :('Software only · '+t.data.softwareTier);
 return '<button class="bizrow'+(on?' on':'')+'"'+actAttr('switchBusiness',t.id)+' aria-pressed="'+on+'" aria-label="Switch to '+esc(t.data.biz.name)+'">'
  +'<span class="tile">'+ic(n.icon)+'</span>'
  +'<span class="grow"><b>'+esc(t.data.biz.name)+'</b><small>'+n.label+' · '+n.app+' · '+planShort+'</small></span>'
  +'<span class="biz-amt"><b>'+inr(tenantRev(t))+'</b><small class="'+(due?'due':'')+'">'
  +(due?'due '+inr(due.amt):'no dues')+' · 30d</small></span>'
  +(on?pill('Active','black'):pill('Switch','grey'))+'</button>';
}
function combinedHTML(){
 var rev=0,due=0;
 BUSINESSES.forEach(function(t){rev+=tenantRev(t);var d=tenantDue(t);if(d)due+=d.amt});
 return secHead('All businesses combined')
  +kv('Combined revenue · 30 days',inr(rev))
  +kv('Combined dues',due?inr(due):'₹0')
  +'<p class="combined-note">Combined is only this summary. Every section, plan, invoice and total above belongs to the active business alone — businesses never mix.</p>';
}
function openBizSwitcher(){
 if(isStaff()){toast('You are signed in to '+S.biz.name+' as staff');return}
 saveTenant();
 openSheet(sheetHead('Switch business','Each business keeps its own app, revenue, plan, invoices, website, CRM and team.')
  +BUSINESSES.map(bizRowHTML).join('')
  +'<button class="lrow" data-act="addBusinessForm"><span class="tile">'+ic('plus')+'</span>'
  +'<span class="grow"><b>Add business</b><small>New niche, own plan &amp; data</small></span>'
  +'<span class="chev">'+ic('chev','sm')+'</span></button>'
  +combinedHTML());
}
var NEWBIZ={niche:'retail',plan:'software'};
function addBusinessForm(){
 openSheet(sheetHead('Add business','It starts empty with its own plan — nothing is copied from your other businesses.')
  +field('Business name','nb_name','','e.g. Demo Café')
  +secHead('Business niche')
  +'<div class="niche-grid" role="group" aria-label="New business niche">'
  +NICHES.map(function(n){
     return '<button class="niche-card'+(NEWBIZ.niche===n.id?' on':'')+'"'+actAttr('pickNewNiche',n.id)+' aria-pressed="'+(NEWBIZ.niche===n.id)+'">'
      +'<span class="tile">'+ic(n.icon)+'</span><b>'+n.label+'</b><small>'+n.app+'</small>'
      +(NEWBIZ.niche===n.id?pill('Selected','black'):pill('Select','grey'))+'</button>';
   }).join('')+'</div>'
  +secHead('Plan')
  +'<div class="seg light" role="group" aria-label="New business plan">'
  +'<button class="'+(NEWBIZ.plan==='software'?'on':'')+'" data-act="pickNewPlan" data-arg="software">Software only · yearly</button>'
  +'<button class="'+(NEWBIZ.plan==='package'?'on':'')+'" data-act="pickNewPlan" data-arg="package">Website + CRM · share</button></div>'
  +'<div class="actions"><button class="btn ghost" data-act="openBizSwitcher">Back</button>'
  +'<button class="btn" data-act="createBusiness">Create business</button></div>');
}
function createBusiness(){
 var name=($('nb_name').value||'').trim();
 if(!name){toast('Enter the business name');return}
 var n=nicheBase(NEWBIZ.niche);
 var slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,24)||'business';
 var t={id:'b-'+Date.now(),builder:null,data:baseTenant({
   niche:NEWBIZ.niche,plan:NEWBIZ.plan,usage:'Just set up · '+n.app,
   domain:slug+'.in',
   biz:{name:name,type:n.type,gstin:'',address:'',city:'Jaipur',state:'Rajasthan',pin:'',hours:'10 AM – 9 PM',upi:''}})};
 BUSINESSES.push(t);
 switchBusiness(t.id);
 S.page='overview';renderAll();
 toast(name+' created — '+n.app+', own '+(NEWBIZ.plan==='package'?'Website + CRM share':'Software only yearly')+' plan');
}
function bizSwitchHTML(){
 var n=niche();
 return '<button class="biz-switch" data-act="openBizSwitcher" aria-label="Switch business. Active: '+esc(S.biz.name)+'" title="Switch business">'
  +'<span class="tile">'+ic(n.icon,'sm')+'</span>'
  +'<span class="grow"><b>'+esc(S.biz.name)+'</b><small>'+n.label+' · '+n.app+'</small></span>'
  +'<span class="chev">'+ic('chevd','sm')+'</span></button>';
}

/* Sidebar shows destinations (groups) only; items are underline sub-tabs in the workspace. */
var NAV=[
 {g:'Overview',icon:'home',items:[{id:'overview',label:'Overview',short:'Overview',icon:'home'}]},
 {g:'Software',icon:'grid',items:[
   {id:'apps',label:'Software',short:'Software',icon:'grid'},
   {id:'revenue',label:'Revenue',short:'Revenue',icon:'chart'},
   {id:'ai',label:'AI',short:'AI',icon:'spark'}]},
 {g:'Plans',icon:'wallet',items:[
   {id:'plan',label:'Plans',short:'Plans',icon:'card'},
   {id:'package',label:'Revenue share',short:'Share',icon:'percent',pkgOnly:true},
   {id:'invoices',label:'Invoices',short:'Invoices',icon:'receipt',badge:function(){return (S.invoices.filter(function(i){return i.status==='due'}).length+S.cart.reduce(function(a,c){return a+c.qty},0))||''}},
   {id:'autopay',label:'Autopay',short:'Autopay',icon:'refresh'}]},
 {g:'Website',icon:'globe',items:[
   {id:'website',label:'Website',short:'Website',icon:'globe',gated:true},
   {id:'builder',label:'Builder',short:'Builder',icon:'layout',gated:true},
   {id:'themes',label:'Themes',short:'Themes',icon:'palette',gated:true},
   {id:'enquiries',label:'Enquiries',short:'Inbox',icon:'mail',gated:true,badge:function(){return (typeof B!=='undefined'?B.enquiries.filter(function(e){return !e.read&&!e.archived}).length:0)||''}}]},
 {g:'CRM',icon:'target',items:[
   {id:'crm',label:'Customers',short:'Customers',icon:'target',gated:true},
   {id:'whatsapp',label:'WhatsApp',short:'WhatsApp',icon:'message',gated:true},
   {id:'reviews',label:'Reviews',short:'Reviews',icon:'star',gated:true}]},
 {g:'Team',icon:'users',items:[
   {id:'myteam',label:'My team',short:'My team',icon:'idcard'},
   {id:'staff',label:'Team',short:'Team',icon:'users'},
   {id:'roles',label:'Roles',short:'Roles',icon:'key'},
   {id:'documents',label:'Documents',short:'Docs',icon:'doc'},
   {id:'clockin',label:'Attendance',short:'Attend',icon:'clock'}]},
 {g:'Account',icon:'user',items:[
   {id:'business',label:'Business',short:'Business',icon:'building'},
   {id:'profile',label:'Personal',short:'Personal',icon:'user'},
   {id:'settings',label:'Settings',short:'Settings',icon:'gear'},
   {id:'help',label:'Help',short:'Help',icon:'help'}]}
];
/* Old pages live inside their one new home — nothing is lost. */
var PAGE_ALIAS={cart:'invoices',path:'apps',notifications:'settings',privacy:'settings',security:'settings',app:'apps',admintab:'apps'};
function visibleNav(){ensureTeam();return NAV.map(function(gr){return{g:gr.g,icon:gr.icon,items:gr.items.filter(function(it){
  if(it.id==='myteam'&&!isStaff())return false; /* staff's own dashboard; owner previews via Staff login */
  if(!canSee(it.id))return false;
  if(it.gated&&S.plan!=='package')return false;
  if(it.pkgOnly&&S.plan!=='package')return false;
  return true})}}).filter(function(gr){return gr.items.length})}
function navItem(id){var f=null;NAV.forEach(function(gr){gr.items.forEach(function(it){if(it.id===id)f=it})});return f}
function groupOf(id){if(id==='app')return 'Software';var g=null;NAV.forEach(function(gr){gr.items.forEach(function(it){if(it.id===id)g=gr.g})});return g}
function groupBadge(gr){var n=0;gr.items.forEach(function(it){if(it.badge)n+=+it.badge()||0});return n||''}
function totalRev(){return APPS.reduce(function(a,x){return a+((x.gated&&S.plan!=='package')?0:x.rev)},0)}
function shareEstimate(){return Math.round(totalRev()/30*S.shareDays*S.sharePct/100)}
function dueInvoice(){return S.invoices.filter(function(i){return i.status==='due'})[0]}
function bizPct(){var k=Object.keys(S.bizDone);return Math.round(k.filter(function(x){return S.bizDone[x]}).length/k.length*100)}
function planName(){return S.plan==='package'?'Package — revenue share':'Software only · '+S.softwareTier}
function planSub(){return S.plan==='package'?(S.sharePct+'% · every '+S.shareDays+' days'):('Yearly · renews '+S.renews)}


/* live revenue (set by dash-live.js from the server); null = sample numbers of the preview */
function liveSeg(k){var L=window.LIVE;if(!L||!L.days||!L.days.length)return null;
 var d=L.days,out=[],labels=[],per=d.length/k;
 for(var i=0;i<k;i++){var a=Math.round(i*per),b=Math.round((i+1)*per),t=0;for(var j=a;j<b;j++)t+=+d[j].v;out.push(Math.round(t));
  var dt=new Date(d[Math.min(b,d.length)-1].d+'T00:00:00');labels.push(dt.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dt.getMonth()])}
 return{vals:out,labels:labels}}
function liveDelta(cur,prev){if(!prev)return cur?'New':'—';var p=(cur-prev)/prev*100;return(p>=0?'▲ ':'▼ ')+Math.abs(p).toFixed(1)+'%'}
/* ================= chrome ================= */
var $=function(id){return document.getElementById(id)};
/* page content scrolls in #scroll, below the fixed header region;
   the document itself never scrolls (v37) */
function scrollPageTop(smooth){var s=$('scroll');if(!s)return;
 if(smooth&&s.scrollTo)s.scrollTo({top:0,behavior:'smooth'});else s.scrollTop=0}
function planSwitchHTML(){
 return '<div class="plan-switch"><p>Preview as</p><div class="seg" role="group" aria-label="Preview plan type">'
 +'<button class="'+(S.plan==='package'?'on':'')+'"'+actAttr('setPlan','package')+'>Package</button>'
 +'<button class="'+(S.plan==='software'?'on':'')+'"'+actAttr('setPlan','software')+'>Software only</button></div></div>';
}
function appearanceSegHTML(label,dark){
 return '<div class="seg'+(dark?'':' light')+' appearance-seg" role="group" aria-label="'+label+'">'
 +[['auto','sliders','Auto'],['light','sun','Light'],['dark','moon','Dark']].map(function(m){
   return '<button class="'+(S.appearance===m[0]?'on':'')+'"'+actAttr('setAppearance',m[0])
    +' aria-pressed="'+(S.appearance===m[0])+'" title="Appearance: '+m[2]+'">'+ic(m[1],'sm')+'<span>'+m[2]+'</span></button>';
 }).join('')+'</div>';
}
function groupExpanded(g){
 if(Object.prototype.hasOwnProperty.call(S.expanded,g))return !!S.expanded[g];
 return groupOf(S.page)===g;
}
function toggleGroup(g){
 var open=!groupExpanded(g);S.expanded={};if(open)S.expanded[g]=true;
 renderSide();
}
function renderSide(){
 var cur=groupOf(S.page);
 var h='<div class="brand"><span class="mark">A</span><span class="bname"><b>AUZslab</b><small>Client dashboard</small></span>'
  +'<button class="fold-btn" data-act="toggleFold" aria-label="'+(S.folded?'Expand sidebar':'Fold sidebar')+'" title="'+(S.folded?'Expand':'Fold sidebar')+'">'+ic('fold','sm')+'</button></div>'
  +(isStaff()
    ?'<div class="biz-switch" aria-label="Your business"><span class="tile">'+ic(niche().icon,'sm')+'</span><span class="grow"><b>'+esc(S.biz.name)+'</b><small>'+esc(me().role)+' · '+esc(niche().app)+'</small></span></div>'
    :bizSwitchHTML())
  +'<button class="side-search" data-act="openPalette" aria-label="Search sections">'+ic('search','sm')+'<span>Search</span><kbd>Ctrl K</kbd></button>'
  +(isStaff()?'':planSwitchHTML())+'<nav class="nav" aria-label="Destinations">';
 visibleNav().forEach(function(gr){
   var b=groupBadge(gr),open=groupExpanded(gr.g),multi=gr.items.length>1;
   h+='<div class="navrow'+(cur===gr.g?' on':'')+'">'
    +'<button class="dest '+(cur===gr.g?'on':'')+'"'+actAttr('groupGo',gr.g)+' aria-label="'+gr.g+'"'
    +(S.folded?' data-tip="'+gr.g+'" data-fly="'+esc(gr.g)+'"':'')
    +'>'+ic(gr.icon)+'<span class="lbl">'+gr.g+'</span>'+(b?'<span class="bdg">'+b+'</span>':'')+'</button>'
    +(multi&&!S.folded?'<button class="navchev'+(open?' open':'')+'"'+actAttr('toggleGroup',gr.g)+' aria-label="'+(open?'Fold ':'Expand ')+gr.g+' sub-tabs" aria-expanded="'+open+'">'+ic('chev','sm')+'</button>':'')
    +'</div>';
   if(multi){
     h+='<div class="navsubs'+(open&&!S.folded?'':' folded')+'" aria-hidden="'+!(open&&!S.folded)+'">'
      +gr.items.map(function(it){
        var ib=it.badge?it.badge():'';
        return '<button class="navsub'+(S.page===it.id?' on':'')+'"'+actAttr('go',it.id)+' aria-current="'+(S.page===it.id)+'" tabindex="'+(open&&!S.folded?'0':'-1')+'">'
         +ic(it.icon,'sm')+'<span class="navsublabel">'+it.label+'</span>'+(ib?'<span class="cnt">'+ib+'</span>':'')+'</button>';
      }).join('')+'</div>';
   }
 });
 h+='</nav><div class="side-foot">'
  +(isStaff()
    ?'<button class="owner"'+actAttr('go','myteam')+' aria-label="My team"><span class="avatar">'+initials(me().name)+'</span><span class="oname"><b>'+esc(me().name)+'</b><small>'+esc(me().role)+' · staff login</small></span></button>'
     +'<button class="side-staffbtn" data-act="logoutStaff" aria-label="Log out to owner view">'+ic('logout','sm')+'<span>Log out</span></button>'
    :'<button class="owner"'+actAttr('go','profile')+' aria-label="Personal details"><span class="avatar">DO</span><span class="oname"><b>'+esc(S.owner.name)+'</b><small>Owner · full access</small></span></button>'
     +'<button class="side-staffbtn" data-act="staffLoginOpen" aria-label="Preview staff login">'+ic('idcard','sm')+'<span>Staff login</span></button>')
  +'</div>';
 var _navEl=$('side').querySelector('.nav'),_navY=_navEl?_navEl.scrollTop:0;
 $('side').innerHTML=h;
 var _navNew=$('side').querySelector('.nav');if(_navNew&&_navY)_navNew.scrollTop=_navY;
 $('shell').classList.toggle('folded',S.folded);
 document.querySelectorAll('#side [data-fly]').forEach(function(b){
   b.addEventListener('mouseenter',function(){flyout(b,b.getAttribute('data-fly'))});
   b.addEventListener('mouseleave',scheduleCloseFlyout);
 });
 enhanceSliders();
}
function groupGo(g){
 var gr=null;visibleNav().forEach(function(x){if(x.g===g)gr=x});
 if(!gr)return;
 S.expanded={};S.expanded[g]=true;
 var last=S.lastInGroup[g];
 var ok=gr.items.some(function(it){return it.id===last});
 go(ok?last:gr.items[0].id);
}
var PAGE_HEAD={title:'Overview',icon:'home',primary:null,secondary:null};
var PAGE_MENU=[];
function head(title,icon,primary,secondary,menu){
 PAGE_HEAD={title:title,icon:icon,primary:primary||null,secondary:secondary||null};
 PAGE_MENU=menu||[];
 return '';
}
/* Mobile header title switcher: the main tab name + down chevron.
   The popup lists the current section's tabs to switch between
   (Products / Collections / Inventory … in the reference); a
   single-tab section (Overview) lists the main sections instead. */
function titleTabItems(){
 var g=groupOf(S.page),gr=null;
 visibleNav().forEach(function(x){if(x.g===g)gr=x});
 if(gr&&gr.items.length>1)return gr.items.map(function(it){
  return {act:'go',id:it.id,label:it.label,icon:it.icon,
   badge:it.badge?it.badge():'',on:S.page===it.id}});
 return visibleNav().map(function(x){
  return {act:'groupGo',id:x.g,label:x.g,icon:x.icon,
   badge:groupBadge(x),on:x.g===g}});
}
function mTitleHTML(title,cls){
 return '<h1 class="'+cls+' mtitlewrap"><button type="button" class="mtitleswitch"'
  +' data-act="titleTabMenu" aria-haspopup="menu" aria-expanded="false"'
  +' aria-label="Switch tab. Current: '+esc(title)+'">'
  +'<span class="mtitletxt">'+esc(title)+'</span>'
  +'<span class="mtitlechev" aria-hidden="true">'+ic('chevd','sm')+'</span>'
  +'</button></h1>';
}
function primBtn(p,mobile){
 if(!p)return '';
 var label=mobile&&p.short?p.short:p.label;
 return '<button class="btn'+(p.green||/^pay/i.test(p.label)?' green':'')+'"'+fnAttr(p.fn)+' aria-label="'+p.label+'">'+ic(p.icon||'plus','sm')+'<span>'+label+'</span></button>';
}
function renderChrome(){
 var ph=PAGE_HEAD;
 var sec=ph.secondary?'<button class="btn ghost"'+fnAttr(ph.secondary.fn)+' aria-label="'+ph.secondary.label+'">'+ic(ph.secondary.icon||'arrow','sm')+'<span>'+ph.secondary.label+'</span></button>':'';
 $('dhead').innerHTML='<h1 class="head-title">'+ph.title+'</h1><span class="sp"></span>'
  +'<button class="btn ghost" data-act="openAsk" aria-label="Ask AI">'+ic('spark','sm')+'<span>Ask AI</span></button>'
  +'<button class="dots" data-act="pageMenu" aria-label="More actions" title="More actions">'+ic('dots','sm')+'</button>'
  +primBtn(ph.primary,false);
 /* Overview keeps the account/app black band + white sheet head as-is.
    Every other page puts the page name alone on the left of the black
    band (no account/avatar icon, no page icon), bell, ••• and the
    blue/green primary on the right, and drops the white head row, so
    content starts higher with more free scroll space. The drawer is
    still opened from the bottom More button. */
 var compact=S.page!=='overview';
 $('mainPanel').classList.toggle('compact-head',compact);
 if(compact){
  $('mshoprow').innerHTML='<div class="mpage">'+mTitleHTML(ph.title,'mpagetitle')+'</div>'
   +'<button class="mbell" data-act="alertsPop" aria-label="Alerts">'+ic('bell','lg')+(S.alertsRead?'':'<span class="dot"></span>')+'</button>'
   +'<button class="dots mdots" data-act="pageMenu" aria-label="More actions">'+ic('dots','sm')+'</button>'
   +primBtn(ph.primary,true);
  $('mhead').innerHTML='';
 }else{
  /* mobile black band: avatar left (menu), shop centred, bell right */
  $('mshoprow').innerHTML='<button class="mavatar" data-act="openDrawer" aria-label="Open menu">'+(isStaff()?initials(me().name):'DO')+'</button>'
   +'<button class="mshopcentre" data-act="openBizSwitcher" aria-label="Switch business. Active: '+esc(S.biz.name)+'"><span class="mtile">'+ic(niche().icon)+'</span><span class="mshop">'+esc(S.biz.name)+'</span><span class="chev">'+ic('chevd','sm')+'</span></button>'
   +'<button class="mbell" data-act="alertsPop" aria-label="Alerts">'+ic('bell','lg')+(S.alertsRead?'':'<span class="dot"></span>')+'</button>';
  /* white sheet head: page name + ••• + blue main button, fixed above scroll */
  $('mhead').innerHTML=mTitleHTML(ph.title,'head-title')+'<span class="sp"></span>'
   +'<button class="dots" data-act="pageMenu" aria-label="More actions">'+ic('dots','sm')+'</button>'
   +primBtn(ph.primary,true);
 }
 /* No sub-tab header row under the header: sub-tabs switch from
    the mobile header title chevron popup (titleTabItems), and on
    desktop from the nested sidebar sub-tabs. Content starts
    straight below the header on every page. */
 var wrap=$('subwrap'),tabs=$('subtabs');
 wrap.classList.add('no-subs');tabs.innerHTML='';
 /* exact mobile header stack height, for the sheet min-height (v35):
    Overview band+sheet head 124; compact band 60 */
 $('mainPanel').classList.add('head-no-subs');
 $('mainPanel').style.setProperty('--mstack-h',
   (compact?60:124)+'px');
}
var _navPage=null,_tabIdx=null;
function renderMobile(){
 var cand=isStaff()
  ?[{id:'myteam',icon:'idcard',label:'My team',group:'Team'},
    {id:'apps',icon:'grid',label:'Software',group:'Software'},
    {id:'overview',icon:'home',label:'Overview',group:'Overview'},
    {id:'crm',icon:'target',label:'CRM',group:'CRM'},
    {id:'website',icon:'globe',label:'Website',group:'Website'}]
  :[{id:'overview',icon:'home',label:'Overview',group:'Overview'},
    {id:'apps',icon:'grid',label:'Software',group:'Software'},
    {id:'website',icon:'globe',label:'Website',group:'Website'},
    {id:'crm',icon:'target',label:'CRM',group:'CRM'}];
 var items=cand.filter(function(it){return canSee(it.id)&&(!navItem(it.id)||!navItem(it.id).gated||S.plan==='package')}).slice(0,4);
 var due=dueInvoice(),idx=-1,grp=groupOf(S.page);
 items.forEach(function(it,i){if(grp===it.group)idx=i});
 var pop=_navPage!==null&&_navPage!==S.page;
 _navPage=S.page;
 _tabIdx=idx;
 var nav=$('mnav'),pill=nav.querySelector('.tabpill');
 if(pill&&pill.querySelectorAll('button').length===items.length){
  /* same glass nav, updated in place: only the thumb glides */
  var btns=pill.querySelectorAll('button');
  items.forEach(function(it,i){
   var b=btns[i],on=idx===i;
   b.classList.toggle('on',on);b.setAttribute('aria-current',on);
   if(on&&pop){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}
  });
  var th=pill.querySelector('.tabthumb');
  if(th){th.style.transform='translateX('+((idx<0?0:idx)*100)+'%)';
   th.style.opacity=idx<0?'0':'1'}
  var rounds=nav.querySelectorAll('.tabround');
  if(rounds[0]){rounds[0].classList.toggle('on',idx<0);
   var bdg=rounds[0].querySelector('.bdg');
   if(due&&!bdg)rounds[0].insertAdjacentHTML('beforeend','<span class="bdg">1</span>');
   if(!due&&bdg)bdg.remove();}
  return;
 }
 nav.innerHTML='<button class="tabround'+(idx<0?' on':'')+'" data-act="openDrawer" aria-label="More sections">'+ic('menu','lg')+(due?'<span class="bdg">1</span>':'')+'</button>'
  +'<div class="tabpill"><span class="tabthumb" style="transform:translateX('+((idx<0?0:idx)*100)+'%);opacity:'+(idx<0?0:1)+'"></span>'
  +items.map(function(it,i){
     return '<button class="'+(idx===i?'on':'')+'"'+actAttr('go',it.id)+' aria-label="'+it.label+'" aria-current="'+(idx===i)+'">'+ic(it.icon,'lg')+'</button>';
   }).join('')+'</div>'
  +'<button class="tabround" data-act="openPalette" aria-label="Search sections">'+ic('search','lg')+'</button>';
}
function drawerRow(it){
 var b=it.badge?it.badge():'',on=S.page===it.id;
 return '<button class="drow'+(on?' on':'')+'"'+actAttr('go',it.id,null,null,'closeDrawer')+' aria-label="'+it.label+'" aria-current="'+on+'">'+ic(it.icon,'lg')+'<span>'+it.label+'</span>'
  +(b?'<span class="bdg">'+b+'</span>':'')+'</button>';
}
function openDrawer(){
 var h='<div class="panel"><div class="dhead"><span class="dshop">'+esc(S.biz.name)+'</span>'
  +'<span class="dbranch">'+(isStaff()?esc(me().name)+' · '+esc(me().role)+' · staff login':esc(niche().label)+' · '+esc(niche().app)+' · '+esc(planName()))+'</span></div>'
  +(isStaff()
    ?'<button class="drow" data-act="logoutStaff" aria-label="Log out">'+ic('logout','lg')+'<span>Log out</span></button>'
    :'<button class="drow" data-act="openBizSwitcher" aria-label="Switch business">'+ic('building','lg')+'<span>Switch business</span><span class="bdg">'+BUSINESSES.length+'</span></button>'
     +'<button class="drow" data-act="staffLoginOpen" aria-label="Staff login">'+ic('idcard','lg')+'<span>Staff login</span></button>')
  +'<div class="dplan">'+(isStaff()?'':planSwitchHTML())
  +'<div class="plan-switch appearance-drawer"><p>Appearance</p>'+appearanceSegHTML('More menu appearance',true)+'</div></div><div class="drawer-nav">';
 visibleNav().forEach(function(gr){
   h+='<div class="dgroup"><div class="dcap">'+gr.g+'</div><div class="dgrid">'+gr.items.map(drawerRow).join('')+'</div></div>';
 });
 h+='</div><div class="drawer-foot">'
  +'<button class="drawer-round"'+actAttr('go','settings',null,null,'closeDrawer')+' aria-label="Settings">'+ic('gear','lg')+'</button>'
  +'<button class="drawer-search"'+actAttr('openPalette',null,null,null,'closeDrawer')+' aria-label="Search sections">'+ic('search')+'Search</button>'
  +'<button class="drawer-round"'+actAttr('go','business',null,null,'closeDrawer')+' aria-label="Edit business details">'+ic('edit','lg')+'</button>'
  +'</div></div>';
 var d=$('drawer');d.innerHTML=h;d.classList.add('show');
 void d.offsetWidth;d.classList.add('open');d.setAttribute('aria-hidden','false');
 document.body.classList.add('drawer-open');
 enhanceSliders();
}
function closeDrawer(){
 var d=$('drawer');d.classList.remove('open');d.setAttribute('aria-hidden','true');
 document.body.classList.remove('drawer-open');
 setTimeout(function(){if(!d.classList.contains('open')){d.classList.remove('show');d.innerHTML=''}},340);
}
function toggleFold(){S.folded=!S.folded;closeFlyout();renderSide()}
function setPlan(p){
 if(isStaff()){toast('Plans are owner-only');return}
 S.plan=p;closeDrawer();
 if(((navItem(S.page)||{}).gated||S.page==='package')&&p!=='package')S.page='plan';
 if(S.page==='package'&&p!=='package')S.page='plan';
 renderAll();
 toast(p==='package'?'Website + CRM view — Website, CRM & Reviews visible':'Software-only view — Website, CRM & Reviews hidden');
}
function go(id){
 if(PAGE_ALIAS[id])id=PAGE_ALIAS[id];
 ensureTeam();
 if(!canSee(id)){
   closeDrawer();closeFlyout();closeMenu();closeSheet();
   S.page=isStaff()?'myteam':'staff';scrollPageTop();renderAll();
   toast(isStaff()?'Your '+me().role+' role does not include that section':'That section is for staff login');
   return;
 }
 if(((navItem(id)||{}).gated)&&S.plan!=='package'){
   closeDrawer();closeFlyout();closeMenu();closeSheet();
   if(S.page!=='plan'){S.page='plan';scrollPageTop();renderAll()}
   toast('Website & CRM are included in the Website + CRM plan');
   return;
 }
 if(id===S.page){closeDrawer();closeFlyout();closeMenu();closeSheet();
  scrollPageTop(true);return}
 S.page=id;
 var g=groupOf(id);if(g){S.lastInGroup[g]=id;S.expanded={};S.expanded[g]=true}
 closeDrawer();closeFlyout();closeMenu();closeSheet();
 scrollPageTop(); /* same frame as the swap: no paint at the old scroll */
 renderAll();
 var pg=$('page');pg.classList.remove('page-enter');void pg.offsetWidth;pg.classList.add('page-enter');
}

/* ================= menus, popovers, dialogs ================= */
function openMenu(el,html,width,cls){
 closeMenu();closeFlyout();
 var m=document.createElement('div');m.className='menu-pop '+(cls||'');m.id='menuPop';
 if(width)m.style.width=width+'px';
 m.style.maxWidth='92vw';m.innerHTML=html;
 document.body.appendChild(m);
 var r=el.getBoundingClientRect();
 if(!r.width){var ds=document.querySelectorAll('#mshoprow .dots,#mhead .dots,#dhead .dots');for(var i=0;i<ds.length;i++){var dr=ds[i].getBoundingClientRect();if(dr.width){r=dr;break}}}
 var mw=m.offsetWidth,mh=m.offsetHeight;
 var left=Math.max(10,Math.min(r.right-mw,window.innerWidth-mw-10));
 var above=r.bottom+6+mh>window.innerHeight-10&&r.top-mh-6>10;
 m.style.left=left+'px';
 m.style.top=(above?r.top-mh-6:r.bottom+6)+'px';
 /* outside-click close lives in the delegated click handler below, so a
    menu item that opens another popover (Alerts) is not closed by it */
 enhanceSliders();
}
function menuItems(items){
 return items.map(function(a){
   return '<button'+fnAttr(a.fn,'closeMenu')+(a.danger?' style="color:var(--red)"':'')+'>'+ic(a.icon||'arrow')+'<span>'+a.label+'</span></button>';
 }).join('');
}
function pageMenu(el){
 var items=[];
 if(PAGE_HEAD.secondary)items.push(PAGE_HEAD.secondary);
 items=items.concat(PAGE_MENU).concat([
  {label:'Search sections',icon:'search',fn:'openPalette'},
  {label:'Alerts',icon:'bell',fn:'alertsPop'},
  {label:'Ask AI',icon:'spark',fn:'openAsk'},
  {label:'Help',icon:'help',fn:'go:help'},
  {label:'About this preview',icon:'info',fn:'toast:Sample data — nothing here is a real client record'}
 ]);
 openMenu(el,'<div class="appearance-menu"><div class="menu-cap">Appearance</div>'
  +appearanceSegHTML('Appearance')+'</div>'+menuItems(items),300);
}
function closeMenu(){var m=$('menuPop');if(m)m.remove();
 document.querySelectorAll('.mtitleswitch[aria-expanded="true"]').forEach(
  function(b){b.setAttribute('aria-expanded','false')})}
/* small popup under the mobile header title to switch tab:
   check mark on the current tab, icon + label per row, like the
   reference. Tapping the title again closes it. */
function titleTabMenu(el){
 var open=$('menuPop');
 if(open&&open.classList.contains('title-tab-pop')){closeMenu();return}
 var html=titleTabItems().map(function(it){
  return '<button type="button" role="menuitemradio" aria-checked="'+it.on+'"'
   +' class="'+(it.on?'on':'')+'"'+actAttr(it.act,it.id,null,null,'closeMenu')+'>'
   +'<span class="tt-check" aria-hidden="true">'+(it.on?ic('check'):'')+'</span>'
   +ic(it.icon)+'<span class="tt-label">'+esc(it.label)+'</span>'
   +(it.badge?'<span class="bdg">'+it.badge+'</span>':'')+'</button>';
 }).join('');
 openMenu(el,html,Math.min(320,window.innerWidth-24),'title-tab-pop');
 var m=$('menuPop');
 if(m){m.setAttribute('role','menu');
  var r=el.getBoundingClientRect();
  m.style.left=Math.max(12,Math.min(r.left-6,
   window.innerWidth-m.offsetWidth-12))+'px';}
 el.setAttribute('aria-expanded','true');
}
function alertsPop(el){
 if(el&&el.closest&&el.closest('#menuPop')){var ds=document.querySelectorAll('#mshoprow .dots,#mhead .dots,#dhead .dots');for(var i=0;i<ds.length;i++){if(ds[i].getBoundingClientRect().width){el=ds[i];break}}}
 var due=dueInvoice();
 var items='';
 if(due)items+='<button class="alert-item"'+actAttr('invoiceDetail',due.id,null,null,'closeMenu')+'><span class="adot'+(S.alertsRead?' read':'')+'"></span><span><small>Billing · due '+due.due+'</small><b>Invoice '+due.id+' of '+inr(due.amt)+' is due</b><p>Pay link is ready. Access locks on day 3 late.</p></span></button>';
 items+='<button class="alert-item"'+actAttr('go','business',null,null,'closeMenu')+'><span class="adot'+(S.alertsRead?' read':'')+'"></span><span><small>Setup</small><b>'+esc(S.biz.name)+' details '+bizPct()+'% complete</b><p>Add address and opening hours.</p></span></button>';
 if(S.plan==='package')items+='<button class="alert-item"'+actAttr('go','reviews',null,null,'closeMenu')+'><span class="adot'+(S.alertsRead?' read':'')+'"></span><span><small>Reviews</small><b>New Google reviews</b><p>'+S.rating+' average · '+S.reviewsCount.toLocaleString('en-IN')+' reviews, 2 replies pending.</p></span></button>';
 openMenu(el,'<div class="alerts-head"><b>Alerts</b><button data-act="markAlertsRead">'+ic('check','sm')+'Mark all as read</button></div>'
  +items+'<div class="alerts-foot">'+(S.alertsRead?'No more alerts':'<button style="font-weight:600;color:var(--ink2)"'+actAttr('go','settings',null,null,'closeMenu')+'>View all in Settings</button>')+'</div>',340,'alerts-pop');
}
function markAlertsRead(){S.alertsRead=true;closeMenu();renderChrome();toast('All alerts marked read')}
var flyTimer=null;
function flyout(el,group){
 if(!S.folded||isPhoneLayout())return;
 clearTimeout(flyTimer);closeFlyout();
 var g=null;visibleNav().forEach(function(x){if(x.g===group)g=x});
 if(!g||g.items.length<2)return;
 var m=document.createElement('div');m.className='flyout';m.id='flyout';
 m.innerHTML='<h5>'+group+'</h5>'+g.items.map(function(it){
   var b=it.badge?it.badge():'';
   return '<button class="'+(S.page===it.id?'on':'')+'"'+actAttr('go',it.id,null,null,'closeFlyout')+'>'+ic(it.icon)+it.label+(b?'<span style="margin-left:auto" class="pill grey">'+b+'</span>':'')+'</button>';
 }).join('');
 m.addEventListener('mouseenter',function(){clearTimeout(flyTimer)});
 m.addEventListener('mouseleave',closeFlyout);
 document.body.appendChild(m);
 var r=el.getBoundingClientRect();
 m.style.left=(r.right+8)+'px';
 m.style.top=Math.max(10,Math.min(r.top,window.innerHeight-m.offsetHeight-14))+'px';
}
function scheduleCloseFlyout(){clearTimeout(flyTimer);flyTimer=setTimeout(closeFlyout,220)}
function closeFlyout(){clearTimeout(flyTimer);var m=$('flyout');if(m)m.remove()}
var _closeTimer=null;
function openSheet(html,mode){
 clearTimeout(_closeTimer);
 var o=$('overlay'),sh=$('sheet');
 sh.className='sheet'+(mode?' '+mode:'');
 sh.style.transform='';sh.style.opacity='';
 sh.innerHTML=html;
 o.className='overlay show'+(mode==='page'?' pagewrap':'');
 o.classList.remove('closing');
 document.body.classList.add('sheet-open');
 void o.offsetWidth;
 o.classList.add('open');o.setAttribute('aria-hidden','false');
 if(mode!=='page')attachDrag(sh);
 enhanceSliders();
}
function closeSheet(){
 var o=$('overlay');
 document.body.classList.remove('sheet-open');
 if(!o.classList.contains('open')){o.classList.remove('show','closing');return}
 o.classList.add('closing');
 _closeTimer=setTimeout(function(){
   o.classList.remove('open','closing','show');o.setAttribute('aria-hidden','true');
   var sh=$('sheet');sh.style.transform='';sh.style.opacity='';sh.innerHTML='';
 },240);
}
function attachDrag(sh){
 var head=sh.querySelector('.sheet-head');
 if(!head)return;
 var y0=null,dy=0;
 head.addEventListener('pointerdown',function(e){
   if(e.target.closest('button,input,select,textarea,a'))return;
   y0=e.clientY;dy=0;sh.style.transition='none';
   try{head.setPointerCapture(e.pointerId)}catch(_){}
 });
 head.addEventListener('pointermove',function(e){
   if(y0===null)return;
   dy=Math.max(0,e.clientY-y0);
   sh.style.transform='translateY('+dy+'px)';
   sh.style.opacity=String(Math.max(.55,1-dy/420));
 });
 function end(){
   if(y0===null)return;
   var d=dy;y0=null;sh.style.transition='';
   if(d>90){closeSheet()}
   else{sh.style.transform='';sh.style.opacity=''}
 }
 head.addEventListener('pointerup',end);
 head.addEventListener('pointercancel',end);
}
function sheetHead(t,sub){
 return '<div class="sheet-head"><button class="sheet-x" data-act="closeSheet" aria-label="Close">'+ic('x','sm')+'</button>'
 +'<div class="tt"><h2>'+t+'</h2>'+(sub?'<p class="sub">'+sub+'</p>':'')+'</div><span class="sheet-spacer"></span></div>';
}
/* big/long popups open as their own full page: back header + sticky footer */
function openPage(title,sub,body,footer){
 openSheet('<div class="pghead"><div class="pgheadin">'
  +'<button class="backbtn" data-act="closeSheet" aria-label="Back">'+ic('chev')+'</button>'
  +'<div class="pagetitles"><h2>'+title+'</h2>'+(sub?'<div class="psub">'+sub+'</div>':'')+'</div>'
  +'</div></div>'
  +'<div class="pagebody" id="pageBody"><div class="pagecol">'+body+'</div></div>'
  +(footer?'<div class="pagefoot"><div class="pagefootin">'+footer+'</div></div>':'')
 ,'page');
}
function kv(k,v){return '<div class="kv"><span>'+k+'</span><b>'+v+'</b></div>'}
var toastT=null;
function toast(msg){var t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('show')},2800)}
function detail(title,sub,rows,action){
 openSheet(sheetHead(title,sub)+rows+(action?'<div class="actions">'+action+'</div>':''));
}
/* big detail = own full page, all sections open, sticky footer */
function pageDetail(title,sub,body,footer){
 openPage(title,sub,body,footer?'<div class="pagefootrow">'+footer+'</div>':'');
}
function openPalette(){
 var items=[];visibleNav().forEach(function(g){g.items.forEach(function(it){items.push({it:it,g:g.g})})});
 openPage('Search','',
  '<div class="toolbar" style="margin-top:0">'+ic('search','sm')+'<input id="palQ" placeholder="Search sections…" data-input="paletteFilter" autocomplete="off" aria-label="Search sections"></div>'
  +'<div id="palList">'+items.map(function(x){
      return '<button class="lrow" data-q="'+x.it.label.toLowerCase()+'"'+actAttr('go',x.it.id,null,null,'closeSheet')+'><span class="tile">'+ic(x.it.icon)+'</span><span class="grow"><b>'+x.it.label+'</b></span><span style="color:var(--mut);font-size:12px">'+x.g+'</span><span class="chev">'+ic('chev','sm')+'</span></button>';
    }).join('')+'</div>','');
 setTimeout(function(){var q=$('palQ');if(q&&!isPhoneLayout())q.focus()},80);
}
function paletteFilter(v){
 v=v.toLowerCase();
 document.querySelectorAll('#palList .lrow').forEach(function(r){r.style.display=r.getAttribute('data-q').indexOf(v)>-1?'':'none'});
}
function openAsk(){
 openPage('Ask AI','Sample answers from this dashboard',
  '<div class="toolbar" style="margin-top:0"><span class="ask-ic">'+ic('spark','sm')+'</span>'
  +'<input id="askQ" placeholder="Ask about revenue, website, CRM, team…" aria-label="Ask AI">'
  +'<button class="tb-icon" data-act="askAI" aria-label="Ask">'+ic('send','sm')+'</button></div>'
  +'<div class="chips" style="margin:12px 0">'
  +['How much revenue this month?','What is due?','Who is in now?','When does my share unlock?'].map(function(q){
      return '<button class="chip"'+actAttr('askAI',q)+'>'+q+'</button>';
    }).join('')+'</div><div id="askAns"></div>','');
 setTimeout(function(){var q=$('askQ');if(q&&!isPhoneLayout())q.focus()},80);
}
function askAI(q){
 var inp=$('askQ');q=q||(inp?inp.value:'');
 if(inp)inp.value=q;
 var due=dueInvoice(),inCount=S.staff.filter(function(s){return s.status==='in'}).length,ans;
 var l=q.toLowerCase();
 if(/revenue|sales|earn/.test(l))ans='Revenue is <b>'+inr(totalRev())+'</b> in the last 30 days — '+inr(niche().rev)+' from '+niche().app+(S.plan==='package'?' and '+inr(siteRev())+' online':'')+', net of refunds, each sale counted once.';
 else if(/due|invoice|pay|owe/.test(l))ans=due?('Invoice <b>'+due.id+'</b> of <b>'+inr(due.amt)+'</b> is due '+due.due+'. The pay link is on WhatsApp and in Invoices.'):'Nothing is due right now.';
 else if(/staff|in now|clock|team/.test(l))ans='<b>'+inCount+' of '+S.staff.length+'</b> staff are clocked in. First in at 9:58 AM.';
 else if(/share|unlock|lock|package|percent/.test(l))ans=S.plan==='package'?('Your share is <b>'+S.sharePct+'% every '+S.shareDays+' days</b>, '+(S.shareLocked?'locked until the next payment ('+S.shareNext+').':'unlocked — save new values to lock them again.')):'You are on Software only. The Package adds website, CRM and reviews for a revenue share.';
 else if(/website|domain|theme/.test(l))ans=S.plan==='package'?('Your website is <b>'+(S.sitePublished?'live':'in draft')+'</b> at '+S.domain+' on the <b>'+S.siteTheme+'</b> theme, moulded by the '+niche().label+' adapter ('+curAdapter().catalogue.toLowerCase()+' · '+curAdapter().flow.toLowerCase()+'), install '+themeInstallId(themeByName(S.siteTheme))+'. All 12 themes are in Website → Themes with preview and editor access.'):'Website and the 12-theme library are included in the Website + CRM revenue-share plan.';
 else if(/crm|customer|whatsapp|campaign/.test(l))ans=S.plan==='package'?('CRM has <b>'+S.custTotal.toLocaleString('en-IN')+' customers</b> for '+esc(S.biz.name)+', and WhatsApp wallet balance <b>'+inr(S.waWallet)+'</b> (utility ₹0.35, promotional ₹0.85 per message, sample).'):'CRM and WhatsApp automation are included in the Website + CRM plan.';
 else if(/niche|software|app/.test(l))ans='Your niche is <b>'+niche().label+'</b> and your software is <b>'+niche().app+'</b> — '+niche().usage+'.';
 else if(/plan|autopay|mandate/.test(l))ans='Plan: <b>'+planName()+'</b> ('+planSub()+'). Razorpay Autopay is '+(S.autopay?'active':'off')+'.';
 else ans='I can answer from this dashboard — try revenue, what is due, who is in now, or your share settings.';
 $('askAns').innerHTML='<div class="note" style="margin:0">'+ic('spark')+'<span>'+ans+'</span></div>';
}

/* ================= shared pieces ================= */
function pill(txt,cls){return '<span class="pill '+(cls||'grey')+'">'+txt+'</span>'}
function sw(key,label){return '<button class="switch '+(S.toggles[key]?'on':'')+'" role="switch" aria-checked="'+!!S.toggles[key]+'" aria-label="'+label+'"'+actAttr('toggleKey',key)+'></button>'}
function toggleKey(k){S.toggles[k]=!S.toggles[k];renderAll()}
function secHead(title,moreLabel,moreFn){
 return '<div class="sec-head"><h2>'+title+'</h2>'+(moreLabel?'<button class="more"'+fnAttr(moreFn)+'>'+moreLabel+' →</button>':'')+'</div>';
}
function lrow(icon,title,sub,right,fn){
 var tag=fn?'button':'div';
 return '<'+tag+' class="lrow"'+(fn?fnAttr(fn):'')+'><span class="tile">'+ic(icon)+'</span><span class="grow"><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+(right||'')+(fn?'<span class="chev">'+ic('chev','sm')+'</span>':'')+'</'+tag+'>';
}
function toggleRow(key,title){
 return '<div class="lrow"><span class="grow"><b>'+title+'</b></span>'+sw(key,title)+'</div>';
}
function tbl(heads,rowsHtml){
 return '<div class="tbl-wrap"><table class="tbl"><thead><tr>'+heads.map(function(h){
   return '<th'+(h[1]?' class="'+h[1]+'"':'')+'>'+h[0]+'</th>';
 }).join('')+'</tr></thead><tbody>'+rowsHtml+'</tbody></table></div>';
}
function toolbar(ph,opts){
 opts=opts||['All'];
 return '<div class="toolbar" data-filter="All" data-opts="'+opts.join('|')+'">'
  +'<button class="tb-filter" data-act="toolbarMenu" aria-label="Filter"><span class="tb-cur">All</span>'+ic('chevd','sm')+'</button>'
  +'<span class="tb-sep"></span>'+ic('search','sm')
  +'<input placeholder="'+ph+'" aria-label="'+ph+'" data-input="filterList">'
  +'<button class="tb-icon" data-act="toolbarMenu" aria-label="Filter options">'+ic('filter','sm')+'</button></div>';
}
function toolbarMenu(btn){
 var bar=btn.closest('.toolbar'),opts=bar.getAttribute('data-opts').split('|');
 openMenu(btn,opts.map(function(o){
   return '<button class="'+(bar.getAttribute('data-filter')===o?'on':'')+'"'+actAttr('setToolbarFilter',o)+'>'+ic(bar.getAttribute('data-filter')===o?'check':'filter')+'<span>'+o+'</span></button>';
 }).join(''),180);
 /* remember which toolbar the menu belongs to */
 var m=$('menuPop');if(m)m._bar=bar;
}
function setToolbarFilter(btn,opt){
 var m=$('menuPop'),bar=m&&m._bar;
 closeMenu();
 if(!bar)return;
 bar.setAttribute('data-filter',opt);
 bar.querySelector('.tb-cur').textContent=opt;
 applyToolbar(bar);
}
function filterList(inp){applyToolbar(inp.closest('.toolbar'))}
function applyToolbar(bar){
 var q=bar.querySelector('input').value.toLowerCase();
 var f=bar.getAttribute('data-filter');
 var box=bar.nextElementSibling;
 if(!box)return;
 box.querySelectorAll('tbody tr, .lrow, .st-row').forEach(function(r){
   var t=r.textContent.toLowerCase();
   var okQ=!q||t.indexOf(q)>-1;
   var okF=f==='All'||t.indexOf(f.toLowerCase())>-1;
   r.style.display=(okQ&&okF)?'':'none';
 });
}
function smoothPath(pts){
 if(pts.length<3)return pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}).join(' ');
 var d='M'+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1);
 for(var i=0;i<pts.length-1;i++){
   var p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
   d+=' C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+' '+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+', '
     +(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+' '+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+', '
     +p2[0].toFixed(1)+' '+p2[1].toFixed(1);
 }
 return d;
}
function seedOf(t){var n=0;for(var i=0;i<t.length;i++)n+=t.charCodeAt(i)*(i+3);return n}
var SPARKC=['#0071e3','#12a150','#5b9bd5','#3aa76d'],sparkSeq=0;
function sparkline(label,up){
 var seed=seedOf(label),w=64,h=20,pts=[],c=SPARKC[(sparkSeq++)%SPARKC.length],gid='sg'+sparkSeq;
 for(var i=0;i<9;i++)pts.push([2+i*(w-4)/8,h-3-((seed*(i+5))%9)-i*(up?0.7:-0.25)]);
 var last=pts[pts.length-1],d=smoothPath(pts);
 return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true">'
  +'<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1">'
  +'<stop offset="0" stop-color="'+c+'" stop-opacity=".16"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs>'
  +'<path d="'+d+' L'+last[0]+' '+h+' L'+pts[0][0]+' '+h+' Z" fill="url(#'+gid+')"/>'
  +'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="1.7" stroke-linecap="round"/>'
  +'<circle cx="'+last[0]+'" cy="'+last[1]+'" r="2" fill="'+c+'"/></svg>';
}
function metricIcon(label){
 var l=label.toLowerCase();
 if(/revenue|sales|online|store|average|avg/.test(l))return 'chart';
 if(/due|invoice|paid|payment|share|mandate|autopay|limit|lock/.test(l))return 'card';
 if(/staff|team|clock|in now|seats|roles|hours|people/.test(l))return 'users';
 if(/plan|package|settings|theme|apps/.test(l))return 'grid';
 if(/message|whatsapp|delivered|receipt|pack/.test(l))return 'message';
 if(/rating|review|customer|follow|visitor|order/.test(l))return 'star';
 if(/gstin|upi|city|complete/.test(l))return 'building';
 return 'info';
}
var INFO={},infoSeq=0,infoCur=null,infoRange='30D';
function metric(label,val,sub,fn,trend){
 var id='i'+(++infoSeq);
 INFO[id]={label:label,val:String(val),sub:sub||'',fn:fn||'',chart:!!trend};
 var seed=seedOf(label),up=!/due|refund|late|pending/i.test(label);
 var delta=trend?'<span class="delta '+(up?'up':'down')+'">'+(up?'+':'−')+(1.2+(seed%83)/10).toFixed(1)+'%</span>':'';
 return '<button class="metric"'+actAttr('openInfo',id)+' aria-label="'+label+': '+String(val).replace(/<[^>]+>/g,'')+(sub?'. '+sub:'')+'. Tap for detail">'
  +'<span class="mic">'+ic(metricIcon(label),'sm')+'</span>'
  +'<span class="mlbl">'+label+'</span>'
  +'<span class="mrow"><span class="mval">'+val+'</span>'+delta+(trend?sparkline(label,up):'')+'</span></button>';
}
function metrics(items){return '<div class="metrics">'+items.join('')+'</div>'}
function summary(label,val,sub,fn){
 var id='i'+(++infoSeq);
 INFO[id]={label:label,val:String(val),sub:sub||'',fn:fn||'',chart:false};
 return '<button class="sumrow"'+actAttr('openInfo',id)+' aria-label="'+label+': '+String(val).replace(/<[^>]+>/g,'')+'. Tap for detail">'
  +'<span class="tile" style="width:30px;height:30px;border-radius:9px;background:var(--icon-tile);display:grid;place-items:center;color:var(--icon-sec);flex:none">'+ic(metricIcon(label))+'</span>'
  +'<span class="grow"><span class="slbl">'+label+'</span><span class="sval">'+val+'</span></span>'
  +(sub?'<span class="ssub">'+sub+'</span>':'')
  +'<span class="chev">'+ic('chev','sm')+'</span></button>';
}
function chartSec(label,val,sub,chart,moreLabel,moreFn){
 return '<div class="chart-sec"><div class="clbl">'+label+(moreLabel?'<button class="more"'+fnAttr(moreFn)+'>'+moreLabel+' →</button>':'')+'</div>'
  +'<div class="cval">'+val+'</div>'+(sub?'<div class="csub">'+sub+'</div>':'')+chart+'</div>';
}
function barChart(data,labels){
 var max=Math.max.apply(null,data);
 return '<div class="bars">'+data.map(function(v,i){
   return '<div class="col'+(i===data.length-1?' last':'')+'" title="'+labels[i]+': '+inr(v)+'"><i style="height:'+Math.max(5,Math.round(v/max*86))+'%"></i><span>'+labels[i]+'</span></div>';
 }).join('')+'</div>';
}
function lineChart(data,labels){
 var w=520,h=92,pad=12,max=Math.max.apply(null,data)*1.12,min=Math.min.apply(null,data)*0.82;
 function ptsOf(arr){return arr.map(function(v,i){return [pad+i*(w-2*pad)/(arr.length-1),h-10-((v-min)/(max-min))*(h-26)]})}
 var pts=ptsOf(data),d=smoothPath(pts);
 var area=d+' L'+pts[pts.length-1][0]+' '+(h-4)+' L'+pts[0][0]+' '+(h-4)+' Z';
 var prev=data.map(function(v,i){return v*(0.84+((i*37)%10)/90)});
 var pd=smoothPath(ptsOf(prev)),last=pts[pts.length-1];
 return '<div class="linewrap"><svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true">'
  +'<path d="'+area+'" fill="rgba(11,132,198,.07)"/>'
  +'<path d="'+pd+'" fill="none" stroke="#b5b5b5" stroke-width="1.6" stroke-dasharray="4 4" stroke-linecap="round"/>'
  +'<path d="'+d+'" fill="none" stroke="#0b84c6" stroke-width="2" stroke-linecap="round"/>'
  +pts.map(function(p,i){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="7" fill="transparent"><title>'+labels[i]+': '+inr(data[i])+'</title></circle>'}).join('')
  +'<circle cx="'+last[0]+'" cy="'+last[1]+'" r="3.4" fill="#fff" stroke="#0b84c6" stroke-width="2"/>'
  +'</svg><div class="xlbl">'+labels.map(function(l){return '<span>'+l+'</span>'}).join('')+'</div></div>';
}
function donutChart(parts,centre,extra){
 var total=parts.reduce(function(a,x){return a+x.v},0),r=48,c=2*Math.PI*r,off=0;
 var segs=parts.map(function(x){
   var len=x.v/total*c;
   var seg='<circle cx="56" cy="56" r="'+r+'" fill="none" stroke="'+x.c+'" stroke-width="15" stroke-dasharray="'+Math.max(0,len-2)+' '+(c-len+2)+'" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 56 56)"/>';
   off+=len;return seg;
 }).join('');
 return '<div class="donut-wrap"><svg viewBox="0 0 112 112" aria-hidden="true">'+segs
  +'<text x="56" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="#1f1f1f">'+(centre||inr(total))+'</text>'
  +'<text x="56" y="69" text-anchor="middle" font-size="9.5" fill="#6d6d6d">30 days</text></svg>'
  +'<div class="legend">'+parts.map(function(x){
      return '<div><i style="background:'+x.c+'"></i><span>'+x.label+'</span><b>'+inr(x.v)+' · '+Math.round(x.v/total*100)+'%</b></div>';
    }).join('')+(extra||'')+'</div></div>';
}
function progressRing(pct,centre,sub){
 var r=27,c=2*Math.PI*r,on=Math.max(0,Math.min(100,pct))/100*c;
 return '<span class="ring-wrap"><svg viewBox="0 0 64 64" aria-hidden="true">'
  +'<circle cx="32" cy="32" r="'+r+'" fill="none" stroke="#ebebeb" stroke-width="7"/>'
  +'<circle cx="32" cy="32" r="'+r+'" fill="none" stroke="#0b84c6" stroke-width="7" stroke-linecap="round" stroke-dasharray="'+on+' '+(c-on)+'" transform="rotate(-90 32 32)"/>'
  +'<text x="32" y="37" text-anchor="middle" font-size="13" font-weight="700" fill="#1f1f1f">'+centre+'</text></svg>'
  +'<span style="min-width:0">'+sub+'</span></span>';
}
function infoSeries(d,range){
 var seed=seedOf(d.label);
 var n=range==='7D'?7:range==='90D'?9:range==='1Y'?12:8;
 var base=parseFloat(d.val.replace(/[^0-9.]/g,''))||100;
 var mult=range==='7D'?0.32:range==='90D'?2.6:range==='1Y'?9:1;
 var out=[],labels=[];
 for(var j=0;j<n;j++){
   var w=0.72+(((seed*(j+7))%41)/100)+j*(0.34/n);
   out.push(Math.round(base*mult*w/n*8));
   labels.push(range==='1Y'?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][j]:(range==='7D'?['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][j]:'W'+(j+1)));
 }
 return {data:out,labels:labels};
}
function axesChart(data,labels){
 var w=520,h=200,pl=58,pr=10,pt=12,pb=28;
 var max=Math.max.apply(null,data)*1.15;
 function X(i){return pl+i*(w-pl-pr)/(data.length-1)}
 function Y(v){return pt+(1-v/max)*(h-pt-pb)}
 var pts=data.map(function(v,i){return [X(i),Y(v)]});
 var d=smoothPath(pts);
 var prev=data.map(function(v,i){return v*(0.82+((i*29)%12)/80)});
 var pd=smoothPath(prev.map(function(v,i){return [X(i),Y(v)]}));
 var last=pts[pts.length-1],grid='',i,v;
 for(i=0;i<=4;i++){v=max*i/4;grid+='<line x1="'+pl+'" y1="'+Y(v)+'" x2="'+(w-pr)+'" y2="'+Y(v)+'" stroke="#ebebeb"/><text x="'+(pl-7)+'" y="'+(Y(v)+4)+'" text-anchor="end" font-size="10.5" fill="#6d6d6d">'+(v>=1000?Math.round(v/1000)+'k':Math.round(v))+'</text>'}
 return '<svg class="axes" viewBox="0 0 '+w+' '+h+'">'+grid
  +'<path d="'+d+' L'+X(data.length-1)+' '+Y(0)+' L'+X(0)+' '+Y(0)+' Z" fill="rgba(11,132,198,.07)"/>'
  +'<path d="'+pd+'" fill="none" stroke="#b5b5b5" stroke-width="1.6" stroke-dasharray="4 4"/>'
  +'<path d="'+d+'" fill="none" stroke="#0b84c6" stroke-width="2.2" stroke-linecap="round"/>'
  +pts.map(function(p,i){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="10" fill="transparent"><title>'+labels[i]+': '+inr(data[i])+'</title></circle>'}).join('')
  +'<circle cx="'+last[0]+'" cy="'+last[1]+'" r="3.6" fill="#fff" stroke="#0b84c6" stroke-width="2.2"/>'
  +labels.map(function(l,i){return '<text x="'+X(i)+'" y="'+(h-7)+'" text-anchor="middle" font-size="10.5" fill="#6d6d6d">'+l+'</text>'}).join('')
  +'</svg><div style="display:flex;gap:16px;font-size:11.5px;color:var(--mut);font-weight:600;margin-top:2px"><span><i style="display:inline-block;width:14px;height:2px;background:#0b84c6;vertical-align:middle"></i> This period</span><span><i style="display:inline-block;width:14px;border-top:2px dashed #b5b5b5;vertical-align:middle"></i> Previous</span></div>';
}
function infoBreakdown(d){
 var l=d.label.toLowerCase();
 if(/revenue|sales|online|store/.test(l))
   return kv(niche().app+' ('+niche().label+')',inr(niche().rev))+kv('Website (online)',S.plan==='package'?inr(siteRev()):'Package only')+kv('Cancelled & refunds','− '+inr(21340))+kv('Counted','Once per bill ID');
 if(/due|invoice|payment|share|paid|avg/.test(l))
   return S.invoices.slice(0,3).map(function(i){return kv(i.id+' · '+i.kind,inr(i.amt)+' · '+i.status)}).join('')+kv('Billing','Pay link on WhatsApp');
 if(/staff|clock|in now|team|hours/.test(l))
   return S.staff.map(function(x){return kv(x.name+' · '+x.role,x.status==='in'?'In since '+x.since:'Out')}).join('');
 if(/plan|autopay|mandate|settings|lock/.test(l))
   return kv('Plan',planName())+kv('Billing',planSub())+kv('Razorpay Autopay',S.autopay?'Mandate active':'Not set up')+kv('Late by 3 days','Fully locked until paid');
 if(/message|whatsapp|delivered|receipt/.test(l))
   return kv('Bills & receipts','1,842')+kv('Invoice & reminders','214')+kv('Review requests','318')+kv('Delivered','98.6%');
 if(/customer|follow|review|rating|visitor/.test(l))
   return kv('New this month',String(S.custNew))+kv('Repeat customers',S.custRepeat)+kv('Google rating',S.rating+' ★ · '+S.reviewsCount.toLocaleString('en-IN')+' reviews');
 return (d.sub?d.sub.split('·').map(function(x,i){return kv(i===0?'Summary':'Detail',x.trim())}).join(''):'')+kv('Source','Sample preview data');
}
function openInfo(id,range){
 var keepScroll=0,pb=$('pageBody');
 if(pb&&infoCur===id)keepScroll=pb.scrollTop;
 infoCur=id;infoRange=range||infoRange||'30D';
 var d=INFO[id];if(!d)return;
 var chartHtml='';
 if(d.chart){
   var ser=infoSeries(d,infoRange);
   chartHtml='<div class="seg light range" role="group" aria-label="Range">'+['7D','30D','90D','1Y'].map(function(r){
     return '<button class="'+(infoRange===r?'on':'')+'"'+actAttr('openInfo',id,r)+'>'+r+'</button>';
   }).join('')+'</div>'+axesChart(ser.data,ser.labels);
 }
 openPage(d.label,d.sub,
  '<div class="info-big">'+d.val+'</div>'+chartHtml
  +secHead('Breakdown')+infoBreakdown(d),
  '<div class="pagefootrow">'
  +(d.chart?'<button class="btn ghost" data-act="exportInfo">'+ic('download','sm')+'Export CSV</button>':'<button class="btn ghost" data-act="closeSheet">Close</button>')
  +(d.fn?'<button class="btn"'+fnAttr(d.fn,'closeSheet')+'>Open</button>':'<button class="btn" data-act="closeSheet">Done</button>')
  +'</div>');
 if(keepScroll){var nb=$('pageBody');if(nb)nb.scrollTop=keepScroll}
}
function exportInfo(){
 var d=INFO[infoCur];if(!d)return;
 var ser=infoSeries(d,infoRange);
 var csv='metric,range,period,value\n'+ser.data.map(function(v,i){return '"'+d.label+'",'+infoRange+','+ser.labels[i]+','+v}).join('\n');
 download(csv,'auzslab-'+d.label.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-sample.csv','text/csv');
 toast('Export downloaded (sample data)');
}
function download(content,name,type){
 var a=document.createElement('a');
 a.href='data:'+type+';charset=utf-8,'+encodeURIComponent(content);
 a.download=name;a.click();
}
function field(label,id,val,ph){
 return '<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" value="'+esc(val||'')+'" placeholder="'+(ph||'')+'"></div>';
}


/* ===== AUZslab concept helpers ===== */
function nichePicker(){
 var main=NICHES.slice(0,4),moreOn=NICHES.slice(4).some(function(n){return n.id===S.niche});
 return '<div class="niche-grid" role="group" aria-label="Choose your business niche">'
 +main.map(function(n){
   return '<button class="niche-card'+(S.niche===n.id?' on':'')+'"'+actAttr('setNiche',n.id)+' aria-pressed="'+(S.niche===n.id)+'">'
   +'<span class="tile">'+ic(n.icon)+'</span><b>'+n.label+'</b><small>'+n.app+'</small>'
   +(S.niche===n.id?pill('Selected','black'):pill('Select','grey'))+'</button>';
 }).join('')
 +'<button class="niche-card'+(moreOn?' on':'')+'" data-act="moreNiches" aria-pressed="'+moreOn+'">'
 +'<span class="tile">'+ic('grid')+'</span><b>More niches</b><small>'+(moreOn?niche().label+' · '+niche().app:'Grocery, gym, clinic & more')+'</small>'
 +(moreOn?pill('Selected','black'):pill('See all','grey'))+'</button></div>';
}
function moreNiches(){
 openSheet(sheetHead('More niches','One curated software for every retail business.')
 +NICHES.slice(4).map(function(n){
   return '<button class="lrow"'+actAttr('setNiche',n.id)+' aria-pressed="'+(S.niche===n.id)+'"><span class="tile">'+ic(n.icon)+'</span><span class="grow"><b>'+n.label+'</b><small>'+n.app+' · '+n.feats+'</small></span>'+(S.niche===n.id?pill('Selected','black'):pill('Select','grey'))+'</button>';
 }).join('')
 +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Close</button></div>');
}
function setNiche(id){
 var n=nicheBase(id);
 S.niche=id;S.rev=n.rev;S.unitCount=n.bills;S.usage=n.usage;S.biz.type=n.type;
 syncNiche();ensureInstall(S.siteTheme);adaptDocToNiche();saveTenant();closeSheet();renderAll();
 toast(n.label+' for '+S.biz.name+' — '+n.app+' is its software and the '+S.siteTheme+' theme now moulds to '+curAdapter().catalogue.toLowerCase()+' & '+curAdapter().flow.toLowerCase()+'. Other businesses unchanged.');
}
function shareCalcHTML(locked){
 var est=shareEstimate();
 return '<div class="calcbox">'
 +'<div class="range-head"><span>Revenue share</span><b data-share-pct>'+S.sharePct+'%</b></div>'
 +'<input type="range" min="0.25" max="7" step="0.25" value="'+S.sharePct+'" '+(locked?'disabled':'')+' data-input="sharePct" aria-label="Revenue share percentage, 0.25 to 7 percent">'
 +'<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:600"><span>0.25%</span><span>7%</span></div>'
 +'<div class="range-head" style="margin-top:12px"><span>Pay every</span><b data-share-days>'+S.shareDays+' days</b></div>'
 +'<input type="range" min="7" max="60" step="1" value="'+S.shareDays+'" '+(locked?'disabled':'')+' data-input="shareDays" aria-label="Payment duration in days, 7 to 60">'
 +'<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:600"><span>7 days</span><span>60 days</span></div>'
 +'<div style="margin-top:12px">'+kv('Revenue pace',inr(totalRev()/30)+' / day')
 +kv('Estimated share','<span data-share-est>'+inr(est)+'</span> every <span data-share-days2>'+S.shareDays+'</span> days')
 +kv('Includes','Website + CRM + '+niche().app)+'</div>'
 +(locked?'<p style="margin:10px 0 0">'+pill('Locked · unlocks '+S.shareNext,'amber')+'</p>':'')
 +'</div>';
}
function lockedRow(icon,title,sub){
 return lrow(icon,title,sub,pill('Website plan','black'),'upgradeFlow');
}
function milestone(done,title,sub,fn){
 return '<button class="lrow mile"'+fnAttr(fn)+' aria-label="'+title+(done?', done':', pending')+'">'
 +'<span class="checkdot'+(done?'':' todo')+'">'+ic(done?'check':'clock','sm')+'</span>'
 +'<span class="grow"><b>'+title+'</b><small>'+sub+'</small></span>'
 +pill(done?'Done':'Pending',done?'green':'amber')+'<span class="chev">'+ic('chev','sm')+'</span></button>';
}


/* ===== Overview dashboard helpers ===== */
function ovHead(icon,title,more,fn){
 return '<div class="ov-head"><span class="tile">'+ic(icon)+'</span><h2>'+title+'</h2>'
 +(more?(fn?'<button class="ov-more"'+fnAttr(fn)+'>'+more+' →</button>'
        :'<span class="ov-more">'+more+' →</span>'):'')+'</div>';
}
function ovHeroChart(data,labels){
 var w=640,h=190,pl=8,pr=14,pt=14,pb=30;
 var max=Math.max.apply(null,data)*1.14,min=Math.min.apply(null,data)*0.72;
 function X(i){return pl+i*(w-pl-pr)/(data.length-1)}
 function Y(v){return pt+(1-(v-min)/(max-min))*(h-pt-pb)}
 var pts=data.map(function(v,i){return [X(i),Y(v)]}),d=smoothPath(pts);
 var prev=data.map(function(v,i){return v*(0.86+((i*29)%9)/110)});
 var pd=smoothPath(prev.map(function(v,i){return [X(i),Y(v)]}));
 var last=pts[pts.length-1],grid='';
 [0.25,0.55,0.85].forEach(function(f){
   var y=pt+f*(h-pt-pb);
   grid+='<line class="ov-gridline" x1="'+pl+'" y1="'+y+'" x2="'+(w-pr)+'" y2="'+y+'"/>';
 });
 return '<svg class="ov-chart" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" role="img" aria-label="Revenue trend, last 30 days">'
 +'<defs><linearGradient id="ovHeroG" x1="0" y1="0" x2="0" y2="1">'
 +'<stop offset="0" stop-color="#0071e3" stop-opacity=".16"/>'
 +'<stop offset=".55" stop-color="#0071e3" stop-opacity=".06"/>'
 +'<stop offset="1" stop-color="#0071e3" stop-opacity="0"/></linearGradient></defs>'+grid
 +'<path d="'+d+' L'+last[0]+' '+(h-pb)+' L'+pts[0][0]+' '+(h-pb)+' Z" fill="url(#ovHeroG)"/>'
 +'<path d="'+pd+'" fill="none" stroke="#c9c9c9" stroke-width="1.5" stroke-dasharray="5 5" stroke-linecap="round"/>'
 +'<path d="'+d+'" fill="none" stroke="#0071e3" stroke-width="2.5" stroke-linecap="round"/>'
 +pts.map(function(p,i){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="11" fill="transparent"><title>'+labels[i]+': '+inr(data[i])+'</title></circle>'}).join('')
 +'<circle cx="'+last[0]+'" cy="'+last[1]+'" r="5" fill="#fff" stroke="#0071e3" stroke-width="3"/>'
 +labels.map(function(l,i){return '<text class="ov-axis" x="'+X(i)+'" y="'+(h-8)+'" text-anchor="'+(i===0?'start':i===labels.length-1?'end':'middle')+'">'+l+'</text>'}).join('')
 +'</svg>';
}
function ovBars(data,labels){
 var max=Math.max.apply(null,data);
 var cols=['#d7e3f0','#d7e3f0','#d7e3f0','#d7e3f0','#b9cfe6','#0071e3'];
 return '<div class="ov-bars">'+data.map(function(v,i){
   return '<div class="col" title="'+labels[i]+': '+inr(v)+'"><em>'+Math.round(v/1000)+'k</em>'
   +'<i style="height:'+Math.max(7,Math.round(v/max*72))+'%;background:'+cols[i%cols.length]+'"></i>'
   +'<span>'+labels[i]+'</span></div>';
 }).join('')+'</div>';
}
function ovDonut(parts,centre){
 var total=parts.reduce(function(a,x){return a+x.v},0)||1,r=52,c=2*Math.PI*r,off=0;
 var segs=parts.map(function(x){
   var len=x.v/total*c;
   var seg='<circle cx="66" cy="66" r="'+r+'" fill="none" stroke="'+x.c+'" stroke-width="17" stroke-linecap="round" stroke-dasharray="'+Math.max(0,len-3)+' '+(c-len+3)+'" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 66 66)"><title>'+x.label+': '+inr(x.v)+'</title></circle>';
   off+=len;return seg;
 }).join('');
 return '<div class="ov-donutwrap"><svg viewBox="0 0 132 132" role="img" aria-label="Revenue by channel">'
 +'<circle class="ov-track" cx="66" cy="66" r="'+r+'" fill="none" stroke-width="17"/>'+segs
 +'<text class="ov-ink" x="66" y="64" text-anchor="middle" font-size="15" font-weight="750">'+centre+'</text>'
 +'<text class="ov-mut" x="66" y="81" text-anchor="middle" font-size="10.5" font-weight="600">30 days</text></svg>'
 +'<div class="ov-legend">'+parts.map(function(x){
     return '<div><i style="background:'+x.c+'"></i><span>'+x.label+'</span><b>'+inr(x.v)+' <small>'+Math.round(x.v/total*100)+'%</small></b></div>';
   }).join('')+'</div></div>';
}
function ovHealth(){
 var inCount=S.staff.filter(function(x){return x.status==='in'}).length;
 var rows=[
  ['Profile',bizPct()],
  ['Payments',dueInvoice()?68:100],
  ['Autopay',S.autopay?100:55],
  ['Team',Math.round(inCount/Math.max(1,S.staff.length)*100)]
 ];
 var score=Math.round(bizPct()*0.25+(dueInvoice()?68:100)*0.3+(S.autopay?100:55)*0.15
  +(inCount/Math.max(1,S.staff.length)*100)*0.15+(S.plan==='package'?92:74)*0.15);
 return {score:score,rows:rows,
  label:score>=85?'Excellent':score>=70?'Good':score>=55?'Fair':'Needs attention'};
}
function ovRing(score){
 var r=48,c=2*Math.PI*r,on=score/100*c;
 return '<div class="ov-ring"><svg viewBox="0 0 118 118" role="img" aria-label="Business health score '+score+' of 100">'
 +''
 +'<circle class="ov-track" cx="59" cy="59" r="'+r+'" fill="none" stroke-width="11"/>'
 +'<circle cx="59" cy="59" r="'+r+'" fill="none" stroke="#12a150" stroke-width="11" stroke-linecap="round" stroke-dasharray="'+on+' '+(c-on)+'" transform="rotate(-90 59 59)"/>'
 +'<text class="ov-ink" x="59" y="60" text-anchor="middle" font-size="27" font-weight="780">'+score+'</text>'
 +'<text class="ov-mut" x="59" y="78" text-anchor="middle" font-size="10.5" font-weight="650">of 100</text></svg></div>';
}
function ovDetailHealth(){
 var hh=ovHealth(),due=dueInvoice();
 pageDetail('Business health',hh.label+' · '+hh.score+' of 100',
  ovRing(hh.score)
  +hh.rows.map(function(r){return kv(r[0],r[1]+'%')}).join('')
  +kv('Plan',planName())
  +kv('Amount due',due?inr(due.amt)+' · due '+due.due:'Nothing due')
  +kv('Next step',bizPct()<100?'Finish business details — address & hours':due?'Pay invoice '+due.id:'All key checks are green'),
  '<button class="btn ghost"'+actAttr('go','business',null,null,'closeSheet')+'>Business details</button>'
  +'<button class="btn"'+actAttr('go','invoices',null,null,'closeSheet')+'>Invoices</button>');
}
function ovDual(visitors,orders,labels){
 var w=520,h=150,pl=8,pr=10,pt=12,pb=28,bw=(w-pl-pr)/visitors.length;
 var vmax=Math.max.apply(null,visitors),omax=Math.max.apply(null,orders)*1.15;
 var bars=visitors.map(function(v,i){
   var bh=(v/vmax)*(h-pt-pb);
   return '<rect x="'+(pl+i*bw+7)+'" y="'+(h-pb-bh)+'" width="'+(bw-14)+'" height="'+bh+'" rx="6" fill="#dbe7f3"><title>'+labels[i]+': '+v.toLocaleString('en-IN')+' visitors</title></rect>';
 }).join('');
 var pts=orders.map(function(v,i){return [pl+i*bw+bw/2,h-pb-(v/omax)*(h-pt-pb)]});
 var last=pts[pts.length-1];
 return '<svg class="ov-mini" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" role="img" aria-label="Website visitors and orders this week">'
 +bars+'<path d="'+smoothPath(pts)+'" fill="none" stroke="#0071e3" stroke-width="2.5" stroke-linecap="round"/>'
 +pts.map(function(p,i){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="10" fill="transparent"><title>'+labels[i]+': '+orders[i]+' orders</title></circle>'}).join('')
 +'<circle cx="'+last[0]+'" cy="'+last[1]+'" r="4.5" fill="#fff" stroke="#0071e3" stroke-width="2.5"/>'
 +labels.map(function(l,i){return '<text class="ov-axis" x="'+(pl+i*bw+bw/2)+'" y="'+(h-8)+'" text-anchor="middle">'+l+'</text>'}).join('')
 +'</svg>';
}
function ovTop(n){
 var map={
  retail:[['Cotton shirts',86400,'214 sold'],['Denim jeans',72150,'168 sold'],['Sneakers',58900,'121 sold'],['Festive kurtas',47600,'96 sold']],
  salon:[['Haircut & styling',68400,'342 appointments'],['Balayage colour',52900,'118 appointments'],['Bridal package',47500,'19 packages'],['Keratin treatment',39800,'74 appointments']],
  dance:[['Monthly batches',72400,'286 students'],['Private sessions',38900,'64 sessions'],['Annual plan',34600,'41 students'],['Trial conversions',21800,'57 joined']],
  restaurant:[['Thali combos',98400,'1,240 orders'],['Biryani',87600,'964 orders'],['Coffee & bakery',54200,'1,510 orders'],['Family packs',49800,'286 orders']],
  grocery:[['Atta, rice & staples',88600,'1,420 bills'],['Dairy daily',64300,'2,180 bills'],['Snacks & drinks',52900,'1,760 bills'],['Home care',41700,'690 bills']],
  gym:[['Annual membership',76400,'58 members'],['Personal training',58900,'42 clients'],['Monthly plan',47600,'126 members'],['Trial packs',18400,'92 trials']],
  clinic:[['Consultations',68400,'412 visits'],['Lab tests',52900,'286 tests'],['Follow-ups',34700,'198 visits'],['Health packages',29800,'46 packages']]
 };
 return map[n.id]||map.retail;
}
function ovInitials(name){
 return name.split(' ').map(function(x){return x[0]}).join('').slice(0,2).toUpperCase();
}

/* ================= pages ================= */
var VIEWS={};

VIEWS.overview=function(){
 var due=dueInvoice(),inCount=S.staff.filter(function(x){return x.status==='in'}).length,n=niche();
 var pkg=S.plan==='package',rev=totalRev();
 var orders=n.bills+(pkg?S.siteOrders:0),avg=orders?rev/orders:0;
 var h=head('Overview','home',
   due?{label:'Pay invoice',short:'Pay',icon:'card',fn:'invoiceDetail:'+due.id}:(S.plan!=='package'?{label:'Upgrade to Package',short:'Upgrade',icon:'arrow',fn:'upgradeFlow'}:{label:'Manage plan',short:'Plan',icon:'card',fn:'go:plan'}),
   {label:'Export',icon:'download',fn:'exportRevenue'},
   [{label:'Invoices',icon:'receipt',fn:'go:invoices'}]);
 h+='<div class="bizbar"><span class="tile">'+ic(n.icon)+'</span>'
  +'<span class="grow"><b>'+esc(S.biz.name)+'</b><small>'+n.label+' · '+n.app+' · '+planName()+'</small></span>'
  +'<button class="btn ghost" data-act="openBizSwitcher">'+ic('building','sm')+'Switch business</button></div>';
 h+='<div class="ov"><div class="ov-row">';

 /* hero revenue */
 var HS=liveSeg(8),heroVals=HS?HS.vals:[.105,.118,.112,.126,.121,.138,.134,.146].map(function(f){return Math.round(rev*f)}),
  heroLabels=HS?HS.labels:['19 Nov','23 Nov','27 Nov','1 Dec','5 Dec','9 Dec','13 Dec','18 Dec'],
  hdelta=window.LIVE?liveDelta(window.LIVE.total,window.LIVE.prev):'▲ 12.4%';
 h+='<button class="ov-card ov-hero" data-act="detailRevenue" aria-label="Revenue '+inr(rev)+' in 30 days. Tap for detail">'
  +ovHead('chart','Revenue · 30 days','Revenue')
  +'<span class="ov-valrow"><span class="ov-big">'+inr(rev)+'</span><span class="ov-delta">'+hdelta+'</span></span>'
  +'<span class="ov-sub">'+(pkg?n.app+' + website · net of refunds':n.app+' · net of refunds')+'</span>'
  +ovHeroChart(heroVals,heroLabels)
 +'<span class="ov-stats">'
  +'<span><span>Today</span><b>'+inr(window.LIVE?window.LIVE.today:rev/30*1.12)+'</b></span>'
  +'<span><span>Average / day</span><b>'+inr(rev/30)+'</b></span>'
  +'<span><span>'+(n.unit==='bills'?'Bills':n.unit)+' · 30 days</span><b>'+orders.toLocaleString('en-IN')+'</b></span>'
  +'<span><span>Average value</span><b>'+inr(avg)+'</b></span>'
  +'</span></button>';

 /* plan & payment status */
 h+='<section class="ov-card ov-plan" aria-label="Plan and payment status">'
  +ovHead('wallet','Plan & payment','Plans','go:plan')
  +'<div class="ov-valrow">'+pill(planName(),'black')
  +pill(due?'Payment due':'Active',due?'amber':'green')+'</div>'
  +'<div class="ov-big" style="margin-top:10px">'+(due?inr(due.amt):'All clear')+'</div>'
  +'<div class="ov-sub">'+(due?('Invoice '+due.id+' · due '+due.due+'') :('Next invoice '+S.shareNext))+'</div>'
  +'<div class="ov-rows" style="margin-top:8px">'
  +'<div class="ov-kv"><span>Razorpay Autopay</span><b>'+(S.autopay?'Active':'Off')+'</b></div>'
  +(pkg?'<div class="ov-kv"><span>Revenue share</span><b>'+S.sharePct+'% · every '+S.shareDays+' days</b></div>'
        +'<div class="ov-kv"><span>Estimated share</span><b>'+inr(shareEstimate())+'</b></div>'
       :'<div class="ov-kv"><span>Software plan</span><b>'+S.softwareTier+' · yearly</b></div>'
        +'<div class="ov-kv"><span>Renews</span><b>'+S.renews+'</b></div>')
  +'<div class="ov-kv"><span>Access</span><b>'+(S.paused?'Locked':'Active')+'</b></div></div>'
  +(pkg?'<div class="ov-sub" style="margin-top:10px">Share period · day 29 of '+S.shareDays+'</div>'
        +'<div class="ov-progress"><i class="'+(due?'amber':'green')+'" style="width:'+Math.min(100,Math.round(29/S.shareDays*100))+'%"></i></div>':'')
  +'<div class="ov-btnrow">'
  +(due?'<button class="btn green"'+actAttr('invoiceDetail',due.id)+'>'+ic('card','sm')+'Pay '+inr(due.amt)+'</button>'
       :'<button class="btn" data-act="go" data-arg="plan">'+ic('card','sm')+'Manage plan</button>')
  +'<button class="btn ghost" data-act="go" data-arg="autopay">Autopay</button></div></section>';

 /* four light metric cards */
 h+='</div><div class="metrics ov-metrics">'
  +metric('Customers',S.custTotal.toLocaleString('en-IN'),S.custNew+' new this month',pkg?'go:crm':'go:apps',true)
  +metric('New customers',String(S.custNew),'Last 30 days',pkg?'go:crm':'go:apps',true)
  +metric('Repeat customers',S.custRepeat,'Of all customers',pkg?'go:crm':'go:apps',true)
  +metric('Google rating',S.rating+' ★',S.reviewsCount.toLocaleString('en-IN')+' reviews',pkg?'go:reviews':'upgradeFlow',true)
  +'</div><div class="ov-row">';

 /* sales bars */
 var weekBase=rev/30*7;
 var weeks=(window.LIVE&&window.LIVE.weeks)?window.LIVE.weeks.slice().reverse().map(Math.round):[.92,1,.9,1.06,1.16,1.28].map(function(f){return Math.round(weekBase*f)});
 var wdelta=(window.LIVE&&weeks.length>1)?liveDelta(weeks[weeks.length-1],weeks[weeks.length-2]):'▲ 10.3%';
 h+='<button class="ov-card ov-sales" data-act="go" data-arg="revenue" aria-label="Sales by week. Tap for revenue">'
  +ovHead('chart','Sales by week','Revenue')
  +'<span class="ov-valrow"><span class="ov-big2">'+inr(weeks[weeks.length-1])+'</span><span class="ov-delta">'+wdelta+'</span></span>'
  +'<span class="ov-sub">This week · last 6 weeks</span>'
  +ovBars(weeks,['W1','W2','W3','W4','W5','Now'])+'</button>';

 /* channel donut */
 var crmRev=pkg?Math.min(68400,Math.round(n.rev*0.16)):0;
 var softRev=n.rev-crmRev,webRev=pkg?siteRev():0;
 h+='<button class="ov-card ov-donut" data-act="detailRevenue" aria-label="Revenue by channel. Tap for detail">'
  +ovHead('target','Revenue by channel','Detail')
  +ovDonut([
     {label:n.app,v:softRev,c:'#0071e3'},
     {label:'Website',v:webRev,c:'#8fb8dd'},
     {label:'CRM repeat',v:crmRev,c:'#d4d4d4'}
    ].filter(function(x){return x.v>0}),inr(rev))
  +(pkg?'':'<span class="ov-foot"><span>Website & CRM</span><b>Website plan</b></span>')
  +'</button>';

 h+='</div><div class="ov-row">';

 /* business health */
 var hh=ovHealth();
 h+='<button class="ov-card ov-health" data-act="ovDetailHealth" aria-label="Business health '+hh.score+' of 100, '+hh.label+'. Tap for detail">'
  +ovHead('heart','Business health','Detail')
  +ovRing(hh.score)
  +'<span style="text-align:center"><b style="font-size:14px">'+hh.label+'</b>'
  +'<span class="ov-sub" style="display:block">'+(bizPct()<100?'Finish business details':due?'Pay invoice '+due.id:'Key checks are green')+'</span></span>'
  +'<span class="ov-healthrows">'+hh.rows.slice(0,3).map(function(r){
      return '<div><span>'+r[0]+'</span><span class="ov-progress"><i class="'+(r[1]>=85?'green':r[1]>=65?'':'amber')+'" style="width:'+r[1]+'%"></i></span><b>'+r[1]+'%</b></div>';
    }).join('')+'</span></button>';

 /* website visitors & orders */
 h+='<section class="ov-card ov-web" aria-label="Website visitors and orders">'
  +ovHead('globe','Website',pkg?'Website':'Upgrade',pkg?'go:website':'upgradeFlow');
 if(pkg){
  h+='<div class="ov-valrow"><span class="ov-big2">'+S.siteVisitors.toLocaleString('en-IN')+'</span><span class="ov-delta">▲ 12%</span></div>'
   +'<div class="ov-sub">Visitors · '+S.siteOrders.toLocaleString('en-IN')+' orders · '+S.domain+'</div>'
   +ovDual([2100,2380,2240,2610,2490,2980,3120],[24,27,25,31,29,38,42],
       ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])
   +'<div class="ov-legendline"><span><i style="background:#dbe7f3"></i>Visitors</span>'
   +'<span><i style="background:#0071e3"></i>Orders</span>'
   +'<span style="margin-left:auto"><b style="color:var(--ink)">'+inr(siteRev())+'</b> online</span></div>';
 }else{
  h+='<div class="ov-locked"><span class="tile">'+ic('globe','lg')+'</span>'
   +'<b>Website is off</b><span>Theme, domain, online orders & builder come with the Website + CRM plan.</span>'
   +'<button class="btn" data-act="upgradeFlow">Upgrade</button></div>';
 }
 h+='</section>';

 /* WhatsApp usage */
 var waTotal=S.waUtility+S.waPromo;
 var waCost=Math.round(S.waUtility*0.35+S.waPromo*0.85);
 h+='<section class="ov-card ov-wa" aria-label="WhatsApp usage">'
  +ovHead('message','WhatsApp usage',pkg?'WhatsApp':'Upgrade',pkg?'go:whatsapp':'upgradeFlow');
 if(pkg){
  h+='<div class="ov-valrow"><span class="ov-big2">'+waTotal.toLocaleString('en-IN')+'</span>'
   +'<span class="ov-delta">98.6% delivered</span></div>'
   +'<div class="ov-sub">Messages · 30 days · wallet '+inr(S.waWallet)+'</div>'
   +'<div class="ov-stack"><i style="width:'+Math.round(S.waUtility/Math.max(1,waTotal)*100)+'%;background:#12a150"></i>'
   +'<i style="width:'+Math.round(S.waPromo/Math.max(1,waTotal)*100)+'%;background:#d4d4d4"></i></div>'
   +'<div class="ov-rows">'
   +'<div class="ov-kv"><span>Utility · ₹0.35</span><b>'+S.waUtility.toLocaleString('en-IN')+' messages</b></div>'
   +'<div class="ov-kv"><span>Promotional · ₹0.85</span><b>'+S.waPromo.toLocaleString('en-IN')+' messages</b></div>'
   +'<div class="ov-kv"><span>Message cost</span><b>'+inr(waCost)+'</b></div></div>';
 }else{
  h+='<div class="ov-locked"><span class="tile">'+ic('message','lg')+'</span>'
   +'<b>WhatsApp automation is off</b><span>Bills, reminders, campaigns & message billing come with the Website + CRM plan.</span>'
   +'<button class="btn" data-act="upgradeFlow">Upgrade</button></div>';
 }
 h+='</section>';

 h+='</div><div class="ov-row">';

 /* team attendance today */
 h+='<section class="ov-card ov-team" aria-label="Team attendance today">'
  +ovHead('users','Team today','Attendance','go:clockin')
  +'<div class="ov-valrow"><span class="ov-big2">'+inCount+' of '+S.staff.length+' in</span>'
  +pill(inCount?'First in 9:58 AM':'Nobody in yet',inCount?'green':'amber')+'</div>'
  +'<div class="ov-progress"><i class="green" style="width:'+Math.round(inCount/Math.max(1,S.staff.length)*100)+'%"></i></div>'
  +'<div>'+S.staff.map(function(x){
      return '<div class="ov-teamrow"><span class="ov-ava">'+ovInitials(x.name)+'</span>'
      +'<span class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+(x.status==='in'?' · since '+x.since:'')+'</small></span>'
      +pill(x.status==='in'?'In':'Out',x.status==='in'?'green':'grey')+'</div>';
    }).join('')+'</div></section>';

 /* quick actions */
 var actions=[
  ['users','Add team','addStaff'],
  ['mega','Campaign',pkg?'campaignForm':'upgradeFlow'],
  ['message','Recharge',pkg?'waRecharge':'upgradeFlow'],
  ['globe','Publish',pkg?'publishSite':'upgradeFlow'],
  ['layout','Builder',pkg?'go:builder':'upgradeFlow'],
  ['building','Business','go:business'],
  ['download','Export','exportRevenue'],
  ['spark','Ask AI','openAsk']
 ];
 h+='<section class="ov-card ov-quick" aria-label="Quick actions">'
  +ovHead('grid','Quick actions')
  +'<div class="ov-actions">'+actions.map(function(a){
      return '<button class="ov-action"'+fnAttr(a[2])+' aria-label="'+a[1]+'">'
      +'<span class="tile">'+ic(a[0],'lg')+'</span><span>'+a[1]+'</span></button>';
    }).join('')+'</div></section>';

 h+='</div><div class="ov-row">';

 /* milestones */
 var miles=[
  [true,'Account created','Personal details saved','go:profile'],
  [bizPct()===100,'Business details',bizPct()+'% complete'+(bizPct()<100?' · address & hours left':''),'go:business'],
  [true,'Business niche selected',n.label+' · '+n.app,'go:plan'],
  [true,'Plan selected',planName(),'go:plan'],
  [S.autopay,'Autopay set up',S.autopay?'Razorpay mandate active':'Set up to avoid lock','go:autopay'],
  [pkg&&S.domainConnected,'Website domain',pkg?('Connected · '+S.domain):'Included in Website + CRM plan',pkg?'go:website':'upgradeFlow'],
  [S.staff.length>1,'Team added',S.staff.length+' members with roles & access','go:staff']
 ];
 var doneN=miles.filter(function(m){return m[0]}).length;
 h+='<section class="ov-card ov-mile" aria-label="Profile milestones">'
  +ovHead('check','Milestones',doneN+' of '+miles.length,'go:business')
  +'<div class="ov-progress" style="margin-top:0"><i class="green" style="width:'+Math.round(doneN/miles.length*100)+'%"></i></div>'
  +miles.map(function(m){return milestone(m[0],m[1],m[2],m[3])}).join('')
  +'</section>';

 /* recent activity timeline */
 var acts=[
  ['#b5b5b5','Invoice AUZ-1042 created','Revenue share · due 21 Dec','invoiceDetail:AUZ-1042'],
  ['#12a150','Invoice sent on WhatsApp','Delivered · today 10:02 AM',pkg?'go:whatsapp':'go:autopay'],
  ['#0071e3','Priya Sharma clocked in','Manager · 9:58 AM','go:clockin']
 ];
 if(pkg){
  acts.push(['#0071e3','12 new Google reviews','4.8 average this week','go:reviews']);
  acts.push(['#12a150','Website order received',S.domain+' · '+S.siteOrders.toLocaleString('en-IN')+' orders in 30 days','go:website']);
 }else{
  acts.push(['#8e8e93','Website, CRM & Reviews are off','Included in the Website + CRM plan','upgradeFlow']);
  acts.push(['#0071e3',n.app+' is active',n.usage,'go:apps']);
 }
 h+='<section class="ov-card ov-activity" aria-label="Recent activity">'
  +ovHead('clock','Recent activity','All','go:settings')
  +'<div class="ov-timeline">'+acts.map(function(a){
      return '<button class="ov-tl"'+fnAttr(a[3])+'><i style="background:'+a[0]+'"></i>'
      +'<span class="grow"><b>'+a[1]+'</b><small>'+a[2]+'</small></span></button>';
    }).join('')+'</div>'
  +'<div class="ov-foot"><span>Business monitor</span><b>'+n.app+' active</b></div></section>';

 /* top products / services */
 var top=ovTop(n),topMax=top[0][1];
 var topCols=['#0071e3','#5b9bd5','#a8c8ec','#d4d4d4'];
 h+='<section class="ov-card ov-top" aria-label="Top products and services">'
  +ovHead(n.icon,'Top sellers','Software','go:apps')
  +top.map(function(t,i){
      return '<button class="ov-toprow" data-act="go" data-arg="apps" aria-label="'+t[0]+', '+inr(t[1])+'">'
      +'<span class="tr"><span class="ov-rank">'+(i+1)+'</span>'
      +'<span class="grow"><b>'+t[0]+'</b><small>'+t[2]+'</small></span>'
      +'<span class="amt">'+inr(t[1])+'</span></span>'
      +'<span class="ov-progress"><i style="width:'+Math.round(t[1]/topMax*100)+'%;background:'+topCols[i]+'"></i></span></button>';
    }).join('')
  +'<div class="ov-foot"><span>Top 4 · 30 days</span><b>'+inr(top.reduce(function(a,t){return a+t[1]},0))+'</b></div></section>';

 /* alerts */
 var alerts=[];
 if(due)alerts.push(['alert','Invoice '+due.id+' due',inr(due.amt)+' · due '+due.due,pill('Due','amber'),'invoiceDetail:'+due.id]);
 if(bizPct()<100)alerts.push(['building','Business details incomplete','Address & hours left',pill(bizPct()+'%','amber'),'go:business']);
 if(!S.autopay)alerts.push(['refresh','Autopay is off','Set up to avoid access lock',pill('Set up','amber'),'go:autopay']);
 if(pkg){
  alerts.push(['target','26 follow-ups due','CRM customers waiting',pill('CRM','blue'),'go:crm']);
  var unread=(typeof B!=='undefined')?B.enquiries.filter(function(e){return !e.read&&!e.archived}).length:0;
  if(unread)alerts.push(['mail',unread+' unread enquiries','Website inbox',pill('New','blue'),'go:enquiries']);
 }else{
  alerts.push(['lock','Website & CRM are off','Included in the Website + CRM plan',pill('Upgrade','black'),'upgradeFlow']);
 }
 alerts.push(['users',inCount+' of '+S.staff.length+' team in','Attendance today',pill('Team','grey'),'go:clockin']);
 h+='<section class="ov-card ov-alerts" aria-label="Alerts">'
  +ovHead('bell','Alerts','All','go:settings')
  +alerts.slice(0,4).map(function(a){
      return '<button class="ov-alert"'+fnAttr(a[4])+'><span class="tile">'+ic(a[0])+'</span>'
      +'<span class="grow"><b>'+a[1]+'</b><small>'+a[2]+'</small></span>'+a[3]+'</button>';
    }).join('')
  +'<div class="ov-foot"><span>Access locks</span><b>Day 3 late</b></div></section>';

 h+='</div></div>';
 return h;
};

function detailPlan(){
 pageDetail('Your plan',planSub(),
  kv('Plan type',S.plan==='package'?'Website + CRM (website + software + CRM + reviews)':'Software only')
  +kv('Business',esc(S.biz.name))
  +kv('Business niche',niche().label+' · '+niche().app)
  +kv('Billing',S.plan==='package'?(S.sharePct+'% of revenue, every '+S.shareDays+' days'):'Fixed yearly price')
  +kv('Status','<span style="color:var(--green)">Active</span>')
  +kv('Autopay (Razorpay)',S.autopay?'Mandate active':'Not set up'),
  '<button class="btn ghost"'+actAttr('go','invoices',null,null,'closeSheet')+'>Invoices</button><button class="btn"'+actAttr('go','plan',null,null,'closeSheet')+'>Manage plan</button>');
}

VIEWS.plan=function(){
 var due=dueInvoice(),n=niche();
 var h=head('Plans','card',
   S.plan==='package'?{label:'Manage share',short:'Share',icon:'percent',fn:'go:package'}:{label:'Upgrade to Package',short:'Upgrade',icon:'arrow',fn:'upgradeFlow'},
   {label:'Sample prices',icon:'edit',fn:'editPrices'},
   [{label:'Invoices',icon:'receipt',fn:'go:invoices'}]);
 h+=metrics([
   metric('Your plan',S.plan==='package'?'Website + CRM':'Software only',planSub(),'detailPlan'),
   metric('Amount due',due?inr(due.amt):'₹0',due?('Due '+due.due):'All clear','go:invoices'),
   metric('Autopay',S.autopay?'Active':'Off','Razorpay mandate','go:autopay'),
   metric('Revenue · 30 days',inr(totalRev()),'Net · counted once','go:revenue',true)
 ]);
 saveTenant();
 h+=secHead('Your businesses','Add business','addBusinessForm');
 h+=BUSINESSES.map(bizRowHTML).join('');
 h+='<div class="note">'+ic('building')+'<span>Plans below are for <b>'+esc(S.biz.name)+'</b> only. Every business has its own niche, app, subscription, invoices, Autopay and revenue share — switching never mixes them.</span></div>';
 h+=combinedHTML();
 h+=secHead('Niche for '+esc(S.biz.name),'Software','go:apps');
 h+=nichePicker();
 h+='<div class="note">'+ic(n.icon)+'<span><b>'+n.app+'</b> is wired to your account for '+n.label.toLowerCase()+' — '+n.feats.toLowerCase()+'. Website, CRM and team stay connected to the same data.</span></div>';
 h+=secHead('Choose how you pay');
 h+='<div class="grid g2">'
  +'<div class="panel'+(S.plan==='software'?' cur':'')+'"><div style="display:flex;justify-content:space-between;align-items:center"><h3>Software only</h3>'+(S.plan==='software'?pill('Current plan','black'):pill('Fixed yearly','grey'))+'</div>'
  +'<div class="price">'+inr(TIERS[1].price)+' <small>/ year onwards · sample</small></div>'
  +'<ul class="feat"><li>'+ic('check','sm')+n.app+' for '+n.label.toLowerCase()+'</li><li>'+ic('check','sm')+'Team, roles, documents &amp; attendance</li><li class="no">'+ic('x','sm')+'No website or CRM</li></ul>'
  +(S.plan==='software'?'<button class="btn ghost" disabled>Current plan</button>':'<button class="btn ghost" data-act="switchToSoftware">Switch to Software only</button>')+'</div>'
  +'<div class="panel'+(S.plan==='package'?' cur':'')+'"><div style="display:flex;justify-content:space-between;align-items:center"><h3>Website + CRM</h3>'+(S.plan==='package'?pill('Current plan','black'):pill('Revenue share','blue'))+'</div>'
  +'<div class="price"><span data-share-pct>'+S.sharePct+'%</span> <small>of revenue · every <span data-share-days2>'+S.shareDays+'</span> days</small></div>'
  +'<ul class="feat"><li>'+ic('check','sm')+'Everything in Software only</li><li>'+ic('check','sm')+'Website, theme library, domain &amp; builder</li><li>'+ic('check','sm')+'Complete CRM, WhatsApp automation &amp; reviews</li></ul>'
  +(S.plan==='package'?'<button class="btn ghost" data-act="go" data-arg="package">Manage revenue share</button>':'<button class="btn" data-act="upgradeFlow">Upgrade to Website + CRM</button>')+'</div></div>';
 h+=secHead('Revenue share');
 h+=lrow('percent',S.plan==='package'?('Your share · '+S.sharePct+'% every '+S.shareDays+' days'):'Website + CRM revenue share',
   'You set 0.25%–7% and 7–60 days · estimated '+inr(shareEstimate())+' per period',
   pill(S.plan==='package'?(S.shareLocked?'Locked':'Editable'):'Website plan',S.plan==='package'?'blue':'black'),
   S.plan==='package'?'go:package':'upgradeFlow');
 h+=secHead('Software-only yearly plans');
 h+='<div class="grid g3">'+TIERS.map(function(t){
    var cur=S.plan==='software'&&S.softwareTier===t.name;
    return '<div class="panel'+(cur?' cur':'')+'"><div style="display:flex;justify-content:space-between;align-items:center"><h3>'+t.name+'</h3>'+(cur?pill('Current','black'):pill('Sample','grey'))+'</div>'
    +'<div class="price">'+inr(t.price)+' <small>/ year</small></div>'
    +'<ul class="feat">'+t.feat.map(function(f){return '<li>'+ic('check','sm')+f+'</li>'}).join('')
    +t.no.map(function(f){return '<li class="no">'+ic('x','sm')+f+'</li>'}).join('')+'</ul>'
    +'<button class="btn'+(cur?' ghost':'')+'" '+(cur?'disabled':actAttr('chooseTier',t.name))+'>'+(cur?'Current plan':'Choose '+t.name)+'</button></div>';
  }).join('')+'</div>';
 h+=secHead('Billing, dues & access','Invoices','go:invoices');
 h+=lrow('receipt',due?('Due now · '+inr(due.amt)):'No dues',due?('Invoice '+due.id+' | due '+due.due):'All invoices paid',pill(due?'Due':'Paid',due?'amber':'green'),'go:invoices')
  +lrow('refresh','Razorpay Autopay','Fixed yearly & add-on amounts',pill(S.autopay?'Active':'Set up',S.autopay?'green':'amber'),'go:autopay')
  +lrow('link','Pay link for revenue share','Share amount changes, so each invoice has its own link',pill('Per invoice','grey'),'go:invoices')
  +lrow('pause','3 days late = fully locked','Owner & team locked until paid · data kept',pill('Policy','grey'),'go:autopay');
 return h;
};
function chooseTier(name){
 if(S.plan==='package'){upgradeFlow(name);return}
 S.softwareTier=name;renderAll();toast(name+' selected — prorated difference applies at renewal (sample)');
}
function switchToSoftware(){
 detail('Switch to Software only?','Website, CRM and Reviews turn off at the end of this period.',
  kv('New plan','Software only · '+S.softwareTier)+kv('Price (sample)',inr(TIERS.filter(function(t){return t.name===S.softwareTier})[0].price)+' / year')
  +kv('Website / CRM / Reviews','Hidden after switch')+kv('Your data','Kept — returns if you upgrade again'),
  '<button class="btn ghost" data-act="closeSheet">Keep Package</button><button class="btn"'+actAttr('setPlan','software',null,null,'closeSheet')+'>Switch plan</button>');
}
function upgradeFlow(){
 var tier=TIERS.filter(function(t){return t.name===S.softwareTier})[0];
 var daysLeft=212,credit=Math.round(tier.price*daysLeft/365);
 detail('Upgrade to Website + CRM','Website + '+niche().app+' + complete CRM + reviews, paid as revenue share.',
  kv('You pay',S.sharePct+'% of revenue every '+S.shareDays+' days — set by you (0.25%–7%)')
  +kv('Unused software time',daysLeft+' days of '+S.softwareTier)
  +kv('Credit applied','− '+inr(credit)+' against first share invoices')
  +kv('Website / CRM / Reviews','Turn on immediately')
  +kv('First share invoice','After your first chosen period ends'),
  '<button class="btn ghost" data-act="closeSheet">Not now</button><button class="btn" data-act="upgradeNow">Upgrade now</button>');
}
function editPrices(){
 openSheet(sheetHead('Sample prices','Placeholders — final prices set later.')
  +TIERS.map(function(t,i){return '<div class="field"><label for="price'+i+'">'+t.name+' — ₹ per year</label><input id="price'+i+'" type="number" inputmode="numeric" value="'+t.price+'"></div>'}).join('')
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="savePrices">Save</button></div>');
}
function savePrices(){
 TIERS.forEach(function(t,i){var v=parseInt($('price'+i).value,10);if(v>0)t.price=v});
 closeSheet();renderAll();toast('Sample prices updated in this preview');
}

VIEWS.package=function(){
 var est=Math.round(totalRev()/30*S.shareDays*S.sharePct/100);
 var h=head('Revenue share','percent',
   S.shareLocked?{label:'View invoice',short:'Invoice',icon:'receipt',fn:'go:invoices'}:{label:'Save & lock',short:'Save',icon:'check',fn:'lockShare'},
   {label:'Revenue',icon:'chart',fn:'go:revenue'},
   [{label:'How share is counted',icon:'info',fn:'detailShare'}]);
 h+=metrics([
   metric('Revenue',inr(totalRev()),'19 Nov – 18 Dec · net','go:revenue',true),
   metric('Your share',S.sharePct+'%','Every '+S.shareDays+' days','detailShare'),
   metric('Estimated share',inr(est),'At period end','go:invoices',true),
   metric('Settings',S.shareLocked?'Locked':'Editable',S.shareLocked?('Unlocks '+S.shareNext):'Save to lock','go:package')
 ]);
 h+=secHead('Share settings');
 h+='<div class="split"><div>'
  +'<div class="range-head"><span>Pay every</span><b>'+S.shareDays+' days</b></div>'
  +'<input type="range" min="7" max="60" step="1" value="'+S.shareDays+'" '+(S.shareLocked?'disabled':'')+' data-input="shareDays" aria-label="Days per period, up to 60">'
  +'<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:600"><span>7 days</span><span>max 60 days</span></div>'
  +'<div class="range-head" style="margin-top:14px"><span>Revenue share</span><b>'+S.sharePct+'%</b></div>'
  +'<input type="range" min="0.25" max="7" step="0.25" value="'+S.sharePct+'" '+(S.shareLocked?'disabled':'')+' data-input="sharePct" aria-label="Revenue share percentage, 0.25 to 7 percent">'
  +'<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:600"><span>0.25%</span><span>7%</span></div>'
  +'<p style="margin:14px 0 0;color:var(--ink2)">At the current pace ('+inr(totalRev()/30)+' / day), '+S.sharePct+'% every '+S.shareDays+' days ≈ <b>'+inr(est)+'</b> per invoice.</p>'
  +'<p style="margin:10px 0 0">'+pill(S.shareLocked?'Locked · unlocks '+S.shareNext:'Unsaved changes',S.shareLocked?'amber':'blue')+'</p>'
  +'</div><div>'
  +progressRing(Math.min(100,Math.round(29/S.shareDays*100)),'29','<b style="font-size:13.5px">19 Nov – 18 Dec 2026</b><div style="color:var(--mut);font-size:12px">Day 29 of '+S.shareDays+'</div>')
  +kv('Estimated share',inr(est))+kv('Invoice','Pay link + WhatsApp')
  +'</div></div>';
 h+=secHead('Included');
 h+=lrow('globe','Website','Store, orders, payments',pill('On','green'),'go:website')
  +lrow(niche().icon,niche().app+' software',niche().feats,pill('On','green'),'go:apps')
  +lrow('target','CRM','Follow-ups, repeat sales',pill('On','green'),'go:crm')
  +lrow('star','Reviews','After billing',pill('On','green'),'go:reviews');
 return h;
};
function detailShare(){
 pageDetail('How your share is counted','',
  kv('Revenue counted','Net sales — cancelled bills &amp; refunds removed')
  +kv('Each sale','Counted once, matched by bill ID')
  +kv('Your setting',S.sharePct+'% every '+S.shareDays+' days')
  +kv('Invoice','Pay link + WhatsApp message each period')
  +kv('Late by 3 days','Access fully locked until paid'),
  '<button class="btn" data-act="closeSheet">Done</button>');
}
function lockShare(){S.shareLocked=true;renderAll();toast('Share settings locked until next payment')}

VIEWS.invoices=function(){
 var due=dueInvoice();
 var h=head('Invoices','receipt',
   due?{label:'Pay '+inr(due.amt),short:'Pay',icon:'card',fn:'invoiceDetail:'+due.id}:{label:'Export',icon:'download',fn:'exportInvoices'},
   {label:'Export',icon:'download',fn:'exportInvoices'},
   S.plan==='package'?[{label:'Revenue share',icon:'percent',fn:'go:package'}]:[]);
 if(!due)h=head('Invoices','receipt',{label:'Export',icon:'download',fn:'exportInvoices'},null,
   S.plan==='package'?[{label:'Revenue share',icon:'percent',fn:'go:package'}]:[]);
 h+=summary(due?'Due now':'All clear',due?inr(due.amt):'₹0',
   due?('Due '+due.due+(S.plan==='package'?' · next '+S.shareNext:' · renews '+S.renews)):(S.plan==='package'?'Next invoice '+S.shareNext:'Renews '+S.renews),
   S.plan==='package'?'go:package':'');
 h+=secHead('All invoices');
 h+=toolbar('Search and filter',['All','Due','Paid']);
 h+='<div>'+S.invoices.map(function(i){
     return '<button class="lrow"'+actAttr('invoiceDetail',i.id)+' aria-label="Invoice '+i.id+', '+inr(i.amt)+', '+i.status+'">'
      +'<span class="grow"><b>'+i.id+'</b><span class="meta1">'+i.kind+' | due '+i.due+'</span></span>'
      +'<span class="end"><span class="amt">'+inr(i.amt)+'</span>'
      +pill(i.status==='paid'?'Paid':'Due',i.status==='paid'?'green':'amber')+'</span></button>';
   }).join('')+'</div>';
 h+=secHead('Add-ons & cart','Browse add-ons','browseAddons');
 h+=VIEWS.cart();
 head('Invoices','receipt',
   due?{label:'Pay '+inr(due.amt),short:'Pay',icon:'card',fn:'invoiceDetail:'+due.id}:{label:'Export',icon:'download',fn:'exportInvoices'},
   {label:'Export',icon:'download',fn:'exportInvoices'},
   S.plan==='package'?[{label:'Revenue share',icon:'percent',fn:'go:package'}]:[]);
 return h;
};
function exportInvoices(){
 var csv='invoice,kind,period,amount,due,status\n'+S.invoices.map(function(i){return [i.id,i.kind,'"'+i.period+'"',i.amt,i.due,i.status].join(',')}).join('\n');
 download(csv,'auzslab-invoices-sample.csv','text/csv');
 toast('Invoices CSV downloaded (sample)');
}
function invoiceDetail(id){
 var i=S.invoices.filter(function(x){return x.id===id})[0];
 if(!i){toast('Invoice not found');return}
 var paid=i.status==='paid';
 var base=Math.round(i.amt/1.18),gst=i.amt-base,cgst=Math.round(gst/2),sgst=gst-cgst;
 var lines=i.rev
  ?[['Revenue counted · '+i.period,inr(i.rev)],
    ['Revenue share · '+i.pct+'%',inr(i.amt)],
    ['Website + CRM + '+niche().app+' included','—']]
  :[[i.period+' · '+i.kind,inr(i.amt)],
    ['Software, team & support included','—']];
 var body='<div class="paytotal"><div class="ptl"><span class="a">'+esc(i.kind)+'</span>'
  +'<span class="b">'+(paid?'Paid · receipt on WhatsApp':'Due '+i.due+'')+'</span></div>'
  +'<div class="ptamt">'+inr(i.amt)+'</div></div>'
  +secHead('Billed to')
  +kv('Business',esc(S.biz.name)+' · '+niche().label)
  +kv('Owner',esc(S.owner.name)+' · '+esc(S.owner.phone||''))
  +kv('GSTIN',esc(S.biz.gstin||'Not added'))
  +kv('Address',esc([S.biz.address,S.biz.city,S.biz.pin].filter(Boolean).join(', ')||'—'))
  +secHead('Billed by')
  +kv('AUZslab','Software & website services · GST invoice')
  +kv('Invoice number',i.id)+kv('Period',esc(i.period))
  +secHead('Amount breakdown')
  +lines.map(function(l){return kv(esc(l[0]),l[1])}).join('')
  +kv('Subtotal (excl. GST)',inr(base))
  +kv('CGST · 9%',inr(cgst))+kv('SGST · 9%',inr(sgst))
  +kv('GST total · 18%',inr(gst))
  +kv('Total payable','<b style="font-size:15px">'+inr(i.amt)+'</b>')
  +secHead('Payment')
  +kv('Due date',i.due)
  +kv('Status',paid?'<span style="color:var(--green)">Paid</span>':'<span style="color:var(--amber)">Due</span>')
  +kv('Method',paid?'UPI · pay link':'Pay link · UPI / card / netbanking')
  +kv('Autopay',S.autopay?'Razorpay mandate active (fixed amounts)':'Off — pay by link')
  +kv('Late policy','Reminders day 1–2 · access locks day 3 late · data kept')
  +secHead('History')
  +dTable(['When','Event','Channel','Status'],[
    ['18 Dec 2026','Invoice created','Dashboard',pill('Created','grey')],
    ['18 Dec 2026','Invoice + pay link sent','WhatsApp',pill('Delivered','green')],
    ['19 Dec 2026','Pay link opened','Owner phone',pill('Seen','blue')],
    paid?['20 Dec 2026','Payment received · UPI','Razorpay',pill('Paid','green')]
        :['20 Dec 2026','Reminder scheduled','WhatsApp',pill('Scheduled','amber')],
    paid?['20 Dec 2026','Receipt + GST invoice sent','WhatsApp + email',pill('Delivered','green')]
        :['21 Dec 2026','Due date','—',pill('Due','amber')]])
  +secHead('WhatsApp')
  +kv('Delivery',paid?'Receipt delivered · read':'Invoice delivered · reminder scheduled')
  +kv('Sent to',esc(S.owner.phone||'Owner WhatsApp'))
  +(paid?'':'<div class="field" style="margin-top:14px"><label for="paylink">Pay link</label><input id="paylink" readonly value="pay.auzslab.in/'+i.id.toLowerCase()+'" data-act="selectThis"></div>')
  +'<div class="bld-row" style="margin-top:14px">'
  +'<button class="btn sm ghost"'+actAttr('downloadInvoice',i.id)+'>'+ic('download','sm')+'Download invoice</button>'
  +'<button class="btn sm ghost"'+actAttr('toast',(paid?'Receipt':'Invoice')+' resent on WhatsApp (sample)')+'>'+ic('message','sm')+'Resend on WhatsApp</button>'
  +'<button class="btn sm ghost"'+actAttr('toast','Invoice emailed to '+(S.owner.email||'owner')+' (sample)')+'>'+ic('mail','sm')+'Email invoice</button></div>';
 openPage('Invoice '+i.id,esc(S.biz.name),body,
  paid
   ?'<div class="pagefootrow"><button class="btn ghost"'+actAttr('downloadInvoice',i.id)+'>'+ic('download','sm')+'Receipt</button><button class="btn" data-act="closeSheet">Done</button></div>'
   :'<div class="pagefootrow"><button class="btn ghost"'+actAttr('copyPayLink',i.id)+'>'+ic('link','sm')+'Copy link</button><button class="btn green"'+actAttr('payInvoice',i.id)+'>Pay '+inr(i.amt)+'</button></div>');
}
function downloadInvoice(id){
 var i=S.invoices.filter(function(x){return x.id===id})[0];if(!i)return;
 var base=Math.round(i.amt/1.18),gst=i.amt-base;
 var txt='AUZslab GST Invoice '+i.id+'\nBilled to: '+S.biz.name+' ('+niche().label+')\nGSTIN: '+(S.biz.gstin||'-')
  +'\nItem: '+i.kind+' · '+i.period+(i.rev?'\nRevenue counted: '+inr(i.rev)+' · Share '+i.pct+'%':'')
  +'\nSubtotal: '+inr(base)+'\nGST 18%: '+inr(gst)+'\nTotal: '+inr(i.amt)
  +'\nDue: '+i.due+' · Status: '+i.status+'\nPay link: pay.auzslab.in/'+i.id.toLowerCase()+'\n(Sample invoice from dashboard preview)';
 download(txt,'invoice-'+i.id.toLowerCase()+'.txt','text/plain');
 toast('Invoice '+i.id+' downloaded (sample)');
}
function copyPayLink(id){
 var txt='pay.auzslab.in/'+id.toLowerCase();
 if(navigator.clipboard)navigator.clipboard.writeText('https://'+txt).catch(function(){});
 toast('Pay link copied — '+txt);
}
function payInvoice(id){
 var i=S.invoices.filter(function(x){return x.id===id})[0];
 i.status='paid';S.shareLocked=false;S.paused=false;S.overdueDays=0;
 closeSheet();renderAll();renderPaused();
 toast('Paid '+inr(i.amt)+' — receipt sent on WhatsApp · share settings unlocked');
}

VIEWS.autopay=function(){
 var h=head('Autopay','refresh',
   {label:S.autopay?'Pause mandate':'Set up Autopay',short:S.autopay?'Pause':'Set up',icon:'refresh',fn:'toggleAutopay'},
   null,
   [{label:'Simulate late payment (preview)',icon:'pause',fn:'simulateLate'}]);
 h+=summary('Razorpay mandate',S.autopay?'Active':'Off','HDFC ••••4821 · up to ₹25,000','go:whatsapp');
 h+='<div class="split" style="margin-top:8px"><div>'
  +secHead('Razorpay Autopay')
  +kv('Mandate','HDFC ••••4821')+kv('Status',S.autopay?'<span style="color:var(--green)">Active</span>':'<span style="color:var(--amber)">Not set up</span>')
  +kv('Limit','Up to ₹25,000 / debit')
  +kv('Next debit',S.plan==='software'?S.renewDate+' · '+inr(TIERS.filter(function(t){return t.name===S.softwareTier})[0].price):'No fixed debit on Package')
  +'</div><div>'
  +secHead('WhatsApp automation','WhatsApp','go:whatsapp')
  +toggleRow('wa_bills','Invoice + pay link')
  +toggleRow('wa_remind','Payment reminders')
  +'</div></div>';
 h+=secHead('If a payment is late');
 h+='<div class="steps">'
  +[['cal','Day 0','grey','Due date','Invoice + pay link.'],
    ['bell','Day 1–2','amber','Reminders','WhatsApp reminders.'],
    ['lock','Day 3','red','Fully locked','Locked until paid. Data kept.'],
    ['check','Instant','green','Pay to unlock','Unlocks on payment.']]
   .map(function(x){return '<div class="step"><div class="stop">'+ic(x[0])+pill(x[1],x[2])+'</div><b>'+x[3]+'</b><p>'+x[4]+'</p></div>'}).join('')
  +'</div>';
 h+='<div class="lrow"><span class="tile">'+ic('users')+'</span><span class="grow"><b>Staff logins lock too</b><small>Owner and staff, until paid</small></span>'
  +'<button class="switch '+(S.staffPause?'on':'')+'" role="switch" aria-checked="'+S.staffPause+'" aria-label="Staff logins lock too" data-act="toggleStaffPause"></button></div>';
 return h;
};
function toggleAutopay(){S.autopay=!S.autopay;renderAll();toast(S.autopay?'Razorpay Autopay mandate active (sample)':'Autopay mandate paused')}
function simulateLate(){S.overdueDays=3;S.paused=true;renderPaused()}
function renderPaused(){
 var due=dueInvoice()||{id:'AUZ-1042',amt:14565,due:'21 Dec 2026'};
 var p=$('paused');
 if(!S.paused){p.classList.remove('open');p.innerHTML='';document.body.classList.remove('sheet-open');return}
 document.body.classList.add('sheet-open');
 p.innerHTML='<div class="box"><div class="ring">'+ic('lock','lg')+'</div>'
  +'<h2>Access locked</h2>'
  +'<p>Invoice <b style="color:#fff">'+due.id+'</b> of <b style="color:#fff">'+inr(due.amt)+'</b> is '+S.overdueDays+' days past its due date ('+due.due+').</p>'
  +'<p>Owner and staff logins are locked until payment. <b style="color:#fff">Your data is safe.</b></p>'
  +'<button class="btn green"'+actAttr('payInvoice',due.id)+'>'+ic('card','sm')+'Pay '+inr(due.amt)+' &amp; unlock</button>'
  +'<button class="ghost-link"'+actAttr('toast','Support: WhatsApp +91 98XXX XXXXX (sample)')+'>'+ic('message','sm')+'Contact AUZslab support</button>'
  +'<button class="ghost-link" data-act="unpause">Preview only — back to dashboard</button></div>';
 p.classList.add('open');
}

VIEWS.business=function(){
 var b=S.biz;
 var h=head('Business','building',
   {label:'Save',icon:'check',fn:'saveBiz'},null,
   [{label:'Personal',icon:'user',fn:'go:profile'}]);
 h+=summary('Business',bizPct()+'% complete','Address & hours left','');
 h+='<div style="margin-top:14px"><div class="f2">'
  +field('Business name','biz_name',b.name)+field('Business type','biz_type',b.type)
  +field('GSTIN','biz_gstin',b.gstin)+field('UPI ID for billing','biz_upi',b.upi)
  +'</div>'+field('Shop address','biz_address',b.address,'Street, area, landmark')
  +'<div class="f2">'+field('City','biz_city',b.city)+field('PIN code','biz_pin',b.pin,'e.g. 302001')+'</div>'
  +'<div class="f2">'+field('State','biz_state',b.state)+field('Opening hours','biz_hours',b.hours)+'</div></div>';
 h+=secHead('Your businesses','Add business','addBusinessForm');
 saveTenant();
 h+=BUSINESSES.map(bizRowHTML).join('');
 h+=secHead('Shown on');
 h+=lrow('receipt','GST invoices & receipts','Name, GSTIN, address',pill('Auto','grey'))
  +lrow('globe','Website footer & contact page','Address, hours, UPI',pill(S.plan==='package'?'On':'Website plan',S.plan==='package'?'green':'black'),S.plan==='package'?'go:website':'upgradeFlow')
  +lrow('message','WhatsApp bill footer','Store name, hours',pill('On','green'));
 return h;
};
function saveBiz(){
 var map={name:'biz_name',type:'biz_type',gstin:'biz_gstin',upi:'biz_upi',address:'biz_address',city:'biz_city',pin:'biz_pin',state:'biz_state',hours:'biz_hours'};
 Object.keys(map).forEach(function(k){var el=$(map[k]);if(el)S.biz[k]=el.value.trim()});
 S.bizDone={name:!!S.biz.name,type:!!S.biz.type,gstin:!!S.biz.gstin,address:!!S.biz.address,city:!!S.biz.city,upi:!!S.biz.upi,hours:!!S.biz.hours};
 renderAll();toast('Business details saved — '+bizPct()+'% complete');
}

VIEWS.path=function(){
 var paths=[
  {id:'website',icon:'globe',name:'Website',sub:'Sell online first',feats:['Website + online orders','UPI & card payments','Delivery & pickup']},
  {id:'business',icon:'store',name:'Business',sub:'Run the shop first',feats:['POS billing & stock','Staff, roles & clock-in','GST reports']},
  {id:'growth',icon:'chart',name:'Growth',sub:'Grow customers first',feats:['CRM follow-ups','Review requests','WhatsApp campaigns']}
 ];
 var h=head('Choose your path','compass',
   {label:'Save',icon:'check',fn:'toast:Path saved — dashboard home updated (sample)'},
   null,[]);
 h+='<div class="grid g3">'+paths.map(function(p){
   var on=S.path===p.id;
   return '<div class="panel'+(on?' cur':'')+'"><span style="color:var(--ink2)">'+ic(p.icon,'lg')+'</span>'
   +'<h3 style="margin-top:6px">'+p.name+'</h3><div style="color:var(--mut);font-size:12.5px">'+p.sub+'</div>'
   +'<ul class="feat">'+p.feats.map(function(f){return '<li>'+ic('check','sm')+f+'</li>'}).join('')+'</ul>'
   +(on?'<button class="btn ghost" disabled>'+ic('check','sm')+'Your path</button>':'<button class="btn ghost"'+actAttr('setPath',p.id)+'>Choose '+p.name+'</button>')+'</div>';
 }).join('')+'</div>';
 return h;
};

function gatedPage(icon,title,metricsHtml,rowsHtml,primary,secondary){
 return head(title,icon,primary,secondary,[{label:'Plans',icon:'card',fn:'go:plan'}])
  +metricsHtml+rowsHtml;
}
/* ================= Theme library + niche adapter =================
   One theme contract, one adapter per niche. A theme only owns its look
   (tokens, type, sections). The adapter owns workflow: catalogue, nav,
   actions, checkout/booking flow and the data source. Applying a theme
   creates a namespaced install per business (business:theme) with its
   own settings, so the same theme on Retail, Restaurant and Salon shows
   different sections/actions and never merges settings or data. */
var THEMES=[
 {id:'brewco',name:'BrewCo',family:'Business site',kind:'Site theme',origin:'Café & coffee',img:'DATA',bg:'#f4ecdb',ink:'#2b2118',accent:'#4a2c17',onAccent:'#ffffff',tile:'#e9dcc2',font:'Hanken Grotesk',radius:18,desc:'A coffee shop storefront: a script-and-bold hero over a full-bleed photo, an ingredient breakdown panel, a drinks menu with prices and customer reviews.'},
 {id:'classic',name:'Classic',family:'Storefront',kind:'Section theme',origin:'Retail store',img:'DATA',bg:'#ffffff',ink:'#1a1a1a',accent:'#1a1a1a',onAccent:'#ffffff',tile:'#eeeeee',font:'Hanken Grotesk',radius:18,desc:'A catalog-first storefront with familiar navigation, collections and checkout.'},
 {id:'counts',name:'Counts',family:'Business site',kind:'Site theme',origin:'Art gallery',img:'DATA',bg:'#fbfaf7',ink:'#191919',accent:'#1d3fbf',onAccent:'#ffffff',tile:'#f0e9da',font:'Cormorant Garamond',radius:0,desc:'An art gallery storefront: rotating originals in the hero, artist pages, hand-pulled prints and an exhibition section.'},
 {id:'june',name:'June',family:'Business site',kind:'Site theme',origin:'Café & dessert',img:'DATA',bg:'#ffffff',ink:'#123a8f',accent:'#123a8f',onAccent:'#ffffff',tile:'#dceaff',font:'Hanken Grotesk',radius:18,desc:'A Greek frozen yogurt café website: a hand-drawn blue-pen illustration style, a flavour swirl grid, a stamp-card loyalty section and a postcard layout.'},
 {id:'kaarigari',name:'Kaarigari',family:'Storefront',kind:'Bespoke theme',origin:'Handicraft retail',img:'DATA',bg:'#fbf4e8',ink:'#2b201d',accent:'#833828',onAccent:'#ffffff',tile:'#f0e2cc',font:'Cormorant Garamond',radius:7,desc:'An Indian artisan and handicrafts storefront: a full-screen hero, a six-collection homepage layout and an editorial craft story.'},
 {id:'kiln',name:'Kiln',family:'Business site',kind:'Section theme',origin:'Café & bakery',img:'DATA',bg:'#f6f1e7',ink:'#2e2118',accent:'#9a5a3c',onAccent:'#ffffff',tile:'#eadbc8',font:'Instrument Sans',radius:16,desc:'A café and bakery website with an editorial menu and reservations.'},
 {id:'minimal',name:'Minimal',family:'Storefront',kind:'Section theme',origin:'Fashion retail',img:'DATA',bg:'#eeeeee',ink:'#121212',accent:'#121212',onAccent:'#ffffff',tile:'#ffffff',font:'Hanken Grotesk',radius:0,desc:'An image-led fashion storefront with swipeable rails and editorial product pages.'},
 {id:'outpace',name:'Outpace',family:'Storefront',kind:'Bespoke theme',origin:'Footwear retail',img:'DATA',bg:'#0b1026',ink:'#ffffff',accent:'#dcff54',onAccent:'#101408',tile:'#1b2450',font:'Arial',radius:8,desc:'A footwear storefront: an after-hours sale hero, style tabs, limited drops and an early-access signup.'},
 {id:'salon',name:'Salon',family:'Business site',kind:'Section theme',origin:'Salon & spa',img:'DATA',bg:'#ffffff',ink:'#391d21',accent:'#b8942f',onAccent:'#ffffff',tile:'#f7f3f0',font:'Hanken Grotesk',radius:18,desc:'A service menu, team and appointment booking experience for salons.'},
 {id:'studs',name:'Studs',family:'Storefront',kind:'Bespoke theme',origin:'Fashion retail',img:'DATA',bg:'#000000',ink:'#f5f5f5',accent:'#f5f5f5',onAccent:'#151617',tile:'#191919',font:'Arial',radius:0,desc:'A bold, photography-led storefront: a black Studio Drop, a campaign carousel on Shop all and borderless product tiles.'},
 {id:'vishwakarma',name:'Vishwakarma',family:'Business site',kind:'Bespoke theme',origin:'Manufacturing',img:'DATA',bg:'#151617',ink:'#f5f4f2',accent:'#ee754f',onAccent:'#ffffff',tile:'#1e2022',font:'Hanken Grotesk',radius:10,desc:'A manufacturer website with a 3D scroll-animated product viewer, a product catalogue and a built-in admin dashboard with an enquiry inbox.'},
 {id:'genx-studio',name:'GenX Studio',family:'Storefront',kind:'Bespoke theme',origin:'Streetwear studio',img:'DATA',imgs:['DATA','DATA','DATA'],bg:'#f4f4f2',ink:'#161616',accent:'#2438ff',onAccent:'#ffffff',tile:'#ffffff',font:'Archivo',radius:12,desc:'A streetwear studio storefront with campaign covers, graphic product photography and drop-led collections.'}
];
/* Real theme frontends, copied exactly as supplied (only root-absolute
   paths made relative so they run inside the dashboard). BrewCo and
   Counts shipped only preview images in the theme zips, no frontend. */
var REAL_THEME={
 classic:'DATA',
 minimal:'DATA',
 studs:'DATA',
 kaarigari:'DATA',
 outpace:'DATA',
 vishwakarma:'DATA',
 'genx-studio':'DATA',
 kiln:'DATA',
 june:'DATA',
 salon:'DATA'
};
var THEME_LEGACY={'Minimal White':'Minimal','Classic Black':'Classic','Soft Grey':'Salon','Ocean Blue':'June'};
function themeByName(name){
 var n=THEME_LEGACY[name]||name;
 return THEMES.filter(function(t){return t.name===n||t.id===n})[0]||THEMES[6];
}
var NICHE_ADAPTERS={
 retail:{catalogue:'Products',catalogueTitle:'Best sellers',nav:['Home','Shop','About','Contact'],
  heroTitle:'New season, new you',heroText:'Fresh arrivals — shop online, pick up in store.',cta:'Shop now',headerAction:'Cart',
  announce:'Free pickup in store · Festive sale up to 40% off',formTitle:'Send an enquiry',offerTitle:'Festive sale · up to 40% off',
  sections:['Hero','Collections','Product grid','Offer','Reviews','Enquiry form'],
  actions:[['Add to cart','Variants, stock & price from AUZsStyle'],['Checkout','UPI, card, pickup or delivery'],['Order updates','WhatsApp receipt & fulfilment']],
  flow:'Cart → checkout → UPI / card',binding:'Products',ref:'collection:best-sellers',
  data:'Products, stock, collections, cart & orders',
  items:[['Kinetic Bloom Tee','₹1,699 · 4 variants'],['Afterimage Graphic Tee','₹1,499 · 4 variants'],['Everyday Kurta','₹999 · 6 variants']]},
 restaurant:{catalogue:'Menu',catalogueTitle:'From the kitchen',nav:['Home','Menu','Reserve','Contact'],
  heroTitle:'Fresh from the kitchen',heroText:'Dine in, take away or book a table — menu and prices stay live.',cta:'Order now',headerAction:'Order',
  announce:'Dine-in · takeaway · table booking open',formTitle:'Book a table',offerTitle:'Weekend thali · family offer',
  sections:['Hero','Menu groups','Table booking','Loyalty','Reviews','Reservation form'],
  actions:[['Order food','Menu, add-ons & kitchen KOT from AUZsPOS'],['Book a table','Table, time & party size'],['Pay the bill','UPI at table · loyalty points']],
  flow:'Menu → order → KOT → pay bill',binding:'Menu',ref:'menu:all',
  data:'Menu items, tables, kitchen orders & loyalty',
  items:[['Cold brew','₹249 · café'],['Grilled sandwich','₹299 · veg'],['Choco dessert','₹199 · popular']]},
 salon:{catalogue:'Services',catalogueTitle:'Our services',nav:['Home','Services','Our team','Contact'],
  heroTitle:'Good hair. Better days.',heroText:'Cuts, colour and everyday care — book a slot in under a minute.',cta:'Book appointment',headerAction:'Book',
  announce:'Walk-ins welcome · bridal bookings open',formTitle:'Book an appointment',offerTitle:'Festive glow package',
  sections:['Hero','Service menu','Stylists','Packages','Reviews','Booking form'],
  actions:[['Book a slot','Service, stylist & time from Salon Console'],['Check in','Queue & chair status on arrival'],['Buy a package','Memberships & bridal packages']],
  flow:'Service → stylist → slot → check-in',binding:'Services',ref:'services:all',
  data:'Services, durations, stylists, slots & check-in',
  items:[['Haircut & styling','₹499 · 45 min'],['Bridal package','₹9,999 · 3 hrs'],['Beard trim','₹199 · 20 min']]},
 dance:{catalogue:'Classes',catalogueTitle:'Batches & classes',nav:['Home','Classes','About','Contact'],
  heroTitle:'Find your rhythm',heroText:'Batches for every level — book a free trial class this week.',cta:'Book a free trial',headerAction:'Trial',
  announce:'New batches open · free trial Saturday',formTitle:'Book a free trial',offerTitle:'Admission offer · first month',
  sections:['Hero','Batches','Instructors','Fees & plans','Reviews','Trial form'],
  actions:[['Book a trial','Batch, day & level'],['Pay fees','Monthly fees & receipts'],['See batches','Timings & instructor']],
  flow:'Batch → trial → admission → fees',binding:'Classes',ref:'classes:all',
  data:'Batches, timings, students, fees & attendance',
  items:[['Hip-hop · Mon / Wed','₹2,500 / month'],['Classical · Tue / Thu','₹2,000 / month'],['Free trial','Saturday · 5 PM']]},
 grocery:{catalogue:'Products',catalogueTitle:'Daily essentials',nav:['Home','Shop','About','Contact'],
  heroTitle:'Daily essentials, delivered',heroText:'Kirana staples at store prices — order for pickup or delivery.',cta:'Shop essentials',headerAction:'Cart',
  announce:'Free delivery above ₹499',formTitle:'Send an enquiry',offerTitle:'Monthly ration offer',
  sections:['Hero','Categories','Product grid','Offer','Reviews','Enquiry form'],
  actions:[['Add to cart','Stock & prices from your software'],['Checkout','UPI, card or credit'],['Delivery updates','WhatsApp order status']],
  flow:'Cart → checkout → UPI / credit',binding:'Products',ref:'collection:essentials',
  data:'Products, stock, expiry, credit & orders',
  items:[['Atta 10 kg','₹420 · staple'],['Cold-pressed oil 1 L','₹340 · popular'],['Basmati rice 5 kg','₹550 · staple']]},
 gym:{catalogue:'Plans',catalogueTitle:'Membership plans',nav:['Home','Plans','Trainers','Contact'],
  heroTitle:'Stronger every week',heroText:'Memberships, trainers and classes — start with a free session.',cta:'Start free session',headerAction:'Join',
  announce:'New year offer · no joining fee',formTitle:'Book a free session',offerTitle:'Annual plan offer',
  sections:['Hero','Plans','Trainers','Classes','Reviews','Trial form'],
  actions:[['Book a session','Trainer & time'],['Buy membership','Plans & renewals'],['See classes','Timings & batches']],
  flow:'Plan → trial → membership → renewal',binding:'Plans',ref:'plans:all',
  data:'Members, plans, trainers & renewals',
  items:[['Monthly plan','₹1,500 / month'],['Annual plan','₹12,000 / year'],['Personal training','₹8,000 / month']]},
 clinic:{catalogue:'Appointments',catalogueTitle:'Doctors & services',nav:['Home','Appointments','Doctors','Contact'],
  heroTitle:'Care, without the wait',heroText:'Book an appointment and get your reports on WhatsApp.',cta:'Book appointment',headerAction:'Book',
  announce:'Same-day appointments available',formTitle:'Book an appointment',offerTitle:'Health check camp',
  sections:['Hero','Services','Doctors','Packages','Reviews','Booking form'],
  actions:[['Book a visit','Doctor, day & time'],['Check in','Queue status on arrival'],['Pay & reports','UPI bill · reports on WhatsApp']],
  flow:'Service → doctor → slot → visit',binding:'Appointments',ref:'appointments:all',
  data:'Appointments, patients, billing & reports',
  items:[['General consult','₹500 · 20 min'],['Dental checkup','₹300 · 30 min'],['Health package','₹1,999 · full body']]}
};
function adapterFor(nicheId){return NICHE_ADAPTERS[nicheId]||NICHE_ADAPTERS.retail}
function curAdapter(){return adapterFor(S.niche)}
function themeInstallId(theme,bizId){return (bizId||activeBizId)+':'+theme.id}
function ensureInstall(name){
 var t=themeByName(name);
 if(!S.themeInstalls)S.themeInstalls={};
 var id=themeInstallId(t);
 if(!S.themeInstalls[id])S.themeInstalls[id]={id:id,theme:t.name,themeId:t.id,business:activeBizId,
  niche:S.niche,sections:adapterFor(S.niche).sections.slice(),
  settings:{accent:t.accent==='#ffffff'?'#1a1a1a':t.accent,font:t.font,radius:t.radius}};
 return S.themeInstalls[id];
}
function installFor(name){
 if(!S.themeInstalls)return null;
 return S.themeInstalls[themeInstallId(themeByName(name))]||null;
}
function thmVars(t){
 return '--thm-bg:'+t.bg+';--thm-ink:'+t.ink+';--thm-accent:'+t.accent
  +';--thm-onaccent:'+t.onAccent+';--thm-tile:'+t.tile+';--thm-radius:'+t.radius+'px';
}
function adapterMapHTML(nicheId){
 var ad=adapterFor(nicheId),app=nicheBase(nicheId).app;
 var rows=[['Header & nav',ad.nav.join(' · ')+' · '+ad.headerAction+' button'],
  ['Hero',ad.heroTitle+' — “'+ad.cta+'”'],
  ['Catalogue',ad.catalogueTitle+' · bound to '+ad.binding+' ('+ad.ref+') from '+app],
  ['Offer',ad.offerTitle],['Form',ad.formTitle],
  ['Workflow',ad.flow],['Data source',ad.data+' · synced from '+app]];
 return '<div class="thm-map">'+rows.map(function(r){
  return '<div class="thm-maprow"><b>'+r[0]+'</b><span class="arr">→</span><span>'+esc(r[1])+'</span></div>';
 }).join('')+'</div>';
}
/* Remap only known contract-slot defaults in the builder document, so a
   niche switch moulds sections/actions while custom copy is preserved. */
function adaptDocToNiche(){
 if(typeof B==='undefined'||!B.projects)return;
 var ad=curAdapter(),app=niche().app;
 function known(key,extra){
  var out=(extra||[]).slice();
  Object.keys(NICHE_ADAPTERS).forEach(function(k){out.push(NICHE_ADAPTERS[k][key])});
  return out;
 }
 var navKnown=[0,1,2,3].map(function(i){
  return Object.keys(NICHE_ADAPTERS).map(function(k){return NICHE_ADAPTERS[k].nav[i]});
 });
 B.menu.forEach(function(m,i){if(navKnown[i]&&navKnown[i].indexOf(m.label)>-1)m.label=ad.nav[i]});
 if(known('announce').indexOf(B.header.announce)>-1)B.header.announce=ad.announce;
 bProj().pages.forEach(function(pg){
  if(pg.id==='shop'&&navKnown[1].indexOf(pg.name)>-1)pg.name=ad.nav[1];
  pg.blocks.forEach(function(b){
   if(b.type==='products'){
    if(known('catalogueTitle',['Best sellers','All products']).indexOf(b.title)>-1)b.title=ad.catalogueTitle;
    b.bind=ad.binding;b.ref=ad.ref;
    if(/Synced from/.test(b.text||''))b.text='Synced from '+app+' — prices & availability stay live.';
   }
   if(b.type==='hero'){
    if(known('heroTitle').indexOf(b.title)>-1)b.title=ad.heroTitle;
    if(known('heroText').indexOf(b.text)>-1||/Fresh arrivals/.test(b.text||''))b.text=ad.heroText;
    if(!b.btnLabel||known('cta',['Shop now']).indexOf(b.btnLabel)>-1)b.btnLabel=ad.cta;
   }
   if(b.type==='form'&&known('formTitle').indexOf(b.title)>-1)b.title=ad.formTitle;
   if(b.type==='offer'&&known('offerTitle').indexOf(b.title)>-1)b.title=ad.offerTitle;
   if(b.type==='button'&&known('cta',['Shop now']).indexOf(b.title)>-1)b.title=ad.cta;
   if(b.type==='heading'&&known('catalogueTitle',['Shop all','All products']).indexOf(b.title)>-1)b.title=ad.catalogueTitle;
  });
 });
 var inst=installFor(S.siteTheme);
 if(inst){inst.niche=S.niche;inst.sections=ad.sections.slice()}
}
function applyThemeInstall(name){
 var t=themeByName(name),inst=ensureInstall(t.name);
 inst.niche=S.niche;inst.sections=curAdapter().sections.slice();
 S.siteTheme=t.name;S.theme=t.name;
 if(typeof B!=='undefined'&&B.projects){
  bProj().theme=t.name;bProj().install=inst.id;
  B.brand.accent=inst.settings.accent;B.brand.font=inst.settings.font;B.brand.radius=inst.settings.radius;
  adaptDocToNiche();
 }
 saveTenant();
 return inst;
}
var THEME_UI={device:'desktop',niche:null,filter:'All',query:''};
function themeCards(limit){
 var ad=curAdapter(),list=THEMES.filter(function(t){
  if(THEME_UI.filter!=='All'&&t.family!==THEME_UI.filter)return false;
  if(THEME_UI.query&&(t.name+' '+t.origin+' '+t.desc).toLowerCase().indexOf(THEME_UI.query.toLowerCase())<0)return false;
  return true;
 });
 if(limit)list=list.slice(0,limit);
 if(!list.length)return '<div class="lockedbox">'+ic('palette','lg')
  +'<p><b>No themes match</b></p><p>Try another search or filter.</p></div>';
 return '<div class="theme-grid">'+list.map(function(t){
  var on=S.siteTheme===t.name,inst=installFor(t.name);
  return '<div class="theme-card thm-card'+(on?' on':'')+'">'
   +'<button class="thm-imgbtn"'+actAttr('themePreview',t.name)+' aria-label="Preview '+t.name+' theme">'
   +'<img class="thm-img" src="'+t.img+'" alt="'+t.name+' theme preview" loading="lazy">'
   +(on?'<span class="thm-livebadge">'+pill('Live on '+esc(S.biz.name),'black')+'</span>':'')
   +'</button>'
   +'<div class="thm-body"><h3>'+t.name+'</h3><div class="thm-desc">'+esc(t.desc)+'</div>'
   +'<div class="thm-meta">'+pill(t.origin,'grey')+pill(t.kind,'grey')
   +(inst?pill('Installed · '+inst.id,'blue'):'')+'</div>'
   +'<div class="thm-mould">For <b>'+esc(S.biz.name)+'</b> ('+niche().label+'): '
   +ad.catalogue+' · '+ad.actions.map(function(a){return a[0].toLowerCase()}).join(' · ')+'</div>'
   +'<div class="thm-actions">'
   +'<button class="btn sm ghost"'+actAttr('themePreview',t.name)+'>Preview</button>'
   +'<button class="btn sm ghost"'+actAttr('bThemeEdit',t.name)+'>Edit</button>'
   +(on?'<button class="btn sm"'+actAttr('bOpenThemeInBuilder',t.name)+'>Open editor</button>'
       :'<button class="btn sm"'+actAttr('applySiteTheme',t.name)+'>Apply</button>')
   +'</div></div></div>';
 }).join('')+'</div>';
}
/* Real theme frontends: each renderer reproduces that theme's own header,
   hero composition, type, palette and section order from the supplied
   theme source/previews. The niche adapter only swaps nav labels,
   catalogue items, workflow actions and the form title. */
var RT_IMG={
 brewco:['DATA','DATA','DATA'],
 june:['DATA','DATA','DATA'],
 counts:['DATA','DATA','DATA'],
 kiln:['DATA','DATA','DATA'],
 kaarigari:['DATA','DATA','DATA','DATA'],
 outpace:['DATA','DATA','DATA','DATA'],
 studs:['DATA','DATA','DATA'],
 minimal:['DATA','DATA','DATA'],
 classic:['DATA','DATA','DATA','DATA'],
 salon:['DATA'],
 vishwakarma:['DATA','DATA','DATA'],
 'genx-studio':['DATA','DATA','DATA']
};
function rtItems(t,ad,cls){
 var imgs=RT_IMG[t.id]||[t.img];
 return '<div class="items3">'+ad.items.map(function(it,i){
  return '<div class="item"><div class="ph"><img src="'+imgs[(i+1)%imgs.length]+'" alt="" loading="lazy"></div>'
   +'<b>'+esc(it[0])+'</b><small>'+esc(it[1])+'</small></div>';
 }).join('')+'</div>';
}
function rtRows(ad){
 return '<div class="rows">'+ad.items.map(function(it){
  var p=it[1].split(' · ');
  return '<div><span>'+esc(it[0])+'<small style="display:block;opacity:.6;font-size:12px">'+esc(p.slice(1).join(' · '))+'</small></span><b>'+esc(p[0])+'</b></div>';
 }).join('')+'</div>';
}
function rtSteps(ad){
 return '<div class="steps">'+ad.actions.map(function(a,i){
  return '<div class="step"><b>'+(i+1)+'. '+esc(a[0])+'</b><small>'+esc(a[1])+'</small></div>';
 }).join('')+'</div>';
}
function rtForm(ad,btnCls){
 return '<form class="form" data-theme-preview-form="1">'
  +'<input placeholder="Your name" aria-label="Your name" readonly>'
  +'<input placeholder="WhatsApp number" aria-label="WhatsApp number" readonly>'
  +'<span class="pillbtn '+btnCls+'" style="justify-content:center">'+esc(ad.formTitle)+'</span></form>';
}
function rtFoot(t,biz,ad){
 return '<div class="foot"><span><b>'+esc(biz)+'</b></span><span>'+esc(ad.offerTitle)+'</span>'
  +'<span>'+t.name+' theme</span></div>';
}
function rtNav(ad){return '<nav class="navlinks">'+ad.nav.map(function(x){return '<span>'+esc(x)+'</span>'}).join('')+'</nav>'}
function themeSiteHTML(t,nicheId,device){
 var ad=adapterFor(nicheId),n=nicheBase(nicheId);
 var biz=nicheId===S.niche?S.biz.name:n.biz;
 var mob=device==='mobile'?' mobile':'';
 var open='<div class="rt rt-'+t.id+mob+'" data-theme-id="'+t.id+'" data-adapter="'+nicheId+'">';
 var cat='<div class="sec"><h4>'+esc(ad.catalogueTitle)+'</h4><p class="sub">'
  +ad.catalogue+' synced from '+n.app+' · '+esc(ad.data)+'</p>';
 var how='<div class="sec" style="padding-top:2px"><h4>How it works</h4><p class="sub">'+esc(ad.flow)+'</p>'+rtSteps(ad)+'</div>';
 var formSec=function(btn){return '<div class="sec" style="padding-top:2px"><h4>'+esc(ad.formTitle)+'</h4>'
  +'<p class="sub">Submissions land in the dashboard Enquiries inbox and CRM.</p>'+rtForm(ad,btn)+'</div>'};
 switch(t.id){
 case 'brewco': return open
  +'<div class="head">'+rtNav(ad)+'<span class="word">BREWCO<sup>®</sup></span>'
  +'<span class="r"><span style="font-size:12px;font-weight:650">'+esc(ad.headerAction)+'</span><span class="pillbtn order">Order Coffee</span></span></div>'
  +'<div class="hero"><div><p class="eyebrow">The daily brew</p><h3 class="script">Fresh coffee.</h3>'
  +'<h3 class="bold">Your way.</h3></div>'
  +'<div class="proof"><b>+100K happy coffee drinkers</b><br>Specialty coffee roasted in small batches every week, pulled by baristas who care about every shot, every pour and every cup.</div></div>'
  +'<div class="band"><img src="DATA" alt="">'
  +'<div class="chips"><span>Espresso</span><span>Latte</span><span>Caramel</span><span>Mocha</span><span>Cold Brew</span></div></div>'
  +cat.replace('sec','sec')+rtRows(ad)+'</div>'
  +'<div class="sec" style="padding-top:2px"><div class="panel"><h4>Inside every cup</h4>'
  +'<p class="sub" style="margin:0">Single-origin beans · small-batch roast · brewed to order. '+esc(ad.heroText)+'</p></div></div>'
  +how+formSec('order')+rtFoot(t,biz,ad)+'</div>';
 case 'june': return open
  +'<div class="head">'+rtNav(ad)+'<span class="word">June</span>'
  +'<span class="r"><span class="pillbtn visit">Visit June</span></span></div>'
  +'<div class="hero"><div><p class="eyebrow">The swirl</p><h3 class="script">Your froyo.</h3>'
  +'<h3 class="bold">Your way.</h3></div>'
  +'<div class="proof"><b>A little Greek. A lot cooler.</b><br>Greek-inspired frozen yogurt, made your way in the heart of Jodhpur.</div></div>'
  +'<div class="band"><img src="DATA" alt="" style="position:absolute;inset:0"><div class="chips"><span>Blue City Berry</span><span>Honey &amp; Almond</span><span>Pistachio Crunch</span></div></div>'
  +cat+'<div class="items3">'+ad.items.map(function(it){
     return '<div class="item"><div class="swirl">~</div><b>'+esc(it[0])+'</b><small>'+esc(it[1])+'</small></div>';
    }).join('')+'</div></div>'
  +'<div class="sec" style="padding-top:2px"><div class="stamp"><div><h4>Stamp card</h4>'
  +'<p class="sub" style="margin:0">Every visit earns a stamp. The tenth swirl is on June.</p></div>'
  +'<div class="dots"><i class="on">✓</i><i class="on">✓</i><i class="on">✓</i><i class="on">✓</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i><i>10</i></div></div></div>'
  +how+formSec('visit')+rtFoot(t,biz,ad)+'</div>';
 case 'counts': return open
  +'<div class="strip"><span>Now showing · Quiet Matter, 12 Jan – 28 Feb 2027</span><span>Free entry · Tue – Sun, 11am – 7pm</span></div>'
  +'<div class="head">'+rtNav(ad)+'<span class="word">C<i>●</i>UNTS<small>Art gallery</small></span>'
  +'<span class="r"><span class="pillbtn visit">Plan a visit</span></span></div>'
  +'<div class="hero"><div><h3>Paintings, prints<br>&amp; exhibitions</h3>'
  +'<p>Original paintings, hand-pulled linocuts and illustration from independent Indian artists. Collected slowly, hung with care.</p>'
  +'<span class="pillbtn visit">Explore the collection →</span></div>'
  +'<div class="art"><div class="ph"><img src="DATA" alt=""></div><div class="sq"></div></div>'
  +'<div class="vert">Every wall deserves a story</div></div>'
  +cat+rtRows(ad)+'</div>'+how+formSec('visit')+rtFoot(t,biz,ad)+'</div>';
 case 'kiln': return open
  +'<div class="rail"><span class="word">Kiln</span>'
  +ad.nav.map(function(x){return '<a>'+esc(x)+'</a>'}).join('')
  +'<a>Our story</a><a>Reservation</a><span class="pillbtn">Go to kitchen →</span></div>'
  +'<div class="kmain"><div class="mono"><span>Bakery and café</span><span>Jodhpur, Rajasthan</span><span>Daily 07:30 to 22:00</span></div>'
  +'<h3 class="big">Kiln</h3>'
  +'<div class="split"><div><p>Bread, pastry and coffee from one small oven near the Clock Tower.</p>'
  +'<span class="pillbtn" style="background:#9a5a3c;color:#fff">'+esc(ad.cta)+' →</span> '
  +'<span class="pillbtn" style="border:1px solid #cbb894">Visit us</span></div>'
  +'<div class="geo"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></div></div>'
  +'<div class="sec" style="padding-left:0;padding-right:0"><h4>'+esc(ad.catalogueTitle)+'</h4>'
  +'<p class="sub">'+ad.catalogue+' synced from '+n.app+'</p>'+rtRows(ad)+'</div>'
  +'<div class="sec" style="padding:2px 0"><h4>From the kitchen</h4><p class="sub">'+esc(ad.flow)+'</p>'
  +'<div class="rows">'+ad.actions.map(function(a,i){
     return '<div><span class="t">'+['07:00','11:00','16:00'][i]+'</span><span style="flex:1"><b style="white-space:normal">'+esc(a[0])+'</b>'
      +'<small style="display:block;opacity:.6;font-size:12px">'+esc(a[1])+'</small></span></div>';
    }).join('')+'</div></div>'
  +'<div class="sec" style="padding:14px 0 4px"><h4>'+esc(ad.formTitle)+'</h4>'
  +'<p class="sub">Submissions land in the dashboard Enquiries inbox and CRM.</p>'
  +rtForm(ad,'')+'</div>'+rtFoot(t,biz,ad)+'</div></div>';
 case 'kaarigari': return open
  +'<div class="notice">'+esc(ad.announce)+'</div>'
  +'<div class="head">'+rtNav(ad)+'<span class="word">'+esc(biz)+'<span>.</span></span>'
  +'<span class="r">'+esc(ad.headerAction)+'</span></div>'
  +'<div class="hero"><img src="DATA" alt="">'
  +'<div class="copy"><p class="eyebrow">The Indian craft edit</p><h3>Objects made<br><em>by hand.</em></h3>'
  +'<p>Clay, cloth, brass and woven fibres for the spaces you live in.</p>'
  +'<span class="pillbtn light">Explore the collection</span></div></div>'
  +cat+rtItems(t,ad)+'</div>'
  +'<div class="sec" style="padding-top:2px"><div class="story"><div class="ph"><img src="DATA" alt="" loading="lazy"></div>'
  +'<div><h4>The craft story</h4><p>Every piece carries the hand of its maker — thrown, woven and finished in small batches, the way it has been done for generations.</p></div></div></div>'
  +how+formSec('light')+rtFoot(t,biz,ad)+'</div>';
 case 'outpace': return open
  +'<div class="ann">Free standard delivery · After hours sale · up to 40% off · Early access</div>'
  +'<div class="head"><span class="word">OUTPACE<sup>®</sup></span>'
  +'<span class="tabs"><span class="on">The sale</span><span>'+esc(ad.nav[1])+'</span><span>Limited drops</span><span>Early access</span></span>'
  +'<span class="r">'+esc(ad.headerAction)+'</span></div>'
  +'<div class="hero"><img src="DATA" alt="">'
  +'<div class="copy"><p class="eyebrow" style="color:#dcff54">Outpace / Sale collection</p>'
  +'<h3>After<em>hours.</em></h3><p>Street, court and trail sneakers for wherever the day takes you.</p>'
  +'<span class="pillbtn lime">'+esc(ad.cta)+'</span></div><span class="off">40%<br><small style="font-size:11px">OFF</small></span></div>'
  +cat+rtItems(t,ad)+'</div>'+how+formSec('lime')+rtFoot(t,biz,ad)+'</div>';
 case 'studs': return open
  +'<div class="ann">‹&nbsp;&nbsp;'+esc(ad.announce)+'&nbsp;&nbsp;›</div>'
  +'<div class="head"><span style="font-size:12px;font-weight:700">☰</span><span class="word">GenX.</span>'
  +'<span class="r">'+esc(ad.headerAction)+'</span></div>'
  +'<div class="subnav"><span>Studio drop</span><span>'+esc(ad.nav[1])+'</span><span>Collections</span></div>'
  +'<div class="hero"><img src="DATA" alt="">'
  +'<div class="drop"><small>Studio drop · live now</small><b>'+esc(ad.heroTitle)+'</b></div></div>'
  +cat+rtItems(t,ad)+'</div>'+how+formSec('')+rtFoot(t,biz,ad)+'</div>';
 case 'minimal': return open
  +'<div class="hero"><img src="DATA" alt="">'
  +'<div class="head">'+rtNav(ad)+'<span class="word">'+esc(biz.toUpperCase())+'</span>'
  +'<span class="r">'+esc(ad.headerAction)+'</span></div>'
  +'<div class="copy"><h3>'+esc(ad.heroTitle)+'</h3><p>'+esc(ad.heroText)+'</p>'
  +'<span class="pillbtn white">'+esc(ad.cta)+'</span></div></div>'
  +cat+rtItems(t,ad)+'</div>'+how+formSec('white')+rtFoot(t,biz,ad)+'</div>';
 case 'classic': return open
  +'<div class="head">'+rtNav(ad)+'<span class="word">'+esc(biz.toUpperCase())+'</span>'
  +'<span class="r">'+esc(ad.headerAction)+'</span></div>'
  +'<div class="filters"><b>'+esc(ad.catalogueTitle)+'</b><span class="on">All</span>'
  +ad.items.map(function(it){return '<span>'+esc(it[0].split(' ')[0])+'</span>'}).join('')
  +'<span style="margin-left:auto">Advanced filters</span></div>'
  +'<div class="grid4">'+ad.items.concat([[ad.offerTitle,ad.cta]]).map(function(it,i){
     var imgs=RT_IMG.classic;
     return '<div class="item"><div class="ph"><img src="'+imgs[i%imgs.length]+'" alt="" loading="lazy"></div>'
      +'<b>'+esc(it[0])+'</b><small>'+esc(it[1])+'</small></div>';
    }).join('')+'</div>'
  +how+formSec('')+rtFoot(t,biz,ad)+'</div>';
 case 'salon': return open
  +'<div class="head"><span class="word"><i>◉</i> '+esc(biz)+'</span><span class="menu">Menu ☰</span></div>'
  +'<div class="hero"><img src="DATA" alt="">'
  +'<div class="copy"><p class="eyebrow" style="color:#e8cf7f">Hair, skin and beauty</p>'
  +'<h3>Good hair. Better days.</h3><p>Discover cuts, colour, and everyday care in Jodhpur.</p>'
  +'<span class="pillbtn gold">'+esc(ad.cta)+'</span></div></div>'
  +cat+rtRows(ad)+'</div>'+how+formSec('gold')+rtFoot(t,biz,ad)+'</div>';
 case 'vishwakarma': return open
  +'<div class="head"><span class="word"><i>V</i> Vishwakarma<small>Equipment · since 1987</small></span>'
  +rtNav(ad)+'<span class="pillbtn quote">Request a quotation</span></div>'
  +'<div class="hero"><img src="DATA" alt="">'
  +'<div class="copy"><h3>Custom industrial parts.<br>Purpose-built tooling.</h3>'
  +'<p>Engineering &amp; manufacturing for plants that cannot afford downtime.</p>'
  +'<span class="pillbtn quote">Explore products</span> <span class="pillbtn ghostp">Our story</span></div></div>'
  +cat+'<div class="items3">'+ad.items.map(function(it,i){
     var imgs=RT_IMG.vishwakarma;
     return '<div class="item"><div class="ph"><img src="'+imgs[(i+1)%imgs.length]+'" alt="" loading="lazy"></div>'
      +'<div class="cm"><b>'+esc(it[0])+'</b><small>'+esc(it[1])+'</small></div></div>';
    }).join('')+'</div></div>'
  +'<div class="sec" style="padding-top:2px"><div class="cad">CAD VIEWER · drag to rotate · scroll to zoom<br>'
  +'part: '+esc(ad.items[0][0])+' · tolerance ±0.02 mm · material EN8</div></div>'
  +how+formSec('quote')+rtFoot(t,biz,ad)+'</div>';
 default: /* genx-studio */ return open
  +'<div class="ticker"><span>New drop live</span><i>●</i><span>'+esc(ad.announce)+'</span><i>●</i><span>GenX Studio</span></div>'
  +'<div class="head"><span class="word">GenX<span>.</span> Studio</span>'+rtNav(ad)
  +'<span style="font-size:12px;font-weight:800">'+esc(ad.headerAction)+'</span></div>'
  +'<div class="hero"><div class="ph"><img src="DATA" alt=""></div>'
  +'<div class="copy"><p class="eyebrow" style="color:#2438ff">Drop 04 · campaign</p>'
  +'<h3>Wear the<br><em>signal.</em></h3><p>'+esc(ad.heroText)+'</p>'
  +'<span class="pillbtn blue">'+esc(ad.cta)+'</span></div></div>'
  +cat+rtItems(t,ad)+'</div>'+how+formSec('blue')+rtFoot(t,biz,ad)+'</div>';
 }
}

function themePreview(name){
 var t=themeByName(name);
 if(!THEME_UI.niche)THEME_UI.niche=S.niche;
 var pn=THEME_UI.niche,ad=adapterFor(pn),inst=installFor(t.name);
 var niches=[['retail','Retail'],['restaurant','Restaurant'],['salon','Salon'],['dance','Dance']];
 var body='<div class="thm-controls"><span class="thm-seglabel">Preview as</span>'
  +'<div class="seg light" role="group" aria-label="Preview as business niche" style="flex:1 1 300px">'
  +niches.map(function(x){
     return '<button class="'+(pn===x[0]?'on':'')+'"'+actAttr('themePreviewNiche',t.name,x[0])
      +' aria-pressed="'+(pn===x[0])+'">'+x[1]+'</button>';
   }).join('')+'</div>'
  +'<div class="seg light" role="group" aria-label="Preview device" style="flex:0 1 210px">'
  +[['desktop','Desktop'],['mobile','Mobile']].map(function(x){
     return '<button class="'+(THEME_UI.device===x[0]?'on':'')+'"'+actAttr('themeDevice',t.name,x[0])
      +' aria-pressed="'+(THEME_UI.device===x[0])+'">'+x[1]+'</button>';
   }).join('')+'</div></div>'
  +'<p style="color:var(--mut);font-size:12.5px;margin:0 0 10px"><b>'+t.name+'</b>\u2019s exact real frontend, running as supplied below. On your business it is moulded by the '
  +'<b>'+nicheBase(pn).label+'</b> adapter: '+ad.catalogue.toLowerCase()+' · '
  +ad.actions.map(function(a){return a[0].toLowerCase()}).join(' · ')
  +'. Preview as changes the adapter map below; the frame always shows the theme\u2019s exact frontend as supplied — header, hero, type and sections unchanged.</p>'
  +'<div class="thm-stage">'+(REAL_THEME[t.id]
     ?'<iframe class="real-frame'+(THEME_UI.device==='mobile'?' mob':'')+'" src="'+REAL_THEME[t.id]
      +'" title="'+esc(t.name)+' real theme frontend" loading="lazy"></iframe>'
     :'<img src="'+t.img+'" alt="'+esc(t.name)+' theme preview" style="width:100%;border-radius:14px;display:block">'
      +'<p style="color:var(--mut);font-size:12.5px;margin:10px 2px 0">The '+esc(t.name)
      +' frontend was not inside the theme zips (only this preview image), so there is no real file to run yet. '
      +'Send its folder and it will open here exactly like the other themes.</p>')
   +'</div>'
  +secHead('How '+t.name+' moulds to '+nicheBase(pn).label)
  +adapterMapHTML(pn)
  +secHead('Install & isolation')
  +kv('Theme',t.name+' · '+t.kind+' · born for '+t.origin)
  +kv('Install namespace',inst?esc(inst.id):esc(themeInstallId(t))+' (created on apply)')
  +kv('Business',esc(S.biz.name)+' · '+niche().label+' · '+niche().app)
  +kv('Settings','Accent, font & radius saved per business install — never shared')
  +kv('Data',esc(curAdapter().data)+' · only from '+niche().app)
  +(pn!==S.niche?'<div class="note" style="margin-top:12px">'+ic('info')
    +'<span>You are previewing the <b>'+nicheBase(pn).label+'</b> mould. Applying installs '+t.name
    +' on <b>'+esc(S.biz.name)+'</b> with its own '+niche().label+' adapter — other businesses keep their own theme, settings and data.</span></div>':'')
  +'<div class="note" style="margin-top:12px">'+ic('info')
  +'<span>This is the theme\u2019s own frontend file running unchanged (demo catalogue where the theme ships one). '
  +'In production the same contract + adapter runs on the server: theme sections render the niche catalogue, workflow and checkout/booking of the active business only.</span></div>';
 pageDetail(t.name+' theme preview',t.desc,body,
  '<button class="btn ghost" data-act="closeSheet">Close</button>'
  +'<button class="btn ghost"'+actAttr('bOpenThemeInBuilder',t.name)+'>Edit in builder</button>'
  +(S.siteTheme===t.name
    ?'<button class="btn"'+actAttr('go','builder',null,null,'closeSheet')+'>Open live editor</button>'
    :'<button class="btn"'+actAttr('applySiteTheme',t.name)+'>Apply to '+esc(S.biz.name)+'</button>'));
}
function applySiteTheme(name){
 var inst=applyThemeInstall(name),ad=curAdapter();
 closeSheet();renderAll();
 toast(inst.theme+' applied to '+S.biz.name+' · '+niche().label+' adapter: '
  +ad.catalogue.toLowerCase()+' · '+ad.flow.toLowerCase()+'. Other businesses unchanged.');
}

VIEWS.website=function(){
 var n=niche();
 var h=head('Website','globe',
   {label:'Open builder',short:'Builder',icon:'layout',fn:'go:builder'},
   {label:'Themes',icon:'palette',fn:'go:themes'},
   [{label:'Enquiries inbox',icon:'mail',fn:'go:enquiries'},{label:'Revenue',icon:'chart',fn:'go:revenue'}]);
 h+=summary('Online revenue · 30 days',inr(siteRev()),S.siteOrders.toLocaleString('en-IN')+' orders · 9 to fulfil','go:revenue');
 h+='<div class="appearance-row"><span><b>Appearance</b><small>Dashboard &amp; website preview</small></span>'
  +appearanceSegHTML('Website appearance')+'</div>';
 h+=secHead('Your websites','New website','bNewProject');
 h+='<div class="proj-grid">'+B.projects.map(function(p){
   var t=themeByName(p.theme);
   return '<div class="proj-card"><div class="proj-prev">'
    +'<img src="'+t.img+'" alt="'+esc(p.theme)+' theme preview" loading="lazy">'
    +'<span class="pp-badge">'+esc(p.theme)+' · '+n.label+' adapter</span></div>'
    +'<div class="proj-meta"><b>'+esc(p.name)+'</b> '+(B.projectId===p.id?pill('Open in builder','black'):'')
    +'<div style="color:var(--mut);font-size:12px;margin:3px 0 9px">/s/'+esc(p.slug)+' · '+esc(p.theme)+' · '+esc(p.published)+' · edited '+esc(p.updated)+'</div>'
    +'<div class="bld-row"><button class="btn sm"'+actAttr('bOpenProject',p.id)+'>Edit in builder</button>'
    +'<button class="btn sm ghost"'+actAttr('bThemeEdit',p.theme)+'>Edit theme</button>'
    +'<button class="btn sm ghost"'+actAttr('bDupProject',p.id)+'>Duplicate</button>'
    +'<button class="btn sm ghost"'+actAttr('bRenameProject',p.id)+'>Rename</button>'
    +'<button class="btn sm ghost"'+actAttr('bDeleteProject',p.id)+' style="color:var(--red)">Delete</button></div></div></div>';
 }).join('')+'</div>';
 h+='<label class="btn ghost" style="margin-top:12px;cursor:pointer">'+ic('download','sm')+'Restore draft backup<input type="file" accept="application/json,.json" data-input="bRestore" style="display:none" aria-label="Restore draft backup"></label>';
 h+=secHead('Domain & publishing');
 h+='<div class="lrow"><span class="tile">'+ic('link')+'</span><span class="grow"><b>'+esc(S.domain)+'</b><small>'+(S.domainConnected?'Connected · SSL active':'Not connected yet')+'</small></span>'
  +pill(S.domainConnected?'Connected':'Pending',S.domainConnected?'green':'amber')
  +'<button class="btn sm ghost" data-act="domainForm">'+(S.domainConnected?'Change':'Connect')+'</button></div>'
  +'<div class="lrow"><span class="tile">'+ic('globe')+'</span><span class="grow"><b>/s/'+esc(bProj().slug)+'</b><small>Published address · '+esc(bProj().published)+' · theme '+esc(S.siteTheme)+'</small></span>'
  +pill(S.sitePublished?'Live':'Draft',S.sitePublished?'green':'amber')
  +'<button class="btn sm '+(S.sitePublished?'ghost':'')+'" data-act="publishSite">'+(S.sitePublished?'Unpublish':'Publish')+'</button></div>';
 h+=secHead('Builder','Open builder','go:builder');
 h+=lrow('layout','Visual editor','Drag blocks, layers, device styles, inspector',pill('v30','blue'),'go:builder')
  +lrow('doc','Pages & templates',bProj().pages.length+' pages · Home, Shop, About, Contact',pill('Edit','grey'),'bGoTab:pages')
  +lrow('box',curAdapter().catalogueTitle,'CMS · '+curAdapter().binding+' synced from '+n.app,pill('Synced','green'),'bGoTab:cms')
  +lrow('menu','Menus & header','Navigation, announcement, cart & search',pill('Edit','grey'),'bGoTab:menus')
  +lrow('palette','Branding & fonts','Accent, type, corners — every theme',pill('Brand','grey'),'bGoTab:brand')
  +lrow('layers','Versions & export','Snapshot, restore, rollback, HTML & Next.js',pill(bProj().published,'grey'),'bVersions')
  +lrow('mail','Enquiries inbox','Messages from your published forms',pill(B.enquiries.filter(function(e){return !e.read&&!e.archived}).length+' unread','blue'),'go:enquiries');
 h+=secHead('Themes','All 12 themes','go:themes');
 h+=lrow('palette','Live theme · '+esc(S.siteTheme),'Moulded for '+n.label+': '+curAdapter().catalogue+' · '+curAdapter().flow+' · install '+esc(themeInstallId(themeByName(S.siteTheme))),pill('Adapter on','blue'),'go:themes');
 h+=themeCards(4);
 h+=secHead('Manage website');
 h+=lrow('cart','Online orders','9 to fulfil · sync to '+n.app,pill('9 new','blue'),'siteOrders')
  +toggleRow('site_orders','Accept online orders')
  +toggleRow('site_pickup','Store pickup')
  +toggleRow('site_delivery','Home delivery')
  +lrow('gear','Website settings','Payments, delivery zones, taxes',pill('Razorpay','grey'),'siteSettings');
 h+='<div class="note" style="margin-top:14px">'+ic('info')+'<span>Builder is a <b>preview simulation</b> of AUZslab Visual Builder v30. Real theme editing needs the server tenant/theme-install mapping, shared login and schema adapters preserving product, cart and checkout references.</span></div>';
 return h;
};
function publishSite(){S.sitePublished=!S.sitePublished;renderAll();toast(S.sitePublished?'Website published — live at '+S.domain+' (sample)':'Website unpublished (draft)')}
function domainForm(){
 openSheet(sheetHead('Connect your domain','Point your domain to AUZslab, SSL is automatic.')
  +field('Domain','dom_in',S.domain,'yourstore.in')
  +kv('DNS record','CNAME → sites.auzslab.in')+kv('SSL','Automatic after connection')
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="saveDomain">Connect domain</button></div>');
}
function saveDomain(){
 var v=$('dom_in').value.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
 if(!v||v.indexOf('.')<0){toast('Enter a valid domain like yourstore.in');return}
 S.domain=v;S.domainConnected=true;closeSheet();renderAll();toast(v+' connected — SSL active (sample)');
}
function builderSection(name){B.tab='layers';go('builder');toast(name+' — select its block on the canvas')}
function sitePages(){
 pageDetail('Pages','Website pages',
  ['Home','Shop','About us','Contact','Delivery & returns','Privacy policy'].map(function(pg,i){
    return lrow('doc',pg,i===0?'Homepage':'Published',pill('Live','green'),'toast:'+pg+' page editor (sample)');
  }).join(''),
  '<button class="btn" data-act="closeSheet">Done</button>');
}
function siteOrders(){
 pageDetail('Online orders','Sync to '+niche().app+' · counted once',
  [['#W-331','Kavita Rao · pickup',inr(1799),'To fulfil','amber'],['#W-330','Meera Joshi · delivery',inr(3299),'To fulfil','amber'],['#W-329','Rahul Singh · pickup',inr(2499),'Completed','green']]
  .map(function(o){return '<div class="lrow"><span class="grow"><b>'+o[0]+'</b><small>'+o[1]+'</small></span><span class="end"><span class="amt">'+o[2]+'</span>'+pill(o[3],o[4])+'</span></div>'}).join(''),
  '<button class="btn ghost"'+actAttr('go','revenue',null,null,'closeSheet')+'>Revenue</button><button class="btn" data-act="closeSheet">Done</button>');
}
function siteSettings(){
 pageDetail('Website settings','',
  kv('Payments','UPI & cards via Razorpay')+kv('Delivery zones','Jaipur · 0–10 km')
  +kv('Taxes','GST included in prices')+kv('Domain',S.domain)+kv('Theme',S.siteTheme),
  '<button class="btn" data-act="closeSheet">Done</button>');
}

/* ================= AUZslab Visual Builder v30 — preview simulation =================
   Mirrors the supplied Next.js builder: projects, canvas drag/drop, layers,
   device styles, pages/templates, reusable components, media, CMS binding,
   menus/header, branding/fonts, links/actions, undo/redo, autosave/retry/
   backup, preview, publish /s/slug, versions, HTML + Next.js export,
   enquiries inbox, and editing an existing theme install.
   Simulated in-session only: real use needs the server tenant/theme-install
   mapping, shared login handoff and schema adapters that preserve product,
   cart and checkout references (see builder v30 README). */
var _bid=100;
function bid(p){return p+(++_bid)}
function blk(type,title,text,extra){var b={id:bid('b'),type:type,title:title||'',text:text||'',visible:true,w:100,pad:20,bg:'',align:'left',fs:0,bind:'',ref:'',link:'',action:'',img:'',nest:0,bold:false,font:'',radius:null,alt:'',fit:'cover',x:0,y:0,cssClass:'',btnLabel:'',hiddenEls:[],resp:null,respManual:null,h:0};if(extra)for(var k in extra)b[k]=extra[k];return b}
function seedPages(nicheLabel,nicheId){
 var ad=adapterFor(nicheId||'retail'),app=nicheBase(nicheId||'retail').app;
 return [
  {id:'home',name:'Home',slug:'/',home:true,blocks:[
   blk('header','Header','',{pad:0}),
   blk('hero',ad.heroTitle,ad.heroText,{align:'center',pad:34,btnLabel:ad.cta}),
   blk('products',ad.catalogueTitle,'Synced from '+app+' — prices & availability stay live.',{bind:ad.binding,ref:ad.ref}),
   blk('offer',ad.offerTitle,'Ends Sunday. In store and online.',{align:'center',bg:'#1a1a1a'}),
   blk('form',ad.formTitle,'We reply on WhatsApp within a few hours.',{ref:'form:enquiry'}),
   blk('footer','Footer','',{pad:0})]},
  {id:'shop',name:ad.nav[1],slug:'/shop',blocks:[
   blk('header','Header','',{pad:0}),
   blk('heading',ad.catalogueTitle,ad.data+'.',{}),
   blk('products',ad.catalogueTitle,'',{bind:ad.binding,ref:ad.ref}),
   blk('footer','Footer','',{pad:0})]},
  {id:'about',name:'About us',slug:'/about',blocks:[
   blk('header','Header','',{pad:0}),
   blk('heading','Our story','Family-run since 2016.',{}),
   blk('text','Visit us','Open 10 AM – 9 PM, every day. WhatsApp us for sizes, bookings and orders.',{}),
   blk('image','Store photo','',{img:''}),
   blk('footer','Footer','',{pad:0})]},
  {id:'contact',name:'Contact',slug:'/contact',blocks:[
   blk('header','Header','',{pad:0}),
   blk('heading','Contact','Call, WhatsApp or send an enquiry.',{}),
   blk('form',ad.formTitle,'',{ref:'form:enquiry'}),
   blk('footer','Footer','',{pad:0})]}
 ];
}
var B={
 device:'desktop',tab:'add',insp:'content',preview:false,mode:'visual',selEl:null,mpanel:'left',addSearch:'',layerSearch:'',place:'end',layoutMode:'flow',multiPage:false,
 projectId:'p1',pageId:'home',sel:null,saved:'Saved',dirty:false,
 brand:{accent:'#1a1a1a',font:'Inter',radius:12,logoText:''},
 menu:[{label:'Home',page:'home'},{label:'Shop',page:'shop'},{label:'About',page:'about'},{label:'Contact',page:'contact'}],
 header:{sticky:true,cart:true,search:true,announce:'Free pickup in store · Festive sale up to 40% off'},
 projects:[
  {id:'p1',name:'Demo Fashion Store',slug:'demostore',theme:'Minimal',install:'b-retail:minimal',published:'v12',domain:'demostore.in',updated:'Today',pages:null},
  {id:'p2',name:'Festive landing page',slug:'demostore-festive',theme:'Classic',install:'b-retail:classic',published:'Draft',domain:'—',updated:'Yesterday',pages:null},
  {id:'p3',name:'New store — coming soon',slug:'demostore-new',theme:'June',install:'b-retail:june',published:'Draft',domain:'—',updated:'9 Dec',pages:null}
 ],
 versions:[
  {id:'v12',label:'v12 · Published',when:'Today 11:20 AM',kind:'release',snap:null},
  {id:'v11',label:'v11 · Snapshot',when:'Yesterday 6:04 PM',kind:'snapshot',snap:null},
  {id:'v10',label:'v10 · Published',when:'12 Dec',kind:'release',snap:null}
 ],
 reusable:[
  {id:'r1',name:'Offer banner',type:'offer',title:'Weekend offer · 15% off',text:'Saturday & Sunday only.'},
  {id:'r2',name:'Enquiry form',type:'form',title:'Send an enquiry',text:'We reply on WhatsApp.'}
 ],
 media:[
  {id:'m1',name:'Store front',c:'#005bd3'},{id:'m2',name:'New arrivals',c:'#12a150'},
  {id:'m3',name:'Festive edit',c:'#b25e09'},{id:'m4',name:'Team photo',c:'#7d5ba6'}
 ],
 enquiries:[
  {id:'e1',name:'Kavita Rao',email:'kavita@example.com',phone:'+91 98XXX 44110',msg:'Do you have the blue kurta in size M? Can I pick it up today?',when:'Today 10:42 AM',read:false,archived:false,page:'Home · enquiry form',release:'v12'},
  {id:'e2',name:'Rahul Singh',email:'rahul@example.com',phone:'+91 98XXX 90210',msg:'Bulk order for 40 staff uniforms — please share prices.',when:'Yesterday 4:15 PM',read:false,archived:false,page:'Contact · enquiry form',release:'v12'},
  {id:'e3',name:'Meera Joshi',email:'meera@example.com',phone:'',msg:'What are your Sunday timings?',when:'12 Dec',read:true,archived:false,page:'Home · enquiry form',release:'v10'}
 ],
 enqFilter:'All',enqOpen:null,cms:null,cmsFields:null,
 backend:{tab:'document',pending:null,draft:null,cssDraft:null,jsDraft:null,errors:[],applied:'',
  schema:{version:3,blockTypes:['header','hero','heading','text','button','image','products','offer','form','gallery','testimonials','faq','spacer','footer'],
   required:['id','type','title'],limits:{widthMin:40,widthMax:100,paddingMax:60,titleMax:140},
   bindings:['Products','Services','Menu','Classes','Plans','Appointments','Testimonials','FAQs']},
  api:{url:'https://api.auzslab.in/webhooks/website',method:'POST',secret:'whsec_••••••••',
   events:{enquiry:true,publish:true,order:true},log:[]},
  code:{css:'.site-hero h2{letter-spacing:-.03em}\n.site-btn{box-shadow:0 4px 14px rgba(0,0,0,.18)}',
   js:'// Runs on the published site only\nconsole.log("AUZslab site ready");'},
  contract:{hero:'hero-banner',heading:'section-heading',text:'rich-text',button:'cta-button',image:'media-image',
   products:'product-grid',offer:'promo-banner',form:'enquiry-form',gallery:'media-gallery',
   testimonials:'reviews',faq:'faq-accordion',spacer:'spacer',header:'site-header',footer:'site-footer'}},
 undo:[],redo:[],failNextSave:false
};
B.projects.forEach(function(p){p.pages=seedPages('Retail store','retail')});
B.brand={accent:'#1a1a1a',font:'Inter',radius:12,logoText:''};
function bProj(){return B.projects.filter(function(p){return p.id===B.projectId})[0]||B.projects[0]}
function bPage(){var p=bProj();return p.pages.filter(function(x){return x.id===B.pageId})[0]||p.pages[0]}
function bBlocks(){return bPage().blocks}
function bSel(){return bBlocks().filter(function(b){return b.id===B.sel})[0]||null}
function bSnap(){return JSON.stringify({pages:bProj().pages,brand:B.brand,menu:B.menu,header:B.header,
 cms:B.cms,cmsFields:B.cmsFields,backend:{schema:B.backend.schema,api:B.backend.api,code:B.backend.code,contract:B.backend.contract}})}
function bPushUndo(){B.undo.push(bSnap());if(B.undo.length>40)B.undo.shift();B.redo=[]}
function bRestore(json){var d=JSON.parse(json);
 if(Array.isArray(d)){bProj().pages=d}
 else{bProj().pages=d.pages;if(d.brand)B.brand=d.brand;if(d.menu)B.menu=d.menu;if(d.header)B.header=d.header;
  if(d.cms)B.cms=d.cms;if(d.cmsFields)B.cmsFields=d.cmsFields;
  if(d.backend){B.backend.schema=d.backend.schema;B.backend.api=d.backend.api;B.backend.code=d.backend.code;B.backend.contract=d.backend.contract}}
 B.backend.pending=null;B.backend.draft=null;B.backend.cssDraft=null;B.backend.jsDraft=null;
 if(!bPage())B.pageId=bProj().pages[0].id;if(B.sel&&!bSel()){B.sel=null;B.selEl=null}}
function bEnsure(b){
 if(!b.hiddenEls)b.hiddenEls=[];if(b.btnLabel==null)b.btnLabel='';if(!b.respManual)b.respManual={};
 if(b.x==null)b.x=0;if(b.y==null)b.y=0;if(b.h==null)b.h=0;
 if(!b.resp)b.resp={desktop:{w:b.w,pad:b.pad},tablet:{w:Math.min(100,b.w<100?b.w+8:100),pad:Math.max(12,b.pad-4)},
  mobile:{w:b.w>=70?100:Math.min(100,b.w+20),pad:Math.max(10,b.pad-8)}};
 return b;
}
function bAutoAdjust(b){
 bEnsure(b);
 var lim=B.backend.schema.limits||{widthMin:40,widthMax:100,paddingMax:60};
 b.w=Math.max(lim.widthMin,Math.min(lim.widthMax,b.w||100));
 b.pad=Math.max(0,Math.min(lim.paddingMax,b.pad||0));
 b.x=Math.max(-80,Math.min(80,b.x||0));b.y=Math.max(-60,Math.min(120,b.y||0));
 if(!b.respManual.tablet)b.resp.tablet={w:Math.min(100,b.w<100?b.w+8:100),pad:Math.max(12,b.pad-4)};
 if(!b.respManual.mobile)b.resp.mobile={w:b.w>=70?100:Math.min(100,b.w+20),pad:Math.max(10,b.pad-8)};
 b.resp.desktop={w:b.w,pad:b.pad};
 if((b.type==='products')&&!b.bind)b.bind=bCatalogue();
 if(b.type==='testimonials'&&!b.bind)b.bind='Testimonials';
 if(b.type==='faq'&&!b.bind)b.bind='FAQs';
 if(b.type==='form'&&!b.ref)b.ref='form:enquiry';
 b.schemaV=B.backend.schema.version;
 return b;
}
function bAutoAll(){bProj().pages.forEach(function(pg){pg.blocks.forEach(bAutoAdjust)})}
function bResp(b){bEnsure(b);return b.resp[B.device]||b.resp.desktop}
function bFs(b){if(!b.fs)return 0;return Math.round(b.fs*(B.device==='mobile'?0.72:B.device==='tablet'?0.86:1))}
function bCms(){if(!B.cms){B.cms=JSON.parse(JSON.stringify(BCMS));
  B.cmsFields={};Object.keys(BCMS).forEach(function(k){
   B.cmsFields[k]=[{name:'title',type:'text',required:true},{name:'subtitle',type:'text',required:false},
    {name:'image',type:'image',required:false},{name:'price',type:'money',required:k==='Products'||k==='Services'}]})}
 return B.cms}
function bHidden(b,el){return bEnsure(b).hiddenEls.indexOf(el)>-1}
function bElAttr(b,el,label,extra){
 var sel=B.sel===b.id&&B.selEl===el&&!B.preview;
 return ' data-el="'+el+'" data-el-label="'+esc(label)+'" data-blk-ref="'+b.id+'"'
  +(sel?' class="el-sel"':'')+(extra||'');
}
function bSelLabel(){
 var b=bSel();if(!b)return '';
 if(!B.selEl)return bTypeName(b.type)+' section';
 var el=document.querySelector('[data-blk-ref="'+b.id+'"][data-el="'+B.selEl+'"]');
 return el?el.getAttribute('data-el-label'):B.selEl;
}
function bChanged(msg){bAutoAll();B.dirty=true;B.saved='Saving…';renderAll();setTimeout(function(){
  if(B.failNextSave){B.failNextSave=false;B.saved='Save failed';renderAll();toast('Autosave failed — tap Retry save (sample)');return}
  B.dirty=false;B.saved='Saved · just now';var el=document.querySelector('.bld-saved');if(el)el.innerHTML='<span class="dotok"></span>'+B.saved;
 },650);if(msg)toast(msg)}
var BCOMP=[
 ['hero','Hero','layout','Headline, text & button'],
 ['heading','Heading','edit','Section title'],
 ['text','Text','doc','Paragraph'],
 ['button','Button','arrow','Link or action'],
 ['image','Image','eye','From media library'],
 ['products','Products / catalogue','box','Synced · CMS bound'],
 ['offer','Offer banner','mega','Sale strip'],
 ['form','Enquiry form','mail','Name, email, message'],
 ['gallery','Gallery','grid','Image grid'],
 ['testimonials','Testimonials','star','Customer reviews'],
 ['faq','FAQ','help','Questions & answers'],
 ['spacer','Spacer','layers','Breathing room']
];
var BSECTIONS=[
 ['hero','Ready-made hero','layout'],['products','Best sellers section','box'],
 ['form','Enquiry form section','mail'],['testimonials','Reviews section','star']
];
function bTypeName(t){var f=BCOMP.filter(function(c){return c[0]===t})[0];return f?f[1]:(t==='header'?'Header':t==='footer'?'Footer':t)}
function bTypeIcon(t){var f=BCOMP.filter(function(c){return c[0]===t})[0];return f?f[2]:(t==='header'?'layout':t==='footer'?'doc':'box')}
var BCMS={
 'Products':[['Kinetic Bloom Tee','₹1,699 · 4 variants'],['Afterimage Graphic Tee','₹1,499 · 4 variants'],['Everyday Kurta','₹999 · 6 variants']],
 'Services':[['Haircut & styling','₹499 · 45 min'],['Bridal package','₹9,999 · 3 hrs'],['Beard trim','₹199 · 20 min']],
 'Menu':[['Cold brew','₹249 · café'],['Grilled sandwich','₹299 · veg'],['Choco dessert','₹199 · popular']],
 'Classes':[['Hip-hop · Mon / Wed','₹2,500 / month'],['Classical · Tue / Thu','₹2,000 / month'],['Free trial','Saturday · 5 PM']],
 'Plans':[['Monthly plan','₹1,500 / month'],['Annual plan','₹12,000 / year'],['Personal training','₹8,000 / month']],
 'Appointments':[['General consult','₹500 · 20 min'],['Dental checkup','₹300 · 30 min'],['Health package','₹1,999 · full body']],
 'Testimonials':[['“Best store in the area.”','Kavita R. · 5★'],['“Quick pickup, great fit.”','Rahul S. · 5★'],['“Staff helped with sizes.”','Meera J. · 4★']],
 'FAQs':[['Do you deliver?','Yes, within 10 km.'],['Returns?','7 days, with bill.'],['Timings?','10 AM – 9 PM daily.']]
};
function bCatalogue(){return curAdapter().binding}
function bEditable(b,field,tag,cls,style){
 var label=bTypeName(b.type)+' '+(field==='title'?'title':'text');
 var sel=B.sel===b.id&&B.selEl===field&&!B.preview;
 var attrs=(cls||sel?' class="'+(cls||'')+(sel?(cls?' ':'')+'el-sel':'')+'"':'')
  +(style?' style="'+style+'"':'');
 if(B.preview)return '<'+tag+attrs+'>'+esc(b[field]||'')+'</'+tag+'>';
 return '<'+tag+attrs+' data-el="'+field+'" data-el-label="'+esc(label)+'" data-blk-ref="'+b.id+'"'
  +' data-edit="'+b.id+'" data-field="'+field+'" title="Double-click to edit text">'+esc(b[field]||'')+'</'+tag+'>';
}
function bElSpan(b,el,label,text,cls,style){
 var sel=B.sel===b.id&&B.selEl===el&&!B.preview;
 return '<span'+(cls||sel?' class="'+(cls||'')+(sel?(cls?' ':'')+'el-sel':'')+'"':'')
  +(style?' style="'+style+'"':'')
  +(B.preview?'':' data-el="'+el+'" data-el-label="'+esc(label)+'" data-blk-ref="'+b.id+'" title="Double-click to edit"')
  +'>'+esc(text)+'</span>';
}
function bBlockInner(b){
 bEnsure(b);
 var acc=B.brand.accent,rad=B.brand.radius;
 if(b.type==='header'){
  return (!bHidden(b,'announce')&&B.header.announce
    ?'<div class="site-ann"'+(B.preview?'':bElAttr(b,'announce','Announcement bar'))+'>'+esc(B.header.announce)+'</div>':'')
   +'<div class="site-head"'+(B.header.sticky?' style="position:sticky;top:0;background:inherit;z-index:5"':'')+'>'
   +bElSpan(b,'logo','Logo',B.brand.logoText||S.biz.name,'','font-weight:750;font-size:15px')
   +'<nav>'+B.menu.map(function(m,i){return bElSpan(b,'nav:'+i,'Menu · '+m.label,m.label)}).join('')
   +(B.header.search?bElSpan(b,'search','Search icon','Search'):'')
   +(B.header.cart?bElSpan(b,'cart',curAdapter().headerAction+' button',curAdapter().headerAction):'')
   +'</nav></div>';
 }
 if(b.type==='footer'){
  var links=['Delivery & returns','Privacy','WhatsApp us','10 AM – 9 PM'];
  return '<div class="site-foot">'
   +bElSpan(b,'logo','Footer logo',B.brand.logoText||S.biz.name,'','font-weight:750')
   +bElSpan(b,'domain','Domain',S.domain)
   +links.map(function(l,i){return bHidden(b,'flink:'+i)?'':bElSpan(b,'flink:'+i,'Footer link',l)}).join('')
   +'</div>';
 }
 if(b.type==='hero'){
  return '<div class="site-hero" style="text-align:'+b.align+'">'
   +(bHidden(b,'title')?'':bEditable(b,'title','h2','',bFs(b)?'font-size:'+bFs(b)+'px':''))
   +(bHidden(b,'text')?'':bEditable(b,'text','p'))
   +(bHidden(b,'button')?'':bElSpan(b,'button','Hero button',b.btnLabel||curAdapter().cta,'site-btn','background:'+acc+';border-radius:'+rad+'px'))
   +'</div>';
 }
 if(b.type==='heading'||b.type==='text'){
  return '<div class="site-sec" style="text-align:'+b.align+'">'
   +(bHidden(b,'title')?'':bEditable(b,'title','h3','',bFs(b)?'font-size:'+bFs(b)+'px':''))
   +(bHidden(b,'text')?'':bEditable(b,'text','p'))+'</div>';
 }
 if(b.type==='button'){
  return '<div class="site-sec" style="text-align:'+b.align+'">'
   +(bHidden(b,'button')?'':bElSpan(b,'button','Button',b.title||'Button','site-btn','background:'+acc+';border-radius:'+rad+'px'))
   +(!B.preview&&(b.link||b.action)?'<div style="color:#888;font-size:11px;margin-top:6px">'+esc(b.action?('Action: '+b.action):('Links to '+b.link))+'</div>':'')
   +'</div>';
 }
 if(b.type==='image'||b.type==='gallery'){
  var isel=B.sel===b.id&&B.selEl==='image'&&!B.preview;
  var iattrs=B.preview?'':' data-el="image" data-el-label="'+(b.type==='gallery'?'Gallery image':'Image')+'" data-blk-ref="'+b.id+'"';
  if(b.img)return '<div class="site-img'+(isel?' el-sel':'')+'"'+iattrs+(b.h?' style="height:'+b.h+'px"':'')+'><img src="'+esc(b.img)+'" alt="'+esc(b.alt||b.title||'Website image')+'" style="object-fit:'+(b.fit||'cover')+'"></div>';
  var m=B.media[0];
  return '<div class="site-img'+(isel?' el-sel':'')+'"'+iattrs+' style="background:linear-gradient(135deg,'+(m?m.c:'#888')+',#1a1a1a)'+(b.h?';height:'+b.h+'px':'')+'">'+esc(b.title||'Image')+'</div>';
 }
 if(b.type==='products'||b.type==='testimonials'||b.type==='faq'){
  var coll=b.bind||(b.type==='testimonials'?'Testimonials':b.type==='faq'?'FAQs':bCatalogue());
  var rows=bCms()[coll]||bCms().Products;
  return '<div class="site-sec" style="padding-bottom:2px">'
   +(bHidden(b,'title')?'':bEditable(b,'title','h3'))
   +(bHidden(b,'text')?'':bEditable(b,'text','p'))
   +(!B.preview?'<div style="margin-top:6px"><span'+bElAttr(b,'binding','Data binding · '+coll)+' style="display:inline-block">'+pill('CMS · '+coll,'blue')+'</span>'
     +(b.ref?' '+pill(b.ref,'grey'):'')+'</div>':'')+'</div>'
   +'<div class="site-grid">'+rows.map(function(r,i){
     var csel=B.sel===b.id&&B.selEl==='card:'+i&&!B.preview;
     return '<div class="site-card'+(csel?' el-sel':'')+'"'
      +(B.preview?'':' data-el="card:'+i+'" data-el-label="Card · '+esc(r[0])+'" data-blk-ref="'+b.id+'" data-coll="'+esc(coll)+'"')+'>'
      +'<div class="ph" style="background:linear-gradient(135deg,'+['#005bd3','#12a150','#b25e09'][i%3]+',#1a1a1a)">'+ic(b.type==='faq'?'help':b.type==='testimonials'?'star':'box','lg')+'</div>'
      +'<div class="cm">'
      +'<b'+(B.preview?'':bElAttr(b,'card-title:'+i,'Card title',' data-coll="'+esc(coll)+'"'))+'>'+esc(r[0])+'</b>'
      +'<small'+(B.preview?'':bElAttr(b,'card-sub:'+i,'Card subtitle',' data-coll="'+esc(coll)+'"'))+'>'+esc(r[1])+'</small>'
      +'</div></div>';
   }).join('')+'</div>';
 }
 if(b.type==='offer'){
  return '<div style="background:'+(b.bg||'#1a1a1a')+';color:#fff;text-align:'+b.align+';padding:22px 18px">'
   +(bHidden(b,'title')?'':bEditable(b,'title','div','','font-size:19px;font-weight:750;letter-spacing:-.01em'))
   +(bHidden(b,'text')?'':bEditable(b,'text','div','','opacity:.8;font-size:13px;margin-top:3px'))+'</div>';
 }
 if(b.type==='form'){
  function inp(el,label,ph,type){
   if(bHidden(b,el))return '';
   var sel=B.sel===b.id&&B.selEl===el&&!B.preview;
   return '<input'+(sel?' class="el-sel"':'')+' name="'+el.split(':')[1]+'" type="'+type+'" placeholder="'+ph+'" aria-label="'+label+'" '
    +(B.preview?'':'readonly data-el="'+el+'" data-el-label="'+label+'" data-blk-ref="'+b.id+'"')+'>';
  }
  return '<div class="site-sec" style="padding-bottom:0">'
   +(bHidden(b,'title')?'':bEditable(b,'title','h3'))
   +(bHidden(b,'text')?'':bEditable(b,'text','p'))+'</div>'
   +'<form class="site-form" data-enquiry-form="'+b.id+'">'
   +inp('input:name','Name field','Your name','text')
   +inp('input:email','Email field','Email','email')
   +(bHidden(b,'input:message')?'':'<textarea'+(B.sel===b.id&&B.selEl==='input:message'&&!B.preview?' class="el-sel"':'')
     +' name="msg" rows="3" placeholder="Your message" aria-label="Message field" '
     +(B.preview?'':'readonly data-el="input:message" data-el-label="Message field" data-blk-ref="'+b.id+'"')+'></textarea>')
   +(bHidden(b,'submit')?'':'<button type="submit" class="site-btn'+(B.sel===b.id&&B.selEl==='submit'&&!B.preview?' el-sel':'')+'" '
     +'style="background:'+acc+';border-radius:'+rad+'px;justify-content:center"'
     +(B.preview?'':' data-el="submit" data-el-label="Submit button" data-blk-ref="'+b.id+'"')+'>'+esc(b.btnLabel||'Send enquiry')+'</button>')
   +'</form>';
 }
 if(b.type==='spacer'){
  var ssel=B.sel===b.id&&B.selEl==='spacer'&&!B.preview;
  return '<div'+(ssel?' class="el-sel"':'')+(B.preview?'':' data-el="spacer" data-el-label="Spacer" data-blk-ref="'+b.id+'"')
   +' style="height:'+Math.max(14,bResp(b).pad)+'px"></div>';
 }
 return '<div class="site-sec">'+bEditable(b,'title','h3')+bEditable(b,'text','p')+'</div>';
}
function bFloatHTML(){
 var b=bSel();if(!b||B.preview||B.multiPage)return '';
 return '<div class="bld-float" id="bFloat" role="toolbar" aria-label="Selected element tools">'
  +'<span class="fgrip" data-drag-block="'+b.id+'" title="Drag to move · snaps to guides" aria-label="Drag to move">'+ic('menu','sm')+'</span>'
  +'<span class="flabel">'+esc(bSelLabel())+'</span><span class="fsep"></span>'
  +'<button data-act="bElEdit" title="Edit text inline" aria-label="Edit text inline">'+ic('edit','sm')+'</button>'
  +'<button data-act="bBold" title="Bold" aria-label="Bold"><b>B</b></button>'
  +'<button data-act="bMoveSel" data-arg="-1" title="Move section up" aria-label="Move section up" style="transform:rotate(180deg)">'+ic('chevd','sm')+'</button>'
  +'<button data-act="bMoveSel" data-arg="1" title="Move section down" aria-label="Move section down">'+ic('chevd','sm')+'</button>'
  +'<button data-act="bSpacing" data-arg="-4" title="Less spacing" aria-label="Less spacing">'+ic('minus','sm')+'</button>'
  +'<button data-act="bSpacing" data-arg="4" title="More spacing" aria-label="More spacing">'+ic('plus','sm')+'</button>'
  +'<span class="fsep"></span>'
  +'<button data-act="bElDuplicate" title="Duplicate" aria-label="Duplicate">'+ic('layers','sm')+'</button>'
  +'<button data-act="bElDelete" title="Delete" aria-label="Delete">'+ic('trash','sm')+'</button>'
  +'<button data-act="bMode" data-arg="backend" data-arg2="bindings" title="Backend bindings" aria-label="Backend bindings">'+ic('link','sm')+'</button>'
  +'</div>';
}
function bCanvasHTML(){
 var font=B.brand.font==='System'?'inherit':("'"+B.brand.font+"',sans-serif");
 var h='<div class="bld-canvaswrap" id="bCanvasWrap">';
 if(B.backend.code.css&&!B.preview)
  h+='<style>@scope (.bld-canvas){'+B.backend.code.css.replace(/<\/style/gi,'')+'}</style>';
 if(B.multiPage&&!B.preview){
  h+=bProj().pages.map(function(pg){
   return '<div class="bld-pagecap">'+ic('doc','sm')+esc(pg.name)+' <small style="color:var(--mut);font-weight:550">'+esc(pg.slug)+'</small>'
    +'<button'+actAttr('bPage',pg.id)+'>Edit page</button></div>'
    +'<div class="bld-canvas thm-canvas '+(B.device==='desktop'?'':B.device)+(resolvedTheme()==='dark'?' site-dark':' site-light')+'" data-theme-id="'+themeByName(bProj().theme).id+'" data-adapter="'+S.niche+'" style="'+thmVars(themeByName(bProj().theme))+';font-family:'+font+';margin-bottom:14px">'
    +pg.blocks.filter(function(b){return b.visible}).map(function(b){
       return '<div class="bld-blk" data-blk="'+b.id+'"'+actAttr('bSelectPage',pg.id,b.id)+' aria-label="'+esc(pg.name+' · '+bTypeName(b.type))+'">'+bBlockInner(b)+'</div>';
     }).join('')+'</div>';
  }).join('')+'</div>';
  return h;
 }
 h+=bFloatHTML()+'<div class="bld-guides" id="bGuides"></div>';
 h+='<div class="bld-canvas thm-canvas '+(B.device==='desktop'?'':B.device)+(B.preview?' preview':'')+(resolvedTheme()==='dark'?' site-dark':' site-light')+'" id="bCanvas" data-site-mode="'+resolvedTheme()+'" data-theme-id="'+themeByName(bProj().theme).id+'" data-adapter="'+S.niche+'" style="'+thmVars(themeByName(bProj().theme))+';font-family:'+font+'">';
 var xScale=B.device==='mobile'?0.35:B.device==='tablet'?0.7:1;
 bBlocks().forEach(function(b,i){
  bEnsure(b);
  if(!b.visible&&B.preview)return;
  var r=bResp(b),sel=B.sel===b.id&&!B.preview;
  h+='<div class="bld-drop" data-drop="'+i+'"></div>';
  h+='<div class="bld-blk'+(sel?' sel':'')+'" data-blk="'+b.id+'"'
   +(B.preview?'':' data-act="bSelect" data-arg="'+b.id+'"')
   +' style="width:'+r.w+'%;margin:0 auto;'
   +(b.type!=='header'&&b.type!=='footer'?'padding-top:'+Math.round(r.pad/2)+'px;padding-bottom:'+Math.round(r.pad/2)+'px;':'')
   +(b.bg&&b.type!=='offer'?'background:'+b.bg+';':'')+(!b.visible?'opacity:.35;':'')
   +(b.bold?'font-weight:700;':'')+(b.font?"font-family:'"+b.font+"',sans-serif;":'')
   +(b.radius!=null?'border-radius:'+b.radius+'px;overflow:hidden;':'')
   +((b.x||b.y)?'transform:translate('+Math.round(b.x*xScale)+'px,'+b.y+'px);':'')+'"'
   +' aria-label="'+esc(bTypeName(b.type)+' · '+(b.title||''))+'">'
   +'<span class="blktag" data-drag-block="'+b.id+'" title="Drag to move · snaps to guides">'+esc(bTypeName(b.type))+(b.nest?' · nested':'')+' · drag</span>'
   +bBlockInner(b)
   +(sel?'<span class="handle handle-r" data-resize="'+b.id+'" data-mode="r" title="Drag to resize width" aria-label="Drag to resize width"></span>'
        +'<span class="handle handle-b" data-resize="'+b.id+'" data-mode="b" title="Drag for spacing / height" aria-label="Drag for spacing"></span>'
        +'<span class="handle handle-t" data-resize="'+b.id+'" data-mode="t" title="Drag for spacing" aria-label="Drag for spacing"></span>'
        +'<span class="handle handle-c" data-resize="'+b.id+'" data-mode="c" title="Drag to resize width and spacing" aria-label="Drag to resize"></span>':'')
   +'</div>';
 });
 h+='<div class="bld-drop" data-drop="'+bBlocks().length+'"></div></div></div>';
 return h;
}
function bPositionToolbar(){
 var bar=document.getElementById('bFloat'),wrap=document.getElementById('bCanvasWrap');
 if(!bar||!wrap)return;
 var b=bSel();if(!b)return;
 var target=(B.selEl&&wrap.querySelector('[data-blk-ref="'+b.id+'"][data-el="'+B.selEl+'"]'))
  ||wrap.querySelector('[data-blk="'+b.id+'"]');
 if(!target)return;
 var wr=wrap.getBoundingClientRect(),tr=target.getBoundingClientRect();
 var left=tr.left-wr.left,top=tr.top-wr.top-bar.offsetHeight-10;
 left=Math.max(8,Math.min(left,wrap.clientWidth-bar.offsetWidth-8));
 top=Math.max(8,top);
 bar.style.left=left+'px';bar.style.top=top+'px';
}
function bLeftHTML(){
 var tabs=[['add','Add'],['layers','Sections'],['pages','Pages'],['media','Media'],['cms','CMS'],['menus','Menus'],['brand','Brand']];
 var h='<div class="bld-panel bside'+(B.mpanel==='left'?' sheetshow':'')+'"><div class="bld-tabs" role="tablist" aria-label="Builder panels">'
  +tabs.map(function(t){return '<button class="'+(B.tab===t[0]?'on':'')+'"'+actAttr('bTab',t[0])+' aria-pressed="'+(B.tab===t[0])+'">'+t[1]+'</button>'}).join('')
  +'</div><div class="bld-body">';
 if(B.tab==='add'){
  h+='<input class="bld-search" placeholder="Search blocks…" aria-label="Search building blocks" data-input="bAddSearch" value="'+esc(B.addSearch)+'">'
   +'<div class="phead" style="padding-left:2px">Place new section</div><div class="bld-place" role="group" aria-label="Place new section">'
   +[['start','Start'],['after','After selected'],['end','End']].map(function(o){
      return '<button class="'+(B.place===o[0]?'on':'')+'"'+actAttr('bPlace',o[0])+' aria-pressed="'+(B.place===o[0])+'">'+o[1]+'</button>';
    }).join('')+'</div>'
   +'<div class="phead" style="padding-left:2px">Building blocks · drag or tap</div>'
   +BCOMP.filter(function(c){return !B.addSearch||(c[1]+' '+c[3]).toLowerCase().indexOf(B.addSearch.toLowerCase())>-1}).map(function(c){
     return '<button class="bld-comp" draggable="true" data-drag-comp="'+c[0]+'"'+actAttr('bAdd',c[0])+'><span class="tile">'+ic(c[2])+'</span><span class="grow"><b>'+c[1]+'</b><small>'+c[3]+'</small></span>'+ic('plus','sm')+'</button>';
   }).join('')
   +'<div class="phead" style="padding-left:2px">Ready-made sections</div>'
   +BSECTIONS.filter(function(c){return !B.addSearch||c[1].toLowerCase().indexOf(B.addSearch.toLowerCase())>-1}).map(function(c){
     return '<button class="bld-comp" draggable="true" data-drag-comp="'+c[0]+'"'+actAttr('bAdd',c[0])+'><span class="tile">'+ic(c[2])+'</span><span class="grow"><b>'+c[1]+'</b><small>One undo step</small></span>'+ic('plus','sm')+'</button>';
   }).join('')
   +'<div class="phead" style="padding-left:2px">Reusable components</div>'
   +(B.reusable.length?B.reusable.map(function(r){
     return '<div class="bld-layer"><span class="grow"><b>'+esc(r.name)+'</b> <small style="color:var(--mut)">'+esc(bTypeName(r.type))+'</small></span><button class="mini"'+actAttr('bInsertReusable',r.id)+' aria-label="Insert '+esc(r.name)+'">'+ic('plus','sm')+'</button></div>';
   }).join(''):'<p style="color:var(--mut);font-size:12px">Select a block, then Save as reusable in the inspector.</p>');
 }
 if(B.tab==='layers'){
  h+='<input class="bld-search" placeholder="Find a section or element…" aria-label="Search layers" data-input="bLayerSearch" value="'+esc(B.layerSearch)+'">'
   +'<div class="phead" style="padding-left:2px">Sections · '+esc(bPage().name)+'</div>'
   +bBlocks().map(function(b,i){
     var cap=b.type==='header'?'Header':b.type==='footer'?'Footer':(i===1||bBlocks()[i-1].type==='header')?'Template':'';
     var match=!B.layerSearch||((b.title||'')+' '+b.text+' '+bTypeName(b.type)).toLowerCase().indexOf(B.layerSearch.toLowerCase())>-1;
     if(!match)return '';
     return (cap?'<div class="bld-groupcap">'+cap+'</div>':'')
      +'<div class="bld-layer'+(B.sel===b.id?' on':'')+(b.visible?'':' hiddenblk')+'" draggable="true" data-drag-layer="'+b.id+'" style="padding-left:'+(7+b.nest*16)+'px">'
      +ic(bTypeIcon(b.type),'sm')+'<button class="grow" style="text-align:left"'+actAttr('bSelect',b.id)+'>'+esc(b.title||bTypeName(b.type))+'</button>'
      +'<button class="mini"'+actAttr('bMove',b.id,-1)+' aria-label="Move up" style="transform:rotate(180deg)">'+ic('chevd','sm')+'</button>'
      +'<button class="mini"'+actAttr('bMove',b.id,1)+' aria-label="Move down">'+ic('chevd','sm')+'</button>'
      +'<button class="mini"'+actAttr('bNest',b.id)+' aria-label="Nest or unnest layer">'+ic('layers','sm')+'</button>'
      +'<button class="mini"'+actAttr('bToggleVis',b.id)+' aria-label="'+(b.visible?'Hide':'Show')+' layer">'+ic('eye','sm')+'</button></div>';
   }).join('')
   +'<p style="color:var(--mut);font-size:11.5px">Header and footer are shared on every page. Drag to reorder, nest keeps a block inside the section above it. Clear search to see all.</p>';
 }
 if(B.tab==='pages'){
  h+='<div class="phead" style="padding-left:2px">Pages<button class="more" data-act="bAddPage">+ Page</button></div>'
   +bProj().pages.map(function(p){
     return '<div class="bld-layer'+(B.pageId===p.id?' on':'')+'">'+ic('doc','sm')
      +'<button class="grow" style="text-align:left"'+actAttr('bPage',p.id)+'><b>'+esc(p.name)+'</b> <small style="color:var(--mut)">'+esc(p.slug)+'</small></button>'
      +(p.home?pill('Home','black'):'<button class="mini"'+actAttr('bSetHome',p.id)+' aria-label="Make homepage">'+ic('home','sm')+'</button>')
      +'<button class="mini"'+actAttr('bDupPage',p.id)+' aria-label="Duplicate page">'+ic('layers','sm')+'</button>'
      +(bProj().pages.length>1&&!p.home?'<button class="mini"'+actAttr('bDelPage',p.id)+' aria-label="Delete page">'+ic('trash','sm')+'</button>':'')
      +'</div>';
   }).join('')
   +'<div class="phead" style="padding-left:2px">Page layout</div><div class="bld-place" role="group" aria-label="Canvas layout">'
   +[['flow','Flow'],['free','Free canvas']].map(function(o){
      return '<button class="'+(B.layoutMode===o[0]?'on':'')+'"'+actAttr('bLayout',o[0])+' aria-pressed="'+(B.layoutMode===o[0])+'">'+o[1]+'</button>';
    }).join('')+'</div>'
   +'<button class="bld-comp" data-act="bMulti">'+ic('layers')+'<span class="grow"><b>All pages view</b><small>Every page on one canvas</small></span>'+pill(B.multiPage?'On':'Off',B.multiPage?'green':'grey')+'</button>'
   +'<div class="phead" style="padding-left:2px">Page templates</div>'
   +[['Landing','Hero + offer + enquiry form'],['Catalogue','Heading + products'],['About','Story + photo + form']].map(function(t){
     return '<button class="bld-comp"'+actAttr('bTemplate',t[0])+'><span class="tile">'+ic('layout')+'</span><span class="grow"><b>'+t[0]+'</b><small>'+t[1]+'</small></span>'+ic('plus','sm')+'</button>';
   }).join('');
 }
 if(B.tab==='media'){
  h+='<div class="phead" style="padding-left:2px">Media library</div>'
   +'<label class="btn ghost" style="width:100%;margin-bottom:10px;cursor:pointer">'+ic('plus','sm')+'Upload image<input type="file" accept="image/*" data-input="bUpload" style="display:none" aria-label="Upload image"></label>'
   +'<div class="bld-media">'+B.media.map(function(m){
     return '<button'+actAttr('bUseMedia',m.id)+' aria-label="Use '+esc(m.name)+' on selected block">'
      +(m.src?'<img src="'+esc(m.src)+'" alt="'+esc(m.name)+'">':'<span class="mtile" style="background:linear-gradient(135deg,'+m.c+',#1a1a1a)">'+esc(m.name)+'</span>')
      +'</button>';
   }).join('')+'</div>'
   +'<p style="color:var(--mut);font-size:11.5px">Tap an image to place it on the selected image or hero block. Uploads stay in this preview session.</p>';
 }
 if(B.tab==='cms'){
  h+='<div class="phead" style="padding-left:2px">CMS collections</div>'
   +Object.keys(bCms()).map(function(k){
     return '<div class="bld-layer">'+ic('box','sm')+'<span class="grow"><b>'+k+'</b> <small style="color:var(--mut)">'+bCms()[k].length+' records · from '+esc(niche().app)+'</small></span>'
      +'<button class="mini"'+actAttr('bBind',k)+' aria-label="Bind selected block to '+k+'">'+ic('link','sm')+'</button></div>'
      +bCms()[k].map(function(r){return '<div style="padding:3px 8px 3px 30px;font-size:12px;color:var(--mut)">'+esc(r[0])+' · '+esc(r[1])+'</div>'}).join('');
   }).join('')
   +'<p style="color:var(--mut);font-size:11.5px">Bind the selected catalogue, reviews or FAQ block to a collection — records update from your software.</p>';
 }
 if(B.tab==='menus'){
  h+='<div class="phead" style="padding-left:2px">Header & menu</div>'
   +B.menu.map(function(m,i){
     return '<div class="bld-layer">'+ic('menu','sm')+'<span class="grow"><b>'+esc(m.label)+'</b> <small style="color:var(--mut)">→ '+esc(m.page)+'</small></span>'
      +'<button class="mini"'+actAttr('bMenuMove',i,-1)+' aria-label="Move menu item up">'+ic('chevd','sm')+'</button>'
      +'<button class="mini"'+actAttr('bMenuDel',i)+' aria-label="Remove menu item">'+ic('trash','sm')+'</button></div>';
   }).join('')
   +'<div class="field" style="margin-top:10px"><label for="bMenuLabel">New menu item</label><input id="bMenuLabel" placeholder="e.g. Offers"></div>'
   +'<div class="field"><label for="bMenuPage">Links to page</label><select id="bMenuPage">'
   +bProj().pages.map(function(p){return '<option value="'+p.id+'">'+esc(p.name)+'</option>'}).join('')+'</select></div>'
   +'<button class="btn ghost" style="width:100%" data-act="bMenuAdd">Add to menu</button>'
   +'<div class="phead" style="padding-left:2px;margin-top:8px">Header options</div>'
   +[['sticky','Sticky header'],['cart','Cart icon'],['search','Search icon']].map(function(o){
     return '<div class="lrow" style="min-height:40px"><span class="grow"><b>'+o[1]+'</b></span><button class="switch '+(B.header[o[0]]?'on':'')+'" role="switch" aria-checked="'+!!B.header[o[0]]+'" aria-label="'+o[1]+'"'+actAttr('bHeaderToggle',o[0])+'></button></div>';
   }).join('')
   +'<div class="field" style="margin-top:10px"><label for="bAnnounce">Announcement bar</label><input id="bAnnounce" value="'+esc(B.header.announce)+'" data-input="bAnnounce"></div>';
 }
 if(B.tab==='brand'){
  h+='<div class="phead" style="padding-left:2px">Branding</div>'
   +'<div class="field"><label for="bLogo">Logo text</label><input id="bLogo" value="'+esc(B.brand.logoText||S.biz.name)+'" data-input="bLogo"></div>'
   +'<div class="field"><label>Accent colour</label><div class="swatches">'
   +['#1a1a1a','#005bd3','#12a150','#b25e09','#7d5ba6','#d72c0d'].map(function(c){
     return '<button class="swatch'+(B.brand.accent===c?' on':'')+'" style="background:'+c+'"'+actAttr('bAccent',c)+' aria-label="Accent '+c+'"></button>';
   }).join('')+'</div></div>'
   +'<div class="field"><label for="bFont">Font</label><select id="bFont" data-input="bFont">'
   +['System','Inter','Lora','Montserrat','Nunito','Oswald','Playfair Display','Roboto'].map(function(f){
     return '<option'+(B.brand.font===f?' selected':'')+'>'+f+'</option>';
   }).join('')+'</select></div>'
   +'<div class="field"><label>Corner radius · '+B.brand.radius+'px</label><input type="range" min="0" max="28" step="2" value="'+B.brand.radius+'" data-input="bRadius" aria-label="Corner radius" style="width:100%"></div>'
   +'<p style="color:var(--mut);font-size:11.5px">Brand tokens apply to every page and theme — the shared backend contract.</p>';
 }
 return h+'</div></div>';
}
function bInspHTML(){
 var b=bSel();
 var h='<div class="bld-panel bside bld-insp'+(B.mpanel==='insp'?' sheetshow':'')+'">';
 if(!b){
  return h+'<div class="phead">Inspector</div><div class="bld-body">'
   +'<p style="color:var(--mut);font-size:12.5px;margin:4px 0 10px">Tap any block on the canvas to edit it. Double-click text to type in place, drag the blue handle to resize.</p>'
   +kv('Project',esc(bProj().name))+kv('Theme',esc(bProj().theme))+kv('Install',esc(bProj().install))
   +kv('Adapter',niche().label+' · '+curAdapter().catalogue+' · '+curAdapter().flow)+kv('Published',esc(bProj().published))
   +kv('Address','/s/'+esc(bProj().slug))+kv('Device style',B.device)
   +'</div></div>';
 }
 h+='<div class="phead">'+esc(bTypeName(b.type))+'<button class="more" data-act="bDeselect">Done</button></div>'
  +'<div style="padding:0 10px"><div class="bld-elinfo">'+ic(bTypeIcon(b.type),'sm')
  +'<b>'+esc(bSelLabel())+'</b>'
  +'<button class="btn sm ghost" data-act="bElEdit">Edit inline</button>'
  +'<button class="btn sm ghost" data-act="bMode" data-arg="backend" data-arg2="bindings">Backend</button></div></div>'
  +'<div class="bld-tabs"><button class="'+(B.insp==='content'?'on':'')+'"'+actAttr('bInsp','content')+'>Content</button>'
  +'<button class="'+(B.insp==='design'?'on':'')+'"'+actAttr('bInsp','design')+'>Design · '+B.device+'</button></div>'
  +'<div class="bld-body">';
 if(B.insp==='content'){
  h+='<div class="field"><label>Text</label><div class="bld-row">'
   +'<button class="btn ghost sm" data-act="bBold" aria-pressed="'+!!b.bold+'" style="'+(b.bold?'background:var(--ink);color:var(--bg)':'')+'"><b>B</b> Bold</button>'
   +'<button class="btn ghost sm"'+actAttr('bMoveSel',-1)+'>Move up</button>'
   +'<button class="btn ghost sm"'+actAttr('bMoveSel',1)+'>Move down</button></div></div>'
   +'<div class="field"><label for="bBlockFont">Font · this block</label><select id="bBlockFont" data-input="bBlockFont">'
   +'<option value="">Brand font</option>'
   +['Inter','Lora','Montserrat','Nunito','Oswald','Playfair Display','Roboto'].map(function(f){
      return '<option'+(b.font===f?' selected':'')+'>'+f+'</option>';
    }).join('')+'</select></div>'
   +'<div class="field"><label for="bTitle">Title</label><input id="bTitle" value="'+esc(b.title)+'" data-input="bTitle"></div>'
   +'<div class="field"><label for="bText">Text</label><textarea id="bText" rows="3" data-input="bText">'+esc(b.text)+'</textarea></div>';
  if(b.type==='button'||b.type==='hero'){
   h+='<div class="field"><label for="bLink">Button links to</label><select id="bLink" data-input="bLink">'
    +'<option value="">No link</option>'
    +bProj().pages.map(function(p){return '<option value="'+p.slug+'"'+(b.link===p.slug?' selected':'')+'>Page · '+esc(p.name)+'</option>'}).join('')
    +'<option value="whatsapp"'+(b.link==='whatsapp'?' selected':'')+'>WhatsApp</option>'
    +'<option value="tel"'+(b.link==='tel'?' selected':'')+'>Call store</option></select></div>'
    +'<div class="field"><label for="bAction">Or action</label><select id="bAction" data-input="bAction">'
    +['','Open cart','Open checkout','Submit form','Scroll to enquiry form'].map(function(a){
      return '<option value="'+a+'"'+(b.action===a?' selected':'')+'>'+(a||'No action')+'</option>';
    }).join('')+'</select></div>';
  }
  if(b.type==='products'||b.type==='testimonials'||b.type==='faq'){
   h+='<div class="field"><label for="bBindSel">CMS collection</label><select id="bBindSel" data-input="bBindSel">'
    +Object.keys(bCms()).map(function(k){return '<option'+(b.bind===k?' selected':'')+'>'+k+'</option>'}).join('')
    +'</select></div>'+(b.ref?kv('Commerce reference',esc(b.ref)):'');
  }
  if(b.type==='image'||b.type==='gallery'||b.type==='hero'){
   h+='<div class="field"><label for="bAlt">Image description (alt text)</label><input id="bAlt" value="'+esc(b.alt||'')+'" data-input="bAlt" placeholder="Describe the image"></div>'
    +'<div class="field"><label for="bFit">Image fit</label><select id="bFit" data-input="bFit">'
    +[['cover','Fill frame'],['contain','Fit whole image']].map(function(o){
       return '<option value="'+o[0]+'"'+(b.fit===o[0]?' selected':'')+'>'+o[1]+'</option>';
     }).join('')+'</select></div>'
    +'<button class="btn ghost" style="width:100%;margin-bottom:10px"'+actAttr('bTab','media')+'>Change image in Media</button>';
  }
  if(b.type==='form')h+='<div class="note" style="margin:0 0 10px">'+ic('mail')+'<span>Published forms collect enquiries in the Enquiries inbox. Preview and exports do not store submissions.</span></div>';
  if(b.type==='header')h+='<button class="btn ghost" style="width:100%"'+actAttr('bTab','menus')+'>Edit menu & header</button>';
  h+='<div class="bld-row" style="margin-top:6px"><button class="btn ghost sm" data-act="bDuplicate">Duplicate</button>'
   +'<button class="btn ghost sm" data-act="bSaveReusable">Save reusable</button></div>'
   +'<div class="bld-row" style="margin-top:6px"><button class="btn ghost sm" data-act="bToggleVisSel">'+(b.visible?'Hide block':'Show block')+'</button>'
   +'<button class="btn ghost sm" data-act="bDelete" style="color:var(--red)">Delete</button></div>';
 }else{
   h+='<div class="field"><label>Width · <span id="bWVal">'+bResp(b).w+'</span>% · '+B.device+' (drag handles too)</label>'
   +'<input type="range" min="40" max="100" step="2" value="'+bResp(b).w+'" data-input="bWidth" aria-label="Block width" style="width:100%"></div>'
   +'<div class="field"><label>Spacing · '+bResp(b).pad+'px · drag top/bottom handles</label>'
   +'<div class="seg light">'+[0,12,20,34].map(function(v){return '<button class="'+(b.pad===v?'on':'')+'"'+actAttr('bPad',v)+'>'+v+'</button>'}).join('')+'</div></div>'
   +'<div class="field"><label>Align</label><div class="seg light">'
   +['left','center','right'].map(function(a){return '<button class="'+(b.align===a?'on':'')+'"'+actAttr('bAlign',a)+'>'+a+'</button>'}).join('')+'</div></div>'
   +'<div class="field"><label>Background</label><div class="swatches">'
   +['','#ffffff','#f5f5f7','#eef4ff','#e9f7ee','#1a1a1a'].map(function(c){
     return '<button class="swatch'+(b.bg===c?' on':'')+'" style="background:'+(c||'repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/10px 10px')+'"'+actAttr('bBg',c||'none')+' aria-label="Background '+(c||'none')+'"></button>';
   }).join('')+'</div></div>'
   +'<div class="field"><label>Title size · '+(b.fs?b.fs+'px':'Auto')+'</label>'
   +'<input type="range" min="0" max="44" step="2" value="'+b.fs+'" data-input="bFs" aria-label="Title size" style="width:100%"></div>'
   +'<div class="field"><label>Style presets</label><div class="bld-presets">'
   +[['card','Card'],['wide','Wide'],['narrow','Narrow'],['flush','Flush'],['round','Rounded']].map(function(o){
      return '<button'+actAttr('bPreset',o[0])+'>'+o[1]+'</button>';
    }).join('')+'</div></div>'
   +'<div class="field"><label>Responsive · auto-adjusted</label>'
   +['desktop','tablet','mobile'].map(function(d){
      return kv(d[0].toUpperCase()+d.slice(1),b.resp[d].w+'% wide · '+b.resp[d].pad+'px spacing'+(b.respManual[d]?' · manual':''))}).join('')
   +'<p style="color:var(--mut);font-size:11.5px">Tablet and mobile styles update automatically from desktop unless you edit that device directly. Schema v'+B.backend.schema.version+'.</p></div>'
   +'<div class="field"><label>Position · X '+b.x+'px · Y '+b.y+'px · drag on canvas</label>'
   +'<input type="range" min="-80" max="80" step="2" value="'+b.x+'" data-input="bX" aria-label="Horizontal offset" style="width:100%">'
   +'<input type="range" min="-60" max="120" step="2" value="'+b.y+'" data-input="bY" aria-label="Vertical offset" style="width:100%"></div>'
   +(B.layoutMode==='free'
     ?'<div class="field"><label>Free canvas</label>'
      +'<input type="range" min="-60" max="60" step="4" value="'+b.x+'" data-input="bX" aria-label="Horizontal offset" style="width:100%">'
      +'<input type="range" min="-40" max="80" step="4" value="'+b.y+'" data-input="bY" aria-label="Vertical offset" style="width:100%">'
      +'<p style="color:var(--mut);font-size:11.5px">Free canvas is explicit — check tablet and mobile after moving.</p></div>'
     :'<p style="color:var(--mut);font-size:11.5px">Flow layout is the safe default. Switch to Free canvas in Pages for exact placement.</p>')
   +'<details class="bld-adv"><summary>Advanced layout & CSS</summary>'
   +'<div class="field" style="margin-top:8px"><label for="bCssClass">Custom class</label><input id="bCssClass" value="'+esc(b.cssClass||'')+'" data-input="bCssClass" placeholder="e.g. promo-hero"></div>'
   +kv('Block type',esc(bTypeName(b.type)))+kv('Reference',esc(b.ref||'—'))+kv('Nested',b.nest?'Inside section above':'No')
   +'</details>'
   +'<p style="color:var(--mut);font-size:11.5px">Design edits apply to the '+B.device+' style. Switch device in the top bar to style tablet and mobile separately.</p>';
 }
 return h+'</div></div>';
}

/* ===== Builder backend edit mode: document, schema, bindings, CMS,
   API/webhook, custom CSS/JS, theme contract — validated apply/revert ===== */
function bDeep(x){return JSON.parse(JSON.stringify(x))}
function bBackendPending(){
 var be=B.backend;
 if(!be.pending){
  var bindings={};
  bProj().pages.forEach(function(pg){pg.blocks.forEach(function(b){
   bindings[b.id]={bind:b.bind||'',ref:b.ref||'',link:b.link||'',action:b.action||''}})});
  be.pending={cms:bDeep(bCms()),cmsFields:bDeep(B.cmsFields),api:bDeep(be.api),
   contract:bDeep(be.contract),brand:bDeep(B.brand),bindings:bindings};
 }
 return be.pending;
}
function bBackendDoc(){
 var ad=curAdapter();
 return {project:bProj().name,slug:bProj().slug,theme:bProj().theme,themeId:themeByName(bProj().theme).id,
  install:bProj().install,business:activeBizId,niche:S.niche,
  adapter:{catalogue:ad.catalogue,binding:ad.binding,ref:ad.ref,nav:ad.nav,cta:ad.cta,
   headerAction:ad.headerAction,form:ad.formTitle,flow:ad.flow,data:ad.data,sections:ad.sections},
  schemaVersion:B.backend.schema.version,brand:B.brand,menu:B.menu,header:B.header,
  cms:bCms(),cmsFields:B.cmsFields,pages:bProj().pages};
}
function bValidateDoc(doc){
 var errs=[],schema=B.backend.schema,lim=schema.limits||{};
 if(!doc||typeof doc!=='object')return ['Document must be a JSON object'];
 if(!Array.isArray(doc.pages)||!doc.pages.length)errs.push('pages must be a non-empty array');
 var ids={};
 (doc.pages||[]).forEach(function(pg,pi){
  if(!pg.id||!pg.name)errs.push('Page '+(pi+1)+' needs id and name');
  if(!pg.slug||pg.slug[0]!=='/')errs.push('Page '+(pg.name||pi+1)+' slug must start with /');
  if(!Array.isArray(pg.blocks))errs.push('Page '+(pg.name||pi+1)+' blocks must be an array');
  (pg.blocks||[]).forEach(function(b){
   (schema.required||[]).forEach(function(k){if(b[k]==null||b[k]==='')errs.push('Block '+(b.id||'?')+' missing required "'+k+'"')});
   if(ids[b.id])errs.push('Duplicate block id '+b.id);ids[b.id]=1;
   if((schema.blockTypes||[]).indexOf(b.type)<0)errs.push('Block '+b.id+' type "'+b.type+'" is not in the schema');
   if(b.w!=null&&(b.w<lim.widthMin||b.w>lim.widthMax))errs.push('Block '+b.id+' width '+b.w+' outside '+lim.widthMin+'–'+lim.widthMax);
   if(b.pad!=null&&b.pad>lim.paddingMax)errs.push('Block '+b.id+' padding '+b.pad+' over max '+lim.paddingMax);
   if(b.title&&lim.titleMax&&b.title.length>lim.titleMax)errs.push('Block '+b.id+' title over '+lim.titleMax+' characters');
   if(b.bind&&!(doc.cms||bCms())[b.bind])errs.push('Block '+b.id+' binds to unknown CMS collection "'+b.bind+'"');
   if(b.ref&&!/^[a-z]+:[a-z0-9-]+$/.test(b.ref))errs.push('Block '+b.id+' reference "'+b.ref+'" must look like collection:best-sellers');
   if(b.link&&b.action)errs.push('Block '+b.id+' has both a link and an action — keep one');
  });
 });
 if(doc.brand&&doc.brand.accent&&!/^#[0-9a-fA-F]{3,8}$/.test(doc.brand.accent))errs.push('brand.accent must be a hex colour');
 return errs;
}
function bBalanced(code,pairs){
 var stack=[],str=null;
 for(var i=0;i<code.length;i++){var c=code[i];
  if(str){if(c===str&&code[i-1]!=='\\')str=null;continue}
  if(c==='"'||c==="'"||c==='`'){str=c;continue}
  if(pairs[c])stack.push(pairs[c]);
  else if('})]'.indexOf(c)>-1){if(stack.pop()!==c)return false}}
 return !stack.length&&!str;
}
function bValidateCode(css,js){
 var errs=[];
 if(/<\/style/i.test(css))errs.push('CSS must not contain a closing style tag');
 if(/expression\s*\(|javascript:/i.test(css))errs.push('CSS contains a blocked expression');
 if(!bBalanced(css,{'{':'}'}))errs.push('CSS braces are unbalanced');
 if(/<\/script/i.test(js))errs.push('JS must not contain a closing script tag');
 if(/\beval\s*\(/.test(js))errs.push('JS eval() is blocked on published sites');
 if(!bBalanced(js,{'{':'}','(' :')','[':']'}))errs.push('JS brackets are unbalanced');
 return errs;
}
function bBackendValidate(tab){
 var be=B.backend,pend=bBackendPending(),errs=[];
 if(tab==='document'){
  try{errs=bValidateDoc(JSON.parse(be.draft!=null?be.draft:JSON.stringify(bBackendDoc())))}
  catch(e){errs=['JSON does not parse: '+e.message]}
 }else if(tab==='schema'){
  try{var sc=JSON.parse(be.draft!=null?be.draft:JSON.stringify(be.schema));
   if(!Array.isArray(sc.blockTypes)||!sc.blockTypes.length)errs.push('schema.blockTypes must be a non-empty array');
   if(!sc.limits||sc.limits.widthMin>=sc.limits.widthMax)errs.push('schema.limits width range is invalid');
   var keep=be.schema;be.schema=sc;errs=errs.concat(bValidateDoc(bBackendDoc()));be.schema=keep;
  }catch(e){errs=['Schema JSON does not parse: '+e.message]}
 }else if(tab==='code'){
  errs=bValidateCode(be.cssDraft!=null?be.cssDraft:be.code.css,be.jsDraft!=null?be.jsDraft:be.code.js);
 }else if(tab==='api'){
  if(!/^https:\/\/[^\s]+$/.test(pend.api.url||''))errs.push('Webhook URL must be a valid https:// address');
  if(!Object.keys(pend.api.events).some(function(k){return pend.api.events[k]}))errs.push('Turn on at least one webhook event');
 }else if(tab==='bindings'){
  Object.keys(pend.bindings).forEach(function(id){var x=pend.bindings[id];
   if(x.bind&&!pend.cms[x.bind])errs.push(id+' binds to unknown collection "'+x.bind+'"');
   if(x.ref&&!/^[a-z]+:[a-z0-9-]+$/.test(x.ref))errs.push(id+' reference must look like collection:best-sellers');
   if(x.link&&x.action)errs.push(id+' has both a link and an action')});
 }else if(tab==='cms'){
  Object.keys(pend.cms).forEach(function(k){
   if(!pend.cms[k].length)errs.push(k+' needs at least one record');
   pend.cms[k].forEach(function(r,i){if(!r[0])errs.push(k+' record '+(i+1)+' title is required')});
   (pend.cmsFields[k]||[]).forEach(function(f){if(!f.name)errs.push(k+' has a field with no name')});
  });
 }else if(tab==='contract'){
  Object.keys(pend.contract).forEach(function(k){if(!pend.contract[k])errs.push('Block type '+k+' has no theme section mapped')});
  if(!/^#[0-9a-fA-F]{3,8}$/.test(pend.brand.accent||''))errs.push('Accent token must be a hex colour');
 }
 return errs;
}
function bBackendApply(){
 var be=B.backend,tab=be.tab,pend=bBackendPending();
 var errs=bBackendValidate(tab);
 be.errors=errs;
 if(errs.length){renderAll();toast('Fix '+errs.length+' validation error'+(errs.length>1?'s':'')+' — nothing applied');return}
 bPushUndo();
 if(tab==='document'){
  var doc=JSON.parse(be.draft!=null?be.draft:JSON.stringify(bBackendDoc()));
  bProj().pages=doc.pages;if(doc.brand)B.brand=doc.brand;if(doc.menu)B.menu=doc.menu;
  if(doc.header)B.header=doc.header;if(doc.cms)B.cms=doc.cms;if(doc.cmsFields)B.cmsFields=doc.cmsFields;
  if(doc.theme)bProj().theme=doc.theme;
  if(!bPage())B.pageId=bProj().pages[0].id;if(B.sel&&!bSel()){B.sel=null;B.selEl=null}
 }else if(tab==='schema'){
  be.schema=JSON.parse(be.draft!=null?be.draft:JSON.stringify(be.schema));
 }else if(tab==='code'){
  if(be.cssDraft!=null)be.code.css=be.cssDraft;
  if(be.jsDraft!=null)be.code.js=be.jsDraft;
 }else if(tab==='api'){be.api=bDeep(pend.api)}
 else if(tab==='bindings'){
  bProj().pages.forEach(function(pg){pg.blocks.forEach(function(b){
   var x=pend.bindings[b.id];if(x){b.bind=x.bind;b.ref=x.ref;b.link=x.link;b.action=x.action}})});
 }else if(tab==='cms'){B.cms=bDeep(pend.cms);B.cmsFields=bDeep(pend.cmsFields)}
 else if(tab==='contract'){be.contract=bDeep(pend.contract);B.brand=bDeep(pend.brand)}
 be.draft=null;be.cssDraft=null;be.jsDraft=null;be.pending=null;be.errors=[];
 be.applied=tab+' applied · just now';
 bChanged('Backend applied — canvas, responsive styles & publish updated');
}
function bBackendRevert(){
 var be=B.backend;
 be.pending=null;be.draft=null;be.cssDraft=null;be.jsDraft=null;be.errors=[];
 renderAll();toast('Backend changes reverted to the live document');
}
function bBackendHTML(){
 var be=B.backend,pend=bBackendPending(),tab=be.tab;
 var tabs=[['document','Document JSON','doc'],['schema','Schema','layers'],['bindings','Data bindings','link'],
  ['cms','CMS fields','box'],['api','API & webhook','send'],['code','Custom CSS / JS','edit'],['contract','Theme contract','palette']];
 var main='';
 if(tab==='document'||tab==='schema'){
  var val=be.draft!=null?be.draft:JSON.stringify(tab==='document'?bBackendDoc():be.schema,null,2);
  main='<div class="phead">'+(tab==='document'?'Website document — pages, blocks, brand, CMS':'Block schema — types, required fields, limits')+'</div>'
   +'<div class="bld-body"><textarea class="bld-editor" data-input="bBackendDraft" aria-label="'+tab+' JSON" spellcheck="false">'+esc(val)+'</textarea>'
   +'<p style="color:var(--mut);font-size:12px">Edit JSON, then Apply. Validation checks block types, unique ids, width/padding limits, bindings and references before anything changes.</p></div>';
 }else if(tab==='bindings'){
  main='<div class="phead">Data bindings — every bound block</div><div class="bld-body">';
  var any=false;
  bProj().pages.forEach(function(pg){pg.blocks.forEach(function(b){
   if(['products','testimonials','faq','form','button','hero'].indexOf(b.type)<0)return;
   any=true;var x=pend.bindings[b.id]||{bind:'',ref:'',link:'',action:''};
   main+='<div class="bld-bindrow"><div class="bhead">'+ic(bTypeIcon(b.type),'sm')
    +'<b>'+esc(pg.name)+' · '+esc(b.title||bTypeName(b.type))+'</b>'+pill(bTypeName(b.type),'grey')+'</div>'
    +'<div class="bld-bindgrid">'
    +'<div class="field"><label>CMS collection</label><select data-input="bBindField" data-arg="'+b.id+'" data-arg2="bind">'
    +'<option value="">None</option>'+Object.keys(pend.cms).map(function(k){
      return '<option'+(x.bind===k?' selected':'')+'>'+k+'</option>'}).join('')+'</select></div>'
    +'<div class="field"><label>Reference</label><input value="'+esc(x.ref)+'" data-input="bBindField" data-arg="'+b.id+'" data-arg2="ref" placeholder="collection:best-sellers"></div>'
    +'<div class="field"><label>Link</label><select data-input="bBindField" data-arg="'+b.id+'" data-arg2="link">'
    +'<option value="">No link</option>'+bProj().pages.map(function(p2){
      return '<option value="'+p2.slug+'"'+(x.link===p2.slug?' selected':'')+'>Page · '+esc(p2.name)+'</option>'}).join('')
    +'<option value="whatsapp"'+(x.link==='whatsapp'?' selected':'')+'>WhatsApp</option></select></div>'
    +'<div class="field"><label>Action</label><select data-input="bBindField" data-arg="'+b.id+'" data-arg2="action">'
    +['','Open cart','Open checkout','Submit form','Scroll to enquiry form'].map(function(a){
      return '<option value="'+a+'"'+(x.action===a?' selected':'')+'>'+(a||'No action')+'</option>'}).join('')
    +'</select></div></div></div>';
  })});
  main+=(any?'':'<p style="color:var(--mut)">No bound blocks yet.</p>')+'</div>';
 }else if(tab==='cms'){
  main='<div class="phead">CMS collections, fields & records</div><div class="bld-body">'
   +Object.keys(pend.cms).map(function(k){
     return '<div class="bld-bindrow"><div class="bhead">'+ic('box','sm')+'<b>'+k+'</b>'
      +pill(pend.cms[k].length+' records','grey')
      +'<button class="btn sm ghost"'+actAttr('bCmsAdd',k)+'>+ Record</button></div>'
      +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'
      +(pend.cmsFields[k]||[]).map(function(f){
        return pill(f.name+' · '+f.type+(f.required?' · required':''),'blue')}).join('')+'</div>'
      +pend.cms[k].map(function(r,i){
        return '<div class="bld-bindgrid" style="margin-bottom:8px">'
        +'<div class="field"><label>Title</label><input value="'+esc(r[0])+'" data-input="bCmsField" data-arg="'+k+'" data-arg2="'+i+'" data-arg3="0"></div>'
        +'<div class="field"><label>Subtitle</label><input value="'+esc(r[1])+'" data-input="bCmsField" data-arg="'+k+'" data-arg2="'+i+'" data-arg3="1"></div></div>'
        +'<button class="btn sm ghost" style="margin-bottom:10px"'+actAttr('bCmsDel',k,i)+'>Delete record</button>';
      }).join('')+'</div>';
   }).join('')+'</div>';
 }else if(tab==='api'){
  var api=pend.api;
  main='<div class="phead">API & webhook</div><div class="bld-body">'
   +'<div class="field"><label for="bApiUrl">Webhook URL</label><input id="bApiUrl" value="'+esc(api.url)+'" data-input="bApiField" data-arg="url"></div>'
   +'<div class="bld-bindgrid"><div class="field"><label for="bApiMethod">Method</label><select id="bApiMethod" data-input="bApiField" data-arg="method">'
   +['POST','PUT'].map(function(m){return '<option'+(api.method===m?' selected':'')+'>'+m+'</option>'}).join('')+'</select></div>'
   +'<div class="field"><label>Signing secret</label><input value="'+esc(api.secret)+'" readonly aria-label="Signing secret"></div></div>'
   +'<div class="phead" style="padding-left:2px">Events</div>'
   +[['enquiry','Enquiry submitted'],['publish','Site published'],['order','Online order']].map(function(ev){
     return '<div class="lrow" style="min-height:42px"><span class="grow"><b>'+ev[1]+'</b><small>website.'+ev[0]+'</small></span>'
      +'<button class="switch '+(api.events[ev[0]]?'on':'')+'" role="switch" aria-checked="'+!!api.events[ev[0]]+'" aria-label="'+ev[1]+'"'+actAttr('bApiEvent',ev[0])+'></button></div>';
   }).join('')
   +'<button class="btn ghost" style="width:100%;margin:12px 0" data-act="bWebhookTest">'+ic('send','sm')+'Send test webhook</button>'
   +(api.log.length?'<div class="bld-log">'+esc(api.log.join('\n'))+'</div>'
     :'<p style="color:var(--mut);font-size:12px">Test sends a simulated signed payload in this preview — no real request leaves the page.</p>')
   +'</div>';
 }else if(tab==='code'){
  main='<div class="phead">Custom CSS — scoped to the website canvas & published site</div><div class="bld-body">'
   +'<textarea class="bld-editor sm" data-input="bCssDraft" aria-label="Custom CSS" spellcheck="false">'
   +esc(be.cssDraft!=null?be.cssDraft:be.code.css)+'</textarea>'
   +'<div class="phead" style="padding-left:2px">Custom JS — runs on the published site only, never in the editor</div>'
   +'<textarea class="bld-editor sm" data-input="bJsDraft" aria-label="Custom JavaScript" spellcheck="false">'
   +esc(be.jsDraft!=null?be.jsDraft:be.code.js)+'</textarea></div>';
 }else if(tab==='contract'){
  var _t=themeByName(bProj().theme),_ad=curAdapter(),_inst=installFor(_t.name);
  main='<div class="phead">Theme contract & niche adapter — '+esc(_t.name)+' on '+niche().label+'</div><div class="bld-body">'
   +kv('Theme',_t.name+' · '+_t.kind+' · born for '+_t.origin)
   +kv('Install namespace',_inst?esc(_inst.id):esc(bProj().install))
   +kv('Business',esc(S.biz.name)+' · '+niche().label+' · '+niche().app+' — settings & data isolated to this install')
   +'<div class="phead" style="padding-left:2px">Adapter mapping · contract slot → '+niche().label+' workflow</div>'
   +adapterMapHTML(S.niche)
   +'<div class="phead" style="padding-left:2px">Block type → theme section</div>'
   +Object.keys(pend.contract).map(function(k){
     return '<div class="bld-bindgrid" style="margin-bottom:8px;align-items:end">'
      +'<div class="field"><label>Block</label><input value="'+k+'" readonly></div>'
      +'<div class="field"><label>Theme section</label><input value="'+esc(pend.contract[k])+'" data-input="bContractField" data-arg="'+k+'"></div></div>';
   }).join('')
   +'<div class="phead" style="padding-left:2px">Design tokens</div>'
   +'<div class="bld-bindgrid"><div class="field"><label>Accent token</label><input value="'+esc(pend.brand.accent)+'" data-input="bTokenField" data-arg="accent"></div>'
   +'<div class="field"><label>Font token</label><input value="'+esc(pend.brand.font)+'" data-input="bTokenField" data-arg="font"></div>'
   +'<div class="field"><label>Radius token (px)</label><input type="number" value="'+pend.brand.radius+'" data-input="bTokenField" data-arg="radius"></div>'
   +'<div class="field"><label>Logo text</label><input value="'+esc(pend.brand.logoText||S.biz.name)+'" data-input="bTokenField" data-arg="logoText"></div></div>'
   +'<p style="color:var(--mut);font-size:12px">Any theme that implements this contract can render this document. The theme owns the look (scoped --thm-* tokens); the '+niche().label+' adapter owns catalogue, actions, workflow and data — so themes mould per niche without merging or clashing across businesses.</p></div>';
 }
 var errs=be.errors||[];
 var side='<div class="bld-panel bld-bside"><div class="phead">Validation & apply</div><div class="bld-body">'
  +'<div class="bld-valid">'
  +(errs.length?errs.map(function(e){return '<div class="err">'+ic('alert','sm')+'<span>'+esc(e)+'</span></div>'}).join('')
    :'<div class="ok">'+ic('check','sm')+'<span>Document is valid against schema v'+be.schema.version+'.</span></div>')
  +'</div>'
  +kv('Mode','Backend edit')+kv('Schema','v'+be.schema.version)
  +kv('Pages',bProj().pages.length)+kv('Blocks',bProj().pages.reduce(function(a,pg){return a+pg.blocks.length},0))
  +kv('Bindings',Object.keys(pend.bindings).filter(function(id){return pend.bindings[id].bind||pend.bindings[id].ref}).length)
  +kv('Custom code',(be.code.css.length+be.code.js.length)+' chars')
  +(be.applied?kv('Last apply',esc(be.applied)):'')
  +'<div class="bld-row" style="margin-top:12px"><button class="btn ghost" data-act="bBackendRevert">Revert</button>'
  +'<button class="btn" data-act="bBackendApply">Apply</button></div>'
  +'<button class="btn ghost" style="width:100%;margin-top:8px" data-act="bMode" data-arg="visual">Back to visual canvas</button>'
  +'<p style="color:var(--mut);font-size:11.5px">Edits stay pending until Apply. Apply auto-adjusts layout, responsive styles and schema, and the next publish reflects them. Revert discards pending edits.</p>'
  +'</div></div>';
 return '<div class="bld-backend">'
  +'<div class="bld-panel"><div class="bld-btabs" role="tablist" aria-label="Backend sections">'
  +tabs.map(function(t){return '<button class="'+(tab===t[0]?'on':'')+'"'+actAttr('bBackendTab',t[0])+' aria-pressed="'+(tab===t[0])+'">'+ic(t[2],'sm')+t[1]+'</button>'}).join('')
  +'</div></div>'
  +'<div class="bld-panel">'+main+'</div>'+side+'</div>';
}


function bElSetText(el,txt){
 var b=bBlocks().filter(function(x){return x.id===el.getAttribute('data-blk-ref')})[0];
 var key=el.getAttribute('data-el');
 bPushUndo();
 if(el.getAttribute('data-edit')&&b){b[el.getAttribute('data-field')]=txt}
 else if(key==='logo'){B.brand.logoText=txt}
 else if(key==='announce'){B.header.announce=txt}
 else if(key&&key.indexOf('nav:')===0){var m=B.menu[+key.split(':')[1]];if(m)m.label=txt}
 else if(key==='button'&&b){if(b.type==='button')b.title=txt;else b.btnLabel=txt}
 else if(key==='submit'&&b){b.btnLabel=txt}
 else if(key&&(key.indexOf('card-title:')===0||key.indexOf('card-sub:')===0)){
  var coll=el.getAttribute('data-coll')||(b&&b.bind)||'Products';
  var rec=(bCms()[coll]||[])[+key.split(':')[1]];
  if(rec)rec[key.indexOf('card-title:')===0?0:1]=txt;
 }
 else if(key==='domain'){S.domain=txt}
 bChanged('Text updated — backend document auto-adjusted');
}
function bStartInlineEdit(el){
 if(!el||B.preview)return;
 var key=el.getAttribute('data-el');
 if(!key||key.indexOf('input:')===0||key==='search'||key==='cart'||key==='binding'||key==='image'||key==='spacer'||key.indexOf('card:')===0){
  toast(key==='image'?'Image selected — change it in Media, resize with handles'
   :key==='binding'?'Binding selected — edit it in Backend › Data bindings'
   :key&&key.indexOf('input:')===0?'Form field selected — bindings in Backend mode'
   :'Element selected — use the floating toolbar or inspector');
  return;
 }
 el.setAttribute('contenteditable','true');el.focus();
 try{var sel=window.getSelection(),range=document.createRange();
  range.selectNodeContents(el);sel.removeAllRanges();sel.addRange(range)}catch(_){}
 function done(){
  el.removeAttribute('contenteditable');
  el.removeEventListener('blur',done);
  bElSetText(el,el.textContent.trim());
 }
 el.addEventListener('blur',done);
 el.addEventListener('keydown',function(ev){
  if(ev.key==='Enter'){ev.preventDefault();el.blur()}
  if(ev.key==='Escape'){el.removeEventListener('blur',done);renderAll()}
 });
}
function bElEdit(){
 var b=bSel();if(!b){toast('Select an element on the canvas first');return}
 var el=B.selEl?document.querySelector('[data-blk-ref="'+b.id+'"][data-el="'+B.selEl+'"]'):null;
 if(!el)el=document.querySelector('[data-blk="'+b.id+'"] [data-el="title"]')
  ||document.querySelector('[data-blk="'+b.id+'"] [data-el]');
 if(el){el.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(function(){bStartInlineEdit(el)},120)}
}
function bElDuplicate(){
 var b=bSel();if(!b)return;var key=B.selEl;
 bPushUndo();
 if(key&&key.indexOf('nav:')===0){
  var m=B.menu[+key.split(':')[1]];
  if(m)B.menu.splice(+key.split(':')[1]+1,0,{label:m.label+' copy',page:m.page});
  bChanged('Menu item duplicated');return;
 }
 if(key&&key.indexOf('card:')===0){
  var coll=b.bind||bCatalogue(),rec=(bCms()[coll]||[])[+key.split(':')[1]];
  if(rec)bCms()[coll].splice(+key.split(':')[1]+1,0,[rec[0]+' copy',rec[1]]);
  bChanged('Card duplicated in CMS · '+coll);return;
 }
 var c=JSON.parse(JSON.stringify(b));c.id=bid('b');
 c.title=(c.title||bTypeName(c.type))+' copy';
 bBlocks().splice(bBlocks().indexOf(b)+1,0,c);B.sel=c.id;
 bChanged(bTypeName(b.type)+' section duplicated');
}
function bElDelete(){
 var b=bSel();if(!b)return;var key=B.selEl;
 bPushUndo();
 if(key&&key.indexOf('nav:')===0){
  B.menu.splice(+key.split(':')[1],1);B.selEl=null;
  bChanged('Menu item deleted — Undo brings it back');return;
 }
 if(key&&key.indexOf('card:')===0){
  var coll=b.bind||bCatalogue();
  if((bCms()[coll]||[]).length>1)bCms()[coll].splice(+key.split(':')[1],1);
  B.selEl=null;bChanged('Card deleted from CMS · '+coll);return;
 }
 if(key&&key!=='card:'){
  bEnsure(b);if(b.hiddenEls.indexOf(key)<0)b.hiddenEls.push(key);
  var label=bSelLabel();B.selEl=null;
  bChanged(label+' removed — Undo brings it back');return;
 }
 bProj().pages.forEach(function(pg){pg.blocks=pg.blocks.filter(function(x){return x.id!==b.id})});
 B.sel=null;B.selEl=null;bChanged('Section deleted — Undo brings it back');
}

function bTopHTML(){
 var p=bProj();
 return '<div class="bld-top">'
  +'<div class="proj"><span class="tile" style="width:30px;height:30px;border-radius:9px;background:var(--icon-tile);display:grid;place-items:center;color:var(--icon-sec)">'+ic('layout')+'</span>'
   +'<span><b>'+esc(p.name)+'</b><br><small style="color:var(--mut)">'+esc(p.theme)+' · '+niche().label+' adapter · /s/'+esc(p.slug)+' · '+esc(p.published)+'</small></span></div>'
  +'<span class="bld-saved"><span class="'+(B.saved.indexOf('failed')>-1?'dotwait':B.dirty?'dotwait':'dotok')+'"></span>'+esc(B.saved)+'</span>'
  +(B.saved.indexOf('failed')>-1?'<button class="btn sm ghost" data-act="bRetrySave">Retry save</button>':'')
  +'<span class="sp"></span>'
  +'<div class="seg light" role="group" aria-label="Editor mode">'
  +[['visual','Visual'],['backend','Backend']].map(function(m){
    return '<button class="'+(B.mode===m[0]?'on':'')+'"'+actAttr('bMode',m[0])+' aria-pressed="'+(B.mode===m[0])+'">'+m[1]+'</button>';
  }).join('')+'</div>'
  +'<span class="bld-tools"><button class="icon-btn" data-act="bUndo" aria-label="Undo" '+(B.undo.length?'':'disabled style="opacity:.35"')+'>'+ic('refresh')+'</button>'
  +'<button class="icon-btn" data-act="bRedo" aria-label="Redo" '+(B.redo.length?'':'disabled style="opacity:.35"')+' style="transform:scaleX(-1)">'+ic('refresh')+'</button>'
  +'</span><button class="btn ghost sm" data-act="bMulti">'+ic('layers','sm')+(B.multiPage?'One page':'All pages')+'</button>'
  +appearanceSegHTML('Builder appearance').replace('appearance-seg"','appearance-seg appearance-seg-bld"')
  +'<div class="seg light" role="group" aria-label="Device">'
  +[['desktop','Desktop'],['tablet','Tablet'],['mobile','Mobile']].map(function(d){
    return '<button class="'+(B.device===d[0]?'on':'')+'"'+actAttr('bDevice',d[0])+' aria-pressed="'+(B.device===d[0])+'">'+d[1]+'</button>';
  }).join('')+'</div>'
  +'<div class="field" style="margin:0"><select id="bPageSel" data-input="bPageSel" aria-label="Page" style="height:32px;border-radius:999px">'
  +p.pages.map(function(pg){return '<option value="'+pg.id+'"'+(B.pageId===pg.id?' selected':'')+'>'+esc(pg.name)+'</option>'}).join('')
  +'</select></div>'
  +'<button class="btn ghost sm" data-act="bPreviewToggle">'+ic('eye','sm')+(B.preview?'Edit':'Preview')+'</button>'
  +'<button class="btn ghost sm" data-act="bVersions">'+ic('layers','sm')+'Versions</button>'
  +'<button class="btn sm green" data-act="bPublish">'+ic('check','sm')+'Publish</button>'
  +'</div>';
}
VIEWS.builder=function(){
 var h=head('Builder','layout',
  {label:'Publish',short:'Publish',icon:'check',fn:'bPublish',green:true},
  {label:'Websites',icon:'globe',fn:'go:website'},
  [{label:'Enquiries inbox',icon:'mail',fn:'go:enquiries'},{label:'Themes',icon:'palette',fn:'go:themes'},
   {label:'Export HTML',icon:'download',fn:'bExportHtml'},{label:'Export Next.js',icon:'download',fn:'bExportNext'},
   {label:'Download draft backup',icon:'download',fn:'bBackup'}]);
 if(B.mode==='backend'&&!B.preview){
  h+='<div class="bld">'+bTopHTML()+bBackendHTML()+'</div>';
  return h;
 }
 h+='<div class="bld">'+bTopHTML()
  +'<div class="note" style="margin:0">'+ic('info')+'<span><b>Preview simulation</b> of AUZslab Visual Builder v30 — everything here works in-session on sample data. Real editing needs the server tenant + theme-install mapping, shared login and schema adapters.</span></div>'
  +'<div class="bld-feat" aria-label="Builder features"><span>Add & sections</span><span>Sections tree</span><span>Pages & layouts</span><span>Media</span><span>CMS</span><span>Menus</span><span>Branding</span><span>Inspector</span><span>Versions & export</span><span>Enquiries</span><span>Backend edit</span></div>'
  +(B.preview?'<div class="note amber" style="margin:0">'+ic('eye')+'<span>Previewing draft <b>'+esc(bPage().name)+'</b> on '+B.device+'. Forms here do not store enquiries — publish, then submit on the live form.</span><button class="btn sm" data-act="bPublish" style="margin-left:auto">Publish</button></div>':'')
  +'<div class="bld-grid">'+bLeftHTML()+'<div>'+bCanvasHTML()+'</div>'+bInspHTML()+'</div>'
  +'<div class="bld-mobilebar" role="group" aria-label="Builder panels">'
  +[['left','Panels','grid'],['canvas','Canvas','layout'],['insp','Edit','edit']].map(function(t){
    return '<button class="'+(B.mpanel===t[0]?'on':'')+'"'+actAttr('bMpanel',t[0])+' aria-pressed="'+(B.mpanel===t[0])+'">'+ic(t[2],'sm')+t[1]+'</button>';
  }).join('')+'</div>'
  +'</div>';
 return h;
};
function bNewBlock(type){
 var ad=curAdapter();
 var t={hero:[ad.heroTitle,ad.heroText],heading:['Section heading',''],text:['Text block','Write something useful for your customers.'],
 button:[ad.cta,''],image:['Image',''],products:[ad.catalogueTitle,'Synced from '+niche().app+'.'],
 offer:[ad.offerTitle,'Limited period only.'],form:[ad.formTitle,'We reply on WhatsApp.'],gallery:['Gallery',''],
 testimonials:['What customers say',''],faq:['Questions',''],spacer:['Spacer','']}[type]||[bTypeName(type),''];
 var b=blk(type,t[0],t[1],{align:(type==='hero'||type==='offer'||type==='button')?'center':'left',
  bg:type==='offer'?'#1a1a1a':'',bind:type==='products'?bCatalogue():type==='testimonials'?'Testimonials':type==='faq'?'FAQs':'',
  ref:type==='products'?ad.ref:type==='form'?'form:enquiry':'',btnLabel:type==='hero'?ad.cta:''});
 return b;
}
function bInsert(type,at){
 bPushUndo();var b=bNewBlock(type),arr=bBlocks();
 if(at==null||at<0||at>arr.length){
  var fi=arr.map(function(x){return x.type}).lastIndexOf('footer');
  if(B.place==='start'){var hi=arr.map(function(x){return x.type}).indexOf('header');at=hi>-1?hi+1:0}
  else if(B.place==='after'&&B.sel){var si=arr.map(function(x){return x.id}).indexOf(B.sel);at=si>-1?si+1:(fi>-1?fi:arr.length)}
  else at=fi>-1?fi:arr.length;
 }
 arr.splice(at,0,b);B.sel=b.id;B.mpanel='canvas';bChanged(bTypeName(type)+' added — drag layers to reorder');
}
function bPublish(){
 var p=bProj();
 pageDetail('Publish website','AUZslab Visual Builder · simulated publish',
  kv('Project',esc(p.name))+kv('Theme',esc(p.theme))+kv('Theme install',esc(p.install))
  +kv('Published address','/s/'+esc(p.slug))+kv('Custom domain',esc(S.domain)+(S.domainConnected?' · connected':' · not connected'))
  +kv('Current release',esc(p.published))+kv('Enquiry forms','Collect into Enquiries inbox after publish')
  +kv('Backend schema','v'+B.backend.schema.version+' · document validated')
  +kv('Custom CSS / JS',B.backend.code.css.length+' / '+B.backend.code.js.length+' chars · included')
  +kv('Webhook',esc(B.backend.api.url))
  +kv('Theme contract',Object.keys(B.backend.contract).length+' sections mapped')
  +kv('Niche adapter',niche().label+' · '+curAdapter().catalogue+' · '+curAdapter().flow)
  +kv('Install isolation',esc(bProj().install)+' · settings & data for '+esc(S.biz.name)+' only')
  +'<div class="note" style="margin-top:12px">'+ic('info')+'<span>Publishing activates a new version at <b>/s/'+esc(p.slug)+'</b>. Product, cart and checkout references are preserved by the schema adapter in the real integration.</span></div>',
  '<button class="btn ghost" data-act="bExportHtml">Export HTML</button>'
  +'<button class="btn ghost" data-act="bExportNext">Export Next.js</button>'
  +'<button class="btn green" data-act="bPublishNow">Publish new version</button>');
}
function bPublishNow(){
 var n=parseInt((bProj().published||'v0').replace(/\D/g,''),10)||12;n++;
 var v='v'+n;bProj().published=v;S.sitePublished=true;
 B.versions.unshift({id:v,label:v+' · Published',when:'Just now',kind:'release',snap:bSnap()});
 closeSheet();renderAll();toast('Published '+v+' at /s/'+bProj().slug+' (simulated)');
 setTimeout(function(){
  pageDetail('Live · /s/'+bProj().slug,'Published form test — visitor view',
   '<p style="color:var(--mut);margin:0 0 12px">Submit like a visitor: the enquiry lands in your Enquiries inbox, bound to release '+v+'.</p>'
   +'<div class="field"><label for="pubName">Your name</label><input id="pubName" value="Test Visitor"></div>'
   +'<div class="field"><label for="pubEmail">Email</label><input id="pubEmail" value="visitor@example.com"></div>'
   +'<div class="field"><label for="pubMsg">Message</label><textarea id="pubMsg" rows="3">Is this available today?</textarea></div>',
   '<button class="btn ghost" data-act="closeSheet">Close</button><button class="btn green" data-act="bSubmitPublished">Submit enquiry</button>');
 },350);
}
function bVersions(){
 pageDetail('Versions','Snapshots, draft restore & rollback',
  B.versions.map(function(v,i){
   return '<div class="lrow"><span class="tile">'+ic('layers')+'</span><span class="grow"><b>'+esc(v.label)+'</b><small>'+esc(v.when)+' · '+v.kind+'</small></span>'
    +(v.kind==='release'?pill(bProj().published===v.id?'Live':'Release',bProj().published===v.id?'green':'grey'):pill('Snapshot','grey'))
    +'<button class="btn sm ghost"'+actAttr('bRestoreVersion',i)+'>'+(v.kind==='release'?'Roll back':'Restore draft')+'</button></div>';
  }).join('')
  +'<div class="note" style="margin-top:12px">'+ic('info')+'<span>Restore puts a snapshot back in the editor as your draft. Roll back makes an earlier release live again. Neither deletes history.</span></div>',
  '<button class="btn ghost" data-act="bBackup">Draft backup</button>'
  +'<button class="btn" data-act="bSnapshot">Take snapshot</button>');
}
function bExportHTMLString(){
 var p=bProj();
 var body=p.pages.map(function(pg){
  return '<!-- Page: '+pg.name+' ('+pg.slug+') -->\n<section data-page="'+pg.slug+'">\n'
   +pg.blocks.filter(function(b){return b.visible}).map(function(b){
     if(b.type==='header')return '<header><b>'+esc(S.biz.name)+'</b><nav>'+B.menu.map(function(m){return '<a href="#">'+esc(m.label)+'</a>'}).join(' ')+'</nav></header>';
     if(b.type==='footer')return '<footer>'+esc(S.biz.name)+' · '+esc(S.domain)+'</footer>';
     if(b.type==='form')return '<form data-enquiry-form><h3>'+esc(b.title)+'</h3><input name="name" placeholder="Your name"><input name="email" type="email" placeholder="Email"><textarea name="message" placeholder="Your message"></textarea><button>Send enquiry</button><!-- Standalone export: no enquiry backend connected --></form>';
     if(b.type==='products')return '<section data-cms="'+esc(b.bind||'Products')+'" data-ref="'+esc(b.ref)+'"><h3>'+esc(b.title)+'</h3><!-- Records sync from '+esc(niche().app)+' --></section>';
     return '<section style="text-align:'+b.align+'"><h2>'+esc(b.title)+'</h2><p>'+esc(b.text)+'</p></section>';
   }).join('\n')+'\n</section>';
 }).join('\n');
 var dark=resolvedTheme()==='dark';
 return '<!doctype html>\n<html lang="en" data-theme="'+(dark?'dark':'light')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  +'<title>'+esc(p.name)+'</title><meta name="auzslab-webhook" content="'+esc(B.backend.api.url)+'">'
  +'<style>body{font-family:system-ui,sans-serif;margin:0;color:'+(dark?'#f5f5f7;background:#141416':'#1f1f1f;background:#fff')+'}section{padding:24px}header,footer{padding:16px 24px;display:flex;gap:16px}button{background:'+B.brand.accent+';color:#fff;border:0;border-radius:'+B.brand.radius+'px;padding:10px 18px}'
  +B.backend.code.css+'</style></head><body>\n'
  +body+'\n<script>'+B.backend.code.js.replace(/<\/script/gi,'')+'<\/script>\n</body></html>';
}
function bThemeEdit(name){
 var t=themeByName(name),inst=installFor(t.name),ad=curAdapter();
 pageDetail('Edit theme · '+t.name,'Theme editor · '+esc(S.biz.name)+' · '+niche().label+' adapter',
  '<img class="thm-img" src="'+t.img+'" alt="'+t.name+' theme preview" style="border-radius:14px;margin-bottom:12px">'
  +kv('Theme',t.name+' · '+t.kind+' · born for '+t.origin)
  +kv('Install namespace',inst?esc(inst.id):esc(themeInstallId(t))+' (created on open)')
  +kv('Builder project',esc(bProj().name)+' · /s/'+esc(bProj().slug))
  +kv('Moulded sections',ad.sections.join(' · '))
  +kv('Workflow',ad.flow+' · data from '+niche().app)
  +kv('Settings isolation','Accent, font & radius saved only on this business install')
  +secHead('Adapter mapping')+adapterMapHTML(S.niche)
  +'<div class="note" style="margin-top:12px">'+ic('info')+'<span>Opening the editor installs '+t.name
  +' on <b>'+esc(S.biz.name)+'</b> only, moulded by the '+niche().label+' adapter. Every element stays selectable, draggable and editable on the canvas; Backend shows the contract and adapter mapping. Other businesses keep their own theme and settings.</span></div>',
  '<button class="btn ghost"'+actAttr('themePreview',t.name)+'>Preview</button>'
  +'<button class="btn"'+actAttr('bOpenThemeInBuilder',t.name)+'>Open in builder</button>');
}
VIEWS.enquiries=function(){
 var unread=B.enquiries.filter(function(e){return !e.read&&!e.archived}).length;
 var h=head('Enquiries','mail',
  {label:'Builder',short:'Builder',icon:'layout',fn:'go:builder'},
  {label:'Website',icon:'globe',fn:'go:website'},
  [{label:'Themes',icon:'palette',fn:'go:themes'}]);
 h+=summary('Enquiry inbox',unread+' unread','From published website forms · '+bProj().published,'go:builder');
 h+='<div class="chips" style="margin:10px 0" role="group" aria-label="Filter enquiries">'
  +['All','Unread','Archived'].map(function(f){
    return '<button class="chip'+(B.enqFilter===f?' on':'')+'"'+actAttr('bEnqFilter',f)+' aria-pressed="'+(B.enqFilter===f)+'">'+f+'</button>';
  }).join('')+'</div>';
 var list=B.enquiries.filter(function(e){
  if(B.enqFilter==='Unread')return !e.read&&!e.archived;
  if(B.enqFilter==='Archived')return e.archived;
  return !e.archived;
 });
 if(!list.length)h+='<div class="lockedbox">'+ic('mail','lg')+'<p><b>No enquiries here</b></p><p>Publish your website and submit its form — messages land in this inbox.</p><button class="btn" data-act="go" data-arg="builder">Open builder</button></div>';
 h+=list.map(function(e){
  var open=B.enqOpen===e.id;
  var row='<div class="lrow enq-row"><span class="avatar" style="width:32px;height:32px">'+esc(e.name.split(' ').map(function(w){return w[0]}).join('').slice(0,2))+'</span>'
   +'<button class="grow" style="text-align:left;min-width:0"'+actAttr('bEnqOpen',e.id)+'><b>'+esc(e.name)+(e.read?'':' · new')+'</b><small>'+esc(e.msg)+'</small></button>'
   +'<span class="end"><span style="color:var(--mut);font-size:11.5px;white-space:nowrap">'+esc(e.when)+'</span><br>'+pill(e.archived?'Archived':e.read?'Read':'Unread',e.archived?'grey':e.read?'grey':'blue')+'</span></div>';
  if(!open)return row;
  return row+'<div class="enq-body">'+esc(e.msg)+'\n\n'+esc(e.email)+(e.phone?' · '+esc(e.phone):'')+'\n'+esc(e.page)+' · release '+esc(e.release)+'</div>'
   +'<div class="bld-row" style="margin-bottom:12px">'
   +'<button class="btn sm ghost"'+actAttr('bEnqRead',e.id)+'>'+(e.read?'Mark unread':'Mark read')+'</button>'
   +'<button class="btn sm ghost"'+actAttr('bEnqArchive',e.id)+'>'+(e.archived?'Unarchive':'Archive')+'</button>'
   +(e.email?'<a class="btn sm ghost" href="mailto:'+esc(e.email)+'" style="text-decoration:none">Reply by email</a>':'')
   +'<button class="btn sm ghost"'+actAttr('bEnqDelete',e.id)+' style="color:var(--red)">Delete</button></div>';
 }).join('');
 h+='<div class="note" style="margin-top:14px">'+ic('info')+'<span>Only published forms collect enquiries — preview and standalone exports do not store submissions. Sample messages, this session only.</span></div>';
 return h;
};

VIEWS.crm=function(){
 var h=head('Customers','target',
   {label:'Add customer',short:'Add',icon:'plus',fn:'addCustomerForm'},
   {label:'WhatsApp',icon:'message',fn:'go:whatsapp'},
   [{label:'New campaign',icon:'mega',fn:'campaignForm'}]);
 h+=metrics([
   metric('Customers',S.custTotal.toLocaleString('en-IN'),S.custNew+' new this month','go:crm',true),
   metric('Follow-ups due','26','Dues '+inr(18450),'go:crm'),
   metric('Repeat customers',S.custRepeat,'Last 30 days','go:crm',true),
   metric('WhatsApp wallet',inr(S.waWallet),'Utility + promotional','go:whatsapp')
 ]);
 h+=secHead('Customers','Add','addCustomerForm');
 h+=toolbar('Search customers',['All','Repeat','Bulk buyer','New','Win-back']);
 h+='<div>'+S.customers.map(function(c,i){
   return '<button class="lrow"'+actAttr('customerDetail',i)+' aria-label="'+esc(c.name)+', '+c.seg+'">'
   +'<span class="avatar" style="width:32px;height:32px">'+esc(c.name.split(' ').map(function(w){return w[0]}).join('').slice(0,2))+'</span>'
   +'<span class="grow"><b>'+esc(c.name)+'</b><span class="meta1">'+c.seg+' | last '+c.last+(c.due?' | due '+inr(c.due):'')+'</span></span>'
   +'<span class="end"><span class="amt">'+inr(c.spent)+'</span>'+pill(c.due?'Due':'Clear',c.due?'amber':'green')+'</span>'
   +'<span class="chev">'+ic('chev','sm')+'</span></button>';
 }).join('')+'</div>';
 h+=secHead('Offers & campaigns','New campaign','campaignForm');
 h+=S.campaigns.map(function(c){
   return lrow('mega',esc(c.name),c.type+' | '+(c.sent?c.sent.toLocaleString('en-IN')+' sent · '+c.read+' read':'not sent yet'),
     pill(c.status,c.status==='Live'?'green':c.status==='Auto'?'blue':'grey'),'toast:Campaign opens here (sample)');
 }).join('');
 h+=secHead('WhatsApp automation','Setup & billing','go:whatsapp');
 h+=toggleRow('crm_auto','Automatic follow-ups after billing')
  +toggleRow('wa_dues','Customer dues reminders')
  +toggleRow('wa_promo','Offers & announcements')
  +lrow('message','Message tracking & billing','Utility vs promotional rates · wallet '+inr(S.waWallet),pill('Billing','blue'),'go:whatsapp');
 return h;
};
function customerDetail(i){
 var c=S.customers[i];
 pageDetail(c.name,c.seg+' customer',
  metrics([
    metric('Total spent',inr(c.spent),'All time','go:crm',true),
    metric('Last visit',c.last,niche().app,'go:crm'),
    metric('Due',c.due?inr(c.due):'₹0',c.due?'Follow up':'Clear','go:crm'),
    metric('Segment',c.seg,'WhatsApp opted in','go:whatsapp')])
  +secHead('History')
  +dTable(['When','What','Amount','Status'],[
    [esc(c.last),'Purchase · '+niche().app,inr(Math.round(c.spent/6)),pill('Paid','green')],
    ['2 weeks ago','WhatsApp offer opened','—',pill('Read','blue')],
    ['Last month','Purchase · website',inr(Math.round(c.spent/8)),pill('Paid','green')],
    [c.due?'This week':'—',c.due?'Due balance':'No dues',c.due?inr(c.due):'—',
     pill(c.due?'Due':'Clear',c.due?'amber':'green')]])
  +secHead('Contact & consent')
  +kv('WhatsApp','Opted in · utility + offers')
  +kv('Source',niche().app+' + website')
  +kv('Follow-up',c.due?'Dues reminder scheduled':'Win-back after 60 days'),
  '<button class="btn ghost"'+actAttr('toast','WhatsApp chat with '+c.name+' (sample)',null,null,'closeSheet')+'>WhatsApp</button>'
  +'<button class="btn ghost"'+actAttr('toast','Offer sent to '+c.name+' (sample)',null,null,'closeSheet')+'>Send offer</button>'
  +'<button class="btn" data-act="closeSheet">Done</button>');
}
function addCustomerForm(){
 openSheet(sheetHead('Add customer','Saved to CRM and synced to '+niche().app+'.')
  +field('Full name','cu_name','','e.g. Ananya Gupta')
  +field('Mobile (WhatsApp)','cu_phone','','+91 …')
  +'<div class="field"><label for="cu_seg">Segment</label><select id="cu_seg"><option>New</option><option>Repeat</option><option>Bulk buyer</option><option>Win-back</option></select></div>'
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="addCustomer">Save customer</button></div>');
}
function addCustomer(){
 var n=$('cu_name').value.trim();if(!n){toast('Enter the customer name');return}
 S.customers.unshift({name:n,seg:$('cu_seg').value,spent:0,last:'Just now',due:0});
 closeSheet();renderAll();toast(n+' added to CRM');
}
function campaignForm(){
 openSheet(sheetHead('New campaign','Promotional WhatsApp needs an approved template.')
  +field('Campaign name','cp_name','','e.g. Diwali offer · 20% off')
  +'<div class="field"><label for="cp_seg">Send to</label><select id="cp_seg"><option>All customers</option><option>Repeat customers</option><option>Win-back (60+ days)</option><option>Bulk buyers</option></select></div>'
  +kv('Message type','Promotional · ₹0.85 / message (sample)')
  +kv('Estimated cost','1,240 customers ≈ '+inr(1054))
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Save draft</button><button class="btn green" data-act="sendCampaign">Send campaign</button></div>');
}
function sendCampaign(){
 var n=$('cp_name').value.trim()||'New offer campaign';
 S.campaigns.unshift({name:n,type:'Promotional',sent:1240,read:'—',status:'Live'});
 S.waPromo+=1240;S.waWallet=Math.max(0,S.waWallet-1054);
 closeSheet();renderAll();toast('Campaign sent on WhatsApp (sample) — billing updated');
}
VIEWS.reviews=function(){
 return gatedPage('star','Reviews',
  summary('Google rating',S.rating+' ★',S.reviewsCount.toLocaleString('en-IN')+' reviews · 2 replies pending',''),
  secHead('Latest reviews')
  +lrow('star','“Best collection in the area”','★★★★★ · 2 hours ago',pill('Replied','green'))
  +lrow('star','“Billing was quick, staff helpful”','★★★★★ · yesterday',pill('Waiting','amber'),'toast:Reply box opened (sample)')
  +lrow('star','“Good prices, parking is tight”','★★★★☆ · 2 days ago',pill('Waiting','amber'),'toast:Reply box opened (sample)')
  +secHead('Automation')
  +toggleRow('wa_receipts','Review request 2 hours after billing'),
  {label:'Request reviews',short:'Request',icon:'send',fn:'toast:Review requests queued on WhatsApp (sample)'},
  {label:'WhatsApp',icon:'message',fn:'go:whatsapp'});
};


/* ===== Wired niche apps: AUZsStyle (retail), AUZsPOS (restaurant),
   Salon Console (salon) — access & sync only, their UI is not redesigned.
   Shared AUZslab login + tenant; plan/Autopay gate checked before open;
   revenue, team roles, website & CRM stay synced both ways. ===== */
function wiredCfg(){
 var id=S.niche;
 if(id==='restaurant')return {key:'pos',admin:'Admin console',
  opens:[['pos','Open POS'],['admin','Admin console'],['bill','Bill page'],['loyalty','Loyalty']]};
 if(id==='retail')return {key:'style',admin:'Admin tab',
  opens:[['pos','Open AUZsStyle'],['admin','Admin tab'],['bill','Bills & UPI'],['stock','Stock & products']]};
 if(id==='salon')return {key:'salon',admin:'Salon admin',
  opens:[['site','Salon site'],['console','Salon console'],['admin','Salon admin'],
   ['bookings','Bookings'],['menu','Service menu'],['checkin','Check-in']]};
 return null;
}
function appAccess(){
 if(S.paused||S.overdueDays>=3)return {state:'locked',label:'Locked · payment overdue',pill:'red'};
 var due=dueInvoice();
 if(due)return {state:'due',label:'Active · invoice due '+due.due,pill:'amber'};
 if(!S.autopay)return {state:'warn',label:'Active · Autopay off',pill:'amber'};
 return {state:'active',label:'Active · plan & Autopay OK',pill:'green'};
}
function appRole(role){
 var map={
  pos:{Manager:'POS Admin',Cashier:'Cashier',Sales:'Waiter / counter',Stock:'Kitchen / stock'},
  style:{Manager:'Store manager',Cashier:'Cashier · PIN',Sales:'Sales · PIN',Stock:'Stock · PIN'},
  salon:{Manager:'Salon manager',Cashier:'Front desk',Sales:'Stylist',Stock:'Support / stock'}
 };
 var cfg=wiredCfg();
 return cfg?(map[cfg.key][role]||role):role;
}
/* ===== Separate management software =====
   AUZsStyle / AUZsPOS / Salon Console are NOT embedded in the
   dashboard. Open links out to the app itself; the dashboard keeps
   account, business, staff, website, marketing and plans, and pulls
   total revenue in. Plan/business/role gating is checked on open. */
var REAL_APP={
 retail:{pos:'DATA',admin:'DATA',
  bill:'DATA',stock:'DATA'},
 restaurant:{pos:'DATA',admin:'DATA',
  bill:'DATA',loyalty:'DATA'},
 salon:{site:'DATA',console:'DATA',
  admin:'DATA',bookings:'DATA',
  menu:'DATA',checkin:'DATA'}
};
function kindTab(kind){
 var m={pos:S.niche==='salon'?'bookings':S.niche==='restaurant'?'pos':'sell',
  admin:'admin',bill:'bills',stock:'stock',loyalty:'orders',
  site:'bookings',console:'bookings',bookings:'bookings',menu:'services',checkin:'checkin'};
 return m[kind]||kind;
}
/* Separate software: dashboard wires access + pulls revenue only.
   Open = external link to the app itself (new tab), never embedded. */
function openWired(kind){
 ensureTeam();
 var n=niche(),cfg=wiredCfg(),map=REAL_APP[S.niche];
 if(isStaff()){
   if(kind==='admin'||!canAppTab(kindTab(kind))){
     toast('Your '+me().role+' role does not include that tab — Admin is owner-only');return;
   }
   if(me().status!=='in'||me().onBreak){
     openSheet(sheetHead('Mark attendance first','Software access starts with QR attendance at the POS.')
      +'<div class="scanframe"><span class="scanline"></span><span style="text-align:center;padding:20px">'+ic('qr','lg')
      +'<b style="display:block;margin-top:8px">'+(me().onBreak?'You are on break':'Not checked in')+'</b>'
      +'<small style="color:#c9c9c9">Select who you are at the POS, scan the QR it generates, then open '+esc(n.app)+'.</small></span></div>'
      +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Close</button>'
      +'<button class="btn green"'+actAttr('posQrOpen',me().onBreak?'break':'in')+'>POS QR attendance</button></div>');
     return;
   }
 }
 if(appAccess().state==='locked'){
   closeSheet();closeDrawer();closeMenu();
   toast(n.app+' is locked — payment overdue. Pay to unlock.');
   go('autopay');return;
 }
 var url=map&&(map[kind]||map[cfg&&cfg.opens[0][0]]);
 closeSheet();closeDrawer();closeMenu();
 if(!url){
   openSheet(sheetHead(n.app+' is separate software','')
    +'<p style="color:var(--mut);font-size:13px;line-height:1.55;margin:0 18px 6px">'
    +esc(n.app)+' runs as its own app for '+esc(S.biz.name)+'. The dashboard wires login, roles, plan gating and revenue sync — total revenue is pulled into Overview and Revenue here. The live link for this niche connects at launch.</p>'
    +kv('Revenue pulled in',inr(n.rev)+' · 30 days')
    +kv('Access',appAccess().label)
    +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Close</button>'
    +'<button class="btn" data-act="go" data-arg="revenue">See revenue</button></div>');
   return;
 }
 var a=document.createElement('a');
 a.href=url;a.target='_blank';a.rel='noopener';
 document.body.appendChild(a);a.click();a.remove();
 toast(n.app+' opened separately — dashboard stays here');
}
function wiredSyncRows(){
 var n=niche(),cfg=wiredCfg(),pkg=S.plan==='package';
 if(!cfg)return '';
 var rows='';
 if(cfg.key==='pos'){
  rows+=lrow('refresh','API + database sync','Bills, tables, KOT & loyalty · live',pill('Connected','green'),'openWired:pos')
   +lrow('chart','Revenue into Overview & share',inr(n.rev)+' · counted once by bill ID',pill('Synced','blue'),'go:revenue')
   +lrow('users','Team roles sync',S.staff.map(function(x){return appRole(x.role)}).filter(function(v,i,a){return a.indexOf(v)===i}).join(' · '),pill(S.staff.length+' logins','grey'),'go:roles')
   +lrow('globe','Website & CRM',pkg?'Orders, loyalty members & offers connected':'Hidden on Software only',pill(pkg?'Connected':'Website plan',pkg?'green':'black'),pkg?'go:website':'upgradeFlow');
 }else if(cfg.key==='style'){
  rows+=lrow('receipt','Bills & UPI into Overview & share',inr(n.rev)+' · UPI '+esc(S.biz.upi)+' · counted once',pill('Synced','blue'),'go:revenue')
   +lrow('box','Stock & products → website',pkg?'3,842 products · live stock on '+S.domain:'Website is in the Website + CRM plan',pill(pkg?'Synced':'Website plan',pkg?'green':'black'),pkg?'go:website':'upgradeFlow')
   +lrow('target','Customers → CRM',pkg?'3,842 customers · follow-ups & offers':'CRM is in the Website + CRM plan',pill(pkg?'Synced':'Website plan',pkg?'green':'black'),pkg?'go:crm':'upgradeFlow')
   +lrow('lock','Staff PIN & roles sync','PIN-locked pages · '+S.staff.length+' logins from Team',pill('Synced','grey'),'go:roles');
 }else if(cfg.key==='salon'){
  rows+=lrow('cal','Bookings & revenue into Overview & share',n.bills.toLocaleString('en-IN')+' bookings · '+inr(n.rev)+' · counted once',pill('Synced','blue'),'go:revenue')
   +lrow('target','Clients → CRM',pkg?'Client history, follow-ups & offers':'CRM is in the Website + CRM plan',pill(pkg?'Synced':'Website plan',pkg?'green':'black'),pkg?'go:crm':'upgradeFlow')
   +lrow('users','Staff & payroll → Team',S.staff.length+' members · attendance, payslips & roles',pill('Synced','grey'),'go:staff')
   +lrow('globe','Salon site & menu',pkg?S.domain+' · service menu & online booking':'Hidden on Software only',pill(pkg?'Live':'Website plan',pkg?'green':'black'),pkg?'go:website':'upgradeFlow');
 }
 return secHead(n.app+' wiring & sync')+rows;
}

VIEWS.apps=function(){
 var n=niche();
 var h=head('Software','grid',
   {label:'Open '+n.app,short:'Open app',icon:'arrow',fn:'openWired:'+(wiredCfg()?wiredCfg().opens[0][0]:'pos')},
   {label:'Export',icon:'download',fn:'exportRevenue'},
   [{label:'Change niche',icon:'compass',fn:'go:plan'},{label:'Admin (separate app)',icon:'crown',fn:'openWired:admin'}]);
 h+=summary(n.app+' · '+n.label,inr(n.rev),
   n.usage+' · 30 days','go:revenue');
 h+=secHead('Your apps');
 if(window.LIVE_APPS&&window.LIVE_APPS.length){
  h+=window.LIVE_APPS.map(function(a,i){
   return lrow(a.icon,a.name,a.sub,pill(a.tag,'grey'),isStaff()?'toast:Ask the owner to open this app':'openLiveApp:'+i)}).join('');
 }else{h+='<p style="color:var(--mut);font-size:13px;margin:6px 0 12px">No apps are switched on for this business yet.</p>'}
 h+=secHead('Software');
 h+='<div class="panel cur" style="margin-bottom:6px"><div style="display:flex;align-items:center;gap:11px">'
  +'<span class="tile" style="width:38px;height:38px;border-radius:11px;background:var(--icon-tile);display:grid;place-items:center;color:var(--icon-sec)">'+ic(n.icon,'lg')+'</span>'
  +'<span style="flex:1;min-width:0"><b style="font-size:15px;display:block">'+n.app+'</b><small style="color:var(--mut)">'+n.sub+'</small></span>'
  +pill('Active','green')+'</div>'
  +'<div style="margin-top:10px">'+kv('Access',isStaff()
      ?esc(me().name)+' · '+esc(me().role)+' · tabs: '+appTabsFor(S.niche).filter(function(t){return canAppTab(t[0])}).map(function(t){return t[1]}).join(' · ')
      :'Owner full access + '+S.staff.length+' team logins by role')
  +kv('Plan & Autopay gate',appAccess().label)
  +kv('Usage · 30 days',n.usage)+kv('Revenue · 30 days',inr(n.rev)+' · into Overview & share, counted once')
  +kv('Plan',planName()+' · '+planSub())+kv('Where it runs','Separate app · opens in new tab')+'</div>'
  +(wiredCfg()
    ?'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'
     +wiredCfg().opens.map(function(o,i){
       var icon=ic(i===0?'arrow':o[0]==='admin'?'crown':o[0]==='loyalty'?'star':o[0]==='bookings'?'cal':o[0]==='checkin'?'check':o[0]==='menu'?'doc':o[0]==='stock'?'box':'receipt','sm');
       var url=!isStaff()&&appAccess().state!=='locked'&&REAL_APP[S.niche]&&REAL_APP[S.niche][o[0]];
       return url
        ?'<a class="btn'+(i===0?'':' ghost')+'" style="width:auto" href="'+url+'" target="_blank" rel="noopener">'+icon+o[1]+'</a>'
        :'<button class="btn'+(i===0?'':' ghost')+'" style="width:auto"'+actAttr('openWired',o[0])+'>'+icon+o[1]+'</button>';
     }).join('')+'</div>'
     +'<p style="color:var(--mut);font-size:12px;margin:10px 0 0">'+n.app+' is separate software and opens in a new tab. This dashboard wires login, roles and plan gating, and pulls total revenue in — counted once.</p>'
    :'<button class="btn" style="margin-top:12px" data-act="openWired" data-arg="pos">'+ic('arrow','sm')+'Open '+n.app+'</button>')
  +'</div>';
 h+=wiredSyncRows();
 h+=secHead('Connected to your software');
 h+=toolbar('Search and filter',['All','Active','Website plan']);
 h+='<div>'+APPS.slice(1).map(function(a){
     var locked=a.gated&&S.plan!=='package';
     return '<button class="lrow"'+(locked?actAttr('upgradeFlow'):actAttr('appDetail',a.id))+'>'
      +'<span class="tile">'+ic(a.icon)+'</span>'
      +'<span class="grow"><b>'+a.name+'</b><span class="meta1">'+a.sub+(a.bills?' | '+a.bills.toLocaleString('en-IN')+' orders':'')+'</span></span>'
      +'<span class="end">'+(a.rev&&!locked?'<span class="amt">'+inr(a.rev)+'</span>':'')
      +pill(locked?'Website plan':a.status,locked?'black':'green')+'</span>'
      +'<span class="chev">'+ic('chev','sm')+'</span></button>';
   }).join('')+'</div>';
 h+=secHead(isStaff()?'Your access':'Software controls');
 if(isStaff()){
   h+=lrow('qr','QR attendance',me().onBreak?'On break since '+me().breakSince:me().status==='in'?'Checked in since '+me().since:'Not checked in — scan at the POS',
      staffStatusPill(me()),'go:myteam')
    +lrow('idcard','My team','Attendance, leave, hours, documents, ID card',pill(me().role,'grey'),'go:myteam');
 }
 h+=lrow('crown','Admin in '+n.app,'Opens the separate software · owner-only',pill('Owner','grey'),isStaff()?'toast:Admin is owner-only':'openWired:admin')
  +lrow('key','Roles & access','Who can bill, discount, see reports',pill(S.staff.length+' people','grey'),isStaff()?'toast:Roles are set by the owner':'go:roles')
  +lrow('chart','Revenue by app','Each sale counted once by bill ID',pill(inr(totalRev()),'blue'),'go:revenue')
  +lrow('spark','AI','Assistant, smart reorder & API',pill(S.toggles.ai_chat?'Connected':'Off',S.toggles.ai_chat?'green':'grey'),'go:ai');
 h+=secHead('Choose your path');
 h+=VIEWS.path();
 head('Software','grid',
   {label:'Open '+n.app,short:'Open app',icon:'arrow',fn:'openWired:'+(wiredCfg()?wiredCfg().opens[0][0]:'pos')},
   {label:'Export',icon:'download',fn:'exportRevenue'},
   [{label:'Change niche',icon:'compass',fn:'go:plan'},{label:'Admin (separate app)',icon:'crown',fn:'openWired:admin'}]);
 return h;
};
function appDetail(id){
 var a=APPS.filter(function(x){return x.id===id})[0];
 var openFn=a.id==='site'?'go:website':a.id==='crm'?'go:crm':a.id==='rev'?'go:reviews':'toast:Opening '+a.name+' (sample)';
 pageDetail(a.name,a.sub,
  kv('Status','<span style="color:var(--green)">'+a.status+'</span>')
  +kv('Access','Owner + team by role')
  +(a.rev?kv('Revenue · 30 days',inr(a.rev))+kv('Bills / orders',a.bills.toLocaleString('en-IN')):kv('Usage · 30 days',a.id==='crm'?S.custTotal.toLocaleString('en-IN')+' customers':S.reviewsCount.toLocaleString('en-IN')+' reviews · '+S.rating+' ★'))
  +kv('Counted','Once per bill ID — no double count')
  +kv('Admin','In the separate software · owner only')
  +kv('Theme',S.siteTheme),
  '<button class="btn"'+fnAttr(openFn,'closeSheet')+'>Open</button>');
}

VIEWS.revenue=function(){
 var h=head('Revenue','chart',
   {label:'Export',icon:'download',fn:'exportRevenue'},
   {label:'Invoices',icon:'receipt',fn:'go:invoices'},
   S.plan==='package'?[{label:'Revenue share',icon:'percent',fn:'go:package'}]:[]);
 h+=metrics([
   metric('Total revenue',inr(totalRev()),'30 days · by bill ID','detailRevenue',true),
   metric(niche().app,inr(niche().rev),niche().bills.toLocaleString('en-IN')+' '+niche().unit+' · net','go:apps',true),
   metric('Online',S.plan==='package'?inr(siteRev()):'—',S.plan==='package'?S.siteOrders.toLocaleString('en-IN')+' orders':'Package only','go:website',S.plan==='package'),
   metric('Average per day',inr(19420),'+8.2% vs before','detailRevenue',true)
 ]);
 h+='<div class="split">'
  +chartSec('Weekly revenue',inr(562700),'Last 6 weeks, all apps',barChart([81200,88400,79900,94100,102300,116800],['W1','W2','W3','W4','W5','Now']))
  +chartSec('Daily trend',inr(19420)+'<span class="up">+8.2%</span>','Average per day',lineChart([14200,15800,14900,17100,16600,18900,18200,20400],['Mon','Tue','Wed','Thu','Fri','Sat','Sun','Today']))
  +'</div>';
 h+=chartSec('Revenue by app',inr(totalRev()),'Net of refunds · counted once',
   donutChart([{label:niche().app+' · '+niche().label,v:niche().rev,c:'#0071e3'},{label:'Website · online',v:S.plan==='package'?siteRev():1,c:'#12a150'}],
     inr(totalRev()),'<div><i style="background:#e8930c"></i><span>Refunds netted out</span><b>− '+inr(21340)+'</b></div>'));
 h+=secHead('Bills');
 h+=toolbar('Search and filter',['All','Counted','Excluded','Netted']);
 h+='<div>'
  +[[S.niche==='restaurant'?'Bill #P-2136 · Table 7':S.niche==='salon'?'Booking receipt #S-964':'Bill #10482',
     niche().app+' | '+niche().label+(S.niche==='retail'?' · UPI':S.niche==='restaurant'?' · loyalty +120 pts':''),inr(2499),'Counted','green'],
    ['Order #W-331','Website | synced as Bill #10483',inr(1799),'Counted once','blue'],
    ['Same sale seen twice','Matched by bill ID','—','Deduped','grey'],
    ['Cancelled bill #10479','Removed from revenue','—','Excluded','red'],
    ['Refund on Bill #10455','Netted from the total','− '+inr(899),'Netted','amber']]
   .map(function(r){return '<div class="lrow"><span class="grow"><b>'+r[0]+'</b><span class="meta1">'+r[1]+'</span></span>'
     +'<span class="end"><span class="amt">'+r[2]+'</span>'+pill(r[3],r[4])+'</span></div>'}).join('')
  +'</div>';
 return h;
};
function detailRevenue(){
 pageDetail('Combined revenue','30 days · all apps · net of refunds',
  kv(niche().app,inr(niche().rev))+(wiredCfg()?kv('Sync source',niche().app+' API + database · bills counted once by ID'):'')+kv('Website',S.plan==='package'?inr(siteRev()):'Website plan only')+kv('Duplicates removed','17 sales matched by bill ID')
  +kv('Cancelled & refunds','− '+inr(21340))+kv('Combined total','<span style="font-size:15px">'+inr(totalRev())+'</span>'),
  '<button class="btn" data-act="closeSheet">Done</button>');
}
function exportRevenue(){
 var csv='app,revenue_30d,bills\n'+APPS.map(function(a){return a.name+','+a.rev+','+a.bills}).join('\n');
 download(csv,'auzslab-revenue-sample.csv','text/csv');
 toast('Revenue CSV downloaded (sample data)');
}

VIEWS.themes=function(){
 var ad=curAdapter(),live=themeByName(S.siteTheme),inst=ensureInstall(live.name);
 var h=head('Themes','palette',
   {label:'Open builder',short:'Builder',icon:'layout',fn:'go:builder'},
   {label:'Website',icon:'globe',fn:'go:website'},
   [{label:'Website',icon:'globe',fn:'go:website'},{label:'Software',icon:'grid',fn:'go:apps'}]);
 h+=summary('Live theme · '+live.name,esc(S.biz.name),
   'Moulded for '+niche().label+': '+ad.catalogue+' · '+ad.flow+' · install '+inst.id,'go:website');
 h+=secHead('Theme library · '+THEMES.length+' themes');
 h+='<div class="thm-controls"><div class="toolbar">'+ic('search','sm')
  +'<input placeholder="Search themes…" aria-label="Search themes" data-input="themeSearch" value="'+esc(THEME_UI.query)+'"></div>'
  +'<div class="chips" role="group" aria-label="Filter themes">'
  +['All','Storefront','Business site'].map(function(f){
     return '<button class="chip'+(THEME_UI.filter===f?' on':'')+'"'+actAttr('themeFilter',f)
      +' aria-pressed="'+(THEME_UI.filter===f)+'">'+(f==='All'?'All themes':f)+'</button>';
   }).join('')+'</div></div>';
 h+=themeCards();
 h+=secHead('One contract, moulded per niche — no clashes');
 h+=lrow('palette','Theme owns the look','Tokens, type, sections — scoped as --thm-* per install',pill('Contract','grey'))
  +lrow(niche().icon,niche().label+' adapter owns the workflow',ad.catalogue+' · '+ad.actions.map(function(a){return a[0]}).join(' · ')+' · data from '+niche().app,pill('Auto','blue'))
  +lrow('lock','Namespaced install per business',inst.id+' · own settings, sections & data — switching business never merges them',pill('Isolated','green'))
  +lrow('refresh','Same theme, different business','Preview any theme as Retail, Restaurant, Salon or Dance — sections and actions change, the look stays',pill('Try Preview','blue'));
 h+=secHead('Live adapter mapping · '+live.name+' on '+niche().label);
 h+=adapterMapHTML(S.niche);
 return h;
};

VIEWS.profile=function(){
 var o=S.owner;
 var h=head('Personal','user',
   {label:'Save',icon:'check',fn:'saveProfile'},
   null,[]);
 h+='<div class="lrow" style="border-bottom:0;padding-top:2px"><span class="avatar" style="width:44px;height:44px;font-size:15px;background:#1a1a1a;color:#fff">DO</span>'
  +'<span class="grow"><b style="font-size:15px">'+esc(o.name)+'</b><small>Owner · '+esc(S.biz.name)+' · since Aug 2025</small></span>'
  +pill(S.plan==='package'?'Package':'Software only','black')+'</div>';
 h+='<div style="margin-top:14px"><div class="f2">'
  +field('Full name','pf_name',o.name)+field('Mobile (WhatsApp)','pf_phone',o.phone)
  +field('Email','pf_email',o.email)+field('City','pf_city',o.city)
  +'</div></div>';
 h+=secHead('Account');
 h+=lrow('card','Plan & billing',planName()+' · '+planSub(),'','go:plan')
  +lrow('lock','Settings','Appearance, PIN, notifications & privacy','','go:settings')
  +lrow('message','Billing on WhatsApp','Invoices & receipts go to '+esc(o.phone),pill('On','green'),'go:autopay');
 return h;
};
function saveProfile(){
 S.owner.name=$('pf_name').value.trim()||S.owner.name;
 S.owner.phone=$('pf_phone').value.trim();S.owner.email=$('pf_email').value.trim();S.owner.city=$('pf_city').value.trim();
 renderAll();toast('Personal details saved');
}

/* ================= Team: owner view, roles, staff login, QR attendance ================= */
function staffStatusPill(x){
 if(x.status!=='in')return pill('Out','grey');
 if(x.onBreak)return pill('On break · '+x.breakSince,'amber');
 return pill('In · '+x.since,'green');
}
function dashLabel(id){var f=DASH_SECTIONS.filter(function(d){return d[0]===id})[0];return f?f[1]:id}
function accessChips(r){
 return '<div class="accesschips">'+r.dash.map(function(id){return pill(dashLabel(id),'grey')}).join('')
  +pill('My team · own','green')+'</div>';
}
/* staff pages use the Overview card system: ov-head + st-card grid */
function stCard(icon,title,body,cls,more,moreFn){
 return '<section class="st-card '+(cls||'')+'" aria-label="'+title+'">'
  +ovHead(icon,title,more||'',moreFn||'')+body+'</section>';
}
function stMetric(icon,label,val,sub,fn){
 var inner='<span class="mic">'+ic(icon,'sm')+'</span><span class="mlbl">'+label+'</span>'
  +'<span class="mval">'+val+'</span><span class="msub">'+sub+'</span>';
 return fn?'<button class="st-metric"'+fnAttr(fn)+' aria-label="'+label+': '+val+'. '+sub+'">'+inner+'</button>'
          :'<div class="st-metric">'+inner+'</div>';
}
function stMetrics(items){return '<div class="st-metrics">'+items.join('')+'</div>'}
function stKv(k,v){return '<div class="st-kv"><span>'+k+'</span><b>'+v+'</b></div>'}
function stPerson(s,sub,right){
 return '<div class="st-row"><span class="avatar">'+initials(s.name)+'</span>'
  +'<span class="grow"><b>'+esc(s.name)+'</b><small>'+sub+'</small></span>'
  +(right?'<span class="st-end">'+right+'</span>':'')+'</div>';
}
function stLink(icon,title,sub,right,fn){
 return '<button class="st-row"'+fnAttr(fn)+' aria-label="'+title+'">'
  +'<span class="tile">'+ic(icon)+'</span>'
  +'<span class="grow"><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'
  +(right?'<span class="st-end">'+right+'</span>':'')
  +'<span class="chev">'+ic('chev','sm')+'</span></button>';
}
VIEWS.staff=function(){
 ensureTeam();
 var inn=S.staff.filter(function(x){return x.status==='in'&&!x.onBreak}).length;
 var brk=S.staff.filter(function(x){return x.onBreak}).length;
 var pend=S.staff.filter(function(x){return x.docs.pan==='Pending'}).length;
 var h=head('Team','users',
   {label:'Add member',short:'Add',icon:'plus',fn:'addStaffForm'},
   {label:'Roles',icon:'key',fn:'go:roles'},
   [{label:'Attendance',icon:'clock',fn:'go:clockin'},{label:'Export',icon:'download',fn:'exportStaff'}]);
 h+='<div class="st-wrap">';
 h+=stMetrics([
   stMetric('users','Members',String(S.staff.length),'With staff logins',''),
   stMetric('clock','In now',window.TEAM_LIVE?'—':inn+' of '+S.staff.length,window.TEAM_LIVE?'Attendance not set up yet':(brk?brk+' on break':'First in 9:58 AM'),'go:clockin'),
   stMetric('chart','Attendance',window.TEAM_LIVE?'—':'92%',window.TEAM_LIVE?'Not set up yet':'December 2026','go:clockin'),
   stMetric('doc','Documents',window.TEAM_LIVE?'—':(S.staff.length*5-pend)+' of '+(S.staff.length*5),window.TEAM_LIVE?'Not set up yet':(pend?pend+' pending':'All verified'),'go:documents')]);
 h+='<div class="st-grid">';
 h+=stCard('users','Members & login credentials',
   toolbar('Search and filter',['All','In','Out','Manager','Cashier'])
   +'<div class="st-rows">'+S.staff.map(function(x,i){
     return '<div class="st-row"><span class="avatar">'+initials(x.name)+'</span>'
      +'<span class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+' · '+esc(x.phone)+' · '+esc(x.id)+'</small></span>'
      +'<span class="st-end">'+staffStatusPill(x)
      +'<button class="dots"'+actAttr('staffMenu',i)+' aria-label="Actions for '+esc(x.name)+'">'+ic('dots','sm')+'</button></span></div>';
   }).join('')+'</div>'
   +'<p class="st-note">Owner has full access. Every member signs in with the mobile + PIN created here.</p>',
   'twothird');
 h+=stCard('idcard','Staff login & attendance',
   '<div class="st-rows">'
   +stLink('idcard','Staff login','Sign in as a team member',pill('Preview','blue'),'staffLoginOpen')
   +stLink('qr','POS attendance QR','Select who you are, scan QR',pill('Live','green'),'posQrOpen')
   +stLink('key','Roles & access','Sections + app tabs per role',pill(S.roles.length+' roles','grey'),'go:roles')
   +'</div><p class="st-note bottom">Staff see only their role sections and app tabs. Plans, invoices, Autopay and Admin stay owner-only.</p>',
   'third');
 h+='</div>';
 if(window.TEAM_LIVE){h+='<p class="st-note">Attendance, documents and payslips are not connected yet.</p></div>';return h}
 h+='<div class="st-grid">';
 h+=stCard('chart','Attendance this week',
   '<div class="ov-valrow"><span class="ov-big2">92%</span><span class="ov-delta">Present vs roster</span></div>'
   +barChart([4,4,3,4,4,2,0],['Mon','Tue','Wed','Thu','Fri','Sat','Sun']),
   'twothird','Attendance','go:clockin');
 h+=stCard('doc','Documents & payslips',
   stKv('Uploaded',(S.staff.length*5-pend)+' of '+(S.staff.length*5))
   +stKv('Pending',pend?pend+' document':'None')
   +stKv('Payslips','Nov 2026 · paid')
   +'<div class="st-actions"><button class="btn ghost" data-act="go" data-arg="documents">Open documents</button></div>',
   'third');
 h+='</div></div>';
 return h;
};
function exportStaff(){
 ensureTeam();
 var csv='name,role,phone,employee_id,status\n'+S.staff.map(function(s){return [s.name,s.role,s.phone,s.id,s.onBreak?'break':s.status].join(',')}).join('\n');
 download(csv,'auzslab-staff-sample.csv','text/csv');
 toast('Staff CSV downloaded (sample)');
}
function staffMenu(el,i){
 openMenu(el,menuItems([
  {label:'Profile & credentials',icon:'idcard',fn:'staffDetail:'+i},
  {label:'View as staff login',icon:'eye',fn:'loginAs:'+i},
  {label:'ID card',icon:'qr',fn:'idCardOpen:'+i},
  {label:'Change role',icon:'key',fn:'changeRoleForm:'+i},
  {label:'Reset PIN',icon:'lock',fn:'resetPin:'+esc(S.staff[i].name)},
  {label:'Remove staff',icon:'trash',danger:true,fn:'removeStaff:'+i}
 ]),220);
}
function resetPin(name){toast('New PIN sent to '+name+' on WhatsApp (sample)')}
function removeStaff(i){var n=S.staff[i].name;S.staff.splice(i,1);if(SESSION.idx===i)SESSION={as:'owner',idx:-1};renderAll();toast(n+' removed')}
function addStaffForm(){
 ensureTeam();
 openSheet(sheetHead('Add staff','Owner creates the team account. Invite goes on WhatsApp with login PIN.')
  +field('Full name','st_name','','e.g. Meera Joshi')
  +'<div class="field"><label for="st_role">Role</label><select id="st_role">'
  +S.roles.map(function(r){return '<option>'+esc(r.name)+'</option>'}).join('')+'</select></div>'
  +field('Mobile (login ID · WhatsApp)','st_phone','','+91 …')
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="addStaff">Create & send invite</button></div>');
}
function addStaff(){
 var n=$('st_name').value.trim();if(!n){toast('Enter the staff member name');return}
 S.staff.push({name:n,role:$('st_role').value,phone:$('st_phone').value.trim()||'+91 —',status:'out',since:'—'});
 ensureTeam();
 var x=S.staff[S.staff.length-1];
 closeSheet();renderAll();toast(n+' added · login '+x.phone+' · PIN '+x.pin+' sent on WhatsApp (sample)');
}
function changeRoleForm(i){
 ensureTeam();var s=S.staff[i];
 openSheet(sheetHead('Change role',esc(s.name)+' · access updates in dashboard and '+esc(niche().app)+' at once')
  +'<div class="field"><label for="cr_role">Role</label><select id="cr_role">'
  +S.roles.map(function(r){return '<option'+(r.name===s.role?' selected':'')+'>'+esc(r.name)+'</option>'}).join('')+'</select></div>'
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn"'+actAttr('saveChangeRole',i)+'>Save role</button></div>');
}
function saveChangeRole(i){
 S.staff[i].role=$('cr_role').value;closeSheet();renderAll();
 toast(S.staff[i].name+' is now '+S.staff[i].role+' — sections & app tabs updated');
}
function idCardHTML(x){
 return '<div class="idcard"><div class="idtop"><span class="tile" style="width:32px;height:32px;border-radius:9px;background:#fff;color:#000;display:grid;place-items:center">'+ic(niche().icon,'sm')+'</span>'
  +'<span style="flex:1;min-width:0"><b>'+esc(S.biz.name)+'</b><small>Employee ID card · '+esc(niche().label)+'</small></span>'+pill('Staff','grey')+'</div>'
  +'<div class="idbody"><span class="idphoto">'+initials(x.name)+'</span>'
  +'<span class="idinfo"><b>'+esc(x.name)+'</b>'
  +'<small>'+esc(x.role)+' · '+esc(appRole(x.role))+'</small>'
  +'<small class="idline">Employee ID · <b style="display:inline;font-size:12.5px">'+esc(x.id)+'</b></small>'
  +'<small>Mobile · '+esc(x.phone)+'</small>'
  +'<small>Joined · '+esc(x.joined)+'</small></span>'
  +'<span class="idqr" aria-label="ID card QR">'+qrSVG('AUZID|'+S.biz.name+'|'+x.id+'|'+x.name+'|'+x.role)+'</span></div>'
  +'<div class="idfoot"><span>Scan to verify staff</span><span>Valid till Dec 2027</span></div></div>';
}
function idCardOpen(i){
 ensureTeam();var x=S.staff[i];
 pageDetail('ID card',esc(x.name)+' · '+esc(x.role),
  idCardHTML(x)+'<p style="color:var(--mut);font-size:12px;margin:12px 0 0">Issued automatically when the owner creates the team account. The QR verifies the employee at the POS.</p>',
  '<button class="btn ghost"'+actAttr('downloadIdCard',i)+'>Download ID card</button><button class="btn" data-act="closeSheet">Done</button>');
}
function downloadIdCard(i){
 var x=S.staff[i];
 download('AUZslab ID card\n'+S.biz.name+'\n'+x.name+' · '+x.role+'\nEmployee ID '+x.id+'\nMobile '+x.phone+'\nJoined '+x.joined+'\nValid till Dec 2027 (sample)',
  'id-card-'+x.id.toLowerCase()+'.txt','text/plain');
 toast('ID card downloaded (sample)');
}
function staffDetail(i){
 ensureTeam();var s=S.staff[i],r=roleOf(s.role),st=attStats(s,i);
 pageDetail(s.name,s.role+' · '+s.phone+' · '+s.id,
  secHead('Login credentials')
  +kv('Login ID (mobile)',esc(s.phone))+kv('PIN',esc(s.pin)+' · sample, sent on WhatsApp')
  +kv('Dashboard access',r.dash.length+' sections + My team')
  +accessChips(r)
  +kv(niche().app+' tabs',(r.app[S.niche]||[]).map(function(t){
      var f=appTabsFor(S.niche).filter(function(x){return x[0]===t})[0];return f?f[1]:t}).join(' · ')||'None')
  +kv('App role',appRole(s.role)+' · synced from Team')
  +secHead('Attendance · Dec 2026')
  +kv('Present',st.present+' days · '+st.hours+' work hours')
  +kv('Leave / absent',st.leave+' leave · '+st.absent+' absent')
  +kv('Status now',s.onBreak?'On break since '+s.breakSince:s.status==='in'?'Checked in since '+s.since+' · QR at POS':'Checked out')
  +secHead('Documents provided')
  +kv('Photo',s.docs.photo)+kv('Aadhaar',s.docs.aadhaar)+kv('PAN',s.docs.pan)
  +kv('Offer letter',s.docs.offer)+kv('Bank details',s.docs.bank)
  +secHead('Pay')
  +kv('Latest payslip','Nov 2026 · '+inr(s.pay))
  +kv('Leave balance','Casual '+(s.leave.casual-s.leave.casualUsed)+' · Sick '+(s.leave.sick-s.leave.sickUsed)),
  '<button class="btn ghost"'+actAttr('idCardOpen',i)+'>ID card</button>'
  +'<button class="btn ghost"'+actAttr('changeRoleForm',i)+'>Change role</button>'
  +'<button class="btn"'+actAttr('loginAs',i)+'>View as staff</button>');
}
VIEWS.documents=function(){
 ensureTeam();
 var h=head('Documents','doc',
   {label:'Upload',icon:'plus',fn:'toast:Document upload opens here (sample)'},
   {label:'Team',icon:'users',fn:'go:staff'},
   [{label:'Attendance',icon:'clock',fn:'go:clockin'}]);
 var pending=S.staff.filter(function(s){return s.docs.pan==='Pending'}).length;
 h+=summary('Team documents',(S.staff.length*5-pending)+' of '+(S.staff.length*5)+' uploaded',
   pending+' pending · payslips till Nov 2026','go:staff');
 h+=secHead('Member documents');
 h+='<div>'+S.staff.map(function(s,i){
   var pend=s.docs.pan==='Pending';
   return '<button class="lrow docrow"'+actAttr('staffDetail',i)+' aria-label="Documents for '+esc(s.name)+'">'
   +'<span class="avatar" style="width:32px;height:32px">'+initials(s.name)+'</span>'
   +'<span class="grow"><b>'+esc(s.name)+'</b><span class="meta1">Photo · Aadhaar · PAN · offer letter'+(pend?' · PAN pending':'')+'</span></span>'
   +'<span class="end">'+pill(pend?'1 pending':'Verified',pend?'amber':'green')+'</span>'
   +'<span class="chev">'+ic('chev','sm')+'</span></button>';
 }).join('')+'</div>';
 h+=secHead('Payslips · Nov 2026');
 h+='<div>'+S.staff.map(function(s,i){
   return '<div class="lrow"><span class="tile">'+ic('receipt')+'</span><span class="grow"><b>'+esc(s.name)+'</b><span class="meta1">'+esc(s.role)+' | '+attStats(s,i).present+' days present</span></span>'
   +'<span class="end"><span class="amt">'+inr(s.pay)+'</span>'+pill('Paid','green')+'</span>'
   +'<button class="btn sm ghost"'+actAttr('toast','Payslip sent to '+s.name+' on WhatsApp (sample)')+'>Send</button></div>';
 }).join('')+'</div>';
 h+=secHead('Business documents');
 h+=lrow('doc','GST certificate','GSTIN '+esc(S.biz.gstin),pill('Verified','green'))
  +lrow('doc','Shop licence','Valid till Mar 2027',pill('Verified','green'))
  +lrow('doc','AUZslab agreement',planName(),pill('Signed','grey'),'go:plan');
 return h;
};

function rolePerms(){ensureTeam();
 return PERM_DEFS.map(function(p){
   var m={};S.roles.forEach(function(r){m[r.name]=r.perms[p[0]]?1:0});
   return [p[1],m];});}
/* ---- roles: owner creates, section/tab-wise access ---- */
var ROLE_UI={app:null};
VIEWS.roles=function(){
 ensureTeam();
 var h=head('Roles','key',
   {label:'Add role',short:'Add',icon:'plus',fn:'addRoleForm'},null,
   [{label:'Team',icon:'users',fn:'go:staff'}]);
 h+='<div class="note">'+ic('crown')+'<span><b>Owner</b> has full access to everything. Staff see only what their role allows — in this dashboard and inside '+esc(niche().app)+'. Plans, invoices, Autopay, Admin and Roles stay owner-only.</span></div>';
 h+=secHead('Roles');
 h+='<div>'+S.roles.map(function(r,ri){
     var n=S.staff.filter(function(s){return s.role===r.name}).length;
     return '<button class="lrow"'+actAttr('roleDetail',ri)+'><span class="tile">'+ic('key')+'</span>'
      +'<span class="grow"><b>'+esc(r.name)+'</b><span class="meta1">'+n+' '+(n===1?'person':'people')
      +' | '+r.dash.length+' dashboard sections | '+((r.app[S.niche]||[]).length)+' '+esc(niche().app)+' tabs</span></span>'
      +'<span class="chev">'+ic('chev','sm')+'</span></button>';
   }).join('')+'</div>';
 h+=secHead('Who can do what');
 h+='<div>'+PERM_DEFS.map(function(p){
     var allowed=S.roles.filter(function(r){return r.perms[p[0]]}).map(function(r){return r.name});
     return '<div class="lrow"><span class="grow"><b>'+p[1]+'</b><span class="meta1">'+(allowed.length?allowed.join(' | '):'Owner only')+'</span></span>'
      +pill(allowed.length?allowed.length+' roles':'Owner',allowed.length?'grey':'black')+'</div>';
   }).join('')+'</div>';
 return h;
};
function addRoleForm(){
 ensureTeam();
 openSheet(sheetHead('Add role','Copy access from an existing role, then adjust section by section.')
  +field('Role name','nr_name','','e.g. Senior cashier')
  +'<div class="field"><label for="nr_copy">Copy access from</label><select id="nr_copy">'
  +S.roles.map(function(r){return '<option>'+esc(r.name)+'</option>'}).join('')+'</select></div>'
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="addRole">Create role</button></div>');
}
function addRole(){
 var n=$('nr_name').value.trim();if(!n){toast('Enter the role name');return}
 if(S.roles.some(function(r){return r.name.toLowerCase()===n.toLowerCase()})){toast('That role already exists');return}
 var src=roleOf($('nr_copy').value);
 S.roles.push({name:n,dash:src.dash.slice(),app:JSON.parse(JSON.stringify(src.app)),perms:Object.assign({},src.perms)});
 closeSheet();renderAll();roleDetail(S.roles.length-1);
 toast(n+' role created — set its access');
}
function roleToggleRow(ri,kind,key,label,sub,on,locked){
 return '<div class="roleperm"><span class="grow"><b>'+label+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'
  +(locked?pill('Owner only','black')
    :'<button class="switch '+(on?'on':'')+'" role="switch" aria-checked="'+!!on+'" aria-label="'+label+'"'
     +actAttr('roleToggle',ri,kind,key)+'></button>')+'</div>';
}
function roleDetail(ri){
 ensureTeam();var r=S.roles[ri];if(!r)return;
 if(!ROLE_UI.app)ROLE_UI.app=S.niche;
 var appNiche=ROLE_UI.app,appName=nicheBase(appNiche).app;
 var members=S.staff.filter(function(s){return s.role===r.name});
 var body=secHead('Dashboard sections')
  +'<div class="roleperm"><span class="grow"><b>My team · own attendance, leave, ID card</b><small>Always on for every staff login</small></span>'+pill('Always','green')+'</div>'
  +DASH_SECTIONS.map(function(d){
     var gated=['website','builder','themes','enquiries','crm','whatsapp','reviews'].indexOf(d[0])>-1;
     return roleToggleRow(ri,'dash',d[0],d[1],gated?'Website + CRM plan':'',r.dash.indexOf(d[0])>-1,false);
   }).join('')
  +secHead('App tabs · '+appName)
  +'<div class="seg light" role="group" aria-label="Choose app" style="max-width:520px;margin-bottom:6px">'
  +[['retail','AUZsStyle'],['restaurant','AUZsPOS'],['salon','Salon'],['dance','Dance']].map(function(a){
     return '<button class="'+(appNiche===a[0]?'on':'')+'"'+actAttr('roleAppPick',ri,a[0])+' aria-pressed="'+(appNiche===a[0])+'">'+a[1]+'</button>';
   }).join('')+'</div>'
  +appTabsFor(appNiche).map(function(t){
     return roleToggleRow(ri,'app',t[0],t[1],t[0]==='admin'?'Plan, billing & team inside the app':'',
       (r.app[appNiche]||[]).indexOf(t[0])>-1,t[0]==='admin');
   }).join('')
  +secHead('Permissions')
  +PERM_DEFS.map(function(p){return roleToggleRow(ri,'perm',p[0],p[1],'',!!r.perms[p[0]],false)}).join('')
  +secHead('Owner-only · never granted')
  +['Plans & revenue share','Invoices & Autopay','Admin tab','Roles & access','Business details','Settings']
    .map(function(x){return roleToggleRow(ri,'x',x,x,'',false,true)}).join('')
  +secHead('People with this role')
  +(members.length?members.map(function(s){
      return '<div class="lrow"><span class="avatar" style="width:30px;height:30px">'+initials(s.name)+'</span><span class="grow"><b>'+esc(s.name)+'</b><small>'+esc(s.phone)+'</small></span>'+staffStatusPill(s)+'</div>';
    }).join(''):'<p style="color:var(--mut);font-size:12.5px;margin:6px 0">No one yet — assign from Team → member → Change role.</p>');
 pageDetail(r.name+' role','Access applies to dashboard + every app, per business',body,
  (members.length?'':'<button class="btn ghost" style="color:var(--red)"'+actAttr('deleteRole',ri)+'>Delete role</button>')
  +'<button class="btn" data-act="closeSheet">Done</button>');
}
function roleToggle(ri,kind,key){
 var r=S.roles[ri];if(!r)return;
 if(kind==='dash'){
   var i=r.dash.indexOf(key);
   if(i>-1)r.dash.splice(i,1);else r.dash.push(key);
 }else if(kind==='app'){
   if(key==='admin'){toast('Admin is owner-only');return}
   var arr=r.app[ROLE_UI.app]||(r.app[ROLE_UI.app]=[]);
   var j=arr.indexOf(key);if(j>-1)arr.splice(j,1);else arr.push(key);
 }else if(kind==='perm'){
   r.perms[key]=r.perms[key]?0:1;
 }
 roleDetail(ri);
 toast(r.name+' access updated — staff see it on next login');
}
function deleteRole(ri){
 var r=S.roles[ri];
 if(S.staff.some(function(s){return s.role===r.name})){toast('Role is in use');return}
 S.roles.splice(ri,1);closeSheet();renderAll();toast(r.name+' role deleted');
}

/* ---- owner attendance board ---- */
VIEWS.clockin=function(){
 ensureTeam();
 var inn=S.staff.filter(function(x){return x.status==='in'&&!x.onBreak}).length;
 var brk=S.staff.filter(function(x){return x.onBreak}).length;
 var out=S.staff.length-inn-brk;
 var h=head('Attendance','clock',
   {label:'POS QR',short:'POS QR',icon:'qr',fn:'posQrOpen',green:true},
   {label:'Export',icon:'download',fn:'exportAttendance'},
   [{label:'Team',icon:'users',fn:'go:staff'},{label:'Export month report',icon:'download',fn:'exportAttendance'}]);
 h+='<div class="st-wrap">';
 h+=stMetrics([
   stMetric('clock','In now',inn+' of '+S.staff.length,'First in 9:58 AM',''),
   stMetric('pause','On break',String(brk),brk?'Back soon':'Nobody on break',''),
   stMetric('logout','Out',String(out),'Not checked in',''),
   stMetric('chart','Attendance','92%','December 2026','')]);
 h+='<div class="st-grid">';
 h+=stCard('users','Today · live',
   '<div class="st-rows">'+S.staff.map(function(x,i){
     return stPerson(x,esc(x.role)
       +(x.onBreak?' · break since '+x.breakSince:x.status==='in'?' · in since '+x.since+' · QR':' · out'),
       staffStatusPill(x)
       +'<button class="btn sm ghost"'+actAttr('toggleClock',i)+' aria-label="Correct attendance for '+esc(x.name)+'">Correct</button>');
   }).join('')+'</div>'
   +'<p class="st-note">No attendance hardware. At the POS the staff member selects who they are, the POS shows a rotating QR, and they scan it from their own dashboard — check-in, break and check-out, in real time.</p>',
   'twothird','POS QR','posQrOpen');
 var pendL=S.leaveReqs.filter(function(x){return x.status==='Pending'});
 var pendC=S.corrections.filter(function(x){return x.status==='Pending'});
 var waiting='';
 if(pendL.length||pendC.length){
  waiting=pendL.map(function(x){
    return '<div class="st-req"><b>'+esc(x.who)+' · '+esc(x.type)+'</b>'
     +'<small>'+esc(x.from)+' – '+esc(x.to)+' · '+esc(x.reason)+'</small>'
     +'<div class="st-actions"><button class="btn ghost"'+actAttr('approveLeave',S.leaveReqs.indexOf(x),0)+'>Reject</button>'
     +'<button class="btn green"'+actAttr('approveLeave',S.leaveReqs.indexOf(x),1)+'>Approve</button></div></div>';
  }).join('')+pendC.map(function(x){
    return '<div class="st-req"><b>'+esc(x.who)+' · correction</b>'
     +'<small>'+esc(x.day)+' · '+esc(x.note)+'</small>'
     +'<div class="st-actions"><button class="btn ghost"'+actAttr('approveCorrection',S.corrections.indexOf(x),0)+'>Reject</button>'
     +'<button class="btn green"'+actAttr('approveCorrection',S.corrections.indexOf(x),1)+'>Approve</button></div></div>';
  }).join('');
 }else{
  waiting='<p class="st-empty">Nothing waiting. Leave and correction requests from staff land here for approval.</p>'
   +stKv('Leave requests','0 pending')+stKv('Corrections','0 pending');
 }
 h+=stCard('cal','Waiting for owner',waiting,'third');
 h+='</div><div class="st-grid">';
 h+=stCard('chart','December 2026 · month report',
   '<div class="st-table month"><div class="st-thead"><span>Member</span><span>Present</span><span>Leave</span><span>Absent</span><span>Hours</span><span>Overtime</span></div>'
   +S.staff.map(function(x,i){var st=attStats(x,i);
     return '<div class="st-trow"><span class="who"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+'</small></span>'
      +'<span class="num" data-l="Present">'+st.present+'</span>'
      +'<span class="num" data-l="Leave">'+st.leave+'</span>'
      +'<span class="num" data-l="Absent">'+st.absent+'</span>'
      +'<span class="num" data-l="Work hours">'+st.hours+' h</span>'
      +'<span class="num" data-l="Overtime">'+st.overtime+' h</span></div>';
   }).join('')+'</div>'
   +'<div class="st-actions"><button class="btn ghost" data-act="exportAttendance">'+ic('download','sm')+'Export month report</button></div>',
   'twothird');
 h+=stCard('qr','Real-time activity',
   S.attEvents.length
    ? '<div class="st-rows">'+S.attEvents.slice(0,8).map(function(e){
        return '<div class="st-row"><span class="tile">'+ic('qr')+'</span>'
         +'<span class="grow"><b>'+esc(e.who)+'</b><small>'+esc(e.what)+'</small></span>'
         +'<span class="st-when">'+esc(e.when)+'</span></div>';
      }).join('')+'</div>'
    : '<p class="st-empty">QR scans will appear here live — check-in, break and check-out as they happen at the POS.</p>'
      +'<div class="st-actions"><button class="btn green" data-act="posQrOpen">'+ic('qr','sm')+'Open POS QR</button></div>',
   'third');
 h+='</div><div class="st-grid">';
 h+=stCard('cal','Week view',
   '<div class="st-table week"><div class="st-thead"><span>Name</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Hours</span></div>'
   +S.staff.map(function(x,i){
     return '<div class="st-trow"><span class="who"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+'</small></span>'
      +'<span class="num" data-l="Mon">9:5'+i+'</span>'
      +'<span class="num" data-l="Tue">10:0'+i+'</span>'
      +'<span class="num" data-l="Wed">'+(i===2?'Leave':'9:58')+'</span>'
      +'<span class="num" data-l="Thu">10:02</span>'
      +'<span class="num" data-l="Fri">'+(x.status==='in'?esc(x.since):'—')+'</span>'
      +'<span class="num" data-l="Hours">'+(34+i*2)+' h</span></div>';
   }).join('')+'</div>',
   'twothird');
 h+=stCard('cal','Leave & holidays',
   '<div class="st-rows">'
   +'<div class="st-row"><span class="tile">'+ic('cal')+'</span><span class="grow"><b>Sana Khan · leave</b><small>Tomorrow</small></span><span class="st-end">'+pill('Approved','green')+'</span></div>'
   +'<div class="st-row"><span class="tile">'+ic('cal')+'</span><span class="grow"><b>Store holiday</b><small>26 Jan · Republic Day</small></span><span class="st-end">'+pill('Holiday','grey')+'</span></div>'
   +'</div>',
   'third');
 h+='</div></div>';
 return h;
};
function toggleClock(i){
 var s=S.staff[i];
 if(s.status==='in'){s.status='out';s.onBreak=false;s.since='—';toast(s.name+' checked out (owner correction)')}
 else{s.status='in';s.since=nowTime();toast(s.name+' checked in at '+s.since+' (owner correction)')}
 S.attEvents.unshift({who:s.name,what:s.status==='in'?'Checked in · owner correction':'Checked out · owner correction',when:nowTime()});
 renderAll();
}
function exportAttendance(){
 ensureTeam();
 var csv='member,role,present,leave,absent,work_hours,overtime_hours\n'
  +S.staff.map(function(s,i){var st=attStats(s,i);
    return [s.name,s.role,st.present,st.leave,st.absent,st.hours,st.overtime].join(',')}).join('\n');
 download(csv,'auzslab-attendance-dec-2026-sample.csv','text/csv');
 toast('Attendance month report downloaded (sample)');
}
function approveLeave(i,ok){
 var x=S.leaveReqs[i];if(!x)return;
 x.status=ok?'Approved':'Rejected';
 if(ok){var s=S.staff.filter(function(y){return y.name===x.who})[0];
   if(s)s.leave.casualUsed=Math.min(s.leave.casual,s.leave.casualUsed+1)}
 renderAll();toast(x.who+' leave '+x.status.toLowerCase());
}
function approveCorrection(i,ok){
 var x=S.corrections[i];if(!x)return;
 x.status=ok?'Approved':'Rejected';renderAll();
 toast(x.who+' correction '+x.status.toLowerCase());
}

/* ---- staff login ---- */
var LOGIN_IDX=-1;
function staffLoginOpen(){
 ensureTeam();
 openSheet(sheetHead('Staff login','Select who you are — team accounts created by the owner.')
  +'<div class="st-login st-rows">'+S.staff.map(function(x,i){
     return '<button class="st-row"'+actAttr('staffLoginPick',i)+' aria-label="Sign in as '+esc(x.name)+'">'
      +'<span class="avatar">'+initials(x.name)+'</span>'
      +'<span class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+' · '+esc(x.phone)+'</small></span>'
      +'<span class="st-end">'+staffStatusPill(x)+'</span>'
      +'<span class="chev">'+ic('chev','sm')+'</span></button>';
   }).join('')+'</div>'
  +'<p class="st-login-note">Owner signs in separately and keeps full access.<br>Staff see only their role sections and app tabs.</p>');
}
function staffLoginPick(i){
 ensureTeam();var x=S.staff[i];LOGIN_IDX=i;
 openSheet(sheetHead('Welcome, '+esc(x.name.split(' ')[0]),esc(x.role)+' · '+esc(S.biz.name))
  +'<div class="st-login-id"><span class="avatar">'+initials(x.name)+'</span>'
  +'<span class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+' · '+esc(x.id)+'</small></span>'
  +staffStatusPill(x)+'</div>'
  +'<div class="st-kv"><span>Login ID (mobile)</span><b>'+esc(x.phone)+'</b></div>'
  +'<div class="field st-pin" style="margin-top:14px"><label for="loginPin">PIN</label>'
  +'<input id="loginPin" type="password" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="••••" aria-label="4-digit PIN"></div>'
  +'<p class="st-pin-hint">Preview PIN: <b>'+esc(x.pin)+'</b> (sample — real PIN goes on WhatsApp)</p>'
  +'<div class="actions st-login-actions"><button class="btn ghost" data-act="staffLoginOpen">Back</button>'
  +'<button class="btn green"'+actAttr('staffLoginSubmit',i)+'>Sign in</button></div>');
 if(!isPhoneLayout())setTimeout(function(){var el=$('loginPin');if(el)el.focus()},120);
}
function staffLoginSubmit(i){
 var x=S.staff[i],v=($('loginPin').value||'').trim();
 if(v!==x.pin){toast('Wrong PIN — try the preview PIN shown');return}
 loginAs(i);
}
function loginAs(i){
 ensureTeam();
 SESSION={as:'staff',idx:i};
 S.page='myteam';
 closeSheet();closeDrawer();closeMenu();
 scrollPageTop();renderAll();
 toast('Signed in as '+S.staff[i].name+' · '+S.staff[i].role+' access');
}
function logoutStaff(){
 var n=isStaff()?me().name:'Staff';
 SESSION={as:'owner',idx:-1};
 S.page='overview';
 closeSheet();closeDrawer();closeMenu();
 scrollPageTop();renderAll();
 toast(n+' logged out — owner view, full access');
}

/* ---- POS QR attendance: select who you are -> rotating QR -> scan ---- */
var QRSTATE={idx:-1,action:'in',code:'',exp:0,timer:null};
function qrActionLabel(a,x){
 if(a==='in')return 'Check in';
 if(a==='out')return 'Check out';
 return x&&x.onBreak?'End break':'Start break';
}
function posQrOpen(action){
 ensureTeam();
 if(action)QRSTATE.action=action;
 openPage('POS attendance QR','No hardware — the POS is the attendance machine',
  '<div class="st-wrap"><div class="st-grid">'
  +stCard('users','1 · Select who you are',
    '<div class="st-rows">'+S.staff.map(function(x,i){
      return '<button class="st-row"'+actAttr('posQrPick',i)+' aria-label="Generate QR for '+esc(x.name)+'">'
       +'<span class="avatar">'+initials(x.name)+'</span>'
       +'<span class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+' · '+esc(x.id)+'</small></span>'
       +'<span class="st-end">'+staffStatusPill(x)+'</span>'
       +'<span class="chev">'+ic('chev','sm')+'</span></button>';
    }).join('')+'</div>',
    'wide')
  +stCard('qr','How it works',
    stKv('Step 2','POS generates a rotating QR')
    +stKv('Step 3','Staff scans it from My team')
    +stKv('Marks','Check-in · break · check-out')
    +'<p class="st-note">Attendance updates in real time for the owner. No separate hardware.</p>',
    'wide')
  +'</div></div>','');
}
function posQrPick(i){
 QRSTATE.idx=i;
 var x=S.staff[i];
 if(x.status!=='in')QRSTATE.action='in';
 else if(x.onBreak&&QRSTATE.action==='in')QRSTATE.action='break';
 else if(!x.onBreak&&QRSTATE.action==='in')QRSTATE.action='break';
 posQrShow();
}
function posQrShow(){
 ensureTeam();
 var x=S.staff[QRSTATE.idx];if(!x){posQrOpen();return}
 QRSTATE.exp=Date.now()+30000;
 QRSTATE.code='AUZATT|'+S.biz.name+'|'+x.id+'|'+QRSTATE.action+'|'+Math.random().toString(36).slice(2,8).toUpperCase()+'|'+QRSTATE.exp;
 openPage(niche().app+' · attendance QR','Generated at the POS for '+esc(x.name),
  '<div class="st-wrap"><div class="st-grid">'
  +stCard('qr','Scan at the POS',
    '<div class="st-qr"><div class="qrbox">'+qrSVG(QRSTATE.code)
    +'<div class="qrcode-txt">'+esc(x.id)+' · '+qrActionLabel(QRSTATE.action,x).toUpperCase()+'</div>'
    +'<small>Rotates in <b id="qrCount">30</b>s · one-time code</small></div></div>',
    'five')
  +stCard('clock','Mark attendance',
    '<div class="st-identity"><span class="avatar">'+initials(x.name)+'</span>'
    +'<span class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+' · '+esc(S.biz.name)+'</small></span>'
    +staffStatusPill(x)+'</div>'
    +'<div class="seg light" role="group" aria-label="Attendance action" style="margin-top:14px">'
    +[['in','Check in'],['break',x.onBreak?'End break':'Start break'],['out','Check out']].map(function(a){
       return '<button class="'+(QRSTATE.action===a[0]?'on':'')+'"'+actAttr('posQrAction',a[0])+' aria-pressed="'+(QRSTATE.action===a[0])+'">'+a[1]+'</button>';
     }).join('')+'</div>'
    +'<p class="st-note">Now open <b>'+esc(x.name.split(' ')[0])+'’s dashboard → My team → Scan POS QR</b> and scan this code. Attendance, break and check-out update in real time for the owner.</p>'
    +'<div class="st-actions">'
    +'<button class="btn green" data-act="scanOpen" data-arg="'+QRSTATE.action+'">'+ic('scan','sm')+'Staff scans this QR</button>'
    +'<button class="btn ghost" data-act="posQrShow">'+ic('refresh','sm')+'New code</button>'
    +'<button class="btn ghost" data-act="posQrOpen">Someone else</button></div>',
    'seven')
  +'</div></div>','');
 clearInterval(QRSTATE.timer);
 QRSTATE.timer=setInterval(function(){
   var el=$('qrCount');
   if(!el){clearInterval(QRSTATE.timer);return}
   var left=Math.ceil((QRSTATE.exp-Date.now())/1000);
   if(left<=0){posQrShow();return}
   el.textContent=left;
 },500);
}
function posQrAction(a){QRSTATE.action=a;posQrShow()}
function scanOpen(action){
 ensureTeam();
 if(action)QRSTATE.action=action;
 var idx=isStaff()?SESSION.idx:QRSTATE.idx;
 var x=S.staff[idx];
 if(!x||QRSTATE.idx!==idx||Date.now()>QRSTATE.exp){
   openSheet(sheetHead('Scan POS QR','Attendance is marked at the POS, not from home.')
    +'<div class="scanframe"><span class="scanline"></span><span style="text-align:center;padding:20px">'+ic('qr','lg')
    +'<b style="display:block;margin-top:8px">No live QR yet</b><small style="color:#c9c9c9">At the POS, select who you are first —<br>the POS then shows your rotating QR.</small></span></div>'
    +'<div class="actions st-login-actions"><button class="btn ghost" data-act="closeSheet">Close</button>'
    +'<button class="btn green"'+actAttr('posQrOpen',QRSTATE.action)+'>Open POS QR (preview)</button></div>');
   return;
 }
 openSheet(sheetHead('Scan POS QR',esc(x.name)+' · '+qrActionLabel(QRSTATE.action,x))
  +'<div class="scanframe"><span class="scanline"></span><span style="text-align:center;padding:20px">'+ic('scan','lg')
  +'<b style="display:block;margin-top:8px">Point at the POS QR</b><small style="color:#c9c9c9">'+esc(niche().app)+' counter · code expires in '+Math.max(1,Math.ceil((QRSTATE.exp-Date.now())/1000))+'s</small></span></div>'
  +'<div class="actions st-login-actions"><button class="btn ghost" data-act="closeSheet">Cancel</button>'
  +'<button class="btn green" data-act="scanSimulate">'+ic('qr','sm')+'Scan QR</button></div>');
}
function scanSimulate(){
 var x=S.staff[QRSTATE.idx];
 if(!x)return;
 if(Date.now()>QRSTATE.exp){toast('QR expired — POS shows a fresh code');posQrShow();return}
 applyAttendance(QRSTATE.idx,QRSTATE.action);
}
function applyAttendance(i,action){
 ensureTeam();
 var x=S.staff[i],t=nowTime(),what='';
 if(action==='in'){
   if(x.status==='in'&&!x.onBreak){toast(x.name+' is already checked in');return}
   x.status='in';x.since=t;x.onBreak=false;what='Checked in · QR at POS';
 }else if(action==='break'){
   if(x.status!=='in'){toast(x.name+' must check in first');return}
   if(x.onBreak){x.onBreak=false;what='Break ended · QR at POS'}
   else{x.onBreak=true;x.breakSince=t;what='Break started · QR at POS'}
 }else{
   if(x.status!=='in'){toast(x.name+' is already checked out');return}
   x.status='out';x.onBreak=false;what='Checked out · QR at POS';
 }
 S.attEvents.unshift({who:x.name,what:what,when:t});
 QRSTATE.exp=0;clearInterval(QRSTATE.timer);
 renderAll();
 openSheet(sheetHead('','')
  +'<div class="success"><span class="ring">'+ic('check','lg')+'</span>'
  +'<h2>'+what.split(' · ')[0]+'</h2><p>'+esc(x.name)+' · '+t+' · '+esc(S.biz.name)+'<br>Owner sees it live in Attendance.</p>'
  +(isStaff()?'<button class="btn block"'+actAttr('go','myteam',null,null,'closeSheet')+'>My team</button>'
            :'<button class="btn block"'+actAttr('go','clockin',null,null,'closeSheet')+'>Owner attendance</button>')
  +'<button class="linkbtn" data-act="closeSheet">Done</button></div>');
}

/* ---- staff own dashboard: My team ---- */
function calendarHTML(x,i){
 var cells=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(d){return '<span class="dow">'+d+'</span>'}).join('');
 cells+='<span></span>'; /* 1 Dec 2026 = Tuesday */
 for(var d=1;d<=31;d++){
   var t=attDay(x,i,d);
   var lbl=t==='present'?'Present':t==='leave'?'Leave':t==='absent'?'Absent':t==='off'?'Off':'';
   cells+='<span class="day '+t+(d===17?' today':'')+'"><b>'+d+'</b><small>'+lbl+'</small></span>';
 }
 return '<div class="calgrid" role="img" aria-label="December 2026 attendance calendar">'+cells+'</div>'
  +'<div class="st-legend">'+pill('Present','green')+pill('Leave','amber')+pill('Absent','red')+pill('Weekly off','grey')+'</div>';
}
VIEWS.myteam=function(){
 ensureTeam();
 var x=me()||S.staff[0],i=S.staff.indexOf(x),r=roleOf(x.role),st=attStats(x,i);
 var h=head('My team','idcard',
   {label:'Scan POS QR',short:'Scan QR',icon:'scan',fn:'scanOpen:in',green:true},
   {label:'Log out',icon:'logout',fn:'logoutStaff'},
   [{label:'Apply leave',icon:'cal',fn:'applyLeaveForm'},
    {label:'Attendance correction',icon:'edit',fn:'correctionForm'},
    {label:'Log out',icon:'logout',fn:'logoutStaff'}]);
 h+='<div class="st-wrap">';
 /* today + month summary */
 h+='<div class="st-grid">';
 h+=stCard('clock','Attendance today',
   '<div class="st-identity"><span class="avatar">'+initials(x.name)+'</span>'
   +'<span class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.role)+' · '+esc(x.id)+'</small></span>'
   +staffStatusPill(x)+'</div>'
   +'<div class="st-stats">'
   +'<div><b>'+(x.status==='in'?x.since:'—')+'</b><small>Checked in</small></div>'
   +'<div><b>'+(x.onBreak?x.breakSince:'—')+'</b><small>'+(x.onBreak?'On break since':'Break')+'</small></div>'
   +'<div><b>'+(x.status==='in'?'6 h 24 m':'0 h')+'</b><small>Worked today</small></div></div>'
   +'<div class="st-actions">'
   +(x.status!=='in'
     ?'<button class="btn green" data-act="scanOpen" data-arg="in">'+ic('scan','sm')+'Check in · scan POS QR</button>'
     :'<button class="btn" data-act="scanOpen" data-arg="break">'+ic('pause','sm')+(x.onBreak?'End break · scan QR':'Start break · scan QR')+'</button>'
      +'<button class="btn ghost" data-act="scanOpen" data-arg="out">'+ic('logout','sm')+'Check out · scan QR</button>')
   +'<button class="btn ghost" data-act="posQrOpen">'+ic('qr','sm')+'POS QR (preview)</button>'
   +(canSee('apps')?'<button class="btn ghost" data-act="go" data-arg="apps">'+ic('grid','sm')+'Open '+esc(niche().app)+'</button>':'')
   +'</div>'
   +'<p class="st-note">To use '+esc(niche().app)+', select who you are at the POS and scan the QR it generates — check-in, break and check-out all happen there. No separate hardware.</p>',
   'seven');
 h+=stCard('chart','December 2026',
   '<div class="st-stats" style="margin-top:2px">'
   +'<div><b>'+st.present+'</b><small>Days present</small></div>'
   +'<div><b>'+st.hours+' h</b><small>Work hours</small></div>'
   +'<div><b>'+st.leave+' / '+st.absent+'</b><small>Leave / absent</small></div></div>'
   +stKv('Overtime this month',st.overtime+' h')
   +stKv('Weekly off','Sundays · '+st.off+' so far')
   +stKv('Casual leave',(x.leave.casual-x.leave.casualUsed)+' of '+x.leave.casual+' left')
   +stKv('Sick leave',(x.leave.sick-x.leave.sickUsed)+' of '+x.leave.sick+' left'),
   'five');
 h+='</div>';
 /* calendar + week hours */
 var wk=[['Mon',8.5],['Tue',9],['Wed',8.5],['Thu',9.5],['Fri',8],['Sat',6.4]];
 h+='<div class="st-grid">';
 h+=stCard('cal','December 2026 · full month',calendarHTML(x,i),'seven');
 h+=stCard('clock','Work hours · this week',
   '<div class="hoursbars">'+wk.map(function(d){
     return '<span class="hb"><b>'+d[1]+'h</b><i style="height:'+Math.round(d[1]/10*72)+'px"></i>'+d[0]+'</span>';
   }).join('')+'</div>'
   +stKv('Total this week','49.9 h')+stKv('Average / day','8.3 h'),
   'five');
 h+='</div>';
 /* leave + ID card */
 var mine=S.leaveReqs.filter(function(q){return q.who===x.name});
 h+='<div class="st-grid">';
 h+=stCard('cal','Leave',
   stKv('Casual leave',(x.leave.casual-x.leave.casualUsed)+' of '+x.leave.casual+' left')
   +stKv('Sick leave',(x.leave.sick-x.leave.sickUsed)+' of '+x.leave.sick+' left')
   +(mine.length?'<div class="st-rows">'+mine.map(function(q){
       return '<div class="st-row"><span class="tile">'+ic('cal')+'</span>'
        +'<span class="grow"><b>'+esc(q.type)+'</b><small>'+esc(q.from)+' – '+esc(q.to)+' · '+esc(q.reason)+'</small></span>'
        +'<span class="st-end">'+pill(q.status,q.status==='Approved'?'green':q.status==='Rejected'?'red':'amber')+'</span></div>';
     }).join('')+'</div>'
     :'<p class="st-empty">No leave requests yet. The owner approves them in Attendance.</p>')
   +'<div class="st-actions"><button class="btn" data-act="applyLeaveForm">Apply leave</button>'
   +'<button class="btn ghost" data-act="correctionForm">Attendance correction</button></div>',
   '');
 h+=stCard('idcard','My ID card',
   idCardHTML(x)
   +'<div class="st-actions"><button class="btn ghost"'+actAttr('downloadIdCard',i)+'>'+ic('download','sm')+'Download ID card</button></div>',
   '');
 h+='</div>';
 /* profile + documents */
 h+='<div class="st-grid">';
 h+=stCard('user','Profile',
   '<div class="f2">'
   +field('Full name','mp_name',x.name)+field('Mobile (login ID)','mp_phone',x.phone)
   +field('Email','mp_email',x.email)+field('Address','mp_addr',x.address)
   +field('Emergency contact','mp_emg',x.emergency)+field('Bank account','mp_bank',x.bank)
   +'</div>'
   +stKv('Role',esc(x.role)+' · set by owner')+stKv('Employee ID',esc(x.id))+stKv('Joined',esc(x.joined))
   +'<div class="st-actions"><button class="btn" data-act="myProfileSave">Save profile</button></div>',
   '');
 h+=stCard('doc','Documents I provided',
   '<div class="st-rows">'
   +[['photo','Photo'],['aadhaar','Aadhaar card'],['pan','PAN card'],['offer','Offer letter'],['bank','Bank proof']]
     .map(function(d){
       var stt=x.docs[d[0]];
       return '<div class="st-row"><span class="tile">'+ic('doc')+'</span>'
        +'<span class="grow"><b>'+d[1]+'</b><small>'+stt+'</small></span>'
        +'<span class="st-end">'+pill(stt,stt==='Pending'?'amber':'green')
        +(stt==='Pending'?'<button class="btn sm"'+actAttr('docUpload',d[0])+'>Upload</button>':'')+'</span></div>';
     }).join('')
   +'</div>',
   '');
 h+='</div>';
 /* payslips + access */
 h+='<div class="st-grid">';
 h+=stCard('receipt','Payslips',
   '<div class="st-rows">'
   +[['Nov 2026',x.pay],['Oct 2026',x.pay],['Sep 2026',x.pay-1000]].map(function(pp){
     return '<div class="st-row"><span class="tile">'+ic('receipt')+'</span>'
      +'<span class="grow"><b>'+pp[0]+'</b><small>'+esc(x.role)+' · paid to '+esc(x.bank)+'</small></span>'
      +'<span class="st-end"><span class="amt">'+inr(pp[1])+'</span>'
      +'<button class="btn sm ghost"'+actAttr('payslipDownload',pp[0],pp[1])+'>Download</button></span></div>';
   }).join('')
   +'</div>',
   '');
 h+=stCard('key','My access · '+esc(x.role)+' role',
   '<p class="st-empty" style="margin-top:0">Dashboard sections you can open</p>'+accessChips(r)
   +'<p class="st-empty">'+esc(niche().app)+' tabs you can open</p>'
   +'<div class="accesschips">'+appTabsFor(S.niche).map(function(t){
       var on=(r.app[S.niche]||[]).indexOf(t[0])>-1&&t[0]!=='admin';
       return pill(t[1]+(on?'':' · locked'),on?'green':'grey');
     }).join('')+'</div>'
   +'<p class="st-note">Plans, invoices, Autopay and Admin are owner-only. Ask the owner to change your role for more access.</p>',
   '');
 h+='</div></div>';
 return h;
};
function myProfileSave(){
 var x=me();if(!x)return;
 x.name=$('mp_name').value.trim()||x.name;
 x.phone=$('mp_phone').value.trim()||x.phone;
 x.email=$('mp_email').value.trim();x.address=$('mp_addr').value.trim();
 x.emergency=$('mp_emg').value.trim();x.bank=$('mp_bank').value.trim();
 renderAll();toast('Profile updated');
}
function docUpload(key){
 var x=me();if(!x)return;
 x.docs[key]='Uploaded';renderAll();toast('Document uploaded — owner can verify it');
}
function applyLeaveForm(){
 openSheet(sheetHead('Apply leave','Owner approves it in Attendance.')
  +'<div class="field"><label for="lv_type">Type</label><select id="lv_type"><option>Casual leave</option><option>Sick leave</option><option>Half day</option></select></div>'
  +'<div class="f2">'+field('From','lv_from','28 Dec 2026')+field('To','lv_to','28 Dec 2026')+'</div>'
  +field('Reason','lv_reason','','e.g. Family function')
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn green" data-act="submitLeave">Send to owner</button></div>');
}
function submitLeave(){
 var x=me();if(!x)return;
 S.leaveReqs.unshift({who:x.name,type:$('lv_type').value,from:$('lv_from').value.trim()||'—',
   to:$('lv_to').value.trim()||'—',reason:$('lv_reason').value.trim()||'—',status:'Pending'});
 closeSheet();renderAll();toast('Leave request sent to owner');
}
function correctionForm(){
 openSheet(sheetHead('Attendance correction','For a missed or failed QR scan.')
  +field('Day','co_day','15 Dec 2026')
  +field('What happened','co_note','','e.g. Checked in 9:55 AM, marked absent')
  +'<div class="actions"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn green" data-act="submitCorrection">Send to owner</button></div>');
}
function submitCorrection(){
 var x=me();if(!x)return;
 S.corrections.unshift({who:x.name,day:$('co_day').value.trim()||'—',
   note:$('co_note').value.trim()||'—',status:'Pending'});
 closeSheet();renderAll();toast('Correction request sent to owner');
}
function payslipDownload(month,amt){
 var x=me()||S.staff[0];
 download('Payslip · '+month+'\n'+S.biz.name+'\n'+x.name+' · '+x.role+' · '+x.id+'\nNet pay '+inr(+amt)+'\nPaid to '+x.bank+' (sample)',
  'payslip-'+month.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.txt','text/plain');
 toast('Payslip downloaded (sample)');
}

VIEWS.cart=function(){
 var total=S.cart.reduce(function(a,c){return a+c.price*c.qty},0);
 var h=head('Invoices','cart',
   {label:'Browse add-ons',short:'Add-ons',icon:'plus',fn:'browseAddons'},
   {label:'Plan',icon:'card',fn:'go:plan'},[]);
 if(!S.cart.length){
   h+='<div style="text-align:center;padding:44px 20px"><span style="display:inline-grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--soft);color:var(--mut)">'+ic('cart','lg')+'</span>'
    +'<h3 style="margin:12px 0 4px;font-size:14.5px">Your cart is empty</h3>'
    +'<button class="btn" style="margin-top:10px" data-act="browseAddons">Browse add-ons</button></div>';
   return h;
 }
 h+='<div>'+S.cart.map(function(c,i){
     return '<div class="lrow"><span class="grow"><b>'+c.name+'</b><span class="meta1">'+c.sub+' | '+inr(c.price)+' each</span></span>'
      +'<span class="stepper"><button'+actAttr('cartQty',i,-1)+' aria-label="Decrease quantity">−</button>'
      +'<b>'+c.qty+'</b>'
      +'<button'+actAttr('cartQty',i,1)+' aria-label="Increase quantity">+</button></span>'
      +'<span class="amt" style="min-width:64px">'+inr(c.price*c.qty)+'</span></div>';
   }).join('')+'</div>';
 h+='<div style="max-width:380px;margin-left:auto;margin-top:10px">'
  +kv('Subtotal',inr(total))+kv('GST (18%)',inr(total*0.18))+kv('Total',inr(total*1.18))+'</div>'
  +'<div class="action-bar"><span class="total"><small>Total · incl. GST</small><b>'+inr(total*1.18)+'</b></span>'
  +'<button class="btn green" data-act="openCheckout">Checkout</button></div>';
 return h;
};
function cartQty(i,d){S.cart[i].qty+=d;if(S.cart[i].qty<1)S.cart.splice(i,1);renderAll()}
function browseAddons(){
 pageDetail('Add-ons','Sample catalogue — final prices set by AUZslab',
  [['Extra staff seat',599,'Per year, per seat'],['WhatsApp message pack',499,'1,000 messages'],['Extra branch',2999,'Per year'],['AI connector pack',999,'Per year']].map(function(a){
    return '<div class="lrow"><span class="grow"><b>'+a[0]+'</b><small>'+a[2]+'</small></span><span class="amt">'+inr(a[1])+'</span><button class="btn sm ghost"'+actAttr('addToCart',a[0],a[1],a[2])+'>Add</button></div>';
  }).join(''),
  '<button class="btn" data-act="closeSheet">Done</button>');
}
function addToCart(name,price,sub){
 var f=S.cart.filter(function(c){return c.name===name})[0];
 if(f)f.qty++;else S.cart.push({name:name,sub:sub,price:price,qty:1});
 closeSheet();renderAll();toast(name+' added — see Invoices & add-ons');
}
function cartTotal(){return S.cart.reduce(function(a,c){return a+c.price*c.qty},0)}
function openCheckout(){
 var total=cartTotal(),pay=total*1.18;
 var methods=[['upi','phone','UPI'],['card','card','Card'],['bank','building','Netbanking']];
 var body='<div class="paytotal"><div class="ptl"><span class="a">'+S.cart.reduce(function(a,c){return a+c.qty},0)+' items · incl. GST</span>'
  +'<span class="b">Receipt on WhatsApp</span></div><div class="ptamt">'+inr(pay)+'</div></div>'
  +'<div class="paytiles">'+methods.map(function(m){
      return '<button class="paytile" aria-pressed="'+(S.payMethod===m[0])+'"'+actAttr('setPayMethod',m[0])+'>'+ic(m[1])+'<span>'+m[2]+'</span></button>';
    }).join('')+'</div>'
  +'<div class="billrows">'
  +'<button class="billrow" aria-expanded="'+S.couponOpen+'" data-act="toggleCoupon">'+ic('percent')+'<span>Coupon</span><span class="val">'+(S.coupon?esc(S.coupon):'Add')+'</span><span class="chev">'+ic('chev','sm')+'</span></button>'
  +(S.couponOpen?'<div class="billexpand"><div class="inlineapply"><input id="couponIn" placeholder="Coupon code" value="'+esc(S.coupon)+'" aria-label="Coupon code"><button class="btn ghost" data-act="applyCoupon">Apply</button></div></div>':'')
  +'<button class="billrow" aria-expanded="'+S.gstinOpen+'" data-act="toggleGstin">'+ic('receipt')+'<span>GSTIN on invoice</span><span class="val">'+esc(S.biz.gstin||'Add')+'</span><span class="chev">'+ic('chev','sm')+'</span></button>'
  +(S.gstinOpen?'<div class="billexpand">'+field('GSTIN','co_gstin',S.biz.gstin)+'<div class="plainrow"><button class="btn ghost sm" data-act="saveGstin">Save GSTIN</button></div></div>':'')
  +'</div>'
  +'<div class="billsummary">'+kv('Subtotal',inr(total))+kv('GST (18%)',inr(total*0.18))+kv('Total',inr(pay))+'</div>';
 openSheet(sheetHead('Checkout','')
  +'<div class="billbody">'+body+'</div>'
  +'<div class="billfoot"><button class="btn green block" data-act="payNow">Pay '+inr(pay)+' · '+(S.payMethod==='upi'?'UPI':S.payMethod==='card'?'Card':'Netbanking')+'</button></div>'
 ,'bill');
}
function checkout(){openCheckout()}
function payNow(){
 var pay=cartTotal()*1.18;
 S.cart=[];S.coupon='';S.couponOpen=false;
 renderAll();
 openSheet(sheetHead('','')
  +'<div class="success"><span class="ring">'+ic('check','lg')+'</span>'
  +'<h2>Payment complete</h2><p>'+inr(pay)+' · fully paid.</p>'
  +'<button class="btn block"'+actAttr('toast','Receipt preview (sample)')+'>Receipt preview</button>'
  +'<button class="btn ghost block"'+actAttr('toast','Receipt sent on WhatsApp (sample)')+'>WhatsApp receipt</button>'
  +'<button class="linkbtn" data-act="closeSheet">Done</button></div>'
 ,'bill');
}
VIEWS.notifications=function(){
 var h=head('Notifications','bell',
   {label:'Mark all read',short:'Mark read',icon:'check',fn:'markAllRead'},
   {label:'WhatsApp',icon:'message',fn:'go:whatsapp'},[]);
 h+=secHead('Recent');
 var due=dueInvoice(),firstIn=S.staff.filter(function(x){return x.status==='in'})[0];
 h+=(due?lrow('receipt','Invoice '+due.id+' due soon',esc(S.biz.name)+' · pay link sent on WhatsApp · today',pill('Billing','amber'),'go:invoices')
        :lrow('receipt','No dues',esc(S.biz.name)+' · all invoices paid',pill('Billing','green'),'go:invoices'))
  +lrow('star','New Google reviews',S.rating+' average · '+S.reviewsCount.toLocaleString('en-IN')+' reviews',pill('Reviews','grey'),S.plan==='package'?'go:reviews':'go:plan')
  +(firstIn?lrow('users',esc(firstIn.name)+' clocked in at '+firstIn.since,firstIn.role+' · on time',pill('Team','grey'),'go:clockin'):'');
 h+=secHead('Preferences');
 h+=toggleRow('n_bills','Billing alerts')
  +toggleRow('n_stock','Low stock alerts')
  +toggleRow('n_weekly','Weekly summary')
  +toggleRow('n_offers','Offers & new features');
 return h;
};

VIEWS.ai=function(){
 var h=head('AI','spark',
   {label:'Add connector',short:'Add',icon:'plus',fn:'toast:Connector catalogue opens here (sample)'},
   {label:'Settings',icon:'gear',fn:'go:settings'},[]);
 h+='<div class="lrow"><span class="tile">'+ic('spark')+'</span><span class="grow"><b>AI assistant</b><small>Ask about sales, stock and dues</small></span>'
  +pill(S.toggles.ai_chat?'Connected':'Off',S.toggles.ai_chat?'green':'grey')+sw('ai_chat','AI assistant')+'</div>'
  +'<div class="lrow"><span class="tile">'+ic('spark')+'</span><span class="grow"><b>Smart reorder</b><small>Purchase suggestions from sales speed</small></span>'
  +pill(S.toggles.ai_stock?'Connected':'Off',S.toggles.ai_stock?'green':'grey')+sw('ai_stock','Smart reorder')+'</div>'
  +lrow('link','API access','For your own tools and integrations',pill('Pro','black'),'go:plan');
 return h;
};

VIEWS.whatsapp=function(){
 var h=head('WhatsApp','message',
   {label:'Recharge wallet',short:'Recharge',icon:'wallet',fn:'waRecharge'},
   {label:'Send test',icon:'send',fn:'toast:Test message sent to owner number (sample)'},
   [{label:'CRM',icon:'target',fn:'go:crm'}]);
 var utilCost=S.waUtility*0.35,promoCost=S.waPromo*0.85;
 h+=metrics([
   metric('Wallet balance',inr(S.waWallet),'Auto-recharge at ₹200','go:whatsapp'),
   metric('Utility messages',S.waUtility.toLocaleString('en-IN'),'₹0.35 each · sample','go:whatsapp',true),
   metric('Promotional',S.waPromo.toLocaleString('en-IN'),'₹0.85 each · sample','go:whatsapp',true),
   metric('Delivered','98.6%','Last 30 days','go:whatsapp')
 ]);
 h+=secHead('Billing by message type');
 h+='<div class="wa-rate"><span class="tile" style="width:30px;height:30px;border-radius:9px;background:var(--icon-tile);display:grid;place-items:center;color:var(--icon-sec)">'+ic('receipt')+'</span>'
  +'<span class="grow"><b>Utility</b><small>Bills, receipts, order &amp; payment updates</small></span>'
  +'<span class="end" style="text-align:right"><b>'+inr(utilCost)+'</b><small style="display:block;color:var(--mut)">'+S.waUtility.toLocaleString('en-IN')+' × ₹0.35</small></span></div>'
  +'<div class="wa-rate"><span class="tile" style="width:30px;height:30px;border-radius:9px;background:var(--icon-tile);display:grid;place-items:center;color:var(--icon-sec)">'+ic('mega')+'</span>'
  +'<span class="grow"><b>Promotional</b><small>Offers, campaigns &amp; win-back</small></span>'
  +'<span class="end" style="text-align:right"><b>'+inr(promoCost)+'</b><small style="display:block;color:var(--mut)">'+S.waPromo.toLocaleString('en-IN')+' × ₹0.85</small></span></div>'
  +kv('Total this month',inr(utilCost+promoCost))+kv('Wallet after usage',inr(S.waWallet))
  +'<p style="color:var(--mut);font-size:12px;margin:8px 0 0">Sample rates — Meta prices utility and promotional conversations differently; final rates set by AUZslab.</p>';
 h+=secHead('Automation setup');
 h+=toggleRow('wa_receipts','Bill receipts to customers')
  +toggleRow('wa_order','Order & booking updates (utility)')
  +toggleRow('wa_dues','Customer dues reminders (utility)')
  +toggleRow('wa_promo','Offers & announcements (promotional)')
  +toggleRow('crm_auto','Follow-up after billing');
 h+=secHead('Templates');
 h+=lrow('receipt','bill_receipt','Utility · approved',pill('Approved','green'),'toast:Template preview (sample)')
  +lrow('card','payment_reminder','Utility · approved',pill('Approved','green'),'toast:Template preview (sample)')
  +lrow('mega','weekend_offer','Promotional · approved',pill('Approved','green'),'toast:Template preview (sample)')
  +lrow('star','review_request','Utility · in review',pill('In review','amber'),'toast:Template status (sample)');
 h+=secHead('Recent message tracking');
 h+=toolbar('Search messages',['All','Utility','Promotional','Delivered','Read']);
 h+='<div>'
  +[['Bill receipt · Kavita Rao','Utility | today 11:02 AM','Read','green'],
    ['Weekend offer · 1,240 customers','Promotional | yesterday','68% read','blue'],
    ['Dues reminder · 8 customers','Utility | yesterday','Delivered','green'],
    ['Review request · 14 bills','Utility | 2 days ago','Delivered','green']]
   .map(function(r){return '<div class="lrow"><span class="tile">'+ic('message')+'</span><span class="grow"><b>'+r[0]+'</b><span class="meta1">'+r[1]+'</span></span>'+pill(r[2],r[3])+'</div>'}).join('')
  +'</div>';
 return h;
};
function waRecharge(){
 detail('Recharge WhatsApp wallet','Utility + promotional messages debit from this wallet.',
  kv('Current balance',inr(S.waWallet))+kv('Recharge amount',inr(1000))+kv('Auto-recharge','At ₹200 · Razorpay'),
  '<button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn green" data-act="waRechargeNow">Pay '+inr(1000)+'</button>');
}
function waRechargeNow(){S.waWallet+=1000;closeSheet();renderAll();toast('Wallet recharged — balance '+inr(S.waWallet)+' (sample)')}

var FAQS=[
 ['What is the difference between Software only and Package?','Software only is a fixed yearly price for the apps. The Package adds website, CRM and reviews, and is paid as a small share of revenue — you choose the days (up to 60) and percentage (0.25%–7%).'],
 ['Why does revenue share use a pay link, not autopay?','Razorpay Autopay needs a fixed amount. Your share changes with revenue, so each period’s invoice carries its own pay link, sent on WhatsApp.'],
 ['What happens if I pay late?','Reminders on day 1 and 2. On day 3, owner and staff access locks fully until payment. Your data is kept safe and returns exactly as left.'],
 ['Can I change my share days or percentage?','Yes — settings unlock after each payment. Save new values and they lock again until the next payment.'],
 ['Is my sale counted twice if it is online and in store?','No. Every sale has one bill ID; combining apps deduplicates by ID, and cancelled bills and refunds are removed.']
];
VIEWS.help=function(){
 var h=head('Help','help',
   {label:'WhatsApp chat',short:'Chat',icon:'message',fn:'toast:Opening WhatsApp support (sample)'},
   null,
   [{label:'Settings',icon:'gear',fn:'go:settings'}]);
 h+=FAQS.map(function(f){
   return '<div style="padding:11px 2px;border-bottom:1px solid var(--line2)"><b style="font-size:13.5px">'+f[0]+'</b>'
   +'<p style="margin:4px 0 0;color:var(--ink2);font-size:13px">'+f[1]+'</p></div>';
 }).join('');
 h+=secHead('Talk to AUZslab');
 h+=lrow('phone','Call support','Mon–Sat, 10 AM – 7 PM','','toast:Calling support (sample)')
  +lrow('mail','Email','support@auzslab.in (sample)','','toast:Email draft opened (sample)');
 return h;
};

VIEWS.security=function(){
 var h=head('Security','lock',
   {label:'Change PIN',short:'PIN',icon:'key',fn:'toast:PIN change opens here (sample)'},
   null,
   [{label:'Personal',icon:'user',fn:'go:profile'}]);
 h+=secHead('Appearance');
 h+=appearanceSegHTML('Dashboard appearance');
 h+=secHead('Lock & sign-in');
 h+=toggleRow('pin','Staff PIN for locked pages')
  +toggleRow('twofa','Two-step verification');
 h+=secHead('Signed-in devices');
 h+=lrow('phone','Owner phone · this device','Jaipur · active now',pill('This device','green'))
  +lrow('grid','Shop counter tablet','AUZsStyle · active 12 min ago',pill('Sign out','grey'),'toast:Tablet signed out (sample)')
  +lrow('globe','Website admin · laptop','Last seen yesterday',pill('Sign out','grey'),'toast:Laptop signed out (sample)');
 return h;
};

VIEWS.privacy=function(){
 var h=head('Privacy','eye',
   {label:'Download data',short:'Download',icon:'download',fn:'downloadData'},
   null,[]);
 h+=toggleRow('priv_analytics','Usage analytics')
  +toggleRow('priv_share','Share data with partners')
  +toggleRow('priv_ads','Personalised offers');
 h+=secHead('Your data');
 h+=lrow('shield','Access is enforced on the server','Hidden sections stay hidden',pill('Server','grey'))
  +lrow('trash','Delete account','Data removed after billing is settled',pill('Request','red'),'toast:Deletion needs a support confirmation (sample)');
 return h;
};
/* v42: build marker + live layout readout, so the version on
   screen and the real container size can be confirmed at a glance */
var AUZ_BUILD='v47 · liquid glass nav/buttons';
function layoutInfo(){
 var sh=document.getElementById('shell');
 var cw=sh?Math.round(sh.clientWidth):window.innerWidth;
 var ch=sh?Math.round(sh.clientHeight):window.innerHeight;
 var name=cw<=700?'phone':(cw<=1200?(cw<=900?'panel · narrow':'panel'):'wide desktop');
 var sr=sh?sh.getBoundingClientRect():{left:0,top:0};
 var sd=document.getElementById('side'),mp=document.getElementById('mainPanel');
 var sdr=sd?sd.getBoundingClientRect():{width:0,top:0};
 var mpr=mp?mp.getBoundingClientRect():{left:0,top:0,width:0,height:0};
 return {build:AUZ_BUILD,container:cw+' × '+ch+' px',
  viewport:window.innerWidth+' × '+window.innerHeight+' px',
  dpr:String(Math.round((window.devicePixelRatio||1)*100)/100),layout:name,
  shell:Math.round(sr.left)+','+Math.round(sr.top)+' · '+cw+' × '+ch+' px',
  sidebar:Math.round(sdr.width)+' px wide · top '+Math.round(sdr.top),
  main:Math.round(mpr.left)+','+Math.round(mpr.top)+' · '+Math.round(mpr.width)+' × '+Math.round(mpr.height)+' px',
  ov:'12-column grid'};
}
function buildReadoutHTML(){
 var i=layoutInfo();
 return secHead('Build & layout')
  +kv('Build','<span data-build-readout="build">'+esc(i.build)+'</span>')
  +kv('Layout','<span data-build-readout="layout">'+esc(i.layout)+'</span>')
  +kv('Container','<span data-build-readout="container">'+esc(i.container)+'</span>')
  +kv('Viewport','<span data-build-readout="viewport">'+esc(i.viewport)+'</span>')
  +kv('Pixel ratio','<span data-build-readout="dpr">'+esc(i.dpr)+'</span>')
  +kv('Shell','<span data-build-readout="shell">'+esc(i.shell)+'</span>')
  +kv('Sidebar','<span data-build-readout="sidebar">'+esc(i.sidebar)+'</span>')
  +kv('Main panel','<span data-build-readout="main">'+esc(i.main)+'</span>')
  +kv('Overview cards','<span data-build-readout="ov">'+esc(i.ov)+'</span>')
  +'<p style="color:var(--mut);font-size:12.5px;margin:10px 0 0">Overview cards sit on a fixed '
  +'12-column grid inside the main panel, the shell is pinned to all four container '
  +'edges (Shell should read 0,0), and the sidebar, header and card columns are set '
  +'by CSS frame width at any panel width, height or zoom.</p>';
}
VIEWS.settings=function(){
 var h=secHead('Appearance & security')+VIEWS.security()
  +secHead('Notifications')+VIEWS.notifications()
  +secHead('Privacy')+VIEWS.privacy()
  +buildReadoutHTML();
 head('Settings','gear',
   {label:'Download data',short:'Download',icon:'download',fn:'downloadData'},null,
   [{label:'Personal',icon:'user',fn:'go:profile'},{label:'Help',icon:'help',fn:'go:help'}]);
 return h;
};
function downloadData(){
 var data={business:S.biz,owner:S.owner,plan:S.plan,staff:S.staff.map(function(s){return{name:s.name,role:s.role}}),invoices:S.invoices};
 download(JSON.stringify(data,null,2),'auzslab-my-data-sample.json','application/json');
 toast('Your data download started (sample)');
}

/* ===== Full-page enrichment: every dashboard section gets metrics,
   tables, charts, forms and empty states — no shallow line lists ===== */
function dTable(cols,rows){
 return '<div class="dtable" role="table"><div class="dtr dth" role="row">'
  +cols.map(function(c){return '<span role="columnheader">'+esc(c)+'</span>'}).join('')+'</div>'
  +rows.map(function(r){
     return '<div class="dtr" role="row">'+r.map(function(c,i){
       return '<span role="cell"'+(i===r.length-1?' class="dend"':'')+'>'+c+'</span>';
      }).join('')+'</div>';
    }).join('')+'</div>';
}
function emptyState(icon,title,sub,btn,fn){
 return '<div class="lockedbox">'+ic(icon,'lg')+'<p><b>'+esc(title)+'</b></p><p>'+esc(sub)+'</p>'
  +(btn?'<button class="btn"'+fnAttr(fn)+'>'+esc(btn)+'</button>':'')+'</div>';
}
function wrapView(name,extra){
 var orig=VIEWS[name];if(!orig)return;
 VIEWS[name]=function(){return orig()+extra()};
}
wrapView('invoices',function(){
 var paid=S.invoices.filter(function(i){return i.status==='paid'});
 var due=S.invoices.filter(function(i){return i.status!=='paid'});
 return secHead('Billing summary')
  +metrics([
    metric('Paid · all time',inr(paid.reduce(function(a,i){return a+i.amt},0)),paid.length+' invoices','go:invoices',true),
    metric('Due now',inr(due.reduce(function(a,i){return a+i.amt},0)),due.length+' invoice(s)','go:invoices'),
    metric('Next invoice',S.plan==='package'?S.shareNext:S.renews,planName(),'go:package'),
    metric('Autopay',S.autopay?'Active':'Off','Razorpay mandate','go:autopay')])
  +chartSec('Invoice history','Last 6 invoices','Paid vs due',
    barChart(S.invoices.slice(-6).map(function(i){return i.amt}),
      S.invoices.slice(-6).map(function(i){return i.id.replace('AUZ-','')})))
  +secHead('Ageing')
  +dTable(['Bucket','Invoices','Amount'],[
    ['Not yet due',String(due.length),inr(due.reduce(function(a,i){return a+i.amt},0))],
    ['1–2 days late','0',inr(0)],
    ['3+ days late · locks access','0',inr(0)],
    ['Paid',String(paid.length),inr(paid.reduce(function(a,i){return a+i.amt},0))]]);
});
wrapView('autopay',function(){
 return secHead('Debit history')
  +dTable(['Date','For','Method','Amount'],[
    ['18 Nov 2026','WhatsApp wallet top-up','HDFC ••••4821',inr(1000)],
    ['19 Oct 2026','Add-on · AI connector','HDFC ••••4821',inr(499)],
    ['21 Sep 2026','Software yearly (part)','HDFC ••••4821',inr(5999)]])
  +secHead('Mandate details')
  +kv('Bank','HDFC Bank · savings ••••4821')+kv('Mandate ID','RZP-MND-884120 (sample)')
  +kv('Max per debit',inr(25000))+kv('Pre-debit notice','WhatsApp + email, 24h before')
  +kv('Revenue-share invoices','Pay link each period — amount varies, so no fixed debit');
});
wrapView('package',function(){
 return secHead('Share history')
  +dTable(['Period','Revenue counted','Share','Status'],
    S.invoices.filter(function(i){return i.rev}).map(function(i){
      return [esc(i.period),inr(i.rev),i.pct+'% · '+inr(i.amt),
        pill(i.status==='paid'?'Paid':'Due',i.status==='paid'?'green':'amber')];
    }))
  +secHead('How counting works')
  +kv('Counted','Net revenue — cancelled bills & refunds removed')
  +kv('Deduplication','Each sale once, matched by bill ID across app + website')
  +kv('Settings lock','Percentage & days lock after payment, unlock on next payment');
});
wrapView('business',function(){
 var checks=[['Business name',!!S.biz.name],['Business type',!!S.biz.type],['GSTIN',!!S.biz.gstin],
  ['UPI ID',!!S.biz.upi],['Address',!!S.biz.address],['City & PIN',!!(S.biz.city&&S.biz.pin)],
  ['Opening hours',!!S.biz.hours]];
 return secHead('Profile checklist · '+bizPct()+'%')
  +checks.map(function(c){
     return '<div class="lrow"><span class="tile">'+ic(c[1]?'check':'clock')+'</span>'
      +'<span class="grow"><b>'+c[0]+'</b></span>'+pill(c[1]?'Done':'Missing',c[1]?'green':'amber')+'</div>';
    }).join('')
  +secHead('Verification')
  +kv('GSTIN status',S.biz.gstin?'Verified · active':'Add GSTIN to verify')
  +kv('UPI ID',esc(S.biz.upi||'—')+' · shown as QR at billing')
  +kv('Invoice header',esc(S.biz.name)+' · '+esc(S.biz.city||''))
  +secHead('Branches')
  +lrow('building','Main store',esc(S.biz.city||'')+' · '+(S.biz.hours||''),pill('Primary','black'))
  +emptyState('building','No other branches','Add a branch to bill and track stock per location.','Add branch','toast:Add branch opens here (sample)');
});
wrapView('profile',function(){
 return secHead('Account summary')
  +metrics([
    metric('Businesses',String(BUSINESSES.length),'Isolated tenants','go:business'),
    metric('Plan',S.plan==='package'?'Website + CRM':'Software only',planSub(),'go:plan'),
    metric('Team',String(S.staff.length),'Members with logins','go:staff'),
    metric('Member since','Aug 2025','Owner account','go:profile')])
  +secHead('Your businesses')
  +BUSINESSES.map(bizRowHTML).join('')
  +secHead('Sign-in & recovery')
  +kv('Login','Mobile OTP + Google')+kv('Recovery email',esc(S.owner.email||'—'))
  +kv('WhatsApp billing',esc(S.owner.phone||'—')+' · invoices & receipts');
});
/* Team summary/chart/quick actions now live inside VIEWS.staff (v46) — no appended duplicate. */
wrapView('roles',function(){
 var roles=['Manager','Cashier','Sales','Stock'];
 return secHead('Permission matrix')
  +dTable(['Permission'].concat(roles),rolePerms().map(function(p){
     return ['<b>'+esc(p[0])+'</b>'].concat(roles.map(function(r){
       return p[1][r]?'<span style="color:var(--green);font-weight:750">✓</span>'
                     :'<span style="color:var(--mut)">—</span>';
     }));
    }))
  +secHead('How roles apply')
  +kv('Owner','Everything, including Admin tab, plan & billing')
  +kv('Staff PIN','Locked pages ask for the member PIN')
  +kv('Sync',niche().app+' logins update when a role changes here');
});
/* Week view + leave/holidays now live inside VIEWS.clockin (v46) — no appended duplicate. */
wrapView('notifications',function(){
 return secHead('All notifications')
  +dTable(['When','Notification','Type','Status'],[
    ['Today 10:02 AM','Invoice sent on WhatsApp','Billing',pill('Delivered','green')],
    ['Today 9:58 AM',esc((S.staff[0]||{}).name||'Staff')+' clocked in','Team',pill('Read','grey')],
    ['Yesterday','12 new Google reviews · 4.8 average','Reviews',pill('Read','grey')],
    ['Yesterday','Low stock: 27 items','Stock',pill('Unread','blue')],
    ['2 days ago','Website order received','Website',pill('Read','grey')]])
  +secHead('Channels')
  +toggleRow('n_push','Push notifications')
  +toggleRow('n_wa','WhatsApp alerts for billing')
  +toggleRow('n_email','Email weekly summary');
});
wrapView('ai',function(){
 return secHead('Usage · 30 days')
  +metrics([
    metric('Assistant queries','128','+18% vs before','go:ai',true),
    metric('Smart reorders','14','Suggestions accepted 9','go:ai'),
    metric('API calls','3,842','Storefront sync','go:ai',true),
    metric('WhatsApp AI','On','Follow-ups automated','go:whatsapp')])
  +chartSec('Queries by week','128','Assistant + API',
    barChart([18,24,21,29,36],['W1','W2','W3','W4','Now']))
  +secHead('Connectors & API keys')
  +dTable(['Connector','Scope','Last used','Status'],[
    ['AI assistant','Sales, stock, dues','2h ago',pill(S.toggles.ai_chat?'Connected':'Off',S.toggles.ai_chat?'green':'grey')],
    ['Smart reorder','Purchase suggestions','Yesterday',pill(S.toggles.ai_stock?'Connected':'Off',S.toggles.ai_stock?'green':'grey')],
    ['API key · storefront','Products & orders sync','12 min ago',pill('Active','green')],
    ['API key · reports','Read-only revenue','3 days ago',pill('Active','green')]])
  +emptyState('spark','No custom connectors yet','Connect your own tools with an API key — scopes stay read-only unless you allow writes.','Add connector','toast:Connector catalogue opens here (sample)');
});
wrapView('help',function(){
 return secHead('Guides')
  +lrow('doc','Getting started','Business, plan, team, first bill',pill('5 min','grey'),'toast:Guide opens here (sample)')
  +lrow('globe','Website & themes','Pick a theme, connect domain, publish',pill('Guide','grey'),'go:themes')
  +lrow('message','WhatsApp setup','Templates, wallet, automation',pill('Guide','grey'),'go:whatsapp')
  +lrow('card','Billing & Autopay','Share, pay links, late lock',pill('Guide','grey'),'go:autopay')
  +secHead('Raise a ticket')
  +field('Subject','help_subject','','e.g. Invoice amount looks wrong')
  +field('Describe the issue','help_body','','What happened, and on which page?')
  +'<button class="btn"'+actAttr('toast','Ticket raised — reply on WhatsApp within a working day (sample)')+'>Send to support</button>'
  +secHead('Your tickets')
  +emptyState('help','No open tickets','Support replies land here and on WhatsApp.','','');
});
wrapView('security',function(){
 return secHead('PIN & verification')
  +'<div class="f2">'+field('Current PIN','sec_pin','','4 digits')
  +field('New PIN','sec_pin2','','4 digits')+'</div>'
  +'<button class="btn ghost"'+actAttr('toast','PIN updated for locked pages (sample)')+'>Update PIN</button>'
  +secHead('Session activity')
  +dTable(['Device','Where','Last active','Status'],[
    ['Owner phone','Jaipur · this device','Now',pill('This device','green')],
    ['Shop counter tablet',niche().app,'12 min ago',pill('Active','blue')],
    ['Laptop · website admin','Jaipur','Yesterday',pill('Idle','grey')]])
  +kv('Failed PIN attempts','0 this week')+kv('Two-step verification','Authenticator app · on');
});
wrapView('privacy',function(){
 return secHead('Data inventory')
  +dTable(['Data','Where it lives','Shared with','Control'],[
    ['Business & billing','AUZslab account','Razorpay (payments)','Download'],
    ['Customers','CRM + '+niche().app,'WhatsApp (messages you send)','Export / delete'],
    ['Team documents','Team section','Nobody','Download'],
    ['Website enquiries','Builder inbox','Nobody','Archive / delete'],
    ['Usage analytics','AUZslab','Nobody','Toggle above']])
  +secHead('Exports')
  +lrow('download','Download everything','Business, team, invoices, customers (JSON)',pill('Ready','green'),'downloadData')
  +lrow('doc','Invoice & tax records','CSV for your CA',pill('CSV','grey'),'exportInvoices')
  +emptyState('eye','No data requests pending','Export and deletion requests appear here with status.','','');
});
wrapView('documents',function(){
 return secHead('Expiry & renewals')
  +dTable(['Document','Owner','Valid till','Status'],[
    ['Shop licence',esc(S.biz.name),'Mar 2027',pill('Verified','green')],
    ['GST certificate',esc(S.biz.name),'—',pill('Verified','green')],
    ['PAN card','Arjun Mehta','—',pill('Pending','amber')],
    ['AUZslab agreement',esc(S.biz.name),'Plan term',pill('Signed','grey')]])
  +emptyState('doc','No expired documents','Expiring licences and IDs will alert here 30 days ahead.','','');
});
wrapView('crm',function(){
 return secHead('Segments')
  +dTable(['Segment','Customers','Avg spend','Last campaign'],[
    ['Repeat buyers','1,574',inr(8420),'Weekend offer · 68% read'],
    ['Bulk buyers','86',inr(41200),'Festive catalogue'],
    ['New this month',String(S.custNew),inr(1240),'Welcome offer'],
    ['Win-back (60+ days)','214',inr(3210),'Not sent yet']])
  +chartSec('New customers by week',String(S.custNew),'Last 5 weeks',
    barChart([18,22,19,27,32],['W1','W2','W3','W4','Now']));
});
wrapView('revenue',function(){
 return secHead('Revenue by source · 30 days')
  +dTable(['Source','Bills / orders','Revenue','Share'],[
    [esc(niche().app),niche().bills.toLocaleString('en-IN'),inr(niche().rev),
     Math.round(niche().rev/Math.max(1,totalRev())*100)+'%'],
    ['Website',S.plan==='package'?S.siteOrders.toLocaleString('en-IN'):'—',
     S.plan==='package'?inr(siteRev()):'Website plan',
     S.plan==='package'?Math.round(siteRev()/Math.max(1,totalRev())*100)+'%':'—'],
    ['Refunds & cancellations','17 bills','− '+inr(21340),'Netted']]);
});
wrapView('themes',function(){
 return secHead('Theme checklist')
  +dTable(['Theme','Born for','Type','Status'],
    THEMES.map(function(t){
      return ['<b>'+esc(t.name)+'</b>',esc(t.origin),esc(t.kind),
        S.siteTheme===t.name?pill('Live','green'):pill('Preview','grey')];
    }));
});

/* ---- sliding upper pill for segmented/tab switches ----
   Inserts one .seg-thumb behind the labels of every switch (plan
   preview, range, owner/staff, payment tiles, filter
   menu, sidebar destinations + nested sub-tabs) and springs it to the
   active option. The last geometry per switch is remembered, so when
   a tap re-renders the page/sheet the new pill starts where the old
   one sat and slides to the tapped option instead of jumping. */
var _slideMem={};
function enhanceSliders(){
 var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 /* sub-tabs after the header are plain text tabs now — no slider thumb */
 document.querySelectorAll('.seg,.paytiles,.menu-pop').forEach(function(c){
  if(c.classList.contains('menu-pop')&&!c.querySelector(':scope > button[data-act="setToolbarFilter"]'))return;
  var isNav=c.classList.contains('nav');
  var items=[].slice.call(c.querySelectorAll(isNav?':scope > .navrow':':scope > button'));
  if(items.length<2)return;
  var thumb=c.querySelector(':scope > .seg-thumb');
  if(!thumb){
   thumb=document.createElement('span');
   thumb.className='seg-thumb';thumb.setAttribute('aria-hidden','true');
   c.insertBefore(thumb,c.firstChild);
  }
  c.classList.add('has-thumb');
  var active=isNav?c.querySelector(':scope > .navrow.on')
   :c.querySelector(':scope > button.on, :scope > button[aria-pressed="true"]');
  if(!active||!active.offsetWidth){thumb.style.opacity='0';thumb._target='';return}
  var ctx=c.closest('#drawer')?'drawer':c.closest('#side')?'side'
   :c.closest('#sheet')?'sheet':c.closest('#menuPop')?'menu':'page';
  function itemKey(b){
   var btn=isNav?b.querySelector('button.dest'):b;
   if(btn&&btn.getAttribute('data-act'))
     return btn.getAttribute('data-act')+':'+(btn.getAttribute('data-arg')||'');
   return b.textContent.trim();
  }
  var key=ctx+'|'+(c.getAttribute('aria-label')||c.className)+'|'
   +items.map(itemKey).join('|');
  var geo={x:active.offsetLeft,y:active.offsetTop,
   w:active.offsetWidth,h:active.offsetHeight};
  var target=geo.x+','+geo.y+','+geo.w+','+geo.h;
  if(thumb._target===target&&thumb.style.opacity==='1'){_slideMem[key]=geo;return}
  thumb._target=target;
  var prev=_slideMem[key];
  function place(g){
   thumb.style.width=g.w+'px';thumb.style.height=g.h+'px';
   thumb.style.transform='translate('+g.x+'px,'+g.y+'px)';
  }
  if(!reduce&&prev&&(prev.x!==geo.x||prev.y!==geo.y||prev.w!==geo.w||prev.h!==geo.h)){
   var tok=(thumb._tok||0)+1;thumb._tok=tok;
   thumb.style.transition='none';place(prev);thumb.style.opacity='1';
   void thumb.offsetWidth;
   thumb.style.transition='';
   requestAnimationFrame(function(){
    if(thumb._tok===tok&&thumb.isConnected){place(geo);thumb.style.opacity='1'}
   });
  }else{
   thumb._tok=(thumb._tok||0)+1;
   thumb.style.transition='none';place(geo);thumb.style.opacity='1';
   void thumb.offsetWidth;
   thumb.style.transition='';
  }
  _slideMem[key]=geo;
 });
}

/* ---- appearance: Auto / Light / Dark, liquid circle from the tap ---- */
function resolvedTheme(){
 return S.appearance==='auto'
  ?(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')
  :S.appearance;
}
function applyTheme(){
 var mode=resolvedTheme();
 document.documentElement.setAttribute('data-theme',mode);
 document.documentElement.setAttribute('data-appearance',S.appearance);
 document.querySelectorAll('.bld-canvas').forEach(function(c){
  c.classList.toggle('site-dark',mode==='dark');
  c.classList.toggle('site-light',mode!=='dark');
  c.setAttribute('data-site-mode',mode);
 });
}
function persistAppearance(){
 try{localStorage.setItem('auzslab-appearance',S.appearance)}catch(e){}
}
function syncAppearanceSeg(){
 document.querySelectorAll('[data-act="setAppearance"]').forEach(function(b){
  var on=b.getAttribute('data-arg')===S.appearance;
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
 });
 enhanceSliders();
}
function setAppearance(el,mode){
 if(S.appearance===mode){persistAppearance();return}
 S.appearance=mode;
 persistAppearance();
 var next=resolvedTheme();
 if(next===document.documentElement.getAttribute('data-theme')){
  applyTheme();syncAppearanceSeg();return; /* e.g. Auto -> Light while already light */
 }
 var r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 var radius=Math.hypot(Math.max(x,window.innerWidth-x),
                       Math.max(y,window.innerHeight-y));
 var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function commit(){applyTheme();syncAppearanceSeg()}
 if(reduce){commit();return}
 if(document.startViewTransition){
  try{
   var vt=document.startViewTransition(commit);
   vt.ready.then(function(){
    document.documentElement.animate(
     {clipPath:['circle(0px at '+x+'px '+y+'px)',
                'circle('+radius+'px at '+x+'px '+y+'px)']},
     {duration:680,easing:'cubic-bezier(.22,1,.36,1)',
      pseudoElement:'::view-transition-new(root)'});
   }).catch(function(){});
   return;
  }catch(e){}
 }
 /* fallback: a liquid disc of the new colour spreads from the button,
    the theme swaps underneath once it covers the screen, then it fades */
 var disc=document.createElement('span');disc.className='theme-ripple';
 disc.style.width=disc.style.height=(radius*2)+'px';
 disc.style.left=(x-radius)+'px';disc.style.top=(y-radius)+'px';
 disc.style.background=next==='dark'?'#141416':'#ffffff';
 document.body.appendChild(disc);
 void disc.offsetWidth;disc.classList.add('go');
 setTimeout(function(){
  commit();disc.classList.add('fade');
  setTimeout(function(){disc.remove()},260);
 },650);
}
if(window.matchMedia){
 var _schemeMq=matchMedia('(prefers-color-scheme: dark)');
 var _onScheme=function(){if(S.appearance==='auto')applyTheme()};
 if(_schemeMq.addEventListener)_schemeMq.addEventListener('change',_onScheme);
 else if(_schemeMq.addListener)_schemeMq.addListener(_onScheme);
}

/* ================= render ================= */
function renderAll(){
 ensureTeam();
 if(!canSee(S.page))S.page=isStaff()?'myteam':'overview';
 INFO={};infoSeq=0;
 var _sc=$('scroll'),keepY=_sc?_sc.scrollTop:0;
 var view=VIEWS[S.page]||VIEWS.overview;
 $('page').innerHTML=view();
 renderSide();renderMobile();renderChrome();
 enhanceSliders();
 if(typeof bPositionToolbar==='function')requestAnimationFrame(bPositionToolbar);
 if(_sc&&Math.abs(_sc.scrollTop-keepY)>1)_sc.scrollTop=keepY;
}
$('askSpark').innerHTML=ic('spark','sm');
$('askPlus').innerHTML=ic('plus','sm');
$('askMic').innerHTML=ic('mic','sm');
/* One delegated listener for every tap/click in the app. */
var ACTIONS={
 openOldSettings:function(el,a){window.openOldSettings(el,a)},
 openLiveApp:function(el,a){var x=(window.LIVE_APPS||[])[+a];if(!x)return;var u=window.auzHandoffUrl?window.auzHandoffUrl(x.url):x.url;try{localStorage.setItem('auz.lastApp',x.name)}catch(e){}window.open(u,'_blank','noopener')},
 go:function(el,a){go(a)},
 groupGo:function(el,a){groupGo(a)},
 toggleGroup:function(el,a){toggleGroup(a)},
 toggleFold:function(){toggleFold()},
 setPlan:function(el,a){setPlan(a)},
 openPalette:function(){openPalette()},
 openDrawer:function(){openDrawer()},
 pageMenu:function(el){pageMenu(el)},
 titleTabMenu:function(el){titleTabMenu(el)},
 alertsPop:function(el){alertsPop(el)},
 markAlertsRead:function(){markAlertsRead()},
 openAsk:function(){openAsk()},
 askAI:function(el,a){askAI(a||'')},
 closeSheet:function(){closeSheet()},
 openInfo:function(el,a,a2){openInfo(a,a2)},
 exportInfo:function(){exportInfo()},
 toolbarMenu:function(el){toolbarMenu(el)},
 setToolbarFilter:function(el,a){setToolbarFilter(el,a)},
 toggleKey:function(el,a){toggleKey(a)},
 invoiceDetail:function(el,a){invoiceDetail(a)},
 copyPayLink:function(el,a){copyPayLink(a)},
 downloadInvoice:function(el,a){downloadInvoice(a)},
 payInvoice:function(el,a){payInvoice(a)},
 toast:function(el,a){toast(a)},
 selectThis:function(el){el.select()},
 staffMenu:function(el,a){staffMenu(el,+a)},
 roleDetail:function(el,a){roleDetail(+a)},
 toggleClock:function(el,a){toggleClock(+a)},
 staffLoginOpen:function(){staffLoginOpen()},
 staffLoginPick:function(el,a){staffLoginPick(+a)},
 staffLoginSubmit:function(el,a){staffLoginSubmit(+a)},
 loginAs:function(el,a){loginAs(+a)},
 logoutStaff:function(){logoutStaff()},
 changeRoleForm:function(el,a){changeRoleForm(+a)},
 saveChangeRole:function(el,a){saveChangeRole(+a)},
 idCardOpen:function(el,a){idCardOpen(+a)},
 downloadIdCard:function(el,a){downloadIdCard(+a)},
 addRoleForm:function(){addRoleForm()},
 addRole:function(){addRole()},
 roleToggle:function(el,a,a2,a3){roleToggle(+a,a2,a3)},
 roleAppPick:function(el,a,a2){ROLE_UI.app=a2;roleDetail(+a)},
 deleteRole:function(el,a){deleteRole(+a)},
 exportAttendance:function(){exportAttendance()},
 approveLeave:function(el,a,a2){approveLeave(+a,+a2)},
 approveCorrection:function(el,a,a2){approveCorrection(+a,+a2)},
 posQrOpen:function(el,a){posQrOpen(a||'')},
 posQrPick:function(el,a){posQrPick(+a)},
 posQrShow:function(){posQrShow()},
 posQrAction:function(el,a){posQrAction(a)},
 scanOpen:function(el,a){scanOpen(a||'')},
 scanSimulate:function(){scanSimulate()},
 myProfileSave:function(){myProfileSave()},
 docUpload:function(el,a){docUpload(a)},
 applyLeaveForm:function(){applyLeaveForm()},
 submitLeave:function(){submitLeave()},
 correctionForm:function(){correctionForm()},
 submitCorrection:function(){submitCorrection()},
 payslipDownload:function(el,a,a2){payslipDownload(a,a2)},
 cartQty:function(el,a,a2){cartQty(+a,+a2)},
 addToCart:function(el,a,a2,a3){addToCart(a,+a2,a3)},
 browseAddons:function(){browseAddons()},
 openCheckout:function(){openCheckout()},
 payNow:function(){payNow()},
 addStaff:function(){addStaff()},
 addStaffForm:function(){addStaffForm()},
 savePrices:function(){savePrices()},
 editPrices:function(){editPrices()},
 switchToSoftware:function(){switchToSoftware()},
 upgradeFlow:function(){upgradeFlow()},
 upgradeNow:function(){closeSheet();setPlan('package');go('package')},
 chooseTier:function(el,a){chooseTier(a)},
 setTheme:function(el,a){S.theme=a;renderAll()},
 setAppearance:function(el,a){setAppearance(el,a)},
 setPath:function(el,a){S.path=a;renderAll()},
 setAdminAs:function(el,a){S.adminAs=a;renderAll()},
 setPayMethod:function(el,a){S.payMethod=a;openCheckout()},
 toggleCoupon:function(){S.couponOpen=!S.couponOpen;openCheckout()},
 applyCoupon:function(){S.coupon=$('couponIn').value.trim().toUpperCase();S.couponOpen=false;openCheckout();toast(S.coupon?'Coupon noted (sample)':'No coupon')},
 toggleGstin:function(){S.gstinOpen=!S.gstinOpen;openCheckout()},
 saveGstin:function(){S.biz.gstin=$('co_gstin').value.trim();S.gstinOpen=false;openCheckout()},
 toggleStaffPause:function(){S.staffPause=!S.staffPause;renderAll()},
 unpause:function(){S.paused=false;renderPaused()},
 appDetail:function(el,a){appDetail(a)},
 detailPlan:function(){detailPlan()},
 ovDetailHealth:function(){ovDetailHealth()},
 detailShare:function(){detailShare()},
 detailRevenue:function(){detailRevenue()},
 exportRevenue:function(){exportRevenue()},
 exportInvoices:function(){exportInvoices()},
 exportStaff:function(){exportStaff()},
 saveBiz:function(){saveBiz()},
 saveProfile:function(){saveProfile()},
 lockShare:function(){lockShare()},
 simulateLate:function(){simulateLate()},
 toggleAutopay:function(){toggleAutopay()},
 downloadData:function(){downloadData()},
 resetPin:function(el,a){resetPin(a)},
 removeStaff:function(el,a){removeStaff(+a)},
 markAllRead:function(){S.alertsRead=true;renderAll();toast('All notifications marked read')},
 setNiche:function(el,a){setNiche(a)},
 openBizSwitcher:function(){openBizSwitcher()},
 switchBusiness:function(el,a){switchBusiness(a)},
 addBusinessForm:function(){addBusinessForm()},
 createBusiness:function(){createBusiness()},
 pickNewNiche:function(el,a){NEWBIZ.niche=a;var v=$('nb_name')?$('nb_name').value:'';addBusinessForm();if($('nb_name'))$('nb_name').value=v},
 pickNewPlan:function(el,a){NEWBIZ.plan=a;var v=$('nb_name')?$('nb_name').value:'';addBusinessForm();if($('nb_name'))$('nb_name').value=v},
 moreNiches:function(){moreNiches()},
 themePreview:function(el,a){themePreview(a)},
 themeFilter:function(el,a){THEME_UI.filter=a;renderAll()},
 themeDevice:function(el,a,a2){THEME_UI.device=a2;themePreview(a)},
 themePreviewNiche:function(el,a,a2){THEME_UI.niche=a2;themePreview(a)},
 applySiteTheme:function(el,a){applySiteTheme(a)},
 publishSite:function(){publishSite()},
 domainForm:function(){domainForm()},
 saveDomain:function(){saveDomain()},
 builderSection:function(el,a){builderSection(a)},
 sitePages:function(){sitePages()},
 siteOrders:function(){siteOrders()},
 siteSettings:function(){siteSettings()},
 customerDetail:function(el,a){customerDetail(+a)},
 addCustomerForm:function(){addCustomerForm()},
 addCustomer:function(){addCustomer()},
 campaignForm:function(){campaignForm()},
 sendCampaign:function(){sendCampaign()},
 waRecharge:function(){waRecharge()},
 waRechargeNow:function(){waRechargeNow()},
 bTab:function(el,a){B.mode='visual';B.tab=a;B.mpanel='left';renderAll()},
 bGoTab:function(el,a){B.tab=a;B.mpanel='left';go('builder')},
 bMpanel:function(el,a){B.mpanel=a;renderAll();
  if(a!=='canvas')setTimeout(function(){var t=document.querySelector('.bld-panel.sheetshow');if(t)t.scrollIntoView({behavior:'smooth',block:'start'})},30)},
 bPlace:function(el,a){B.place=a;renderAll();toast('New sections go '+(a==='start'?'at the start':a==='after'?'after the selected block':'at the end'))},
 bLayout:function(el,a){B.layoutMode=a;renderAll();toast(a==='free'?'Free canvas — move blocks in Design':'Flow layout — sections stack safely')},
 bMulti:function(){B.multiPage=!B.multiPage;B.mpanel='canvas';renderAll();toast(B.multiPage?'All pages on one canvas':'Single page canvas')},
 bSelectPage:function(el,a,a2){B.pageId=a;B.multiPage=false;B.sel=a2;if(isPhoneLayout())B.mpanel='insp';renderAll()},
 bBold:function(){var b=bSel();if(b){bPushUndo();b.bold=!b.bold;bChanged(b.bold?'Bold on':'Bold off')}},
 bMoveSel:function(el,a){var b=bSel();if(b)ACTIONS.bMove(el,b.id,a)},
 bPreset:function(el,a){var b=bSel();if(!b)return;bPushUndo();b.resp=null;b.respManual={};
  if(a==='card'){b.w=92;b.pad=20;b.radius=16;b.bg=b.bg||'#f5f5f7'}
  else if(a==='wide'){b.w=100;b.pad=34}
  else if(a==='narrow'){b.w=64;b.pad=20}
  else if(a==='flush'){b.w=100;b.pad=0;b.radius=0}
  else if(a==='round'){b.radius=28;b.w=92}
  bChanged('Style preset applied · '+B.device)},
 bRenameProject:function(el,a){var p=B.projects.filter(function(x){return x.id===a})[0];if(!p)return;
  pageDetail('Rename website','', '<div class="field"><label for="bRename">Website name</label><input id="bRename" value="'+esc(p.name)+'"></div>',
   '<button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn"'+actAttr('bRenameNow',a)+'>Save name</button>')},
 bRenameNow:function(el,a){var p=B.projects.filter(function(x){return x.id===a})[0];var v=($('bRename').value||'').trim();
  if(p&&v){p.name=v;p.updated='Just now'}closeSheet();renderAll();toast('Website renamed')},
 bDeleteProject:function(el,a){var p=B.projects.filter(function(x){return x.id===a})[0];if(!p)return;
  if(B.projects.length<2){toast('Keep at least one website');return}
  pageDetail('Delete website?','Draft, pages and versions go. Enquiries stay in the inbox.',
   kv('Website',esc(p.name))+kv('Address','/s/'+esc(p.slug)),
   '<button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn"'+actAttr('bDeleteProjectNow',a)+' style="background:var(--red)">Delete website</button>')},
 bDeleteProjectNow:function(el,a){B.projects=B.projects.filter(function(x){return x.id!==a});
  if(B.projectId===a){B.projectId=B.projects[0].id;B.pageId=B.projects[0].pages[0].id;B.sel=null}
  closeSheet();renderAll();toast('Website deleted (sample)')},
 bDevice:function(el,a){B.device=a;renderAll();toast(a==='desktop'?'Desktop canvas':a==='tablet'?'Tablet canvas — design edits apply to tablet':'Mobile canvas — design edits apply to mobile')},
 bInsp:function(el,a){B.insp=a;renderAll()},
 bSelect:function(el,a){if(B.preview)return;B.sel=a;B.selEl=null;renderAll()},
 bDeselect:function(){B.sel=null;B.selEl=null;B.mpanel='canvas';renderAll()},
 bAdd:function(el,a){bInsert(a)},
 bMove:function(el,a,a2){var arr=bBlocks(),i=arr.map(function(x){return x.id}).indexOf(a),j=i+(+a2);if(j<0||j>=arr.length)return;bPushUndo();var t=arr[i];arr[i]=arr[j];arr[j]=t;bChanged()},
 bNest:function(el,a){var b=bBlocks().filter(function(x){return x.id===a})[0];if(!b)return;bPushUndo();b.nest=b.nest?0:1;bChanged(b.nest?'Layer nested under section above':'Layer unnested')},
 bToggleVis:function(el,a){var b=bBlocks().filter(function(x){return x.id===a})[0];if(!b)return;bPushUndo();b.visible=!b.visible;bChanged(b.visible?'Block visible':'Block hidden')},
 bToggleVisSel:function(){var b=bSel();if(b){bPushUndo();b.visible=!b.visible;bChanged()}},
 bDuplicate:function(){var b=bSel();if(!b)return;bPushUndo();var c=JSON.parse(JSON.stringify(b));c.id=bid('b');c.title=(c.title||bTypeName(c.type))+' copy';bBlocks().splice(bBlocks().indexOf(b)+1,0,c);B.sel=c.id;B.selEl=null;bChanged('Block duplicated')},
 bDelete:function(){var b=bSel();if(!b)return;bPushUndo();bProj().pages.forEach(function(pg){pg.blocks=pg.blocks.filter(function(x){return x.id!==b.id})});B.sel=null;B.selEl=null;bChanged('Block deleted — Undo brings it back')},
 bSaveReusable:function(){var b=bSel();if(!b)return;B.reusable.unshift({id:bid('r'),name:b.title||bTypeName(b.type),type:b.type,title:b.title,text:b.text});bChanged('Saved as reusable component');B.tab='add'},
 bInsertReusable:function(el,a){var r=B.reusable.filter(function(x){return x.id===a})[0];if(!r)return;bPushUndo();var b=bNewBlock(r.type);b.title=r.title;b.text=r.text;var arr=bBlocks(),fi=arr.map(function(x){return x.type}).lastIndexOf('footer');arr.splice(fi>-1?fi:arr.length,0,b);B.sel=b.id;B.mpanel='canvas';bChanged(r.name+' inserted (linked component)')},
 bPage:function(el,a){B.pageId=a;B.sel=null;B.mpanel='canvas';renderAll()},
 bSetHome:function(el,a){bProj().pages.forEach(function(p){p.home=p.id===a});bChanged('Homepage updated')},
 bDupPage:function(el,a){var p=bProj().pages.filter(function(x){return x.id===a})[0];if(!p)return;bPushUndo();var c=JSON.parse(JSON.stringify(p));c.id=bid('pg');c.name=p.name+' copy';c.slug=p.slug+'-copy';c.home=false;c.blocks.forEach(function(b){b.id=bid('b')});bProj().pages.push(c);B.pageId=c.id;bChanged('Page duplicated')},
 bDelPage:function(el,a){bPushUndo();bProj().pages=bProj().pages.filter(function(p){return p.id!==a});if(B.pageId===a)B.pageId=bProj().pages[0].id;bChanged('Page deleted')},
 bAddPage:function(){
  pageDetail('New page','Add a page to '+esc(bProj().name),
   '<div class="field"><label for="bNewPageName">Page name</label><input id="bNewPageName" placeholder="e.g. Offers"></div>'
   +'<div class="field"><label for="bNewPageTpl">Template</label><select id="bNewPageTpl"><option>Blank</option><option>Landing</option><option>Catalogue</option><option>About</option></select></div>',
   '<button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="bCreatePage">Create page</button>');},
 bCreatePage:function(){
  var name=($('bNewPageName').value||'').trim()||'New page',tpl=$('bNewPageTpl').value;
  bPushUndo();var pg={id:bid('pg'),name:name,slug:'/'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),blocks:[blk('header','Header','',{pad:0}),blk('heading',name,''),blk('footer','Footer','',{pad:0})]};
  bProj().pages.push(pg);B.pageId=pg.id;closeSheet();
  if(tpl!=='Blank'){ACTIONS.bTemplate(null,tpl);return}
  bChanged(name+' page created')},
 bTemplate:function(el,a){
  bPushUndo();var arr=bBlocks(),fi=arr.map(function(x){return x.type}).lastIndexOf('footer'),at=fi>-1?fi:arr.length;
  var add=a==='Landing'?['hero','offer','form']:a==='Catalogue'?['heading','products']:['heading','image','form'];
  add.forEach(function(t,i){arr.splice(at+i,0,bNewBlock(t))});
  B.mpanel='canvas';closeSheet();bChanged(a+' template applied to '+bPage().name)},
 bUseMedia:function(el,a){var m=B.media.filter(function(x){return x.id===a})[0];if(!m)return;var b=bSel();
  if(!b||(b.type!=='image'&&b.type!=='hero'&&b.type!=='gallery')){bInsert('image');b=bSel()}
  bPushUndo();b.img=m.src||'';b.title=m.name;if(!m.src)b.text='';bChanged(m.name+' placed on canvas')},
 bBind:function(el,a){var b=bSel();if(!b||['products','testimonials','faq'].indexOf(b.type)<0){toast('Select a catalogue, reviews or FAQ block first');return}
  bPushUndo();b.bind=a;bChanged('Bound to CMS · '+a)},
 bMenuAdd:function(){var label=($('bMenuLabel').value||'').trim();if(!label){toast('Type a menu label first');return}
  B.menu.push({label:label,page:$('bMenuPage').value});bChanged(label+' added to header menu')},
 bMenuDel:function(el,a){B.menu.splice(+a,1);bChanged('Menu item removed')},
 bMenuMove:function(el,a,a2){var i=+a,j=i+(+a2);if(j<0||j>=B.menu.length)return;var t=B.menu[i];B.menu[i]=B.menu[j];B.menu[j]=t;bChanged()},
 bHeaderToggle:function(el,a){B.header[a]=!B.header[a];bChanged()},
 bAccent:function(el,a){B.brand.accent=a;bChanged('Accent updated everywhere')},
 bPad:function(el,a){var b=bSel();if(b){bPushUndo();bEnsure(b);b.resp[B.device].pad=+a;if(B.device==='desktop')b.pad=+a;else b.respManual[B.device]=true;bChanged()}},
 bAlign:function(el,a){var b=bSel();if(b){bPushUndo();b.align=a;bChanged()}},
 bBg:function(el,a){var b=bSel();if(b){bPushUndo();b.bg=a==='none'?'':a;bChanged()}},
 bUndo:function(){if(!B.undo.length)return;B.redo.push(bSnap());bRestore(B.undo.pop());bChanged('Undone')},
 bRedo:function(){if(!B.redo.length)return;B.undo.push(bSnap());bRestore(B.redo.pop());bChanged('Redone')},
 bRetrySave:function(){B.saved='Saving…';renderAll();setTimeout(function(){B.dirty=false;B.saved='Saved · just now';renderAll();toast('Draft saved (sample)')},500)},
 bPreviewToggle:function(){B.preview=!B.preview;B.mode='visual';B.selEl=null;renderAll();toast(B.preview?'Preview — navigation & forms behave like the live site':'Back to editing')},
 bPublish:function(){bPublish()},
 bPublishNow:function(){bPublishNow()},
 bVersions:function(){bVersions()},
 bSnapshot:function(){var v='snap-'+(B.versions.length+1);B.versions.unshift({id:v,label:'Snapshot · '+bPage().name,when:'Just now',kind:'snapshot',snap:bSnap()});bVersions();toast('Snapshot taken')},
 bRestoreVersion:function(el,a){var v=B.versions[+a];if(!v)return;
  if(v.snap){bPushUndo();bRestore(v.snap)}
  if(v.kind==='release'){bProj().published=v.id;S.sitePublished=true;closeSheet();renderAll();toast('Rolled back — '+v.id+' is live at /s/'+bProj().slug)}
  else{closeSheet();go('builder');bChanged('Snapshot restored as draft')}},
 bExportHtml:function(){download(bExportHTMLString(),bProj().slug+'-website.html','text/html');toast('HTML export downloaded — standalone, no enquiry backend')},
 bExportNext:function(){
  var code='// AUZslab Builder export · '+bProj().name+' · theme '+bProj().theme+'\n// Editable Next.js source (simulated export). Enquiry forms need a backend endpoint.\n'
   +'export default function Page() {\n  return (\n    <main>\n'
   +bPage().blocks.filter(function(b){return b.visible}).map(function(b){
     return '      <section data-block="'+b.type+'"'+(b.ref?' data-ref="'+b.ref+'"':'')+'>\n        <h2>'+esc(b.title||bTypeName(b.type))+'</h2>\n        <p>'+esc(b.text||'')+'</p>\n      </section>';
   }).join('\n')
   +'\n    </main>\n  );\n}\n';
  download(code,'page.tsx','text/plain');toast('Next.js page.tsx downloaded (simulated export)')},
 bBackup:function(){download(JSON.stringify({project:bProj().name,slug:bProj().slug,theme:bProj().theme,pages:bProj().pages,brand:B.brand,menu:B.menu},null,2),bProj().slug+'-draft-backup.json','application/json');toast('Draft backup downloaded (document only, no enquiries)')},
 bSubmitPublished:function(){
  var name=($('pubName').value||'').trim(),email=($('pubEmail').value||'').trim(),msg=($('pubMsg').value||'').trim();
  if(!name||email.indexOf('@')<0||!msg){toast('Name, valid email and message are required');return}
  B.enquiries.unshift({id:bid('e'),name:name,email:email,phone:'',msg:msg,when:'Just now',read:false,archived:false,page:'Published form · /s/'+bProj().slug,release:bProj().published});
  closeSheet();go('enquiries');toast('Enquiry stored — see it in your inbox')},
 bOpenProject:function(el,a){B.projectId=a;B.pageId=bProj().pages[0].id;B.sel=null;B.preview=false;go('builder');toast(bProj().name+' open in builder')},
 bDupProject:function(el,a){var p=B.projects.filter(function(x){return x.id===a})[0];if(!p)return;
  var c=JSON.parse(JSON.stringify(p));c.id=bid('p');c.name=p.name+' copy';c.slug=p.slug+'-copy';c.published='Draft';c.updated='Just now';c.install=themeInstallId(themeByName(c.theme))+'-'+c.id;
  c.pages.forEach(function(pg){pg.blocks.forEach(function(b){b.id=bid('b')})});
  B.projects.push(c);renderAll();toast('Project duplicated — enquiries are not copied')},
 bNewProject:function(){
  pageDetail('New website','Start from a theme or blank',
   '<div class="field"><label for="bNewProjName">Website name</label><input id="bNewProjName" placeholder="e.g. '+esc(S.biz.name)+'"></div>'
   +'<div class="field"><label for="bNewProjTheme">Theme</label><select id="bNewProjTheme">'
   +THEMES.map(function(t){return '<option>'+t.name+'</option>'}).join('')+'</select></div>',
   '<button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="bCreateProject">Create & open builder</button>')},
 bCreateProject:function(){
  var name=($('bNewProjName').value||'').trim()||'New website',theme=$('bNewProjTheme').value;
  var p={id:bid('p'),name:name,slug:name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),theme:theme,install:themeInstallId(themeByName(theme))+'-'+Math.floor(1000+Math.random()*9000),published:'Draft',domain:'—',updated:'Just now',pages:seedPages(niche().label,S.niche)};
  B.projects.push(p);B.projectId=p.id;B.pageId='home';B.sel=null;closeSheet();go('builder');toast(name+' created from '+theme)},
 bThemeEdit:function(el,a){bThemeEdit(a)},
 bOpenThemeInBuilder:function(el,a){
  var inst=applyThemeInstall(a);
  closeSheet();go('builder');
  toast(inst.theme+' open in theme editor · '+inst.id+' · '+niche().label+' adapter: '+curAdapter().catalogue.toLowerCase()+' & '+curAdapter().flow.toLowerCase())},
 bEnqFilter:function(el,a){B.enqFilter=a;renderAll()},
 bEnqOpen:function(el,a){B.enqOpen=B.enqOpen===a?null:a;
  var e=B.enquiries.filter(function(x){return x.id===a})[0];if(e&&B.enqOpen)e.read=true;renderAll()},
 bEnqRead:function(el,a){var e=B.enquiries.filter(function(x){return x.id===a})[0];if(e)e.read=!e.read;renderAll()},
 bEnqArchive:function(el,a){var e=B.enquiries.filter(function(x){return x.id===a})[0];if(e){e.archived=!e.archived;B.enqOpen=null;renderAll();toast(e.archived?'Enquiry archived':'Enquiry unarchived')}},
 bEnqDelete:function(el,a){var e=B.enquiries.filter(function(x){return x.id===a})[0];if(!e)return;
  pageDetail('Delete enquiry?','This cannot be undone',
   kv('From',esc(e.name))+kv('Message',esc(e.msg)),
   '<button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="bEnqDeleteNow" data-arg="'+a+'" style="background:var(--red)">Delete permanently</button>')},
 bEnqDeleteNow:function(el,a){B.enquiries=B.enquiries.filter(function(x){return x.id!==a});B.enqOpen=null;closeSheet();renderAll();toast('Enquiry deleted')},
 bMode:function(el,a,a2){B.mode=a;if(a2)B.backend.tab=a2;B.preview=false;renderAll();
  toast(a==='backend'?'Backend edit mode — changes apply after validation':'Visual canvas')},
 bBackendTab:function(el,a){B.backend.tab=a;B.backend.draft=null;B.backend.errors=[];renderAll()},
 bBackendApply:function(){bBackendApply()},
 bBackendRevert:function(){bBackendRevert()},
 bElEdit:function(){bElEdit()},
 bElDuplicate:function(){bElDuplicate()},
 bElDelete:function(){bElDelete()},
 bSpacing:function(el,a){var b=bSel();if(!b)return;bPushUndo();bEnsure(b);
  var r=b.resp[B.device];r.pad=Math.max(0,Math.min(60,r.pad+(+a)));
  if(B.device==='desktop')b.pad=r.pad;else b.respManual[B.device]=true;
  bChanged('Spacing '+r.pad+'px · '+B.device+' · responsive auto-adjusted')},
 bCmsAdd:function(el,a){var pend=bBackendPending();pend.cms[a].push(['New record','Subtitle']);renderAll()},
 bCmsDel:function(el,a,a2){var pend=bBackendPending();
  if(pend.cms[a].length>1)pend.cms[a].splice(+a2,1);renderAll()},
 bApiEvent:function(el,a){var pend=bBackendPending();pend.api.events[a]=!pend.api.events[a];renderAll()},
 bWebhookTest:function(){var pend=bBackendPending(),errs=bBackendValidate('api');
  if(errs.length){B.backend.errors=errs;renderAll();toast(errs[0]);return}
  var ev=Object.keys(pend.api.events).filter(function(k){return pend.api.events[k]})[0];
  pend.api.log.unshift(pend.api.method+' '+pend.api.url+'\n{"event":"website.'+ev+'","site":"/s/'+bProj().slug
   +'","release":"'+bProj().published+'","test":true}\n→ 200 OK · simulated, signed '+pend.api.secret);
  renderAll();toast('Test webhook sent (simulated) — apply to save API settings')},
 openWired:function(el,a){openWired(a)},
 staffDetail:function(el,a){staffDetail(+a)}
};
var _bSuppressClick=0;
document.addEventListener('click',function(e){
 if(e.target.id==='overlay'){closeSheet();return}
 if(e.target.id==='drawer'){closeDrawer();return}
 if(Date.now()<_bSuppressClick)return;
 var _elEl=e.target.closest?e.target.closest('[data-el]'):null;
 if(_elEl&&!B.preview&&B.mode==='visual'&&!_elEl.hasAttribute('contenteditable')
    &&!(e.target.closest&&e.target.closest('.bld-float'))){
  var _bid=_elEl.getAttribute('data-blk-ref'),_key=_elEl.getAttribute('data-el');
  if(B.sel===_bid&&B.selEl===_key)return; /* second click: let dblclick edit inline */
  B.sel=_bid;B.selEl=_key;renderAll();return;
 }
 var el=e.target.closest?e.target.closest('[data-act]'):null;
 var mp=$('menuPop');
 if(mp&&!(e.target.closest&&e.target.closest('#menuPop'))&&
    !(el&&/^(pageMenu|alertsPop|staffMenu|toolbarMenu|titleTabMenu)$/.test(el.getAttribute('data-act'))))closeMenu();
 if(!el||el.disabled)return;
 var fn=ACTIONS[el.getAttribute('data-act')];
 if(!fn)return;
 var pre=el.getAttribute('data-pre');
 if(pre==='closeSheet')closeSheet();
 else if(pre==='closeMenu')closeMenu();
 else if(pre==='closeDrawer')closeDrawer();
 else if(pre==='closeFlyout')closeFlyout();
 fn(el,el.getAttribute('data-arg'),el.getAttribute('data-arg2'),el.getAttribute('data-arg3'));
});
document.addEventListener('input',function(e){
 var el=e.target.closest?e.target.closest('[data-input]'):null;
 if(!el)return;
 var k=el.getAttribute('data-input');
 if(k==='filterList')filterList(el);
 else if(k==='paletteFilter')paletteFilter(el.value);
 else if(k==='shareDays'||k==='sharePct'){
   if(k==='shareDays')S.shareDays=+el.value;else S.sharePct=+el.value;
   document.querySelectorAll('[data-share-pct]').forEach(function(x){x.textContent=S.sharePct+'%'});
   document.querySelectorAll('[data-share-days]').forEach(function(x){x.textContent=S.shareDays+' days'});
   document.querySelectorAll('[data-share-days2]').forEach(function(x){x.textContent=S.shareDays});
   document.querySelectorAll('[data-share-est]').forEach(function(x){x.textContent=inr(shareEstimate())});
 }
});
document.addEventListener('keydown',function(e){
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPalette()}
 if(e.key==='Escape'){closeSheet();closeDrawer();closeMenu();closeFlyout()}
 if(e.key==='Enter'&&e.target.id==='askQ')askAI();
 if(e.key==='Enter'&&e.target.id==='loginPin'&&LOGIN_IDX>-1)staffLoginSubmit(LOGIN_IDX);
});
document.addEventListener('change',function(e){
 var el=e.target.closest?e.target.closest('[data-input="shareDays"],[data-input="sharePct"]'):null;
 if(el)renderAll();
});
/* ---- builder input / drag / resize / text-edit wiring (delegated, no inline handlers) ---- */
document.addEventListener('input',function(e){
 var el=e.target.closest?e.target.closest('[data-input]'):null;if(!el)return;
 var k=el.getAttribute('data-input'),b=bSel();
 if(k==='bBackendDraft'){B.backend.draft=el.value}
 else if(k==='bCssDraft'){B.backend.cssDraft=el.value}
 else if(k==='bJsDraft'){B.backend.jsDraft=el.value}
 else if(k==='bBindField'){var pend1=bBackendPending();
  if(pend1.bindings[el.getAttribute('data-arg')])pend1.bindings[el.getAttribute('data-arg')][el.getAttribute('data-arg2')]=el.value}
 else if(k==='bCmsField'){var pend2=bBackendPending();
  pend2.cms[el.getAttribute('data-arg')][+el.getAttribute('data-arg2')][+el.getAttribute('data-arg3')]=el.value}
 else if(k==='bApiField'){bBackendPending().api[el.getAttribute('data-arg')]=el.value}
 else if(k==='bContractField'){bBackendPending().contract[el.getAttribute('data-arg')]=el.value}
 else if(k==='bTokenField'){var pend3=bBackendPending(),tk=el.getAttribute('data-arg');
  pend3.brand[tk]=tk==='radius'?+el.value:el.value}
 else if(k==='bTitle'&&b){b.title=el.value;var c=document.querySelector('[data-blk="'+b.id+'"] [data-el="title"]');if(c)c.textContent=el.value;B.dirty=true}
 else if(k==='bText'&&b){b.text=el.value;var c2=document.querySelector('[data-blk="'+b.id+'"] [data-el="text"]');if(c2)c2.textContent=el.value;B.dirty=true}
 else if(k==='bWidth'&&b){bEnsure(b);b.resp[B.device].w=+el.value;
  if(B.device==='desktop')b.w=+el.value;else b.respManual[B.device]=true;
  var w=document.getElementById('bWVal');if(w)w.textContent=el.value;
  var c3=document.querySelector('[data-blk="'+b.id+'"]');if(c3)c3.style.width=el.value+'%'}
 else if(k==='bFs'&&b){b.fs=+el.value;B.dirty=true}
 else if(k==='bAnnounce'){B.header.announce=el.value;B.dirty=true}
 else if(k==='bLogo'){B.brand.logoText=el.value;B.dirty=true}
 else if(k==='bRadius'){B.brand.radius=+el.value;B.dirty=true}
 else if(k==='themeSearch'){
   THEME_UI.query=el.value;var pos2=el.selectionStart;renderAll();
   var n2=document.querySelector('[data-input="themeSearch"]');
   if(n2){n2.focus();try{n2.setSelectionRange(pos2,pos2)}catch(_){}}
 }
 else if(k==='bAddSearch'||k==='bLayerSearch'){
   if(k==='bAddSearch')B.addSearch=el.value;else B.layerSearch=el.value;
   var pos=el.selectionStart;renderAll();
   var n=document.querySelector('[data-input="'+k+'"]');
   if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}
 }
 else if(k==='bAlt'&&b){b.alt=el.value;B.dirty=true}
 else if(k==='bCssClass'&&b){b.cssClass=el.value;B.dirty=true}
 else if(k==='bX'&&b){b.x=+el.value;B.dirty=true}
 else if(k==='bY'&&b){b.y=+el.value;B.dirty=true}
});
document.addEventListener('change',function(e){
 var el=e.target.closest?e.target.closest('[data-input]'):null;if(!el)return;
 var k=el.getAttribute('data-input'),b=bSel();
 if(k==='bPageSel'){B.pageId=el.value;B.sel=null;renderAll()}
 else if(k==='bLink'&&b){bPushUndo();b.link=el.value;if(el.value)b.action='';bChanged(el.value?'Button links to '+el.value:'Link removed')}
 else if(k==='bAction'&&b){bPushUndo();b.action=el.value;if(el.value)b.link='';bChanged(el.value?'Action: '+el.value:'Action removed')}
 else if(k==='bBindSel'&&b){bPushUndo();b.bind=el.value;bChanged('Bound to CMS · '+el.value)}
 else if(k==='bFont'){B.brand.font=el.value;bChanged('Font: '+el.value)}
 else if(k==='bBlockFont'&&b){bPushUndo();b.font=el.value;bChanged(el.value?'Block font: '+el.value:'Brand font restored')}
 else if(k==='bFit'&&b){bPushUndo();b.fit=el.value;bChanged('Image fit updated')}
 else if(k==='bAlt'||k==='bCssClass'||k==='bX'||k==='bY'){bChanged()}
 else if(k==='bRestore'&&el.files&&el.files[0]){
  var rf=el.files[0],rr=new FileReader();
  rr.onload=function(){try{
    var d=JSON.parse(rr.result);
    if(!d.pages||!d.pages.length)throw new Error('bad');
    var TYPES=['header','hero','heading','text','button','image','products','offer','form','gallery','testimonials','faq','spacer','footer'];
    var FONTS=['','Inter','Lora','Montserrat','Nunito','Oswald','Playfair Display','Roboto'];
    var COL=/^#[0-9a-fA-F]{3,8}$/;
    function num(v,lo,hi,def){v=+v;return isFinite(v)?Math.max(lo,Math.min(hi,v)):def}
    function str(v){return typeof v==='string'?v.slice(0,500):''}
    var pages=d.pages.slice(0,30).map(function(pg){
      return {id:bid('pg'),name:str(pg.name)||'Page',slug:/^\/[a-z0-9\/-]*$/i.test(pg.slug||'')?pg.slug:'/',home:!!pg.home,
       blocks:(Array.isArray(pg.blocks)?pg.blocks:[]).slice(0,80).map(function(x){
        var t=TYPES.indexOf(x.type)>-1?x.type:'text';
        return blk(t,str(x.title),str(x.text),{visible:x.visible!==false,w:num(x.w,40,100,100),pad:num(x.pad,0,60,20),
         bg:COL.test(x.bg||'')?x.bg:'',align:['left','center','right'].indexOf(x.align)>-1?x.align:'left',
         fs:num(x.fs,0,44,0),bind:str(x.bind),ref:str(x.ref),link:str(x.link),action:str(x.action),
         img:/^(data:image\/[a-z]+;base64,[a-z0-9+/=]+|https:\/\/[^\s"'<>]+)$/i.test(x.img||'')?x.img:'',nest:x.nest?1:0,bold:!!x.bold,
         font:FONTS.indexOf(x.font)>-1?x.font:'',radius:x.radius==null?null:num(x.radius,0,40,14),
         alt:str(x.alt),fit:x.fit==='contain'?'contain':'cover',x:num(x.x,-60,60,0),y:num(x.y,-40,80,0),
         cssClass:/^[a-z0-9 _-]*$/i.test(x.cssClass||'')?x.cssClass:''});
       })};
    });
    if(!pages.length)throw new Error('bad');
    var np={id:bid('p'),name:str(d.project||'Restored website')+' (restored)',slug:'restored-'+Date.now().toString(36),theme:str(d.theme)||'Minimal',install:'restored-'+Date.now().toString(36),published:'Draft',domain:'—',updated:'Just now',pages:pages};
    B.projects.push(np);B.projectId=np.id;B.pageId=np.pages[0].id;B.sel=null;
    if(d.brand)B.brand={accent:COL.test(d.brand.accent||'')?d.brand.accent:'#1a1a1a',font:FONTS.indexOf(d.brand.font)>-1&&d.brand.font?d.brand.font:'System',radius:num(d.brand.radius,0,28,14),logoText:str(d.brand.logoText)};
    if(Array.isArray(d.menu))B.menu=d.menu.slice(0,20).map(function(m){return{label:str(m.label),page:str(m.page)}}).filter(function(m){return m.label});
    go('builder');toast('Backup restored as a new unpublished website');
   }catch(_){toast('That file is not a builder draft backup')}};
  rr.readAsText(rf);
 }
 else if(k==='bWidth'||k==='bFs'||k==='bRadius'||k==='bAnnounce'||k==='bLogo'||k==='bTitle'||k==='bText'){bChanged()}
 else if(k==='bUpload'&&el.files&&el.files[0]){
  var f=el.files[0],r=new FileReader();
  r.onload=function(){B.media.unshift({id:bid('m'),name:f.name.replace(/\.[^.]+$/,''),c:'#005bd3',src:r.result});bChanged('Image uploaded to media library')};
  r.readAsDataURL(f);
 }
});
document.addEventListener('dblclick',function(e){
 if(B.preview||B.mode!=='visual')return;
 var el=e.target.closest?e.target.closest('[data-el]'):null;
 if(!el)return;
 e.preventDefault();
 B.sel=el.getAttribute('data-blk-ref');B.selEl=el.getAttribute('data-el');
 bStartInlineEdit(el);
});
document.addEventListener('submit',function(e){
 var f=e.target.closest?e.target.closest('[data-enquiry-form]'):null;if(!f)return;
 e.preventDefault();
 if(!B.preview){toast('Design mode — publish or preview to test the form');return}
 toast('Preview only — enquiry not stored. Publish, then submit on /s/'+bProj().slug);
});
var _dragComp=null,_dragLayer=null;
document.addEventListener('dragstart',function(e){
 var c=e.target.closest?e.target.closest('[data-drag-comp]'):null;
 var l=e.target.closest?e.target.closest('[data-drag-layer]'):null;
 _dragComp=c?c.getAttribute('data-drag-comp'):null;
 _dragLayer=l?l.getAttribute('data-drag-layer'):null;
 if(e.dataTransfer)e.dataTransfer.effectAllowed='copyMove';
});
document.addEventListener('dragover',function(e){
 var d=e.target.closest?e.target.closest('[data-drop],[data-drag-layer],#bCanvas'):null;
 if(!d||(!_dragComp&&!_dragLayer))return;
 e.preventDefault();
 document.querySelectorAll('.bld-drop.over').forEach(function(x){x.classList.remove('over')});
 var drop=e.target.closest('[data-drop]');if(drop)drop.classList.add('over');
});
document.addEventListener('drop',function(e){
 if(!_dragComp&&!_dragLayer)return;
 e.preventDefault();
 var drop=e.target.closest?e.target.closest('[data-drop]'):null;
 var layerEl=e.target.closest?e.target.closest('[data-drag-layer]'):null;
 if(_dragComp){bInsert(_dragComp,drop?+drop.getAttribute('data-drop'):null)}
 else if(_dragLayer){
  var arr=bBlocks(),from=arr.map(function(x){return x.id}).indexOf(_dragLayer);
  var to=drop?+drop.getAttribute('data-drop'):(layerEl?arr.map(function(x){return x.id}).indexOf(layerEl.getAttribute('data-drag-layer')):arr.length);
  if(from>-1&&to!==from){bPushUndo();var item=arr.splice(from,1)[0];if(to>from)to--;arr.splice(Math.max(0,Math.min(to,arr.length)),0,item);B.sel=item.id;bChanged('Layer reordered')}
 }
 _dragComp=null;_dragLayer=null;
});
document.addEventListener('pointerdown',function(e){
 if(B.preview||B.mode!=='visual')return;
 var h=e.target.closest?e.target.closest('[data-resize]'):null;
 var grip=e.target.closest?e.target.closest('[data-drag-block]'):null;
 var blkEl=e.target.closest?e.target.closest('.bld-blk'):null;
 /* drag move: grip/tag any pointer; block body with mouse only (touch scrolls) */
 if(!h&&blkEl&&(grip||(e.pointerType==='mouse'
    &&!(e.target.closest&&e.target.closest('button,input,textarea,select,a,.bld-float,[contenteditable="true"]'))))){
  var db=bBlocks().filter(function(x){return x.id===blkEl.getAttribute('data-blk')})[0];
  if(!db)return;
  var canvas0=document.getElementById('bCanvas'),wrap0=document.getElementById('bCanvasWrap');
  if(!canvas0||!wrap0)return;
  var snap0=bSnap(),sx=e.clientX,sy=e.clientY,ox=db.x||0,oy=db.y||0,moved=false;
  var guides=document.getElementById('bGuides');
  function mv0(ev){
   var dx=ev.clientX-sx,dy=ev.clientY-sy;
   if(!moved&&Math.abs(dx)+Math.abs(dy)<6)return;
   moved=true;blkEl.classList.add('bld-dragging');
   var cr=canvas0.getBoundingClientRect(),wr=wrap0.getBoundingClientRect();
   var br=blkEl.getBoundingClientRect();
   /* current untransformed-ish edges: adjust by delta from drag start rect */
   var nx=ox+dx,ny=oy+dy,snapMsg='';
   var left=br.left-cr.left+(nx-(db.x||0)),right=left+br.width,centre=(left+right)/2;
   var xCands=[[cr.width/2,'centre'],[14,'left edge'],[cr.width-14,'right edge']];
   var yCands=[];
   document.querySelectorAll('#bCanvas .bld-blk').forEach(function(o){
    if(o===blkEl)return;var r=o.getBoundingClientRect();
    xCands.push([r.left-cr.left,'align left'],[r.right-cr.left,'align right'],
      [(r.left+r.right)/2-cr.left,'align centre']);
    yCands.push([r.top-cr.top,'align top'],[r.bottom-cr.top,'align bottom']);
   });
   var bestX=null;
   [[left,'left'],[centre,'centre'],[right,'right']].forEach(function(edge){
    xCands.forEach(function(c){
     var d=c[0]-edge[0];
     if(Math.abs(d)<=8&&(!bestX||Math.abs(d)<Math.abs(bestX.d)))bestX={d:d,at:c[0],msg:c[1]};
    });
   });
   if(bestX){nx+=bestX.d;snapMsg='Snap · '+bestX.msg}
   var top=br.top-cr.top+(ny-(db.y||0)),bottom=top+br.height,bestY=null;
   [[top,'top'],[bottom,'bottom']].forEach(function(edge){
    yCands.forEach(function(c){
     var d=c[0]-edge[0];
     if(Math.abs(d)<=8&&(!bestY||Math.abs(d)<Math.abs(bestY.d)))bestY={d:d,at:c[0],msg:c[1]};
    });
   });
   if(bestY){ny+=bestY.d;snapMsg=(snapMsg?snapMsg+' · ':'Snap · ')+bestY.msg}
   db.x=Math.max(-80,Math.min(80,Math.round(nx)));
   db.y=Math.max(-60,Math.min(120,Math.round(ny)));
   var xs=B.device==='mobile'?0.35:B.device==='tablet'?0.7:1;
   blkEl.style.transform='translate('+Math.round(db.x*xs)+'px,'+db.y+'px)';
   if(guides){
    var gh='';
    if(bestX)gh+='<div class="bld-guide-v" style="left:'+(cr.left-wr.left+bestX.at)+'px"></div>';
    if(bestY)gh+='<div class="bld-guide-h" style="top:'+(cr.top-wr.top+bestY.at)+'px"></div>';
    if(snapMsg)gh+='<div class="bld-guide-tag" style="left:'+(br.left-wr.left+br.width/2)+'px;top:'+(br.top-wr.top)+'px">'+snapMsg+' · '+db.x+', '+db.y+'</div>';
    guides.innerHTML=gh;guides.classList.toggle('on',!!gh);
   }
   ev.preventDefault();
  }
  function up0(ev){
   document.removeEventListener('pointermove',mv0);
   document.removeEventListener('pointerup',up0);
   blkEl.classList.remove('bld-dragging');
   if(guides){guides.classList.remove('on');guides.innerHTML=''}
   if(!moved)return;
   _bSuppressClick=Date.now()+250;
   B.undo.push(snap0);B.redo=[];
   B.sel=db.id;
   /* auto-adjust layout: a long vertical drag reorders the section */
   var arr=bBlocks(),from=arr.indexOf(db),centreY=blkEl.getBoundingClientRect().top
     +blkEl.getBoundingClientRect().height/2,to=from;
   document.querySelectorAll('#bCanvas .bld-blk').forEach(function(o){
    if(o===blkEl)return;
    var ob=bBlocks().filter(function(x){return x.id===o.getAttribute('data-blk')})[0];
    var r=o.getBoundingClientRect();
    if(centreY>r.top+r.height/2)to=Math.max(to,arr.indexOf(ob));
    if(centreY<r.top+r.height/2&&arr.indexOf(ob)<from)to=Math.min(to,arr.indexOf(ob));
   });
   if(to!==from&&Math.abs(db.y)>36){
    arr.splice(from,1);arr.splice(to,0,db);db.y=0;
    bChanged(bTypeName(db.type)+' moved — layout & responsive styles auto-adjusted');
   }else{
    bChanged(bTypeName(db.type)+' placed at '+db.x+', '+db.y+' — responsive auto-adjusted');
   }
  }
  document.addEventListener('pointermove',mv0);
  document.addEventListener('pointerup',up0);
  return;
 }
 if(!h)return;
 e.preventDefault();e.stopPropagation();
 var b=bBlocks().filter(function(x){return x.id===h.getAttribute('data-resize')})[0];if(!b)return;
 bEnsure(b);
 var mode=h.getAttribute('data-mode')||'r';
 var canvas=document.getElementById('bCanvas'),blkEl2=h.closest('.bld-blk');
 var startX=e.clientX,startY=e.clientY,full=canvas?canvas.clientWidth:600;
 var r0=bResp(b),startW=r0.w,startPad=r0.pad,startH=b.h||190,snap=bSnap(),changed=false;
 function mv(ev){
  changed=true;
  var r=b.resp[B.device];
  if(mode==='r'||mode==='c'){
   r.w=Math.max(40,Math.min(100,Math.round(startW+(ev.clientX-startX)/full*100)));
   if(B.device==='desktop')b.w=r.w;else b.respManual[B.device]=true;
   if(blkEl2)blkEl2.style.width=r.w+'%';
   var w=document.getElementById('bWVal');if(w)w.textContent=r.w;
  }
  if(mode==='b'||mode==='c'||mode==='t'){
   var dy=(ev.clientY-startY)*(mode==='t'?-1:1);
   if((b.type==='image'||b.type==='gallery')&&mode==='b'){
    b.h=Math.max(80,Math.min(420,Math.round(startH+dy)));
    var img=blkEl2?blkEl2.querySelector('.site-img'):null;
    if(img)img.style.height=b.h+'px';
   }else{
    r.pad=Math.max(0,Math.min(60,Math.round(startPad+dy/2)));
    if(B.device==='desktop')b.pad=r.pad;else b.respManual[B.device]=true;
    if(blkEl2){blkEl2.style.paddingTop=Math.round(r.pad/2)+'px';
     blkEl2.style.paddingBottom=Math.round(r.pad/2)+'px'}
   }
  }
 }
 function up(){
  document.removeEventListener('pointermove',mv);
  document.removeEventListener('pointerup',up);
  if(!changed)return;
  _bSuppressClick=Date.now()+250;
  B.undo.push(snap);B.redo=[];
  var r=b.resp[B.device];
  bChanged(mode==='b'||mode==='t'
   ?'Spacing '+r.pad+'px · '+B.device+' · responsive auto-adjusted'
   :'Width '+r.w+'% · spacing '+r.pad+'px · '+B.device+' · responsive auto-adjusted');
 }
 document.addEventListener('pointermove',mv);
 document.addEventListener('pointerup',up);
});
window.addEventListener('resize',function(){closeMenu();closeFlyout();_slideMem={};enhanceSliders();if(typeof bPositionToolbar==='function')bPositionToolbar()});
/* never start with a stuck overlay/drawer/lock trapping taps */
$('overlay').classList.remove('open','closing','show');$('overlay').setAttribute('aria-hidden','true');
$('drawer').classList.remove('open','show');$('drawer').setAttribute('aria-hidden','true');
document.body.classList.remove('drawer-open','sheet-open');
/* desktop lock: no persisted/free-canvas layout state may survive boot */
try{[localStorage,sessionStorage].forEach(function(st){if(!st)return;
 for(var i=st.length-1;i>=0;i--){var k=st.key(i);
  if(k&&k!=='auzslab-appearance'&&/ov[-_ ]?layout|layout|canvas|builder|free[-_ ]?pos|overview/i.test(k))st.removeItem(k)}})}catch(e){}
['shell','side','mainPanel','scroll','page'].forEach(function(id){var el=$(id);
 if(el){el.removeAttribute('style')}});
document.body.classList.remove('builder-open','canvas-open','free-canvas','bld-open');
document.documentElement.setAttribute('data-auz-build','v47-liquid-glass');
/* v42 container layout: class + --app-w/--app-h follow the shell's
   real size (ResizeObserver), not the viewport. This is the fix
   for desktop-panel-only breakage: panel, zoom and DPR all change
   the container's CSS-pixel size, and layout now follows it. */
function applyLayout(){
 var sh=$('shell');if(!sh)return;
 if(window.scrollY||document.documentElement.scrollTop||document.body.scrollTop){
  window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0}
 var w=sh.clientWidth||window.innerWidth,h=sh.clientHeight||window.innerHeight;
 var root=document.documentElement;
 root.classList.toggle('lay-phone',w<=700);
 root.classList.toggle('lay-panel',w>700&&w<=1200);
 root.classList.toggle('lay-wide',w>1200);
 root.classList.toggle('lay-narrow',w>700&&w<=900);
 root.classList.toggle('lay-sm',w<=640);
 root.classList.toggle('lay-le520',w<=520);
 root.classList.toggle('lay-xs',w<=430);
 root.classList.toggle('lay-xxs',w<=380);
 root.classList.toggle('lay-tiny',w<=370);
 root.classList.toggle('lay-le1080',w<=1080);
 root.classList.toggle('lay-le1100',w<=1100);
 root.classList.toggle('lay-le1240',w<=1240);
 root.classList.toggle('lay-ge760',w>=760);
 root.classList.toggle('lay-le820',w<=820);
 root.style.setProperty('--app-w',w+'px');
 root.style.setProperty('--app-h',h+'px');
 var info=layoutInfo();
 document.querySelectorAll('[data-build-readout]').forEach(function(el){
  var k=el.getAttribute('data-build-readout');
  if(info[k]!=null)el.textContent=info[k];
 });
}
function isPhoneLayout(){
 var sh=$('shell');
 return (sh?sh.clientWidth:window.innerWidth)<=700;
}
applyLayout();
if(window.ResizeObserver){new ResizeObserver(function(){applyLayout()}).observe($('shell'))}
window.addEventListener('resize',applyLayout);
window.addEventListener('orientationchange',applyLayout);
window.__dashBoot=function(){applyTheme();syncNiche();renderAll();};
if(window.__dashNoLive)window.__dashBoot();
