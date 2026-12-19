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

let loader;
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
  await loadTurnstile();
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
  const pending=addMessage('Yanıt hazırlanıyor…','bot');
  try{
    const token=await getToken();
    const response=await fetch(siteConfig.supportEndpoint,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message,token}),
      signal:AbortSignal.timeout(90000)
    });
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Bağlantı hatası');
    pending.textContent=data.reply||'Yanıt alınamadı.';
  }catch(e){
    pending.textContent='Şu anda yanıt alınamadı. '+e.message+' Lütfen tekrar deneyin.';
  }finally{
    send.disabled=false;
    messages.scrollTop=messages.scrollHeight;
  }
});
