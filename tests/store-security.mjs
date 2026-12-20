import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, query, where, setDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';
import assert from 'node:assert/strict';

const projectId='demo-cep-shop-rules';
const env=await initializeTestEnvironment({
 projectId,
 firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')},
 storage:{rules:readFileSync(new URL('../storage.rules',import.meta.url),'utf8')}
});
const guest=env.unauthenticatedContext();
const alice=env.authenticatedContext('test-alice',{email:'alice@example.test',email_verified:true});
const bob=env.authenticatedContext('test-bob',{email:'bob@example.test',email_verified:true});
const unverified=env.authenticatedContext('unverified',{email:'u@example.test',email_verified:false});
const admin=env.authenticatedContext('test-admin',{email:'cepplatformu@hotmail.com',email_verified:true});
const impostor=env.authenticatedContext('impostor',{email:'cepplatformu@hotmail.com',email_verified:false});
const A=alice.firestore(), B=bob.firestore(), U=unverified.firestore(), G=guest.firestore(), M=admin.firestore(), I=impostor.firestore();
const prod='super-kulak',digest='a'.repeat(64),file='shopApks/'+prod+'/'+digest+'.apk';
const cfg={sellerName:'TEST seller',sellerAddress:'TEST fictional business address',sellerContact:'test@example.test',sellerRegistration:'TEST',termsVersion:'test-v1',legalTerms:'TEST ONLY. '.repeat(12),merchantConfirmed:true,storageConfirmed:true,legalConfirmed:true,enabled:true};
const p={priceCents:12500,paymentUrl:'https://iyzi.link/TEST-ONLY',version:'1.0',compatibility:'Android test',apkPath:file,sha256:digest,sizeBytes:4,signedConfirmed:true,active:true};
const w=(db,c,id)=>doc(db,c,id), now=()=>serverTimestamp();
const order=(uid,over={})=>({uid,appId:prod,priceCents:p.priceCents,currency:'TRY',status:'pending_payment',receiptRef:'',paymentRef:'',termsVersion:cfg.termsVersion,createdAt:now(),updatedAt:now(),...over});
async function approve(db,id,uid,refId){
 const b=writeBatch(db);
 b.set(w(db,'shopPayments',refId),{orderId:id,uid,appId:prod,priceCents:p.priceCents,createdAt:now()});
 b.set(w(db,'shopEntitlements',uid+'_'+prod),{orderId:id,uid,appId:prod,status:'active',updatedAt:now()});
 b.update(w(db,'shopOrders',id),{status:'approved',paymentRef:refId,updatedAt:now()});
 return b.commit();
}
async function step(label,fn){await fn();console.log('PASS '+label)}
try{
 await env.clearFirestore();
 await step('Only verified admin can change sale settings',async()=>{
  await assertFails(setDoc(w(A,'shopSettings','config'),{...cfg,updatedAt:now()}));
  await assertFails(setDoc(w(I,'shopSettings','config'),{...cfg,updatedAt:now()}));
  await assertFails(setDoc(w(M,'shopSettings','config'),{...cfg,merchantConfirmed:false,updatedAt:now()}));
  await assertSucceeds(setDoc(w(M,'shopSettings','config'),{...cfg,enabled:false,updatedAt:now()}));
  await assertFails(getDoc(w(G,'shopSettings','config')));
 });
 await step('Products require administrator and safe APK/payment metadata',async()=>{
  await assertFails(setDoc(w(A,'shopProducts',prod),{...p,updatedAt:now()}));
  await assertFails(setDoc(w(M,'shopProducts','zaman-makinesi'),{...p,apkPath:'shopApks/zaman-makinesi/'+digest+'.apk',updatedAt:now()}));
  await assertFails(setDoc(w(M,'shopProducts',prod),{...p,paymentUrl:'https://example.test/pay',updatedAt:now()}));
  await assertSucceeds(setDoc(w(M,'shopProducts',prod),{...p,updatedAt:now()}));
  await assertFails(getDoc(w(G,'shopProducts',prod)));
  await assertFails(setDoc(w(A,'shopOrders','closed'),order('test-alice')));
  await assertSucceeds(setDoc(w(M,'shopSettings','config'),{...cfg,updatedAt:now()}));
  await assertSucceeds(getDoc(w(G,'shopProducts',prod)));
  await assertSucceeds(getDocs(query(collection(G,'shopProducts'),where('active','==',true))));
 });
 await step('Order creation: authenticated owner, server price and correct terms only',async()=>{
  await assertFails(setDoc(w(G,'shopOrders','guest'),order('test-alice')));
  await assertFails(setDoc(w(U,'shopOrders','unverified'),order('unverified')));
  await assertFails(setDoc(w(A,'shopOrders','forged'),order('test-bob')));
  await assertFails(setDoc(w(A,'shopOrders','cheap'),order('test-alice',{priceCents:1})));
  await assertFails(setDoc(w(A,'shopOrders','terms'),order('test-alice',{termsVersion:'forged'})));
  await assertFails(setDoc(w(A,'shopOrders','free'),order('test-alice',{status:'approved'})));
  await assertSucceeds(setDoc(w(A,'shopOrders','alice-order'),order('test-alice')));
  await assertSucceeds(setDoc(w(B,'shopOrders','bob-order'),order('test-bob')));
 });
 await step('Order privacy and immutable amount',async()=>{
  await assertSucceeds(getDoc(w(A,'shopOrders','alice-order')));
  await assertFails(getDoc(w(B,'shopOrders','alice-order')));
  await assertFails(getDoc(w(G,'shopOrders','alice-order')));
  await assertSucceeds(getDocs(query(collection(A,'shopOrders'),where('uid','==','test-alice'))));
  await assertFails(getDocs(collection(A,'shopOrders')));
  await assertFails(updateDoc(w(A,'shopOrders','alice-order'),{priceCents:1,updatedAt:now()}));
  await assertFails(updateDoc(w(B,'shopOrders','alice-order'),{status:'cancelled',updatedAt:now()}));
  await assertSucceeds(updateDoc(w(A,'shopOrders','alice-order'),{status:'submitted',receiptRef:'TEST-ALICE',updatedAt:now()}));
  await assertSucceeds(updateDoc(w(B,'shopOrders','bob-order'),{status:'submitted',receiptRef:'TEST-BOB',updatedAt:now()}));
 });
 await step('No self-approval; approval requires atomic payment claim and entitlement',async()=>{
  await assertFails(updateDoc(w(A,'shopOrders','alice-order'),{status:'approved',paymentRef:'TESTPAY1',updatedAt:now()}));
  await assertFails(setDoc(w(A,'shopEntitlements','test-alice_'+prod),{orderId:'alice-order',uid:'test-alice',appId:prod,status:'active',updatedAt:now()}));
  await assertFails(updateDoc(w(M,'shopOrders','alice-order'),{status:'approved',paymentRef:'TESTPAY1',updatedAt:now()}));
  await assertSucceeds(approve(M,'alice-order','test-alice','TESTPAY1'));
  assert.equal((await getDoc(w(A,'shopOrders','alice-order'))).data().status,'approved');
  await assertSucceeds(getDoc(w(A,'shopEntitlements','test-alice_'+prod)));
  await assertFails(getDoc(w(B,'shopEntitlements','test-alice_'+prod)));
  await assertFails(approve(M,'bob-order','test-bob','TESTPAY1'));
  await assertFails(setDoc(w(A,'shopOrders','second-alice'),order('test-alice')));
 });
 await step('APK is inaccessible to guest and unpaid account; access only after approval',async()=>{
  const bytes=new Uint8Array([80,75,3,4]),metadata={contentType:'application/vnd.android.package-archive'};
  await assertFails(uploadBytes(ref(alice.storage(),file),bytes,metadata));
  await assertSucceeds(uploadBytes(ref(admin.storage(),file),bytes,metadata));
  await assertFails(getBytes(ref(guest.storage(),file)));
  await assertFails(getBytes(ref(bob.storage(),file)));
  await assertSucceeds(getBytes(ref(alice.storage(),file)));
 });
 await step('Sales pause preserves purchased download but stops new orders',async()=>{
  await assertSucceeds(setDoc(w(M,'shopSettings','config'),{...cfg,enabled:false,updatedAt:now()}));
  await assertFails(getDoc(w(G,'shopProducts',prod)));
  await assertSucceeds(getDoc(w(A,'shopProducts',prod)));
  await assertFails(setDoc(w(B,'shopOrders','new-closed'),order('test-bob')));
 });
 await step('Refund atomically revokes future downloads',async()=>{
  await assertFails(updateDoc(w(M,'shopOrders','alice-order'),{status:'refunded',updatedAt:now()}));
  const b=writeBatch(M);b.update(w(M,'shopOrders','alice-order'),{status:'refunded',updatedAt:now()});b.update(w(M,'shopEntitlements','test-alice_'+prod),{status:'revoked',updatedAt:now()});await assertSucceeds(b.commit());
  await assertFails(getBytes(ref(alice.storage(),file)));
  await assertFails(getDoc(w(A,'shopProducts',prod)));
  assert.equal((await getDoc(w(A,'shopOrders','alice-order'))).data().status,'refunded');
 });
 console.log('All isolated storefront security tests passed.');
}finally{await env.cleanup()}
