import { apps as shopApps } from './store-catalog.js?v=real160';
import { publishedApks } from './kesfet-apks.js';
const $ = id => document.getElementById(id);
const logo='Mahmut-Altunkaynak-CPF-logo.webp';
const apk=(path,label='APK indir')=>({kind:'apk',url:path,label});
const web=(path,label='Aç')=>({kind:'web',url:path,label});
const publicApks={
  'evrensel-kumanda':'downloads/Evrensel-Kumanda-1.1.apk',
  'hologram':'downloads/Altunkaynak-Hologram-1.2.apk',
  'hayalet-telefon':'downloads/Hayalet-Telefon-1.3.apk',
  'zaman-makinesi':'downloads/Altunkaynak-Zaman-Makinesi-v1.9.apk',
  'teleskop':'https://github.com/cepplatformu/cepplatformu.github.io/releases/download/teleskop-v1.0-free/teleskop.apk'
};
const shortNames={'evrensel-kumanda':'Evrensel Kumanda','hologram':'Hologram','altunkaynak-ailesi':'Altunkaynak Ailesi','gece-gorusu':'Gece Görüşü'};
const extras=[
  {"id": "real-yilan", "name": "Real Yılan Oyunu", "short": "Real Yılan", "kind": "game", "icon": "real-yilan-160.png", "tag": "2D ve 3D · Ücretsiz · 1.0.60", "desc": "62 yılan görünümünden birini seçin. Nehir kıyılarında avlanın, büyüyün ve arenada rakiplerinizi geride bırakın. Oynarken 2D ve 3D arasında geçiş yapabilirsiniz.", "features": ["62 farklı yılan görünümü", "2D ve 3D arena", "Android 7.0 ve üzeri · 39 MB · Test sürümü"], "screenshots": [{"src": "media/real160/11.webp", "caption": "3D arena · 1", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/00.webp", "caption": "2D arena · 2", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/01.webp", "caption": "Yılan seçimi", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/06.webp", "caption": "3D arena · 4", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/09.webp", "caption": "3D arena · 5", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/02.webp", "caption": "2D arena · 6", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/15.webp", "caption": "3D arena · 7", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/10.webp", "caption": "3D arena · 8", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/05.webp", "caption": "3D arena · 9", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/04.webp", "caption": "2D arena · 10", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/12.webp", "caption": "3D arena · 11", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/07.webp", "caption": "3D arena · 12", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/08.webp", "caption": "3D arena · 13", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/03.webp", "caption": "2D arena · 14", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/13.webp", "caption": "3D arena · 15", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/14.webp", "caption": "3D arena · 16", "wide": true, "previewWidth": 2400, "previewHeight": 1080}, {"src": "media/real160/17.webp", "caption": "3D arena · 17", "wide": true, "previewWidth": 2400, "previewHeight": 1080}], "action": {"kind": "apk", "url": "downloads/Gercek-Yilanlar-1.0.60.apk", "label": "APK indir"}},
  {"id":"kobra-yilan","name":"Altunkaynak Kobra Yılan Oyunu","short":"Kobra Yılan","kind":"game","icon":"file_000000004b549212aef84899948ded35.png","tag":"Yılan oyunu · Ücretsiz · 3.7.0","desc":"Kobra yılanınızı yönetin, yiyecekleri toplayarak büyüyün ve arenada diğer yılanlarla yarışın.","features":["Parmakla yönlendirme.","Farklı yılan görünümleri ve arena.","Ücretsiz Android APK."],"screenshots":[{"src":"file_000000004b549212aef84899948ded35.png","caption":"Oyun görseli 1","square":true},{"src":"Screenshot_20261229-033101.png","caption":"Oyun görseli 2","wide":true},{"src":"Screenshot_20261229-033115.png","caption":"Oyun görseli 3","wide":true},{"src":"Screenshot_20261229-033120.png","caption":"Oyun görseli 4","wide":true},{"src":"Screenshot_20261229-033252.png","caption":"Oyun görseli 5","wide":true},{"src":"Screenshot_20261229-033337.png","caption":"Oyun görseli 6","wide":true},{"src":"Screenshot_20261229-033354.png","caption":"Oyun görseli 7","wide":true},{"src":"Screenshot_20261229-033415.png","caption":"Oyun görseli 8","wide":true},{"src":"Screenshot_20261229-033527.png","caption":"Oyun görseli 9","wide":true},{"src":"Screenshot_20261229-033554.png","caption":"Oyun görseli 10","wide":true},{"src":"Screenshot_20261229-033611.png","caption":"Oyun görseli 11","wide":true},{"src":"Screenshot_20261229-033618.png","caption":"Oyun görseli 12","wide":true},{"src":"Screenshot_20261229-033713.png","caption":"Oyun görseli 13","wide":true}],snakeGallery:[{"src":"Screenshot_20261229-110315.png","caption":"Kobra yılanı 1","wide":true},{"src":"Screenshot_20261229-110347.png","caption":"Kobra yılanı 2","wide":true},{"src":"Screenshot_20261229-111448.png","caption":"Kobra yılanı 3","wide":true},{"src":"Screenshot_20261229-115700.png","caption":"Kobra yılanı 4","wide":true},{"src":"Screenshot_20261229-115927.png","caption":"Kobra yılanı 5","wide":true},{"src":"Screenshot_20261229-130059.png","caption":"Kobra yılanı 6","wide":true},{"src":"Screenshot_20261229-222142.png","caption":"Kobra yılanı 7","wide":true},{"src":"Screenshot_20261229-224534.png","caption":"Kobra yılanı 8","wide":true},{"src":"Screenshot_20261229-224538.png","caption":"Kobra yılanı 9","wide":true},{"src":"Screenshot_20261229-225911.png","caption":"Kobra yılanı 10","wide":true},{"src":"Screenshot_20261229-231459.png","caption":"Kobra yılanı 11","wide":true},{"src":"Screenshot_20261229-231543.png","caption":"Kobra yılanı 12","wide":true},{"src":"Screenshot_20261229-231550.png","caption":"Kobra yılanı 13","wide":true}],action:apk('downloads/Altunkaynak-Kobra-Yilan-3.7.0.apk')},
  {id:'renkli-kareler',name:'Altunkaynak Renkli Kareler',short:'Renkli Kareler',kind:'game',icon:'discover-media/renkli-icon.svg',tag:'Bulmaca · Reklamsız',desc:'Fotoğraflı 6×7 bulmaca oyununda parçaları yerleştirin, yatay ve dikey sıraları tamamlayın ve yeni fotoğrafları keşfedin.',features:['397 fotoğraf ve binlerce fotoğraf karesi.','Seviye ilerledikçe artan zorluk, rekor ve can hedefleri.','Nazik cam efektleri ve çevrimdışı Türkçe sesli kutlamalar.','Oyun durumunu saklayıp kaldığınız yerden devam etme.'],screenshots:[{"src":"Screenshot_20261229-233254.png","caption":"Renkli Kareler · 1"},{"src":"Screenshot_20261229-233357.png","caption":"Renkli Kareler · 2"},{"src":"Screenshot_20261229-233405.png","caption":"Renkli Kareler · 3"},{"src":"Screenshot_20261229-233414.png","caption":"Renkli Kareler · 4"},{"src":"Screenshot_20261229-233424.png","caption":"Renkli Kareler · 5"},{"src":"Screenshot_20261229-233431.png","caption":"Renkli Kareler · 6"},{"src":"Screenshot_20261229-233439.png","caption":"Renkli Kareler · 7"},{"src":"Screenshot_20261229-233444.png","caption":"Renkli Kareler · 8"},{"src":"Screenshot_20261229-233450.png","caption":"Renkli Kareler · 9"},{"src":"Screenshot_20261229-233507.png","caption":"Renkli Kareler · 10"},{"src":"Screenshot_20261229-233539.png","caption":"Renkli Kareler · 11"},{"src":"Screenshot_20261229-233548.png","caption":"Renkli Kareler · 12"},{"src":"Screenshot_20261229-233558.png","caption":"Renkli Kareler · 13"},{"src":"Screenshot_20261229-233606.png","caption":"Renkli Kareler · 14"},{"src":"Screenshot_20261229-233621.png","caption":"Renkli Kareler · 15"},{"src":"Screenshot_20261229-233631.png","caption":"Renkli Kareler · 16"},{src:'discover-media/renkli-screen.webp',caption:'Gerçek oyun ekranı · 397 fotoğraf ve CPF keşfet butonu'}]},
  {id:'black-crush',name:'Altunkaynak Süper Black Crush',short:'Black Crush',kind:'game',icon:'discover-media/black-icon.svg',tag:'Bulmaca · Reklamsız',desc:'Renkli bloklarla satır ve sütunları tamamlayın. Zorlu yerleşimler, seri hamle ödülleri ve yüksek skor hedefleri.',features:['Üç parçalı oyun alanı.','Çoklu sıra temizleme ve bomba ödülleri.','Türkçe sesli oyun geri bildirimleri.'],screenshots:[]},
  {id:'grand-city',name:'Altunkaynak Grand City',short:'Grand City',kind:'game',icon:'discover-media/grand-icon.png',tag:'3B şehir · Reklamsız',desc:'Sanal kıyı şehrinde dolaşın, araç kullanın, binaları ve alışveriş noktalarını keşfedin.',features:['Yaya hareketleri ve araç kullanımı.','Şehir, binalar, iç mekânlar, parklar ve mağazalar.','Grafik ayarları ve kayıtlı oyuna devam.'],screenshots:[{src:'discover-media/grand-coast.jpg',caption:'Geliştirme önizlemesi · kıyı bölgesi',wide:true},{src:'discover-media/grand-motion.png',caption:'Geliştirme önizlemesi · hareket',wide:true}],featureNote:'Görseller geliştirme önizlemeleridir; güncel Android oyun ekranı cihazda ayrıca doğrulanacaktır.'},
  {id:'altunkaynak-chat',name:'Altunkaynak Chat',short:'Altunkaynak Chat',kind:'app',icon:logo,tag:'Geliştirme',desc:'Siyah ve altın CPF tasarımlı bağımsız sohbet uygulaması projesi.',features:['Profil ve güvenli oturum hedefleri.','Özel mesajlaşma ve sesli/görüntülü görüşme planı.'],featureNote:'Geliştirme aşamasındadır; üretim sürümü henüz yayımlanmadı.'},
  {id:'cep-platformu',name:'Cep Platformu',short:'Cep Platformu',kind:'app',icon:logo,tag:'Android uygulaması',desc:'Altunkaynak uygulamalarını, oyunlarını ve projelerini tek bir merkezde keşfedin.',action:apk('https://github.com/cepplatformu/cepplatformu.github.io/releases/download/cep-platformu-android-1.2-51024694835/CepPlatformu-1.2.apk')},
  {id:'altunkaynak-akilli-ev',name:'Altunkaynak Akıllı Ev',short:'Akıllı Ev',kind:'app',icon:'media/previews/altunkaynak-yeni-nesil-uygulamalar-v1.webp',tag:'Web projesi',desc:'Akıllı yaşam cihazlarını ve ev otomasyonu projelerini keşfedin.',action:web('akilli-ev.html','Web sayfasını aç')}
];
const catalog=[...extras.filter(a=>a.kind==='game'),...shopApps.filter(a=>!extras.some(e=>e.id===a.id)).map(a=>{
  if(a.id==='altunkaynak-ailesi')return {...a,kind:'app',short:'Altunkaynak Ailesi',icon:a.iconSmall||a.icon||logo,tag:'Özel · Şifreli APK',links:[],screenshots:[],action:{kind:'protected',url:'aile-indir.html',label:'Şifreli APK indir'},featureNote:'İndirme şifresi yalnızca APK dosyasını açar. Uygulamadaki aile arşivine erişim için ayrıca yetkili üyelik gerekir.'};
  const play=a.links?.find(x=>x[1]==='store');
  return {...a,kind:'app',short:shortNames[a.id]||a.name.replace(/^Altunkaynak /,''),
    icon:a.iconSmall||a.icon||logo,action:publicApks[a.id]?apk(publicApks[a.id]):play?{kind:'store',url:play[2],label:'Google Play'}:null};
}),...extras.filter(a=>a.kind==='app')].map(a=>{
  if(a.id==='altunkaynak-ailesi')return a; // Never take a public APK override for the family.
  const update=publishedApks[a.id];
  if(!update||typeof update.url!=='string'||!(/^(downloads\/[A-Za-z0-9._-]+\.apk|https:\/\/github\.com\/cepplatformu\/cepplatformu\.github\.io\/releases\/download\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\.apk)$/.test(update.url)))return a;
  return {...a,previousAction:a.action,action:apk(update.url),releaseInfo:update};
});
const byId=new Map(catalog.map(a=>[a.id,a]));
let filter='all', opened=null, requestedByClick=false, lastDetailTrigger=null;
const grid=$('grid'),detail=$('detail'),viewer=$('viewer');
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function image(src,alt=''){const e=element('img');e.src=src||logo;e.alt=alt;e.loading='lazy';e.decoding='async';e.addEventListener('error',()=>{if(e.src!==new URL(logo,location.href).href)e.src=logo},{once:true});return e;}
function actionLink(action,short=false){
 const a=element('a',(short?'app-action ':'')+action.kind,short?(action.kind==='apk'?'İndir':action.kind==='protected'?'Şifreli indir':action.kind==='web'?'Aç':'Play Store'):action.label);
 a.href=action.url;
 if(action.kind==='apk'&&!/^https:/.test(action.url))a.setAttribute('download','');
 return a;
}
function render(){
 const q=$('q').value.trim().toLocaleLowerCase('tr');
 const items=catalog.filter(a=>(filter==='all'||a.kind===filter)&&(!q||[a.name,a.short,a.category,a.desc].join(' ').toLocaleLowerCase('tr').includes(q)));
 $('heading').textContent=filter==='game'?'Oyunlar':filter==='app'?'Uygulamalar':'Uygulamalar ve oyunlar';$('count').textContent=items.length+' içerik';
 const frag=document.createDocumentFragment();
 for(const a of items){
  const card=element('article','app');
  const btn=element('button','app-open');btn.type='button';btn.setAttribute('aria-label',a.name+' ayrıntıları');btn.append(image(a.icon),element('span','app-name',a.short||a.name));btn.onclick=()=>navigateDetail(a,btn);
  card.append(btn);
  if(a.action){const link=actionLink(a.action,true);link.setAttribute('aria-label',a.name+' '+a.action.label);card.append(link);}
  else {const unavailable=element('button','app-action unavailable','Ayrıntı');unavailable.type='button';unavailable.setAttribute('aria-label',a.name+' yayımlanma bilgisi');unavailable.onclick=()=>navigateDetail(a,unavailable);card.append(unavailable);}
  frag.append(card);
 }
 grid.replaceChildren(frag);$('empty').hidden=items.length>0;
}
function navigateDetail(a,trigger){
 lastDetailTrigger=trigger;requestedByClick=true;
 if(location.hash==='#'+a.id)showDetail(a);else location.hash=a.id;
}
function showDetail(a){
 if(opened?.id===a.id&&detail.open)return;
 opened=a;const content=$('detail-content');content.replaceChildren();
 const head=element('div','detail-top');head.append(image(a.icon));const copy=element('div');const title=element('h2',null,a.name);title.id='detail-name';copy.append(title,element('p',null,a.tag||'Android uygulaması'));head.append(copy);content.append(head);
 const actions=element('div','detail-actions');
 if(a.action)actions.append(actionLink(a.action));
 if(a.releaseInfo){
  const v=a.releaseInfo;actions.append(element('p','availability','Sürüm '+v.versionName+(v.hasDiscover?' · Keşfet butonlu':' · Önceki sürüm; yeni Keşfet butonu henüz eklenmedi.')));
  if(a.previousAction?.kind==='web'||a.previousAction?.kind==='store'){const other=actionLink(a.previousAction);other.className='secondary';actions.append(other);}
 }
 if(!a.action)actions.append(element('p','availability','İndirilebilir APK henüz yayımlanmadı.'));
 for(const link of a.links||[]){
  if(link[1]==='join'||(link[0]==='play-volunteer'&&!a.action)){const el=actionLink({kind:'web',url:link[2],label:link[3]});el.className='secondary';actions.append(el);}
 }
 content.append(actions);
 if(a.screenshots?.length){content.append(element('h3','section-title','Ekran görüntüleri'));const rail=element('div','shots');for(const shot of a.screenshots){
  const b=element('button','shot'+(shot.square?' square':shot.wide?' wide':''));b.type='button';const caption=shot.caption||a.name;b.setAttribute('aria-label',caption+' büyüt');b.append(image(shot.preview||shot.src,caption),element('span',null,caption));b.onclick=()=>{$('viewer-img').src=shot.src||shot.preview;$('viewer-img').alt=caption;$('viewer-caption').textContent=caption;viewer.showModal();};rail.append(b);
 }content.append(rail)}else content.append(element('p','availability','Ekran görüntüleri henüz eklenmedi.'));
 if(a.snakeGallery?.length){content.append(element('h3','section-title','Kobra Yılanları Galerisi'));const rail=element('div','shots');for(const shot of a.snakeGallery){const b=element('button','shot wide');b.type='button';b.append(image(shot.src,shot.caption),element('span',null,shot.caption));b.onclick=()=>{$('viewer-img').src=shot.src;$('viewer-img').alt=shot.caption;$('viewer-caption').textContent=shot.caption;viewer.showModal();};rail.append(b);}content.append(rail);}
 content.append(element('h3','section-title','Hakkında'),element('p','detail-description',a.desc));
 if(a.features?.length){const list=element('ul','features');for(const feature of a.features)list.append(element('li',null,feature));content.append(list);}
 if(a.featureNote)content.append(element('p','note',a.featureNote));
 if(!detail.open)detail.showModal();detail.scrollTop=0;$('back').focus({preventScroll:true});
}
function syncHash(){
 const id=location.hash.slice(1);const a=byId.get(id);
 if(a){showDetail(a);}else{if(viewer.open)viewer.close();if(detail.open)detail.close();opened=null;lastDetailTrigger?.focus({preventScroll:true});}
}
function closeDetail(){
 if(viewer.open)viewer.close();
 if(requestedByClick){requestedByClick=false;history.back();}
 else{history.replaceState(null,'',location.pathname+location.search);syncHash();}
}
$('back').onclick=closeDetail;$('close').onclick=closeDetail;
detail.addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
$('viewer-close').onclick=()=>viewer.close();viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
$('q').addEventListener('input',render);
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()});
window.addEventListener('hashchange',()=>{if(!location.hash)requestedByClick=false;syncHash()});
render();syncHash();

