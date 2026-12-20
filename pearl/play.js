(()=>{
'use strict';
const game=window.PearlGame,levels=window.PearlLevels,$=id=>document.getElementById(id);
const grid=$('grid'),modal=$('modal'),tiles=[],pictures=[1,2,4,5,6,3];
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const key='bubbleReef.pearlPath.v1',reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const safeFile=location.hostname==='appassets.androidplatform.net';
let data={},canSave=true;
try{data=JSON.parse(localStorage.getItem(key))||{}}catch(e){canSave=false}
const locale=new URLSearchParams(location.search).get('lang');
let ko=(['ko','en'].includes(locale)?locale:data.lang||navigator.language.slice(0,2))==='ko',sound=data.sound!==false;
let stars=levels.map((_,i)=>[1,2,3].includes(data.stars?.[i])?data.stars[i]:0);
let level=levels[data.level]&&Number.isInteger(data.level)?data.level:0;
let state,selected=-1,busy=false,aim=false,focused=0,gesture=null,hinted=[],context,timer,noticeId;
const t=(k,e)=>ko?k:e;
const names=()=>ko?['꽃게','복어','문어','바다거북','돌고래','흰동가리']:['Crab','Puffer','Octopus','Turtle','Dolphin','Clownfish'];
const zones=()=>ko?['햇살 산호초','빙하 해협','한밤의 해구']:['Sunlit Lagoon','Polar Passage','Midnight Trench'];
const zone=()=>Math.floor(level/4);
function valid(s,i){
 const o=levels[i],range=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const arr=(a,n)=>Array.isArray(a)&&a.length===49&&a.every(v=>range(v,n));
 return !!s&&range(s.moves,o.moves)&&s.colors===o.colors&&s.goal===o.goal&&range(s.seed,4294967295)&&range(s.charge,6)&&range(s.score,1e9)&&
 arr(s.board,s.colors-1)&&arr(s.shells,1)&&arr(s.special,3)&&!game.runs(s.board).length&&
 ((s.status==='playing'&&s.moves>0&&!!game.hint(s))||(s.status==='won'&&s.score>=o.goal&&!s.shells.includes(1))||(s.status==='lost'&&!s.moves));
}
const slots=levels.map((_,i)=>valid(data.slots?.[i],i)?data.slots[i]:null);
state=slots[level]||game.create(levels[level]);
function save(){
 slots[level]=state;
 try{localStorage.setItem(key,JSON.stringify({level,slots,stars,sound,lang:ko?'ko':'en'}))}catch(e){canSave=false}
}
function tone(freq,seconds=.12,delay=0){
 if(!sound)return;
 try{
  context=context||new (window.AudioContext||window.webkitAudioContext)();
  if(context.state==='suspended')context.resume();
  const o=context.createOscillator(),v=context.createGain(),at=context.currentTime+delay;
  o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(freq*1.19,at+seconds);
  v.gain.setValueAtTime(.001,at);v.gain.exponentialRampToValueAtTime(.065,at+.009);v.gain.exponentialRampToValueAtTime(.0001,at+seconds);
  o.connect(v);v.connect(context.destination);o.start(at);o.stop(at+seconds);
 }catch(e){}
}
for(let i=0;i<18;i++){
 const b=document.createElement('i');b.style.cssText='left:'+Math.random()*100+'%;width:'+(3+Math.random()*16)+'px;aspect-ratio:1;animation-duration:'+(9+Math.random()*13)+'s;animation-delay:-'+Math.random()*19+'s';$('foam').append(b);
}
const row=i=>Math.floor(i/7),col=i=>i%7,adjacent=(i,j)=>Math.abs(row(i)-row(j))+Math.abs(col(i)-col(j))===1;
function hintCopy(){
 if(!canSave)return t('저장이 꺼져 있어요. 지금 열린 화면에서만 기록이 유지됩니다.','Storage unavailable. Keep this screen open to continue.');
 if(aim)return t('한 칸을 골라 가로와 세로를 함께 지워요!','Tap a tile to sweep its row and column!');
 if(state.moves===levels[level].moves&&level===0)return t('빛나는 두 친구를 서로 바꿔 보세요!','Swap the two glowing friends to make a line of three!');
 if(state.charge===6)return t('해류가 찼어요! 한 줄씩 십자로 지워 보세요.','Tide ready! Sweep a row and column for free.');
 if(state.shells.includes(1))return t('분홍색 칸에서 셋을 맞춰 진주를 모아요.','Match on pink tiles to collect every pearl.');
 return t('같은 친구를 가로나 세로로 셋 이상 맞춰요.','Swap neighbors to line up three or more matching friends.');
}
function say(word,ms=2300){
 clearTimeout(timer);$('tip').textContent=word||hintCopy();
 if(word)timer=setTimeout(()=>{$('tip').textContent=hintCopy()},ms);
}
function label(id,value){$(id).title=value;$(id).setAttribute('aria-label',value)}
function chromeUI(){
 document.documentElement.lang=ko?'ko':'en';document.title=t('버블리프 · 진주길','Bubble Reef · Pearl Path');
 document.body.dataset.sea=zone();
 $('pal').src='assets/pal'+zone()+'.webp';
 $('mapWord').textContent=t('진주길','Map');label('mapKey',t('진주길 지도','Pearl map'));
 $('lang').textContent=t('EN','한국어');label('lang',t('English','한국어'));
 $('audioKey').innerHTML=icon(sound?'sound':'mute');label('audioKey',sound?t('소리 끄기','Mute'):t('소리 켜기','Enable sound'));
 label('pauseKey',t('일시정지','Pause'));
 $('location').textContent=zones()[zone()];$('level').textContent=t('탐험 ','Dive ')+String(level+1).padStart(2,'0')+' / 12';
 $('movesWord').textContent=t('남은 횟수','Moves');$('scoreWord').textContent=t('목표 점수','Score goal');
 $('hint').querySelector('span').textContent=t('힌트','Hint');
 $('tideWord').textContent=t('해류','Tide');label('collect',t('남은 진주','Pearls left'));
 grid.setAttribute('aria-label',t('바다 친구 7×7 퍼즐','7 by 7 ocean puzzle'));
}
function stats(s){
 $('score').textContent=(s.totalBefore??s.score).toLocaleString('en-US');$('goal').textContent='/ '+s.goal.toLocaleString('en-US');
 $('progress').style.width=Math.min(100,s.score/s.goal*100)+'%';
 $('left').textContent=s.shells.reduce((a,b)=>a+b,0);$('moves').textContent=s.moves;
 $('charge').textContent=s.charge+'/6';$('cells').innerHTML=Array.from({length:6},(_,i)=>'<i class="'+(i<s.charge?'lit':'')+'"></i>').join('');
 $('tide').classList.toggle('ready',s.charge===6);$('tide').classList.toggle('aiming',aim);
 $('tide').setAttribute('aria-pressed',String(aim));
}
function draw(s){
 stats(s);
 const sp=ko?['','가로 파도','세로 파도','십자 파도']:['','row','column','cross'];
 tiles.forEach((tile,i)=>{
  tile.className='tile'+(s.shells[i]?' shell':'')+(selected===i?' selected':'')+(hinted.includes(i)?' suggested':'');
  const piece=tile.firstChild,src='assets/friend-'+pictures[s.board[i]]+'.webp';
  if(piece.firstChild.getAttribute('src')!==src)piece.firstChild.src=src;
  if(s.special[i])piece.dataset.sp=s.special[i];else delete piece.dataset.sp;
  tile.setAttribute('aria-label',[row(i)+1,col(i)+1,names()[s.board[i]],sp[s.special[i]],s.shells[i]?t('진주','pearl'):''].filter(Boolean).join(' '));
  tile.setAttribute('aria-pressed',String(selected===i));tile.tabIndex=i===focused?0:-1;
 });
}
function resetSelection(){hinted=[];selected=-1;aim=false;gesture=null}
function show(){
 clearTimeout(noticeId);$('popup').hidden=true;resetSelection();if(level===0&&state.moves===levels[0].moves)hinted=game.hint(state)||[];
 chromeUI();draw(state);say();if(state.status!=='playing')finish();
}
function load(i,reset=false){
 modal.close();level=i;state=(!reset&&slots[i])||game.create(levels[i]);focused=0;save();show();
}
function hint(){
 if(busy)return;resetSelection();
 const pairs=game.choices(state);
 const best=pairs.map(pair=>{
  const wave=game.swap(state,...pair).frames[0];
  return {pair,n:wave.cleared.reduce((a,i)=>a+1+state.shells[i]*5,0)};
 }).sort((a,b)=>b.n-a.n)[0];
 if(best)hinted=best.pair;draw(state);tone(580);say(t('빛나는 두 친구를 서로 바꿔요.','Swap the two glowing friends.'));
}
function ready(){
 if(busy)return;
 if(state.charge<6){say(t('성공한 교환마다 한 칸, 3·6콤보에 한 칸 더 채워요.','Each swap fills one bar. Get a bonus at 3× and 6×!'));return}
 const prev=aim;resetSelection();aim=!prev;draw(state);say();tone(410);
}
const sleep=ms=>new Promise(r=>setTimeout(r,reduce?0:ms));
function tween(el,frames,ms){
 if(!reduce&&el.animate)el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.75,.4,1)'});
}
function drift(k,x,y,reverse=false){
 const a='translate('+x*100+'%,'+y*100+'%)';
 tween(tiles[k].firstChild,reverse?[{transform:'none'},{transform:a},{transform:'none'}]:[{transform:'none'},{transform:a}],reverse?230:146);
}
function spray(k){
 if(reduce)return;
 for(let n=0;n<4;n++){
  const p=document.createElement('div');p.className='particle';
  p.style.left=(2.2+13.7*(col(k)+.5)-1)+'%';p.style.top=(2.2+13.7*(row(k)+.5)-1)+'%';
  if(n%2)p.style.background='#ffe886';
  $('oyster').appendChild(p);
  tween(p,[{transform:'scale(.45)'},{transform:'translate('+(Math.random()*80-40)+'px,'+(Math.random()*62-42)+'px) scale(1.2)',opacity:0}],360);
  setTimeout(()=>p.remove(),350);
 }
}
function floating(s){
 clearTimeout(noticeId);const e=$('popup');e.textContent=s;e.hidden=false;
 tween(e,[{transform:'scale(.55) rotate(-5deg)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],220);
 noticeId=setTimeout(()=>e.hidden=true,550);
}
async function play(i,j){
 if(busy||state.status!=='playing')return;
 const useTide=j===undefined;
 const action=useTide?game.tide(state,i):game.swap(state,i,j);
 busy=true;resetSelection();draw(state);
 if(!useTide){
  drift(i,col(j)-col(i),row(j)-row(i),!action);drift(j,col(i)-col(j),row(i)-row(j),!action);
  tone(action?390:150,.09);
 }
 if(!action){
  say(t('줄이 만들어지지 않았어요. 남은 횟수는 그대로예요!','No line yet. That didn’t cost a move!'));await sleep(235);busy=false;return;
 }
 state=action.state;save();
 try{
  if(!useTide)await sleep(141);
  for(const [index,frame] of action.frames.entries()){
   draw(frame);const ms=index<3?195:135;
   const next=action.frames[index+1]||state;
   tone(480*Math.pow(1.12,Math.min(index,7)),.19);
   if(index>0)floating((index+1)+t(' 콤보!','× combo!'));
   else if(useTide)floating(t('해류!','Tide!'));
   else if(frame.born.length)floating(t('파도 생성!','Wave!'));
   for(const k of frame.cleared){
     spray(k);tween(tiles[k].firstChild,[{transform:'scale(1)'},{transform:'scale(1.24)'},{transform:'scale(.05)',opacity:0}],ms);
   }
   await sleep(ms-5);draw(next);
   frame.from.forEach((src,k)=>{
    if(src===k)return;
    tween(tiles[k].firstChild,[{transform:'translateY('+(row(src)-row(k))*100+'%)'},{transform:'translateY(5%)'},{transform:'none'}],ms+40);
   });
   await sleep(ms+40);
  }
 }finally{busy=false;draw(state)}
 if(state.status!=='playing'){finish();return}
 if(action.frames.some(f=>f.shuffled))say(t('맞출 수 있는 줄이 없어 다시 섞었어요.','No moves left, so the board shuffled.'));
 else if(action.frames.some(f=>f.born.length))say(t('표시가 붙은 친구를 맞추면 파도가 나가요!','Match a marked friend to send a wave through the board.'));
 else say();
}
function choose(i){
 if(busy||modal.open)return;
 if(aim)return play(i);
 if(selected>=0&&adjacent(i,selected))return play(selected,i);
 selected=selected===i?-1:i;hinted=[];draw(state);tone(310,.08);
 if(selected>=0)say(t('바로 옆이나 위아래 친구를 골라요.','Choose a neighbor above, below or beside it.'));
 else say();
}
for(let i=0;i<49;i++){
 const el=document.createElement('button');el.className='tile';el.dataset.index=i;
 el.innerHTML='<span><img alt="" draggable="false"></span>';
 el.addEventListener('click',e=>{if(!e.detail)choose(i)});
 el.addEventListener('pointerdown',e=>{
   if(busy||!e.isPrimary||e.button!==0)return;
   e.preventDefault();el.setPointerCapture(e.pointerId);gesture={x:e.clientX,y:e.clientY,i,id:e.pointerId};focused=i;
 });
 el.addEventListener('pointerup',e=>{
  if(busy||!gesture||gesture.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
  if(aim||Math.max(Math.abs(dx),Math.abs(dy))<el.clientWidth*.25){choose(i);return}
  const j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*7);
  if(j>=0&&j<49&&adjacent(i,j))play(i,j);
 });
 el.onpointercancel=()=>{gesture=null};
 el.onpointerenter=()=>{if(aim)tiles.forEach((a,j)=>a.classList.toggle('cross',col(i)===col(j)||row(i)===row(j)))};
 el.onpointerleave=()=>{if(aim)tiles.forEach(a=>a.classList.remove('cross'))};
 el.onkeydown=e=>{
  if(busy)return;const d={ArrowUp:-7,ArrowDown:7,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(d){e.preventDefault();const j=i+d;if(j>=0&&j<49&&adjacent(i,j)){focused=j;draw(state);tiles[j].focus({preventScroll:true})}}
 };
 grid.appendChild(el);tiles.push(el);
}
function panel(title,body,actions,compact=false){
 const area=$('inner');
 area.innerHTML='<h2 id="title">'+title+'</h2>'+body;
 const group=document.createElement('div');group.className='dialogButtons'+(compact?' pair':'');
 actions.forEach(([text,fn],i)=>{
   const b=document.createElement('button');b.textContent=text;if(!i)b.className='sun';
   b.onclick=()=>{tone(440);fn()};group.append(b);
 });
 area.append(group);if(!modal.open)modal.showModal();modal.scrollTop=0;
}
async function shareResult(){
 const url='https://mjyoo2.github.io/bubble-reef/pearl/?lang='+(ko?'ko':'en');
 const message=t('버블리프 진주길 '+(level+1)+'번째 탐험에서 '+state.score+'점을 냈어요. 저보다 높은 점수에 도전해 보세요!','I scored '+state.score+' in Dive '+(level+1)+' of Bubble Reef: Pearl Path. Can you beat it?');
 const button=$('inner').querySelector('button:last-child');
 try{
  if(navigator.share){await navigator.share({title:document.title,text:message,url});return}
  await navigator.clipboard.writeText(message+' '+url);
  button.textContent=t('기록과 링크 복사 완료','Link & score copied');
 }catch(e){
  if(e.name==='AbortError')return;
  const text=document.createElement('p');text.textContent=message+' '+url;text.style.overflowWrap='anywhere';button.replaceWith(text);
 }
}
const close=()=>modal.close(),art=()=>'<img class="face" src="assets/pal'+zone()+'.webp" alt="">';
const retry=()=>load(level,true);
const rating=n=>'<div class="achieved" aria-label="'+n+' / 3">'+[0,1,2].map(i=>'<span class="'+(i<n?'':'empty')+'">'+icon('star')+'</span>').join('')+'</div>';
function trail(){
 if(busy)return;
 const count=stars.reduce((a,b)=>a+b,0);
 panel(t('진주길','Pearl Path')+' · '+count+'/36',zones().map((name,r)=>'<section class="island" style="--pic:url(assets/'+['reef','sea1','sea2'][r]+'.webp)"><h3>'+name+'</h3>'+[0,1,2,3].map(i=>{
  const idx=r*4+i,locked=idx>0&&!stars[idx-1];
  return '<button data-go="'+idx+'" '+(locked?'disabled':'')+' class="'+(idx===level?'sun':'')+'">'+(idx+1)+rating(stars[idx])+'</button>';
 }).join('')+'</section>').join('')+'<small>'+t('한 판을 깨면 다음 길이 열려요.','Beat a dive to unlock the next stop.')+'</small>',[[t('돌아가기','Back'),state.status==='playing'?close:finish]]);
 for(const btn of $('inner').querySelectorAll('[data-go]'))btn.onclick=()=>{const i=+btn.dataset.go;load(i,slots[i]?.status!=='playing')};
}
function help(){
 panel(t('게임 방법','How to play'),art()+'<p>'+t('옆 칸으로 밀거나 두 친구를 차례로 누르세요. 가로세로로 셋 이상 맞춰 목표 점수를 채우고, 분홍색 칸의 진주를 모두 모아요.','Swipe or tap neighbors to swap. Line up at least three. Reach the score goal and match on every pink tile to collect its pearl.')+'</p><p>'+t('넷은 한 줄, 다섯이나 T·L자는 십자 파도를 만들어요. 표시가 붙은 친구를 다시 맞춰 터뜨려요.','Four creates a line wave. Five, T and L shapes create a cross. Match the marked friend to set it off.')+'</p><p>'+t('교환할 때마다 한 칸, 3·6콤보에 한 칸씩 더 채워요. 6칸이 차면 해류를 눌러요. 남은 횟수를 쓰지 않고 십자로 지워요.','One bar per swap, plus one at 3× and 6×. At six, tap Tide. Choose a tile to clear a cross without spending a move.')+'</p><small>'+t('방향키 + 스페이스 · H 힌트 · W 해류','Arrows + Space · H Hint · W Tide')+'</small>',[[t('계속하기','Continue'),close]]);
}
function pause(){
 if(busy)return;
 panel(zones()[zone()]+' · '+(level+1),art()+'<p>'+t('점수 ','Score ')+state.score+' / '+state.goal+'</p><small>'+t('진주는 분홍색 칸에서 맞추면 얻을 수 있어요.','Make a match on each pink square to collect its pearl.')+'</small>',[
 [t('계속하기','Resume'),close],[t('게임 방법','How to play'),help],[t('진주길 지도','Pearl map'),trail],
 [t('다시 시작','Restart'),()=>panel(t('다시 시작할까요?','Restart this dive?'),'<p>'+t('이번 판의 점수만 초기화돼요.','Your stars will be kept.')+'</p>',[[t('계속하기','Continue'),close],[t('다시 시작','Restart'),retry]])]]);
}
function finish(){
 const ok=state.status==='won',last=level===11,n=ok?1+(state.score>=state.goal*1.25)+(state.score>=state.goal*1.6):0;
 stars[level]=Math.max(stars[level],n);save();
 if(ok){tone(445,.18);tone(595,.16,.1);tone(795,.28,.2)}
 const left=state.shells.filter(Boolean).length;
 const actions=ok&& !last?[[t('다음 탐험','Next dive'),()=>load(level+1,slots[level+1]?.status!=='playing')]]:[];
 actions.push([t('한 번 더','Play again'),retry],[t('진주길 지도','Pearl map'),trail]);
 if(ok&&!safeFile)actions.push([t('기록 공유','Share score'),shareResult]);
 panel(ok?(last?t('세 바다 완주!','All seas explored!'):t('탐험 성공!','Dive complete!')):t('아깝다!','So close!'),
  art()+rating(n)+'<strong>'+state.score.toLocaleString()+' / '+state.goal.toLocaleString()+'</strong><p>'+
  (ok?t('별 두 개는 ','Two stars at ')+Math.ceil(state.goal*1.25)+t('점, 세 개는 ',' · three at ')+Math.ceil(state.goal*1.6)+t('점이에요.','.'):(left?t('남은 진주 '+left+'개를 분홍색 칸에서 모아 보세요.','Collect the last '+left+' pearls on pink tiles.'):t('목표까지 '+(state.goal-state.score)+'점 남았어요.','You needed '+(state.goal-state.score)+' more points.')))+'</p>',actions,true);
 if(ok&&!safeFile&&/^https?:$/.test(location.protocol)&&navigator.onLine){
  const a=document.createElement('a');a.id='trenchChallenge';
  a.textContent=t('다른 퍼즐 도전 · 17번 안에 3콤보 ↗','Try a new puzzle · 3× in 17 drops ↗');
  a.href='https://mjyoo2.github.io/bubble-reef/trails/?lang='+(ko?'ko':'en')+'&dive=3';
  a.target='_blank';a.rel='noopener noreferrer';$('inner').append(a);
 }
}
modal.addEventListener('cancel',e=>{if(state.status!=='playing')e.preventDefault()});
$('mapKey').onclick=trail;$('hint').onclick=hint;$('tide').onclick=ready;$('pauseKey').onclick=pause;
$('audioKey').onclick=()=>{sound=!sound;chromeUI();save();tone(560)};
$('lang').onclick=()=>{ko=!ko;chromeUI();draw(state);say();save()};
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||busy||modal.open)return;
 switch(e.key.toLowerCase()){
  case 'h':hint();break;case 'w':ready();break;case 'p':pause();break;
  case 'escape':resetSelection();draw(state);say();break;
  case 'arrowleft':case 'arrowright':case 'arrowup':case 'arrowdown':
   if(!grid.contains(e.target)){e.preventDefault();tiles[focused].focus({preventScroll:true})}break;
 }
});
show();
if('serviceWorker' in navigator&&location.protocol!=='file:'&&!safeFile)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
