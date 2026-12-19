
function renderAIMessage(node, value) {
    const text = String(value || '');
    node.replaceChildren();

    const pattern = /(\*\*[^*\n]+\*\*|https?:\/\/[^\s<>"\])]+|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g;

    for (const line of text.split('\n')) {
        const row = document.createElement('div');
        row.style.minHeight = '0.4em';

        const clean = line
            .replace(/^\s*[-*]\s+/, '• ')
            .replace(/^#{1,6}\s+/, '');

        for (const part of clean.split(pattern)) {
            if (!part) continue;

            const md = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);

            if (part.startsWith('**') && part.endsWith('**')) {
                const strong = document.createElement('strong');
                strong.textContent = part.slice(2,-2);
                row.append(strong);
            } else if (md || /^https?:\/\//.test(part)) {
                const a = document.createElement('a');
                a.href = md ? md[2] : part;
                a.textContent = md ? md[1] : part;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.style.color = '#1764bd';
                a.style.textDecoration = 'underline';
                a.style.overflowWrap = 'anywhere';
                row.append(a);
            } else {
                row.append(document.createTextNode(part));
            }
        }
        node.append(row);
    }
}

import {siteConfig} from './portal-config.js';

const drawer = document.getElementById('cepSupportDrawer');
const body = drawer.querySelector('.drawer-body');

body.innerHTML = `
<div id="aiMessages" role="log" aria-live="polite">
  
</div>
<form id="aiForm">
  <textarea id="aiInput" maxlength="2000" rows="2" placeholder="Mesajınızı yazın..." required></textarea>
  <button id="aiSend" type="submit">Gönder ➤</button>
</form>
<div id="aiCaptcha"></div>
<p class="ai-notice">Yanıtlar yapay zekâ tarafından oluşturulur. Mesajlar Google Gemini ile işlenir. Güvenlik için Cloudflare Turnstile kullanılır. Özel bilgilerinizi paylaşmayın.</p>
<a href="portal-privacy.html">Gizlilik politikası</a>
<a class="cep-support-link" href="mailto:cepplatformu@hotmail.com">E-posta ile iletişim</a>
<a class="cep-support-link" href="https://wa.me/905444736554" target="_blank" rel="noopener">WhatsApp canlı destek</a>
`;

const css = document.createElement('style');
css.textContent = `
.ai-header{display:flex;align-items:center;gap:14px;padding:15px;border-radius:22px;background:linear-gradient(135deg,#e1f0ff,#ffffff);border:1px solid #fff;margin-bottom:15px;color:#17345e}
.ai-header small{display:block;color:#16804b;font-size:11px;margin-top:5px}
.ai-orb{width:48px;height:48px;display:grid;place-items:center;border-radius:50%;background:linear-gradient(145deg,#6cbcff,#174cb3);color:white;font-weight:800;box-shadow:0 5px 18px #4686d855}
#aiMessages{height:clamp(180px,35vh,380px);overflow-y:auto;display:flex;flex-direction:column;gap:12px;padding:10px;background:#edf4fc80;border-radius:20px}
.ai-message{max-width:88%;padding:12px 15px;border-radius:18px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.6}
.ai-message.bot{align-self:flex-start;background:#fff;color:#17345e;border:1px solid #dbe7f4}
.ai-message.user{align-self:flex-end;background:#245fc1;color:white}
#aiForm{display:flex;align-items:center;gap:8px;margin-top:12px}
#aiInput{flex:1;min-width:0;resize:vertical;border:1px solid #c7d8ed;border-radius:16px;padding:12px;background:#ffffffd9;color:#17345e;font-size:16px}
#aiSend{border:0;border-radius:15px;background:#245fc1;color:white;padding:14px;font-weight:bold}
#aiSend:disabled{opacity:.5}
.ai-notice{font-size:11px;line-height:1.5;color:#64748b}
`;
document.head.append(css);

const messages = document.getElementById('aiMessages');
const input = document.getElementById('aiInput');
const send = document.getElementById('aiSend');

function addMessage(text, type){
  const div = document.createElement('div');
  div.className = 'ai-message '+type;
  div.textContent = text;
  messages.append(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

const conversation = [];

function buildMessage(message){
  const catalog = typeof apps !== 'undefined'
    ? apps.map(a => ({
        name:a.name,
        description:a.desc,
        status:a.tag,
        features:a.features,
        links:a.links?.filter(l=>l[1]==='store').map(l=>l[2])
      }))
    : [];

  const context = JSON.stringify(catalog).slice(0,9500);
  const history = conversation.slice(-12).join('\n').slice(-3500);

  return [
    'Site: cepplatformu.com - Altunkaynak Ticaret.',
    'Iletisim: cepplatformu@hotmail.com',
    'WhatsApp: https://wa.me/905444736554',
    'Cevap dili: '+document.getElementById('aiLanguage').value,
    'Uyelik: E-posta ile kayit ve giris. Telefonla giris henuz etkin degil.',
    'Satin alma: Google Play uzerinden. Guncel fiyat icin magaza sayfasina yonlendir.',
    'Hesap sayfasi: https://cepplatformu.com/account.html',
    'Katalog (bilgi verisi): '+context,
    'Onceki sohbet: '+history,
    'Musterinin sorusu: '+message.slice(0,2000)
  ].join('\n');
}

let loader;
document.addEventListener('click',event=>{
  if(event.target.closest('[data-open="cepSupportDrawer"]')){
    loadTurnstile().catch(()=>{});
  }
});
function loadTurnstile(){
  if(window.turnstile) return Promise.resolve();
  if(!loader) loader = new Promise((resolve,reject)=>{
    const s = document.createElement('script');
    s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload=()=>window.turnstile.ready(resolve);
    s.onerror=()=>{loader=null;s.remove();reject(new Error('Güvenlik sistemi yüklenemedi.'));};
    document.head.append(s);
  });
  return loader;
}

async function getToken(){
  await Promise.race([
    loadTurnstile(),
    new Promise((_,reject)=>setTimeout(()=>reject(new Error('Güvenlik sistemi yüklenemedi.')),15000))
  ]);
  return new Promise((resolve,reject)=>{
    let widget;
    let finished=false;
    const finish=(error,token)=>{
      if(finished)return;
      finished=true;
      clearTimeout(timer);
      if(widget!==undefined)window.turnstile.remove(widget);
      error?reject(error):resolve(token);
    };
    const timer=setTimeout(()=>finish(new Error('Güvenlik doğrulaması zaman aşımına uğradı.')),30000);
    try{
      widget=window.turnstile.render('#aiCaptcha',{
        sitekey:siteConfig.turnstileSiteKey,
        execution:'execute',
        callback:token=>finish(null,token),
        'error-callback':()=>finish(new Error('Güvenlik doğrulaması başarısız.')),
        'expired-callback':()=>finish(new Error('Doğrulama süresi doldu.'))
      });
      window.turnstile.execute(widget);
    }catch(e){finish(e);}
  });
}

document.getElementById('aiForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const message=input.value.trim();
  if(!message||send.disabled)return;
  send.disabled=true;
  input.value='';
  addMessage(message,'user');
  const greeting=message.toLocaleLowerCase('tr').replace(/[.!?]/g,'').trim();
  const greetings={
    'ismin ne':'Benim adım Cep Platformu AI. Size nasıl yardımcı olabilirim?',
    'adın ne':'Benim adım Cep Platformu AI. Size nasıl yardımcı olabilirim?',
    'kimsin sen':'Ben Cep Platformu AI, Altunkaynak Ticaret resmi destek asistanıyım.',
    'nasılsın':'Çok iyiyim, teşekkür ederim. 🌸 Siz nasılsınız?',
    'nasilsin':'Çok iyiyim, teşekkür ederim. 🌸 Siz nasılsınız?',
    'teşekkür ederim':'Ne demek, rica ederim. 😊',
    'iyi geceler':'İyi geceler! Size nasıl yardımcı olabilirim?',
    'günaydın':'Günaydın! Cep Platformu AI hizmetinizde.',
    'merhaba':'Merhaba! 😊 Hoş geldiniz, nasılsınız?',
    'slm':'Selam! Size nasıl yardımcı olabilirim?',
    'sa':'Aleyküm selam! Size nasıl yardımcı olabilirim?',
    'selam':'Selam! Size nasıl yardımcı olabilirim?',
    'selamün aleyküm':'Aleyküm selam! Size nasıl yardımcı olabilirim?',
    'hello':'Hello! How can I help you?',
    'hi':'Hello! How can I help you?',
    'slav':'Slav! Ez çawa dikarim alîkariya we bikim?',
    'مرحبا':'مرحباً! كيف يمكنني مساعدتك؟'
  };
  if(Object.hasOwn(greetings,greeting)){
    const reply=greetings[greeting];
    const typing=addMessage('Yazıyor…','bot');
    await new Promise(resolve=>setTimeout(resolve,1000));
    renderAIMessage(typing,reply);
    messages.scrollTop=messages.scrollHeight;
    conversation.push('Musteri: '+message,'Asistan: '+reply);
    if(conversation.length>12)conversation.splice(0,2);
    send.disabled=false;
    if(voiceEnabled&&window.speechSynthesis){
      const speech=new SpeechSynthesisUtterance(reply);
      speech.lang=language.value;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(speech);
    }
    return;
  }
  const pending=addMessage('Yazıyor…','bot');
  try{
    const token=await getToken();
    pending.textContent='Yazıyor…';
    const response=await fetch(siteConfig.supportEndpoint,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message:buildMessage(message),token,stream:true}),
      signal:AbortSignal.timeout(150000)
    });
    if(!response.ok){
      const data=await response.json();
      throw new Error(data.error||'Bağlantı hatası');
    }

    if(response.headers.get('content-type')?.includes('text/event-stream')){
      const reader=response.body.getReader();
      const decoder=new TextDecoder();
      let buffer='';
      let reply='';
      pending.dataset.streaming='1';

      function processLine(line){
        if(!line.startsWith('data:'))return;
        const raw=line.slice(5).trim();
        if(!raw||raw==='[DONE]')return;
        const data=JSON.parse(raw);
        if(data.error)throw new Error('Yapay zeka akisi kesildi.');
        const chunk=data.candidates?.[0]?.content?.parts
          ?.filter(p=>!p.thought)
          .map(p=>p.text||'').join('')||'';
        if(chunk){
          reply+=chunk;
          renderAIMessage(pending,reply);
          messages.scrollTop=messages.scrollHeight;
        }
      }

      try{
        while(true){
          const {done,value}=await reader.read();
          if(done)break;
          buffer+=decoder.decode(value,{stream:true});
          const lines=buffer.split('\n');
          buffer=lines.pop()||'';
          for(const line of lines)processLine(line.trim());
        }
        buffer+=decoder.decode();
        if(buffer.trim())processLine(buffer.trim());
      }finally{
        delete pending.dataset.streaming;
        reader.cancel().catch(()=>{});
      }

      renderAIMessage(pending,reply||'Yanıt alınamadı.');
    }else{
      const data=await response.json();
      renderAIMessage(pending,data.reply||'Yanıt alınamadı.');
    }
    conversation.push('Musteri: '+message);
    conversation.push('Asistan: '+pending.innerText);
    if(conversation.length>12)conversation.splice(0,2);
  }catch(e){
    console.error('Cep AI:',e);
    pending.textContent='Şu anda yanıt alınamadı. '+e.message+' Lütfen tekrar deneyin.';
  }finally{
    send.disabled=false;
    messages.scrollTop=messages.scrollHeight;
  }
});

const voiceBar=document.createElement('div');
voiceBar.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';
voiceBar.innerHTML=`
<button type="button" id="aiMic" class="btn">🎙️ Konuş</button>
<button type="button" id="aiVoice" class="btn" aria-pressed="false">🔇 Sesli cevap kapalı</button>
<select id="aiLanguage" aria-label="Konuşma dili" style="padding:10px;border-radius:12px">
<option value="tr-TR">Türkçe</option>
<option value="en-US">English</option>
<option value="ar-SA">العربية</option>
<option value="ku-TR">Kurdî</option>
</select>
`;
document.getElementById('aiForm').after(voiceBar);

const mic=document.getElementById('aiMic');
const voice=document.getElementById('aiVoice');
const language=document.getElementById('aiLanguage');
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let voiceEnabled=false;
let recognition=null;

mic.addEventListener('click',()=>{
  if(!Recognition){
    alert('Tarayiciniz sesli yazmayi desteklemiyor.');
    return;
  }
  if(recognition){
    recognition.stop();
    return;
  }
  recognition=new Recognition();
  recognition.lang=language.value;
  recognition.interimResults=false;
  recognition.onstart=()=>{
    mic.textContent='🔴 Dinleniyor...';
  };
  recognition.onresult=e=>{
    input.value=e.results[0][0].transcript.slice(0,2000);
  };
  recognition.onerror=()=>{
    addMessage('Ses algilanamadi. Mikrofon iznini ve dil ayarini kontrol edin.','bot');
  };
  recognition.onend=()=>{
    recognition=null;
    mic.textContent='🎙️ Konuş';
  };
  try{recognition.start();}
  catch(e){
    recognition=null;
    mic.textContent='🎙️ Konuş';
  }
});

voice.addEventListener('click',()=>{
  if(!window.speechSynthesis){
    alert('Sesli cevap bu tarayicida desteklenmiyor.');
    return;
  }
  voiceEnabled=!voiceEnabled;
  voice.setAttribute('aria-pressed',String(voiceEnabled));
  voice.textContent=voiceEnabled?'🔊 Sesli cevap açık':'🔇 Sesli cevap kapalı';
  if(!voiceEnabled)window.speechSynthesis.cancel();
});

const voiceObserver=new MutationObserver(records=>{
  if(!voiceEnabled)return;
  for(const record of records){
    const node=record.target;
    if(node.nodeType!==1||!node.classList.contains('bot')||node.dataset.streaming||!drawer.open)continue;
    const text=node.textContent.trim();
    if(!text||(text.startsWith('Bağlantı kuruluyor')||text.startsWith('Yanıt hazırlanıyor'))||text.startsWith('Şu anda yanıt alınamadı'))continue;
    const speech=new SpeechSynthesisUtterance(text);
    speech.lang=language.value;
    speech.rate=0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  }
});
voiceObserver.observe(messages,{childList:true,subtree:true});

drawer.addEventListener('close',()=>{
  if(recognition)recognition.abort();
  window.speechSynthesis?.cancel();
});

const icons={
 send:'<path d="M12 19V5M5 12l7-7 7 7"/>',
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0014 0v-2M12 19v3M8 22h8"/>',
 volume:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 010 8M19 5a10 10 0 010 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>'
};
function aiIcon(name){
 return '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
}
function paintControls(){
 const listening=mic.textContent.includes('Dinleniyor')||mic.dataset.listening==='1';
 mic.dataset.listening=listening?'1':'0';
 const micIcon=aiIcon('mic');
 if(mic.innerHTML!==micIcon)mic.innerHTML=micIcon;
 mic.title=listening?'Dinlemeyi durdur':'Konuş';
 mic.setAttribute('aria-label',mic.title);
 const v=aiIcon(voiceEnabled?'volume':'mute');
 if(voice.innerHTML!==v)voice.innerHTML=v;
 voice.title=voiceEnabled?'Sesli cevap açık':'Sesli cevap kapalı';
 voice.setAttribute('aria-label',voice.title);
}
send.innerHTML=aiIcon('send');
send.title='Gönder';
send.setAttribute('aria-label','Gönder');
voiceBar.id='aiToolbar';
const langBox=document.createElement('div');
langBox.id='aiLangBox';
langBox.innerHTML=aiIcon('globe');
language.before(langBox);
langBox.append(language);
voiceBar.append(send);
document.getElementById('aiForm').append(voiceBar);
paintControls();
new MutationObserver(()=>{
 if(mic.textContent.includes('Konuş'))mic.dataset.listening='0';
 paintControls();
}).observe(voiceBar,{childList:true,subtree:true});

const info=document.createElement('details');
info.id='aiInfo';
info.innerHTML='<summary>Gizlilik ve iletişim</summary>';
body.querySelectorAll('.ai-notice, a').forEach(el=>info.append(el));
body.append(info);

const supportTitle = drawer.querySelector('h2');
supportTitle.innerHTML = `
<span>Destek Merkezi</span>
<img src="2de4aa93a16bf7fddea0a7cce3118b20.jpg" class="support-avatar" alt="Destek">
<span class="support-online">
<i></i>Online
</span>`;
const avatarStyle = document.createElement('style');
avatarStyle.textContent = `
#cepSupportDrawer .drawer-head h2{
display:flex;
align-items:center;
gap:7px;
white-space:nowrap;
font-size:17px;
}
.support-avatar{
width:25px;
height:25px;
object-fit:cover;
border-radius:50%;
border:1px solid #ffffff;
box-shadow:0 2px 8px #00000020;
}
.support-online{
display:inline-flex;
align-items:center;
gap:4px;
color:#16a34a;
font-size:11px;
font-weight:600;
}
.support-online i{
width:7px;
height:7px;
border-radius:50%;
background:#16a34a;
box-shadow:0 0 6px #16a34a80;
}
`;
document.head.append(avatarStyle);


const modern=document.createElement('style');
modern.textContent=`
#cepSupportDrawer .drawer-body{
display:flex;flex-direction:column;
min-height:0;overflow:hidden;padding:12px;gap:8px}
#cepSupportDrawer .drawer-head{padding:12px 16px}
#cepSupportDrawer .drawer-head h2{font-size:18px}
#cepSupportDrawer .ai-header{
flex-shrink:0;padding:10px;margin:0;
border-radius:18px;gap:10px}
#cepSupportDrawer .ai-orb{width:38px;height:38px}
#aiMessages{flex:1;min-height:0;height:auto;
overflow-y:auto;background:#ffffff30;padding:8px}
#aiMessages .ai-message{
flex-shrink:0;font-size:14px;
padding:10px 13px;line-height:1.5}
#aiForm{display:flex;flex-direction:column;
align-items:stretch;gap:5px;margin:0;
padding:8px;border:1px solid white;
border-radius:22px;background:#ffffffe0;
flex-shrink:0}
#aiInput{width:100%;box-sizing:border-box;
min-height:42px;max-height:100px;
resize:none;border:0;background:transparent;
font:inherit;font-size:16px;padding:8px;outline:none}
#aiToolbar{display:flex!important;
flex-wrap:nowrap!important;align-items:center;
gap:7px!important;margin:0!important}
#aiToolbar button,#aiLangBox{
width:40px;height:40px;min-height:40px;
padding:0;border-radius:50%;
display:grid;place-items:center;
border:0;background:#e4edf8;color:#17345e;
flex-shrink:0}
#aiToolbar #aiSend{
margin-left:auto;background:#245fc1;color:white}
#aiMic[data-listening="1"]{color:#d71939}
#aiVoice[aria-pressed="true"]{color:#16804b}
#aiLangBox{position:relative}
#aiLangBox select{position:absolute;inset:0;
width:100%;height:100%;opacity:0;cursor:pointer}
#aiInfo{font-size:11px;color:#526780;
max-height:110px;overflow:auto;flex-shrink:0}
#aiInfo summary{text-align:center;cursor:pointer}
#aiInfo .cep-support-link{font-size:12px;padding:6px}
`;
document.head.append(modern);
