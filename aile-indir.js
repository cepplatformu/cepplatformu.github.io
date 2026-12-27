const $=id=>document.getElementById(id);
const root=new URL('family-private/',location.href);
const encoder=new TextEncoder();
const token='CPF-FAMILY-APK-V1';
let metadata, downloadUrl;
const unhex=(s,n)=>{
 if(typeof s!=='string'||!new RegExp('^[0-9a-f]{'+n*2+'}$').test(s))throw new Error('Geçersiz yayın.');
 return Uint8Array.from(s.match(/../g),v=>parseInt(v,16));
};
function validate(m){
 if(m?.format!==1||!m.apk||!Number.isSafeInteger(m.apk.size)||m.apk.size<100000||m.apk.size>350*1024*1024||
 !Number.isSafeInteger(m.iterations)||m.iterations<600000||m.iterations>2000000||!/^([0-9a-f]{32})$/.test(m.id)||
 !Array.isArray(m.parts)||m.parts.length<1||m.parts.length>100||!Number.isSafeInteger(m.apk.versionCode)||typeof m.apk.versionName!=='string')throw new Error('Geçersiz yayın.');
 unhex(m.salt,32);unhex(m.verifier.iv,12);unhex(m.verifier.data,token.length+16);
 let size=0;const ivs=new Set([m.verifier.iv]);
 m.parts.forEach((p,i)=>{if(p.file!==('part-'+String(i).padStart(4,'0')+'.bin')||!Number.isSafeInteger(p.size)||p.size<=0||p.size>4*1024*1024||ivs.has(p.iv))throw new Error('Geçersiz yayın.');unhex(p.iv,12);ivs.add(p.iv);size+=p.size;});
 if(size!==m.apk.size)throw new Error('Geçersiz yayın.');
 return m;
}
const aad=(m,label)=>encoder.encode(token+':'+m.id+':'+label);
async function derive(password,m){
 const base=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:unhex(m.salt,32),iterations:m.iterations,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
}
function decrypt(m,key,iv,data,label){return crypto.subtle.decrypt({name:'AES-GCM',iv:unhex(iv,12),additionalData:aad(m,label),tagLength:128},key,data)}
function resetLink(){if(downloadUrl){URL.revokeObjectURL(downloadUrl);downloadUrl=null;}$('save').hidden=true;$('save').removeAttribute('href')}
$('visibility').onclick=()=>{const e=$('password'),show=e.type==='password';e.type=show?'text':'password';$('visibility').textContent=show?'Gizle':'Göster';$('visibility').setAttribute('aria-pressed',String(show));$('visibility').setAttribute('aria-label',show?'Şifreyi gizle':'Şifreyi göster')};
$('unlock-form').addEventListener('submit',async event=>{
 event.preventDefault();if(!metadata)return;
 resetLink();const m=metadata;const input=$('password'),button=$('unlock');
 button.disabled=true;input.disabled=true;$('visibility').disabled=true;$('status').textContent='Şifre doğrulanıyor…';
 const password=input.value;input.value='';input.type='password';$('visibility').textContent='Göster';$('visibility').setAttribute('aria-pressed','false');$('visibility').setAttribute('aria-label','Şifreyi göster');
 try{
  const key=await derive(password,m);
  try{const check=await decrypt(m,key,m.verifier.iv,unhex(m.verifier.data,token.length+16),'verify');if(new TextDecoder().decode(check)!==token)throw new Error();}
  catch{ $('status').textContent='İndirme şifresi hatalı. Tekrar deneyin.';return; }
  const progress=$('progress');progress.hidden=false;progress.max=m.apk.size;progress.value=0;
  const parts=[];let complete=0;
  for(const [i,p] of m.parts.entries()){
   $('status').textContent='Şifreli APK indiriliyor… %'+Math.floor(100*complete/m.apk.size);
   const u=new URL(p.file,root);u.searchParams.set('v',m.id);
   const response=await fetch(u,{cache:'no-store',credentials:'same-origin'});if(!response.ok)throw new Error('Dosya alınamadı.');
   const cipher=await response.arrayBuffer();if(cipher.byteLength!==p.size+16)throw new Error('Eksik dosya.');
   const plain=await decrypt(m,key,p.iv,cipher,'part:'+i+':'+m.parts.length+':'+p.size);
   if(plain.byteLength!==p.size)throw new Error('Geçersiz dosya.');
   parts.push(plain);complete+=plain.byteLength;progress.value=complete;
  }
  const blob=new Blob(parts,{type:'application/vnd.android.package-archive'});
  if(blob.size!==m.apk.size)throw new Error('Eksik APK.');
  downloadUrl=URL.createObjectURL(blob);
  const link=$('save');link.href=downloadUrl;link.download='Altunkaynak-Ailesi-'+m.apk.versionName.replace(/[^a-zA-Z0-9._-]/g,'_')+'.apk';link.hidden=false;
  $('status').textContent='Şifre doğrulandı. APK hazır; indirme başlamazsa aşağıdaki düğmeye basın.';
  link.click();
 }catch{ $('status').textContent='Dosya indirilemedi. Bağlantınızı kontrol edip yeniden deneyin.'; }
 finally{button.disabled=false;input.disabled=false;$('visibility').disabled=false;$('progress').hidden=true;}
});
window.addEventListener('pagehide',resetLink);
try{
 if(!window.isSecureContext||!crypto.subtle)throw new Error('secure');
 const r=await fetch(new URL('manifest.json',root),{cache:'no-store',credentials:'same-origin'});
 if(!r.ok)throw new Error('pending');
 metadata=validate(await r.json());
 $('version').textContent='Sürüm '+metadata.apk.versionName+' · '+(metadata.apk.size/1048576).toFixed(1).replace('.',',')+' MB'+(metadata.apk.hasDiscover?' · Keşfet butonlu':' · Önceki imzalı sürüm');
 $('password').disabled=false;$('unlock').disabled=false;
}catch{ $('version').textContent='Şifreli APK henüz hazır değil.';$('status').textContent='Dosya sahibi şifreli sürümü yayımladığında bu sayfadan indirilebilecek.'; }
