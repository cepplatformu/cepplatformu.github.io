import {siteConfig} from './portal-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
 getFirestore,collection,doc,getDoc,setDoc,
 updateDoc,onSnapshot,query,where,
 serverTimestamp,Timestamp
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const app=initializeApp(siteConfig.firebase);
const auth=getAuth(app);
const db=getFirestore(app);
const $=id=>document.getElementById(id);
const val=id=>$(id).value.trim();
const msg=t=>$('adminMessage').textContent=t;
const show=(id,v)=>$(id).hidden=!v;
let listeners=[];
let users=[],orders=[],sessions=[];
const day=86400000;
const money=n=>Number(n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const time=t=>t?.toDate?.().toLocaleString('tr-TR')||'—';
const ms=t=>t?.toMillis?.()||0;

function fail(e){
 msg('İşlem tamamlanamadı: '+(e.code||e.message));
}

function action(id,fn,event='click'){
 $(id).addEventListener(event,async e=>{
  e.preventDefault();
  try{await fn()}catch(err){fail(err)}
 });
}

function metric(id,value){
 $(id).textContent=value;
}

function record(text){
 const el=document.createElement('div');
 el.className='portal-record';
 el.textContent=text;
 return el;
}

function list(id,items){
 const box=$(id);
 box.replaceChildren();
 if(!items.length)box.textContent='Henüz kayıt yok.';
 for(const item of items)box.append(item);
}

function name(uid){
 const u=users.find(x=>x.id===uid);
 return u?.name||'Anonim ziyaretçi';
}

function render(){
 const now=Date.now();
 const recent=sessions.filter(x=>ms(x.startedAt)>now-14*day);
 const previous=sessions.filter(x=>ms(x.startedAt)<=now-14*day&&ms(x.startedAt)>now-28*day);
 const online=sessions.filter(x=>!x.ended&&ms(x.lastSeen)>now-180000);
 const verified=orders.filter(x=>x.status==='verified');

 metric('metricUsers',users.length);
 metric('metricOnline',new Set(online.map(x=>x.uid)).size);
 metric('metricVisits',recent.length);
 metric('metricSales',verified.filter(x=>x.type==='purchase').length);
 metric('metricSubs',verified.filter(x=>x.type==='subscription').length);
 metric('metricRevenue',money(verified.reduce((s,x)=>s+x.cents,0)));
 metric('metricPending',orders.filter(x=>x.status==='pending').length);
 metric('metricGrowth',previous.length?Math.round((recent.length-previous.length)/previous.length*100)+'%':'—');

 list('userList',users.map(x=>record(x.name+' · '+(x.email||x.phone||'')+' · '+time(x.createdAt))));
 list('onlineList',online.map(x=>record(name(x.uid)+' · '+x.page+' · '+time(x.lastSeen))));
 list('activityList',[...sessions].sort((a,b)=>ms(b.lastSeen)-ms(a.lastSeen)).slice(0,50).map(x=>record(name(x.uid)+' · '+time(x.startedAt)+' → '+time(x.lastSeen))));

 const views={};
 recent.forEach(x=>(x.views||[]).forEach(v=>{
  if(typeof v==='string')views[v]=(views[v]||0)+1;
 }));
 list('appViews',Object.entries(views).sort((a,b)=>b[1]-a[1]).map(([k,v])=>record(k+' · '+v+' görüntüleme')));

 const chart=$('visitChart');
 chart.replaceChildren();
 const days=[];
 for(let i=13;i>=0;i--){
  const date=new Date(now-i*day);
  const key=date.toLocaleDateString('tr-TR');
  const count=recent.filter(x=>x.startedAt?.toDate().toLocaleDateString('tr-TR')===key).length;
  days.push({date,count});
 }
 const max=Math.max(1,...days.map(x=>x.count));
 for(const d of days){
  const row=document.createElement('div');
  row.style.cssText='display:flex;align-items:center;gap:8px;margin:5px 0';
  const label=document.createElement('small');
  label.textContent=d.date.toLocaleDateString('tr-TR',{day:'numeric',month:'short'});
  label.style.minWidth='58px';
  const bar=document.createElement('div');
  bar.style.cssText='height:14px;border-radius:8px;background:linear-gradient(90deg,#3568cf,#85c8ff);width:'+Math.round(d.count/max*65)+'%';
  const count=document.createElement('small');
  count.textContent=d.count;
  row.append(label,bar,count);
  chart.append(row);
 }

 list('adminOrders',orders.map(x=>{
  const row=record(name(x.uid)+' · '+x.appId+' · '+x.reference+' · '+money(x.cents)+' TL · '+x.status);
  const buttons=document.createElement('div');
  buttons.className='portal-row';
  for(const [status,label] of [['verified','Doğrula'],['rejected','Reddet'],['pending','Beklet']]){
   const b=document.createElement('button');
   b.className='portal-btn';
   b.textContent=label;
   b.onclick=async()=>{
    if(status==='verified'&&!confirm('Google Play siparişini, tutarını ve sahibini doğruladınız mı?'))return;
    try{
     await updateDoc(doc(db,'orders',x.id),{
      status,
      updatedAt:serverTimestamp(),
      verifiedAt:status==='verified'?serverTimestamp():null
     });
    }catch(e){fail(e)}
   };
   buttons.append(b);
  }
  row.append(buttons);
  return row;
 }));
}

function watch(source,callback){
 listeners.push(onSnapshot(source,s=>{
  callback(s.docs.map(d=>({...d.data(),id:d.id})));
 },fail));
}

function stop(){
 listeners.forEach(fn=>fn());
 listeners=[];
 users=[];orders=[];sessions=[];
}

async function start(){
 stop();
 watch(collection(db,'profiles'),x=>{users=x;render()});
 watch(collection(db,'orders'),x=>{orders=x;render()});
 watch(query(collection(db,'sessions'),where('startedAt','>=',Timestamp.fromMillis(Date.now()-28*day))),x=>{sessions=x;render()});

 const content=await getDoc(doc(db,'public_content','site'));
 const c=content.data()||{};
 $('siteHeadline').value=c.headline||'';
 $('siteDescription').value=c.description||'';
 $('siteAnnouncement').value=c.announcement||'';

 watch(collection(db,'catalog'),items=>{
  list('catalogList',items.map(x=>{
   const row=record(x.name+' · '+x.status);
   const b=document.createElement('button');
   b.className='portal-btn';
   b.textContent='Düzenle';
   b.onclick=()=>{
    for(const [id,key] of Object.entries({
     catalogId:'id',catalogName:'name',
     catalogCompact:'compact',catalogDesc:'description',
     catalogStatus:'status',catalogStore:'store',catalogIcon:'icon'
    }))$(id).value=x[key]||'';
   };
   row.append(b);
   return row;
  }));
 });
}

action('logout',()=>signOut(auth));
action('refreshAdmin',start);

action('contentForm',async()=>{
 await setDoc(doc(db,'public_content','site'),{
  headline:val('siteHeadline'),
  description:val('siteDescription'),
  announcement:val('siteAnnouncement'),
  updatedAt:serverTimestamp()
 });
 msg('Site içeriği veritabanına kaydedildi.');
},'submit');

action('catalogForm',async()=>{
 const store=val('catalogStore');
 const icon=val('catalogIcon');
 if(store&&!store.startsWith('https://play.google.com/store/apps/details?'))throw new Error('Geçerli Google Play adresi girin.');
 if(icon&&!/^https:\/\/|^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(icon))throw new Error('Geçerli ikon adresi girin.');

 await setDoc(doc(db,'catalog',val('catalogId')),{
  name:val('catalogName'),
  compact:val('catalogCompact'),
  description:val('catalogDesc'),
  status:val('catalogStatus'),
  store,icon,
  updatedAt:serverTimestamp()
 });
 msg('Uygulama kataloğu kaydedildi.');
},'submit');

onAuthStateChanged(auth,async u=>{
 stop();
 show('adminPanel',false);
 show('refreshAdmin',false);
 show('adminLocked',true);
 show('logout',!!u&&!u.isAnonymous);

 if(!u||u.isAnonymous){
  msg('Yönetici hesabınızla giriş yapın.');
  return;
 }

 try{
  const token=await u.getIdTokenResult(true);
  if(token.claims.email!=='cepplatformu@hotmail.com'||token.claims.email_verified!==true){
   msg('Bu hesabın yönetici yetkisi yok.');
   return;
  }

  show('adminLocked',false);
  show('adminPanel',true);
  show('refreshAdmin',true);
  msg('Altunkaynak Ticaret yönetim merkezine hoş geldiniz.');
  await start();
 }catch(e){fail(e)}
});

setInterval(()=>{
 if(!$('adminPanel').hidden)render();
},30000);
