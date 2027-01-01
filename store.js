import {apps,mergeCatalog} from './store-catalog.js?v=real160';
window.apps=apps; // also used by the existing support assistant
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const btn=(label,fn,primary=false)=>{const n=el('button','btn'+(primary?' primary':''),label);n.type='button';n.onclick=fn;return n};
const link=(label,href,primary=false)=>{const n=el('a','btn'+(primary?' primary':''),label);n.href=href;return n};
const icon=(a,large=false,priority=false)=>{
 const i=el('img','appicon');i.alt=a.name+' uygulama ikonu';i.loading=large||priority?'eager':'lazy';i.fetchPriority=priority?'high':'auto';i.decoding='async';i.width=large?320:144;i.height=large?320:144;
 const optimized=large?(a.iconPreview||a.icon):(a.iconSmall||a.iconPreview||a.icon);
 // A network failure must never show another application's icon.
 i.onerror=()=>{if(i.getAttribute('src')!==a.icon){i.src=a.icon}else{i.onerror=null;i.removeAttribute('src');i.classList.add('image-unavailable')}};
 if(optimized)i.src=optimized;else i.classList.add('image-unavailable');
 return i;
};
let api,user=null,config={enabled:false},products={},category='Tümü',favOnly=false,favorites=new Set(),selected=null,view='browse';
try{favorites=new Set(JSON.parse(localStorage.getItem('cep-shop-favorites')||'[]'))}catch{}
const requestedFree={"evrensel-kumanda":{"file":"Evrensel-Kumanda-1.1.apk","version":"1.1","size":"6,8 MB"},"hayalet-telefon":{"file":"Hayalet-Telefon-1.3.apk","version":"1.3","size":"20,3 MB"},"zaman-makinesi":{"file":"Altunkaynak-Zaman-Makinesi-v1.9.apk","version":"1.9","size":"1,6 MB"},"teleskop":{"file":"teleskop.apk","url":"https://github.com/cepplatformu/cepplatformu.github.io/releases/download/teleskop-v1.0-free/teleskop.apk","version":"1.0","size":"281,7 MB"}};
for(const a of apps.filter(a=>a.category==='Oyunlar')){const l=a.links.find(l=>l[1]==='download');if(l)requestedFree[a.id]={file:l[2].split('/').pop(),url:l[2],version:a.id==='kobra-yilan'?'3.7.0':'1.27',size:''};}
const isFree=a=>Object.hasOwn(requestedFree,a.id);
const freeDownload=a=>{const f=requestedFree[a.id];if(!f)return disabledButton('APK hazırlanıyor');const b=link('Ücretsiz APK indir',f.url||('downloads/'+f.file),true);b.download=f.file;b.classList.add('free-apk-button');return b};
const blocked=new Set(['altunkaynak-ailesi','zaman-makinesi','hayalet-telefon','hologram','evrensel-kumanda','teleskop']);
const sellable=a=>!isFree(a)&&!blocked.has(a.id)&&!!api?.isSellable(config,products[a.id]);
const price=a=>api.formatMoney(products[a.id].priceCents);
const playLink=a=>a.links.find(l=>l[0]==='play-buy');
const disabledButton=label=>{const b=btn(label,()=>{});b.disabled=true;return b};
const openPlay=a=>{const l=playLink(a);if(!l)return disabledButton('Google Play · Yok');const b=link('Google Play',l[2]);b.classList.add('play');b.setAttribute('aria-label',a.name+' Google Play sayfası');return b};
const saleLabel=a=>blocked.has(a.id)?'Site satışı · Kapalı':'Site satışı · Yakında';
function renderCategories(){const cat=['Tümü',...new Set(apps.map(a=>a.category))];$('categories').replaceChildren();for(const c of cat){const b=el('button','chip'+(c===category?' active':''),c);b.type='button';b.dataset.category=c;b.onclick=()=>{category=c;for(const x of $('categories').children)x.classList.toggle('active',x.dataset.category===c);render()};$('categories').append(b)}}renderCategories();
function toggleFavorite(id,b){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{localStorage.setItem('cep-shop-favorites',JSON.stringify([...favorites]))}catch{}b.setAttribute('aria-pressed',String(favorites.has(id)));b.textContent=favorites.has(id)?'♥':'♡';if(favOnly)render()}
let catalogSignature='';
function render(){
 let list=apps.filter(a=>(category==='Tümü'||a.category===category)&&(!favOnly||favorites.has(a.id))&&[a.name,a.desc,a.category,...a.features,...[a.name,a.desc,a.category,a.compact].map(t=>window.cepTranslate?.(t)||t)].join(' ').toLocaleLowerCase('tr').includes($('search').value.trim().toLocaleLowerCase('tr')));
 if($('sort').value==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'tr'));
 if($('sort').value==='sale')list.sort((a,b)=>Number(sellable(b))-Number(sellable(a)));
 $('catalogCount').textContent=list.length+' uygulama';
 // Firebase/catalog refreshes that change no visible card do not redraw images.
 const signature=JSON.stringify(list.map(a=>[a.id,a.name,a.compact,a.tag,a.iconSmall||a.icon,a.links,a.screenshots?.length,sellable(a),sellable(a)?price(a):'',favorites.has(a.id)]));
 if(signature===catalogSignature)return;catalogSignature=signature;
 $('catalog').replaceChildren();
 for(const [cardIndex,a] of list.entries()){
  const card=el('article','card compact-card');
  const overview=el('button','compact-open');overview.type='button';overview.setAttribute('aria-haspopup','dialog');overview.setAttribute('aria-controls','details');overview.setAttribute('aria-label',a.name+' — Ayrıntılar');overview.onclick=()=>openApp(a.id);
  const top=el('span','compact-top');top.append(icon(a,false,cardIndex<6));
  const title=el('span','app-name',a.name);
  const status=el('span','status'+(sellable(a)?' live':''),isFree(a)?(requestedFree[a.id]?'Ücretsiz · APK':'Ücretsiz · APK hazırlanıyor'):sellable(a)?'Site satışına açık':a.tag);
  overview.append(top,title,el('span','muted compact-description',a.compact),status);
  const f=el('button','fav',favorites.has(a.id)?'♥':'♡');f.type='button';f.setAttribute('aria-label',a.name+' favori');f.setAttribute('aria-pressed',String(favorites.has(a.id)));f.onclick=()=>toggleFavorite(a.id,f);
  const actions=el('div','compact-actions');
  const inspect=btn('Ayrıntılar',()=>openApp(a.id));inspect.classList.add('inspect');inspect.setAttribute('aria-haspopup','dialog');inspect.setAttribute('aria-controls','details');
  if(isFree(a)&&requestedFree[a.id]){const download=freeDownload(a);actions.append(download);inspect.classList.add('compact-secondary');}
  else if(playLink(a)){actions.append(openPlay(a));inspect.classList.add('compact-secondary');}
  actions.append(inspect);
  card.id=a.id;card.append(overview,f,actions);$('catalog').append(card);
 }
 if(!list.length)$('catalog').append(el('div','empty','Aramanıza uygun uygulama bulunamadı.'));
}
function message(target,t,error=false){const n=el('div','notice'+(error?' error':''),t);target.append(n);return n}
// Each image has a synchronous, versioned, locally hosted preview; no delayed gallery module.
let viewerApp=null,viewerIndex=0,viewerZoom=false,viewerKey='',viewerGeneration=0;
const viewer=$('screenshotViewer');
function showScreenshot(a,index){
 viewerApp=a;viewerIndex=index;viewerZoom=false;renderScreenshot();
 if(!viewer.open)viewer.showModal();
}
function renderScreenshot(){
 if(!viewerApp)return;
 const shot=viewerApp.screenshots[viewerIndex],total=viewerApp.screenshots.length;
 const img=$('viewerImage'),stage=$('viewerStage');
 $('viewerTitle').textContent=viewerApp.name;
 $('viewerCaption').textContent=shot.caption;
 $('viewerPosition').textContent=(viewerIndex+1)+' / '+total;
 $('viewerPrev').disabled=viewerIndex===0;
 $('viewerNext').disabled=viewerIndex===total-1;
 $('viewerZoom').textContent=viewerZoom?'Ekrana sığdır':'Büyüt';
 $('viewerZoom').setAttribute('aria-pressed',String(viewerZoom));
 stage.classList.toggle('zoomed',viewerZoom);stage.scrollTop=0;stage.scrollLeft=0;
 const key=viewerApp.id+':'+viewerIndex;
 if(key!==viewerKey){
  viewerKey=key;const generation=++viewerGeneration;
  img.alt=viewerApp.name+' — '+shot.caption;img.decoding='async';img.loading='eager';
  img.onerror=()=>{if(img.getAttribute('src')!==shot.src)img.src=shot.src;else img.onerror=null};
  // Display the preview immediately, then upgrade only the currently selected image.
  img.src=shot.preview||shot.src;
  if(shot.preview&&shot.preview!==shot.src){
   const full=new Image();full.decoding='async';
   full.onload=()=>{if(viewerApp&&viewerGeneration===generation&&viewerKey===key){img.onerror=null;img.src=shot.src}};
   full.src=shot.src;
  }
 }
 $('viewerOriginal').href=shot.src;
}
function moveScreenshot(delta){
 if(!viewerApp)return;
 const next=viewerIndex+delta;if(next<0||next>=viewerApp.screenshots.length)return;
 viewerIndex=next;viewerZoom=false;renderScreenshot();
}
$('viewerPrev').onclick=()=>moveScreenshot(-1);
$('viewerNext').onclick=()=>moveScreenshot(1);
$('viewerClose').onclick=()=>viewer.close();
$('viewerZoom').onclick=()=>{viewerZoom=!viewerZoom;renderScreenshot()};
viewer.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();moveScreenshot(-1)}else if(e.key==='ArrowRight'){e.preventDefault();moveScreenshot(1)}});
viewer.addEventListener('close',()=>{viewerApp=null;viewerKey='';viewerGeneration++;$('viewerImage').onerror=null;$('viewerImage').removeAttribute('src')});
function buildLargeIcon(a){
 const figure=el('figure','showcase-icon');
 const img=icon(a,true);img.classList.add('showcase-icon-image');img.alt=a.name+' uygulama ikonu';
 const full=el('a','showcase-icon-link');full.href=a.icon;full.target='_blank';full.rel='noopener';full.setAttribute('aria-label',a.name+' ikonunu tam boy aç');full.append(img);
 figure.append(full,el('figcaption','showcase-icon-caption','Uygulama ikonu'));
 return figure;
}
function buildGallery(a){
 const gallery=el('section','shot-gallery'),heading=el('div','shot-heading'),words=el('div'),controls=el('div','shot-controls');
 words.append(el('h3','','Ekran görüntüleri'),el('p','muted',a.screenshots.length+' görsel · '+(a.screenshots.length>1?'Sağa/sola kaydırın, dokunup büyütün':'Dokunarak büyütün')));
 heading.append(words,controls);
 const rail=el('div','shot-rail');rail.setAttribute('aria-label',a.name+' ekran görüntüleri; yatay kaydır');
 for(const [i,shot] of a.screenshots.entries()){
  const tile=el('button','shot-tile');if(shot.wide||shot.square){tile.style.width='min(80vw,345px)';tile.style.flex='0 0 auto';}tile.type='button';tile.setAttribute('aria-label',shot.caption+' — büyük görüntü');
  const img=el('img','shot-preview');img.alt=shot.caption;img.width=shot.previewWidth||400;img.height=shot.previewHeight||890;img.decoding='async';img.loading=i<2?'eager':'lazy';img.fetchPriority=i<2?'high':'low';
  img.onerror=()=>{if(img.getAttribute('src')!==shot.src)img.src=shot.src;else img.onerror=null};
  img.src=shot.preview||shot.src;if(shot.wide||shot.square){img.style.aspectRatio=shot.square?'1 / 1':'16 / 9';img.style.width='100%';img.style.height='auto';img.style.objectFit='contain';}
  tile.append(img,el('span','shot-caption',shot.caption));tile.onclick=()=>showScreenshot(a,i);rail.append(tile);
 }
 const go=dir=>rail.scrollBy({left:dir*Math.max(140,rail.clientWidth*.82),behavior:'smooth'});
 if(a.screenshots.length>1){
  const arrows=[];
  for(const [dir,label] of [[-1,'Önceki görseller'],[1,'Sonraki görseller']]){const b=el('button','shot-arrow',dir===-1?'‹':'›');b.type='button';b.setAttribute('aria-label',label);b.onclick=()=>go(dir);controls.append(b);arrows.push(b)}
  const update=()=>{arrows[0].disabled=rail.scrollLeft<=2;arrows[1].disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2};
  rail.addEventListener('scroll',update,{passive:true});requestAnimationFrame(update);
 }
 gallery.append(heading,rail);
 return gallery;
}
function buildCommerce(a){
 const id=a.id;
 const play=el('section','purchase-panel');play.append(el('h3','','Google Play'));
 const pl=playLink(a);
 if(pl){play.append(el('p','muted',a.tag.includes('Kapalı test')?'Kapalı test: yalnızca yetkili Google hesapları erişebilir. Fiyat ve yayın durumu Google Play’de gösterilir.':'Fiyat ve yayın durumu Google Play’de gösterilir.'),openPlay(a));}
 else play.append(el('p','muted','Henüz Google Play mağaza bağlantısı yayınlanmadı.'),disabledButton('Google Play · Yayında değil'));
 const extras=el('div','showcase-test-links');
 for(const [key,,href,label] of a.links)if(['play-join','play-volunteer','play-code'].includes(key))extras.append(link(label,href));
 const site=el('section','purchase-panel');site.append(el('h3','','Cep Platformu · Siteden satın al'));
 if(sellable(a)){const p=products[id];site.append(el('div','price',price(a)),el('p','muted','Sürüm '+p.version+' · '+Math.round(p.sizeBytes/1024/1024*10)/10+' MB · '+p.compatibility),el('p','muted','Kartla güvenli ödeme; işlem doğrulandıktan sonra APK kütüphanenize eklenir.'),btn('Siteden satın al',()=>checkout(a),true))}
 else site.append(el('p','muted',id==='hologram'?'Ücretsiz test sürümü yukarıdan indirilebilir. Genel satış henüz açılmadı.':blocked.has(id)?'Özel erişim ve dağıtım izinleri tamamlanmadan satışa açılmaz.':'Kartlı ödeme ve APK teslimatı hazırlığı sürüyor. Şu anda siteden tahsilat yapılamıyor.'),disabledButton(saleLabel(a)));
 const box=el('div','showcase-commerce');box.append(site,play);if(extras.children.length)box.append(extras);return box;
}
function buildPublicTest(a){
 if(isFree(a)){const f=requestedFree[a.id],panel=el('section','purchase-panel');panel.append(el('h3','','Ücretsiz test sürümü'));if(f){panel.append(el('p','muted',f.version+(f.size?' · '+f.size:'')),el('p','muted','Kayıt veya ödeme gerekmez. Android kurulum dosyası doğrudan indirilir.'),freeDownload(a),el('p','muted','Android, kurulum sırasında izin isteyebilir.'));}else panel.append(el('p','muted','APK dosyası henüz yayınlanmadı.'),freeDownload(a));return panel;}

 const item=a.links.find(l=>l[0]==='test-apk');
 if(a.id!=='hologram'||!item||item[2]!=='downloads/Altunkaynak-Hologram-1.2.apk')return null;
 const panel=el('section','purchase-panel');panel.append(el('h3','','Ücretsiz test sürümü'),el('p','muted','1.2 · Android 8.0 ve üzeri · 3,9 MB · Yeni uygulama ikonu'));
 const download=link(item[3],item[2],true);download.download='Altunkaynak-Hologram-1.2.apk';download.setAttribute('aria-label','Altunkaynak Hologram 1.2 APK indir');
 panel.append(download);return panel;
}
function openApp(id){
 const a=apps.find(x=>x.id===id);if(!a)return;selected=id;const u=new URL(location.href);u.searchParams.set('app',id);u.searchParams.delete('view');history.replaceState(null,'',u);const body=$('detailBody');body.replaceChildren();$('detailTitle').textContent=a.name;
 body.append(buildLargeIcon(a));
 const head=el('div','apphead'),name=el('div');name.append(el('h2','',a.name),el('p','muted',a.category+' · Android'));head.append(name);body.append(head,el('p','showcase-intro',a.desc),el('div','status',isFree(a)?(requestedFree[a.id]?'Ücretsiz · APK':'Ücretsiz · APK hazırlanıyor'):a.tag));
 const publicTest=buildPublicTest(a);if(publicTest)body.append(publicTest);
 if(a.screenshots?.length)body.append(buildGallery(a));

 if(!isFree(a))body.append(buildCommerce(a));
 body.append(el('h3','feature-heading','Öne çıkan özellikler'));
 const ul=el('ul','featurelist showcase-features');for(const x of a.features)ul.append(el('li','',x));body.append(ul);
 if(a.featureNote)body.append(el('p','feature-note',a.featureNote));
 if(a.privacy)body.append(link('Uygulama gizliliği',a.privacy));
 if(!$('details').open)$('details').showModal();
 body.scrollTop=0;
}
function checkout(a){
 if(!sellable(a))return;const body=$('detailBody');body.replaceChildren(el('h2','','Sipariş oluştur'),el('p','',a.name+' · '+price(a)));
 if(!api.isVerified(user)){message(body,'Satın almak için e-posta adresi doğrulanmış bir Cep Platformu hesabı gereklidir.');body.append(link('Giriş yap / Kayıt ol','account.html',true));return}
 const terms=el('p','muted','Sürüm '+config.termsVersion+' · Ödeme onaylı sağlayıcının sayfasında tamamlanır; referansın doğrulanmasının ardından kurulum dosyası kütüphanenize eklenir.');body.append(terms,link('Satış koşulları ve ön bilgilendirme','store-policy.html'));
 const check=el('label','check'),input=el('input');input.type='checkbox';check.append(input,document.createTextNode('Ön bilgilendirmeyi ve satış koşullarını okudum. Gösterilen tutarda ödeme yapacağımı anlıyorum.'));
 const form=el('div','form'),go=btn('Sipariş oluştur',async()=>{if(!input.checked)return;go.disabled=true;try{const id=await api.newOrder(a.id,products[a.id].priceCents,config.termsVersion);body.replaceChildren(el('h2','','Sipariş oluşturuldu'),el('p','muted','Sipariş numarası: '+id));message(body,'Ödeme sayfasında belirtilen ürün ve toplamı kontrol edin. Ödemeyi tamamladıktan sonra kütüphanenizden işlem referansını gönderin.');body.append(link('Güvenli ödeme sayfasını aç',products[a.id].paymentUrl,true),btn('Kütüphaneme git',()=>{$('details').close();showView('library')}))}catch(e){go.disabled=false;message(body,'Sipariş oluşturulamadı: '+e.message,true)}},true);go.disabled=true;input.onchange=()=>go.disabled=!input.checked;form.append(check,go);body.append(form);
}
const states={pending_payment:'Ödeme bekliyor',submitted:'Ödeme incelemede',approved:'Onaylandı · İndirme hakkı',cancelled:'İptal edildi',rejected:'Ödeme doğrulanamadı',refunded:'İade edildi'};
async function showLibrary(){
 const box=$('orders');box.replaceChildren();$('libraryLogin').hidden=!!user;
 if(!api){$('libraryStatus').textContent='Üyelik ve sipariş hizmeti şu anda bağlanamadı. Ürünleri incelemeye devam edebilirsiniz.';return}
 if(!user){$('libraryStatus').textContent='Siparişlerinizi görmek için giriş yapın.';return}
 if(!api.isVerified(user)){$('libraryStatus').textContent='E-posta doğrulamanız tamamlanmamış. Hesabım bölümünden doğrulayın.';return}
 $('libraryStatus').textContent='Siparişler yükleniyor…';
 try{const orders=await api.myOrders();$('libraryStatus').textContent=orders.length?orders.length+' doğrudan mağaza siparişi':'Henüz doğrudan mağaza siparişiniz bulunmuyor.';for(const o of orders){
  const a=apps.find(x=>x.id===o.appId);const card=el('article','panel order'),info=el('div'),row=el('div','actions');if(a)card.append(icon(a));else card.append(el('span','','APK'));
  info.append(el('h3','',a?.name||o.appId),el('div','status',states[o.status]||o.status),el('div','muted',api.formatMoney(o.priceCents)+' · '+o.id));card.append(info);
  if(o.status==='pending_payment'){
   if(a&&sellable(a)&&products[a.id].priceCents===o.priceCents&&config.termsVersion===o.termsVersion)row.append(link('Ödemeyi aç',products[a.id].paymentUrl,true));
   row.append(btn('Ödeme referansı gönder',()=>{const form=el('div','form'),input=el('input');input.placeholder='Ödeme işlem referansı';input.maxLength=100;input.setAttribute('aria-label','Ödeme işlem referansı');const submit=btn('İncelemeye gönder',async()=>{submit.disabled=true;try{await api.sendReceipt(o.id,input.value.trim());await showLibrary()}catch(e){submit.disabled=false;message(form,e.message,true)}},true);form.append(input,el('p','muted','Kart numarası, banka şifresi veya SMS kodu girmeyin.'),submit);row.replaceChildren(form)}),btn('Siparişi iptal et',async()=>{if(!confirm('Henüz ödeme yapmadıysanız siparişi iptal edin. Ödeme yaptıysanız destek ile iletişim kurun.'))return;try{await api.cancelOrder(o.id);await showLibrary()}catch(e){message(card,e.message,true)}}));
  }else if(o.status==='approved'){const b=btn('APK indir',async()=>{b.disabled=true;b.textContent='Dosya doğrulanıyor…';try{await api.downloadApp(o.appId,o.id);b.textContent='Tekrar indir'}catch(e){message(card,'İndirilemedi: '+e.message,true);b.textContent='Tekrar dene'}finally{b.disabled=false}},true);row.append(b)}
  else if(o.status==='submitted')row.append(el('p','muted','Ödeme panelinden doğrulama bekleniyor.'));
  card.append(row);box.append(card);
 }}catch(e){$('libraryStatus').textContent='Sipariş hizmeti henüz erişilebilir değil. Hesabınızdan çıkmadan daha sonra tekrar deneyin.'}
}
function showView(v){view=v;$('browseView').hidden=v!=='browse';$('libraryView').hidden=v!=='library';$('browseNav').classList.toggle('active',v==='browse');$('libraryNav').classList.toggle('active',v==='library');$('browseNav').setAttribute('aria-pressed',String(v==='browse'));$('libraryNav').setAttribute('aria-pressed',String(v==='library'));const u=new URL(location.href);u.searchParams.delete('app');if(v==='library')u.searchParams.set('view','library');else u.searchParams.delete('view');history.replaceState(null,'',u);if(v==='library')showLibrary();$('uygulamalar').scrollIntoView({block:'start',behavior:'instant'})}
document.querySelectorAll('a[href="#uygulamalar"]').forEach(a=>a.addEventListener('click',()=>{if(view==='library')showView('browse')}));$('browseNav').onclick=()=>showView('browse');$('libraryNav').onclick=()=>showView('library');$('refreshLibrary').onclick=showLibrary;$('search').oninput=render;$('sort').onchange=render;$('favorites').onclick=()=>{favOnly=!favOnly;$('favorites').setAttribute('aria-pressed',String(favOnly));$('favorites').classList.toggle('primary',favOnly);render()};$('closeDetail').onclick=()=>$('details').close();$('details').addEventListener('close',()=>{selected=null;const u=new URL(location.href);u.searchParams.delete('app');history.replaceState(null,'',u)});
const params=new URLSearchParams(location.search);let viaDeepLink=!!params.get('app');$('details').addEventListener('close',()=>{viaDeepLink=false});render();if(params.get('view')==='library')showView('library');else if(params.get('app'))openApp(params.get('app'));
(async()=>{try{api=await import('./store-api.js');api.listenAuth(u=>{user=u&&!u.isAnonymous?u:null;$('adminNav').hidden=!api.isAdmin(u);if(view==='library')showLibrary()});const [c,p,managed]=await Promise.all([api.settings(),api.products(),api.publicCatalog()]);config=c;products=p;mergeCatalog(managed);renderCategories();$('shopStatus').textContent=apps.some(sellable)?'Satışa açık uygulamalarda ödeme ve indirme hakkı Cep Mağaza hesabınızla yönetilir.':'Google Play üzerinden mevcut uygulamalara ulaşabilirsiniz. Site üzerinden kartlı satış henüz etkin değil.';render();if(selected){const a=apps.find(x=>x.id===selected),old=$('detailBody').querySelector('.showcase-commerce');if(a&&old)old.replaceWith(buildCommerce(a))}else if(viaDeepLink&&apps.some(a=>a.id===params.get('app'))&&!$('details').open)openApp(params.get('app'))}catch(e){$('shopStatus').textContent='Site üzerinden kartlı satış henüz etkin değil. Google Play bağlantıları kullanılabilir.';if(view==='library')showLibrary()}})();

// Small, immutable media only. Keep the catalogue and full-size images outside the worker cache.
const warmMedia=["media/previews/evrensel-kumanda-icon-thumb1.webp","media/previews/evrensel-kumanda-icon-fast1.webp","media/previews/Screenshot_20261221-210731-fast1.webp","media/previews/Screenshot_20261221-210736-fast1.webp","media/previews/Screenshot_20261221-210749-fast1.webp","media/previews/Screenshot_20261221-210806-fast1.webp","media/previews/Screenshot_20261221-210817-fast1.webp","media/previews/Screenshot_20261221-210837-fast1.webp","media/previews/Screenshot_20261221-210847-fast1.webp","media/previews/Screenshot_20261221-210855-fast1.webp","media/previews/Screenshot_20261221-210905-fast1.webp","media/previews/Screenshot_20261221-210940-fast1.webp","media/previews/Screenshot_20261221-210948-fast1.webp","media/previews/hologram-icon-fast1.webp","media/previews/file_000000006dc4821291b965c37e55d63a-fast1.webp","media/previews/file_00000000c458820aad5d0e740c1909f7-fast1.webp","media/previews/file_00000000a5d8820ab973e0b9b65d740d-fast1.webp","media/previews/file_00000000f288820a939b2b05ea4e6328-fast1.webp","media/previews/file_00000000a200821094290b21e4aefd8a-fast1.webp","media/previews/file_000000008780820a8f79f54ab579030e-fast1.webp","media/previews/file_0000000093d48210ac5a796b192c9309-fast1.webp","media/previews/file_00000000e538820a9c8fe28fede3588e-fast1.webp","media/previews/file_00000000027882108d6bd79e9d33aa92-fast1.webp","media/previews/altunkaynak-ailesi-icon-fast1.webp","media/previews/file_00000000a5948246b3425bb1e79f3623-fast1.webp","media/previews/Screenshot_20261221-161559-fast1.webp","media/previews/Screenshot_20261221-134437-fast1.webp","media/previews/Screenshot_20261220-232009-fast1.webp","media/previews/Screenshot_20261220-231805-fast1.webp","media/previews/Screenshot_20261220-231942-fast1.webp","media/previews/Screenshot_20261220-231926-fast1.webp","media/previews/Screenshot_20261220-231430-fast1.webp","media/previews/Screenshot_20261220-231325-fast1.webp","media/previews/Screenshot_20261220-231710-fast1.webp","media/previews/Screenshot_20261221-063620-fast1.webp","media/previews/Screenshot_20261221-161544-fast1.webp","media/previews/Screenshot_20261221-161610-fast1.webp","media/previews/Screenshot_20261221-161605-fast1.webp","media/previews/Screenshot_20261221-161617-fast1.webp","media/previews/Screenshot_20261221-161621-fast1.webp","media/previews/Screenshot_20261221-151432-fast1.webp","media/previews/Screenshot_20261221-134443-fast1.webp","media/previews/Screenshot_20261221-134500-fast1.webp","media/previews/Screenshot_20261221-134506-fast1.webp","media/previews/Screenshot_20261221-134513-fast1.webp","media/previews/Screenshot_20261221-134517-fast1.webp","media/previews/Screenshot_20261221-134521-fast1.webp","media/previews/Screenshot_20261221-134039-fast1.webp","media/previews/Screenshot_20261220-232016-fast1.webp","media/previews/Screenshot_20261220-232028-fast1.webp","media/previews/Screenshot_20261220-232037-fast1.webp","media/previews/Screenshot_20261220-232041-fast1.webp","media/previews/Screenshot_20261220-232046-fast1.webp","media/previews/Screenshot_20261220-232051-fast1.webp","media/previews/Screenshot_20261220-232107-fast1.webp","media/previews/Screenshot_20261220-232132-fast1.webp","media/previews/Screenshot_20261220-231815-fast1.webp","media/previews/Screenshot_20261220-231449-fast1.webp","media/previews/Screenshot_20261220-231554-fast1.webp","media/previews/Screenshot_20261220-231617-fast1.webp","media/previews/Screenshot_20261220-231629-fast1.webp","media/previews/Screenshot_20261220-231653-fast1.webp","media/previews/Screenshot_20261220-231329-fast1.webp","media/previews/Screenshot_20261220-231343-fast1.webp","media/previews/Screenshot_20261220-231351-fast1.webp","media/previews/Screenshot_20261221-063627-fast1.webp","media/previews/Screenshot_20261221-060130-fast1.webp","media/previews/Screenshot_20261221-060124-fast1.webp"];
let mediaWarmStarted=false;
function preheatMedia(){
 if(mediaWarmStarted)return;mediaWarmStarted=true;
 const restricted=navigator.connection&&(navigator.connection.saveData||['slow-2g','2g'].includes(navigator.connection.effectiveType));
 if(restricted)return;const urls=[];
 let cursor=0;function next(){if(cursor>=urls.length)return;const img=new Image();img.fetchPriority='low';img.decoding='async';img.onload=img.onerror=next;img.src=urls[cursor++]}
 next();
}
function startMediaCache(){
 if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.getRegistration().then(reg=>{
  const existing=reg?.active||reg?.waiting||reg?.installing;
  if(existing&&!new URL(existing.scriptURL).pathname.endsWith('/media-cache-sw.js'))return;
  return navigator.serviceWorker.register('./media-cache-sw.js?v=turbo2',{scope:'./'});
 }).catch(()=>{});}
 const later=()=>{if('requestIdleCallback' in window)requestIdleCallback(preheatMedia,{timeout:1700});else setTimeout(preheatMedia,600)};
 if(document.readyState==='complete')later();else window.addEventListener('load',later,{once:true});
 // Start even if an unrelated third-party request delays window.load.
 setTimeout(()=>{if(document.readyState!=='complete')later()},1800);
}
startMediaCache();
