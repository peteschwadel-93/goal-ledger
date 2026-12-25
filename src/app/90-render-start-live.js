function render(){
  if(!D)return;
  G=D.games.filter(function(g){return (S.po==="all"||String(g.po)===S.po)&&(S.ssn==="all"||String(g.s)===S.ssn)});
  [["#seg-ssn",S.ssn],["#seg-po",S.po],["#seg-n",S.n]].forEach(function(x){[].forEach.call(document.querySelectorAll(x[0]+" button"),function(b){b.setAttribute("aria-pressed",b.dataset.v===String(x[1]))})});
  [].forEach.call(document.querySelectorAll("#tabs button"),function(b){b.setAttribute("aria-selected",b.dataset.tab===S.tab)});
  $("filters").hidden=["scores","picks","slate","shots","feed","movers","lineups","tracker","bets","player"].indexOf(S.tab)>=0;
  var keep=document.activeElement&&document.activeElement.id,pos=keep==="q"?document.activeElement.selectionStart:null;
  if(!G.length&&["scores","picks","slate","shots","feed","movers","lineups","tracker","bets","player"].indexOf(S.tab)<0){view.innerHTML='<p class="empty">No games match these filters.</p>';return}
  var tws=function(){return view.querySelectorAll?view.querySelectorAll(".tw"):[]},sx=view._tab===S.tab?[].map.call(tws(),function(e){return e.scrollLeft}):[]; // a redraw of the same tab (a sort, a filter, a live update) keeps each table where it was scrolled to
  LAZY.on=view._tab!==S.tab;LAZY.q=[];TABS[S.tab]();LAZY.on=0;var td=todayET();S.bets.forEach(function(b){if(b.d>=td&&!b.man)try{betChance(b)}catch(_){}});clvSweep();if(BCD){BCD=0;saveBets()}renderSlip();pinFix();lazyRest();view._tab=S.tab;betCount();
  [].forEach.call(tws(),function(e,i){if(sx[i])e.scrollLeft=sx[i]});
  if(keep&&$(keep)){$(keep).focus();if(pos!=null&&$(keep).setSelectionRange)try{$(keep).setSelectionRange(pos,pos)}catch(_){}}
}
var PINW={},LAZY={on:0,first:45,q:[]};
function lazyRest(){var q=LAZY.q;LAZY.q=[];if(!q.length)return;requestAnimationFrame(function(){setTimeout(function(){q.forEach(function(j){
  var tb=view.querySelector('th[data-sort^="'+j.id+'|"]');tb=tb&&tb.closest("table");tb=tb&&tb.tBodies[0];if(tb)tb.insertAdjacentHTML("beforeend",j.rows.map(j.f).join(""))})},0)})}
function pinFix(){ // team, player and opponent stay put while the rest of a wide table scrolls sideways: each needs to know how wide the ones before it are
  [].forEach.call(document.querySelectorAll("table.pin3"),function(t){var th=t.querySelectorAll("thead th");if(th.length<3)return;
    function fit(){var a=th[0].getBoundingClientRect().width,b=th[1].getBoundingClientRect().width,id=t.dataset.tid,o=PINW[id];if(o&&Math.abs(o[0]-a)<.5&&Math.abs(o[1]-a-b)<.5&&t.style.getPropertyValue("--p1"))return;
      if(id)PINW[id]=[a,a+b];t.style.setProperty("--p1",a+"px");t.style.setProperty("--p2",(a+b)+"px")}
    if(typeof ResizeObserver==="undefined")fit();if(!t._ro&&typeof ResizeObserver!=="undefined"){t._ro=new ResizeObserver(fit);t._ro.observe(th[0]);t._ro.observe(th[1])}})} // logos and fonts arrive after the first draw and change the widths
if(typeof window!=="undefined"&&window.addEventListener)window.addEventListener("resize",pinFix);
function save(){try{localStorage.setItem("gol",JSON.stringify({a:S.a,b:S.b,px:S.px,goalie:S.goalie,rank:S.rank,unit:S.unit,book:S.book}))}catch(_){}}
function go(tab){S.tab=tab;try{history.replaceState(null,"","#"+tab)}catch(_){}render();window.scrollTo(0,0)}

/* ---- events ---- */
var TIP={el:null,at:null,pin:0};
function showTip(h,pin){var el=TIP.el||(TIP.el=document.body.appendChild(Object.assign(document.createElement("div"),{className:"bktip"})));
  var l=h.dataset.bk.split("|").map(function(x){var i=x.lastIndexOf(":");return[x.slice(0,i),+x.slice(i+1)]}).sort(function(a,b){return payout(b[1])-payout(a[1])}),best=l[0][1],bet=h.dataset.bet;pin=pin&&bet?1:0;
  var bt=bet?bet.split("|"):null,MIN=.03; // each book's edge at the chance the tables use; under +3% is shown as too thin
  function chAt(lbl){if(!bt)return null;var mm=/^(.*) · (\d+(?:\.\d+)?)$/.exec(lbl),line=bt[3]===""?null:+bt[3];if(mm&&bt[2]!=="g")line=+mm[2];try{return legChance({d:bt[1],p:+bt[0],m:bt[2],line:line})}catch(_){return null}}
  var ch0=chAt(""),need=ch0&&ch0>0&&ch0<.97?amer((1+MIN)/ch0):null;
  el.innerHTML='<div class="bkh">'+esc(h.dataset.nm)+' <span>'+l.length+(l.length>1?" books":" book")+'</span></div>'+
    (ch0!=null?'<div class="bkc">Chance <b>'+p1(ch0)+'</b>'+(need!=null&&(1+MIN)/ch0>1.01?' · +3% needs <b>'+fmtP(need)+'</b> or better':'')+'</div>':'')+
    l.map(function(x){var c=chAt(x[0]),e=c==null?null:c*payout(x[1])-1;return '<div class="bkr'+(x[1]===best?" top":"")+(x[0]===h.dataset.at?" at":"")+(e!=null&&e<MIN?" thin":"")+'"'+(pin?' data-add="'+esc(x[0]+"|"+x[1])+'" role="button" tabindex="0"':'')+'><span>'+esc(x[0])+'</span>'+(e!=null?'<em class="'+(e>=MIN?"ok":e>=0?"lo":"neg")+'">'+(e>=0?"+":"−")+Math.abs(Math.round(e*100))+'%</em>':'')+'<b>'+fmtP(x[1])+'</b>'+(pin?'<i>+ add</i>':'')+'</div>'}).join("")+
    (bet?'<div class="bkf">'+(ch0!=null?"Edge at each book; under +3% is dimmed. ":"")+(pin?"Pick the book you bet it at. You can change the odds afterwards in My bets.":"Click the price to add it to My bets or a parlay")+'</div>'+(pin?'<button class="btn2 pbadd" type="button" data-padd="1">+ Add to parlay</button>':''):'');
  el.className="bktip"+(pin?" pin":"");TIP.pin=pin;TIP.bet=bet||null;TIP.nm=h.dataset.nm;
  el.style.display="block";var r=h.getBoundingClientRect(),w=el.offsetWidth,ht=el.offsetHeight,x=Math.min(window.innerWidth-w-8,Math.max(8,r.left+r.width/2-w/2)),y=r.bottom+6+ht>window.innerHeight?r.top-ht-6:r.bottom+6;
  el.style.left=x+"px";el.style.top=Math.max(8,y)+"px";TIP.at=h}
function hideTip(){if(TIP.el)TIP.el.style.display="none";TIP.at=null;TIP.pin=0}
function showInfo(h){var el=TIP.el||(TIP.el=document.body.appendChild(Object.assign(document.createElement("div"),{className:"bktip"})));
  el.innerHTML='<div class="bkh">'+esc(h.dataset.th)+'</div>'+h.dataset.tip.split(";").map(function(x,i){var k=x.split("|");return '<div class="bkr'+(i===0?" top":"")+'"><span>'+esc(k[0])+'</span><b>'+esc(k[1])+'</b></div>'}).join("");
  el.className="bktip";TIP.pin=0;TIP.bet=null;el.style.display="block";var r=h.getBoundingClientRect(),w=el.offsetWidth,ht=el.offsetHeight,x=Math.min(window.innerWidth-w-8,Math.max(8,r.left+r.width/2-w/2)),y=r.bottom+6+ht>window.innerHeight?r.top-ht-6:r.bottom+6;
  el.style.left=x+"px";el.style.top=Math.max(8,y)+"px";TIP.at=h}
document.addEventListener("mouseover",function(e){var h=e.target.closest&&e.target.closest(".pxh,.chh");if(TIP.pin)return;if(h){if(TIP.at!==h)(h.dataset.tip?showInfo:showTip)(h)}else if(TIP.at)hideTip()});
document.addEventListener("focusin",function(e){var h=e.target.closest&&e.target.closest(".pxh");if(h&&!TIP.pin)showTip(h)});
document.addEventListener("focusout",function(e){if(!TIP.pin&&e.target.closest&&e.target.closest(".pxh"))hideTip()});
document.addEventListener("scroll",hideTip,true);
document.addEventListener("click",function(e){
  var dk=e.target.closest("[data-dlock],[data-dban]");if(dk){var q=+(dk.dataset.dlock||dk.dataset.dban),o=dk.dataset.dlock?DFS.lock:DFS.ban,o2=dk.dataset.dlock?DFS.ban:DFS.lock;if(o[q])delete o[q];else{o[q]=1;delete o2[q]}saveDfs();return render()}
  if(e.target.closest("#dfsGo")){var b=e.target.closest("#dfsGo");b.disabled=true;b.textContent="Building…";return setTimeout(function(){dfsBuild(S.day)},30)}
  if(e.target.closest("#dfsCsv"))return dfsExport();
  if(e.target.closest("#ownSave"))return ownImport(($("ownTxt")||{}).value,S.day);
  var pad=e.target.closest(".bktip [data-padd]");if(pad){pbAdd(TIP.bet,TIP.nm);return hideTip()}
  if(e.target.closest("#slip")){var sid=e.target.closest("[id]");sid=sid&&sid.id; // the parlay slip
    if(sid==="pbTog"){PB.open=true;savePB();return renderSlip()}if(sid==="pbX"){PB.open=false;savePB();return renderSlip()}
    var pdl=e.target.closest("[data-pbdel]");if(pdl){PB.legs.splice(+pdl.dataset.pbdel,1);savePB();return renderSlip()}
    if(sid==="pbAdd")return pbLog();if(sid==="pbClear"){PB.legs=[];savePB();return renderSlip()}return}
  var ad=e.target.closest(".bktip [data-add]");if(ad){var ax=ad.dataset.add,ai=ax.lastIndexOf("|");addBet(TIP.bet,TIP.nm,ax.slice(0,ai),+ax.slice(ai+1));return hideTip()}
  if(e.target.closest(".bktip"))return;
  if(e.target.closest("input,select"))return;
  var bd=e.target.closest("[data-bdel]");if(bd){S.bets=S.bets.filter(function(b){return b.id!==bd.dataset.bdel});saveBets();return render()}
  if(e.target.id==="betExport")return betExport();
  if(e.target.id==="betParlay")return betParlay();
  if(e.target.id==="betParlayK")return betParlay(1);
  if(e.target.id==="betCustom")return betCustom();
  var pza=e.target.closest("[data-pz]");if(pza)return pzAdd(+pza.dataset.pz);
  var bdt=e.target.closest("[data-bdate]");if(bdt){S.bdEdit=bdt.dataset.bdate;render();var di=document.querySelector('input[data-be="'+S.bdEdit+'|d"]');if(di){di.focus();try{di.showPicker&&di.showPicker()}catch(_){}}return}
  var bsp=e.target.closest("[data-bsplit]");if(bsp)return betSplit(bsp.dataset.bsplit);
  var bcp=e.target.closest("[data-bcopy]");if(bcp)return betCopy(bcp.dataset.bcopy);
  if(e.target.id==="betImport"){var fi=$("betFile");if(fi)fi.click();return}
  var bf=e.target.closest("[data-bf]");if(bf){S.betF=bf.dataset.bf;return render()}
  if(BX.key&&e.target.closest("#bxRoot")){ // the box score: close on the ×, or a click on the dimmed page behind it; a player opens his card
    if(e.target.id==="bxRoot"||e.target.closest("#bxClose"))return closeBox();
    var bpl=e.target.closest("[data-player]");if(bpl){closeBox();return openPlayer(+bpl.dataset.player)}return}
  var sbx=e.target.closest("[data-box]");if(sbx&&!e.target.closest("[data-player]"))return openBox(sbx.dataset.box);
  if(PM.p!=null&&e.target.closest("#pmRoot")){ // the player card: close on the ×, or a click on the dimmed page behind it
    if(e.target.id==="pmRoot"||e.target.closest("#pmClose"))return closePlayer();
    var ps=e.target.closest("[data-pms]");if(ps){S.pmS=ps.dataset.pms==="all"?"all":+ps.dataset.pms;return openPlayer(PM.p)}
    if(e.target.closest("#pmWork")){S.pmW=S.pmW?0:1;var sc=PM.el.querySelector(".pm").scrollTop;openPlayer(PM.p);PM.el.querySelector(".pm").scrollTop=sc;if(S.pmW){var w=PM.el.querySelector(".pm-work");if(w&&w.scrollIntoView)w.scrollIntoView({behavior:"smooth",block:"start"})}return}
    var hp=e.target.closest(".pxh");if(hp)return TIP.at===hp&&(TIP.pin||!hp.dataset.bet)?hideTip():showTip(hp,1);hideTip();return}
  var ph=e.target.closest(".pxh");if(ph){e.stopPropagation();return TIP.el&&TIP.at===ph&&(TIP.pin||!ph.dataset.bet)?hideTip():showTip(ph,1)}hideTip();
  var jp=e.target.closest("[data-jump]");if(jp){var to=document.getElementById(jp.dataset.jump);if(to)to.scrollIntoView({behavior:"smooth",block:"start"});return}
  var t=e.target.closest("[data-tab]");if(t){S.tab=t.dataset.tab;try{history.replaceState(null,"","#"+S.tab)}catch(_){}
    [].forEach.call(document.querySelectorAll("#tabs button"),function(b){b.setAttribute("aria-selected",b.dataset.tab===S.tab)}); // the tab lights up the moment it is clicked; the page under it is drawn on the next frame
    var want=S.tab;requestAnimationFrame(function(){setTimeout(function(){if(S.tab===want)render()},0)});return}
  var b=e.target.closest(".seg button");
  if(b){var id=b.parentNode.id,v=b.dataset.v;
    if(id==="seg-po")S.po=v;else if(id==="seg-n")S.n=+v;else if(id==="seg-ssn")S.ssn=v;else if(id==="seg-rank"){S.rank=v;S.topN=12;save()}
    else if(id==="seg-pos")S.pos=v;else if(id==="seg-mkt")S.mkt=+v;else if(id==="seg-all")S.slateAll=+v;else if(id==="seg-ldpos")S.ldPos=v;else if(id==="seg-trks"){S.trkS=+v;S.trkN=30}else if(id==="seg-lu")S.luSort=v;else if(id==="seg-luv"){S.luView=v;S.luSort="lines"}else if(id==="seg-mvv")S.mvView=v;else if(id==="seg-mvr")S.mvRows=v;else if(id==="seg-gc")S.gcSort=v;else if(id==="seg-gcn")S.gcN=+v;else return;
    return render()}
  var id2=e.target.id;
  if(id2==="dayPrev"||id2==="dayNext"){var dl=dayList(),i=dl.all.indexOf(S.day)+(id2==="dayPrev"?1:-1);if(dl.all[i]){S.day=dl.all[i];S.topN=12;render()}return}
  if(id2==="topMore"){S.topN+=12;return render()}
  if(id2==="trkMore"){S.trkN+=30;return render()}
  if(id2==="gamesMore"||id2==="logMore"){S.logN+=30;return render()}
  var hs=e.target.closest(".hs");if(hs){if(hs.dataset.gcs)S.gcSort=hs.dataset.gcs;else S.luSort=hs.dataset.lus;return render()}
  var pb=e.target.closest("[data-pl]");if(pb)return openPlayer(+pb.dataset.pl);
  var th=e.target.closest("th[data-sort]");if(th)return sortBy(th);
  var r=e.target.closest("[data-player]");if(r)return openPlayer(+r.dataset.player);
});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&TIP.pin)return hideTip();if(e.key==="Escape"&&PM.p!=null)return closePlayer();if(e.key==="Escape"&&BX.key)return closeBox();if(e.key!=="Enter"&&e.key!==" ")return;
  var ka=e.target.closest&&e.target.closest(".bktip [data-add]");if(ka){e.preventDefault();return ka.click()}
  var kb=e.target.matches&&e.target.matches("[data-box]")?e.target:null;if(kb){e.preventDefault();return openBox(kb.dataset.box)}
  var kp=e.target.matches&&e.target.matches(".pxh[data-bet]")?e.target:null;if(kp){e.preventDefault();return showTip(kp,1)}
  var th=e.target.closest("th[data-sort]");if(th){e.preventDefault();return sortBy(th)}
  var hs=e.target.closest&&e.target.closest(".hs");if(hs){e.preventDefault();if(hs.dataset.gcs)S.gcSort=hs.dataset.gcs;else S.luSort=hs.dataset.lus;return render()}
  var r=e.target.matches&&e.target.matches("[data-player]")?e.target:null;if(r){e.preventDefault();openPlayer(+r.dataset.player)}});
function sortBy(th){var p=th.dataset.sort.split("|"),cur=S.sort[p[0]];
  if(cur&&cur.k===p[1])cur.dir=-cur.dir;else if(!cur&&th.getAttribute("aria-sort"))S.sort[p[0]]={k:p[1],dir:th.getAttribute("aria-sort")==="descending"?1:-1};
  else S.sort[p[0]]={k:p[1],dir:th.classList.contains("n")?-1:1};render()}
document.addEventListener("change",function(e){var t=e.target,id=t.id,v=t.value;
  if(id==="pbBook"){PB.book=v;savePB();return renderSlip()}if(id==="pbBoost"){var bb=parseFloat(String(v).replace(/[^0-9.]/g,""));PB.boost=bb>0?bb:0;savePB();return renderSlip()}
  if(id==="pbUnits"){var pu=parseFloat(String(v).replace(/[^0-9.]/g,""));if(pu>0)PB.units=Math.round(pu*100)/100;savePB();return renderSlip()}
  if(t.dataset.be){var bp=t.dataset.be.split("|"),bb=S.bets.filter(function(b){return b.id===bp[0]})[0];if(!bb)return;
    if(bp[1]==="price"){var bn=parseInt(String(v).replace(/[^0-9+-]/g,""),10);if(bn&&Math.abs(bn)>=100)bb.price=bn}
    else if(bp[1]==="u"){var bu=parseFloat(String(v).replace(/[^0-9.]/g,""));if(bu>0)bb.u=Math.round(bu*100)/100}
    else if(bp[1]==="res")bb.res=v;
    else if(bp[1]==="nm")bb.nm=String(v).slice(0,80);else if(bp[1]==="book"){if(v==="__other"){bb.bko=1;bb.book=""}else bb.book=String(v).slice(0,30)}else if(bp[1]==="m"&&BKIND[v])bb.m=v;else if(bp[1]==="d"&&/^\d{4}-\d\d-\d\d$/.test(v)){bb.d=v;S.bdEdit=null}
    saveBets();return render()}
  if(id==="betFile")return betImport(t);
  if(t.dataset.bsel){S.bsel=S.bsel||{};S.bsel[t.dataset.bsel]=t.checked;return render()}
  if(t.dataset.px){var n=parseInt(String(v).replace(/[^0-9+-]/g,""),10),k=S.day+"|"+t.dataset.px;
    if(!v.trim())delete S.px[k];else if(n&&Math.abs(n)>=100)S.px[k]=n;else{t.value="";return}
    save();return render()}
  if(id==="fdFile")return fdImport(t);
  if(/^dfs(N|Obj|Stack|Exp|Rand|Min|OppG|Lev|Sort)$/.test(id)){var k={dfsN:"n",dfsObj:"obj",dfsStack:"stack",dfsExp:"exp",dfsRand:"rand",dfsMin:"minSal",dfsOppG:"noOppG",dfsLev:"lev",dfsSort:"sort"}[id];DFS[k]=id==="dfsOppG"?(t.checked?1:0):/^(obj|stack|sort)$/.test(k)?v:+String(v).replace(/[^0-9.]/g,"")||0;saveDfs();return render()}
  if(id==="expoCap"){var cu=parseFloat(String(v).replace(/[^0-9.]/g,""));if(cu>0){EXPO=cu;try{localStorage.setItem("golCap",String(cu))}catch(_){}}return render()}
  if(id==="unitSize"){var u=parseFloat(String(v).replace(/[^0-9.]/g,""));if(u>0)S.unit=u;save();return render()}
  if(t.dataset.gk){S.goalie[t.dataset.gk]=+v;save();return render()}
  if(id==="selA")S.a=v;else if(id==="selB")S.b=v;else if(id==="selDay"){S.day=v;S.topN=12}else if(id==="selBook"){S.book=v;S.topN=12}else if(id==="selMinP"){S.minP=v==="np"?"np":+v;S.topN=12}
  else if(id==="ldTeam")S.ldTeam=v;else if(id==="ldMin")S.ldMin=+v;else if(id==="selLog"){S.logTeam=v;S.logN=30}else return;
  save();render()});
document.addEventListener("input",function(e){if(e.target.id==="q"){S.q=e.target.value;render()}});

/* ---- boot: data embedded in the file if present, otherwise data.json next to the page ---- */
function start(d){
  D=d;build();var saved={};
  try{saved=JSON.parse(localStorage.getItem("gol"))||{}}catch(_){}
  var ts=teams(),last=d.games[d.games.length-1],today=todayET(),next=(d.sched||[]).filter(function(x){return x.d>=today})[0];
  S.a=ts.indexOf(saved.a)>=0?saved.a:(next?next.a:last.a);S.b=ts.indexOf(saved.b)>=0?saved.b:(next?next.h:last.h);
  if(!S.booted){S.px={}; /* typed prices were removed: the table shows the feed only */ S.goalie=saved.goalie||{};if(saved.rank)S.rank=saved.rank;if(saved.unit>0)S.unit=saved.unit;if(typeof saved.book==="string")S.book=saved.book;
    Object.keys(S.px).forEach(function(k){if(k.slice(0,10)<today)delete S.px[k]});Object.keys(S.goalie).forEach(function(k){if(k.slice(0,10)<today)delete S.goalie[k]})}
  var ss=d.seasons||[];$("ssnWrap").hidden=ss.length<2;
  $("seg-ssn").innerHTML='<button data-v="all">All</button>'+ss.map(function(y){return '<button data-v="'+y+'">'+y+"-"+String(y+1).slice(2)+'</button>'}).join("");
  if(!S.booted){var cur=ss[ss.length-1],nCur=d.games.filter(function(g){return g.s===cur}).length;S.ssn=String(cur);if(nCur<240)S.ldMin=1; // early in a season nobody has five games yet, and the Leaders tab would open empty
    var h=(location.hash||"").slice(1);if(TABS[h])S.tab=h}
  S.booted=1;applyLive();
  $("subline").textContent=d.season+" · who scores tonight, from NHL play-by-play, shift charts and the prices on offer.";
  $("fresh").innerHTML=d.games.length+" games through "+fmtD(d.through)+", "+d.through.slice(0,4)+"<br>data built "+esc(d.built.replace("T"," ").replace("Z"," UTC"))+(d.odds&&d.odds.left!=null?"<br>"+esc(d.odds.left)+" price requests left":"")+(d.oddsNote?"<br>"+esc(d.oddsNote):"");
  render();
}
function fail(){$("fresh").textContent="No data loaded";
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){view.innerHTML='<p class="empty">The first refresh is still downloading the season files. This page reloads itself every 30 seconds until they are in.</p>';setTimeout(function(){location.reload()},30000);return}
  view.innerHTML='<p class="empty">The game data did not load. Reload the page; if it stays empty, rebuild the data with build_data.py.</p>'}
var served=/^https?:$/.test(location.protocol)&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function say(t){$("refreshMsg").hidden=!t;$("refreshMsg").textContent=t||""}
if(served){
  $("refreshBtn").hidden=false;
  $("refreshBtn").addEventListener("click",function(){var b=this,before=D?D.games.length:0;b.disabled=true;b.textContent="Refreshing…";
    say("Fetching games, injuries and prices. The first run downloads about 100 MB and can take a few minutes.");
    fetch("/refresh",{method:"POST"}).then(function(r){return r.json()}).then(function(d){
      if(d.error){say("Not refreshed: "+d.error+". Showing the data you already had.");return}
      start(d);say((d.games.length-before>0?(d.games.length-before)+" new games added.":"Games already up to date.")+(d.hasKey?"":" No Odds API key found, so no prices: put it in odds_key.txt next to the script.")+(d.note?" "+d.note+".":""));
    }).catch(function(){say("Not refreshed: the local helper did not answer. Start build_data.py --serve again.")})
    .then(function(){b.disabled=false;b.textContent="Refresh"})});
  setInterval(function(){var b=$("refreshBtn");if(D&&!b.disabled&&!document.hidden&&(D.sched||[]).some(function(x){return x.d===todayET()}))b.click()},900000);
}else if(/^https?:$/.test(location.protocol)){ // hosted copy: a scheduled job rebuilds data.json, so pick up the new one without a reload
  setInterval(function(){if(!D||document.hidden)return;fetch("data.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.built!==D.built)start(d)}).catch(function(){})},600000);
}else if(location.protocol==="file:"){say("This copy does not update itself. Run python3 build_data.py --install once, then use http://localhost:8766")}
/* ---- live goals: while games are on, the page itself asks ESPN's public scoreboard once a minute, so a goal shows up without
   waiting for the half-hourly rebuild. Nothing is stored; the overnight archive remains the record. ---- */
var LIVE={},ESPN="https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/",EAB={ANH:"ANA",TB:"TBL",SJ:"SJS",NJ:"NJD",LA:"LAK",UTAH:"UTA",UTH:"UTA",VGS:"VGK",WAS:"WSH",MON:"MTL",CLB:"CBJ",NAS:"NSH",WIN:"WPG",CAL:"CGY"};
function eab(x){return EAB[x]||x}
function applyLive(){var ch=0;(D.sched||[]).forEach(function(m){var L=LIVE[gameKey(m)];if(!L)return;
  var sig=JSON.stringify([L.gl,L.sc,L.st,(L.ge||[]).length,L.sg]);if(m._live!==sig){m._live=sig;BSL.tick=(BSL.tick||0)+1;m.gl=L.gl;m.sc=L.sc;m.st=L.st;if(L.sg)m.sg=L.sg;ch=1}});return ch}
function liveShots(doc,t){ // shots on goal by player id for one team, from ESPN's box score; an empty object if the column cannot be found
  var out={};((doc.boxscore||{}).players||[]).forEach(function(tm){if(eab((tm.team||{}).abbreviation)!==t)return;
    (tm.statistics||[]).forEach(function(grp){var ks=grp.keys||[],si=-1;["shotsTotal","shotsOnGoal","shots","totalShots"].forEach(function(k){if(si<0)si=ks.indexOf(k)});
      if(si<0){var lb=grp.labels||[];["S","SOG"].forEach(function(k){if(si<0)si=lb.indexOf(k)})}
      if(si<0||ks.indexOf("goals")<0)return; // skaters only: the goalie group has no goals column
      (grp.athletes||[]).forEach(function(a){var n=+((a.stats||[])[si]);if(isNaN(n))return;var k=normName((a.athlete||{}).displayName),hit=null;
        (IX.names[k]||[]).forEach(function(p){if(ppos(p)!=="G"&&(!hit||(IX.P[p]&&IX.P[p].team===t)))hit=p});
        if(hit)out[hit]=n})})});return out}
function liveBox(doc,t){ // goals by player id for one team, from ESPN's box score (shootout goals are a separate column and are left out)
  var out={};((doc.boxscore||{}).players||[]).forEach(function(tm){if(eab((tm.team||{}).abbreviation)!==t)return;
    (tm.statistics||[]).forEach(function(grp){var gi=(grp.keys||[]).indexOf("goals");if(gi<0)return;
      (grp.athletes||[]).forEach(function(a){var n=+((a.stats||[])[gi])||0;if(!n)return;var k=normName((a.athlete||{}).displayName),hit=null;
        (IX.names[k]||[]).forEach(function(p){if(ppos(p)!=="G"&&(!hit||(IX.P[p]&&IX.P[p].team===t)))hit=p});
        if(hit)out[hit]=n})})});return out}
function livePlays(doc,m){ // ESPN's scoring plays as goal events; anything unexpected gives an empty list and the feed falls back to counts
  try{var tid={},ath={};(((doc.header||{}).competitions||[])[0]||{competitors:[]}).competitors.forEach(function(c){tid[(c.team||{}).id]=eab((c.team||{}).abbreviation)});
    ((doc.boxscore||{}).players||[]).forEach(function(tm){var t=eab((tm.team||{}).abbreviation);tid[(tm.team||{}).id]=t;(tm.statistics||[]).forEach(function(g){(g.athletes||[]).forEach(function(a){var x=a.athlete||{};ath[x.id]=[x.displayName,t]})})});
    var out=[];(doc.plays||[]).forEach(function(p){if(!p.scoringPlay)return;var ty=String((p.type||{}).text||""),per=+((p.period||{}).number)||0;
      if(/shootout/i.test(ty+" "+(p.text||""))||((p.period||{}).type||"")==="shootout"||(per>4&&m.gid&&String(m.gid).slice(4,6)!=="03"))return;
      var ps=p.participants||[],sc=ps.filter(function(x){return /scor/i.test(x.type||"")})[0]||ps[0];if(!sc)return;
      var id=(sc.athlete||{}).id,info=ath[id]||[(sc.athlete||{}).displayName,tid[(p.team||{}).id]];if(!info[0])return;
      var t=tid[(p.team||{}).id]||info[1],hit=null;(IX.names[normName(info[0])]||[]).forEach(function(q){if(ppos(q)!=="G"&&(!hit||(IX.P[q]&&IX.P[q].team===t)))hit=q});if(!hit)return;
      var st=String((p.strength||{}).text||ty),clk=String((p.clock||{}).displayValue||""),mm=clk.split(":"),inP=mm.length===2?(+mm[0])*60+(+mm[1]):0;
      out.push({p:hit,t:t,per:per,clk:(per>3?"OT":"P"+per)+(clk?" "+clk:""),sec:(Math.max(per,1)-1)*1200+inP,
        kind:/empty/i.test(st+(p.text||""))?3:/power/i.test(st)?1:/short/i.test(st)?2:0,
        a:ps.filter(function(x){return x!==sc&&/assist/i.test(x.type||"")}).map(function(x){return (ath[(x.athlete||{}).id]||[])[0]||(x.athlete||{}).displayName||""}).filter(Boolean),
        wall:p.wallclock?Date.parse(p.wallclock):null})});
    return out}catch(_){return []}}
function liveTick(){
  if(!D||document.hidden)return;var day=todayET(),ms=(D.sched||[]).filter(function(m){return m.d===day&&Date.parse(m.ts)<Date.now()+6e5});
  var yday=new Date(Date.now()-864e5*.5);ms=ms.concat((D.sched||[]).filter(function(m){return m.d<day&&!/FINAL/.test((LIVE[gameKey(m)]||{}).st||"")&&Date.parse(m.ts)>Date.now()-864e5*.4}));
  if(!ms.length)return;
  var dates={};ms.forEach(function(m){dates[m.d.replace(/-/g,"")]=1});
  Promise.all(Object.keys(dates).map(function(d){return fetch(ESPN+"scoreboard?dates="+d,{cache:"no-store"}).then(function(r){return r.json()})})).then(function(boards){
    var jobs=[];boards.forEach(function(b){(b.events||[]).forEach(function(e){var c=(e.competitions||[])[0]||{},st=((c.status||e.status||{}).type||{}).state,h=null,a=null,hs=0,as=0;
      (c.competitors||[]).forEach(function(x){var ab=eab((x.team||{}).abbreviation);if(x.homeAway==="home"){h=ab;hs=+x.score||0}else{a=ab;as=+x.score||0}});
      var m=ms.filter(function(x){return x.h===h&&x.a===a})[0];if(!m||(st!=="in"&&st!=="post"))return;
      var key=gameKey(m),L=LIVE[key];if(L&&L.st==="FINAL")return;
      jobs.push(fetch(ESPN+"summary?event="+e.id,{cache:"no-store"}).then(function(r){return r.json()}).then(function(doc){
        var gl=liveBox(doc,a),g2=liveBox(doc,h);Object.keys(g2).forEach(function(p){gl[p]=g2[p]});
        var sg=liveShots(doc,a),s2=liveShots(doc,h);Object.keys(s2).forEach(function(p){sg[p]=s2[p]});
        LIVE[key]={gl:gl,sc:[as,hs],st:st==="post"?"FINAL":"LIVE",ge:livePlays(doc,m),sg:Object.keys(sg).length?sg:null}}).catch(function(){}))})});
    return Promise.all(jobs)}).then(function(){
      var now=new Date(),hh=now.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});$("liveMsg").hidden=false;$("liveMsg").textContent="Live goals checked "+hh;
      var el=document.activeElement,typing=el&&/^(INPUT|SELECT)$/.test(el.tagName);
      if(applyLive()&&!typing&&["picks","slate","lineups","feed","shots","bets","scores"].indexOf(S.tab)>=0){var y=window.scrollY;render();window.scrollTo(0,y)}}).catch(function(){})}
if(/^https?:$/.test(location.protocol)){setInterval(liveTick,60000);setTimeout(liveTick,4000)}
if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("focusout",function(e){var t=e.target;if(t&&t.classList&&t.classList.contains("bdt")&&S.bdEdit)setTimeout(function(){if(S.bdEdit){S.bdEdit=null;render()}},200)}); // leaving the date box without a change closes it again
if(typeof window!=="undefined"&&window.__GL_HOOK)window.__GL_HOOK({mkSide:mkSide,mktShots:mktShots,rungChance:rungChance,oddsOf:oddsOf,etWall:etWall,payout:payout,breakEven:breakEven,lockOf:lockOf,gameKey:gameKey,SP:SP,pickRuleCalc:pickRuleCalc,dfsPool:dfsPool,OWN:OWN,likelyOk:likelyOk,likelySelect:likelySelect,slate:slate,shotPrep:shotPrep,pzPick:pzPick,pzIdeas:pzIdeas,ladderWatch:ladderWatch,LW:LW,matchups:matchups,nbOver:nbOver,altOf:altOf,rungValues:rungValues,ladderOf:ladderOf,ladderGap:SG.ladder,liveShots:liveShots,shotCands:shotCands,shotSelect:shotSelect,shotPicks:shotPicks,pre:function(){return IX.PRE},livePlays:livePlays,goalEvents:goalEvents,npCap:npCap,todayET:todayET,S:S,C:C,data:function(){return D},ix:function(){return IX}}); // lets the build run the same model to lock the picks
var emb=$("goal-data"),inline=null;
try{if(emb&&emb.textContent.trim())inline=JSON.parse(emb.textContent)}catch(_){}
if(inline)start(inline);
else fetch("data.json").then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(start).catch(fail);
})();
