'use strict';
const slots=['武器','鎧','指輪','護符'];
const rarity=['コモン','レア','エピック','伝説'];
const sets=[
  {name:'紅蓮',icon:'fire',color:'#ff9774',pair:'3撃ごとに炎撃（ダメージ2.5倍）',full:'2撃ごとに炎撃（ダメージ3倍）'},
  {name:'蒼月',icon:'moon',color:'#77c6ff',pair:'戦闘開始時に最大HPの20%の障壁',full:'戦闘開始時に最大HPの45%の障壁'},
  {name:'翠風',icon:'wind',color:'#65deb3',pair:'与えたダメージの15%を吸収',full:'与えたダメージの32%を吸収'}
];
const stats=['攻撃','防御','会心率','最大HP'];
const gearNames=[['紅蓮の剣','炎獄の鎧','焔の指輪','火竜の護符'],['月光の刃','蒼月の鎧','星雫の指輪','月影の護符'],['疾風の剣','古樹の鎧','翡翠の指輪','翠風の護符']];
const monsters=['黒衣の騎士','宵闇の死神','銀狼','血溜まり','紅翼の魔獣','黒冠の王',
  ...["ミノタウロス","ケンタウロス","グリフォン","ペガサス","ケルベロス","ヒュドラ","メデューサ","ヴァンパイア","リッチ","デスナイト","デュラハン","ハーピー","サイクロプス","トロール","インプ","コボルト","リザードマン","オーガ","ダークエルフ","キメラ","マンティコア","スフィンクス","コカトリス","ベヒーモス","リヴァイアサン","フェンリル","炎スライム","氷スライム","毒スライム","銀スライム","黄金スライム","ミミック","浮遊魔眼","レイス","バンシー","グール","骸骨弓兵","骸骨騎士","ゴブリン斥候","ゴブリン呪術師","オーク戦士","闇魔導士","ヘルハウンド","ボーンドラゴン","鉄のゴーレム","水晶ゴーレム","動く鎧","影の魔物","大クモ","人食い花","魔王","大悪魔","古竜","堕天使","虚空の覇者"]];
// Rows are encounters in order. One new block is evaluated at a time.
const ranks=[
  [1,3,2,4,5],
  ...[[37,38,33,14,52],[26,27,28,30,45],[40,39,46,36,9],[15,16,17,48,0],[13,12,22,49,23],[11,2,3,19,24],[35,34,10,41,8],[20,1,21,6,5],[4,18,42,7,25],[31,44,29,43,50],[32,47,51,53,54]].map(row=>row.map(i=>i+6))
];
// Floors and the exponents derived from them are arbitrary precision. A room
// needs no array of earlier rooms, including when returning to an old gate.
const sector=f=>(f-1n)/100n;
const position=f=>Number((f-1n)%100n);
const power=f=>sector(f)*3n;
const factor=f=>10**(.03*position(f));
const aura=f=>3n*((f-1n)/10n);
const bossFloor=f=>(sector(f)+1n)*100n;
const place=f=>f.toLocaleString('en-US');
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const rand=n=>Math.floor(Math.random()*n);
const discovered=g=>Object.keys(g.dex).length;
const loreBonus=g=>Math.floor(discovered(g)/10)*5;
const deathBonus=g=>g.deaths*4;
const areas=['月影の城壁','霧の回廊','忘却の聖堂','星詠みの庭','黒月の玉座'];
const skillNames=['剣術','堅守','生命力'];
const curseNames=['会心率','最大HP','攻撃','レア率','呪い率'];
const curseAmounts=[3,10,8,5,6];
const zeros=()=>[0,0,0,0,0];
function speciesAt(f){
  if(f%100n===0n)return ranks[Number(sector(f)%12n)][4];
  const block=(f-1n)/5n,loop=block/12n,slot=Number((f-1n)%5n);
  return ranks[Number((block+loop*7n)%12n)][slot===4?4:(slot+Number(loop%4n))%4];
}
function fmt(x,exp=0n){
  if(!x)return '0';
  const mag=Math.abs(x),order=Math.floor(Math.log10(mag)),digits=exp+BigInt(order);
  if(digits<4n)return Math.round(x*10**Number(exp)).toLocaleString('en-US');
  const units=['','万','億','兆','京','垓','秭','穣','溝','澗','正','載','極'];
  if(digits<52n){
    let i=Number(digits/4n),v=+(mag*10**(Number(exp)-4*i)).toPrecision(4);
    if(v>=10000){v/=10000;i++}
    if(i<units.length)return (x<0?'-':'')+v+units[i];
  }
  const m=+(mag/10**order).toPrecision(4);
  return (x<0?'-':'')+(m>=10?1:m)+'e+'+(digits+(m>=10?1n:0n));
}
// Compare mantissas in a common unit. Deliberately discard contributions below
// display precision. Never raise 10 to an unbounded exponent.
function shift(x,delta){
  if(!x||delta < -24n)return 0;
  return x*10**Number(delta>24n?24n:delta);
}
function note(g,text,type=''){
  g.logs.unshift({f:g.floor,text,type});g.logs.length=Math.min(48,g.logs.length);
}
function counts(equip){return sets.map((s,i)=>equip.filter(it=>it.set===i).length)}
function curseCount(it){return it.curses.reduce((a,b)=>a+b,0)}
function curseTotals(equip){
  const v=zeros();
  for(const item of equip)for(let i=0;i<5;i++)v[i]+=item.curses[i]*curseAmounts[i];
  return v;
}
function probabilities(equip){
  const b=curseTotals(equip);
  return {rare:Math.min(98,32+b[3]),curse:Math.min(95,30+b[4])};
}
// The tuple (slot, school, source floor, rarity) defines the entire base.
// Only curse stacks change on an individual piece. No rolled base values.
function baseValue(it){
  if(it.empty)return 0;
  if(it.set===-1)return [5,2,2,10][it.slot];
  const weight=[[1.12,.94,1,.97],[.96,1.15,.96,1],[1,1,1.09,1.13]][it.set][it.slot];
  const tier=[1,1.38,1.88,2.65][it.rank];
  if(it.slot===2){
    // Keep crit growth continuous across each 100-floor boundary.
    const n=it.level+1n,skip=Math.max(0,n.toString(2).length-48);
    const logLevel=skip+Math.log2(Number(n>>BigInt(skip)));
    return Math.round((5+.45*logLevel)*weight*tier);
  }
  return Math.round([11,6,0,42][it.slot]*weight*tier*factor(it.level));
}
function gear(slot,set,rank,level,curses=zeros()){
  return {slot,set,rank,level,curses};
}
const empty=slot=>({...gear(slot,-1,0,1n),empty:true});
function itemName(it){
  if(it.empty)return '装備なし';
  return it.set<0?['欠けた黒剣','錆びた鎧','灰の指輪','骨の護符'][it.slot]:gearNames[it.set][it.slot];
}
function statsAt(g,equip=g.equip){
  const b=curseTotals(equip),rank=Math.log2(g.level);
  const p=power(g.floor),k=factor(g.floor);
  const values=[(12+rank*1.9+3*g.perks[0])*k,(2+rank*.7+2*g.perks[1])*k,5,(100+rank*10+15*g.perks[2])*k];
  const exp=[p,p,0n,p];
  for(const it of equip){
    const i=it.slot,other=i===2?0n:power(it.level);
    const unit=other>exp[i]?other:exp[i];
    values[i]=shift(values[i],exp[i]-unit)+shift(baseValue(it),other-unit);
    exp[i]=unit;
  }
  values[0]*=(1+(loreBonus(g)+deathBonus(g)+b[2])/100);
  values[2]=Math.min(90,values[2]+b[0]);
  values[3]*=(1+(deathBonus(g)+b[1])/100);
  return {v:values.map(x=>Math.round(x)),exp,b,...probabilities(equip)};
}
function valueLabel(profile,i,f){
  return i===2?profile.v[i]+'%':fmt(profile.v[i],profile.exp[i]+aura(f));
}
function hpLabel(g,a=statsAt(g)){return fmt(Math.max(g.hp>0?1:0,Math.round(g.hp*a.v[3])),a.exp[3]+aura(g.floor))}
function alternate(g,item){
  const eq=g.equip.slice();eq[item.slot]=item;return eq;
}
function assess(g,it){
  const alt=alternate(g,it),old=statsAt(g),fresh=statsAt(g,alt);
  const delta=fresh.v.map((n,i)=>Math.log(n/old.v[i])+Number(clampExp(fresh.exp[i]-old.exp[i]))*Math.LN10);
  const before=counts(g.equip),after=counts(alt);
  const setPower=ns=>ns.reduce((v,n)=>v+(n===4?.46:n>=2?.2:0),0);
  const bonus=(fresh.rare-old.rare+fresh.curse-old.curse)*.003;
  const score=delta[0]+delta[1]*.43+delta[2]*.23+delta[3]*.58+setPower(after)-setPower(before)+bonus;
  const lower=delta.every(x=>x<=0)&&fresh.rare<=old.rare&&fresh.curse<=old.curse&&after.every((x,i)=>x<=before[i]);
  return {score,lower,old,fresh,delta,before,after};
}
function clampExp(exp){return exp>100n?100n:exp< -100n?-100n:exp}
function start(){
  const g={v:3,floor:1n,best:1n,checkpoint:1n,unlocked:1n,dex:{},kills:0,deaths:0,level:1,xp:0,gold:100,gems:1,perks:[0,0,0],pots:3,
    equip:[gear(0,-1,0,1n),gear(1,-1,0,1n),gear(2,0,0,1n),gear(3,2,0,1n)],
    pending:null,last:null,loss:'',hp:1,shield:0,streak:0,pause:false,speed:1,
    auto:false,recycle:true,autoHeal:true,autoRetry:true,light:false,sound:false,logs:[]};
  enter(g);return g;
}
function encode(g){return JSON.stringify(g,(_,v)=>typeof v==='bigint'?v.toString()+'n':v)}
function decode(raw){
  const data=JSON.parse(raw,(_,v)=>typeof v==='string'&&/^[0-9]+n$/.test(v)?BigInt(v.slice(0,-1)):v);
  if(!data)return start();
  if(data.v===3&&data.equip?.length===4&&typeof data.floor==='bigint'&&data.floor>=1n&&data.enemy)return data;
  if(data.v!==2||data.equip?.length!==4||!Array.isArray(data.bag))throw Error('未対応のセーブです');
  const g=start();
  for(const k of ['kills','deaths','level','xp','gold','gems','perks','pots','pause','speed','auto','recycle','autoHeal','autoRetry','light','sound','dex'])if(data[k]!=null)g[k]=data[k];
  g.floor=BigInt(data.floor);g.best=BigInt(data.best);
  g.checkpoint=g.unlocked=sector(g.best)*100n+1n;
  g.equip=data.equip.map((it,i)=>gear(i,it.set,it.rank,BigInt(it.level),[0,0,it.plus||0,0,0]));
  const gold=data.bag.reduce((v,it)=>v+5+it.rank*7+Math.ceil(it.level/2)+(it.plus||0)*8,0);
  g.gold+=gold;g.logs=[];enter(g);note(g,'旧装備を新仕様に移行。予備品は金貨 +'+gold+' に換算。','gold');return g;
}
function addCurse(it,which=rand(5)){it.curses[which]++;return which}
function newLoot(g,boss=false){
  if(g.kills===1&&g.floor===1n)return gear(0,0,1,1n,[0,0,1,0,0]);
  const odds=probabilities(g.equip);
  const rare=boss||rand(100)<odds.rare;
  const r=rand(100),rank=boss?(r<28?3:2):!rare?0:r<6?3:r<31?2:1;
  const it=gear(rand(4),rand(3),rank,g.floor);
  if(boss)addCurse(it);
  for(let k=0;k<4&&rand(100)<odds.curse;k++)addCurse(it);
  return it;
}
const salvage=it=>it.empty?0:5+it.rank*7+curseCount(it)*3;
function choose(g,wear){
  const it=g.pending;if(!it||g.phase!=='loot')return false;
  const old=g.equip[it.slot],dismantled=wear?old:it;
  if(wear)g.equip[it.slot]=it;
  const gain=salvage(dismantled);g.gold+=gain;
  g.last={it,wear,gain};g.pending=null;g.phase='next';g.delay=380;
  note(g,itemName(it)+(wear?'を装備':'を分解')+'。金貨 +'+gain,wear?'good':'');
  return true;
}
function decide(g){
  if(!g.pending)return;
  const info=assess(g,g.pending);
  if(g.auto)choose(g,info.score>0);
  else if(g.recycle&&info.lower)choose(g,false);
}
function receive(g,it){
  g.pending=it;g.phase='loot';decide(g);
}
function cost(it){return 85+curseCount(it)*85}
function inscribe(g,i){
  const it=g.equip[i];if(!it||it.empty||g.gold<cost(it)||g.pending)return false;
  g.gold-=cost(it);const k=addCurse(it);
  note(g,itemName(it)+'に呪い。'+curseNames[k]+' +'+curseAmounts[k]+'%','r2');return true;
}
function buy(g,i){
  const price=1+Math.floor(g.perks[i]/3);
  if(g.gems<price)return false;
  g.gems-=price;g.perks[i]++;note(g,skillNames[i]+'を強化。','good');return true;
}
function enter(g){
  const f=g.floor,boss=f%100n===0n,kind=boss?5:Number((f-1n)%4n)+1;
  const k=factor(f),t=position(f),d=1+.005*t+.14*Math.log2(sector(f).toString(2).length);
  const max=Math.round(k*(54+t*.57)*d*(boss?3.6:[1,1,.98,1.1,.9][kind]));
  g.enemy={kind,boss,species:speciesAt(f),hp:max,max,attack:Math.round(k*(9+t*.105)*d*(boss?1.32:1))};
  if(f>g.best)g.best=f;
  const frost=counts(g.equip)[1];g.shield=frost===4?.45:frost>=2?.2:0;
  g.streak=0;g.phase='player';g.delay=620;
  if(boss)note(g,'門番 '+monsters[g.enemy.species]+' が現れた。','gold');
}
function potion(g){
  if(!g.pots||g.hp<=0||g.hp>=1)return 0;
  g.pots--;const heal=Math.min(.55,1-g.hp);g.hp+=heal;
  note(g,'回復薬でHPを回復。','good');return heal;
}
function setCheckpoint(g,f){
  if(typeof f!=='bigint'||f<1n||f>g.unlocked||(f-1n)%100n!==0n)return false;
  g.checkpoint=f;return true;
}
function restart(g){
  if(g.pending)return false;
  g.floor=g.checkpoint;g.hp=1;g.pots=3;g.pause=false;g.loss='';g.last=null;enter(g);return true;
}
function victory(g){
  const {boss,species}=g.enemy;
  const coins=(8+Math.ceil(position(g.floor)/5)+(boss?200:0))*(species===36?10:1);
  const prior=loreBonus(g);g.dex[species]=(g.dex[species]||0)+1;
  if(loreBonus(g)>prior)note(g,'図鑑 '+discovered(g)+'種達成！ 攻撃 +'+loreBonus(g)+'%','good');
  g.gold+=coins;g.kills++;g.xp+=boss?5:1;
  const xp=4+Math.floor((g.level-1)/3),level=g.xp>=xp;
  if(level){g.xp-=xp;g.level++}
  if(boss){
    const gate=g.floor+1n;
    if(gate>g.unlocked){g.unlocked=gate;g.checkpoint=gate}
    g.gems+=5;g.pots=3;note(g,'門番を撃破。第'+place(gate)+'層が開通。月晶 +5','gold');
  }else if(g.floor%20n===0n){g.gems++;g.pots=Math.min(3,g.pots+1)}
  g.hp=level||boss?1:Math.min(1,g.hp+.115);g.phase='next';g.delay=boss?1550:525;
  const find=g.kills===1||boss||species===37||g.floor%3n===0n||g.equip.some(x=>x.empty);
  const item=find?newLoot(g,boss||species===37):null;
  if(item)receive(g,item);
  return {item,boss,level,coins};
}
function die(g){
  if(g.phase==='dead')return;
  g.hp=0;g.deaths++;g.gems++;g.phase='dead';g.delay=5000;g.loss='';
  const pool=g.equip.filter(x=>!x.empty&&curseCount(x)>0);
  if(pool.length&&rand(100)<15){
    const lost=pool[rand(pool.length)];
    g.equip[lost.slot]=empty(lost.slot);g.loss=itemName(lost);
    note(g,g.loss+'が呪いに呑まれた。','bad');
  }
  note(g,'死痕 '+g.deaths+'。攻撃・最大HPが永続的に +'+deathBonus(g)+'%。月晶 +1','r2');
}
function act(g){
  if(g.phase==='loot')return {type:'loot'};
  if(g.phase==='next'){g.floor++;enter(g);return {type:'step'}}
  if(g.phase==='dead'){if(g.autoRetry){restart(g);return {type:'step'}}return {type:'dead'}}
  const e=g.enemy,a=statsAt(g),[atk,def,crit,hp]=a.v,p=power(g.floor);
  if(g.phase==='player'){
    g.streak++;const [fire,,wind]=counts(g.equip);
    const hot=fire>=2&&g.streak%(fire===4?2:3)===0,critical=rand(100)<crit;
    const dmg=Math.max(1,Math.round(atk*(.92+Math.random()*.16)*(hot?(fire===4?3:2.5):1)*(critical?1.85:1)));
    const dealt=Math.min(e.hp,shift(dmg,a.exp[0]-p));
    const heal=wind>=2?Math.min(1-g.hp,shift(dealt,p-a.exp[3])/hp*(wind===4?.32:.15)):0;
    g.hp+=heal;e.hp=Math.max(0,e.hp-dealt);g.phase='enemy';g.delay=525;
    const win=e.hp===0?victory(g):null;
    return {type:'hit',dmg,exponent:a.exp[0]+aura(g.floor),hot,critical,heal,win};
  }
  const damage=Math.max(1,Math.round(e.attack*(.9+Math.random()*.2)-shift(def,a.exp[1]-p)*.76));
  const fraction=shift(damage,p-a.exp[3])/hp,absorbed=Math.min(g.shield,fraction);
  g.shield-=absorbed;g.hp=Math.max(0,g.hp-(fraction-absorbed));g.phase='player';g.delay=555;
  if(g.hp<=0)die(g);
  const heal=g.autoHeal&&g.hp<=.33?potion(g):0;
  return {type:'hurt',dmg:absorbed>=fraction?0:Math.round(damage*(1-absorbed/fraction)),exponent:p+aura(g.floor),absorbed,heal,dead:g.hp===0};
}
