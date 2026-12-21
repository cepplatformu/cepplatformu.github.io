import {apps,mergeCatalog} from './store-catalog.js?v=hologram11';
window.apps=apps; // also used by the existing support assistant
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const btn=(label,fn,primary=false)=>{const n=el('button','btn'+(primary?' primary':''),label);n.type='button';n.onclick=fn;return n};
const link=(label,href,primary=false)=>{const n=el('a','btn'+(primary?' primary':''),label);n.href=href;return n};
const icon=a=>{const i=el('img','appicon');i.src=a.icon;i.alt='';i.loading='lazy';i.onerror=()=>{i.onerror=null;i.src='file_0000000015e082109133315a9b829206.png'};return i};
let api,user=null,config={enabled:false},products={},category='Tümü',favOnly=false,favorites=new Set(),selected=null,view='browse';
try{favorites=new Set(JSON.parse(localStorage.getItem('cep-shop-favorites')||'[]'))}catch{}
const blocked=new Set(['altunkaynak-ailesi','zaman-makinesi','hayalet-telefon','hologram']);
const sellable=a=>!blocked.has(a.id)&&!!api?.isSellable(config,products[a.id]);
const price=a=>api.formatMoney(products[a.id].priceCents);
const playLink=a=>a.links.find(l=>l[0]==='play-buy');
const disabledButton=label=>{const b=btn(label,()=>{});b.disabled=true;return b};
const openPlay=a=>{const l=playLink(a);if(!l)return disabledButton('Google Play · Yok');const b=link('Google Play',l[2]);b.classList.add('play');b.setAttribute('aria-label',a.name+' Google Play sayfası');return b};
const saleLabel=a=>blocked.has(a.id)?'Site satışı · Kapalı':'Site satışı · Yakında';
function renderCategories(){const cat=['Tümü',...new Set(apps.map(a=>a.category))];$('categories').replaceChildren();for(const c of cat){const b=el('button','chip'+(c===category?' active':''),c);b.type='button';b.onclick=()=>{category=c;for(const x of $('categories').children)x.classList.toggle('active',x.textContent===c);render()};$('categories').append(b)}}renderCategories();
function toggleFavorite(id,b){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{localStorage.setItem('cep-shop-favorites',JSON.stringify([...favorites]))}catch{}b.setAttribute('aria-pressed',String(favorites.has(id)));b.textContent=favorites.has(id)?'♥':'♡';if(favOnly)render()}
function render(){
 let list=apps.filter(a=>(category==='Tümü'||a.category===category)&&(!favOnly||favorites.has(a.id))&&[a.name,a.desc,a.category,...a.features].join(' ').toLocaleLowerCase('tr').includes($('search').value.trim().toLocaleLowerCase('tr')));
 if($('sort').value==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'tr'));
 if($('sort').value==='sale')list.sort((a,b)=>Number(sellable(b))-Number(sellable(a)));
 $('catalogCount').textContent=list.length+' uygulama';$('catalog').replaceChildren();
 for(const a of list){
  const card=el('article','card'),top=el('div','card-top'),f=el('button','fav',favorites.has(a.id)?'♥':'♡');f.type='button';f.setAttribute('aria-label',a.name+' favori');f.setAttribute('aria-pressed',String(favorites.has(a.id)));f.onclick=()=>toggleFavorite(a.id,f);top.append(icon(a),f);
  const title=el('button','app-name',a.name);title.type='button';title.onclick=()=>openApp(a.id);
  const titleWrap=el('h3');titleWrap.append(title);
  card.id=a.id;card.append(top,titleWrap,el('p','muted',a.compact),el('div','status'+(sellable(a)?' live':''),sellable(a)?'Site satışına açık':a.tag));
  const actions=el('div','purchase-options');actions.append(openPlay(a));
  if(sellable(a))actions.append(btn('Siteden al · '+price(a),()=>openApp(a.id),true));
  else {const purchase=btn(saleLabel(a),()=>openApp(a.id));purchase.classList.add('pending-sale');purchase.setAttribute('aria-label',a.name+' site satış bilgisi; henüz satışa açık değil');actions.append(purchase)}
  const inspect=btn(a.screenshots?.length?'Ayrıntılar · '+a.screenshots.length+' görsel':'Ayrıntılar ve seçenekler',()=>openApp(a.id));inspect.classList.add('inspect');
  card.append(actions,inspect);$('catalog').append(card);
 }
 if(!list.length)$('catalog').append(el('div','empty','Aramanıza uygun uygulama bulunamadı.'));
}
function message(target,t,error=false){const n=el('div','notice'+(error?' error':''),t);target.append(n);return n}
// Only load small pre-rendered previews when a visitor opens a gallery.
let previewPromise;
function getPreviews(){return previewPromise??=import('./store-thumbnails.js?v=1').then(m=>m.previews).catch(()=>({}))}
let viewerApp=null,viewerIndex=0,viewerZoom=false;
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
 if(img.getAttribute('src')!==shot.src){img.src=shot.src;img.alt=viewerApp.name+' — '+shot.caption}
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
viewer.addEventListener('close',()=>{viewerApp=null;$('viewerImage').removeAttribute('src')});
function buildLargeIcon(a){
 const figure=el('figure','showcase-icon');
 const img=icon(a);img.classList.add('showcase-icon-image');img.alt=a.name+' uygulama ikonu';
 const full=el('a','showcase-icon-link');full.href=a.icon;full.target='_blank';full.rel='noopener';full.setAttribute('aria-label',a.name+' ikonunu tam boy aç');full.append(img);
 figure.append(full,el('figcaption','showcase-icon-caption','Uygulama ikonu'));
 return figure;
}
function buildGallery(a){
 const gallery=el('section','shot-gallery'),heading=el('div','shot-heading'),words=el('div'),controls=el('div','shot-controls');
 words.append(el('h3','','Ekran görüntüleri'),el('p','muted',a.screenshots.length+' görsel · Kaydırın, dokunarak büyütün'));
 heading.append(words,controls);
 const rail=el('div','shot-rail');rail.setAttribute('aria-label',a.name+' ekran görüntüleri');
 let imgs=[];
 for(const [i,shot] of a.screenshots.entries()){
  const tile=el('button','shot-tile');tile.type='button';tile.setAttribute('aria-label',shot.caption+' — büyük görüntü');
  const img=el('img','shot-preview');img.alt=shot.caption;img.width=240;img.height=534;img.decoding='async';img.loading='lazy';
  tile.append(img,el('span','shot-caption',shot.caption));
  tile.onclick=()=>showScreenshot(a,i);imgs.push([img,shot.src]);rail.append(tile);
 }
 const go=dir=>rail.scrollBy({left:dir*Math.max(140,rail.clientWidth*.75),behavior:'smooth'});
 if(a.screenshots.length>1){for(const [dir,label] of [[-1,'Önceki görseller'],[1,'Sonraki görseller']]){const b=el('button','shot-arrow',dir===-1?'‹':'›');b.type='button';b.setAttribute('aria-label',label);b.onclick=()=>go(dir);controls.append(b)}}
 const layout=el('div','showcase-media');layout.append(buildLargeIcon(a),rail);
 gallery.append(heading,layout);
 getPreviews().then(map=>{if(!gallery.isConnected)return;for(const [img,path] of imgs)img.src=map[path]||path});
 return gallery;
}
function openApp(id){
 const a=apps.find(x=>x.id===id);if(!a)return;selected=id;const u=new URL(location.href);u.searchParams.set('app',id);u.searchParams.delete('view');history.replaceState(null,'',u);const body=$('detailBody');body.replaceChildren();$('detailTitle').textContent=a.name;
 const head=el('div','apphead'),name=el('div');name.append(el('h2','',a.name),el('p','muted',a.category+' · Android'));head.append(name);body.append(head,el('p','showcase-intro',a.desc),el('div','status',a.tag));
 if(a.screenshots?.length)body.append(buildGallery(a));
 else {const artwork=el('section','shot-gallery showcase-only');artwork.append(buildLargeIcon(a));body.append(artwork)}
 const play=el('section','purchase-panel');play.append(el('h3','','Google Play'));
 const pl=playLink(a);
 if(pl){play.append(el('p','muted',a.tag.includes('Kapalı test')?'Kapalı test: yalnızca yetkili Google hesapları erişebilir. Fiyat ve yayın durumu Google Play’de gösterilir.':'Fiyat ve yayın durumu Google Play’de gösterilir.'),openPlay(a));}
 else play.append(el('p','muted','Henüz Google Play mağaza bağlantısı yayınlanmadı.'),disabledButton('Google Play · Yayında değil'));
 const extras=el('div','showcase-test-links');
 for(const [key,,href,label] of a.links)if(['play-join','play-volunteer','play-code'].includes(key))extras.append(link(label,href));
 const site=el('section','purchase-panel');site.append(el('h3','','Cep Platformu · Siteden satın al'));
 if(sellable(a)){const p=products[id];site.append(el('div','price',price(a)),el('p','muted','Sürüm '+p.version+' · '+Math.round(p.sizeBytes/1024/1024*10)/10+' MB · '+p.compatibility),el('p','muted','Kartla güvenli ödeme; işlem doğrulandıktan sonra APK kütüphanenize eklenir.'),btn('Siteden satın al',()=>checkout(a),true))}
 else site.append(el('p','muted',blocked.has(id)?'Özel erişim ve dağıtım izinleri tamamlanmadan satışa açılmaz.':'Kartlı ödeme ve APK teslimatı hazırlığı sürüyor. Şu anda siteden tahsilat yapılamıyor.'),disabledButton(saleLabel(a)));
 body.append(site,play);
 if(extras.children.length)body.append(extras);
 body.append(el('h3','feature-heading','Öne çıkan özellikler'));
 const ul=el('ul','featurelist showcase-features');for(const x of a.features)ul.append(el('li','',x));body.append(ul);
 if(a.featureNote)body.append(el('p','feature-note',a.featureNote));
 if(a.privacy)body.append(link('Uygulama gizliliği',a.privacy));
 if(!$('details').open)$('details').showModal();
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
(async()=>{try{api=await import('./store-api.js');api.listenAuth(u=>{user=u&&!u.isAnonymous?u:null;$('adminNav').hidden=!api.isAdmin(u);if(view==='library')showLibrary()});const [c,p,managed]=await Promise.all([api.settings(),api.products(),api.publicCatalog()]);config=c;products=p;mergeCatalog(managed);renderCategories();$('shopStatus').textContent=apps.some(sellable)?'Satışa açık uygulamalarda ödeme ve indirme hakkı Cep Mağaza hesabınızla yönetilir.':'Google Play üzerinden mevcut uygulamalara ulaşabilirsiniz. Site üzerinden kartlı satış henüz etkin değil.';render();if(selected)openApp(selected);else if(viaDeepLink&&apps.some(a=>a.id===params.get('app'))&&!$('details').open)openApp(params.get('app'))}catch(e){$('shopStatus').textContent='Site üzerinden kartlı satış henüz etkin değil. Google Play bağlantıları kullanılabilir.';if(view==='library')showLibrary()}})();
