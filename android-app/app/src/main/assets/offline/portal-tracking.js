import {siteConfig} from './portal-config.js';
import {initializeApp,getApps,getApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signInAnonymously} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,setDoc,updateDoc,deleteDoc,collection,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const app=getApps().length?getApp():initializeApp(siteConfig.firebase);
const auth=getAuth(app);
const db=getFirestore(app);

const page=location.pathname.endsWith('account.html')?'account':location.pathname.endsWith('admin.html')?'admin':'home';

let session=null;
let timer=null;
let views=[];
let generation=0;

async function stop(remove=false){
 generation++;
 clearInterval(timer);
 timer=null;
 const old=session;
 session=null;
 views=[];
 if(old&&remove){
  try{await deleteDoc(old)}catch(e){console.warn(e.code)}
 }
}

async function heartbeat(){
 if(localStorage.getItem('cep-analytics')!=='yes'){
  await stop(true);
  return;
 }
 if(!session||document.hidden)return;
 try{
  await updateDoc(session,{
   lastSeen:serverTimestamp(),
   page,
   views:views.slice(-50),
   ended:false
  });
 }catch(e){console.warn('Analitik:',e.code)}
}

async function start(user){
 await stop();
 if(!user||localStorage.getItem('cep-analytics')!=='yes')return;
 const current=generation;
 try{
  const token=await user.getIdTokenResult();
  if(current!==generation)return;
  const ref=doc(collection(db,'sessions'));
  await setDoc(ref,{
   uid:user.uid,
   member:token.claims.email_verified===true||!!token.claims.phone_number,
   startedAt:serverTimestamp(),
   lastSeen:serverTimestamp(),
   page,
   views:[],
   ended:false
  });
  if(current!==generation)return;
  session=ref;
  timer=setInterval(heartbeat,90000);
 }catch(e){console.warn('Analitik:',e.code)}
}

onAuthStateChanged(auth,async user=>{
 if(localStorage.getItem('cep-analytics')!=='yes'){
  await stop(true);
  return;
 }
 if(!user&&page==='home'){
  try{await signInAnonymously(auth)}catch(e){console.warn(e.code)}
 }else await start(user);
});

document.addEventListener('click',e=>{
 const item=e.target.closest('[data-app]');
 if(item&&session){
  views.push(item.dataset.app);
  views=views.slice(-50);
  heartbeat();
 }
});

function preferences(){
 const box=document.createElement('div');
 box.style.cssText='position:fixed;bottom:85px;left:12px;right:12px;max-width:440px;margin:auto;padding:18px;background:#fff;color:#17263d;border:1px solid #d5e0ec;border-radius:22px;box-shadow:0 8px 40px #0002;z-index:99999;font:14px system-ui';
 const title=document.createElement('strong');
 title.textContent='Gizlilik tercihleriniz';
 const text=document.createElement('p');
 text.textContent='Siteyi geliştirmek için anonim ziyaret ve uygulama görüntüleme istatistiklerine izin verebilirsiniz. İzin vermeden de siteyi kullanabilirsiniz.';
 box.append(title,text);
 for(const [value,label] of [['yes','İzin ver'],['no','Reddet']]){
  const button=document.createElement('button');
  button.textContent=label;
  button.style.cssText='padding:12px 18px;margin:4px;border:1px solid #ccd7e4;border-radius:14px;background:#edf4ff;color:#17345e;cursor:pointer';
  button.onclick=async()=>{
   localStorage.setItem('cep-analytics',value);
   box.remove();
   if(value==='yes'){
    if(auth.currentUser)await start(auth.currentUser);
    else if(page==='home')await signInAnonymously(auth);
   }else await stop(true);
  };
  box.append(button);
 }
 document.body.append(box);
}

if(!localStorage.getItem('cep-analytics')&&page==='home')preferences();

const pref=document.createElement('button');
pref.textContent='Gizlilik tercihleri';
pref.style.cssText='display:block;margin:12px auto;padding:8px 14px;border:1px solid #ccd7e4;border-radius:12px;background:#edf4ff;color:#17345e;cursor:pointer';
pref.onclick=preferences;
(document.querySelector('footer')||document.body).append(pref);

window.addEventListener('storage',()=>{
 if(localStorage.getItem('cep-analytics')!=='yes')stop(true);
});

document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)heartbeat();
});
