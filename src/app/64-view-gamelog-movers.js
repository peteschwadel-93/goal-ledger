/* ================= Game log ================= */
function vGames(){
  var ts=teams(),gs=G.filter(function(g){return !S.logTeam||g.h===S.logTeam||g.a===S.logTeam}).slice().reverse();
  view.innerHTML='<section class="panel"><div class="phead"><h2>Game log</h2><label class="f">Team <select id="selLog"><option value="">All</option>'+ts.map(function(t){return '<option'+(t===S.logTeam?" selected":"")+'>'+t+'</option>'}).join("")+'</select></label></div>'+
    '<p class="note">Each game\'s goalscorers, with the chance the model gave them beforehand. Click a name for his page.</p>'+
    '<div class="recent">'+gs.slice(0,S.logN).map(gameLine).join("")+'</div>'+(gs.length>S.logN?'<button class="more" id="gamesMore">Show 30 more</button>':'')+'</section>';
}

/* ---- generic sortable table ---- */
function table(id,cols,rows,def,opts){
  opts=opts||{};var st=S.sort[id]||def,c=cols.filter(function(x){return x.k===st.k})[0]||cols[0];
  rows=rows.slice().sort(function(a,b){var x=c.v(a),y=c.v(b),nx=x==null||x!==x,ny=y==null||y!==y;if(nx&&ny)return 0;if(nx)return 1;if(ny)return -1;
    var d=typeof x==="string"?x.localeCompare(y):x-y;return st.dir*d||0});
  if(opts.limit)rows=rows.slice(0,opts.limit);
  var pw=opts.pin&&PINW[id]; // the pinned columns' offsets from the last time this table was drawn, so it can be laid out once instead of twice
  var h='<div class="tw"><table'+(opts.pin?' class="pin3" data-tid="'+id+'"'+(pw?' style="--p1:'+pw[0]+'px;--p2:'+pw[1]+'px"':''):'')+'><thead><tr>'+cols.map(function(x){
    return '<th tabindex="0" data-sort="'+id+'|'+x.k+'"'+(x.num?' class="n"':'')+(x.k===st.k?' aria-sort="'+(st.dir<0?"descending":"ascending")+'"':'')+'>'+x.l+'</th>'}).join("")+'</tr></thead><tbody>';
  var rowH=function(r){var a=opts.row?opts.row(r):"";return '<tr'+a+'>'+cols.map(function(x){return '<td'+(x.num?' class="n"':'')+'>'+(x.f?x.f(r):esc(x.v(r)))+'</td>'}).join("")+'</tr>'};
  if(LAZY.on&&rows.length>LAZY.first){h+=rows.slice(0,LAZY.first).map(rowH).join("");LAZY.q.push({id:id,rows:rows.slice(LAZY.first),f:rowH})} // a fresh tab shows its first rows at once and the rest a moment later
  else h+=rows.map(rowH).join("");
  if(!rows.length)h+='<tr><td colspan="'+cols.length+'" class="empty">Nothing matches these filters.</td></tr>';
  return h+'</tbody></table></div>'}

/* ---- My bets: the prices you actually took, kept in this browser ---- */
S.bets=[];S.betF="all";
try{var _sb=JSON.parse(localStorage.getItem("golBets"));if(Array.isArray(_sb))S.bets=_sb.filter(function(b){return b&&b.id&&b.d&&b.price})}catch(_){}
function saveBets(){try{localStorage.setItem("golBets",JSON.stringify(S.bets))}catch(_){}}
function betCount(){var tb=$("tab-bets");if(!tb)return;var n=S.bets.filter(function(b){return betGrade(b,1).st==="open"}).length;tb.innerHTML='My bets'+(n?' <span class="tabn">'+n+'</span>':'')}
var BKIND={cg:"Anytime goal",cs:"Shots",cp:"Parlay",cx:"Other"};
function amer(dec){return dec>=2?Math.round((dec-1)*100):-Math.round(100/(dec-1))} // decimal payout back to an American price
function betId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function betWhat(b){return b.legs?"Parlay · "+b.legs.length+" legs":b.man?(BKIND[b.m]||"Other"):b.m==="g"?"Anytime goal":b.m==="u"?"Under "+b.line+" shots":b.line%1?Math.ceil(b.line)+"+ shots":"Over "+b.line+" shots"}
function toast(t){var el=document.getElementById("toast")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"toast"}));el.setAttribute("role","status");el.textContent=t;el.className="on";clearTimeout(toast.t);toast.t=setTimeout(function(){el.className=""},2600)}
function addBet(key,name,book,price){if(!key)return;var k=key.split("|"),p=+k[0],d=k[1],m=k[2],line=k[3]===""?null:+k[3];
  var bl=/^(.*) · (\d+(?:\.\d+)?)$/.exec(book);if(bl){book=bl[1];if(m!=="g")line=+bl[2]} // a book hanging a different line from the rest is listed with its own line: the bet is on that line
  var dup=S.bets.filter(function(x){return x.p===p&&x.d===d&&x.m===m&&x.line===line&&!x.legs&&!x.man}).length; // the same bet can be held more than once, at different prices or books
  var r=slate(d).filter(function(x){return x.p===p})[0],nmx=pname(p)||String(name||"").replace(/ (over|under) .*$| \d+\+ shots$/,"");
  var b={id:betId(),at:new Date().toISOString(),d:d,p:p,nm:nmx,t:r?r.t:"",opp:r?r.opp:"",home:r?(r.home?1:0):null,m:m,line:line,price:price,price0:price,book:book,u:1,res:"auto"};
  if(r)b.fair=m==="g"?r.pr:null;
  S.bets.push(b);saveBets();betCount();toast((dup?"Added again ("+(dup+1)+" of this bet now): ":"Added to My bets: ")+nmx+" · "+betWhat(b)+" "+fmtP(price)+" · "+book);if(S.tab==="bets")render()}
var BSL={};
function betGrade(b,quick){ // {st: won | lost | push | void | open | live, act: what he has so far, pl: units won or lost}
  var w=null,act=null,live=0,pay=payout(b.price);
  if(b.res==="w")w=1;else if(b.res==="l")w=-1;else if(b.res==="v")w=0;
  else if(b.man){}
  else if(b.legs){ // a parlay: lost as soon as one leg loses, won when every leg has; a voided leg drops out and the price shrinks by that leg's payout
    var gs=b.legs.map(function(l){return betGrade(l)}),lost=gs.some(function(g){return g.w<0}),pend=gs.some(function(g){return g.w==null});
    live=gs.some(function(g){return g.live})||(pend&&gs.some(function(g){return g.w!=null}));
    if(lost)w=-1;else if(!pend){var won=gs.filter(function(g){return g.w>0}).length;if(!won)w=0;else{w=1;gs.forEach(function(g,i){if(g.w===0)pay=Math.max(1.01,1+(pay-1)/payout(b.legs[i].price))})}}
    var plP=w==null?null:w>0?b.u*(pay-1):w<0?-b.u:0;
    return{st:w==null?(live?"live":"open"):w>0?"won":w<0?"lost":"push",w:w,act:null,live:live,pl:plP,legs:gs}}
  else{var c=BSL[b.d];if(!c||c.at!==D.built+"|"+(BSL.tick||0)){var by={};try{slate(b.d).forEach(function(r){by[r.p]=r})}catch(_){}c=BSL[b.d]={at:D.built+"|"+(BSL.tick||0),by:by}}
    var r=c.by[b.p];
    if(r){if(b.m==="g"){if(r.res){act=r.res[1];w=act>0?1:(r.info.m.g||/OFF|FINAL/.test(r.info.m.st||""))?-1:null;live=w==null||(w>0&&!r.info.m.g&&!/OFF|FINAL/.test(r.info.m.st||""))}}
      else{var a=shotAct(r);if(a){act=a[0];w=shotGrade(b.m,b.line,a);live=!a[1]}}}}
  var pl=w==null?null:w>0?b.u*(pay-1):w<0?-b.u:0;
  return{st:b.res==="v"?"void":w==null?(live?"live":"open"):w>0?"won":w<0?"lost":"push",w:w,act:act,live:live,pl:pl}}
function betParlay(keep){var ids=S.bsel||{},legs=S.bets.filter(function(b){return ids[b.id]&&!b.legs&&!b.man});if(legs.length<2)return;
  var dec=1,d="",bk={};legs.forEach(function(l){dec*=payout(l.price);if(l.d>d)d=l.d;bk[l.book]=1});var pr=amer(dec),books=Object.keys(bk);
  if(keep)legs=legs.map(function(l){var c=JSON.parse(JSON.stringify(l));c.id=betId();return c}); // the singles stay as bets of their own; the parlay carries copies
  else S.bets=S.bets.filter(function(b){return legs.indexOf(b)<0});
  S.bets.push({id:betId(),at:new Date().toISOString(),d:d,legs:legs,nm:"Parlay",m:"par",book:books.length===1?books[0]:"",price:pr,price0:pr,u:1,res:"auto"});
  S.bsel={};saveBets();toast(legs.length+" legs combined at "+fmtP(pr)+(keep?", singles kept":"")+". Change the odds if the book priced it differently.");render()}
function betCopy(id){var b=S.bets.filter(function(x){return x.id===id})[0];if(!b)return;var c=JSON.parse(JSON.stringify(b));c.id=betId();c.at=new Date().toISOString();c.res="auto";if(c.legs)c.legs.forEach(function(l){l.id=betId()});
  S.bets.push(c);saveBets();toast("Copied. Change the odds or units on the new line.");render()}
function betSplit(id){var b=S.bets.filter(function(x){return x.id===id})[0];if(!b||!b.legs)return;S.bets=S.bets.filter(function(x){return x!==b}).concat(b.legs);saveBets();render()}
function betCustom(){S.bets.push({id:betId(),at:new Date().toISOString(),d:S.day||todayET(),man:1,nm:"",m:"cx",book:"",price:100,price0:100,u:1,res:"auto"});saveBets();S.betF="all";render();
  var el=document.querySelector('#view input[data-be$="|nm"]:placeholder-shown')||document.querySelector('#view input[data-be$="|nm"]');if(el)el.focus()}
function betExport(){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(S.bets,null,1)],{type:"application/json"}));a.download="goal-ledger-my-bets-"+todayET()+".json";document.body.appendChild(a);a.click();a.remove()}
function betImport(inp){var f=inp.files&&inp.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){try{var l=JSON.parse(rd.result),have={},n=0;if(!Array.isArray(l))throw 0;S.bets.forEach(function(b){have[b.id]=1});
    l.forEach(function(b){if(b&&b.id&&b.d&&b.price&&!have[b.id]){S.bets.push(b);n++}});saveBets();toast(n+(n===1?" bet":" bets")+" brought in");render()}catch(_){toast("That file is not a My bets export")}};rd.readAsText(f)}
var BKS=null;
function bookList(){ // every book the odds feed has quoted, plus the usual ones, for the book picker in My bets
  if(BKS)return BKS;var m={};["FanDuel","DraftKings","BetMGM","Caesars","Fanatics","BetRivers","ESPN BET","bet365","Bovada","Hard Rock Bet"].forEach(function(k){m[k]=1});
  Object.keys(D.odds||{}).forEach(function(k){var g=D.odds[k];(g.p||[]).forEach(function(x){if(typeof x[2]==="string")m[x[2]]=1});(g.s||[]).forEach(function(x){Object.keys(x[1]||{}).forEach(function(b){m[b]=1})})});
  return BKS=Object.keys(m).sort(function(a,b){return a.toLowerCase()<b.toLowerCase()?-1:1})}
function clvLine(all){ // how the prices taken compare with the closing ones, over every bet whose game has started
  var n=0,up=0,dn=0,sum=0,ps=0;all.forEach(function(x){var b=x.b,g=x.g;if(b.man||g.st==="open"||g.st==="void")return;var e=betClv(b);if(e==null)return;n++;sum+=e;if(e>.005)up++;else if(e<-.005)dn++;if(b.legs)ps++});
  if(!n)return '';var av=sum/n;
  return '<span class="netclv" title="Closing price: the best price at the last odds look before puck drop, at the book you bet when it had him. Beating it regularly is the surest early sign the bets are good ones, long before the win–loss record settles down. Parlays are measured against their legs\' closing prices multiplied.">Closing price: beat it on <span class="nv">'+up+' of '+n+'</span>'+(dn?', worse on '+dn:'')+(n-up-dn?', level on '+(n-up-dn):'')+' · average <span class="nv '+(av>.0005?"bup":av<-.0005?"bdn":"")+'">'+(av>=0?"+":"−")+Math.abs(av*100).toFixed(1)+'%</span>'+(ps?' <span class="o">('+ps+' parlay'+(ps>1?"s":"")+' in there)</span>':'')+'</span>'}
var EXPO=(function(){try{var v=+localStorage.getItem("golCap");return v>0?v:4}catch(_){return 4}})(); // the nightly stake cap, in units
function expoHtml(all){ // tonight's money by game and by player, singles and parlays together, with what to look at twice
  var td=todayET(),bs=all.filter(function(x){return x.b.d===td&&x.g.st!=="void"});if(!bs.length)return '';
  var tot=0,G={},P={},warn=[];
  function gk(l){return l.t&&l.opp?[l.t,l.opp].sort().join("–"):null}
  bs.forEach(function(x){var b=x.b,u=+b.u||0;tot+=u;if(b.man)return;var L=b.legs||[b],seenG={},seenP={};
    L.forEach(function(l){var k=gk(l);if(k&&!seenG[k]){seenG[k]=1;var q=G[k]||(G[k]={u:0,n:0});q.u+=u;q.n++}
      if(!seenP[l.p]){seenP[l.p]=1;var z=P[l.p]||(P[l.p]={nm:l.nm,t:l.t,u:0,n:0,sides:{}});z.u+=u;z.n++}P[l.p].sides[l.m==="u"?"u":"o"]=1});
    if(b.legs){var cnt={};b.legs.forEach(function(l){var k=gk(l);if(k)cnt[k]=(cnt[k]||0)+1});Object.keys(cnt).forEach(function(k){if(cnt[k]>1)warn.push('A '+b.legs.length+'-leg parlay has '+cnt[k]+' legs from '+k+': books cut same-game prices by far more than the legs move together, so it needs a boost to be worth it.')})}});
  var gl=Object.keys(G).map(function(k){return{k:k,u:G[k].u,n:G[k].n}}).sort(function(a,b){return b.u-a.u}),
      pl=Object.keys(P).map(function(k){return P[k]}).filter(function(z){return z.n>1}).sort(function(a,b){return b.u-a.u||b.n-a.n});
  Object.keys(P).forEach(function(k){var z=P[k];if(z.n>=3)warn.push(z.nm+' is in '+z.n+' bets, '+(+z.u.toFixed(2))+'u riding on him: one quiet night from him sinks all of them.');if(z.sides.o&&z.sides.u)warn.push(z.nm+' has both an over and an under on him.')});
  if(gl.length&&gl[0].n>1&&tot>=2&&gl[0].u>=1.5&&gl[0].u/tot>=.4)warn.push(gl[0].k+' carries '+(+gl[0].u.toFixed(2))+'u, '+Math.round(100*gl[0].u/tot)+'% of tonight\'s stake.');
  var over=tot>EXPO+1e-9;if(over)warn.unshift('Tonight\'s stake, '+(+tot.toFixed(2))+'u, is over your '+EXPO+'u cap.');
  function chip(lab,u,n){return '<span class="xch"><b>'+esc(lab)+'</b> '+(+u.toFixed(2))+'u <span class="o">· '+n+(n===1?" bet":" bets")+'</span></span>'}
  return '<section class="panel expo"><div class="phead"><h2>Tonight\'s exposure</h2><label class="f">Nightly cap <input type="text" inputmode="decimal" class="pxin bun" id="expoCap" value="'+EXPO+'" aria-label="Nightly stake cap in units">u</label></div>'+
    '<div class="xbar'+(over?" over":"")+'"><span style="width:'+Math.min(100,100*tot/EXPO).toFixed(1)+'%"></span></div><p class="xtot"><b>'+(+tot.toFixed(2))+'u</b> staked on '+bs.length+(bs.length===1?" bet":" bets")+' of your '+EXPO+'u cap'+(over?'':' · '+(+(EXPO-tot).toFixed(2))+'u left')+'. A parlay counts in full against every game and player in it, since one leg missing loses all of it.</p>'+
    (gl.length?'<div class="xrow"><small>By game</small>'+gl.map(function(g){return chip(g.k,g.u,g.n)}).join("")+'</div>':'')+
    (pl.length?'<div class="xrow"><small>Players in more than one bet</small>'+pl.map(function(z){return chip(z.nm,z.u,z.n)}).join("")+'</div>':'')+
    (warn.length?'<ul class="xwarn">'+warn.map(function(w){return '<li>'+esc(w)+'</li>'}).join("")+'</ul>':'<p class="xok">Nothing doubled up: no player in three bets, no same-game parlay legs, no game carrying a big share of a big night.</p>')+'</section>'}
function vBets(){
  function sg(u,dp){return (u>=0?"+":"−")+Math.abs(u).toFixed(dp==null?2:dp)}
  function usd(u){return (u<0?"−$":"+$")+Math.abs(u*S.unit).toFixed(2)}
  var grp={};S.bets.forEach(function(b){if(b.legs||b.man)return;var k=b.d+"|"+b.p;if(!grp[k]||b.at<grp[k])grp[k]=b.at});
  var bdir=(S.sort.bets||{dir:-1}).dir;
  function skey(b){ // a night's bets on one player sit together, placed by the first of them, and read goal, then 2+, 3+, 4+ upward, then unders, whichever way the nights run
    var rk=b.m==="g"?0:Math.round((b.m==="u"?500:10)+(b.line||0)*10),o=bdir<0?9999-rk:rk;
    var par=b.legs||(b.man&&b.m==="cp")?1:0,tier=bdir<0?par:1-par; // parlays sit together at the top of each night, singles below them, whichever way the nights run
    return b.d+"|"+tier+"|"+(b.legs||b.man?b.at+"|"+b.id:grp[b.d+"|"+b.p]+"|"+b.p)+"|"+("0000"+o).slice(-4)+"|"+b.at}
  var all=S.bets.map(function(b){return{b:b,g:betGrade(b)}}),T={n:0,w:0,l:0,p:0,u:0,stk:0,open:0,ostk:0},kinds={g:{l:"Anytime goals",n:0,w:0,u:0,stk:0},o:{l:"Shots overs and rungs",n:0,w:0,u:0,stk:0},u:{l:"Shots unders",n:0,w:0,u:0,stk:0},p:{l:"Parlays and custom",n:0,w:0,u:0,stk:0}},byDay={};
  all.forEach(function(x){var g=x.g,b=x.b;if(g.st==="void")return;if(g.pl==null){T.open++;T.ostk+=b.u;return}
    T.n++;T.stk+=b.u;T.u+=g.pl;if(g.w>0)T.w++;else if(g.w<0)T.l++;else T.p++;var K=b.legs||b.man?kinds.p:kinds[b.m]||kinds.o;K.n++;K.stk+=b.u;K.u+=g.pl;if(g.w>0)K.w++;byDay[b.d]=(byDay[b.d]||0)+g.pl});
  var dk=Object.keys(byDay).sort(),run=0,runs=dk.map(function(d){run+=byDay[d];return{d:d,u:byDay[d],run:run}});
  var head='<section class="panel netp"><div class="netbig '+(T.u>0?"up":T.u<0?"dn":"")+'"><small>My bets · net units</small><b>'+(T.n?sg(T.u)+"u":"–")+'</b><span>'+(T.n?usd(T.u)+' at $'+S.unit+' a unit · '+T.w+'–'+T.l+(T.p?'–'+T.p:'')+' · '+(+T.stk.toFixed(2))+' units staked · ROI '+(T.u/T.stk>=0?"+":"−")+Math.abs(Math.round(100*T.u/T.stk))+'%':'Nothing settled yet')+(T.open?' · '+T.open+' open ('+(+T.ostk.toFixed(2))+'u at risk)':'')+'</span>'+clvLine(all)+'</div>'+
    '<div class="netparts n4">'+["g","o","u","p"].map(function(k){var K=kinds[k];return '<div class="netpart"><small>'+K.l+'</small><b class="'+(K.u>0?"up":K.u<0?"dn":"")+'">'+(K.n?sg(K.u)+'u':"–")+'</b><span>'+(K.n?K.w+' of '+K.n+' won · ROI '+(K.u/K.stk>=0?"+":"−")+Math.abs(Math.round(100*K.u/K.stk))+'%':'nothing settled yet')+'</span></div>'}).join("")+'</div>'+
    (runs.length?'<div class="netdays"><small>Night by night</small>'+runs.slice().reverse().slice(0,14).map(function(x){return '<span class="netday '+(x.u>0?"up":x.u<0?"dn":"")+'" title="Running total '+sg(x.run)+'u">'+fmtD(x.d)+' <b>'+sg(x.u)+'u</b></span>'}).join("")+'</div>':'')+
    '<p class="note">To add a bet, click any price on Picks, Slate table, Shots, Goals feed, Lineups or a player card and choose the book you bet it at. It lands here at one unit and that book\'s price; change the odds for a boost, or the units, in the table. The same bet can be added more than once, or copied to a new line with ⧉, when you take it again at a different price. Results fill in by themselves from the same live feed as the rest of the page. <b>Parlay:</b> tick two or more bets and press Make parlay (the ticked bets move into it) or Parlay + keep singles (they stay as bets of their own as well); the legs are multiplied together, so type the book\'s own price over it for a same-game parlay or a boost. It loses as soon as one leg loses and wins when all have. <b>Add custom bet</b> makes a blank line for anything not listed on the page, which you settle by hand. These bets are saved in this browser only, so use Export to back them up or move them to another device.</p></section>';
  var f=S.betF,rows=all.filter(function(x){return f==="all"||(f==="open"?x.g.pl==null&&x.g.st!=="void":x.g.pl!=null||x.g.st==="void")});
  var ST={won:["m","WON"],lost:["x","LOST"],push:["","PUSH"],void:["","VOID"],open:["","OPEN"],live:["live","LIVE"]};
  var cols=[
    {k:"sel",l:"",v:function(x){return S.bsel&&S.bsel[x.b.id]?1:0},f:function(x){return x.b.legs||x.b.man?'':'<input type="checkbox" class="bchk" data-bsel="'+x.b.id+'"'+(S.bsel&&S.bsel[x.b.id]?" checked":"")+' aria-label="Pick '+esc(x.b.nm)+' for a parlay">'}},
    {k:"d",l:"Night",v:function(x){return skey(x.b)},f:function(x){return x.b.man&&S.bdEdit===x.b.id?'<input type="date" class="pxin bdt" data-be="'+x.b.id+'|d" value="'+esc(x.b.d)+'" aria-label="Night">':x.b.man?'<button class="bdl" data-bdate="'+x.b.id+'" title="Change the night">'+fmtD(x.b.d)+' <span>✎</span></button>':fmtD(x.b.d)}}, // a custom bet's night reads like the others; a click opens the date box
    {k:"t",l:"Team",v:function(x){return x.b.t||""},f:function(x){return x.b.t?tmL(x.b.t):"–"}},
    {k:"nm",l:"Player",v:function(x){return x.b.nm},f:function(x){var b=x.b;if(b.man)return '<input type="text" class="pxin btx" data-be="'+b.id+'|nm" value="'+esc(b.nm)+'" placeholder="What the bet is" aria-label="What the bet is">';
      if(b.legs)return '<div class="legs">'+b.legs.map(function(l,i){var g=x.g.legs?x.g.legs[i]:betGrade(l);return '<span class="leg '+g.st+'" data-pl="'+l.p+'" title="'+esc(l.book)+' '+fmtP(l.price)+(g.act!=null?" · "+g.act+(l.m==="g"?" goals":" shots")+" so far":"")+'"><b>'+esc(l.nm)+'</b> '+esc(betWhat(l))+(g.act!=null&&l.m!=="g"?' <i>'+g.act+'</i>':'')+'</span>'}).join("")+'</div>';
      return '<b>'+esc(b.nm)+'</b>'+(b.opp?' <span class="o">'+(b.home?"vs":"@")+" "+esc(b.opp)+'</span>':'')}},
    {k:"m",l:"Bet",v:function(x){return x.b.m+(x.b.line==null?"":x.b.line)},f:function(x){var b=x.b;if(b.man)return '<select class="bsel" data-be="'+b.id+'|m" aria-label="Bet type">'+Object.keys(BKIND).map(function(k){return '<option value="'+k+'"'+(b.m===k?" selected":"")+'>'+BKIND[k]+'</option>'}).join("")+'</select>';
      return '<span class="bty '+(b.legs?"bp":b.m==="u"?"bu":b.m==="o"?"bo":"bg")+'">'+esc(betWhat(b))+'</span>'}},
    {k:"book",l:"Book",v:function(x){return x.b.book},f:function(x){var b=x.b,l=bookList();
      if(b.bko)return '<input type="text" class="pxin btx bbk" data-be="'+b.id+'|book" value="'+esc(b.book)+'" placeholder="Book" aria-label="Book">';
      if(b.book&&l.indexOf(b.book)<0)l=l.concat([b.book]);
      return '<select class="bsel bbs" data-be="'+b.id+'|book" aria-label="Book for '+esc(b.nm)+'">'+(b.book?'':'<option value="" selected>Book</option>')+l.map(function(k){return '<option'+(k===b.book?" selected":"")+'>'+esc(k)+'</option>'}).join("")+'<option value="__other">Other…</option></select>'}},
    {k:"price",l:"Odds",num:1,v:function(x){return payout(x.b.price)},f:function(x){return '<input type="text" inputmode="numeric" class="pxin" data-be="'+x.b.id+'|price" value="'+fmtP(x.b.price)+'" aria-label="Odds for '+esc(x.b.nm)+'">'}},
    {k:"clv",l:"Close",num:1,v:function(x){return betClv(x.b)},f:function(x){var b=x.b,was=b.price0&&b.price0!==b.price&&!b.man?'<span class="o bwas" title="'+(b.legs?"The legs multiplied together":"The price listed when you added it, before your change")+'">was '+fmtP(b.price0)+'</span>':'';
      var c=b.man?null:betClose(b);if(!c)return (was?was:'<span class="o">–</span>');var e=payout(b.price)/c.dec-1,pre=x.g.st==="open",r=Math.round(e*100);
      var t=(pre?"Latest price":"Closing price, from the last odds look before puck drop")+(c.same?", at "+(c.book||b.book):b.legs?", each leg's best price multiplied":", best price anywhere ("+c.book+"; "+(b.book||"your book")+" did not have him)")+"."+(pre?" It becomes the closing price at the last odds look before puck drop.":"")+" "+(b.legs?"A same-game parlay shows the book's cut here. ":"")+"The figure is how much more your odds pay than the close: above zero means you beat it.";
      return '<span class="clv'+(pre?" pre":"")+'" title="'+esc(t)+'"><span class="o">'+fmtP(c.price)+'</span> <b class="'+(Math.abs(e)<.005?"":e>0?"bup":"bdn")+'">'+(Math.abs(e)<.005?"even":(e>0?"+":"−")+Math.abs(r||(e>0?1:-1))+"%")+'</b></span>'+(was?'<br>'+was:'')}},
    {k:"pc",l:"Chance",num:1,v:function(x){return betChance(x.b)},f:function(x){var P=betChance(x.b);if(P==null)return '<span class="o">–</span>';var b=x.b,same=b.legs&&b.legs.some(function(l,i){return b.legs.some(function(q,j){return j!==i&&q.d===l.d&&q.t&&l.t&&(q.t===l.t||q.t===l.opp)})});
      return '<span class="chh"'+tipAttr(b.legs?"Parlay chance":esc(b.nm||""),(b.legs?b.legs.map(function(l){var q=legChance(l);return [l.nm+" "+betWhat(l),q==null?"–":p1(q)]}):[]).concat([["Fair price",fairOdds(P)]]).concat(same?[["Note","Some legs share a game; the chance treats them as independent"]]:[]))+'>'+p1(P)+'</span>'}},
    {k:"pe",l:"Edge",num:1,v:function(x){var P=betChance(x.b);return P==null?null:P*payout(x.b.price)-1},f:function(x){var P=betChance(x.b);if(P==null)return '<span class="o">–</span>';var e=P*payout(x.b.price)-1;return '<b class="'+(e>0?"bup":"bdn")+'" title="The chance times the payout at your odds, less one: what each unit is worth on average">'+(e>0?"+":"")+Math.round(e*100)+'%</b>'}},
    {k:"u",l:"Units",num:1,v:function(x){return x.b.u},f:function(x){return '<input type="text" inputmode="decimal" class="pxin bun" data-be="'+x.b.id+'|u" value="'+x.b.u+'" aria-label="Units on '+esc(x.b.nm)+'">'}},
    {k:"st",l:"Result",v:function(x){return x.g.st},f:function(x){var s=ST[x.g.st],a=x.g.act;if(x.g.legs&&!x.b.res.match(/^[wlv]$/)){var hit=x.g.legs.filter(function(g){return g.w>0}).length;return '<span class="res '+s[0]+'">'+hit+' OF '+x.g.legs.length+' · '+s[1]+'</span>'}return '<span class="res '+s[0]+'">'+(a!=null?a+(x.b.m==="g"?(a===1?" GOAL":" GOALS"):(a===1?" SHOT":" SHOTS"))+" · ":"")+s[1]+'</span>'}},
    {k:"pl",l:"To win / won",num:1,v:function(x){return x.g.pl==null?x.b.u*(payout(x.b.price)-1):x.g.pl},f:function(x){return x.g.pl==null?'<span class="o" title="What it pays if it wins">'+(x.b.u*(payout(x.b.price)-1)).toFixed(2)+'u</span>':'<b class="'+(x.g.pl>0?"bup":x.g.pl<0?"bdn":"")+'" title="'+usd(x.g.pl)+'">'+sg(x.g.pl)+'</b>'}},
    {k:"res",l:"Settle",v:function(x){return x.b.res||"auto"},f:function(x){return '<select class="bsel" data-be="'+x.b.id+'|res" aria-label="Settle '+esc(x.b.nm)+' by hand">'+[["auto",x.b.man?"Open":"Auto"],["w","Won"],["l","Lost"],["v","Void"]].map(function(o){return '<option value="'+o[0]+'"'+((x.b.res||"auto")===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select>'+(x.b.legs?'<button class="bdel bspl" data-bsplit="'+x.b.id+'" title="Split back into single bets" aria-label="Split this parlay back into single bets">⇄</button>':'')+'<button class="bdel bspl" data-bcopy="'+x.b.id+'" title="Copy this bet to a new line, for the same bet taken again at another price" aria-label="Copy '+esc(x.b.nm)+' bet to a new line">⧉</button><button class="bdel" data-bdel="'+x.b.id+'" aria-label="Remove '+esc(x.b.nm)+' bet" title="Remove this bet">×</button>'}}];
  var nSel=Object.keys(S.bsel||{}).filter(function(k){return S.bsel[k]&&S.bets.some(function(b){return b.id===k})}).length;
  var bst=S.sort.bets||{k:"d",dir:-1},byN=bst.k==="d";
  if(byN){var ord=rows.slice().sort(function(a,b){return bst.dir*skey(a.b).localeCompare(skey(b.b))||0}),days={};
    all.forEach(function(x){var q=days[x.b.d]||(days[x.b.d]={w:0,l:0,p:0,u:0,o:0,n:0});q.n++;if(x.g.st==="void")return;if(x.g.pl==null){q.o++;return}q.u+=x.g.pl;if(x.g.w>0)q.w++;else if(x.g.w<0)q.l++;else q.p++});
    ord.forEach(function(x,i){x.first=i>0&&ord[i-1].b.d!==x.b.d;x.last=!ord[i+1]||ord[i+1].b.d!==x.b.d;x.day=days[x.b.d];
      var pv=ord[i-1],sameP=function(y){return y&&!x.b.legs&&!x.b.man&&!y.b.legs&&!y.b.man&&y.b.d===x.b.d&&y.b.p===x.b.p};x.cont=sameP(pv);x.grp=x.cont||sameP(ord[i+1])})}
  else all.forEach(function(x){x.cont=x.grp=0});
  cols.push({k:"rec",l:"Night",v:function(x){return x.b.d+x.b.at},f:function(x){var q=x.day;if(!byN||!x.last||!q)return "";var st=q.w+q.l+q.p;
    return '<span class="brec">'+(st?q.w+'–'+q.l+(q.p?'–'+q.p:'')+' <b class="'+(q.u>0?"bup":q.u<0?"bdn":"")+'">'+sg(q.u)+'u</b>':'')+'</span>'}});
  view.innerHTML=head+expoHtml(all)+'<section class="panel bets"><div class="phead"><h2>My bets · '+S.bets.length+'</h2><div class="pickers"><span class="seg" role="group" aria-label="Which bets">'+[["all","All"],["open","Open"],["done","Settled"]].map(function(o){return '<button data-bf="'+o[0]+'" aria-pressed="'+(f===o[0])+'">'+o[1]+'</button>'}).join("")+'</span>'+
    '<label class="f">One unit = $ <input type="text" inputmode="decimal" class="pxin" id="unitSize" value="'+S.unit+'" aria-label="Dollars per unit"></label><button class="btn2" id="betParlay"'+(nSel>1?"":" disabled")+' title="Tick two or more bets first. The ticked bets move into the parlay.">Make parlay'+(nSel?" · "+nSel:"")+'</button><button class="btn2" id="betParlayK"'+(nSel>1?"":" disabled")+' title="Tick two or more bets first. Makes the parlay and leaves the ticked bets as singles too.">Parlay + keep singles</button><button class="btn2" id="betCustom">Add custom bet</button><button class="btn2" id="betExport"'+(S.bets.length?"":" disabled")+'>Export</button><button class="btn2" id="betImport">Import</button><input type="file" id="betFile" accept="application/json,.json" hidden></div></div>'+
    (S.bets.length?table("bets",cols,rows,{k:"d",dir:-1},{row:function(x){return IX.P[x.b.p]?' data-player="'+x.b.p+'" class="'+(x.g.st==="won"?"bwon"+(x.b.m==="g"?" glit":""):"")+(byN&&x.first?" bday":"")+(x.cont?" bcont":"")+(x.grp?" bgrp":"")+'"':' class="'+(x.b.legs?"bpar":"bman")+(byN&&x.first?" bday":"")+'"'}}):'<p class="empty">No bets yet. Click any price on the Picks, Slate table, Shots, Goals feed or Lineups tabs and pick the book you took it at, or use Add custom bet.</p>')+'</section>'}
/* ================= Movers: everything that changed between refreshes today ================= */
var MVG={"Shots line":1,"Best over price":1,"Best under price":1,"Books' over chance":1,"Expected shots":1},MVS={"Best goal price":1,"Opposing goalie":1,"Books' team goal total":1,"Nightly Picks":1,"Likely Scorers":1,"Linemates":1,"Team around him":1,"Expected ice time":1}; // causes that do not bear on goals, and on shots
function vMovers(){
  var dl=dayList(),day=S.day,rows=slate(day),by={},SH=S.mvView==="s",EV=S.mvRows==="e",skip=SH?MVS:MVG,k=SH?"se":"c";rows.forEach(function(r){by[r.p]=r});
  var L=(D.locks||{})[day],log=(L&&L.log)||{},list=[];
  function why(ch){return ch.filter(function(c){return !skip[c[0]]})}
  function chips(ch){return ch.length?'<span class="mvw">'+ch.map(function(c){return '<span class="lgc"><b>'+esc(c[0])+'</b> '+(c[1]?esc(c[1])+' → ':'')+esc(c[2])+'</span>'}).join("")+'</span>':'<span class="o">–</span>'}
  function odds(t){var n=parseInt(String(t).replace(/[^0-9+-]/g,""),10);return n&&Math.abs(n)>=100?n:null}
  function valAt(c,price){return c==null||price==null?null:valScore(c,payout(price))}
  function withValue(all,r){ // each change's value score before and after, at the price of its moment: saved by the refresh when it has them, otherwise rebuilt from the logged price moves
    var pc=[];all.forEach(function(e){e.ch.forEach(function(c){if(c[0]==="Best goal price")pc.push(c)})});
    var cur=pc.length?odds(pc[0][1]):r&&r.px?r.px.price:null;
    return all.map(function(e){var p0=cur;e.ch.forEach(function(c){if(c[0]==="Best goal price")cur=odds(c[2])});
      return e.v?e.v:e.c?[valAt(e.c[0],p0),valAt(e.c[1],cur)]:[null,null]})}
  Object.keys(log).forEach(function(p){p=+p;var all=log[p],r=by[p]||null,VV=SH?all.map(function(e){return e.so||[null,null]}):withValue(all,r),base={p:p,r:r,name:r?r.name:pname(p),t:r?r.t:(IX.P[p]?IX.P[p].team:""),opp:r?r.opp:"",home:r?r.home:null};
    if(EV)all.forEach(function(e,ei){var ch=why(e.ch),mvd=e[k]?e[k][1]-e[k][0]:0;if(!ch.length&&Math.abs(mvd)<.0005)return;
      list.push(Object.assign({},base,{at:e.at,a:e[k]?e[k][0]:null,b:e[k]?e[k][1]:null,d:mvd,ch:ch,n:1,va:VV?VV[ei][0]:null,vb:VV?VV[ei][1]:null,sd:e.ss?e.ss[1]:""}))});
    else{var ev=all.filter(function(e){return e[k]}),a=ev.length?ev[0][k][0]:null,b=ev.length?ev[ev.length-1][k][1]:null,m={},ord=[],n=0,last="";
      all.forEach(function(e){var ch=why(e.ch);if(ch.length||(e[k]&&Math.abs(e[k][1]-e[k][0])>=.0005)){n++;last=e.at}
        ch.forEach(function(c){if(m[c[0]])m[c[0]][2]=c[2];else{m[c[0]]=[c[0],c[1],c[2]];ord.push(c[0])}})}); // one line a cause: where it started the day and where it is now
      var ch2=ord.map(function(q){return m[q]}).filter(function(c){return c[1]!==c[2]||!c[1]});if(!n)return;
      var vv=(VV||[]).filter(function(q){return q[0]!=null&&q[1]!=null}),sd="";all.forEach(function(e){if(e.ss)sd=e.ss[1]});
      list.push(Object.assign({},base,{at:last,a:a,b:b,d:a!=null?b-a:0,ch:ch2,n:n,va:vv.length?vv[0][0]:null,vb:vv.length?vv[vv.length-1][1]:null,sd:sd}))}});
  function num(v){return v==null?'<span class="o">–</span>':SH?(v>0?"+":"")+(v*100).toFixed(1)+"%":p1(v)}
  function dlt(x){if(x.a==null||Math.abs(x.d)<.0005)return '<span class="o">–</span>';return '<b class="'+(x.d>0?"bup":"bdn")+'">'+(x.d>0?"▲ +":"▼ −")+(Math.abs(x.d)*100).toFixed(1)+" pts"+'</b>'}
  var sdT=function(x){return SH&&x.sd?' <span class="o">'+(x.sd==="o"?"over":"under")+'</span>':""};
  var cols=[
    {k:"t",l:"Team",v:function(x){return x.t},f:function(x){return x.t?tmL(x.t):"–"}},
    {k:"name",l:"Player",v:function(x){return x.name},f:function(x){var r=x.r;return (r?'<span class="o lposi">'+esc(r.pos)+'</span> ':'')+'<b>'+esc(x.name)+'</b> '+(r?unitTag(r.unit)+injTag(r):'<span class="tag l">NOT EXPECTED</span>')}},
    {k:"opp",l:"Opponent",v:function(x){return x.opp},f:function(x){return x.opp?'<span class="o">'+(x.home?"vs ":"@ ")+'</span>'+x.opp:""}},
    {k:"at",l:EV?"When":"Last change",v:function(x){return x.at},f:function(x){return '<span class="o">'+esc(fmtClock(x.at).replace(" ET",""))+'</span>'}}];
  if(SH)cols.push(
    {k:"xs",l:"xSOG",num:1,v:function(x){return x.r?x.r.xs:null},f:function(x){return x.r&&x.r.xs!=null?f2(x.r.xs):'<span class="o">–</span>'}},
    {k:"ln",l:"Line",num:1,v:function(x){return x.r&&x.r.sh?x.r.sh.line:null},f:function(x){return x.r&&x.r.sh?'<span class="lwline">'+f1(x.r.sh.line)+'</span>':'<span class="o">–</span>'}},
    {k:"va",l:"Over chance before",num:1,v:function(x){return x.va},f:function(x){return x.va==null?'<span class="o">–</span>':'<span class="o">'+p1(x.va)+'</span>'}},
    {k:"vb",l:"Over chance after",num:1,v:function(x){return x.vb},f:function(x){return x.vb==null?'<span class="o">–</span>':'<b>'+p1(x.vb)+'</b>'}},
    {k:"vd",l:"Over moved",num:1,v:function(x){return x.va!=null&&x.vb!=null&&Math.abs(x.vb-x.va)>=.0005?x.vb-x.va:null},f:function(x){if(x.va==null||x.vb==null||Math.abs(x.vb-x.va)<.0005)return '<span class="o">–</span>';var d=x.vb-x.va;return '<b class="'+(d>0?"bup":"bdn")+'">'+(d>0?"▲ +":"▼ −")+(Math.abs(d)*100).toFixed(1)+' pts</b>'}});
  cols.push(
    {k:"a",l:SH?"Edge before":"Chance before",num:1,v:function(x){return x.a},f:function(x){return '<span class="o">'+num(x.a).replace(/<[^>]+>/g,"")+'</span>'}},
    {k:"b",l:SH?"Edge after":"Chance after",num:1,v:function(x){return x.b},f:function(x){return x.b==null?'<span class="o">–</span>':'<b>'+num(x.b)+'</b>'+sdT(x)}},
    {k:"d",l:SH?"Edge moved":"Moved",num:1,v:function(x){return x.a==null||Math.abs(x.d)<.0005?null:x.d},f:dlt}); // sorted as a signed number: biggest rise at one end, biggest fall at the other, and no move left at the bottom
  if(SH)cols.push(
    {k:"opx",l:"Best over",num:1,v:function(x){var h=x.r&&x.r.sh;return h&&h.o?payout(h.o.price):null},f:function(x){var h=x.r&&x.r.sh,q=h&&h.o;return q?'<b>'+pxH({price:q.price,book:q.book,all:q.all},x.name+" over "+h.line,[x.p,"o",h.line])+'</b><span class="bk">'+esc(bkAb(q.bk))+'</span>':'<span class="o">–</span>'}},
    {k:"upx",l:"Best under",num:1,v:function(x){var h=x.r&&x.r.sh;return h&&h.u?payout(h.u.price):null},f:function(x){var h=x.r&&x.r.sh,q=h&&h.u;return q?'<b>'+pxH({price:q.price,book:q.book,all:q.all},x.name+" under "+h.line,[x.p,"u",h.line])+'</b><span class="bk">'+esc(bkAb(q.bk))+'</span>':'<span class="o">–</span>'}});
  else cols.push(
    {k:"price",l:"Best price",num:1,v:function(x){return x.r&&x.r.px?x.r.pay:null},f:function(x){return x.r&&x.r.px?'<b>'+pxH(x.r.px,x.name,[x.p,"g"])+'</b>'+bkTag(x.r.px):'<span class="o">–</span>'}},
    {k:"ev",l:"Edge now",num:1,v:function(x){return x.r?x.r.ev:null},f:function(x){return x.r&&x.r.px?edgeTag(x.r):""}},
    {k:"va",l:"Value before",num:1,v:function(x){return x.va},f:function(x){return x.va==null?'<span class="o">–</span>':'<span class="o">'+(x.va>0?"+":"")+x.va.toFixed(1)+'</span>'}},
    {k:"vb",l:"Value after",num:1,v:function(x){return x.vb!=null?x.vb:x.r?x.r.vs:null},f:function(x){var v=x.vb!=null?x.vb:x.r?x.r.vs:null;return v==null?"":vsTxt(v)}},
    {k:"vd",l:"Value moved",num:1,v:function(x){return x.va!=null&&x.vb!=null&&Math.abs(x.vb-x.va)>=.05?x.vb-x.va:null},f:function(x){if(x.va==null||x.vb==null||Math.abs(x.vb-x.va)<.05)return '<span class="o">–</span>';var d=x.vb-x.va;return '<b class="'+(d>0?"bup":"bdn")+'">'+(d>0?"▲ +":"▼ −")+Math.abs(d).toFixed(1)+'</b>'}});
  if(!EV)cols.push({k:"n",l:"Changes",num:1,v:function(x){return x.n},f:function(x){return x.n}});
  cols.push({k:"why",l:EV?"What changed":"What changed today",v:function(x){return x.ch.map(function(c){return c[0]}).join(" ")},f:function(x){return chips(x.ch)}});
  var up=list.filter(function(x){return x.d>0}).length,dn=list.filter(function(x){return x.d<0}).length;
  view.innerHTML='<section class="panel"><div class="phead"><h2>Movers · '+fmtD(day)+'</h2><div class="pickers">'+dayPicker(dl)+'</div></div>'+
    '<div class="bar"><label class="f">Show '+seg("seg-mvv",[["g","Goals"],["s","Shots"]],SH?"s":"g")+'</label><label class="f">Rows '+seg("seg-mvr",[["p","One a player"],["e","Every change"]],EV?"e":"p")+'</label>'+
      '<span class="tag nt">'+list.length+(EV?" changes":" players")+'</span>'+(list.length?'<span class="tag nt w">'+up+' up</span><span class="tag nt l">'+dn+' down</span>':'')+'</div>'+
    '<p class="note">Every refresh compares each skater with the refresh before, for games still to start, and records what changed. <b>'+(SH?"Shots":"Goals")+'</b> view shows '+(SH?"what moves for shots during the day, which is the market: the line, the best over and under prices, and with them the over's chance (model and market averaged) and the edge on the better side. Expected shots moves only when the lineup around him does: a regular scratched or returning changes his share of the ice time and his power-play unit, and that shows as an <b>Expected shots</b> cause. <b>Up</b> and <b>down</b> count the players whose edge got better or worse":"his chance to score (model and market averaged) before and after, how far it moved, and the causes that bear on it; <b>Value before</b>, <b>after</b> and <b>moved</b> are his value score across the same stretch, each worked out at the price of its moment")+'. <b>One a player</b> nets the whole day into one row, from the first refresh to now; <b>Every change</b> lists each refresh on its own row with its time. A cause with no move is real: a goalie change is often cancelled by the team-total scaling. '+
    'Prices shown are the latest fetched, so a role change after the last fetch is the thing to check at your book. The log covers today and the two days before; nothing is recorded once a game has started.</p>'+
    (list.length?table("mv"+(SH?"s":"g")+(EV?"e":"p"),cols,list,{k:EV?"at":"d",dir:-1},{pin:1,row:function(x){return IX.P[x.p]?' class="pick" data-player="'+x.p+'"':""}}):'<p class="empty">'+(L&&L.log?"Nothing has changed "+(SH?"for shots ":"")+"between refreshes on this day.":"No change log is saved for this day. It is kept for today and the two days before, starting from the second refresh after the feature was added.")+'</p>')+'</section>'}
