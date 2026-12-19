import {siteConfig} from './portal-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
 getAuth,onAuthStateChanged,
 createUserWithEmailAndPassword,
 signInWithEmailAndPassword,
 sendEmailVerification,sendPasswordResetEmail,
 updateProfile,updatePassword,signOut,
 EmailAuthProvider,reauthenticateWithCredential
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
 getFirestore,doc,getDoc,setDoc,deleteDoc,
 collection,query,where,onSnapshot,
 serverTimestamp,addDoc
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const app=initializeApp(siteConfig.firebase);
const auth=getAuth(app);
const db=getFirestore(app);
const $=id=>document.getElementById(id);
const val=id=>$(id).value;
const msg=t=>{$('portalMessage').textContent=t};
const show=(id,v)=>{$(id).hidden=!v};
let stopOrders=()=>{};

const errors={
 'auth/invalid-credential':'E-posta veya şifre hatalı.',
 'auth/email-already-in-use':'Bu e-posta zaten kayıtlı.',
 'auth/weak-password':'Daha güçlü bir şifre seçin.',
 'auth/too-many-requests':'Çok fazla deneme. Daha sonra tekrar deneyin.',
 'auth/network-request-failed':'İnternet bağlantınızı kontrol edin.',
 'permission-denied':'Bu işlem için yetkiniz yok.'
};

function fail(e){
 msg(errors[e.code]||('İşlem tamamlanamadı: '+(e.code||e.message)));
}

function action(id,fn,event='click'){
 $(id).addEventListener(event,async e=>{
  e.preventDefault();
  try{await fn(e)}catch(err){fail(err)}
 });
}

function tab(t){
 for(const name of ['login','signup','phone']){
  show(name+'Form',name===t);
  $(name+'Tab').setAttribute('aria-pressed',String(name===t));
 }
}

for(const t of ['login','signup','phone']){
 action(t+'Tab',()=>tab(t));
}
tab(location.hash==='#kayit'?'signup':'login');

action('loginForm',async()=>{
 await signInWithEmailAndPassword(auth,val('loginEmail').trim(),val('loginPassword'));
},'submit');

action('signupForm',async()=>{
 const name=val('signupName').trim();
 if(!name)throw new Error('Adınızı yazın.');
 const {user}=await createUserWithEmailAndPassword(
 auth,val('signupEmail').trim(),val('signupPassword'));
 await updateProfile(user,{displayName:name});
 await sendEmailVerification(user);
 msg('Doğrulama bağlantısı e-postanıza gönderildi.');
},'submit');

action('resetPassword',async()=>{
 const email=val('loginEmail').trim();
 if(!email)throw new Error('E-posta adresinizi yazın.');
 await sendPasswordResetEmail(auth,email);
 msg('Hesap mevcutsa şifre sıfırlama e-postası gönderilecektir.');
});

action('logout',()=>signOut(auth));
action('resendVerification',async()=>{
 await sendEmailVerification(auth.currentUser);
 msg('Doğrulama e-postası gönderildi.');
});

action('refreshVerification',async()=>{
 await auth.currentUser.reload();
 await auth.currentUser.getIdToken(true);
 await render(auth.currentUser);
});

const apps={
 'navigasyon':'Navigasyon',
 'gece-gorusu':'Gece Görüşü',
 'super-kulak':'Süper Kulak',
 'super-tarayici':'Süper Tarayıcı',
 'teleskop':'Teleskop',
 'termal-kamera':'Termal Kamera',
 'super-bulut':'Süper Bulut',
 'altunkaynak-ailesi':'Altunkaynak Ailesi'
};

for(const [id,name] of Object.entries(apps)){
 $('purchaseApp').add(new Option(name,id));
}

function avatar(image,name){
 const box=$('avatarPreview');
 box.replaceChildren();
 if(image){
  const img=document.createElement('img');
  img.src=image;
  img.alt='Profil fotoğrafı';
  img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:50%';
  box.append(img);
 }else box.textContent=(name||'A')[0].toUpperCase();
}

async function render(user){
 stopOrders();
 $('purchaseList').replaceChildren();
 show('profileSection',false);
 show('adminLink',false);
 show('authSection',!user||user.isAnonymous);
 show('logout',!!user&&!user.isAnonymous);
 show('verifySection',false);

 if(!user||user.isAnonymous){
  msg('Hesabınıza giriş yapın veya kayıt olun.');
  return;
 }

 if(!user.emailVerified&&!user.phoneNumber){
  show('verifySection',true);
  msg('Lütfen e-posta adresinizi doğrulayın.');
  return;
 }

 const ref=doc(db,'profiles',user.uid);
 let snap=await getDoc(ref);

 if(!snap.exists()){
  await setDoc(ref,{
   name:(user.displayName||'Üye').slice(0,60),
   email:user.email||'',
   phone:user.phoneNumber||'',
   createdAt:serverTimestamp(),
   updatedAt:serverTimestamp()
  });
  snap=await getDoc(ref);
 }

 const profile=snap.data();
 $('displayName').value=profile.name;
 $('profileTitle').textContent=profile.name;
 $('profileIdentity').textContent=user.email||user.phoneNumber;
 const photo=await getDoc(doc(db,'avatars',user.uid));
 avatar(photo.data()?.image,profile.name);

 show('adminLink',user.emailVerified&&user.email==='cepplatformu@hotmail.com');
 show('profileSection',true);
 msg('Hesabınıza hoş geldiniz, '+profile.name);

 stopOrders=onSnapshot(query(collection(db,'orders'),where('uid','==',user.uid)),result=>{
  const list=$('purchaseList');
  list.replaceChildren();
  if(result.empty)list.textContent='Henüz satın alma kaydınız yok.';
  result.forEach(d=>{
   const x=d.data();
   const row=document.createElement('div');
   row.className='portal-record';
   const status={pending:'Bekliyor',verified:'Doğrulandı',rejected:'Reddedildi'};
   row.textContent=(apps[x.appId]||x.appId)+' · '+(x.cents/100).toFixed(2)+' TL · '+status[x.status];
   list.append(row);
  });
 },fail);
}

action('profileForm',async()=>{
 const u=auth.currentUser;
 const name=val('displayName').trim();
 if(!name)throw new Error('Adınızı yazın.');
 const file=$('avatarFile').files[0];

 if(file){
  if(file.size>20000000)throw new Error('Fotoğraf en fazla 20 MB olabilir.');
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,256/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  const image=canvas.toDataURL('image/jpeg',0.75);
  if(image.length>115000)throw new Error('Fotoğraf çok büyük.');
  await setDoc(doc(db,'avatars',u.uid),{image,updatedAt:serverTimestamp()});
 }

 await setDoc(doc(db,'profiles',u.uid),{name,updatedAt:serverTimestamp()},{merge:true});
 await updateProfile(u,{displayName:name});
 $('avatarFile').value='';
 await render(u);
 msg('Profiliniz kaydedildi.');
},'submit');

action('removeAvatar',async()=>{
 await deleteDoc(doc(db,'avatars',auth.currentUser.uid));
 avatar(null,val('displayName'));
 msg('Profil fotoğrafı kaldırıldı.');
});

action('passwordForm',async()=>{
 const u=auth.currentUser;
 await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,val('oldPassword')));
 await updatePassword(u,val('newPassword'));
 $('passwordForm').reset();
 msg('Şifreniz değiştirildi.');
},'submit');

action('purchaseForm',async()=>{
 const reference=val('orderReference').trim();
 if(!/^GPA\.[0-9-]{12,70}(\.\.[0-9]{1,10})?$/.test(reference)){
  throw new Error('Geçerli Google Play sipariş numarası yazın.');
 }
 await addDoc(collection(db,'orders'),{
  uid:auth.currentUser.uid,
  appId:val('purchaseApp'),
  type:val('purchaseType'),
  reference,
  cents:Math.round(Number(val('purchaseAmount'))*100),
  currency:'TRY',
  status:'pending',
  createdAt:serverTimestamp(),
  updatedAt:serverTimestamp()
 });
 $('purchaseForm').reset();
 msg('Satın alma kaydınız yönetici doğrulamasına gönderildi.');
},'submit');

action('analyticsPrefs',()=>{
 const consent=confirm('İsteğe bağlı ziyaretçi analitiğine izin veriyor musunuz?');
 localStorage.setItem('cep-analytics',consent?'yes':'no');
 msg('Analitik tercihiniz kaydedildi.');
});

onAuthStateChanged(auth,u=>render(u).catch(fail));
