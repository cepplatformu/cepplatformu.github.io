import {siteConfig} from './portal-config.js';

const drawer = document.getElementById('cepSupportDrawer');
const body = drawer.querySelector('.drawer-body');

body.innerHTML = `
<div class="ai-header">
  <div class="ai-orb">AI</div>
  <div><strong>Cep Platformu AI</strong>
  <small>● Yapay zekâ destek merkezi</small></div>
</div>
<div id="aiMessages" role="log" aria-live="polite">
  <div class="ai-message bot">Merhaba! Altunkaynak Ticaret yapay zekâ destek merkezine hoş geldiniz. Size nasıl yardımcı olabilirim?</div>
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
    'merhaba':'Merhaba! Cep Platformu AI hizmetinizde. Size nasıl yardımcı olabilirim?',
    'selam':'Selam! Size nasıl yardımcı olabilirim?',
    'selamün aleyküm':'Aleyküm selam! Size nasıl yardımcı olabilirim?',
    'hello':'Hello! How can I help you?',
    'hi':'Hello! How can I help you?',
    'slav':'Slav! Ez çawa dikarim alîkariya we bikim?',
    'مرحبا':'مرحباً! كيف يمكنني مساعدتك؟'
  };
  if(Object.hasOwn(greetings,greeting)){
    const reply=greetings[greeting];
    addMessage(reply,'bot');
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
  const pending=addMessage('Bağlantı kuruluyor…','bot');
  try{
    const token=await getToken();
    pending.textContent='Yanıt hazırlanıyor…';
    const response=await fetch(siteConfig.supportEndpoint,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message:buildMessage(message),token,stream:true}),
      signal:AbortSignal.timeout(60000)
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
          pending.textContent=reply;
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

      pending.textContent=reply||'Yanıt alınamadı.';
    }else{
      const data=await response.json();
      pending.textContent=data.reply||'Yanıt alınamadı.';
    }
    conversation.push('Musteri: '+message);
    conversation.push('Asistan: '+pending.textContent);
    if(conversation.length>12)conversation.splice(0,2);
  }catch(e){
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
