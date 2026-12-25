/* ================= Scoreboard: every game of the night as a card, live from ESPN, with a box score on click ================= */
var SB={day:{},box:{},busy:{}},BX={key:null,el:null};
function sbParse(b,day){var ev={};(b.events||[]).forEach(function(e){var c=(e.competitions||[])[0]||{},s=c.status||e.status||{},ty=s.type||{},h=null,a=null,
    x={eid:e.id,state:ty.state||"pre",det:ty.shortDetail||ty.detail||"",per:+s.period||0,clk:s.displayClock||"",ls:{},sc:{},rec:{},sog:{},tv:((c.broadcasts||[])[0]||{names:[]}).names.join(", ")};
  (c.competitors||[]).forEach(function(q){var ab=eab((q.team||{}).abbreviation);if(q.homeAway==="home")h=ab;else a=ab;x.sc[ab]=+q.score||0;
    x.ls[ab]=(q.linescores||[]).map(function(l){return +(l.value!=null?l.value:l.displayValue)||0});x.rec[ab]=((q.records||[])[0]||{}).summary||"";
    (q.statistics||[]).forEach(function(st){if(/^shots/i.test(st.name||"")||st.abbreviation==="SOG")x.sog[ab]=+st.displayValue})});
  if(h&&a){x.h=h;x.a=a;ev[day+"|"+a+"|"+h]=x}});return ev}
function sbLoad(day){ // the night's scoreboard, then each started game's full summary; a finished game's summary is kept once fetched
  if(SB.busy[day]||!/^https?:$/.test(location.protocol))return;SB.busy[day]=1;
  fetch(ESPN+"scoreboard?dates="+day.replace(/-/g,""),{cache:"no-store"}).then(function(r){return r.json()}).then(function(b){
    var ev=sbParse(b,day);SB.day[day]={at:Date.now(),ev:ev};
    return Promise.all(Object.keys(ev).map(function(k){var x=ev[k],old=SB.box[x.eid];if(x.state==="pre"||(old&&old.fin))return null;
      return fetch(ESPN+"summary?event="+x.eid,{cache:"no-store"}).then(function(r){return r.json()}).then(function(doc){SB.box[x.eid]={at:Date.now(),doc:doc,fin:x.state==="post"}}).catch(function(){})}))})
  .catch(function(){SB.day[day]={at:Date.now(),ev:{},err:1}}).then(function(){SB.busy[day]=0;
    var el=document.activeElement,typing=el&&/^(INPUT|SELECT)$/.test(el.tagName);
    if(S.tab==="scores"&&S.day===day&&!typing){var y=window.scrollY;render();window.scrollTo(0,y)}
    if(BX.key&&BX.key.indexOf(day+"|")===0)openBox(BX.key,1)})}
function sbStale(day){var X=SB.day[day];if(!X)return true;var age=Date.now()-X.at,ev=Object.keys(X.ev).map(function(k){return X.ev[k]});
  if(ev.some(function(x){return x.state==="in"}))return age>45000;
  if(day===todayET()&&(!ev.length||ev.some(function(x){return x.state!=="post"})))return age>120000;
  return false}
function sbGame(m){ // one game's state from the best source at hand: ESPN, the page's live check, the refresh, or the archive
  var key=gameKey(m),X=(SB.day[m.d]||{ev:{}}).ev[key],B=X&&SB.box[X.eid],o={key:key,m:m,a:m.a,h:m.h,src:X?"espn":"own",x:X,doc:B?B.doc:null,ls:{},sc:{},sog:{},rec:{},ge:null};
  if(X){o.state=X.state;o.det=X.det;o.sc=X.sc;o.ls=X.ls;o.rec=X.rec;o.tv=X.tv;o.sog=X.sog}
  else if(m.g){o.state="post";o.det="Final"+(m.g.ot?"/OT":"");o.sc[m.a]=m.g.sc[0];o.sc[m.h]=m.g.sc[1]}
  else if(m.sc&&/LIVE|CRIT|OFF|FINAL/.test(m.st||"")){o.state=/OFF|FINAL/.test(m.st)?"post":"in";o.det=o.state==="post"?"Final":"Live";o.sc[m.a]=m.sc[0];o.sc[m.h]=m.sc[1]}
  else{o.state="pre";o.det=m.t||""}
  if(o.doc){(((o.doc.boxscore||{}).teams)||[]).forEach(function(tm){var ab=eab((tm.team||{}).abbreviation);(tm.statistics||[]).forEach(function(s){if(o.sog[ab]==null&&(s.name==="shotsTotal"||s.name==="shots"||/^shots$/i.test(s.label||"")))o.sog[ab]=+s.displayValue})});o.ge=livePlays(o.doc,m)}
  else if(m.g){o.sog[m.a]=m.g.t[m.a][1];o.sog[m.h]=m.g.t[m.h][1];
    o.ge=(m.g.ge||[]).map(function(e){var per=Math.floor(e[2]/1200)+1,s=e[2]-(per-1)*1200;return{p:e[0],t:e[1]?m.h:m.a,per:per,clk:(per>3?"OT":"P"+per)+" "+Math.floor(s/60)+":"+("0"+s%60).slice(-2),kind:e[3],a:[e[4],e[5]].filter(Boolean).map(pname)}})}
  else if(LIVE[key]&&LIVE[key].ge)o.ge=LIVE[key].ge;
  if(o.ge&&!Object.keys(o.ls).length&&o.state!=="pre"){[m.a,m.h].forEach(function(t){o.ls[t]=[0,0,0]});o.ge.forEach(function(g){var i=Math.min(g.per,4)-1;[m.a,m.h].forEach(function(t){while(o.ls[t].length<=i)o.ls[t].push(0)});o.ls[g.t][i]++})}
  if(o.sog[m.a]==null&&m.sg){var s={};s[m.a]=0;s[m.h]=0;var any=0;Object.keys(m.sg).forEach(function(p){var t=IX.P[p]&&IX.P[p].team;if(t in s){s[t]+=m.sg[p];any=1}});if(any){o.sog=s}}
  return o}
function sbMine(m,done){ // what you have riding on a game: your bets and the page's saved picks in it
  var day=m.d,ts=[m.a,m.h],L=(D.locks||{})[day]||{},out=[],cnt=function(p,k){if(m.g){var r=m.g.p[m.a].concat(m.g.p[m.h]).filter(function(r){return r[0]===+p})[0];return r?r[k==="g"?1:2]:null}
      var v=k==="g"?(m.gl||{})[p]:(m.sg||{})[p];return v==null?(m.gl&&k==="g"?0:null):v};
  (L.picks||[]).forEach(function(x){if(ts.indexOf(x.t)<0)return;var n=cnt(x.p,"g");out.push({c:"pk",l:"Pick",p:x.p,w:x.n.split(" ").slice(-1)[0]+" goal",st:n?"w":done||m.g||/FINAL|OFF/.test(m.st||"")?"l":""})});
  (L.ls||[]).forEach(function(x){if(ts.indexOf(x.t)<0)return;var n=cnt(x.p,"g");out.push({c:"pk",l:"Likely",p:x.p,w:x.n.split(" ").slice(-1)[0]+" goal",st:n?"w":done||m.g||/FINAL|OFF/.test(m.st||"")?"l":""})});
  (L.shots||[]).forEach(function(x){if(ts.indexOf(x.t)<0)return;var n=cnt(x.p,"s"),fin=done||m.g||/FINAL|OFF/.test(m.st||"");out.push({c:"sp",l:"Shot pick",p:x.p,w:x.n.split(" ").slice(-1)[0]+" "+(x.side==="o"?"o":"u")+x.line+(n!=null?" · "+n:""),st:n==null?"":x.side==="o"?(n>x.line?"w":fin?"l":""):(n>x.line?"l":fin?"w":"")})});
  var bets=S.bets.filter(function(b){return b.d===day&&(b.legs?b.legs.some(function(l){return ts.indexOf(l.t)>=0}):ts.indexOf(b.t)>=0)}),o=0,u=0,s=0;
  bets.forEach(function(b){var g=betGrade(b);if(g.st==="void")return;if(g.pl==null)o++;else{s++;u+=g.pl}});
  bets.sort(function(x,y){var px=x.legs?0:1,py=y.legs?0:1;return px-py||String(x.t).localeCompare(String(y.t))||String(x.nm).localeCompare(String(y.nm))||(x.m==="g"?0:x.m==="o"?1:2)-(y.m==="g"?0:y.m==="o"?1:2)||(x.line||0)-(y.line||0)});
  return{list:out,list2:bets,bets:bets.length,open:o,settled:s,u:u}}
function betLine(b,ts,hiP){ // one bet as a compact line for the scoreboard card and the player card; ts: the game's two teams, so a parlay can show which legs are in it
  var g=betGrade(b),ST={won:"WON",lost:"LOST",push:"PUSH",void:"VOID",open:"OPEN",live:"LIVE"},cls=g.st==="won"?"m":g.st==="lost"?"x":g.st==="live"?"live":"";
  function cnt(l,gg){return gg.act!=null&&!l.man?gg.act+(l.m==="g"?(gg.act===1?" goal":" goals"):(gg.act===1?" shot":" shots"))+" · ":""}
  var dot=b.legs?"bp":b.m==="u"?"bu":b.m==="o"?"bo":"bg",last=function(n){return String(n||"").split(" ").slice(-1)[0]};
  var head='<div class="sbb '+g.st+'"><span class="bty '+dot+'"></span><span class="sbbw">'+(b.legs?'<b>Parlay</b> <span class="o">'+b.legs.length+' legs</span>':b.man?'<b>'+esc(b.nm||"Custom bet")+'</b>':'<b>'+esc(hiP?betWhat(b):last(b.nm))+'</b> '+(hiP?'':'<span>'+esc(betWhat(b))+'</span>'))+'</span><span class="sbbo">'+fmtP(b.price)+' <span class="o">'+esc(bkAb(b.book||""))+' · '+b.u+'u</span></span><span class="res '+cls+'">'+(b.legs?(g.legs.filter(function(q){return q.w>0}).length+" of "+b.legs.length+" · "):cnt(b,g))+ST[g.st]+'</span></div>';
  if(b.legs)head+='<div class="sbbl">'+b.legs.map(function(l,i){var q=g.legs[i],inG=!ts||ts.indexOf(l.t)>=0;return '<span class="'+(inG?"":"o ")+(q.w>0?"lw":q.w<0?"ll":"")+'">'+esc(last(l.nm))+' '+esc(betWhat(l))+(q.act!=null&&l.m!=="g"?' ('+q.act+')':q.act&&l.m==="g"?' ✓':'')+'</span>'}).join("")+'</div>';
  return head}
function vScores(){var dl=dayList(),day=S.day,ms=matchups(day);if(sbStale(day))sbLoad(day);
  var G=ms.map(sbGame),nl=G.filter(function(o){return o.state==="in"}).length,nf=G.filter(function(o){return o.state==="post"}).length,X=SB.day[day];
  function team(o,t,win){var r=o.rec[t],sg=o.sog[t];return '<div class="sbt'+(win===false?" lose":"")+'"><span class="sblg">'+lg(t)+'</span><b class="sbab">'+t+'</b><span class="o sbrec">'+esc(r||"")+'</span>'+(sg!=null&&o.state!=="pre"?'<span class="sbsog" title="Shots on goal">'+sg+' SOG</span>':'<span></span>')+'<span class="sbsc">'+(o.state==="pre"?"":o.sc[t]!=null?o.sc[t]:"")+'</span></div>'}
  function card(o){var m=o.m,fin=o.state==="post",live=o.state==="in",aw=fin?o.sc[m.a]>o.sc[m.h]:null,me=sbMine(m,fin);
    var per=Math.max((o.ls[m.a]||[]).length,(o.ls[m.h]||[]).length,o.state==="pre"?0:3),ls=per?'<table class="sbls"><thead><tr><th></th>'+Array.apply(null,{length:per}).map(function(_,i){return '<th>'+(i<3?i+1:i===3?"OT":"SO")+'</th>'}).join("")+'<th>T</th></tr></thead><tbody>'+[m.a,m.h].map(function(t){return '<tr><td>'+t+'</td>'+Array.apply(null,{length:per}).map(function(_,i){var v=(o.ls[t]||[])[i];return '<td>'+(v==null?"–":v)+'</td>'}).join("")+'<td><b>'+(o.sc[t]!=null?o.sc[t]:"–")+'</b></td></tr>'}).join("")+'</tbody></table>':"";
    var goals=(o.ge||[]).map(function(g){return '<li class="'+(g.t===m.h?"h":"a")+'"><span class="o">'+esc(g.clk)+'</span> '+lg(g.t)+'<b data-player="'+g.p+'">'+esc(pname(g.p))+'</b>'+(g.kind===1?' <span class="tag">PP</span>':g.kind===2?' <span class="tag">SH</span>':g.kind===3?' <span class="tag">EN</span>':'')+(g.a&&g.a.length?' <span class="o">('+esc(g.a.join(", "))+')</span>':'')+'</li>'}).join("");
    var pre=o.state==="pre"?(function(){var ms2=slate(day).filter(function(r){return r.info.key===o.key}),gk={};ms2.forEach(function(r){var s=r.info.side[r.t];if(s&&s.gk&&s.gk.p)gk[r.t]=s.gk.p});
      return '<div class="sbpre">'+[m.a,m.h].map(function(t){return gk[t]?'<span><span class="o">'+t+' goalie</span> '+esc(pname(gk[t]))+'</span>':''}).join("")+(o.tv?'<span><span class="o">TV</span> '+esc(o.tv)+'</span>':'')+'</div>'})():"";
    var mine=me.list.map(function(x){return '<span class="sbmine '+x.c+(x.st?" "+x.st:"")+'" data-player="'+x.p+'"><i>'+x.l+'</i> '+esc(x.w)+'</span>'}).join("");var myb=me.bets?'<div class="sbbets"><div class="sbbh"><span>My bets · '+me.bets+'</span><span class="o">'+(me.open?me.open+' open':'')+(me.settled?(me.open?' · ':'')+(me.u>=0?'+':'−')+Math.abs(me.u).toFixed(2)+'u settled':'')+'</span></div>'+me.list2.map(function(b){return betLine(b,[m.a,m.h])}).join('')+'</div>':'';
    return '<div class="sbc'+(live?" live":fin?" fin":" pre")+'" data-box="'+o.key+'" tabindex="0" role="button" aria-label="Box score, '+m.a+' at '+m.h+'">'+
      '<div class="sbh">'+(live?'<span class="sblive">LIVE</span>':'')+'<span class="sbst">'+esc(o.state==="pre"?(m.t||o.det||"Scheduled"):o.det)+'</span><span class="o sbbx">Box score ›</span></div>'+
      team(o,m.a,fin?aw:null)+team(o,m.h,fin?!aw:null)+ls+(goals?'<ul class="sbg">'+goals+'</ul>':'')+pre+(mine?'<div class="sbm">'+mine+'</div>':'')+myb+'</div>'}
  view.innerHTML='<section class="panel"><div class="phead"><h2>Scoreboard · '+fmtD(day)+'</h2><div class="pickers">'+dayPicker(dl)+'</div></div>'+
    '<div class="bar"><span class="tag nt">'+G.length+(G.length===1?" game":" games")+'</span>'+(nl?'<span class="tag nt w">'+nl+' live</span>':'')+(nf?'<span class="tag nt">'+nf+' final</span>':'')+'<span class="o sbat">'+(X&&!X.err?'Checked '+new Date(X.at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})+(nl?' · every minute while games are on':''):SB.busy[day]?'Checking ESPN…':X&&X.err?'ESPN could not be reached: showing the page\'s own data':'')+'</span></div>'+
    '<p class="note">Scores, periods and the clock come from ESPN, checked every minute while a game is on. Click a game for its box score. Tags along the bottom are what you have riding on it: the page\'s saved picks with their live count (green once won, red once lost) and your bets from My bets.</p>'+
    (G.length?'<div class="sbgrid">'+G.map(card).join("")+'</div>':'<p class="empty">No games on this day.</p>')+'</section>'}
function boxHtml(key){var day=key.slice(0,10),m=matchups(day).filter(function(x){return gameKey(x)===key})[0];if(!m)return "";var o=sbGame(m),doc=o.doc,me=sbMine(m,o.state==="post"),mark={};
  me.list.forEach(function(x){(mark[x.p]=mark[x.p]||[]).push(x.l)});S.bets.forEach(function(b){if(b.d!==day)return;(b.legs||[b]).forEach(function(l){if(l.p&&(mark[l.p]||[]).indexOf("Bet")<0)(mark[l.p]=mark[l.p]||[]).push("Bet")})});
  function who(name,t){var hit=null;(IX.names[normName(name)]||[]).forEach(function(p){if(!hit||(IX.P[p]&&IX.P[p].team===t))hit=p});return hit}
  function tags(p){return (mark[p]||[]).map(function(l){return '<span class="tag '+(l==="Bet"?"bxb":"bxp")+'">'+esc(l.toUpperCase())+'</span>'}).join("")}
  var head='<div class="bxh"><div class="bxt">'+lg(m.a)+'<b>'+m.a+'</b><span class="bxs">'+(o.state==="pre"?"":o.sc[m.a])+'</span></div><div class="bxmid"><span class="'+(o.state==="in"?"sblive":"")+'">'+esc(o.state==="pre"?(m.t||"Scheduled"):o.det)+'</span></div><div class="bxt r"><span class="bxs">'+(o.state==="pre"?"":o.sc[m.h])+'</span><b>'+m.h+'</b>'+lg(m.h)+'</div><button class="pm-x" id="bxClose" aria-label="Close">×</button></div>';
  var body="";
  var per=Math.max((o.ls[m.a]||[]).length,(o.ls[m.h]||[]).length);
  if(per)body+='<h4>By period</h4><div class="tw"><table class="bxtbl"><thead><tr><th></th>'+Array.apply(null,{length:per}).map(function(_,i){return '<th class="n">'+(i<3?i+1:i===3?"OT":"SO")+'</th>'}).join("")+'<th class="n">Total</th>'+(o.sog[m.a]!=null?'<th class="n">Shots</th>':'')+'</tr></thead><tbody>'+[m.a,m.h].map(function(t){return '<tr><td>'+tmL(t)+'</td>'+Array.apply(null,{length:per}).map(function(_,i){var v=(o.ls[t]||[])[i];return '<td class="n">'+(v==null?"–":v)+'</td>'}).join("")+'<td class="n"><b>'+o.sc[t]+'</b></td>'+(o.sog[m.a]!=null?'<td class="n">'+(o.sog[t]!=null?o.sog[t]:"–")+'</td>':'')+'</tr>'}).join("")+'</tbody></table></div>';
  if(o.ge&&o.ge.length)body+='<h4>Scoring</h4><div class="bxgoals">'+o.ge.map(function(g){return '<div><span class="o">'+esc(g.clk)+'</span><span class="sblg">'+lg(g.t)+'</span><span><b class="pick" data-player="'+g.p+'">'+esc(pname(g.p))+'</b>'+(g.kind===1?' <span class="tag">PP</span>':g.kind===2?' <span class="tag">SH</span>':g.kind===3?' <span class="tag">EN</span>':'')+(g.a&&g.a.length?' <span class="o">assisted by '+esc(g.a.join(", "))+'</span>':' <span class="o">unassisted</span>')+'</span></div>'}).join("")+'</div>';
  if(doc&&doc.boxscore){
    var ts=(doc.boxscore.teams||[]);if(ts.length===2){var ta=ts.filter(function(x){return eab((x.team||{}).abbreviation)===m.a})[0]||ts[0],th=ts.filter(function(x){return x!==ta})[0],keys=[];
      (ta.statistics||[]).forEach(function(s){if(s.label&&s.displayValue!=null)keys.push(s)});
      if(keys.length)body+='<h4>Team stats</h4><div class="bxts"><div class="bxtsh"><span>'+tmL(m.a)+'</span><span></span><span>'+tmL(m.h)+'</span></div>'+keys.slice(0,14).map(function(s){var v=((th.statistics||[]).filter(function(q){return q.name===s.name})[0]||{}).displayValue;return '<div><b>'+esc(s.displayValue)+'</b><span class="o">'+esc(s.label)+'</span><b>'+esc(v==null?"–":v)+'</b></div>'}).join("")+'</div>'}
    var PREF=["G","A","PTS","+/-","SOG","S","BS","HT","PIM","TK","GV","FO","TOI"],LO=["BS","HT","PIM","TK","GV","SV"]; // LO: left off on a phone
    [m.a,m.h].forEach(function(t){var tm=(doc.boxscore.players||[]).filter(function(x){return eab((x.team||{}).abbreviation)===t})[0];if(!tm)return;
      var grps=(tm.statistics||[]),split=grps.some(function(g){return /forward|defen/i.test(String(g.name||g.text||""))});
      grps.filter(function(g){return !(split&&/^skaters?$/i.test(String(g.name||g.text||"")))}).forEach(function(grp){var lb=grp.labels||[],isG=lb.indexOf("SV")>=0||lb.indexOf("SA")>=0||lb.indexOf("SV%")>=0,idx=lb.map(function(l,i){return i});
        var fw=lb.indexOf("FW"),fl=lb.indexOf("FL"),hasFO=!isG&&fw>=0&&fl>=0;
        var ks=grp.keys||[],si=-1;["shotsTotal","shotsOnGoal","shots"].forEach(function(k){if(si<0)si=ks.indexOf(k)});if(si<0)si=lb.indexOf("S"); // ESPN's S column is shots on goal (the same one the live counts use); its SOG column is shootout goals
        if(!isG){var pick=PREF.filter(function(l){return l!=="S"}).map(function(l){return l==="FO"?(hasFO?"FO":-1):l==="SOG"?si:lb.indexOf(l)}).filter(function(i){return i!==-1});if(pick.length>=3)idx=pick} // a short set that fits the card, faceoffs as won–lost
        var nmG=String(grp.name||grp.text||(isG?"Goalies":"Skaters"));nmG=nmG.charAt(0).toUpperCase()+nmG.slice(1);if(/^defen/i.test(nmG))nmG="Defensemen";
        body+='<h4>'+tmL(t)+' '+esc(nmG)+'</h4><div class="tw"><table class="bxtbl bxpl"><thead><tr><th>Player</th>'+idx.map(function(i){return '<th class="n'+(LO.indexOf(lb[i])>=0?" bxlo":"")+'">'+esc(i==="FO"?"FO":i===si&&!isG?"SOG":lb[i])+'</th>'}).join("")+'</tr></thead><tbody>'+
          (grp.athletes||[]).map(function(a){var x=a.athlete||{},p=who(x.displayName||"",t);return '<tr'+(p&&IX.P[p]?' class="pick" data-player="'+p+'"':'')+'><td><span class="o">'+esc(x.jersey||"")+'</span> <b>'+esc(x.displayName||"")+'</b> <span class="o">'+esc((x.position||{}).abbreviation||"")+'</span> '+(p?tags(p):'')+'</td>'+idx.map(function(i){var st=a.stats||[],v=i==="FO"?(+st[fw]||+st[fl]?(st[fw]||0)+"–"+(st[fl]||0):""):st[i];return '<td class="n'+(LO.indexOf(lb[i])>=0?" bxlo":"")+'">'+(v==null||v===""?'<span class="o">–</span>':esc(v))+'</td>'}).join("")+'</tr>'}).join("")+'</tbody></table></div>'})})}
  else if(m.g){[m.a,m.h].forEach(function(t){var rows=m.g.p[t].slice();
      body+='<h4>'+tmL(t)+' Skaters</h4><div class="tw"><table class="bxtbl bxpl"><thead><tr><th>Player</th><th class="n">G</th><th class="n">S</th><th class="n">TOI</th><th class="n">PP TOI</th></tr></thead><tbody>'+rows.map(function(r){var mm=function(s){return Math.floor(s/60)+":"+("0"+s%60).slice(-2)};return '<tr class="pick" data-player="'+r[0]+'"><td><b>'+esc(pname(r[0]))+'</b> <span class="o">'+esc(ppos(r[0]))+'</span> '+tags(r[0])+'</td><td class="n">'+(r[1]||"–")+'</td><td class="n">'+r[2]+'</td><td class="n">'+mm(r[6])+'</td><td class="n">'+(r[7]?mm(r[7]):"–")+'</td></tr>'}).join("")+'</tbody></table></div>';
      var gk=m.g.g[t];if(gk.length)body+='<h4>'+tmL(t)+' Goalies</h4><div class="tw"><table class="bxtbl"><thead><tr><th>Goalie</th><th class="n">Shots against</th><th class="n">Goals against</th><th class="n">Save %</th></tr></thead><tbody>'+gk.map(function(k){return '<tr><td><b>'+esc(pname(k[0]))+'</b></td><td class="n">'+k[1]+'</td><td class="n">'+k[2]+'</td><td class="n">'+(k[1]?((k[1]-k[2])/k[1]).toFixed(3).replace(/^0/,""):"–")+'</td></tr>'}).join("")+'</tbody></table></div>'})}
  else if(o.state==="pre")body+='<p class="empty">The box score fills in once the puck drops.</p>';
  else body+='<p class="empty">'+(SB.busy[day]?"Loading the box score from ESPN…":"The box score could not be loaded from ESPN just now. It will try again within a minute.")+'</p>';
  return '<div class="pm bx" role="dialog" aria-label="Box score">'+head+'<div class="pm-body">'+body+'</div></div>'}
function openBox(key,keep){BX.key=key;var el=BX.el||(BX.el=document.body.appendChild(Object.assign(document.createElement("div"),{id:"bxRoot",className:"pm-back"}))),sc=keep&&el.querySelector(".pm")?el.querySelector(".pm").scrollTop:0;
  el.innerHTML=boxHtml(key);el.style.display="flex";document.body.style.overflow="hidden";if(keep&&el.querySelector(".pm"))el.querySelector(".pm").scrollTop=sc;else{var x=document.getElementById("bxClose");if(x)x.focus()}
  if(!keep){var day=key.slice(0,10);if(sbStale(day))sbLoad(day)}}
function closeBox(){if(BX.el){BX.el.style.display="none";BX.el.innerHTML=""}BX.key=null;document.body.style.overflow=""}
if(typeof window!=="undefined"&&/^https?:$/.test((typeof location!=="undefined"&&location.protocol)||""))setInterval(function(){if(!D||document.hidden)return;var d=BX.key?BX.key.slice(0,10):S.tab==="scores"?S.day:null;if(d&&sbStale(d))sbLoad(d)},30000);
/* ================= DFS: FanDuel lineups for tournaments =================
   Projections come from the same model as the rest of the page: goals (the market-scaled goal chance), assists (his usual share of his
   team's goals times tonight's expected team goals), shots on goal (xSOG), blocked shots and the power-play / short-handed bonuses.
   Goalies: win chance from the moneyline, saves and goals against from the other side's expected shots and goals.
   Salaries come from the FanDuel player list the user uploads. Lineups are built by an integer program (javascript-lp-solver),
   each one around a forced stack (a forward line or the top power-play unit), with randomness for variety and caps on exposure. */
var DFS=(function(){var d={n:10,obj:"ceil",stack:"any",exp:.6,minSal:54000,noOppG:1,rand:.5,lev:.25,lock:{},ban:{},ownOv:{}};try{var v=JSON.parse(localStorage.getItem("golDfs")||"null");if(v)Object.keys(v).forEach(function(k){d[k]=v[k]})}catch(_){}return d})();
var FDSAL=(function(){try{return JSON.parse(localStorage.getItem("golFDsal")||"null")}catch(_){return null}})(),DFSOUT=null;
