import {apps,mergeCatalog} from './store-catalog.js';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const btn=(label,fn,primary=false)=>{const n=el('button','btn'+(primary?' primary':''),label);n.type='button';n.onclick=fn;return n};
const link=(label,href,primary=false)=>{const n=el('a','btn'+(primary?' primary':''),label);n.href=href;return n};
const icon=a=>{const i=el('img','appicon');i.src=a.icon;i.alt='';i.loading='lazy';i.onerror=()=>{i.onerror=null;i.src='file_0000000015e082109133315a9b829206.png'};return i};
let api,user=null,config={enabled:false},products={},category='Tümü',favOnly=false,favorites=new Set(),selected=null,view='browse';
try{favorites=new Set(JSON.parse(localStorage.getItem('cep-shop-favorites')||'[]'))}catch{}
const blocked=new Set(['altunkaynak-ailesi','zaman-makinesi']);
const sellable=a=>!blocked.has(a.id)&&!!api?.isSellable(config,products[a.id]);
const price=a=>api.formatMoney(products[a.id].priceCents);
function renderCategories(){const cat=['Tümü',...new Set(apps.map(a=>a.category))];$('categories').replaceChildren();for(const c of cat){const b=el('button','chip'+(c===category?' active':''),c);b.type='button';b.onclick=()=>{category=c;for(const x of $('categories').children)x.classList.toggle('active',x.textContent===c);render()};$('categories').append(b)}}renderCategories();
function toggleFavorite(id,b){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{localStorage.setItem('cep-shop-favorites',JSON.stringify([...favorites]))}catch{}b.setAttribute('aria-pressed',String(favorites.has(id)));b.textContent=favorites.has(id)?'♥':'♡';if(favOnly)render()}
function render(){
 let list=apps.filter(a=>(category==='Tümü'||a.category===category)&&(!favOnly||favorites.has(a.id))&&[a.name,a.desc,a.category,...a.features].join(' ').toLocaleLowerCase('tr').includes($('search').value.trim().toLocaleLowerCase('tr')));
 if($('sort').value==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'tr'));
 if($('sort').value==='sale')list.sort((a,b)=>Number(sellable(b))-Number(sellable(a)));
 $('catalogCount').textContent=list.length+' uygulama';$('catalog').replaceChildren();
 for(const a of list){
  const card=el('article','card'),top=el('div','card-top'),f=el('button','fav',favorites.has(a.id)?'♥':'♡');f.type='button';f.setAttribute('aria-label',a.name+' favori');f.setAttribute('aria-pressed',String(favorites.has(a.id)));f.onclick=()=>toggleFavorite(a.id,f);top.append(icon(a),f);
  card.append(top,el('h3','',a.name),el('p','muted',a.compact),el('div','status'+(sellable(a)?' live':''),sellable(a)?'Doğrudan satışa açık':a.tag));
  if(sellable(a))card.append(el('div','price',price(a)));
  card.append(btn(sellable(a)?'Satın alma seçenekleri':'İncele',()=>openApp(a.id),sellable(a)));$('catalog').append(card);
 }
 if(!list.length)$('catalog').append(el('div','empty','Aramanıza uygun uygulama bulunamadı.'));
}
function message(target,t,error=false){const n=el('div','notice'+(error?' error':''),t);target.append(n);return n}
function openApp(id){
 const a=apps.find(x=>x.id===id);if(!a)return;selected=id;const body=$('detailBody');body.replaceChildren();$('detailTitle').textContent=a.name;
 const head=el('div','apphead'),name=el('div');name.append(el('h2','',a.name),el('p','muted',a.category+' · Android'));head.append(icon(a),name);body.append(head,el('p','',a.desc),el('div','status',sellable(a)?'Doğrudan satışa açık':a.tag),el('h3','','Özellikler'));
 const ul=el('ul','featurelist');for(const x of a.features)ul.append(el('li','',x));body.append(ul);
 const row=el('div','actions');
 if(sellable(a)){const p=products[id];body.append(el('div','price',price(a)),el('p','muted','Sürüm '+p.version+' · '+Math.round(p.sizeBytes/1024/1024*10)/10+' MB · '+p.compatibility));row.append(btn('Satın al',()=>checkout(a),true))}
 else message(body,blocked.has(id)?'Doğrudan satışa açık değil. Özel erişim ve dağıtım izinleri tamamlanmadan satın alınamaz.':'Site üzerinden satış henüz açık değil. Kullanılabilir Google Play ve test bağlantılarını aşağıdan inceleyebilirsiniz.');
 for(const [key,,href,label] of a.links)if(key==='play-buy'||key==='play-join'||key==='play-volunteer')row.append(link(label,href));
 if(a.privacy)row.append(link('Uygulama gizliliği',a.privacy));
 body.append(row);if(!$('details').open)$('details').showModal();
}
function checkout(a){
 if(!sellable(a))return;const body=$('detailBody');body.replaceChildren(el('h2','','Sipariş oluştur'),el('p','',a.name+' · '+price(a)));
 if(!api.isVerified(user)){message(body,'Satın almak için e-posta adresi doğrulanmış bir Cep Platformu hesabı gereklidir.');body.append(link('Giriş yap / Kayıt ol','account.html',true));return}
 const terms=el('p','muted','Sürüm '+config.termsVersion+' · Ödeme iyzico sayfasında tamamlanır; referansın doğrulanmasının ardından kurulum dosyası kütüphanenize eklenir.');body.append(terms,link('Satış koşulları ve ön bilgilendirme','store-policy.html'));
 const check=el('label','check'),input=el('input');input.type='checkbox';check.append(input,document.createTextNode('Ön bilgilendirmeyi ve satış koşullarını okudum. Gösterilen tutarda ödeme yapacağımı anlıyorum.'));
 const form=el('div','form'),go=btn('Sipariş oluştur',async()=>{if(!input.checked)return;go.disabled=true;try{const id=await api.newOrder(a.id,products[a.id].priceCents,config.termsVersion);body.replaceChildren(el('h2','','Sipariş oluşturuldu'),el('p','muted','Sipariş numarası: '+id));message(body,'Ödeme sayfasında belirtilen ürün ve toplamı kontrol edin. Ödemeyi tamamladıktan sonra kütüphanenizden işlem referansını gönderin.');body.append(link('iyzico ödeme sayfasını aç',products[a.id].paymentUrl,true),btn('Kütüphaneme git',()=>{$('details').close();showView('library')}))}catch(e){go.disabled=false;message(body,'Sipariş oluşturulamadı: '+e.message,true)}},true);go.disabled=true;input.onchange=()=>go.disabled=!input.checked;form.append(check,go);body.append(form);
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
   row.append(btn('Ödeme referansı gönder',()=>{const form=el('div','form'),input=el('input');input.placeholder='iyzico işlem referansı';input.maxLength=100;input.setAttribute('aria-label','iyzico işlem referansı');const submit=btn('İncelemeye gönder',async()=>{submit.disabled=true;try{await api.sendReceipt(o.id,input.value.trim());await showLibrary()}catch(e){submit.disabled=false;message(form,e.message,true)}},true);form.append(input,el('p','muted','Kart numarası, banka şifresi veya SMS kodu girmeyin.'),submit);row.replaceChildren(form)}),btn('Siparişi iptal et',async()=>{if(!confirm('Henüz ödeme yapmadıysanız siparişi iptal edin. Ödeme yaptıysanız destek ile iletişim kurun.'))return;try{await api.cancelOrder(o.id);await showLibrary()}catch(e){message(card,e.message,true)}}));
  }else if(o.status==='approved'){const b=btn('APK indir',async()=>{b.disabled=true;b.textContent='Dosya doğrulanıyor…';try{await api.downloadApp(o.appId,o.id);b.textContent='Tekrar indir'}catch(e){message(card,'İndirilemedi: '+e.message,true);b.textContent='Tekrar dene'}finally{b.disabled=false}},true);row.append(b)}
  else if(o.status==='submitted')row.append(el('p','muted','Ödeme panelinden doğrulama bekleniyor.'));
  card.append(row);box.append(card);
 }}catch(e){$('libraryStatus').textContent='Sipariş hizmeti henüz erişilebilir değil. Hesabınızdan çıkmadan daha sonra tekrar deneyin.'}
}
function showView(v){view=v;$('browseView').hidden=v!=='browse';$('libraryView').hidden=v!=='library';$('browseNav').classList.toggle('active',v==='browse');$('libraryNav').classList.toggle('active',v==='library');const u=new URL(location.href);u.searchParams.delete('app');if(v==='library')u.searchParams.set('view','library');else u.searchParams.delete('view');history.replaceState(null,'',u);if(v==='library')showLibrary();window.scrollTo({top:0,behavior:'instant'})}
$('browseNav').onclick=()=>showView('browse');$('libraryNav').onclick=$('heroLibrary').onclick=()=>showView('library');$('refreshLibrary').onclick=showLibrary;$('search').oninput=render;$('sort').onchange=render;$('favorites').onclick=()=>{favOnly=!favOnly;$('favorites').setAttribute('aria-pressed',String(favOnly));$('favorites').classList.toggle('primary',favOnly);render()};$('closeDetail').onclick=()=>$('details').close();$('details').addEventListener('close',()=>selected=null);
const params=new URLSearchParams(location.search);render();if(params.get('view')==='library')showView('library');else if(params.get('app'))openApp(params.get('app'));
(async()=>{try{api=await import('./store-api.js');api.listenAuth(u=>{user=u;$('adminNav').hidden=!api.isAdmin(u);$('accountNav').textContent=u?'Hesabım':'Giriş yap';if(view==='library')showLibrary()});const [c,p,managed]=await Promise.all([api.settings(),api.products(),api.publicCatalog()]);config=c;products=p;mergeCatalog(managed);renderCategories();$('shopStatus').textContent=apps.some(sellable)?'Satışa açık uygulamalarda ödeme ve indirme hakkı Cep Mağaza hesabınızla yönetilir.':'Doğrudan satışlar henüz açılmadı. Uygulamaları ve mevcut Google Play seçeneklerini inceleyebilirsiniz.';render();if(selected)openApp(selected);else if(params.get('app')&&apps.some(a=>a.id===params.get('app'))&&!$('details').open)openApp(params.get('app'))}catch(e){$('shopStatus').textContent='Doğrudan satışlar şu anda açık değil. Katalog ve mevcut Google Play seçenekleri kullanılabilir.';if(view==='library')showLibrary()}})();
