'use strict';
const $=id=>document.getElementById(id);
const saveKey='moonfall.tower.v3';
let savedText=null,dirty=false,canSave=true;
function load(){
  try{
    savedText=localStorage.getItem(saveKey);
    // Keep the old key intact for players who want to reopen v2.
    return decode(savedText??localStorage.getItem('moonfall.tower.v2'));
  }catch{canSave=false;return start()}
}
let g=load(),tab='',gateTarget=g.checkpoint;
const stage=battlefield($('fx')),modal=$('modal');
let before=performance.now(),painted=before,lastSave=0,toastTimer,dropTimer,frame,redraw=true;
function changedElsewhere(){
  if(!canSave)return false;
  try{if(localStorage.getItem(saveKey)===savedText)return false}catch{return false}
  canSave=false;dirty=false;g.pause=true;
  if(!document.hidden)show('conflict');
  else document.addEventListener('visibilitychange',()=>show('conflict'),{once:true});
  return true;
}
function save(){
  if(!dirty||!canSave||changedElsewhere())return;
  try{const raw=encode(g);localStorage.setItem(saveKey,raw);savedText=raw;dirty=false}
  catch{canSave=false;toast('自動保存が利用できません')}
}
function toast(text){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').classList.add('visible');
  toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),1600);
}
const btn=(go,label,id='',css='normal',disabled=false)=>'<button class="'+css+'" data-go="'+go+'" data-id="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const tinyFloor=f=>String(f).length<=7?place(f):String(f).slice(0,2)+'…'+String(f).slice(-3);
const floorLabel=f=>tinyFloor(f)+'層';
const pic=it=>'<span class="pic r'+it.rank+'">'+(it.empty?ico('x'):pixel(it.slot,it.set))+'</span>';
const stamp=it=>it.set<0?'':'<span class="engrave" style="color:'+sets[it.set].color+'">'+ico(sets[it.set].icon,15)+sets[it.set].name+'</span>';
const itemBase=it=>it.empty?'補充待ち':stats[it.slot]+' +'+(it.slot===2?baseValue(it)+'%':fmt(baseValue(it),power(it.level)));
const curses=it=>it.curses.map((v,i)=>v?curseNames[i]+' +'+v*curseAmounts[i]+'%':'').filter(Boolean);
const mods=it=>curseCount(it)?'呪 '+curseCount(it):'無呪';
function itemText(it){
  return '<span class="info"><span class="title r'+it.rank+'">'+itemName(it)+'</span><span class="props">'+itemBase(it)+'　'+floorLabel(it.level)+'</span></span>';
}
function meter(id,value,max){
  const full=value+' / '+max;
  $(id).textContent=full.length>16?value:full;
  $(id).title=full;
}
function health(){
  const a=statsAt(g),e=g.enemy,ep=power(g.floor)+aura(g.floor);
  $('hp').style.width=100*g.hp+'%';$('ehp').style.width=100*e.hp/e.max+'%';
  meter('hpText',hpLabel(g,a),valueLabel(a,3,g.floor));
  meter('enemyHp',fmt(e.hp,ep),fmt(e.max,ep));
  $('guard').textContent=g.shield?'障壁 '+Math.ceil(g.shield*100)+'%':'';
  $('pot').disabled=!g.pots||g.hp<=0||!!g.pending;
  $('pot').classList.toggle('warn',g.hp<=.33&&g.pots>0);$('count').textContent='× '+g.pots;
}
function hud(){
  health();
  const e=g.enemy,area=Number(((g.floor-1n)/20n)%5n),goal=bossFloor(g.floor);
  $('level').textContent='Lv. '+fmt(g.level);
  $('monster').textContent=monsters[e.species];$('enemyLevel').textContent=e.boss?'BOSS':'Lv. '+tinyFloor(g.floor);
  $('enemyLevel').classList.toggle('boss',e.boss);
  $('floor').textContent='第 '+tinyFloor(g.floor)+' 層';$('area').textContent=areas[area];
  $('best').textContent=floorLabel(g.best);$('gold').textContent=fmt(g.gold);$('gems').textContent=fmt(g.gems);
  $('floor').classList.toggle('long',tinyFloor(g.floor).length>4);
  $('floor').title='第'+place(g.floor)+'層';
  $('pauseMark').hidden=!g.pause||g.phase==='dead'||!!g.pending;
  $('pause').innerHTML=ico(g.pause?'play':'pause',17);
  $('pause').setAttribute('aria-label',g.pause?'再開':'一時停止');
  document.querySelectorAll('[data-go=speed]').forEach(b=>{
    b.classList.toggle('chosen',Number(b.dataset.id)===g.speed);
    b.setAttribute('aria-pressed',String(Number(b.dataset.id)===g.speed));
  });
  $('back').style.filter=['none','hue-rotate(-16deg)','hue-rotate(-34deg)','saturate(.53)','saturate(1.23)'][area];
  $('gate').innerHTML=ico('repeat',15)+'再開 '+floorLabel(g.checkpoint)+ico('down',15);
  $('marks').innerHTML=ico('skull',16)+'死痕 '+fmt(g.deaths);
  $('goal').textContent=e.boss?'門番出現':'ボスまで '+(goal-g.floor)+' 層';
  $('bossTrack').style.setProperty('--progress',(position(g.floor)+1)+'%');
  $('road').innerHTML=ico('skull',16)+' 門番　'+floorLabel(goal);
  $('fail').hidden=g.phase!=='dead';
  if(g.phase==='dead')$('fail').innerHTML='<h2>第'+floorLabel(g.floor)+'で力尽きた</h2><p>死痕 '+g.deaths+'　攻撃・最大HP +'+deathBonus(g)+'%　月晶 +1</p><small class="'+(g.loss?'bad':'')+'">'+(g.loss?g.loss+'を喪失':'装備は無事だった')+'</small><div class="row">'+btn('gate','再開地点')+btn('retry',floorLabel(g.checkpoint)+'から再挑戦','','primary')+'</div>'+(g.autoRetry?'<small id="retryWait"></small>':'');
  $('audio').innerHTML=ico(g.sound?'sound':'mute',21);
  $('audio').setAttribute('aria-pressed',String(g.sound));
}
function equipped(){
  const a=statsAt(g),icons=['sword','shield','crit','heart'],colors=['#fc9c81','#9bbbef','#ffda84','#f07083'];
  $('stats').innerHTML=a.v.map((v,i)=>'<span class="stat"><i style="color:'+colors[i]+'">'+ico(icons[i],16)+'</i><span>'+stats[i]+'</span><b>'+valueLabel(a,i,g.floor)+'</b></span>').join('');
  $('equipped').innerHTML=g.equip.map((it,i)=>btn('worn',pic(it)+itemText(it)+'<span class="brief">'+slots[i]+'</span><small class="curse '+(!curseCount(it)?'muted':'')+'">'+mods(it)+'</small>'+stamp(it),i,'item')).join('');
  const setList=counts(g.equip).map((num,i)=>'<span class="tag '+(num>=2?'lit':'')+'" style="color:'+sets[i].color+'">'+ico(sets[i].icon,14)+sets[i].name+' '+num+'</span>');
  $('sets').innerHTML=setList.join('')+'<small>レア '+a.rare+'%　呪い '+a.curse+'%</small>';
}
function detail(it,caption,tappable=false){
  const mods=curses(it),hint=mods.length>1?mods[0]+'　他'+(mods.length-1):mods[0]||'呪いなし';
  const open=tappable?'<button data-go="compare"':'<div';
  return open+' class="choice r'+it.rank+'"><small>'+caption+'<b>'+(it.empty?'空き':rarity[it.rank])+'</b></small><div class="name">'+pic(it)+'<strong>'+itemName(it)+'</strong></div><div class="baseline">'+itemBase(it)+'</div><div class="school">'+stamp(it)+' '+(it.empty?'':floorLabel(it.level))+'</div><div class="glyphs">'+(mods.length?mods.map(v=>'<span>'+v+'</span>').join(''):'<span class="muted">呪いなし</span>')+'</div>'+(tappable?'<div class="hint">'+hint+'</div></button>':'</div>');
}
function decision(){
  const box=$('decision'),it=g.pending;
  $('loot').classList.toggle('choosing',!!it);
  if(it){
    const old=g.equip[it.slot],r=assess(g,it);
    const delta=r.delta.map((v,i)=>{
      if(!v)return '';
      const text=i===2?(r.fresh.v[i]-r.old.v[i])+'pt':Math.abs(v)>5?(v>0?'大幅増':'大幅減'):(Math.expm1(v)*100).toFixed(1).replace(/\.0$/,'')+'%';
      return '<span class="'+(v>0?'good':'bad')+'">'+stats[i]+' '+(v>0&&v<=5?'+':'')+text+'</span>';
    });
    for(let i=0;i<3;i++){
      const a=r.before[i],b=r.after[i];
      if(Math.floor(a/2)!==Math.floor(b/2))delta.push('<span class="'+(a<b?'good':'bad')+'">'+sets[i].name+' '+a+'→'+b+'</span>');
    }
    for(const [key,title] of [['rare','レア率'],['curse','呪い率']]){
      const change=r.fresh[key]-r.old[key];
      if(change)delta.push('<span class="'+(change>0?'good':'bad')+'">'+title+' '+(change>0?'+':'')+change+'pt</span>');
    }
    const summary=delta.filter(Boolean).join('')||'能力に変化なし';
    box.innerHTML='<div class="pair">'+detail(old,'装備中',true)+detail(it,'入手品',true)+'</div><button class="delta" data-go="compare"><span class="summary">'+summary+'</span><b>詳細 ›</b></button><div class="actions">'+btn('keep','今のまま <small>+'+salvage(it)+' G</small>')+btn('take','交換する <small>+'+salvage(old)+' G</small>','','primary')+'</div>';
    return;
  }
  const recent=g.logs.slice(0,3).map(l=>'<div class="entry"><small>'+floorLabel(l.f)+'</small><span class="'+l.type+'">'+l.text+'</span></div>').join('');
  box.innerHTML='<div class="waiting"><div class="message">'+ico('blades',22)+'<strong>'+(g.phase==='dead'?'再挑戦を待っています':g.auto?'自動で装備を選別中':'戦利品を探索中')+'</strong></div><p>'+(g.phase==='dead'?'死痕により攻撃・最大HPが合計で +'+deathBonus(g)+'%':g.auto?'評価が上がる品に交換し、残りは金貨に変換します。':'入手時に戦闘が止まります。残す装備を選んでください。')+'</p><div class="recent">'+recent+'</div></div>';
}
function refresh(){
  hud();equipped();decision();dirty=true;redraw=true;
}
function journal(){
  return g.logs.map(l=>'<div class="entry"><small>'+floorLabel(l.f)+'</small><span class="'+l.type+'">'+l.text+'</span></div>').join('')||'まだ記録がありません。';
}
function bestiary(){
 const cards=ranks.flat().map((s,i)=>{
  const seen=g.dex[s]>0;
  const style=s<6?'background-image:var(--party);background-size:300% 200%;background-position:'+(s%3*50)+'% '+(s>2?100:0)+'%':'background-position:'+((s-6)%11*10)+'% '+(Math.floor((s-6)/11)*8/39*100)+'%';
  return '<div class="specimen"><i style="'+style+'" class="'+(seen?'known':'unknown')+'"></i><b>'+(seen?monsters[s]:'？？？')+'</b><small>'+(seen?'討伐 '+fmt(g.dex[s])+'体':(i+1)+'層で初登場')+'</small></div>';
 });
 return '<p>討伐 '+discovered(g)+' / 60 種　10種ごとに攻撃 +5%　現在 +'+loreBonus(g)+'%</p><div id="dex" class="collection">'+cards.join('')+'</div>';
}
function show(type,id=0){
  tab=type;modal.dataset.view=type;
  let heading='',content='';
  const purse='<p class="purse"><i>'+pixel('coin')+'</i>'+fmt(g.gold)+'<i>'+pixel('gem')+'</i>'+fmt(g.gems)+'</p>';
  if(type==='worn'){
    const it=g.equip[id];heading='装備中の'+slots[id];content=detail(it,'装備中')+'<p>入手階層　'+place(it.level)+'層</p>';
    if(it.set>=0)content+='<p>刻印「'+sets[it.set].name+'」は2個で'+sets[it.set].pair+'。</p>';
    if(!it.empty)content+='<div class="actions">'+btn('smith','呪いを刻む','','primary')+'</div>';
  }else if(type==='compare'&&g.pending){
    heading='交換後の能力';const a=assess(g,g.pending);
    content=stats.map((name,i)=>'<div class="entry">'+name+'　'+valueLabel(a.old,i,g.floor)+' → '+valueLabel(a.fresh,i,g.floor)+'</div>').join('');
    content+='<p>レア率 '+a.old.rare+'% → '+a.fresh.rare+'%　呪い率 '+a.old.curse+'% → '+a.fresh.curse+'%</p>';
    const old=g.equip[g.pending.slot];
    for(const [it,caption] of [[old,'装備中'],[g.pending,'入手品']]){
      content+='<div class="block"><strong>'+caption+'　'+itemName(it)+'</strong><p>'+itemBase(it)+'　'+(it.empty?'':place(it.level)+'層')+'</p><p class="curse">'+(curses(it).join(' / ')||'呪いなし')+'</p></div>';
    }
    a.after.forEach((v,i)=>{if(a.before[i]!==v)content+='<p>'+sets[i].name+'　'+a.before[i]+' → '+v+'個　'+(v<2?'効果なし':v===4?sets[i].full:sets[i].pair)+'</p>'});
    content+='<div class="actions compareActions">'+btn('keep','今のまま')+btn('take','交換する','','primary')+'</div>';
  }else if(type==='smith'){
    heading='呪鍛';content=purse+'<p>金貨で呪いを1つ刻みます。効果は重複します。死亡時は15%の確率で呪い付き装備を1つ失います。</p>';
    if(g.pending)content+='<p class="gold">先に戦利品を選んでください。</p>';
    content+=g.equip.map((it,i)=>'<div class="item">'+pic(it)+'<span class="info"><b>'+itemName(it)+'</b><span class="props">'+(curses(it).join(' / ')||'無呪')+'</span></span>'+btn('forge',it.empty?'空き':pixel('coin')+cost(it)+' 刻む',i,'normal forge',it.empty||!!g.pending||g.gold<cost(it))+'</div>').join('');
  }else if(type==='perks'){
    heading='死痕と永続強化';content=purse+'<p>死痕 '+fmt(g.deaths)+'　攻撃・最大HP +'+deathBonus(g)+'%</p><p>死亡するたびに攻撃と最大HPのボーナスが各4%増え、月晶を1個獲得。20層ごとに月晶 +1、100層ごとの門番は +5。</p>';
    content+=g.perks.map((v,i)=>{
      const price=1+Math.floor(v/3);
      return '<div class="item"><span class="info"><strong>'+skillNames[i]+'　Lv. '+v+'</strong><span class="props">'+['攻撃','防御','最大HP'][i]+'の基礎値を強化</span></span>'+btn('buy',pixel('gem')+price+' 強化',i,'normal forge',g.gems<price)+'</div>';
    }).join('');
  }else if(type==='sets'){
    heading='能力・呪い・刻印';const a=statsAt(g);
    content='<p>'+stats.map((name,i)=>name+' '+valueLabel(a,i,g.floor)).join('　')+'</p><p>レア以上の出現率 '+a.rare+'%　呪い付与率 '+a.curse+'%</p><p>死痕 '+g.deaths+'　攻撃・最大HP +'+deathBonus(g)+'%</p><p>月蝕倍率 ×'+fmt(1,aura(g.floor))+'</p>';
    content+='<div class="compactGear">'+g.equip.map((it,i)=>btn('worn',pic(it)+slots[i],i,'item')).join('')+'</div>';
    content+='<div class="block"><strong>装備の呪い</strong><p>'+a.b.map((b,i)=>curseNames[i]+' +'+b+'%').join('　')+'</p></div>';
    content+=counts(g.equip).map((num,i)=>'<div class="block"><b style="color:'+sets[i].color+'">'+sets[i].name+'　'+num+'個装備</b><p class="'+(num===2||num===3?'good':'')+'">2個　'+sets[i].pair+'</p><p class="'+(num===4?'good':'')+'">4個　'+sets[i].full+'</p></div>').join('');
  }else if(type==='gate'){
    heading='再開階層';content='<p>現在 '+place(g.floor)+'層　最高 '+place(g.best)+'層</p><p>100層ごとに門番を倒すと、次の層から再開できます。</p>';
    content+='<div class="picker">'+btn('prevGate','−100','','normal',gateTarget<=1n)+'<strong>'+place(gateTarget)+'層</strong>'+btn('nextGate','＋100','','normal',gateTarget>=g.unlocked)+'</div><div class="picks">'+btn('firstGate','最初の層','','small',gateTarget===1n)+btn('lastGate','最深 '+floorLabel(g.unlocked),'','small',gateTarget===g.unlocked)+'</div>';
    if(g.pending)content+='<p class="gold">戦利品の選択中は、再開地点の変更だけできます。</p>';
    content+='<p class="block">「今すぐ再出発」で現在の戦闘を切り上げます。装備と強化はそのままです。</p><div class="actions">'+btn('setGate','次の死亡時から')+btn('jump','今すぐ再出発','','primary',!!g.pending)+'</div>';
  }else if(type==='dex'){
    heading='魔物図鑑';content=bestiary();
  }else if(type==='log'){
    heading='戦闘ログ';content=journal();
  }else if(type==='settings'){
    heading='設定';content=[['autoHeal','HPが33%以下で回復薬を使う'],['autoRetry','敗北から5秒後に自動で再挑戦'],['light','軽量モード（演出を減らし、毎秒12コマに制限）'],['sound','効果音']].map(([k,s])=>'<label class="block"><input type="checkbox" data-option="'+k+'" '+(g[k]?'checked':'')+'>'+s+'</label>').join('');
    content+='<p>'+(canSave?'このブラウザに自動保存しています。':'このタブでは保存が無効です。')+'</p><div class="actions">'+btn('confirmReset','最初からやり直す')+btn('close','閉じる','','primary')+'</div>';
  }else if(type==='conflict'){
    heading='別のタブで進行が保存されました';content='<p>古い進行で上書きしないように、このタブの自動保存を停止しました。ゲームを開いている他のタブを閉じてから、最新の記録を読み込んでください。</p><div class="actions">'+btn('reload','最新の記録を読み込む','','primary')+'</div>';
  }else if(type==='confirmReset'){
    heading='セーブの消去';content='<p>この版の進行、強化、装備を消去します。元に戻せません。</p><div class="actions">'+btn('close','戻る')+btn('reset','消去して再出発','','normal bad')+'</div>';
  }else{
    heading='遊び方';content='<p>終わりのない塔を自動で登ります。100層ごとに門番を倒すと再開地点が開通します。「再開」で解放済みの層を選べます。</p>'+
    '<div class="block"><strong>拾った瞬間に選ぶ</strong><p>装備の種類・階層・レア度で基礎値が決まります。交換しなかった品や外した品は金貨になります。変化量をタップすると詳細が見られます。</p></div>'+
    '<div class="block"><strong>呪いと死痕</strong><p>呪い1つで会心率 +3、最大HP +10%、攻撃 +8%、レア率 +5、呪い率 +6のどれかが加算されます。会心・レア・呪いの確率上限は90・98・95%。死亡時は攻撃と最大HPが永続的に各4%上がり、15%の確率で呪い付き装備を1つ失います。</p></div>'+
    '<div class="block"><strong>月蝕と自動装備</strong><p>10層進むと戦闘数値の倍率が1,000倍になります。装備の基礎値は変わりません。自動装備は刻印と呪いを含む総合評価で交換します。下位品は同じ刻印で全能力が上がらない品です。</p></div>'+
    '<div class="block"><strong>魔物図鑑</strong><p>10種倒すごとに攻撃 +5%。黄金スライムは金貨10倍、ミミックはエピック以上確定です。</p></div>'+
    '<p>累計撃破 '+fmt(g.kills)+'　死亡 '+fmt(g.deaths)+'回</p><div class="actions">'+btn('sets','能力・刻印')+btn('close','閉じる','','primary')+'</div>';
  }
  modal.innerHTML='<div class="head"><h2 id="heading">'+heading+'</h2>'+btn('close',ico('x',22),'','close')+'</div><div class="body">'+content+'</div>';
  modal.querySelector('.close').setAttribute('aria-label','閉じる');
  if(type==='dex'){
    $('dex').style.setProperty('--party','url("'+stage.atlas.src+'")');
    $('dex').style.setProperty('--grove','url("'+stage.grove.src+'")');
  }
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function option(k,v){
  g[k]=v;
  if(k==='sound'&&v){enableAudio();clickTone('coin')}
  if(k==='recycle'||k==='auto')decide(g);
  refresh();save();schedule();
}
function actOnButton(action,id=0){
  if(g.sound)enableAudio();
  switch(action){
    case 'reload':location.reload();return;
    case 'close':modal.close();return;
    case 'audio':option('sound',!g.sound);return;
    case 'speed':g.speed=id;break;
    case 'pause':g.pause=!g.pause;break;
    case 'potion':{
      const heal=potion(g);
      if(heal)stage.event({heal});else toast('HPは満タンです');
      break;
    }
    case 'keep':case 'take':
      if(!choose(g,action==='take'))return;
      modal.close();break;
    case 'buy':if(buy(g,id))show('perks');break;
    case 'forge':if(inscribe(g,id))show('smith');break;
    case 'retry':if(g.phase==='dead')restart(g);stage.event({type:'step'});break;
    case 'gate':gateTarget=g.checkpoint;show('gate');return;
    case 'prevGate':case 'nextGate':case 'firstGate':case 'lastGate':
      gateTarget=action==='firstGate'?1n:action==='lastGate'?g.unlocked:gateTarget+(action==='prevGate'?-100n:100n);
      show('gate');return;
    case 'setGate':case 'jump':
      if(!setCheckpoint(g,gateTarget))return;
      if(action==='jump'&&restart(g))stage.event({type:'step'});
      modal.close();toast('再開地点を'+floorLabel(g.checkpoint)+'に変更しました');break;
    case 'reset':
      g=start();modal.close();$('auto').checked=g.auto;$('recycle').checked=g.recycle;stage.event({type:'step'});break;
    default:show(action,id);return;
  }
  refresh();save();schedule();
}
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-go]');
  if(el)actOnButton(el.dataset.go,Number(el.dataset.id||0));
  else if(event.target===modal){
    const b=modal.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)modal.close();
  }
});
modal.addEventListener('close',()=>{tab='';before=performance.now();save();schedule()});
document.addEventListener('change',ev=>{
  const t=ev.target;
  if(t.dataset.option)option(t.dataset.option,t.checked);
  if(['auto','recycle'].includes(t.id))option(t.id,t.checked);
});
document.addEventListener('keydown',ev=>{
  if(modal.open||ev.repeat||ev.target.closest('input,select'))return;
  if(ev.code==='Space'&&!ev.target.closest('button')){ev.preventDefault();actOnButton('pause')}
  if(ev.code==='KeyH'&&!g.pending)actOnButton('potion');
  if(g.pending&&['KeyE','KeyD'].includes(ev.code))actOnButton(ev.code==='KeyE'?'take':'keep');
});
let settle=0;
function announce(a){
  if(a.win){
    const w=a.win;
    if(g.pending)settle=performance.now()+690;
    if(w.boss||w.level||w.item||g.floor%10n===0n){
      const msg=w.boss?'門番撃破　'+floorLabel(g.floor+1n)+' 開通':g.floor%10n===0n?'月蝕　×1,000':w.item?'＋ '+itemName(w.item):'Lv. '+g.level;
      clearTimeout(dropTimer);$('drop').textContent=msg;$('drop').className='show '+(w.boss||!w.item?'gold':'r'+w.item.rank);
      dropTimer=setTimeout(()=>$('drop').classList.remove('show'),w.boss?1400:Math.max(440,970/g.speed));
    }
  }
  if(g.sound&&g.speed<=4&&a.type!=='step')clickTone(a.win?'coin':a.type);
}
function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
function running(){return !g.pause&&!modal.open&&!g.pending&&(g.phase!=='dead'||g.autoRetry)}
function tick(ts){
  frame=null;
  const delta=clamp(ts-before,0,120);before=ts;
  if(running()){
    g.delay-=delta*(g.phase==='dead'?1:g.speed);
    if(g.phase==='dead'&&$('retryWait'))$('retryWait').textContent=Math.max(0,Math.ceil(g.delay/1000))+'秒後に再挑戦';
    if(g.delay<=0){
      const overflow=-g.delay,a=act(g);
      g.delay-=Math.min(overflow,g.delay*.85);
      dirty=true;stage.event(a);announce(a);redraw=true;
      if(a.win||a.dead||a.type==='step')hud();else health();
      if(a.win||a.dead||a.type==='step'){
        equipped();if(a.win||a.dead||g.floor===g.checkpoint)decision();
      }
    }
  }
  const live=running()||(!modal.open&&!g.pause&&ts<settle);
  if((redraw&&!g.light)||ts-painted>=(g.light?82:32)||!live){
    stage.draw(!g.pause&&!modal.open?Math.min(120,ts-painted):0,g);painted=ts;redraw=false;
  }
  if(ts-lastSave>1600){lastSave=ts;save()}
  if(live)schedule();else save();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){save();cancelAnimationFrame(frame);frame=null}
  else{changedElsewhere();before=performance.now();schedule()}
});
window.addEventListener('pagehide',save);
window.addEventListener('pageshow',schedule);
window.addEventListener('resize',()=>{redraw=true;schedule()});
for(const img of [stage.atlas,stage.grove])img.addEventListener('load',()=>{redraw=true;schedule()});
document.querySelectorAll('[data-pix]').forEach(el=>el.innerHTML=pixel(el.dataset.pix));
document.querySelectorAll('[data-ico]').forEach(el=>el.innerHTML=ico(el.dataset.ico));
$('auto').checked=g.auto;$('recycle').checked=g.recycle;
refresh();dirty=false;schedule();
if(!canSave)toast('自動保存を利用できません');
