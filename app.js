'use strict'
const $=s=>document.querySelector(s), el=s=>document.getElementById(s), main=$('article'),dialog=$('dialog'),pop=$('#hint')
const range=n=>Array.from({length:n},(_,i)=>i),shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const icon=n=>'<i data-lucide="'+n+'"></i>',ico=(n,f,title,c='')=>'<button class="icon '+c+'" title="'+title+'" aria-label="'+title+'" onclick="'+f+'">'+icon(n)+'</button>',btn=(name,f,c='outline',n='')=>'<button class="btn '+c+'" onclick="'+f+'">'+(n?icon(n):'')+name+'</button>',icons=()=>window.lucide?.createIcons(),pad=n=>String(n).padStart(2,'0')
const names=['Уроки','Повторение','Практика','Прогресс'],stages=['Словарь','Слова','EN → RU','RU → EN','Слушать','Говорить','Тест'],key='everyday500.v1'
let L,D,P,M,words={},page=0,stage=0,session=null,ti,tip,delayed,autoTimer,matchLeft,settingsDefault={speed:1,pause:3,repeats:3,delay:0,auto:false,dark:false,english:true,russian:true,voice:'Heart'}
let s={lesson:0,pos:{},stats:{},fav:{},tests:{},best:{},practice:{},prefs:{...settingsDefault}}
try{Object.assign(s,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{toast('Память недоступна. Сохраните копию в настройках.')}},lesson=()=>range(25).map(i=>25*s.lesson+i),current=()=>s.lesson*25+(s.pos[s.lesson]||0),actual=i=>D[i][0],label=i=>D[i][1].split(' · ').at(-1),term=i=>actual(i)+(D[i][1].includes(' · ')?' '+D[i][1].split(' · ')[0]:''),stat=i=>s.stats[i]||{level:0,due:0,score:[0,0,0,0],tries:[0,0,0,0]},due=()=>range(500).filter(i=>stat(i).due&&stat(i).due<=Date.now()),seen=i=>stat(i).level>0,count=a=>a.filter(seen).length
function record(i,good,skill=-1){
 let t=stat(i); if(skill>=0){t.tries[skill]++;if(good)t.score[skill]++}
 if(!good||!t.level||t.due<=Date.now()){t.level=good?Math.min(8,t.level+1):0;t.due=Date.now()+[10,10,1440,4320,10080,20160,43200,86400,172800][t.level]*60000}
 s.stats[i]=t;save()
}
function toast(t){clearTimeout(ti);el('toast').hidden=false;el('toast').textContent=t;ti=setTimeout(()=>el('toast').hidden=true,3500)}
function modal(title,body){pop.hidden=true;dialog.innerHTML='<div class="row"><h2>'+title+'</h2>'+ico('x','dialog.close()','Закрыть')+'</div>'+body;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;icons()}
async function downloadSound(b){
 if(!navigator.serviceWorker||!window.caches){b.textContent='Кеш браузера недоступен';return}
 b.disabled=true
 try{
 const ready=await Promise.race([navigator.serviceWorker.ready,new Promise(res=>setTimeout(()=>res(false),5000))])
 if(!ready)throw Error()
 const cache=await caches.open('everyday500-v5:'+ready.scope)
 for(let k=0;k<21;k++){
 b.textContent='Аудио · '+(k+1)+' из 21'
 let u='./audio-'+k+'.bin'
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
 modal('Настройки','<div class="actions space">'+btn('Установить приложение','installApp()','soft','download')+btn('О приложении','aboutCourse()','outline')+'</div>'+option('Скорость','speed',[.5,.6,.7,.8,.9,1,1.1,1.25],'×')+option('Повторений','repeats',[1,2,3,5,10,0])+option('Пауза','pause',range(10).map(n=>n+1),' с')+option('Скрывать блоки RU → EN','delay',[0,3,5,10,-1],' с')+check('Озвучивать новые карточки','auto')+check('Тёмная тема','dark')+check('Английский текст в практике','english')+check('Перевод в практике','russian')+'<p class="notice muted">Heart — американский голос Kokoro. Русские буквы передают звучание приблизительно. Удерживать микрофон не нужно. Проверка речи доступна только при локальном распознавании на устройстве.</p><div class="space">'+btn('Сохранить аудио офлайн','downloadSound(this)','soft','headphones')+'</div><h3>Прогресс на этом устройстве</h3><p class="muted">Сохраняется автоматически в этом браузере. Для переноса скачайте копию на старом адресе и загрузите её здесь.</p><div class="actions space">'+btn('Сохранить копию','backup()','soft','download')+btn('Загрузить копию','el(\'source\').click()','outline','upload')+'</div><input hidden type=file accept=".json" id="source" onchange="restore(this.files[0])"><div class="space">'+btn('Удалить мой прогресс','eraseLocal()','outline')+'</div><small>Словарь произношения CMUdict · <a href="./CMU-LICENSE.txt" target="_blank">Лицензия</a></small>')
}
function pref(k,v){s.prefs[k]=typeof v=='boolean'||k=='voice'?v:+v;save();document.body.classList.toggle('dark',s.prefs.dark);if(page==2||stage==4){quiet();render()}}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='Everyday500.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function validBackup(v){
 let int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
 return v&&Object.keys(v).every(k=>['lesson','pos','stats','fav','tests','best','practice','prefs','missed'].includes(k))&&
 Object.entries(v.prefs).every(([k,x])=>Object.hasOwn(settingsDefault,k)&&typeof x===typeof settingsDefault[k]&&(typeof x!=='string'||['Heart','Системный США'].includes(x)))&&
 Object.values(v.stats).every(t=>int(t.level,8)&&Number.isFinite(t.due)&&[t.score,t.tries].every(a=>a.length===4&&a.every(x=>int(x,1e9))))&&
 Object.values(v.best).every(n=>int(n,100))&&(!v.missed||v.missed.every(i=>int(i,499)))&&
 Object.entries(v.tests).every(([k,z])=>/^(f|l[0-9]{1,2}|m[0-9]{3})$/.test(k)&&k===z.k&&int(z.idx,z.q.length)&&int(z.hits,z.q.length)&&z.miss.every(i=>int(i,499))&&z.q.every(([i,m,j])=>int(i,499)&&[1,2,3,5,7,8].includes(m)&&int(j,4)))
}
async function restore(f){if(!f)return;try{let t=await f.text(),v=JSON.parse(t);if(!validBackup(v)||t.length>3000000||/[<>&"']/.test(t.replace(/"/g,''))||!Number.isInteger(v.lesson)||!L[v.lesson]||!v.stats||!v.prefs||!v.tests||!v.pos||!v.fav||!v.best||!v.practice||!Object.values(v.tests).every(z=>Array.isArray(z.q)&&z.q.every(([i,m,j])=>D[i]?.[2][j]&&Number.isInteger(m)))||!Object.values(v.pos).every(n=>Number.isInteger(n)&&n>=0&&n<25))throw Error()
 if(confirm('Заменить текущий прогресс данными из копии?')){s=v;save();location.reload()}}catch{alert('Не удалось прочитать копию Everyday English 500.')}}
let audio=new Audio(),stamp=0,pending,rec,cache=new Map(),playEl
function quiet(){el("heard")?.stopVoice?.();stamp++;clearTimeout(pending);audio.pause();audio.onended=null;audio.onerror=null;playEl?.classList.remove('playing');if(el('pause'))el('pause').hidden=true;if(rec){rec.onend=rec.onerror=rec.onresult=null;rec.abort();rec=null}document.querySelectorAll('.listening').forEach(b=>{b.classList.remove('listening');if(!b.classList.contains('micOnly'))b.lastChild.textContent='Сказать'})}
async function say(t,button,rate=s.prefs.speed,n=1,done=null){
 if(button?.classList.contains('playing')){quiet();return}
 quiet();let id=stamp;playEl=button;button?.classList.add('playing');if(el('pause'))el('pause').hidden=false
 function finish(){if(id!=stamp)return;button?.classList.remove('playing');if(n!==1||done){pending=setTimeout(()=>{if(id!==stamp)return;if(n!==1)say(t,button,rate,n===0?0:n-1,done);else done()},s.prefs.pause*1000)}else quiet()}
 function system(){if(id===stamp){quiet();toast('Запись недоступна. Проверьте файлы курса.')}}
 if(!M[t])return system()
 try{
 let [k,start,len]=M[t]
 if(!cache.has(k)){if(cache.size>3)cache.delete(cache.keys().next().value);cache.set(k,fetch('./audio-'+k+'.bin').then(x=>{if(!x.ok){cache.delete(k);throw Error()}return x.arrayBuffer()}))}
 let buf=await cache.get(k);if(id!=stamp)return
 if(audio.src)URL.revokeObjectURL(audio.src)
 audio.src=URL.createObjectURL(new Blob([buf.slice(start,start+len)],{type:'audio/mpeg'}));audio.playbackRate=rate;audio.onended=finish;audio.onerror=system;await audio.play()
 }catch{system()}
}
function norm(t){return t.toLowerCase().replaceAll('’',"'").replace(/[^a-z' ]/g,'').replace(/\b(i'm|you're|we're|they're|he's|she's|it's|that's|there's|what's|where's|how's|when's|let's|don't|can't|won't|didn't|isn't|i'll|we'll|i'd|who's|it'll)\b/g,w=>({"don't":'do not',"can't":'cannot',"won't":'will not',"didn't":'did not',"isn't":'is not',"let's":'let us',"i'd":'i would'}[w]||w.replace("'m"," am").replace("'re"," are").replace("'s"," is").replace("'ll"," will"))).trim().replace(/ +/g,' ')}
let discardVoice=()=>{}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&rec)quiet()})
window.addEventListener('pagehide',()=>{quiet();discardVoice()})
async function hear(text,b,cb,manual=false){
 if(rec){if(rec.finish)rec.finish();else quiet();return}
 quiet();discardVoice()
 const id=stamp,R=window.SpeechRecognition||window.webkitSpeechRecognition,o=el('heard')
 const active=()=>id===stamp&&o.isConnected&&b.isConnected
 const show=t=>{o.textContent=t;o.scrollIntoView({block:'nearest'})}
 function action(label,fn){
  const a=document.createElement('button');a.type='button';a.className='btn soft';a.textContent=label;a.onclick=fn
  a.style.margin='6px 5px 0 0';o.append(a)
 }
 const denied='Разрешите микрофон в настройках сайта и в разрешениях Chrome на телефоне. Затем нажмите «Сказать».'
 function fallback(msg){
  show(msg);action('Записать себя',()=>hear(text,b,cb,true))
  if(cb)revealPhrase()
 }
 function mark(label){b.classList.add('listening');if(!b.classList.contains('micOnly'))b.lastChild.textContent=label}
 async function record(){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return show('Запись недоступна. Откройте сайт напрямую в Chrome.')
  show('Разрешите микрофон. Запись останется на устройстве.')
  let stream,m,timer,parts=[]
  const release=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop())}
  const job={abort(){if(m){m.onstop=m.onerror=null;if(m.state==='recording')m.stop()}release()}}
  rec=job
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
    action('Мой голос',()=>{quiet();player.currentTime=0;player.play().catch(()=>show('Не удалось воспроизвести запись.'))})
    action('Образец',()=>say(text,null))
    action('Удалить запись',()=>{discardVoice();o.replaceChildren()})
    discardVoice=()=>{player.pause();URL.revokeObjectURL(url);discardVoice=()=>{}}
    o.stopVoice=()=>player.pause()
    if(cb)revealPhrase()
   }
   m.start()
   job.finish=()=>{if(rec===job&&m.state==='recording'){m.stop();release()}}
   timer=setTimeout(job.finish,10000)
   mark('Стоп');show('Говорите. Идёт запись для самопроверки до 10 секунд. ')
   action('Завершить запись',job.finish)
  }catch(e){release();if(active()){quiet();show(e.name==='NotAllowedError'?denied:'Микрофон недоступен. Закройте другие приложения, использующие микрофон.')}}
 }
 if(manual||!R||!('processLocally' in R.prototype))return record()
 const opts={langs:['en-US'],processLocally:true}
 if(R.available){
  show('Проверяю поддержку английского на устройстве…')
  let status
  try{status=await R.available(opts)}catch{status='unavailable'}
  if(!active())return
  if(status!=='available'){
   if(status==='downloadable'&&R.install){
    show('Для автоматической проверки нужен английский языковой пакет Chrome.')
    action('Скачать английский (США)',async()=>{
     show('Загрузка языкового пакета…')
     let ok=false;try{ok=await R.install(opts)}catch{}
     if(active())ok?show('Готово. Нажмите «Сказать».'):fallback('Не удалось установить пакет.')
    })
    action('Записать себя',record);return
   }
   if(status==='downloading')return fallback('Пакет загружается. Повторите попытку позже.')
   return record()
  }
 }
 let z
 try{z=new R();z.processLocally=true;if(z.processLocally!==true)return record()}catch{return record()}
 rec=z;z.lang='en-US';z.maxAlternatives=3;mark('Слушаю…');show('Говорите по-английски. Проверка на устройстве.')
 z.onresult=e=>{let a=Array.from(e.results[0],v=>v.transcript),pass=a.some(x=>norm(x)==norm(text)),heard=pass?a.find(x=>norm(x)==norm(text)):a[0];o.innerHTML='<p class="'+(pass?'good':'bad')+'">'+(pass?'Все слова распознаны':'Браузер услышал иначе')+'</p>';let node=document.createElement('p');node.textContent=heard;o.append(node);if(!pass){let t=norm(heard).split(' ');o.innerHTML+='<p>Образец: '+norm(text).split(' ').map((x,j)=>'<span class="'+(x==t[j]?'good':'bad')+'">'+x+'</span>').join(' ')+'</p>'}cb?.(pass)}
 z.onerror=e=>{if(rec!==z)return;quiet();if(e.error==='not-allowed')show(denied);else fallback(e.error==='no-speech'?'Не слышно речи. Нажмите «Сказать» ещё раз.':'Автоматическая проверка недоступна на этом устройстве.')}
 z.onend=()=>{if(rec!==z)return;rec=null;quiet();if(o.textContent.startsWith('Говорите'))fallback('Речь не распознана. Попробуйте ещё раз.')}
 try{z.start()}catch{quiet();fallback('Локальное распознавание не запустилось.')}
}
const ref=(i,j=-1)=>j<0?actual(i):D[i][2][j][0]
function listen(i,j=-1,c=''){return ico('volume-2','say(ref('+i+','+j+'),this)','Прослушать',c)}
function sentence(t,i){return '<span class="sentence">'+t.replace(/[A-Za-z']+/g,x=>'<button class="token '+(term(i).toLowerCase().split(' ').includes(x.toLowerCase().split("'")[0])?'target':'')+'" onclick="hint(this)">'+x+'</button>')+'</span>'}
function soundNote(p){
 let tags=[]
 if(p.includes('θ')||p.includes('ð'))tags.push('Для th слегка высуньте кончик языка между зубами. '+(p.includes('θ')?'Звук /θ/ глухой.':'Звук /ð/ звонкий.'))
 if(p.includes('w'))tags.push('Для /w/ округлите губы, не касаясь зубов.')
 if(p.includes('ŋ'))tags.push('Для /ŋ/ произнесите носовой звук без отдельного «г».')
 if(p.includes('æ'))tags.push('Для /æ/ откройте рот шире, чем для русского «э».')
 return tags.length?'<p class="muted tip">'+tags.join(' ')+'</p>':''
}
function hint(b){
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
function render(){discardVoice();
 document.body.classList.toggle('dark',s.prefs.dark)
 $('nav').innerHTML=names.map((n,i)=>'<button class="'+(page==i?'on':'')+'" onclick="go('+i+')">'+icon(['book-open','refresh-cw','mic','chart-no-axes-column'][i])+n+'</button>').join('')
 $('aside').innerHTML=sidebar();$('aside .list').scrollTop=Math.max(0,s.lesson-3)*59
 let header='<div class="banner"><div class="row"><button class="eyebrow" onclick="picker()">Урок '+pad(s.lesson+1)+' из 20 '+icon('chevron-down')+'</button></div><h1>'+L[s.lesson]+'</h1><span>25 слов &nbsp; · &nbsp; 125 примеров</span></div>'
 let tabs='<div class="tabs">'+stages.map((x,i)=>'<button class="'+(i==stage?'on':'')+'" onclick="go(0,'+i+')">'+(i==0?icon('book-open'):i==4?icon('headphones'):i==5?icon('mic'):i==6?icon('list-checks'):'')+x+'</button>').join('')+'</div>'
 main.innerHTML=(page==0?header+tabs:'')+'<div id="content"></div>'
 if(session)exercise();else if(page==1)review();else if(page==2)shadow();else if(page==3)progress();else if(!stage)card();else if(stage==6)examIntro('l'+s.lesson);else if(stage==4)shadow();else start(lesson(),stage)
 icons();let tab=$('.tabs .on');if(tab)tab.parentNode.scrollLeft=tab.offsetLeft-tab.parentNode.offsetLeft-50
}
function output(html){discardVoice();el('content').innerHTML='<section class="panel">'+html+'</section>';icons()}
function loopPhrase(i,j,b){
 if(b.classList.contains('playing'))return quiet()
 say(ref(i,j),b,s.prefs.speed,s.prefs.repeats)
}
function card(){
 let i=current(),[w,r,e]=D[i],p=P[w.toLowerCase()]
 output('<div class="row"><button class="muted" onclick="searchWords(lesson(),L[s.lesson])">'+icon('list')+'Слово '+(i%25+1)+' из 25</button><div class="actions">'+ico('search','searchWords()','Поиск','mobile')+ico('chevron-left','previous()','Предыдущее слово')+ico('chevron-right','forwardCard()','Следующее слово')+ico('star','favorite('+i+',this)','В избранное',s.fav[i]?'favorite':'')+'</div></div><div class="word"><button class="big" onclick="hint(this)">'+w+'</button>'+listen(i,-1,'sound')+'</div><div class="phon">'+p[0]+'<span class="ipa">/'+p[1]+'/</span></div><div class="meaning">'+(term(i)!=w?term(i)+' — ':'')+label(i)+'</div>'+controls(i,-1)+'<div class="examples"><h3>Примеры в речи</h3>'+e.map(([t,r],j)=>'<div class="example">'+listen(i,j)+'<div>'+sentence(t,i)+'<br><small>'+r+'</small></div><div class="phraseOps">'+ico('repeat-2','loopPhrase('+i+','+j+',this)','Повторять фразу')+ico('mic','hear(ref('+i+','+j+'),this);el(\'heard\').scrollIntoView({block:\'nearest\'})','Сказать пример','micOnly')+'</div></div>').join('')+'</div><div class="row footer">'+btn('Назад','previous()')+btn('Повторить позже','advance(false)','soft')+btn('Знаю','advance(true)','primary','check')+'</div>')
 if(s.prefs.auto)say(w,$('.sound'))
}
function controls(i,j){let x='ref('+i+','+j+')';return '<div class="actions">'+btn('Медленно','say('+x+',this,.7)','outline','turtle')+btn('Повторять','say('+x+',this,s.prefs.speed,s.prefs.repeats)','outline','repeat-2')+btn('Сказать','hear('+x+',this)','soft','mic')+'<span id="pause" hidden>'+ico('square','quiet()','Стоп','soft')+'</span></div><div class="muted" id="heard" aria-live="polite"></div>'}
function favorite(i,b){s.fav[i]=!s.fav[i];b.classList.toggle('favorite',s.fav[i]);save()}
function forwardCard(){if(current()<499)jump(current()+1);else go(3)}
function previous(){if(current()>0)jump(current()-1);else picker()}
function advance(pass){let i=current();record(i,pass);if(i%25==24){s.pos[s.lesson]=0;save();go(0,1)}else jump(i+1)}
let picked=[],pool=[],correct=[],hiddenPrompt=false
const pick=a=>a[Math.floor(Math.random()*a.length)]
function start(ids,mode,k=''){window.scrollTo(0,0);
 let q=shuffle(ids).map((i,n)=>[i,mode===1?n%2?7:1:mode,Math.floor(Math.random()*5)])
 if(k){
 let final=k==='f'
 q=[...shuffle(ids).map((i,n)=>[i,n%2?1:8,final?4:2]),...shuffle(ids).map((i,n)=>[i,final?(n%2?3:7):[7,2,3,5,7][n%5],final?4:3])]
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
 let a=m==7?term:label,opts=shuffle([i,...shuffle(lesson().includes(i)?lesson():range(500)).filter(k=>a(k)!=a(i)).slice(0,3)])
 if(m==7&&z.k==='f'){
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
 body='<p class="space">Скажите по-английски. Используйте <b>'+term(i)+'</b>.</p><div class="prompt">'+r+'</div><div class="actions">'+btn('Сказать','speakTask()','primary','mic')+btn('Показать образец','revealPhrase()')+'</div><div id="heard" class="muted"></div><div id="model"></div>'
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
 if(m===2){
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
 output('<div class="row"><h2>Повторяйте вслух</h2>'+ico('settings-2','settings()','Параметры')+'</div><button class="muted" onclick="picker()">'+L[s.lesson]+' · '+(i%25*5+j+1)+' из 125</button><div class="prompt">'+(s.prefs.english?sentence(ref(i,j),i):'Слушайте фразу')+' '+listen(i,j,'sound')+'</div>'+(s.prefs.russian?'<p class="space">'+D[i][2][j][1]+'</p>':'')+controls(i,j)+'<div class="actions space">'+btn('Предыдущая','step(-1)')+btn('Следующая','step(1)','primary')+'</div><div class="notice"><p>Практика без касаний</p><small>Повторов каждой фразы — '+(s.prefs.repeats||'∞')+', пауза — '+s.prefs.pause+' с</small><div>'+btn('Слушать подряд','runAudio()','soft','play')+'</div></div>'+(page==0?btn('Перейти к речи','go(0,5)','primary'):''))
}
function step(d){quiet();let n=(current()%25*5+sj+d+125)%125;sj=n%5;s.pos[s.lesson]=Math.floor(n/5);save();shadow()}
function runAudio(){let last=current()%25===24&&sj===4;say(ref(current(),sj),$('.notice .btn'),s.prefs.speed,s.prefs.repeats,()=>{if(last){quiet();toast('Все фразы прослушаны')}else{step(1);runAudio()}})}
function doPractice(){
 let a=lesson(),mode=5
 start(a,mode)
}
function review(){
 let f=range(500).filter(i=>s.fav[i]),d=due()
 output('<div class="stack"><h2>Повторение</h2><p>Сейчас на повторении — '+d.length+' слов.</p>'+(d.length?btn('Повторить сейчас','start(due(),1)','primary'):'<p class="muted">После первого ответа слово вернётся через 10 минут. При верных ответах интервалы растут до 120 дней.</p>')+'<div class="actions">'+btn('Все слова','searchWords()','soft','search')+btn('Избранное · '+f.length,'searchWords(range(500).filter(i=>s.fav[i]))','outline','star')+'</div>'+(f.length?btn('Тренировать избранное','start(range(500).filter(i=>s.fav[i]),1)','soft'):'')+(s.missed?.length?btn('Ошибки теста · '+s.missed.length,'start(s.missed,1)','soft'):'')+'<h3>Быстрая тренировка</h3><div class="actions">'+btn('Случайные 25','start(shuffle(range(500)).slice(0,25),1)','primary')+btn('Найти пары','matchGame()','outline')+btn('Вспомнить вслух','doPractice()','soft','mic')+'</div></div>')
}
let pairs,matched
function matchGame(){
 pairs=shuffle(lesson()).slice(0,5);matched=[];matchLeft=null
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
 try{let [data,clips]=await Promise.all(['data','clips'].map(f=>fetch('./'+f+'.json').then(x=>x.json())));[L,D,P]=data;M=clips;D.forEach(([w],i)=>words[w.toLowerCase()]=i);render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})}
 catch(err){console.error(err);main.textContent='Не удалось загрузить курс. Обновите страницу при подключении к сети.'}
}
const gloss={"a": "неопределённый артикль", "about": "о, насчёт", "agreed": "согласился", "all": "всё, все", "an": "неопределённый артикль", "any": "какой-нибудь", "anyone": "кто-нибудь", "anytime": "в любое время", "are": "форма глагола be", "at": "в, у", "bad": "плохой", "be": "быть", "been": "был, бывал", "being": "быть, находиться", "better": "лучше", "bit": "немного", "blocks": "кварталы", "book": "забронировать", "by": "у, рядом с", "called": "позвонил", "can": "могу, можешь", "can't": "не могу", "canceled": "отменили", "car": "машина", "caught": "попал, поймал", "caused": "вызвало", "causing": "вызывает", "ceiling": "потолок", "changed": "изменил", "class": "занятие", "closed": "закрыто", "coming": "идёт, приходит", "cost": "стоить", "could": "мог бы", "couldn't": "не мог бы", "day": "день", "did": "вспомогательный глагол прошедшего времени", "didn't": "отрицание в прошедшем времени", "died": "разрядился, умер", "do": "делать, также вспомогательный глагол", "does": "форма do", "doesn't": "отрицание с he, she, it", "doing": "делаешь", "don't": "не, не делай", "door": "дверь", "easy": "легко", "ended": "закончилось", "ending": "конец", "even": "даже", "everyone's": "все (everyone is)", "far": "далеко", "feel": "чувствовать", "feels": "ощущается", "felt": "чувствовал", "find": "найти", "floor": "пол", "for": "для, за", "forgot": "забыл", "found": "нашёл", "from": "из, от", "front": "передняя часть, спереди", "gets": "становится, получает", "getting": "становится", "go": "идти, ехать", "going": "идёт, собирается", "got": "получил, есть", "grab": "взять, перекусить", "guy": "парень", "hand": "рука, помощь", "hang": "висеть, подождать (hang on)", "happen": "случиться", "happened": "случилось", "happens": "случается", "hard": "трудно", "hate": "ненавидеть", "have": "иметь", "he": "он", "he's": "он (he is / he has)", "heading": "направляюсь", "hear": "слышать", "heard": "услышал", "helps": "помогает", "here": "здесь, сюда", "here's": "вот", "him": "его, ему", "his": "его", "home": "домой, дома", "how's": "как (how is)", "hurt": "болеть, причинить боль", "hurts": "болит", "i": "я", "i'd": "я бы", "i'll": "я буду", "i'm": "я (I am)", "in": "в", "is": "форма глагола be", "isn't": "не является", "it": "это, он, она", "it'll": "это будет", "it's": "это (it is)", "keep": "оставить, продолжать", "killing": "убивает, мучает", "knows": "знает", "let": "позволить", "let's": "давай, давайте", "light": "свет, светофор", "like": "нравиться, как", "little": "немного", "long": "долго, длинный", "longer": "дольше", "looking": "смотрю, ищу", "looks": "выглядит", "love": "любить", "made": "сделал, успел", "me": "меня, мне", "mean": "иметь в виду", "meant": "имел в виду, собирался", "met": "встретились", "might": "возможно, мог бы", "mind": "мнение, ум", "miss": "скучать, пропустить", "missed": "пропустил", "movie": "фильм", "much": "много, сильно", "my": "мой", "name": "имя", "names": "имена", "news": "новости", "night": "ночь", "no": "нет, без", "not": "не", "oat": "овсяный", "of": "из, о", "off": "прочь, выключено", "oh": "о, а", "on": "на, включено", "one": "один", "online": "в интернете", "only": "только", "out": "наружу", "over": "через, над", "paying": "плачу", "perfectly": "вполне", "please": "пожалуйста", "plenty": "много", "pretty": "довольно", "price": "цена", "quick": "быстро, быстрый", "reading": "чтение", "said": "сказал", "sale": "распродажа", "saw": "видел", "say": "сказать", "says": "говорит", "sec": "секундочка", "seems": "кажется", "seen": "видел", "she": "она", "she's": "она (she is / she has)", "should": "стоит, следует", "show": "сериал, шоу", "six": "шесть", "skip": "пропустить", "skipped": "пропустил", "some": "немного, несколько", "someone's": "кто-то (someone is)", "something's": "что-то (something is)", "sometime": "как-нибудь", "sorry": "извини", "sound": "звучать", "sounds": "звучит", "speak": "говорить", "split": "разделить", "starts": "начинается", "staying": "остаёшься", "stopped": "остановился", "store": "магазин", "sure": "уверен", "talked": "разговаривал", "tell": "сказать, рассказать", "thanks": "спасибо", "that": "то, что", "that's": "это (that is)", "the": "определённый артикль", "them": "их, им", "there": "там, туда", "there's": "есть, имеется", "these": "эти", "they": "они", "they're": "они (they are)", "this": "этот, это", "thought": "думал", "to": "к, частица перед глаголом", "too": "тоже, слишком", "touch": "трогать", "trip": "поездка", "truck": "грузовик, пикап", "two": "два", "up": "вверх", "us": "нас, нам", "use": "использовать", "used": "привыкший, использованный", "waiting": "ожидание", "wall": "стена", "wanted": "хотел", "warned": "предупредили", "was": "был, была", "watch": "смотреть, следить", "way": "путь, способ", "we": "мы", "we'll": "мы будем", "we're": "мы (we are)", "weekend": "выходные", "went": "пошёл", "what": "что, какой", "what's": "что (what is)", "when's": "когда (when is)", "where's": "где (where is)", "who's": "кто (who is)", "will": "показатель будущего времени", "with": "с", "woke": "проснулся", "won't": "не будет", "wonder": "интересоваться", "work": "работа, работать", "worked": "сработало, работал", "working": "работает", "works": "работает", "would": "бы", "yes": "да", "yet": "ещё, пока", "you": "ты, вы", "you're": "ты, вы (you are)", "you've": "у тебя есть (you have)", "your": "твой, ваш"}
init()
