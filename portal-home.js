import {siteConfig} from './portal-config.js';
import {initializeApp,getApps,getApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const app=getApps().length?getApp():initializeApp(siteConfig.firebase);
const auth=getAuth(app);
const db=getFirestore(app);

onAuthStateChanged(auth,async user=>{
 const signedIn=!!user&&!user.isAnonymous;
 document.getElementById('cepAccountDrawer')?.classList.toggle('member-panel',signedIn);
 const button=document.getElementById('homeAccountButton');
 if(button)button.title=signedIn?'Hesabım':'Giriş yap';

 const link=document.getElementById('homeAccountButton');
 if(link)document.getElementById('homeAccountLabel').textContent=user&&!user.isAnonymous?'Hesabım':'Giriş yap';

 if(user?.emailVerified&&user.email==='cepplatformu@hotmail.com'){
  if(!document.getElementById('homeAdminLink')){
   const admin=document.createElement('a');
   admin.id='homeAdminLink';
   admin.href='admin.html';
   admin.className='btn btn-primary';
   admin.textContent='Yönetici paneli';
   if(link)link.after(admin);
  }
 }else document.getElementById('homeAdminLink')?.remove();
});

onSnapshot(doc(db,'public_content','site'),snap=>{
 if(!snap.exists())return;
 const data=snap.data();
 const title=document.querySelector('main h1')||document.querySelector('h1');
 if(title&&data.headline)title.textContent=data.headline;

 const desc=title?.parentElement.querySelector('p');
 if(desc&&data.description)desc.textContent=data.description;

 let notice=document.getElementById('liveAnnouncement');
 if(!notice){
  notice=document.createElement('div');
  notice.id='liveAnnouncement';
  notice.style.cssText='margin:16px auto;padding:16px;max-width:1100px;border:1px solid #bfd5ed;border-radius:18px;background:#eaf3ff;color:#17345e;text-align:center;font-weight:600';
  (document.querySelector('main')||document.body).prepend(notice);
 }
 notice.textContent=data.announcement||'';
 notice.hidden=!data.announcement;
},e=>console.warn(e.code));

document.getElementById('homeAccountButton').addEventListener('click',()=>{
 const frame=document.getElementById('cepAccountFrame');
 if(frame.getAttribute('src')==='about:blank'){
  frame.src='account.html';
 }
});
