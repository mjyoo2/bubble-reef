(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PearlGame=api;
})(globalThis,function(){
'use strict';
const all=Array.from({length:49},(_,i)=>i);
const row=i=>Math.floor(i/7), col=i=>i%7;
const valid=i=>Number.isInteger(i)&&i>=0&&i<49;
const edges=all.flatMap(i=>[[i,i+1],[i,i+7]].filter(([,j])=>valid(j)&&(j!==i+1||col(i)<6)));
function exchange(a,i,j){[a[i],a[j]]=[a[j],a[i]]}
function random(s,n){
  let x=s.seed=(s.seed+0x6d2b79f5)>>>0;
  x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);
  return Math.floor(((x^(x>>>14))>>>0)/4294967296*n);
}
const lines=all.slice(0,7).flatMap(n=>[all.filter(i=>row(i)===n),all.filter(i=>col(i)===n)]);
function runs(board){
  const groups=[];
  for(const line of lines){
    for(let i=0,j;i<7;i=j){
      for(j=i+1;j<7&&board[line[j]]===board[line[i]];j++);
      if(j-i>=3)groups.push(line.slice(i,j));
    }
  }
  return groups;
}
function legal(b,i,j){
  if(b[i]===b[j])return false;
  function check(k,c){
    for(const step of [1,7]){
      let len=1;
      for(const dir of [-step,step]){
        for(let q=k+dir;valid(q)&&(step===7||row(q)===row(k))&&b[q]===c;q+=dir)len++;
      }
      if(len>=3)return true;
    }
    return false;
  }
  exchange(b,i,j);const ok=check(i,b[i])||check(j,b[j]);exchange(b,i,j);return ok;
}
function choices(s){
  if(s.status!=='playing')return [];
  const b=s.board.slice();
  return edges.filter(([i,j])=>legal(b,i,j)).map(pair=>pair.slice());
}
function hint(s){return choices(s)[0]||null}
function deal(s){
  s.special=all.map(()=>0);
  // Fill top to bottom, rejecting any third identical tile in a line.
  for(let attempt=0;attempt<50;attempt++){
    const b=s.board=[];
    for(const i of all){
      let c=random(s,s.colors);
      while((col(i)>=2&&b[i-1]===c&&b[i-2]===c)||(i>=14&&b[i-7]===c&&b[i-14]===c))c=(c+1)%s.colors;
      b.push(c);
    }
    if(hint(s))return;
  }
  // Guaranteed playable pattern, including in the unlikely event of 50 dead boards.
  s.board=all.map(i=>(row(i)+col(i))%3);s.board[2]=0;s.board[8]=0;
}
function create({seed=1,colors=5,moves=16,goal=550,shells=0}={}){
  const s={seed:seed>>>0,colors:Math.min(6,Math.max(3,colors|0)),moves,goal,score:0,charge:0,status:'playing',
    special:all.map(()=>0),shells:all.map(()=>0)};
  deal(s);
  if(Array.isArray(shells))s.shells=all.map(i=>shells[i]?1:0);
  else{
    const slots=all.slice();
    for(let i=0;i<Math.min(49,shells);i++)s.shells[slots.splice(random(s,slots.length),1)[0]]=1;
  }
  return s;
}
function blast(i,type){
  return all.filter(k=>((type&1)&&row(i)===row(k))||((type&2)&&col(i)===col(k)));
}
function newSpecials(groups,priority,old){
  const counts=all.map(()=>0),born=new Map();
  for(const g of groups)for(const i of g)counts[i]++;
  for(const g of groups){
    const cross=g.find(i=>counts[i]>1);
    if(cross!==undefined){if(!old[cross])born.set(cross,3);continue}
    if(g.length<4)continue;
    const pos=priority.find(i=>g.includes(i)&&!old[i])??g[Math.floor(g.length/2)];
    if(!old[pos])born.set(pos,g.length>=5?3:(g[1]-g[0]===1?1:2));
  }
  return born;
}
const copy=s=>({...s,board:s.board.slice(),special:s.special.slice(),shells:s.shells.slice()});
function resolve(s,priority=[],initial=[]){
  const frames=[],usingTide=initial.length>0;
  while(true){
    const groups=runs(s.board);
    const hit=new Set([...initial,...groups.flat()]);initial=[];
    if(!hit.size)break;
    const born=newSpecials(groups,priority,s.special);priority=[];
    for(const i of hit)if(s.special[i])for(const k of blast(i,s.special[i])){hit.add(k);born.delete(k)}
    const score=hit.size*10*(frames.length+1);
    const frame={...copy(s),totalBefore:s.score,cleared:[...hit],score,from:all.slice(),born:[...born.keys()]};
    frames.push(frame);
    for(const i of hit){
      s.shells[i]=0;s.special[i]=born.get(i)||0;
      if(!born.has(i))s.board[i]=-1;
    }
    for(let x=0;x<7;x++){
      let dest=42+x;
      for(let src=dest;src>=0;src-=7){
        if(s.board[src]<0)continue;
        s.board[dest]=s.board[src];s.special[dest]=s.special[src];frame.from[dest]=src;dest-=7;
      }
      let above=x-7;
      for(;dest>=0;dest-=7){s.board[dest]=random(s,s.colors);s.special[dest]=0;frame.from[dest]=above;above-=7}
    }
    s.score+=score;
    if(!usingTide&&(frames.length===1||frames.length===3||frames.length===6))s.charge=Math.min(6,s.charge+1);
    if(frames.length>=40){deal(s);frame.shuffled=true;break}
  }
  s.status=s.score>=s.goal&&!s.shells.includes(1)?'won':s.moves<=0?'lost':'playing';
  if(s.status==='playing'&&!hint(s)){
    // Keep boosters attached to their original creatures while reshuffling.
    const b=s.board.slice(),sp=s.special.slice(),order=all.slice();
    for(let t=0;t<100;t++){
      for(let i=48;i>0;i--)exchange(order,i,random(s,i+1));
      s.board=order.map(i=>b[i]);
      if(!runs(s.board).length&&hint(s)){s.special=order.map(i=>sp[i]);break}
      if(t===99)deal(s);
    }
    frames[frames.length-1].shuffled=true;
  }
  return {state:s,frames};
}
function swap(s,i,j){
  if(!s||s.status!=='playing'||s.moves<1||!valid(i)||!valid(j)||Math.abs(row(i)-row(j))+Math.abs(col(i)-col(j))!==1)return null;
  const n=copy(s);
  if(!legal(n.board,i,j))return null;
  exchange(n.board,i,j);exchange(n.special,i,j);n.moves--;
  return resolve(n,[j,i]);
}
function tide(s,i){
  if(!s||s.status!=='playing'||s.charge!==6||!valid(i))return null;
  const n=copy(s);n.charge=0;return resolve(n,[],blast(i,3));
}
return {create,swap,tide,hint,choices,runs};
});
