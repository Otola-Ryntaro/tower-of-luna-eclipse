'use strict';
// Draw only the actors and particles. The static landscape stays in CSS.
function battlefield(canvas){
  const ctx=canvas.getContext('2d'), atlas=new Image();
  atlas.src='party.webp';
  // 55 CC0 monsters, 8 idle frames per enemy. One drawImage call per sprite.
  const grove=new Image();
  grove.src='grove.webp';
  const airborne=new Set([8+6,10+6,11+6,14+6,24+6,32+6,33+6,34+6,47+6,53+6,54+6]);
  const crops=[[5,8,503,461],[528,9,475,484],[1058,87,473,332],[12,675,486,308],[512,524,511,480],[1040,512,493,507]];
  const art=crops.map(([x,y,w,h])=>[x*.4375,y*.4375,w*.4375,h*.4375]);
  const dust=Array.from({length:32},()=>[Math.random(),Math.random(),Math.random()]);
  let w,h,time=0,anim=0,hit=null,heal=0,healAt=0,deadSince=-1000;
  function resize(){
    if(w===canvas.clientWidth&&h===canvas.clientHeight)return;
    w=canvas.clientWidth;h=canvas.clientHeight;
    const d=Math.min(1.5,window.devicePixelRatio||1,1500/w);
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);ctx.imageSmoothingEnabled=false;
  }
  new ResizeObserver(()=>{resize();redraw=true;schedule()}).observe(canvas);
  resize();
  function event(a){
    if(a.type==='step'){hit=null;deadSince=-1;heal=0;return}
    if(a.heal){heal=a.heal;healAt=time}
    if(a.dmg!=null){hit=a;anim=time;if(a.win)deadSince=time}
  }
  function sprite(i,x,y,size,flash,alpha,still=false){
    if(i>=6&&grove.naturalWidth){
      const index=i-6;
      const f=still?0:Math.floor(time/138)%8;
      const sx=index%11*96,sy=(Math.floor(index/11)*8+f)*96;
      const length=Math.round(size*1.23);
      ctx.save();ctx.globalAlpha=alpha;
      ctx.imageSmoothingEnabled=false;
      if(flash)ctx.filter='brightness(2.1)';
      ctx.drawImage(grove,sx,sy,96,96,Math.round(x-length*.5),Math.round(y-length*.97),length,length);
      ctx.restore();return;
    }
    if(i>=6)i=1;
    if(!atlas.naturalWidth)return;
    let [sx,sy,sw,sh]=art[i],ww=size*sw/sh;
    ctx.save();ctx.globalAlpha=alpha;
    if(flash)ctx.filter='brightness(2.1)';
    ctx.drawImage(atlas,sx,sy,sw,sh,Math.round(x-ww/2),Math.round(y-size),ww,size);
    ctx.restore();
  }
  function number(str,x,y,color,pt,a){
    ctx.save();ctx.globalAlpha=a;ctx.font='900 '+pt+'px "Avenir Next",Arial,sans-serif';
    ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=4;
    ctx.strokeStyle='#181226';ctx.fillStyle=color;
    ctx.strokeText(str,x,y);ctx.fillText(str,x,y);ctx.restore();
  }
  function draw(delta,g){
    time+=delta;
    const e=g.enemy,compact=w/h<2.1,base=h*.755;
    const scale=Math.min(h*.295,w*.20);
    const enemySize=scale*(e.species>=6?(e.boss?1.34:1.03):[1,1.15,1,.8,1.05,1.37][e.kind]);
    const distance=w*(compact?.236:.183);
    const hero=w/2-distance,foe=w/2+distance;
    const bob=g.light?0:Math.sin(time*.004);
    const elapsed=(time-anim)*Math.min(2,g.speed);
    const t=hit?elapsed/(g.speed>=16?135:520):10;
    const atk=hit?.type==='hit';
    const lunge=t<.5&&!g.light?(t<.14?t/.14:Math.pow(1-(t-.14)/.36,2)):0;
    const recoil=t>.14&&t<.55&&!g.light?Math.sin((t-.14)*8)*10:0;
    const reach=Math.max(0,distance*2-scale*1.03);
    const heroX=hero+(atk?reach*lunge:-recoil);
    const foeX=foe+(atk?recoil:-reach*lunge*.85);
    const alpha=e.hp?1:Math.max(0,1-(time-deadSince)*Math.min(g.speed,3)/530);
    ctx.clearRect(0,0,w,h);
    if(!g.light){
      for(const [a,b,c] of dust){
        const p=(b+time*(.00012+c*.00012))%1;
        ctx.globalAlpha=.85*Math.sin(p*3.14);
        ctx.fillStyle=c>.5?'#ffe1a6':'#ff6675';
        ctx.fillRect(w*a+12*Math.sin(time*.002+b*20),h*(.79-p*.65),2+c,2+c);
      }
      ctx.globalAlpha=1;
    }
    for(const [x,size,opacity] of [[heroX,scale,1],[foeX,enemySize,alpha]]){
      ctx.fillStyle='rgba(5,3,22,'+(.6*opacity)+')';ctx.beginPath();ctx.ellipse(x,base,size*.58,size*.065,0,0,Math.PI*2);ctx.fill();
    }
    if(g.shield){
      ctx.strokeStyle='#8cf4ffbd';ctx.fillStyle='#83bfff26';ctx.lineWidth=2;ctx.beginPath();
      ctx.arc(heroX,base-scale*.5,scale*.68,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    const floating=e.species===1||e.species===4||airborne.has(e.species);
    const flash=t>.1&&t<.31&&!g.light;
    sprite(0,heroX,base,scale+bob*1.4,!atk&&flash,g.hp?1:.55);
    sprite(e.species,foeX,base-(floating?8+bob*4:0),enemySize-bob*1.3,atk&&flash,alpha,g.light);
    if(t<1.25){
      const x=atk?foe:hero, y=base-(atk?enemySize:scale)*.65;
      const color=atk?hit.hot?'#ffaa56':hit.critical?'#ffe07b':'#fff8e1':'#ff91a3';
      if(t>.09&&t<.59&&!g.light){
        ctx.save();ctx.translate(x,y);ctx.rotate(atk?-.85:.75);ctx.globalAlpha=(.59-t)*2;
        ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-scale*.8,0);ctx.lineTo(0,-6);ctx.lineTo(scale*.92,0);ctx.lineTo(0,6);ctx.closePath();ctx.fill();
        for(let n=0;n<13;n++){const d=scale*t*(1+n%3*.5);ctx.fillRect(Math.cos(n*2.4)*d,Math.sin(n*2.4)*d,4,4)}
        ctx.restore();
      }
      const label=hit.absorbed&&!hit.dmg?'BLOCK':(hit.hot?'炎撃 ':hit.critical?'会心 ':'')+fmt(hit.dmg,hit.exponent);
      const fs=clamp(Math.min(w*.05,h*.094, w*.28/(label.length*.65)),14,37);
      number(label,x,Math.max(h*.31,y-scale*.4-Math.min(1,t)*20),color,fs,clamp(2.5-t*2,0,1));
    }
    if(heal&&time-healAt<700)number('+'+Math.ceil(heal*100)+'%',hero,base-scale*.65-(time-healAt)/25,'#89ffc7',18,1-(time-healAt)/700);
  }
  return {draw,event,atlas,grove};
}
let audioCtx;
function enableAudio(){
  try{audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume()}catch{}
}
function clickTone(type){
  if(!audioCtx||audioCtx.state!=='running')return;
  const ctx=audioCtx,o=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
  const [freq,last,length]=type==='coin'?[960,1480,.13]:type==='hit'?[440,64,.085]:[152,38,.11];
  o.type=type==='coin'?'sine':'triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(last,t+length);
  gain.gain.setValueAtTime(.055,t);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(gain).connect(ctx.destination);o.start(t);o.stop(t+length);
}
