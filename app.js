'use strict'
const $=s=>document.querySelector(s), el=s=>document.getElementById(s), main=$('article'),dialog=$('dialog'),pop=$('#hint')
const range=n=>Array.from({length:n},(_,i)=>i),shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const icon=n=>'<i data-lucide="'+n+'"></i>',ico=(n,f,title,c='')=>'<button class="icon '+c+'" title="'+title+'" aria-label="'+title+'" onclick="'+f+'">'+icon(n)+'</button>',btn=(name,f,c='outline',n='')=>'<button class="btn '+c+'" onclick="'+f+'">'+(n?icon(n):'')+name+'</button>',icons=()=>window.lucide?.createIcons(),pad=n=>String(n).padStart(2,'0')
const classic=new URLSearchParams(location.search).get('course')==='classic'
const binName=k=>(classic?'./audio-':'./us27-')+k+'.bin'
const names=['Уроки','Повторение','Практика','Прогресс'],stages=['Словарь','Слова','EN → RU','RU → EN','Слушать','Говорить','Тест'],key=classic?'everyday500.v1':'everyday500.us26.v1'
let L,D,P,M,gloss={},words={},page=0,stage=0,session=null,ti,tip,delayed,autoTimer,matchLeft,settingsDefault={speed:1,pause:3,repeats:3,delay:0,auto:false,dark:false,english:false,russian:false,voice:'Heart',textV:1}
let s={lesson:0,pos:{},stats:{},fav:{},tests:{},best:{},practice:{},prefs:{...settingsDefault}}
try{Object.assign(s,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
if(s.prefs.textV!==1){s.prefs.english=false;s.prefs.russian=false;s.prefs.textV=1}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{toast('Память недоступна. Сохраните копию в настройках.')}},lesson=()=>range(25).map(i=>25*s.lesson+i),current=()=>s.lesson*25+(s.pos[s.lesson]||0),part=()=>Math.floor((s.pos[s.lesson]||0)/5),partIds=()=>lesson().slice(part()*5,part()*5+5),actual=i=>D[i][0],label=i=>D[i][1].split(' · ').at(-1),term=i=>actual(i)+(D[i][1].includes(' · ')?' '+D[i][1].split(' · ')[0]:''),stat=i=>s.stats[i]||{level:0,due:0,score:[0,0,0,0],tries:[0,0,0,0]},due=()=>range(500).filter(i=>stat(i).due&&stat(i).due<=Date.now()),seen=i=>stat(i).level>0,count=a=>a.filter(seen).length
function record(i,good,skill=-1){
 let t=stat(i); if(skill>=0){t.tries[skill]++;if(good)t.score[skill]++}
 if(!good||!t.level||t.due<=Date.now()){t.level=good?Math.min(8,t.level+1):0;t.due=Date.now()+[10,10,1440,4320,10080,20160,43200,86400,172800][t.level]*60000}
 s.stats[i]=t;save()
}
function toast(t){clearTimeout(ti);el('toast').hidden=false;el('toast').textContent=t;ti=setTimeout(()=>el('toast').hidden=true,3500)}
function modal(title,body){quiet();pop.hidden=true;dialog.innerHTML='<div class="row"><h2>'+title+'</h2>'+ico('x','dialog.close()','Закрыть')+'</div>'+body;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;icons()}
async function downloadSound(b){
 if(!navigator.serviceWorker||!window.caches){b.textContent='Кеш браузера недоступен';return}
 b.disabled=true
 try{
 const ready=await Promise.race([navigator.serviceWorker.ready,new Promise(res=>setTimeout(()=>res(false),5000))])
 if(!ready)throw Error()
 const cache=await caches.open('everyday500-audio:'+ready.scope)
 const n=Math.max(...Object.values(M).map(v=>v[0]))+1
 for(let k=0;k<n;k++){
 b.textContent='Аудио · '+(k+1)+' из '+n
 let u=binName(k)
 if(!(await cache.match(u))){let r=await fetch(u);if(!r.ok||r.redirected)throw Error();await cache.put(u,r)}
 }
 b.textContent='Все записи сохранены'
 }catch{b.textContent='Не удалось сохранить. Повторить';b.disabled=false}
}
function eraseLocal(){
 if(!confirm('Удалить прогресс, избранное и настройки курса в этом браузере?'))return
 try{localStorage.removeItem(key);location.reload()}catch{toast('Не удалось очистить данные')}
}
function settings(){quiet();
 const option=(title,k,v,unit='')=>'<label>'+title+'<select onchange="pref(\''+k+'\',this.value)">'+v.map(x=>'<option value="'+x+'" '+(s.prefs[k]==x?'selected':'')+'>'+((k=='delay'&&x==-1)?'До нажатия':(k=='repeats'&&!x)?'Без конца':x+unit)+'</option>').join('')+'</select></label>'
 const check=(title,k)=>'<label>'+title+'<input type="checkbox" onchange="pref(\''+k+'\',this.checked)" '+(s.prefs[k]?'checked':'')+'></label>'
 modal('Настройки','<div class="notice"><b>'+(classic?'Первый курс':'Разговорный США · 500')+'</b><p>У каждого курса свой прогресс.</p><a href="'+(classic?'./':'./?course=classic')+'">'+(classic?'Открыть новый курс':'Открыть первый курс')+'</a></div><div class="actions space">'+btn('Установить приложение','installApp()','soft','download')+btn('О приложении','aboutCourse()','outline')+'</div>'+option('Скорость','speed',[.5,.6,.7,.8,.9,1,1.1,1.25],'×')+option('Повторений','repeats',[1,2,3,5,10,0])+option('Пауза','pause',range(10).map(n=>n+1),' с')+option('Скрывать блоки RU → EN','delay',[0,3,5,10,-1],' с')+check('Озвучивать новые карточки','auto')+check('Тёмная тема','dark')+check('Сразу показывать английский текст примеров','english')+check('Сразу показывать перевод примеров','russian')+'<p class="notice muted">Озвучка США — Kokoro Heart. Русские буквы передают звучание приблизительно. Удерживать микрофон не нужно. Кнопка «Сказать» завершает попытку при повторном нажатии.</p><h3>Проверка речи</h3><p>'+(useBrowser?'Браузер может отправлять голос сервису распознавания.':'Только на устройстве. Голос не отправляется.')+'</p>'+btn(useBrowser?'Отключить внешний сервис':'Распознавание через браузер','speechChoice()','soft')+'<div class="space">'+btn('Сохранить аудио офлайн','downloadSound(this)','soft','headphones')+'</div><h3>Прогресс на этом устройстве</h3><p class="muted">Сохраняется автоматически в этом браузере. Для переноса скачайте копию на старом адресе и загрузите её здесь.</p><div class="actions space">'+btn('Сохранить копию','backup()','soft','download')+btn('Загрузить копию','el(\'source\').click()','outline','upload')+'</div><input hidden type=file accept=".json" id="source" onchange="restore(this.files[0])"><div class="space">'+btn('Удалить мой прогресс','eraseLocal()','outline')+'</div><small>Словарь произношения CMUdict · <a href="./CMU-LICENSE.txt" target="_blank">Лицензия</a></small>')
}
function pref(k,v){s.prefs[k]=typeof v=='boolean'||k=='voice'?v:+v;save();document.body.classList.toggle('dark',s.prefs.dark);if(page==2||stage==4){quiet();render()}}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({course:key,progress:s})],{type:'application/json'}));a.download=classic?'Everyday500.json':'Everyday500-US26.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function validBackup(v){
 let int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
 return v&&Object.keys(v).every(k=>['lesson','pos','stats','fav','tests','best','practice','prefs','missed'].includes(k))&&
 Object.entries(v.prefs).every(([k,x])=>Object.hasOwn(settingsDefault,k)&&typeof x===typeof settingsDefault[k]&&(typeof x!=='string'||['Heart','Системный США'].includes(x)))&&
 Object.values(v.stats).every(t=>int(t.level,8)&&Number.isFinite(t.due)&&[t.score,t.tries].every(a=>a.length===4&&a.every(x=>int(x,1e9))))&&
 Object.values(v.best).every(n=>int(n,100))&&(!v.missed||v.missed.every(i=>int(i,499)))&&
 Object.entries(v.tests).every(([k,z])=>/^(f|l[0-9]{1,2}|m[0-9]{3})$/.test(k)&&k===z.k&&int(z.idx,z.q.length)&&int(z.hits,z.q.length)&&z.miss.every(i=>int(i,499))&&z.q.every(([i,m,j])=>int(i,499)&&[1,2,3,5,7,8].includes(m)&&int(j,4)))
}
async function restore(f){if(!f)return;try{let t=await f.text(),v=JSON.parse(t);if(v.course!==undefined){if(v.course!==key)return alert('Откройте в настройках курс, из которого сделана эта копия.');v=v.progress}else if(!classic)return alert('Эта копия из первого курса. Откройте его в настройках.');if(!validBackup(v)||t.length>3000000||/[<>&]/.test(t)||!Number.isInteger(v.lesson)||!L[v.lesson]||!v.stats||!v.prefs||!v.tests||!v.pos||!v.fav||!v.best||!v.practice||!Object.values(v.tests).every(z=>Array.isArray(z.q)&&z.q.every(([i,m,j])=>D[i]?.[2][j]&&Number.isInteger(m)))||!Object.values(v.pos).every(n=>Number.isInteger(n)&&n>=0&&n<25))throw Error()
 if(confirm('Заменить текущий прогресс данными из копии?')){s=v;save();location.reload()}}catch{alert('Не удалось прочитать копию Everyday English 500.')}}
let audio=new Audio(),stamp=0,pending,rec,cache=new Map(),playEl
function loadSound(k){
 if(!cache.has(k)){
  if(cache.size>=4)cache.delete(cache.keys().next().value)
  const loading=fetch(binName(k)).then(x=>{if(!x.ok||x.redirected)throw Error();return x.arrayBuffer()}).catch(e=>{if(cache.get(k)===loading)cache.delete(k);throw e})
  cache.set(k,loading)
 }
 return cache.get(k)
}
function quiet(){el("heard")?.stopVoice?.();stamp++;clearTimeout(pending);audio.pause();audio.onended=null;audio.onerror=null;if(playEl){playEl.classList.remove('playing');playEl.setAttribute('aria-pressed','false');playEl=null}if(el('pause'))el('pause').hidden=true;if(rec){let old=rec;rec=null;old.onend=old.onerror=old.onresult=null;try{old.abort()}catch{};if(el('heard'))el('heard').textContent=''}document.querySelectorAll('.listening').forEach(b=>{b.classList.remove('listening');b.setAttribute('aria-pressed','false');if(!b.classList.contains('micOnly'))b.lastChild.textContent='Сказать'})}
async function say(t,button,rate=s.prefs.speed,n=1,done=null){
 if(button?.classList.contains('playing')){quiet();return}
 quiet();let id=stamp;playEl=button;button?.classList.add('playing');button?.setAttribute('aria-pressed','true');if(el('pause'))el('pause').hidden=false
 function finish(){
  if(id!==stamp)return
  if(n===1&&!done){quiet();return}
  pending=setTimeout(()=>{
   if(id!==stamp)return
   if(n===1){done();return}
   if(n>1)n--
   audio.currentTime=0
   audio.play().catch(system)
  },1000*s.prefs.pause)
 }
 function system(){if(id===stamp){quiet();toast('Запись недоступна. Проверьте файлы курса.')}}
 if(!M[t]&&M[t.toLowerCase()])t=t.toLowerCase();if(!M[t])return system()
 try{
 let [k,start,len]=M[t]
 let buf=await loadSound(k);if(id!=stamp)return
 if(audio.src)URL.revokeObjectURL(audio.src)
 audio.src=URL.createObjectURL(new Blob([buf.slice(start,start+len)],{type:'audio/mpeg'}));audio.playbackRate=rate;audio.onended=finish;audio.onerror=system;await audio.play()
 }catch{system()}
}
const glued={im:"i'm",dont:"don't",cant:"can't",wont:"won't",didnt:"didn't",isnt:"isn't",doesnt:"doesn't",wasnt:"wasn't",werent:"weren't",arent:"aren't",wouldnt:"wouldn't",couldnt:"couldn't",shouldnt:"shouldn't",havent:"haven't",hasnt:"hasn't",youre:"you're",theyre:"they're",ive:"i've",youve:"you've",weve:"we've",theyve:"they've",youd:"you'd",itd:"it'd",shouldve:"should've",wouldve:"would've",couldve:"could've",youll:"you'll",thatll:"that'll",itll:"it'll",thats:"that's",whats:"what's",theres:"there's",heres:"here's",hows:"how's",wheres:"where's",whos:"who's",lets:"let's",hes:"he's",shes:"she's"}
function norm(t){return t.toLowerCase().replaceAll('’',"'").replace(/[^a-z' ]/g,' ').replace(/[a-z']+/g,w=>glued[w]||w)
 .replace(/\bcan't\b/g,'cannot').replace(/\bwon't\b/g,'will not').replace(/\blet's\b/g,'let us')
 .replace(/\b(i|you|we|they|he|she|it|that|there|what|where|how|when|who|here)'s\b/g,'$1 is')
 .replace(/n't\b/g,' not').replace(/'re\b/g,' are').replace(/'m\b/g,' am').replace(/'ve\b/g,' have').replace(/'ll\b/g,' will').replace(/'d\b/g,' would')
 .replace(/([a-z])'s\b/g,'$1s').replace(/'/g,'').trim().replace(/ +/g,' ')}
const consentKey='ee500.browserSpeech.v1'
let useBrowser=false
try{useBrowser=localStorage.getItem(consentKey)==='yes'}catch{}
function speechChoice(next){
 if(useBrowser){
  useBrowser=false;try{localStorage.removeItem(consentKey)}catch{}
  settings();return
 }
 modal('Распознавание через браузер','<p class="space">Когда вы нажимаете «Сказать», браузер может передавать голос внешнему сервису, например Google, для распознавания. Сервис обрабатывает аудио по своим правилам. Может потребоваться интернет.</p><p>Приложение не сохраняет речь и текст ответа на сервере. Выбор запоминается в этом браузере. Отключить можно в настройках курса.</p><div class="stack space"><button class="btn primary" id="allowSpeech">Согласен, включить</button><button class="btn outline" onclick="dialog.close()">Оставить на устройстве</button></div>')
 el('allowSpeech').onclick=()=>{
  useBrowser=true;try{localStorage.setItem(consentKey,'yes')}catch{}
  dialog.close();if(next)next();else settings()
 }
}
const lightWords=new Set('a an the to in on of at for is are am and'.split(' '))
const sameSound={two:'to',too:'to',four:'for',their:'there',hear:'here',right:'write',buy:'by',bye:'by',see:'sea',no:'know',meet:'meat',week:'weak',new:'knew',ok:'okay'}
function gradeSpeech(text,answers){
 const tokens=x=>norm(x).replace(/\bcan not\b/g,'cannot').split(' ').filter(Boolean)
 const goal=tokens(text),weights=goal.map(w=>lightWords.has(w)?.5:1),total=weights.reduce((x,y)=>x+y,0)
 let best
 for(const answer of answers){
  const words=tokens(answer).slice(0,80),n=words.length
  const grid=Array.from({length:goal.length+1},()=>Array(n+1).fill(0))
  const match=(x,y)=>x===y?2:(sameSound[x]||x)===(sameSound[y]||y)?1:0
  for(let i=1;i<=goal.length;i++)for(let j=1;j<=n;j++){
   const m=match(goal[i-1],words[j-1])
   grid[i][j]=Math.max(grid[i-1][j],grid[i][j-1],grid[i-1][j-1]+(m?weights[i-1]:0))
  }
  let marks=goal.map(()=>0),i=goal.length,j=n
  while(i&&j){
   if(grid[i][j]===grid[i][j-1])j--
   else if(grid[i][j]===grid[i-1][j])i--
   else marks[i-1]=match(goal[--i],words[--j])
  }
  const score=grid[goal.length][n]/(total||1),exact=marks.every(m=>m===2)&&goal.length===n
  const pass=score>=.85&&goal.every((w,k)=>marks[k]||!['not','never','cannot','no'].includes(w))&&['not','never','cannot','no'].every(w=>!words.includes(w)||goal.includes(w))
  const rank=Number(pass)*2+score+Number(exact)*.1
  if(!best||rank>best.rank)best={goal,marks,answer,score,pass,exact,rank}
 }
 return best
}
function beginSpeech(z,text,b,cb,o,show,action,fallback,mark,denied){
 let idle,limit,grace,restart,answers=[],stopping=false,prior=[],currentParts=[],last=Date.now(),restarts=0,started=false
 const combine=(a,b)=>{
  const out=a.slice()
  for(const next of b){
   if(!next.length)continue
   const old=out.at(-1),same=old&&norm(old[0])===norm(next[0])
   const doubled=norm(next[0]+' '+next[0])
   if(same&&!(' '+norm(text)+' ').includes(' '+doubled+' ')){out[out.length-1]=[...new Set([...old,...next])].slice(0,5);continue}
   if(old&&norm(next[0]).startsWith(norm(old[0])+' ')&&!norm(text).includes(doubled))out.pop()
   out.push(next)
  }
  return out
 }
 const reset=()=>{clearTimeout(idle);clearTimeout(limit);clearTimeout(grace);clearTimeout(restart)}
 const job={button:b,abort(){reset();z.abort()},finish(){
  if(rec!==job||stopping)return
  stopping=true;reset();show('Проверяю…')
  grace=setTimeout(complete,1200)
  try{z.stop()}catch{complete()}
 }}
 function complete(){
  if(rec!==job)return
  quiet()
  if(!answers.length){fallback('Не расслышал. Нажмите «Сказать» ещё раз.');return}
  const {goal,marks,answer,pass,exact}=gradeSpeech(text,answers)
  show(exact?'Отлично!':pass?'Засчитано. Сравните с образцом.':'Попробуйте ещё раз. Распознавание может ошибаться.')
  const line=document.createElement('p');line.textContent='Услышал: '+answer;o.append(line)
  if(!exact)goal.forEach((w,i)=>{
   const item=document.createElement('span');item.className=['bad','near','good'][marks[i]]
   item.textContent=w+' ';o.append(item)
  })
  o.append(document.createElement('br'))
  action('Образец',a=>say(text,a));action('Ещё раз',()=>hear(text,b,cb))
  cb?.(pass)
 }
 rec=job;z.lang='en-US';z.continuous=true;z.interimResults=true;z.maxAlternatives=5
 mark('Готово');show('Включаю микрофон…')
 limit=setTimeout(job.finish,18000)
 z.onaudiostart=()=>{if(rec===job&&!stopping&&!started){started=true;last=Date.now();show('Говорите! Пауза 2 секунды или повторное нажатие завершит попытку.');navigator.vibrate?.(45)}}
 z.onresult=e=>{
  if(rec!==job)return
  const incoming=Array.from(e.results,r=>Array.from(r,x=>x.transcript.trim()).filter(Boolean).slice(0,5)).filter(a=>a.length)
  if(!incoming.length)return
  currentParts=incoming
  const parts=combine(prior,currentParts)
  last=Date.now()
  const base=parts.map(a=>a[0]);answers=[base.join(' ')]
  parts.forEach((a,i)=>a.slice(1).forEach(t=>{if(answers.length<12){const v=base.slice();v[i]=t;answers.push(v.join(' '))}}))
  if(!stopping){o.textContent='Слышу: '+answers[0];clearTimeout(idle);idle=setTimeout(job.finish,2000)}
 }
 z.onend=()=>{
  if(rec!==job)return
  if(stopping||!started||Date.now()-last>=2000||restarts>=5)return complete()
  prior=combine(prior,currentParts);currentParts=[]
  clearTimeout(restart);restart=setTimeout(()=>{
   if(rec!==job||stopping)return
   if(Date.now()-last>=2000)return complete()
   restarts++
   try{z.start()}catch{complete()}
  },120)
 }
 z.onerror=e=>{
  if(rec!==job)return
  if(answers.length&&(stopping||e.error==='no-speech')){complete();return}
  quiet()
  fallback(({'not-allowed':denied,'service-not-allowed':denied,network:'Нет ответа от сервиса распознавания. Проверьте интернет.','no-speech':'Не слышно речи. Повторите попытку.'})[e.error]||'Не удалось распознать речь. Попробуйте ещё раз.')
 }
 try{z.start()}catch{quiet();fallback('Распознавание не запустилось.')}
}

let discardVoice=()=>{}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&rec)quiet()})
window.addEventListener('pagehide',()=>{quiet();discardVoice()})
async function hear(text,b,cb,manual=false){
 if(rec&&rec.button===b){if(rec.finish)rec.finish();else quiet();return}
 quiet();discardVoice()
 if(cb)el('model').replaceChildren()
 const id=stamp,R=window.SpeechRecognition||window.webkitSpeechRecognition,o=el('heard')
 const active=()=>id===stamp&&o.isConnected&&b.isConnected
 const show=t=>{o.textContent=t;o.scrollIntoView({block:'nearest'})}
 function action(label,fn){
  const a=document.createElement('button');a.type='button';a.className='btn soft';a.textContent=label;a.onclick=()=>fn(a)
  a.style.margin='6px 5px 0 0';o.append(a)
 }
 const denied='Разрешите микрофон в настройках сайта и в разрешениях Chrome на телефоне. Затем нажмите «Сказать».'
 function fallback(msg){
  show(msg)
  if(R&&!useBrowser)action('Проверить через браузер',()=>speechChoice(()=>hear(text,b,cb)))
  action('Записать себя',()=>hear(text,b,cb,true))
  if(cb)revealPhrase()
 }
 function mark(label){b.classList.add('listening');b.setAttribute('aria-pressed','true');if(!b.classList.contains('micOnly'))b.lastChild.textContent=label}
 async function record(){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return show('Запись недоступна. Откройте сайт напрямую в Chrome.')
  show('Разрешите микрофон. Запись останется на устройстве.')
  let stream,m,timer,parts=[]
  const release=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop())}
  const job={button:b,abort(){if(m){m.onstop=m.onerror=null;if(m.state==='recording')m.stop()}release()}}
  rec=job;mark('Готово')
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!active()||rec!==job){release();return}
   m=new MediaRecorder(stream)
   m.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   m.onerror=()=>{if(rec===job){quiet();show('Не удалось записать голос. Попробуйте ещё раз.')}}
   m.onstop=()=>{
    release();if(!active()||rec!==job)return
    rec=null;quiet()
    if(!parts.length)return show('Запись пустая. Попробуйте ещё раз.')
    const url=URL.createObjectURL(new Blob(parts,{type:m.mimeType||parts[0].type}))
    show('Самопроверка. Сравните запись с образцом.')
    const player=new Audio(url)
    action('Мой голос',a=>{
     const stop=a===playEl;quiet();if(stop)return
     playEl=a;a.classList.add('playing');a.setAttribute('aria-pressed','true')
     const run=stamp;player.currentTime=0;player.onended=()=>{if(run===stamp)quiet()}
     player.play().catch(()=>{if(run===stamp){quiet();toast('Не удалось воспроизвести запись.')}})
    })
    action('Образец',a=>say(text,a))
    action('Удалить запись',()=>{quiet();discardVoice();o.replaceChildren()})
    discardVoice=()=>{player.pause();player.removeAttribute('src');o.stopVoice=null;URL.revokeObjectURL(url);discardVoice=()=>{}}
    o.stopVoice=()=>player.pause()
    if(cb)revealPhrase()
   }
   m.start()
   job.finish=()=>{if(rec===job&&m.state==='recording'){m.stop();release()}}
   timer=setTimeout(job.finish,10000)
   mark('Готово');show('Говорите. Идёт запись для самопроверки до 10 секунд. ')
   action('Завершить запись',job.finish)
  }catch(e){release();if(active()){quiet();show(e.name==='NotAllowedError'?denied:'Микрофон недоступен. Закройте другие приложения, использующие микрофон.')}}
 }
 if(manual||!R)return record()
 const run=z=>beginSpeech(z,text,b,cb,o,show,action,fallback,mark,denied)
 if(useBrowser){try{return run(new R())}catch{quiet();return fallback('Микрофон не запустился.')}}
 if(!('processLocally' in R.prototype))return fallback('Проверка на устройстве недоступна. Выберите способ тренировки.')
 const opts={langs:['en-US'],processLocally:true}
 if(R.available){
  rec={button:b,abort(){}};mark('Готово')
  show('Проверяю поддержку английского на устройстве…')
  let status
  try{status=await R.available(opts)}catch{status='unavailable'}
  if(!active())return
  rec=null;b.classList.remove('listening');b.setAttribute('aria-pressed','false');if(!b.classList.contains('micOnly'))b.lastChild.textContent='Сказать'
  if(status!=='available'){
   if(status==='downloadable'&&R.install){
    show('Для автоматической проверки нужен английский языковой пакет Chrome.')
    action('Скачать английский (США)',async()=>{
     show('Загрузка языкового пакета…')
     let ok=false;try{ok=await R.install(opts)}catch{}
     if(active())ok?show('Готово. Нажмите «Сказать».'):fallback('Не удалось установить пакет.')
    })
    action('Проверить через браузер',()=>speechChoice(()=>hear(text,b,cb)));action('Записать себя',()=>hear(text,b,cb,true));return
   }
   if(status==='downloading')return fallback('Пакет загружается. Повторите попытку позже.')
   return fallback("Локальная проверка недоступна.")
  }
 }
 let z
 try{z=new R();z.processLocally=true;if(z.processLocally!==true)return record()}catch{return record()}
 return run(z)
}
const ref=(i,j=-1)=>j<0?actual(i):D[i][2][j][0]
function listen(i,j=-1,c=''){return ico('volume-2','say(ref('+i+','+j+'),this)','Прослушать',c)}
function sentence(t,i){
 if(!classic){
  const phrase=actual(i).toLowerCase(),from=t.toLowerCase().indexOf(phrase)
  return '<span class="sentence">'+t.replace(/[A-Za-z]+(?:'[a-zA-Z]+)*/g,(x,pos)=>'<button class="token '+(from>=0&&pos>=from&&pos<from+phrase.length?'target':'')+'" onclick="hint(this)">'+x+'</button>')+'</span>'
 }
 return '<span class="sentence">'+t.replace(/[A-Za-z']+/g,x=>'<button class="token '+(term(i).toLowerCase().split(' ').includes(x.toLowerCase().split("'")[0])?'target':'')+'" onclick="hint(this)">'+x+'</button>')+'</span>'}
function soundNote(p){
 let tags=[]
 if(p.includes('θ')||p.includes('ð'))tags.push('Для th слегка высуньте кончик языка между зубами. '+(p.includes('θ')?'Звук /θ/ глухой.':'Звук /ð/ звонкий.'))
 if(p.includes('w'))tags.push('Для /w/ округлите губы, не касаясь зубов.')
 if(p.includes('ŋ'))tags.push('Для /ŋ/ произнесите носовой звук без отдельного «г».')
 if(p.includes('æ'))tags.push('Для /æ/ откройте рот шире, чем для русского «э».')
 return tags.length?'<p class="muted tip">'+tags.join(' ')+'</p>':''
}
let selectedHint
function hint(b){
 if(!pop.hidden&&selectedHint===b){pop.hidden=true;quiet();return}
 selectedHint=b
 let x=b.textContent.toLowerCase(),p=P[x],i=words[x];pop.innerHTML='<div class="row"><h2>'+x+'</h2>'+ico('volume-2','say(this.parentNode.firstChild.textContent,this)','Слушать','soft')+'</div><div class="phon">'+(p?p[0]+' <span class="ipa">/'+p[1]+'/</span>':'')+'</div>'+(i!=null?'<p>'+term(i)+' · '+label(i)+'</p>':(gloss[x]||''))+(p?soundNote(p[1]):'');pop.hidden=false;icons()
 let a=b.getBoundingClientRect();pop.style.left=Math.max(8,Math.min(a.left,innerWidth-pop.offsetWidth-10))+'px';pop.style.top=(a.top>pop.offsetHeight+6?a.top-pop.offsetHeight-5:Math.min(innerHeight-pop.offsetHeight-8,a.bottom+5))+'px'
}
document.addEventListener('click',e=>{if(!e.target.closest('.token,.big,#hint'))pop.hidden=true})
window.addEventListener('scroll',()=>pop.hidden=true)
function sidebar(){let n=count(range(500));return '<div class="sidehead"><div class="row"><h2>Мой курс</h2>'+ico('search','searchWords()','Найти слово')+'</div><div class="row muted"><span>Изучено слов</span><b>'+n+' / 500</b></div>'+bar(n/5)+'</div><div class="list">'+L.map((l,i)=>'<button class="'+(i==s.lesson?'active':'')+'" onclick="choose('+i+')"><span class="num">'+pad(i+1)+'</span>'+l+((s.best['l'+i]||0)>=85?icon('circle-check'):'')+'</button>').join('')+'<button onclick="go(3)">'+icon('trophy')+'Итоговый тест</button></div>'}
function bar(p){return '<div class="bar"><i style="width:'+p+'%"></i></div>'}
function choose(i){s.lesson=i;save();go(0)}
function jump(i){s.pos[Math.floor(i/25)]=i%25;choose(Math.floor(i/25))}
function go(n,m=0){quiet();sj=0;clearTimeout(delayed);dialog.close();page=n;stage=m;session=null;pop.hidden=true;render();window.scrollTo(0,0)}
function picker(){modal('Уроки',sidebar());dialog.querySelector('.active').scrollIntoView({block:'nearest'})}
function searchWords(a=range(500),title='Все слова'){
 modal(title,'<input class="search" autocomplete="off" spellcheck="false" autocorrect="off" placeholder="Слово или перевод" aria-label="Поиск"><div id="results"></div>')
 function fill(){let q=dialog.querySelector('input').value.toLowerCase();el('results').innerHTML=a.filter(i=>(term(i)+' '+label(i)).toLowerCase().includes(q)).map(i=>'<button class="tile" onclick="jump('+i+')">'+term(i)+'<small>'+label(i)+'</small></button>').join('')||'Ничего не найдено'}
 dialog.querySelector('input').oninput=fill;fill()
}
function render(){discardVoice()
 if(page===0&&!navigator.connection?.saveData){const item=M[actual(current())];if(item)loadSound(item[0]).catch(()=>{})}
 
 document.body.classList.toggle('dark',s.prefs.dark)
 $('nav').innerHTML=names.map((n,i)=>'<button class="'+(page==i?'on':'')+'" onclick="go('+i+')">'+icon(['book-open','refresh-cw','mic','chart-no-axes-column'][i])+n+'</button>').join('')
 $('aside').innerHTML=sidebar();$('aside .list').scrollTop=Math.max(0,s.lesson-3)*59
 let header='<div class="banner"><div class="row"><button class="eyebrow" onclick="picker()">Урок '+pad(s.lesson+1)+' из 20 '+icon('chevron-down')+'</button></div><h1>'+L[s.lesson]+'</h1><span>Часть '+(part()+1)+' из 5 · слова '+(part()*5+1)+'–'+(part()*5+5)+'</span></div>'
 let parts='<div class="parts">'+range(5).map(p=>'<button class="'+(p==part()?'on':'')+'" onclick="setPart('+p+')">'+(p*5+1)+'–'+(p*5+5)+'</button>').join('')+'</div>',tabs='<div class="tabs">'+stages.map((x,i)=>'<button class="'+(i==stage?'on':'')+'" onclick="go(0,'+i+')">'+(i==0?icon('book-open'):i==4?icon('headphones'):i==5?icon('mic'):i==6?icon('list-checks'):'')+x+'</button>').join('')+'</div>'
 main.innerHTML=(page==0?header+parts+tabs:(page==2?parts:''))+'<div id="content"></div>'
 if(session)exercise();else if(page==1)review();else if(page==2)shadow();else if(page==3)progress();else if(!stage)card();else if(stage==6)examIntro('l'+s.lesson);else if(stage==4)shadow();else start(partIds(),stage)
 icons();let tab=$('.tabs .on');if(tab)tab.parentNode.scrollLeft=tab.offsetLeft-tab.parentNode.offsetLeft-50
}
function output(html){quiet();discardVoice();el('content').innerHTML='<section class="panel">'+html+'</section>';icons()}
function exText(html,cls=''){return s.prefs.english&&s.prefs.russian&&!cls?'<div>'+html+'</div>':'<div class="exText '+cls+'"><button class="reveal" onclick="revealText(this)">'+icon('eye')+'Показать текст</button><div hidden>'+html+'</div></div>'}
function revealText(b){const t=b.nextElementSibling,open=t.hidden;t.hidden=!open;b.innerHTML=icon(open?'eye-off':'eye')+(open?'Скрыть':'Показать текст');icons()}
function loopPhrase(i,j,b){
 if(b.classList.contains('playing'))return quiet()
 say(ref(i,j),b,s.prefs.speed,s.prefs.repeats)
}
function card(){
 let i=current(),[w,r,e]=D[i],p=P[w.toLowerCase()]||['','']
 const note=classic?'':({'lethally':'В описаниях смертельной опасности. В обычном разговоре чаще говорят deadly или dangerously.','pretty definitely':'Почти наверняка. В обычной речи часто проще сказать I’m pretty sure.','frivolous':'Чуть формальнее, чем silly. Часто о жалобах и необязательных тратах.','prevail':'Более формальное слово. Для обычного разговора запомни фразу Common sense will prevail.','inquisitive':'Часто звучит одобрительно. Nosy — неодобрительно, когда лезут в чужие дела.','bummed':'Неформальное слово для разговора со знакомыми.','my go-to':'Дефис пишется перед существительным. Например, my go-to place.','facial expression':'В разговоре также часто говорят the look on his face.','however':'В разговоре для противопоставления часто хватает but.'})[w]||''
 output('<div class="row"><button class="muted" onclick="searchWords(lesson(),L[s.lesson])">'+icon('list')+'Слово '+(i%5+1)+' из 5</button><div class="actions">'+ico('search','searchWords()','Поиск','mobile')+ico('chevron-left','previous()','Предыдущее слово')+ico('chevron-right','forwardCard()','Следующее слово')+ico('star','favorite('+i+',this)','В избранное',s.fav[i]?'favorite':'')+'</div></div><div class="word"><button class="big" onclick="hint(this)">'+w+'</button>'+listen(i,-1,'sound')+'</div><div class="phon">'+p[0]+'<span class="ipa">/'+p[1]+'/</span></div><div class="meaning">'+(term(i)!=w?term(i)+' — ':'')+label(i)+'</div>'+(note?'<p class="muted space">'+note+'</p>':'')+controls(i,-1)+'<div class="examples"><h3>Примеры в речи</h3>'+e.map(([t,r],j)=>'<div class="example">'+listen(i,j)+exText(sentence(t,i)+'<br><small>'+r+'</small>')+'<div class="phraseOps">'+ico('repeat-2','loopPhrase('+i+','+j+',this)','Повторять фразу')+ico('mic','hear(ref('+i+','+j+'),this);el(\'heard\').scrollIntoView({block:\'nearest\'})','Сказать пример','micOnly')+'</div></div>').join('')+'</div><div class="row footer">'+btn('Назад','previous()')+btn('Повторить позже','advance(false)','soft')+btn('Знаю','advance(true)','primary','check')+'</div>')
 if(s.prefs.auto)say(w,$('.sound'))
}
function controls(i,j){let x='ref('+i+','+j+')';return '<div class="actions">'+btn('Медленно','say('+x+',this,.7)','outline','turtle')+btn('Повторять','say('+x+',this,s.prefs.speed,s.prefs.repeats)','outline','repeat-2')+btn('Сказать','hear('+x+',this)','soft','mic')+'<span id="pause" hidden>'+ico('square','quiet()','Стоп','soft')+'</span></div><div class="muted" id="heard" aria-live="polite"></div>'}
function favorite(i,b){s.fav[i]=!s.fav[i];b.setAttribute('aria-pressed',String(s.fav[i]));b.classList.toggle('favorite',s.fav[i]);save()}
function setPart(p){quiet();session=null;s.pos[s.lesson]=p*5;sj=0;save();go(page,page==0?stage:undefined)}
function forwardCard(){let i=current();if(i%5==4){s.pos[s.lesson]=part()*5;save();go(0,1)}else jump(i+1)}
function previous(){if(current()>0)jump(current()-1);else picker()}
function advance(pass){let i=current();record(i,pass);if(i%5==4){s.pos[s.lesson]=part()*5;save();go(0,1)}else jump(i+1)}
let picked=[],pool=[],correct=[],hiddenPrompt=false
const pick=a=>a[Math.floor(Math.random()*a.length)]
function start(ids,mode,k=''){window.scrollTo(0,0);
 let q=shuffle(ids).map((i,n)=>[i,mode===1?n%2?7:1:mode,Math.floor(Math.random()*5)])
 if(k){
 let final=k==='f'
 q=[...shuffle(ids).map((i,n)=>[i,n%2?1:8,final?4:2]),...shuffle(ids).map((i,n)=>[i,final?(n%2?3:2):[7,2,3,5,7][n%5],final?4:3])]
 }
 session={q,idx:0,hits:0,miss:[],k,mode,answered:false}
 if(k)s.tests[k]=session
 save();exercise()
}
const examIds=k=>k==='f'?range(500):k[0]=='m'?range(+k.slice(1)):lesson()
function examIntro(k){session=null;quiet();window.scrollTo(0,0);
 const ids=examIds(k),z=s.tests[k],f=k==='f'
 output('<div class="stack"><div class="eyebrow">'+(f?'Весь курс':k[0]=='l'?'Урок '+(s.lesson+1):'Проверка знаний')+'</div><h2>'+(f?'Итоговый тест':'Контрольный тест')+'</h2><p>'+ids.length+' слов · '+(ids.length*2)+' заданий</p><p>Сначала проверьте понимание слов и речи на слух. Затем вспомните перевод и составьте фразы. Проходной результат — 85%.</p><p class="muted">Место сохраняется после каждого ответа. '+(f?'Каждые 25 заданий можно сделать перерыв.':'В устных заданиях можно проверить себя по образцу.')+'</p>'+(s.best[k]!=null?'<p>Лучший результат — '+s.best[k]+'%</p>':'')+(z?btn('Продолжить · '+(z.idx+1)+' из '+z.q.length,'resume(\''+k+'\')','primary'):btn('Начать тест','begin(\''+k+'\')','primary'))+'</div>')
}
function begin(k){start(examIds(k),0,k)}
function resume(k){session=s.tests[k];exercise()}
function exercise(){
 quiet();clearTimeout(delayed);pop.hidden=true
 let z=session;if(z.idx>=z.q.length)return complete()
 let [i,m,j]=z.q[z.idx],t=ref(i,j),r=D[i][2][j][1],base='<div class="row"><span class="eyebrow">'+(z.k?'Тест':page==1?'Повторение':stages[stage])+' · '+(z.idx+1)+' из '+z.q.length+'</span>'+ico('x','go(page)','Выйти')+'</div>'+bar(100*z.idx/z.q.length)
 if(z.answered){output(base+'<div id="reply"></div>');return feedback()}
 let body=''
 if(m==1||m==7||m==8){
 let a=m==7?term:label,opts=shuffle([i,...shuffle(lesson().includes(i)?lesson():range(500)).filter(k=>a(k)!=a(i)&&label(k)!==label(i)).slice(0,3)])
 if(m==7&&!z.k&&page===1){
 body='<p class="space">Вспомните английское слово</p><h2>'+label(i)+'</h2><div class="space">'+btn('Проверить себя','revealWord('+i+')','primary')+'</div><div id="model"></div>'
 }else{
 body='<p class="space">'+(m==8?'Прослушайте слово и выберите перевод':'Выберите перевод')+'</p><div class="prompt actions">'+(m==8?listen(i,-1,'sound'):m==7?label(i):term(i)+' '+listen(i))+'</div><div class="grid">'+opts.map(k=>btn(a(k),'answer('+(k==i)+')','outline')).join('')+'</div>'
 }
 }else if(m==2||m==3){
 let en=m==3
 correct=(en?t:r).replace(/[.!?]$/,'').split(' ')
 pool=shuffle(correct.map((v,k)=>[v,k]));picked=[]
 let delay=en?s.prefs.delay:0
 body='<p class="space">Соберите перевод '+(en?'на английском':'на русском')+'</p><div class="prompt">'+(en?r:sentence(t,i)+' '+listen(i,j))+'</div><div id="blocks"></div>'
 output(base+'<div id="task">'+body+'</div><div id="reply"></div>')
 if(delay){
 el('blocks').innerHTML='<p class="muted">Попробуйте сказать фразу вслух.</p><div class="space">'+btn('Открыть слова','blocks()','soft')+'</div>'
 if(delay>0)delayed=setTimeout(blocks,delay*1000)
 }else blocks()
 return
 }else if(m===5){
 body='<p class="space">Скажите по-английски.</p><details><summary>Подсказать слово</summary><b>'+term(i)+'</b></details><p hidden></p><div class="prompt">'+r+'</div><div class="actions">'+btn('Сказать','speakTask()','primary','mic')+btn('Показать образец','revealPhrase()')+'</div><div id="heard" class="muted"></div><div id="model"></div>'
 }
 output(base+'<div id="task">'+body+'</div><div id="reply"></div>')
}
function speakTask(){let [i,m,j]=session.q[session.idx];hear(ref(i,j),$('#task .primary'),ok=>{if(ok){el('model').innerHTML='<div class="space">'+btn('Засчитать','answer(true)','primary')+'</div>'}else revealPhrase()})}
function rateOwn(){return '<p class="muted space">Удалось передать смысл?</p><div class="actions">'+btn('Ещё потренируюсь','answer(false)')+btn('Да, получилось','answer(true)','primary')+'</div>'}
function revealWord(i){el('model').innerHTML='<h2>'+term(i)+' '+listen(i)+'</h2>'+rateOwn();icons()}
function revealPhrase(){let [i,m,j]=session.q[session.idx];el('model').innerHTML='<div class="space">'+sentence(ref(i,j),i)+' '+listen(i,j)+'</div>'+rateOwn();icons()}
function blocks(){
 clearTimeout(delayed)
 if(!el('blocks'))return
 el('blocks').innerHTML='<div class="actions answer">'+(picked.length?picked.map((k,n)=>btn(correct[k],'removeBlock('+n+')','chip soft')).join(''):'<small>Нажимайте на слова по порядку</small>')+'</div><div class="actions">'+pool.map(([x,k])=>picked.includes(k)?'<button class="chip" disabled>'+x+'</button>':btn(x,'addBlock('+k+')','chip')).join('')+'</div><div class="actions space">'+btn('Сбросить','picked=[];blocks()')+(picked.length===correct.length?btn('Проверить','grade()','primary'):'')+'</div>'
}
function addBlock(k){picked.push(k);blocks()}
function removeBlock(n){picked.splice(n,1);blocks()}
function grade(){
 let text=picked.map(i=>correct[i]).join(' '),a=text.toLowerCase(),b=correct.join(' ').toLowerCase()
 if(a===b)return answer(true)
 let [i,m,j]=session.q[session.idx]
 if(m===2&&!session.k){
 el('blocks').innerHTML='<div class="notice">Ваш перевод: '+text+'<br>Образец: '+D[i][2][j][1]+'</div>'+rateOwn()
 }else answer(false)
}
function answer(pass){
 if(session.answered)return
 quiet();let z=session,[i,m]=z.q[z.idx]
 if(pass)z.hits++;else z.miss.push(i)
 record(i,pass,({1:0,7:2,8:1,2:0,3:2,5:3})[m])
 z.answered=true;z.last=pass;save();if(el('task'))el('task').hidden=true;feedback()
}
function feedback(){
 let z=session,[i,m,j]=z.q[z.idx]
 el('reply').innerHTML='<div class="space"><h3 class="'+(z.last?'good':'bad')+'">'+(z.last?'Верно!':'Стоит повторить')+'</h3><div class="actions space"><b>'+term(i)+'</b> · '+label(i)+' '+listen(i)+'</div>'+sentence(ref(i,j),i)+' '+listen(i,j)+'<p class="muted">'+D[i][2][j][1]+'</p></div>'+controls(i,j)+'<div class="space">'+btn(z.idx+1==z.q.length?'Результат':'Дальше','nextTask()','primary')+'</div>';icons()
}
function nextTask(){
 window.scrollTo(0,0);let z=session;z.idx++;z.answered=false;save()
 if(z.k&&z.idx%25===0&&z.idx<z.q.length){quiet();output('<h2>Готово '+z.idx+' из '+z.q.length+'</h2><p class="space">Прогресс сохранён.</p><div class="actions">'+btn('Сделать перерыв','go(page)')+btn('Продолжить','exercise()','primary')+'</div>')}else exercise()
}
let lastMiss=[]
function complete(){
 let z=session,p=Math.floor(100*z.hits/z.q.length)
 lastMiss=[...new Set(z.miss)]
 if(z.k){s.best[z.k]=Math.max(p,s.best[z.k]||0);delete s.tests[z.k];s.missed=lastMiss;save()}
 output('<div class="stack"><h2>'+(z.k?(p>=85?'Тест пройден':'Ещё немного практики'):'Тренировка завершена')+'</h2><p class="counter">'+p+'%</p><p>Верных ответов — '+z.hits+' из '+z.q.length+'</p><div class="actions">'+(lastMiss.length?btn('Повторить ошибки · '+lastMiss.length,'start(lastMiss,1)','soft'):'')+(page===0&&stage<6?btn('Дальше · '+stages[stage+1],'go(0,stage+1)','primary'):page===0&&s.lesson<19&&p>=85?btn('Следующий урок','choose(s.lesson+1)','primary'):btn('Мой прогресс','go(3)','primary'))+'</div></div>')
 session=null
}
let sj=0
function shadow(){
 let i=current(),j=sj
 output('<div class="row"><h2>Повторяйте вслух</h2>'+ico('settings-2','settings()','Параметры')+'</div><button class="muted" onclick="picker()">'+L[s.lesson]+' · '+(i%5*5+j+1)+' из 25</button><div class="prompt">'+(s.prefs.english?sentence(ref(i,j),i):'Слушайте фразу')+' '+listen(i,j,'sound')+'</div>'+(s.prefs.russian?'<p class="space">'+D[i][2][j][1]+'</p>':'')+(s.prefs.english&&s.prefs.russian?'':exText((s.prefs.english?'':sentence(ref(i,j),i))+(s.prefs.russian?'':'<p class="muted">'+D[i][2][j][1]+'</p>'),'space'))+controls(i,j)+'<div class="actions space">'+btn('Предыдущая','step(-1)')+btn('Следующая','step(1)','primary')+'</div><div class="notice"><p>Практика без касаний</p><small>Повторов каждой фразы — '+(s.prefs.repeats||'∞')+', пауза — '+s.prefs.pause+' с</small><div>'+btn('Слушать подряд','runAudio()','soft','play')+'</div></div>'+(page==0?btn('Перейти к речи','go(0,5)','primary'):''))
}
function step(d){quiet();let n=(current()%5*5+sj+d+25)%25;sj=n%5;s.pos[s.lesson]=part()*5+Math.floor(n/5);save();shadow()}
function runAudio(){let last=current()%5===4&&sj===4;say(ref(current(),sj),$('.notice .btn'),s.prefs.speed,s.prefs.repeats,()=>{if(last){quiet();toast('Все фразы прослушаны')}else{step(1);runAudio()}})}
function doPractice(){
 let a=partIds(),mode=5
 start(a,mode)
}
function review(){
 let f=range(500).filter(i=>s.fav[i]),d=due()
 output('<div class="stack"><h2>Повторение</h2><p>Сейчас на повторении — '+d.length+' слов.</p>'+(d.length?btn('Повторить сейчас','start(due(),1)','primary'):'<p class="muted">После первого ответа слово вернётся через 10 минут. При верных ответах интервалы растут до 120 дней.</p>')+'<div class="actions">'+btn('Все слова','searchWords()','soft','search')+btn('Избранное · '+f.length,'searchWords(range(500).filter(i=>s.fav[i]))','outline','star')+'</div>'+(f.length?btn('Тренировать избранное','start(range(500).filter(i=>s.fav[i]),1)','soft'):'')+(s.missed?.length?btn('Ошибки теста · '+s.missed.length,'start(s.missed,1)','soft'):'')+'<h3>Быстрая тренировка</h3><div class="actions">'+btn('Случайные 25','start(shuffle(range(500)).slice(0,25),1)','primary')+btn('Найти пары','matchGame()','outline')+btn('Вспомнить вслух','doPractice()','soft','mic')+'</div></div>')
}
let pairs,matched
function matchGame(){
 pairs=shuffle(partIds()).slice(0,5);matched=[];matchLeft=null
 output('<div class="stack"><h2>Найдите пары</h2><p>Сначала английское слово, затем его перевод.</p><div class="grid">'+[pairs,shuffle(pairs)].map((a,k)=>'<div class="stack">'+a.map(i=>'<button style="width:100%" data-i="'+i+'" onclick="pair('+i+','+k+',this)">'+(k?label(i):term(i))+'</button>').join('')+'</div>').join('')+'</div></div>')
}
function pair(i,k,b){if(!k){$('.grid .selected')?.classList.remove('selected');matchLeft=i;b.classList.add('selected');return}if(matchLeft===null)return
 if(matchLeft!==i){record(matchLeft,false,0);return toast('Попробуйте другую пару')}
 record(i,true,0);document.querySelectorAll('[data-i="'+i+'"]').forEach(b=>{b.disabled=true;b.className='good'});matchLeft=null;matched.push(i)
 if(matched.length===5)output('<h2>Все пары найдены!</h2><div class="actions space">'+btn('Ещё пять','matchGame()','primary')+btn('К повторению','go(1)')+'</div>')
}
function progress(){
 let a=range(500),n=count(a)
 let skills=['Чтение','На слух','Вспоминание','Речь'].map((v,k)=>{let x=0,y=0;for(let t of Object.values(s.stats)){x+=t.score[k];y+=t.tries[k]}return '<div><div class="row"><b>'+v+'</b><small>'+x+' из '+y+'</small></div>'+bar(y?100*x/y:0)+'</div>'}).join('')
 output('<div class="stack"><h2>Мой прогресс</h2><p class="counter">'+n+' / 500 слов</p>'+bar(n/5)+'<p class="muted">Учитываются отметки «Знаю» и верные ответы. В навыках показаны успешные попытки.</p>'+skills+'<h3>Контрольные точки</h3>'+[100,200,300,400,500].map(v=>{let k=v===500?'f':'m'+v;return '<button class="tile" onclick="examIntro(\''+k+'\')">'+(v==500?'Итоговый тест · ':'')+v+' слов<small>'+(s.tests[k]?'Продолжить · '+s.tests[k].idx+' / '+v*2:s.best[k]!=null?'Лучший результат — '+s.best[k]+'%':'Начать проверку')+'</small></button>'}).join('')+btn('Статистика по словам','wordStats()','soft')+'</div>')
}
function wordStats(){modal('Результаты по словам','<p class="muted space">Чтение · Слух · Вспоминание · Речь</p>'+range(500).filter(i=>stat(i).tries.some(Boolean)).map(i=>'<button class="tile" onclick="jump('+i+')">'+term(i)+'<small>'+stat(i).tries.map((v,k)=>v?Math.round(100*stat(i).score[k]/v)+'%':'—').join(' · ')+'</small></button>').join('')+'<p class="muted">Здесь появляются слова после упражнений.</p>')}
async function init(){
 try{let [data,clips]=await Promise.all((classic?['data','clips']:['us-data','us-clips']).map(f=>fetch('./'+f+'.json').then(x=>x.json())));[L,D,P,gloss=classicGloss]=data;M=clips;D.forEach(([w],i)=>words[w.toLowerCase()]=i);render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})}
 catch(err){console.error(err);main.textContent='Не удалось загрузить курс. Обновите страницу при подключении к сети.'}
}
const classicGloss={"a": "неопределённый артикль", "about": "о, насчёт", "agreed": "согласился", "all": "всё, все", "an": "неопределённый артикль", "any": "какой-нибудь", "anyone": "кто-нибудь", "anytime": "в любое время", "are": "форма глагола be", "at": "в, у", "bad": "плохой", "be": "быть", "been": "был, бывал", "being": "быть, находиться", "better": "лучше", "bit": "немного", "blocks": "кварталы", "book": "забронировать", "by": "у, рядом с", "called": "позвонил", "can": "могу, можешь", "can't": "не могу", "canceled": "отменили", "car": "машина", "caught": "попал, поймал", "caused": "вызвало", "causing": "вызывает", "ceiling": "потолок", "changed": "изменил", "class": "занятие", "closed": "закрыто", "coming": "идёт, приходит", "cost": "стоить", "could": "мог бы", "couldn't": "не мог бы", "day": "день", "did": "вспомогательный глагол прошедшего времени", "didn't": "отрицание в прошедшем времени", "died": "разрядился, умер", "do": "делать, также вспомогательный глагол", "does": "форма do", "doesn't": "отрицание с he, she, it", "doing": "делаешь", "don't": "не, не делай", "door": "дверь", "easy": "легко", "ended": "закончилось", "ending": "конец", "even": "даже", "everyone's": "все (everyone is)", "far": "далеко", "feel": "чувствовать", "feels": "ощущается", "felt": "чувствовал", "find": "найти", "floor": "пол", "for": "для, за", "forgot": "забыл", "found": "нашёл", "from": "из, от", "front": "передняя часть, спереди", "gets": "становится, получает", "getting": "становится", "go": "идти, ехать", "going": "идёт, собирается", "got": "получил, есть", "grab": "взять, перекусить", "guy": "парень", "hand": "рука, помощь", "hang": "висеть, подождать (hang on)", "happen": "случиться", "happened": "случилось", "happens": "случается", "hard": "трудно", "hate": "ненавидеть", "have": "иметь", "he": "он", "he's": "он (he is / he has)", "heading": "направляюсь", "hear": "слышать", "heard": "услышал", "helps": "помогает", "here": "здесь, сюда", "here's": "вот", "him": "его, ему", "his": "его", "home": "домой, дома", "how's": "как (how is)", "hurt": "болеть, причинить боль", "hurts": "болит", "i": "я", "i'd": "я бы", "i'll": "я буду", "i'm": "я (I am)", "in": "в", "is": "форма глагола be", "isn't": "не является", "it": "это, он, она", "it'll": "это будет", "it's": "это (it is)", "keep": "оставить, продолжать", "killing": "убивает, мучает", "knows": "знает", "let": "позволить", "let's": "давай, давайте", "light": "свет, светофор", "like": "нравиться, как", "little": "немного", "long": "долго, длинный", "longer": "дольше", "looking": "смотрю, ищу", "looks": "выглядит", "love": "любить", "made": "сделал, успел", "me": "меня, мне", "mean": "иметь в виду", "meant": "имел в виду, собирался", "met": "встретились", "might": "возможно, мог бы", "mind": "мнение, ум", "miss": "скучать, пропустить", "missed": "пропустил", "movie": "фильм", "much": "много, сильно", "my": "мой", "name": "имя", "names": "имена", "news": "новости", "night": "ночь", "no": "нет, без", "not": "не", "oat": "овсяный", "of": "из, о", "off": "прочь, выключено", "oh": "о, а", "on": "на, включено", "one": "один", "online": "в интернете", "only": "только", "out": "наружу", "over": "через, над", "paying": "плачу", "perfectly": "вполне", "please": "пожалуйста", "plenty": "много", "pretty": "довольно", "price": "цена", "quick": "быстро, быстрый", "reading": "чтение", "said": "сказал", "sale": "распродажа", "saw": "видел", "say": "сказать", "says": "говорит", "sec": "секундочка", "seems": "кажется", "seen": "видел", "she": "она", "she's": "она (she is / she has)", "should": "стоит, следует", "show": "сериал, шоу", "six": "шесть", "skip": "пропустить", "skipped": "пропустил", "some": "немного, несколько", "someone's": "кто-то (someone is)", "something's": "что-то (something is)", "sometime": "как-нибудь", "sorry": "извини", "sound": "звучать", "sounds": "звучит", "speak": "говорить", "split": "разделить", "starts": "начинается", "staying": "остаёшься", "stopped": "остановился", "store": "магазин", "sure": "уверен", "talked": "разговаривал", "tell": "сказать, рассказать", "thanks": "спасибо", "that": "то, что", "that's": "это (that is)", "the": "определённый артикль", "them": "их, им", "there": "там, туда", "there's": "есть, имеется", "these": "эти", "they": "они", "they're": "они (they are)", "this": "этот, это", "thought": "думал", "to": "к, частица перед глаголом", "too": "тоже, слишком", "touch": "трогать", "trip": "поездка", "truck": "грузовик, пикап", "two": "два", "up": "вверх", "us": "нас, нам", "use": "использовать", "used": "привыкший, использованный", "waiting": "ожидание", "wall": "стена", "wanted": "хотел", "warned": "предупредили", "was": "был, была", "watch": "смотреть, следить", "way": "путь, способ", "we": "мы", "we'll": "мы будем", "we're": "мы (we are)", "weekend": "выходные", "went": "пошёл", "what": "что, какой", "what's": "что (what is)", "when's": "когда (when is)", "where's": "где (where is)", "who's": "кто (who is)", "will": "показатель будущего времени", "with": "с", "woke": "проснулся", "won't": "не будет", "wonder": "интересоваться", "work": "работа, работать", "worked": "сработало, работал", "working": "работает", "works": "работает", "would": "бы", "yes": "да", "yet": "ещё, пока", "you": "ты, вы", "you're": "ты, вы (you are)", "you've": "у тебя есть (you have)", "your": "твой, ваш"}
init()

const usStyle=document.createElement('style')
usStyle.textContent='.word{align-items:center;gap:10px}.word .big{text-align:left;overflow-wrap:anywhere;font-size:clamp(24px,7.2vw,39px);letter-spacing:-.6px;min-width:0}.word .sound{flex-shrink:0}.phon,.ipa,.meaning,.prompt{overflow-wrap:anywhere}.notice a{color:inherit;text-decoration:underline}details>summary{cursor:pointer;color:var(--accent);padding:9px 0}.panel .actions{flex-wrap:wrap}.panel .btn{white-space:normal;overflow-wrap:anywhere}'
document.head.append(usStyle)
