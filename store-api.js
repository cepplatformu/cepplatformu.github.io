import {siteConfig} from './portal-config.js';
import {getApps,initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,doc,getDoc,getDocs,query,where,onSnapshot,setDoc,addDoc,updateDoc,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {getStorage,ref,uploadBytes,getBlob} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js';
const app=getApps()[0]||initializeApp(siteConfig.firebase);
export const auth=getAuth(app),db=getFirestore(app),storage=getStorage(app);
export const isVerified=u=>!!u&&(u.emailVerified||!!u.phoneNumber);
export const isAdmin=u=>!!u&&u.emailVerified&&u.email==='cepplatformu@hotmail.com';
export const listenAuth=fn=>onAuthStateChanged(auth,fn);
export const settings=async()=>{try{const d=await getDoc(doc(db,'shopSettings','config'));return d.exists()?d.data():{enabled:false}}catch(e){if(isAdmin(auth.currentUser))throw e;return {enabled:false}}};
export const products=async()=>{try{const c=collection(db,'shopProducts'),q=isAdmin(auth.currentUser)?c:query(c,where('active','==',true));return Object.fromEntries((await getDocs(q)).docs.map(d=>[d.id,d.data()]))}catch(e){if(isAdmin(auth.currentUser))throw e;return {}}};
export const publicCatalog=async()=>{try{return (await getDocs(collection(db,'catalog'))).docs.map(d=>({...d.data(),id:d.id}))}catch{return []}};
export const myOrders=async()=>{if(!isVerified(auth.currentUser))throw Error('Doğrulanmış hesap gerekli.');return (await getDocs(query(collection(db,'shopOrders'),where('uid','==',auth.currentUser.uid)))).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))};
export const allOrders=async()=>{if(!isAdmin(auth.currentUser))throw Error('Yönetici hesabı gerekli.');return (await getDocs(collection(db,'shopOrders'))).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))};
export function validPayUrl(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['iyzi.link','link.iyzi.link','link.iyzico.com','www.iyzi.link'].includes(u.hostname)&&u.pathname.length>1}catch{return false}}
export const isSellable=(c,p)=>!!(c?.enabled&&c.merchantConfirmed===true&&c.storageConfirmed===true&&c.legalConfirmed===true&&c.termsVersion&&p?.active&&p.signedConfirmed&&p.priceCents>0&&validPayUrl(p.paymentUrl)&&p.apkPath&&/^[0-9a-f]{64}$/.test(p.sha256));
export const formatMoney=c=>new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY'}).format(c/100);
export async function newOrder(appId,expectedPrice,expectedTerms){
 const u=auth.currentUser;if(!isVerified(u))throw Error('Önce hesabınızı doğrulayın.');
 const c=await settings(),p=(await getDoc(doc(db,'shopProducts',appId))).data();
 if(!isSellable(c,p)||p.priceCents!==expectedPrice||c.termsVersion!==expectedTerms)throw Error('Satış koşulları değişti. Sayfayı yenileyip tekrar inceleyin.');
 const existing=(await myOrders()).find(o=>o.appId===appId&&['pending_payment','submitted','approved'].includes(o.status));if(existing)throw Error('Bu uygulama için mevcut siparişiniz var. Kütüphanem bölümünden devam edin.');
 const order=await addDoc(collection(db,'shopOrders'),{uid:u.uid,appId,priceCents:p.priceCents,currency:'TRY',status:'pending_payment',receiptRef:'',paymentRef:'',termsVersion:c.termsVersion,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
 return order.id;
}
export async function sendReceipt(id,receiptRef){if(!/^[A-Za-z0-9._-]{5,100}$/.test(receiptRef))throw Error('Ödeme referansı 5–100 harf/rakam/nokta/tire olmalıdır.');await updateDoc(doc(db,'shopOrders',id),{status:'submitted',receiptRef,updatedAt:serverTimestamp()})}
export async function cancelOrder(id){await updateDoc(doc(db,'shopOrders',id),{status:'cancelled',updatedAt:serverTimestamp()})}
export async function sha256(blob){const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('')}
export async function downloadApp(appId,orderId){
 const user=auth.currentUser;if(!isVerified(user))throw Error('Giriş ve hesap doğrulaması gerekli.');
 const [e,p]=await Promise.all([getDoc(doc(db,'shopEntitlements',user.uid+'_'+appId)),getDoc(doc(db,'shopProducts',appId))]);
 if(!e.exists()||e.data().status!=='active'||e.data().orderId!==orderId||!p.exists())throw Error('Etkin indirme hakkı bulunamadı.');
 const {apkPath,sha256:expected}=p.data();if(!apkPath.startsWith('shopApks/'+appId+'/')||!expected)throw Error('APK teslimat bilgileri eksik.');
 const blob=await getBlob(ref(storage,apkPath),150*1024*1024);
 if(await sha256(blob)!==expected)throw Error('Dosya bütünlük kontrolü başarısız; indirme durduruldu.');
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=appId+'.apk';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export async function saveSettings(data){if(!isAdmin(auth.currentUser))throw Error('Yetkisiz işlem.');await setDoc(doc(db,'shopSettings','config'),{...data,updatedAt:serverTimestamp()})}
export async function saveProduct(id,data){if(!isAdmin(auth.currentUser))throw Error('Yetkisiz işlem.');await setDoc(doc(db,'shopProducts',id),{...data,updatedAt:serverTimestamp()})}
export async function uploadApk(id,file){
 if(!isAdmin(auth.currentUser))throw Error('Yetkisiz işlem.');
 if(!file.name.toLowerCase().endsWith('.apk')||file.size<=0||file.size>150*1024*1024)throw Error('APK dosyası 150 MB altında olmalı.');
 const head=new Uint8Array(await file.slice(0,4).arrayBuffer());if(head[0]!==80||head[1]!==75)throw Error('Dosya geçerli APK/ZIP biçiminde görünmüyor.');
 const digest=await sha256(file),path='shopApks/'+id+'/'+digest+'.apk';
 let check;try{check=await getBlob(ref(storage,path),150*1024*1024)}catch(e){if(e.code!=='storage/object-not-found')throw e;await uploadBytes(ref(storage,path),file,{contentType:'application/vnd.android.package-archive'});check=await getBlob(ref(storage,path),150*1024*1024)}if(await sha256(check)!==digest)throw Error('Yüklenen dosyanın bütünlüğü doğrulanamadı.');
 return {apkPath:path,sha256:digest,sizeBytes:file.size};
}
export async function decideOrder(id,action,paymentRef=''){
 if(!isAdmin(auth.currentUser))throw Error('Yönetici hesabı gerekli.');
 if(action==='approved'&&!/^[A-Za-z0-9_-]{5,100}$/.test(paymentRef))throw Error('iyzico panelindeki eşsiz işlem kimliğini girin.');
 await runTransaction(db,async tx=>{
  const or=doc(db,'shopOrders',id),snap=await tx.get(or);if(!snap.exists())throw Error('Sipariş bulunamadı.');
  const o=snap.data(),er=doc(db,'shopEntitlements',o.uid+'_'+o.appId),e=await tx.get(er);
  if(action==='approved'){
   if(o.status!=='submitted')throw Error('Sipariş incelemede değil.');
   if(e.exists()&&e.data().status==='active')throw Error('Bu hesap zaten erişim sahibi; yinelenen ödeme iade için incelenmeli.');
   const pr=doc(db,'shopPayments',paymentRef),p=await tx.get(pr);if(p.exists())throw Error('Bu ödeme kimliği daha önce kullanılmış.');
   tx.set(pr,{orderId:id,uid:o.uid,appId:o.appId,priceCents:o.priceCents,createdAt:serverTimestamp()});
   tx.set(er,{orderId:id,uid:o.uid,appId:o.appId,status:'active',updatedAt:serverTimestamp()});
   tx.update(or,{status:'approved',paymentRef,updatedAt:serverTimestamp()});
  }else if(action==='refunded'){
   if(o.status!=='approved'||!e.exists()||e.data().orderId!==id)throw Error('İade için geçerli onaylı sipariş gerek.');
   tx.update(er,{status:'revoked',updatedAt:serverTimestamp()});tx.update(or,{status:'refunded',updatedAt:serverTimestamp()});
  }else if(action==='rejected'&&o.status==='submitted'){tx.update(or,{status:'rejected',updatedAt:serverTimestamp()})}
  else throw Error('Bu durum değişikliği geçersiz.');
 });
}
