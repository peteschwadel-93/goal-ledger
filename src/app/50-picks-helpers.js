function shotCard(c,i){var r=c.r,b=r.b,h=r.sh,lg=(IX.P[r.p]?IX.P[r.p].log:[]).filter(function(e){return e.g.d<S.day}).slice(-10),hit=lg.filter(function(e){return c.side==="o"?e.r[2]>c.line:e.r[2]<c.line}).length;
  return '<div class="rcard'+(c.win>0?" swin":"")+'" tabindex="0" data-player="'+r.p+'"><div class="rhead"><span class="tm">'+tmL(r.t)+' <span class="at">'+(r.home?"vs":"@")+'</span> '+r.opp+'</span><span class="sside '+c.side+'">'+(c.side==="o"?"OVER ":"UNDER ")+f1(c.line)+'</span></div>'+
    '<div class="rblock"><h3>'+i+' · '+esc(r.pos)+(r.unit?" · PP"+r.unit:"")+'<span class="rtime">'+gameWhen(r.info.m)+'</span></h3><div class="rname">'+esc(r.name)+'</div><div class="rf">'+injTag(r)+
      (c.act==null?'':c.win==null?'<span class="res live">'+c.act+(c.act===1?" SHOT":" SHOTS")+' · LIVE</span>':'<span class="res '+(c.win>0?"m":"x")+'">'+c.act+(c.act===1?" SHOT":" SHOTS")+' · '+(c.win>0?"WON":c.win<0?"LOST":"PUSH")+(c.live?" · LIVE":"")+'</span>')+
      (c.locked?'<span class="tag">LOCKED</span>':c.ts&&!r.info.m.g&&c.act==null&&Date.parse(c.ts)>Date.now()?'<span class="tag q" title="His game has not started, so this place can still go to someone else.">OPEN · LOCKS '+esc(fmtClock(c.ts).replace(" ET",""))+'</span>':'')+
      (c.side==="o"&&c.xs>=c.line+SG.ladder?'<span class="tag lad">LADDER</span>':'')+'</div></div>'+
    '<div class="rq"><span>Best price</span><span class="px" style="font-size:20px;color:var(--ink)">'+pxH({price:c.price,book:c.all?c.lab:c.book,all:c.all},r.name+(c.side==="o"?" over ":" under ")+c.line,[r.p,c.side,c.line])+' <span class="o" style="font-size:12.5px;font-weight:400">'+esc(c.book)+'</span></span>'+
      '<span>Edge</span><span>'+pill(c.ev)+'</span>'+
      '<span>Above break-even</span><span><b>+'+(c.vs*100).toFixed(1)+' pts</b> <span class="o">needs '+p1(1/payout(c.price))+'</span></span>'+
      '<span>Suggested stake</span><span>'+stakeTxt(c.ps,payout(c.price))+'</span>'+
      '<span>Pick chance · fair</span><span>'+p1(c.ps)+" · "+fairOdds(c.ps)+'</span>'+
      '<span>Model says</span><span>'+p1(c.pm)+'</span>'+
      '<span>Market says</span><span>'+p1(c.mk)+'</span></div>'+
    '<div class="rval"><div class="rq">'+(function(){var e=((((D.locks||{})[S.day]||{}).seenS)||{})[c.p+"|"+c.side+"|"+c.line];return e&&e.price0!==c.price?'<span>First listed</span><span>'+fmtP(e.price0)+' <span class="o">'+esc(fmtClock(e.at0).replace(" ET",""))+'</span></span>':""})()+'<span>Expected shots</span><span><b>'+f2(c.xs)+'</b></span>'+
      '<span>Ice time · power play</span><span>'+mmss(b.tev+b.tpp)+" · "+mmss(b.tpp)+'</span>'+
      '<span>'+(c.side==="o"?"Over":"Under")+' in last '+lg.length+'</span><span>'+hit+' of '+lg.length+'</span>'+
      '<span>'+r.opp+' shots allowed</span><span>'+f2(saF(r.opp))+'× league</span></div></div></div>'}
function npCap(games){return Math.min(C.np.cap,Math.max(1,Math.ceil(games/3)))} // one pick for every three games on the slate, five at most
/* Locked picks. The build saves each night's Nightly Picks and freezes each one when its own game starts, so the list you
   bet from is the list that gets graded, whatever lineups, goalies or prices do afterwards. A noon game locks at noon and
   leaves the evening places open until those games start. Price and chances are the ones on the card at the lock.
   A locked pick who then does not dress is void. */
function lockOf(day){var L=(D.locks||{})[day];return L&&L.locked&&(!S.book||S.bookOff)?L:null}
var LS={minP:.25,minPts:.02,books:3}; // Likely Scorers: a pick chance of 25% or better, sitting at least 2 points above the price's break-even chance, at three or more books
function likelyOk(r){return !!(r.px&&r.ps!=null&&r.ps>=LS.minP&&r.ps-1/r.pay>=LS.minPts&&(r.px.manual||r.px.n>=LS.books))}
function likelySelect(cands,cap,kept){ // best margin over break-even first, one a team, up to the nightly cap after the places already locked
  var used={},out=[];(kept||[]).forEach(function(k){used[k.t]=1});
  cands.slice().sort(function(a,b){return (b.ps-1/b.pay)-(a.ps-1/a.pay)}).forEach(function(r){if(used[r.t]||out.length>=cap-(kept||[]).length)return;used[r.t]=1;out.push(r)});return out}
function likelyRows(day,rows){ // the saved list once any game has started, otherwise worked out now
  var L=lockOf(day);if(L&&L.ls)return lockedRows(day,rows,L.ls);
  return likelySelect(rows.filter(likelyOk),npCap(matchups(day).length))}
function lockedRows(day,rows,list){var L=lockOf(day);if(!L)return null;var by={};rows.forEach(function(r){by[r.p]=r});
  return (list||L.picks).map(function(k){var base=by[k.p],r;
    if(base)r=Object.assign({},base);
    else{var mate=rows.filter(function(x){return x.t===k.t})[0];if(!mate)return null;
      r={p:k.p,name:pname(k.p),pos:ppos(k.p),t:k.t,opp:k.o,home:mate.home,info:mate.info,b:rate(stOf(k.p),isD(k.p)),unit:0,isVoid:1}}
    r.pr=k.pr;r.px={price:k.price,book:k.book,n:k.nb||0,mid:null,locked:1};r.pay=payout(k.price);r.be=1/r.pay;r.ps=k.ps;r.mk=k.mk;r.evS=k.ev;r.vsS=k.vs;r.evM=k.pr*r.pay-1;r.vsM=valScore(k.pr,r.pay);r.ev=k.ev;r.vs=k.vs;r.np=1;var open=k.lk===0&&!(k.ts&&Date.parse(k.ts)<=Date.now());r.locked=open?0:1;r.openTs=open?k.ts:null; /* a saved pick whose game has started holds its place, even if no run caught it at puck drop */r.outl=0;
    return r}).filter(Boolean)}
function ranked(rows,mode){var k=mode==="np"?"vsS":mode==="value"?"ev":mode==="blend"?"vs":"pr";
  if(k==="pr")return rows.slice().sort(function(a,b){return fairP(b)-fairP(a)});
  return rows.slice().sort(function(a,b){var x=a[k],y=b[k];if(x==null&&y==null)return b.pr-a.pr;if(x==null)return 1;if(y==null)return -1;return y-x})}
function dayList(){var sd={},pd={},today=todayET();(D.sched||[]).forEach(function(x){if(x.d>=today)sd[x.d]=1;else pd[x.d]=1});D.games.forEach(function(g){pd[g.d]=1}); // a night still waiting on the archive stays in the list
  var up=Object.keys(sd).sort(),past=Object.keys(pd).sort().reverse().filter(function(d){return !sd[d]}),all=up.slice().reverse().concat(past);
  if(all.indexOf(S.day)<0)S.day=up.length?up[0]:all[0];return{all:all,sd:sd,today:today}}
function dayPicker(dl){var day=S.day,at=dl.all.indexOf(day),mo={},opts="";
  dl.all.forEach(function(d){var k=dl.sd[d]?"Scheduled":fmtD(d).slice(0,3)+" "+d.slice(0,4);(mo[k]=mo[k]||[]).push(d)});
  Object.keys(mo).forEach(function(k){opts+='<optgroup label="'+k+'">'+mo[k].map(function(d){return '<option value="'+d+'"'+(d===day?' selected':'')+'>'+fmtD(d)+", "+d.slice(0,4)+(d===dl.today?" · today":"")+'</option>'}).join("")+'</optgroup>'});
  return '<button class="more" id="dayPrev"'+(at>=dl.all.length-1?" disabled":"")+'>Earlier day</button><label class="f">Day <select id="selDay">'+opts+'</select></label><button class="more" id="dayNext"'+(at<=0?" disabled":"")+'>Later day</button>'}
function seg(id,opts,cur){return '<span class="seg" id="'+id+'">'+opts.map(function(o){return '<button data-v="'+o[0]+'" aria-pressed="'+(String(o[0])===String(cur))+'">'+o[1]+'</button>'}).join("")+'</span>'}
function unitTag(u){return u===1?'<span class="tag q">PP1</span>':u===2?'<span class="tag">PP2</span>':""}
function injTag(r){var s="";if(r.inj)s+='<span class="tag l" title="'+esc(r.inj.c||r.inj.ty||"")+'">'+esc(r.inj.st.toUpperCase())+'</span>';if(r.back)s+='<span class="tag" title="Did not dress in the team\'s last game; pencilled in for a player who is out.">NOT IN LAST LINEUP</span>';return s}
function grade(v){return v>=.5?"p4":v>=.25?"p3":v>=.1?"p2":v>0?"p1":v>-.1?"n1":v>-.25?"n2":"n3"} // seven steps from deep red through neutral to bright green
function pill(v){return '<span class="tag eg '+grade(v)+'">'+(v>0?"+":"")+Math.round(v*100)+'%</span>'}
function vsGrade(v){return v>=6?"p4":v>=4?"p3":v>=2?"p2":v>0?"p1":v>-2?"n1":v>-5?"n2":"n3"}
function vsTxt(v){return v==null?"–":'<b class="vst '+vsGrade(v)+'">'+(v>0?"+":"")+v.toFixed(1)+'</b>'} // value score, tinted on the same scale as the edge pills
var BAB={"DraftKings":"DK","FanDuel":"FD","BetMGM":"MGM","BetRivers":"BR","Caesars":"CZR","ESPN BET":"ESPN","theScore Bet":"SCR","Fanatics":"FAN","Bovada":"BOV","BetOnline.ag":"BOL","MyBookie.ag":"MYB","LowVig.ag":"LV","BetUS":"BUS","Hard Rock Bet":"HRB","bet365":"365","Bally Bet":"BLY","betPARX":"PRX","Fliff":"FLF","PrizePicks":"PP","Underdog":"UD","your price":"YOU"};
function bkAb(b){return BAB[b]||String(b||"").replace(/[^A-Za-z0-9]/g,"").slice(0,3).toUpperCase()}
function pxH(px,name,bet){ // a price that lists every book's price on hover, focus or tap. bet=[player, "g" goal | "o" over | "u" under, line] makes it a price that can be added to My bets
  if(!px)return '<span class="o">–</span>';var a=px.all,ks=a?Object.keys(a):[];
  if(ks.length<1){if(!bet||px.price==null)return fmtP(px.price);a={};a[String(px.book||"Book").split(" · ")[0]]=px.price;ks=Object.keys(a)}
  return '<span class="pxh'+(bet?" pxb2":"")+'" tabindex="0" data-nm="'+esc(name||"")+'" data-at="'+esc(px.book)+'"'+(bet?' data-bet="'+bet[0]+"|"+S.day+"|"+bet[1]+"|"+(bet[2]==null?"":bet[2])+'"':'')+' data-bk="'+esc(ks.map(function(k){return k+":"+a[k]}).join("|"))+'">'+fmtP(px.price)+'</span>'}
function bkTag(px){return px?'<span class="bk" title="'+esc(px.book)+'">'+esc(bkAb(px.book))+'</span>':''}
function pill2(u){return '<span class="tag eg '+(u>=3?"p3":u>=1?"p2":u>0?"p1":u>-1?"n1":u>-3?"n2":"n3")+'">'+(u>=0?"+":"")+f1(u)+'</span>'}
function fairP(r){return r.ps!=null?r.ps:r.pr} // the chance a fair price is quoted on: the pick chance when he has a price, the model's otherwise
function tipAttr(head,rows){return ' data-th="'+esc(head)+'" data-tip="'+esc(rows.map(function(x){return x[0]+"|"+x[1]}).join(";"))+'"'} // a small hover card: a heading and label/value rows
function chH(r){ // the chance to go by, with the model's and the market's own figures on hover
  var p=fairP(r);return '<span class="px c'+level(p)+(r.mk!=null?' chh"'+tipAttr(r.name,[["Chance",p1(p)],["Model",p1(r.pr)],["Market",p1(r.mk)],["Model edge",(r.evM>0?"+":"")+Math.round(r.evM*100)+"%"]]):'"')+'>'+p1(p)+'</span>'}
var KU={frac:.25,cap:1.5,min:1,step:.25}; // suggested stake: a quarter of the Kelly stake, one unit taken as 1% of the bankroll, rounded to 0.25u and capped; nothing under a value score of 1
function kellyU(p,pay){if(p==null||!pay||pay<=1)return null;var k=(p*pay-1)/(pay-1)*100;if(k<KU.min)return 0;return Math.min(KU.cap,Math.max(KU.step,Math.round(k*KU.frac/KU.step)*KU.step))}
function stakeTxt(p,pay){var u=kellyU(p,pay);if(u==null)return "";if(!u)return '<span class="o" title="The edge is too thin to stake on: value score under 1">–</span>';
  return '<b class="stk" title="A quarter of the Kelly stake, taking one unit as 1% of your bankroll: value score '+((p*pay-1)/(pay-1)*100).toFixed(1)+' ÷ 4, rounded to 0.25u and capped at '+KU.cap+'u. About $'+(u*S.unit).toFixed(2)+' at your unit size.">'+u.toFixed(2)+'u</b>'}
function edgeTag(r){return r.ev==null?'<span class="o">no price</span>':pill(r.ev)}
function resTag(r){if(!r.res)return "";return r.res[1]>0?'<span class="res m">'+(r.res[1]>1?r.res[1]+" GOALS":"GOAL")+'</span>':'<span class="res x">NO GOAL</span>'}
function gkLine(info,t,op){var s=info.side[t],g=s.gk;if(!g.p)return '<span class="o">no goalie on record</span>';
  var K=IX.K[g.p],txt='<b>'+nm(g.p)+'</b> <span class="o">'+(K?f2(K.ga/Math.max(K.xga,.01)/IX.L.gk)+"× goals per expected goal":"no NHL record, treated as average")+'</span>';
  var src=g.src?' <span class="tag '+(/STARTED|CONFIRM/.test(g.src)?"w":"q")+'">'+esc(g.src)+'</span>':'';
  if(info.m.g||g.list.length<2)return txt+src;
  return '<select class="gksel" data-gk="'+info.key+"|"+op+'" aria-label="'+op+' starting goalie">'+g.list.map(function(x){return '<option value="'+x.p+'"'+(x.p===g.p?" selected":"")+'>'+nm(x.p)+" · "+x.st+" of last "+Math.min(15,IX.T[op].games.length)+" starts"+'</option>'}).join("")+'</select>'+src+(g.rest?' <span class="tag q" title="The usual starter played yesterday.">BACK-TO-BACK SWAP</span>':'')+(g.set?' <span class="tag">YOUR PICK</span>':'')+(!g.src&&!g.set&&!g.rest?' <span class="tag">PROJECTED</span>':'')}

