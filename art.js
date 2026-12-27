'use strict';
const shapes={
 trophy:'M7 3h10v6a5 5 0 01-10 0zM7 5H3v2a5 5 0 005 5m9-7h4v2a5 5 0 01-5 5m-4 2v5m-5 2h10m-8-2h6',
 sound:'M11 4L6 9H3v6h3l5 5zM15 8q4 4 0 8M18 5q7 7 0 14',
 mute:'M11 4L6 9H3v6h3l5 5zM16 9l6 6m0-6l-6 6',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M6 9h2m8 0h2M6 13h2m8 0h2',
 cog:'M9.5 3l.6-1h3.8l.8 2.4 2.4 1.2 2.5-.5 2 3.5-1.7 2v2.8l1.7 2-2 3.5-2.5-.5-2.4 1.2-.8 2.4h-3.8l-.8-2.4-2.4-1.2-2.5.5-2-3.5 1.7-2v-2.8l-1.7-2 2-3.5 2.5.5 2.4-1.2z M16 12a4 4 0 11-8 0 4 4 0 018 0z',
 pause:'M7 5h3v14H7zM14 5h3v14h-3z',play:'M6 4l13 8-13 8z',
 sword:'M4 20l5-5m-4-4 8 8M8 12l9-9h4v4l-9 9M3 19l2 2',
 blades:'M3 3l5 1 12 15-1 1L4 8zM16 19l4-4M21 3l-5 1-3 4 3 3 4-3zM8 13l-5 6 2 2 6-6M4 15l5 5',
 shield:'M12 2l8.5 3v6q0 6-8.5 11Q3.5 17 3.5 11V5zM12 6v11',
 heart:'M12 21L3 12C-2 5 7 1 12 7c5-6 14-2 9 5z',
 crit:'M12 1l2 8 8-1-6 6 3 8-7-5-7 5 3-8-6-6 8 1z',
 log:'M6 3h13v14q0 4-4 4H6q-4 0-4-4v-1h10q0 5 4 5M6 3v13m4-8h5m-5 4h5',
 chest:'M2 11V8q0-4 4-4h12q4 0 4 4v3H2zm0 0v9h20v-9M6 4v16M18 4v16m-8-10h4v5h-4z',
 hammer:'M4 21l-1-1 10-12 3 3zM7 6l4-4q6 1 9 7l2 1-4 4-1-2-6-6z',
 anvil:'M2 7h8V5h12v7h-5l-2 3 4 4H7l3-4-1-3q-6 0-7-5z',
 x:'M6 6l12 12M6 18L18 6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 118 0v3m-4 5v2',
 unlock:'M5 10h14v11H5zM8 10V7a4 4 0 018-1m-4 9v2',check:'M4 12l5 5L20 6',
 fire:'M12 22C3 22 2 11 7 7q-1 5 2 5 4-4 2-10 7 3 6 11 2-1 2-4 5 13-7 13z',
 moon:'M20 16A9 9 0 018 3a9.5 9.5 0 1012 13zM18 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
 wind:'M2 9h11a3 3 0 10-3-3M4 13h15a2.5 2.5 0 10-2-4M7 17h6a2.5 2.5 0 11-2.5 3',
 skull:'M7 20v-3a8 8 0 1110 0v3zM8 11h2v2H8zm6 0h2v2h-2zm-2 7v2',
 repeat:'M3 11a9 9 0 119 10 9 9 0 01-8-5M3 5v6h6',
 plus:'M12 5v14M5 12h14',save:'M3 3h14l4 4v14H3zM8 3v6h8V3M7 21v-8h10v8',
 down:'M6 9l6 6 6-6',spark:'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',
};
function ico(name,size=18){
 const fill=['pause','play','heart','crit'].includes(name)?'currentColor':'none';
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[name]+'"/></svg>';
}
const pix={
  logo:['..........yy..........','.......yyY...........w','.....yyYY.....w.....www','....yYYg.....www.....w','...yYYg.......w.......','..yYYg................','.yYYg............y....','.yYYg...........yYy...','yYYg............yYy...','yYYg...........yYwYy..','yYYg.........yyYwwwYyy','yYYg...........yYwYy..','yYYg............yYy...','yYYYg...........yYy...','.yYYYg...........y..g.','.yYYYYgg..........gg..','..yYYYYYgg.....gggg...','...yYYYYYYYYyyyyyg....','....gyYYYYYYYYyyg.....','......ggyyyyygg.......','........ggggg.........'],
  coin:['....gggggg....','..ggYYYYYYgg..','.gYYggggggYYg.','.gYgyyyyyygYg.','gYgyyyYyyyygyg','gYgyyYYyyyygyg','gYgyyyYyyyygyg','gygyyyYyyyygyg','gygyyYYYyyygyg','gygyyyyyyyygyg','.gyggggggggyg.','.ggyyyyyyyygg.','..gggggggggg..','....kkkkkk....'],
  gem:['......w.......','.....wWp......','....wWWpp.....','...wWWwPpp....','..wWWwwPPpp...','.wWWwwPPPPpk..','wWWwwPPPPPpkk.','.pwwPPPPPpkk..','..pPPPPPpkk...','...pPPPpkk....','....pPpkk.....','.....pkK......','......k.......'],
  pot:['.....gggggg.....','.....gyyyyg.....','....sswwwwss....','.....sd..ds.....','.....sww.ds.....','....sw....ds....','...sw......ds...','..swwrrrrrrrds..','.swwRRRrrrRRrds.','.swRRRrrrrrrrds.','.swRRrrrrrrrdds.','.swrrrrrrrrrdds.','..srrrrrrrrdds..','..sdrrrrrrddds..','...ssddddddss...','.....ssssss.....'],
  0:['.................ww','................www','...............wwAs','..............wwAas','.............wwAas.','............wwAas..','...........wwAas...','..........wwAas....','.........wwAas.....','........wwAas......','...y...wwAas.......','...Yy.wwAas........','....YYyass.........','.....yAYy..........','....sggyYYy........','...sgs....Y........','.yygs..............','.Yy................','...................'],
  1:['....aa.......aa....','..awwwa.....awwwa..','.awwwwwasssawwwwwa.','awwwAwwwAaAwwwAwwwa','aAAAaaaaYYyaaaaAAAa','aaaswwAayYaaAwwsaaa','..sAwAwwyaywwAwAs..','..sAAAwAAyAAwAAAs..','..saAAAAAyAAAAAas..','...saaaAAyAAaaas...','...sAAAaaYaaAAAs...','...saAAAAyAAAAas...','...ssaaaaYaaaass...','...gYYyyyYyyyYYg...','..saaggggYggggaas..','..sAaAaasssaaAaAs..','..saass.....ssaas..','..ss...........ss..'],
  2:['...................','.......YYYYY.......','......YAAAAAY......','.....YAwAAAAaY.....','....gYAwAAAaaYg....','...gYYAAAAaaaYYg...','..gYyYAAAaaaayYYg..','..gY.yYaaaaaY..Yg..','.gYy..gYYYYyg..yYg.','.gYy...ggggg...yYg.','.gYg...........gYg.','.gYg...........gYg.','..Yyg.........gyY..','..gYyg.......gyYg..','...gYYygggggyYyg...','....gYYYYYyyyyg....','......ggggggg......'],
  3:['.gg.............gg.','..Yg...........gY..','...Yg.........gY...','....Yg.......gY....','.....Yg.....gY.....','......gYgygYg......','....gggYwwYggg.....','...YyyYggggYyyY....','....YgwAAAAAgY.....','....gYAwAAAaYg.....','...gYAAAwAaaaYg....','...YAwwAAaaaaaY....','...gYAAAaaaaaYg....','....gYAaaaaaYg.....','.....gYaaaaYg......','......gYaaYg.......','.......gYYg........','........gg.........']
};
const pixels={};
function pixel(key,set=-1){
  const id=key+'_'+set;if(pixels[id])return pixels[id];
  const map=pix[key],n=Math.max(map.length,...map.map(x=>x.length));
  const c={w:'#fff8ed',g:'#985224',y:'#eca633',Y:'#ffe495',W:'#f2dbff',p:'#b374f5',P:'#8d4bee',k:'#592c9b',K:'#472087',s:'#6b729b',d:'#801d52',R:'#ff8e8c',r:'#ed3750'};
  const pairs=[['#fa525b','#a82244'],['#59bcff','#3258b3'],['#55ecc7','#159375']];
  [c.A,c.a]=pairs[set]||['#ced5ed','#909bc6'];
  const paths={};map.forEach((row,y)=>[...row].forEach((k,x)=>{if(c[k])paths[k]=(paths[k]||'')+'M'+x+' '+y+'h1v1h-1z'}));
  const p=Object.keys(paths).map(k=>'<path fill="'+c[k]+'" d="'+paths[k]+'"/>').join('');
  return pixels[id]='<svg class="pixel" shape-rendering="crispEdges" viewBox="0 0 '+n+' '+n+'" aria-hidden="true">'+p+'</svg>';
}
