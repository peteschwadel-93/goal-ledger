/* ================= Picks ================= */
function vPicks(){
  if(S.minP==="np")S.minP=.25; // the Nightly Picks experiment was retired on Dec 25 (−13u over 216 bets); a saved choice of it falls back to 25%+
  var dl=dayList(),day=S.day,rows=slate(day),ms=matchups(day),priced=rows.filter(function(r){return r.px}).length;
  var np=S.minP==="np"&&priced>0;
  var pool=rows.filter(function(r){return (S.pos==="all"||(S.pos==="D")===(r.pos==="D"))&&(np?r.np:r.pr>=(+S.minP||0))});
  var mode=np?"np":priced?S.rank:"like",top=ranked(pool,mode);
  if(mode!=="like")top=top.filter(function(r){return r.px});
  var npAll=top.length,cap=npCap(ms.length),capW=["","one","two","three","four","five"][cap];if(np)top=top.slice(0,cap);
  var LK=np?lockOf(day):null,pre=(D.locks||{})[day];if(LK){top=lockedRows(day,rows);if(S.pos!=="all")top=top.filter(function(r){return (S.pos==="D")===(r.pos==="D")})}
  var lockNote=!np?"":LK?(LK.done===0?' <b>Each pick locks when its own game starts.</b> Cards tagged LOCKED are fixed, with the price and chances from that moment; cards tagged OPEN belong to games still to start and can change until they do.':' <b>These picks are locked</b>: each one was fixed when its own game started, with the price and chances from that moment.'):(S.book?' With a single book chosen the list is worked out fresh each time and is not locked.':(pre?' The list can still move with lineup and price news; each pick locks when its own game starts.':''));
  var hasLines=rows.some(function(r){return r.info.mk});
  var played=rows.some(function(r){return r.res&&r.info.m.g});
  var hd='<section class="panel"><div class="phead"><h2>Picks</h2><div class="pickers">'+dayPicker(dl)+'</div></div>'+
    '<div class="bar"><label class="f">Show <select id="selMinP">'+[[0,"Everyone"],[.15,"15%+ chance"],[.2,"20%+ chance"],[.25,"25%+ · one chevron"],[.3,"30%+ · two chevrons"],[.35,"35%+ · three"],[.4,"40%+ · four"]].map(function(o){return '<option value="'+o[0]+'"'+(String(o[0])===String(S.minP)?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select></label>'+
    (np?'':'<label class="f">Rank by '+seg("seg-rank",[["like","Likelihood"],["value","Value"],["blend","Blend"]],S.rank)+'</label>')+
    '<label class="f">Skaters '+seg("seg-pos",[["all","All"],["F","Forwards"],["D","Defense"]],S.pos)+'</label>'+
    (hasLines?'<label class="f">Team goals '+seg("seg-mkt",[[1,"Market"],[0,"Model"]],S.mkt)+'</label>':'')+bookPicker(day)+'</div>'+
    '<p class="note">'+(S.book?'<b>Showing '+esc(S.book)+' prices only.</b> Edges and value scores use the price at that book; a player it has not posted has no price. The market\'s chance still comes from the middle of all books. ':'')+(ms.length?ms.length+" game"+(ms.length>1?"s":"")+", "+rows.length+" skaters. ":"No games on this day. ")+
    (np?lockNote.replace(/^ /,"")+(lockNote?" ":"")+'<b>Nightly Picks</b> are the strongest bets that survive four tests, best first: '+capW+' tonight, because the list allows one pick for every three games on the slate and never more than five'+(npAll>cap?" ("+npAll+" skaters passed; the rest are on the Slate table)":"")+'. The model\'s chance is averaged evenly with the market\'s (the middle price across books, with the bookmaker margin taken out: a bigger cut on long shots than on likely scorers, since that is how books price them), since the market knows things the model does not. A pick then needs that averaged chance to be 15% or better, a positive edge at the best price, and at least three books quoting. They are ranked by value score on the averaged chance and the cap keeps the bar about equally high on a two-game night and a thirteen-game night. A CHECK PRICE tag means the best price is well out of line with the other books: a slow book if you can still get it, a bad feed if you cannot. The other choices in the Show list drop these tests and let you rank by the model alone. ':'')+
    (np?'':'<b>Likelihood</b> is the model\'s chance the player scores at least once (empty-netters count, shootout goals do not). <b>Value</b> is the edge over the best price on offer: chance × payout − 1. <b>Blend</b> ranks by value score, the edge divided by the payout, so a modest edge on a likely scorer outranks the same edge on a long shot. ')+
    'Chevrons mark likelihood: one at 25%, two at 30%, three at 35%, four at 40%. In the 2025-26 backtest, players rated 30% or better scored in 35% of games and 40% or better in 45%.'+
    (priced?"":' <b>No prices are loaded for this day</b>, so every ranking falls back to likelihood. Prices arrive when the local helper runs with your Odds API key; you can also type a price for any player on the Slate table tab.')+
    (hasLines?(S.mkt?' Each team\'s skaters are scaled so their goals add up to what the moneyline and total say the team will score.':' Team goals are the model\'s own; the market lines are being ignored.'):"")+
    (played?"":' Until a lineup is posted it is projected from each team\'s last game and the injury list. The goalie is the one who started once the puck drops; before that it is your pick, then Daily Faceoff\'s confirmed or likely starter, then the usual starter.')+'</p></section>';
  var cards=top.slice(0,S.topN).map(function(r,i){return pickCard(r,i+1,mode)}).join("");
  // tonight's running score for the cards on show: a goal settles a pick as a win at once, a miss only when his game is final
  var shown=top.slice(0,S.topN),tk={n:shown.length,h:0,u:0,open:0,priced:0};
  shown.forEach(function(r){if(r.isVoid){tk.n--;return}var pay=mode==="np"||r.px?r.pay:null;if(pay)tk.priced++;
    if(r.res&&r.res[1]>0){tk.h++;if(pay)tk.u+=pay-1}else if(r.res){if(pay)tk.u-=1}else tk.open++});
  var started=shown.some(function(r){return r.res||/LIVE|CRIT|OFF|FINAL/.test(r.info.m.st||"")});
  var tkHtml=shown.length&&started?'<span class="tag nt '+(tk.priced?(tk.u>0?"w":tk.u<0?"l":""):(tk.h?"w":""))+'" title="Goals settle a pick as a win straight away; a miss counts once his game is final. One unit on each pick at the best price.">'+tk.h+' OF '+tk.n+' SCORED'+(tk.priced?' · '+(tk.u>=0?"+":"−")+Math.abs(tk.u).toFixed(1)+'U'+(S.unit?' · '+(tk.u>=0?"+":"−")+'$'+Math.abs(tk.u*S.unit).toFixed(0):''):'')+(tk.open?' · '+tk.open+' STILL OPEN':'')+'</span>':'';
  var body='<section class="panel"><div class="phead"><h2>Top of the slate · '+({np:"Nightly Picks · value experiment",like:"most likely to score",value:"biggest edge over the price",blend:"best blend of chance and price"})[mode]+'</h2>'+tkHtml+'</div>'+
    (top.length?'<div class="rcards">'+cards+'</div>'+(top.length>S.topN?'<button class="more" id="topMore">Show 12 more</button>':'')+(S.minP==="np"&&!priced&&rows.length?'<p class="note">Nightly Picks need prices, and none are loaded for this day, so this is the likelihood ranking.</p>':''):'<p class="empty">'+(rows.length?(np?"No bet clears all four tests on this slate. That is a real answer: some nights the prices are fair. Choose another view in the Show list to browse anyway.":"Nobody clears these filters."):"No games on this day.")+'</p>')+(np&&!(S.book&&!S.bookOff)&&S.pos==="all"?droppedStrip(day,"g",(function(){var m={};top.forEach(function(r){m[r.p]=1});return m})()):"")+'</section>';
  var gs=priced?(S.gcSort==="toi"?"vs":S.gcSort):"pr",games=ms.map(function(m){return gameCard(m,rows,gs)}).join("");
  var gopt=priced?[["vs","Value"],["pr","Chance"],["px","Shortest price"],["ev","Edge"]]:[["pr","Chance"]];
  var lsl=priced&&S.pos==="all"?likelyRows(day,rows):[],lsG=lsl.filter(function(r){return r.res&&(r.res[1]>0||r.info.m.g||/OFF|FINAL/.test(r.info.m.st||""))}),lsU=0;lsG.forEach(function(r){lsU+=r.res[1]>0?r.pay-1:-1});
  var lsHtml=priced?'<section class="panel"><div class="phead"><h2>Likely Scorers · tonight\'s goal picks</h2><div class="pickers">'+(lsG.length?'<span class="tag nt'+(lsU>0?" w":lsU<0?" l":"")+'">'+lsG.filter(function(r){return r.res[1]>0}).length+' of '+lsG.length+' · '+(lsU>=0?"+":"−")+Math.abs(lsU).toFixed(2)+'u</span>':'')+'<span class="tag nt">'+lsl.length+(lsl.length===1?" pick":" picks")+'</span></div></div>'+
    '<p class="note">The main goal list, built for steady small bets rather than big prices: players with a 25% or better chance (model and market averaged) whose best price sits at least 2 points above its break-even chance, at three or more books. Ranked by that margin, one a team, under the same nightly cap. Books price the likeliest scorers tightly, so most nights there are one or two and some nights none. It counts in the Tracker\'s net units. The cards below rank the rest of the slate by the model alone, for browsing, not as picks.</p>'+
    (lsl.length?'<div class="rcards">'+lsl.map(function(r,i){return pickCard(r,i+1,"np")}).join("")+'</div>':'<p class="empty">'+(S.pos!=="all"?"Set Position to All to see this list.":"No likely scorer is priced above fair on this slate.")+'</p>')+'</section>':'';
  view.innerHTML=hd+lsHtml+body+(games?'<section class="panel"><div class="phead"><h2>Game by game</h2></div>'+
    '<div class="bar"><label class="f">Sort each team by '+seg("seg-gc",gopt,gs)+'</label><label class="f">Show '+seg("seg-gcn",[[6,"Top six"],[0,"All skaters"]],S.gcN)+'</label></div>'+
    '<p class="note">Games run in order of start time. Within each team, skaters are ordered by '+({vs:"value score (edge divided by payout)",pr:"the model\'s chance to score",px:"price, shortest first",ev:"edge over the best price",toi:"expected ice time"})[gs]+', best first'+(gs==="vs"||gs==="ev"||gs==="px"?"; anyone without a price goes to the bottom":"")+'. Clicking a column heading on any card sorts every card by that column.</p></section><div class="lgrid">'+games+'</div>':'');
}
function gameWhen(m){return m.g?"Final "+m.g.sc[0]+"–"+m.g.sc[1]:esc(m.t||"")}
function pickCard(r,i,mode){
  var lv=level(fairP(r)),s=r.info.side[r.t],b=r.b,hit=r.res&&r.res[1]>0;
  return '<div class="rcard'+(hit?" win":"")+'" tabindex="0" data-player="'+r.p+'"><div class="rhead"><span class="tm">'+tmL(r.t)+' <span class="at">'+(r.home?"vs":"@")+'</span> '+r.opp+'</span>'+chev(lv,"sm")+'</div>'+
    '<div class="rblock"><h3>'+i+' · '+esc(r.pos)+(r.unit?" · PP"+r.unit:"")+'<span class="rtime">'+gameWhen(r.info.m)+'</span></h3><div class="rname">'+esc(r.name)+'</div><div class="rf">'+injTag(r)+resTag(r)+(mode==="np"?(r.isVoid?'<span class="tag l" title="He was a locked pick but is not in the lineup. Books void the bet.">DID NOT DRESS · VOID</span>':'')+(r.locked?'<span class="tag">LOCKED</span>':(r.openTs||(!r.info.m.g&&r.info.m.ts&&Date.parse(r.info.m.ts)>Date.now()))?'<span class="tag q" title="His game has not started, so this place can still go to someone else.">OPEN · LOCKS '+esc(fmtClock(r.openTs||r.info.m.ts).replace(" ET",""))+'</span>':'')+(r.outl?'<span class="tag q" title="The best price is well out of line with the other books.">CHECK PRICE</span>':'')+(r.info.m.g||r.locked?'':s.conf?'<span class="tag w">LINEUP POSTED</span>':'<span class="tag">PROJECTED LINEUP</span>'):'')+'</div></div>'+
    (mode==="np"?'<div class="rq"><span>Best price</span><span class="px" style="font-size:20px;color:var(--ink)">'+pxH(r.px,r.name,[r.p,"g"])+' <span class="o" style="font-size:12.5px;font-weight:400">'+esc(r.px.book)+(r.px.one?"":(r.px.n>1?" of "+r.px.n:""))+'</span></span>'+
      '<span>Edge</span><span>'+pill(r.evS)+'</span>'+
      '<span>Value score</span><span>'+vsTxt(r.vsS)+'</span>'+
      '<span>Suggested stake</span><span>'+stakeTxt(r.ps,r.pay)+'</span>'+
      '<span>Chance · fair</span><span>'+p1(r.ps)+" · "+fairOdds(r.ps)+'</span>'+
      '<span>Model says</span><span class="px c'+level(r.pr)+'">'+p1(r.pr)+'</span>'+
      '<span>Market says</span><span>'+p1(r.mk)+'</span>'+(function(){var e=((((D.locks||{})[S.day]||{}).seenG)||{})[r.p];return e&&e.price0!==r.px.price?'<span>First listed</span><span>'+fmtP(e.price0)+' <span class="o">'+esc(fmtClock(e.at0).replace(" ET",""))+'</span></span>':""})()+'</div>':
    '<div class="rq"><span>Chance to score</span><span class="px c'+lv+'" style="font-size:20px">'+p1(fairP(r))+'</span>'+
    (r.ps!=null?'<span>Model · market</span><span>'+p1(r.pr)+' <span class="o">· '+p1(r.mk)+'</span></span>':'')+
    '<span>Fair price</span><span>'+fairOdds(fairP(r))+'</span>'+
    '<span>Best price</span><span>'+(r.px?'<b>'+fmtP(r.px.price)+'</b> <span class="o">'+esc(r.px.book)+'</span>':'<span class="o">none loaded</span>')+'</span>'+
    '<span>Edge</span><span>'+edgeTag(r)+'</span>'+
    '<span>Value score</span><span>'+vsTxt(r.vs)+'</span></div>')+
    '<div class="rval"><div class="rq"><span>Ice time · power play</span><span>'+mmss(b.tev+b.tpp)+" · "+mmss(b.tpp)+'</span>'+
    '<span>Shot quality per 60</span><span>'+f2((b.evr*b.tev+b.ppr*b.tpp)/(b.tev+b.tpp)*3600)+' xG</span>'+
    '<span>Finishing vs average</span><span>'+f2(b.finRel)+'×</span>'+
    '<span>Faces</span><span>'+(s.f.goalie?nm(s.f.goalie):"–")+'</span></div></div></div>'}
function gcVal(r,k){return k==="pr"?fairP(r):k==="toi"?r.b.tev+r.b.tpp:k==="px"?(r.px?-r.pay:-1e6):k==="ev"?(r.ev==null?-1e6:r.ev):(r.vs==null?-1e6:r.vs)}
function gameCard(m,rows,mode){
  var key=gameKey(m),mine=rows.filter(function(r){return r.info.key===key}),info=mine.length?mine[0].info:null;if(!info)return "";
  var ln=info.o&&info.o.ln,g=m.g;
  var head='<div class="lhead"><span class="tm">'+vsL(m.a,m.h)+'</span><span class="o">'+(g?"Final "+g.sc[0]+"–"+g.sc[1]+(g.ot?" (OT/SO)":""):/LIVE|CRIT/.test(m.st||"")?"In progress"+(m.sc?" · "+m.sc[0]+"–"+m.sc[1]:""):/OFF|FINAL/.test(m.st||"")?"Final"+(m.sc?" "+m.sc[0]+"–"+m.sc[1]:"")+" · full stats load overnight":esc(m.t||""))+'</span></div>';
  var mk=ln?'<div class="kv"><span>Moneyline <b>'+(ln.ml?m.a+" "+fmtP(ln.ml[0])+" / "+m.h+" "+fmtP(ln.ml[1]):"–")+'</b></span><span>Total <b>'+(ln.tot?ln.tot[0]:"–")+'</b></span>'+(info.mk?'<span>Priced to score <b>'+m.a+" "+f2(info.mk.a)+" · "+m.h+" "+f2(info.mk.h)+'</b></span>':'')+'</div>':'';
  var sides=[m.a,m.h].map(function(t){var op=t===m.h?m.a:m.h,s=info.side[t],l=mine.filter(function(r){return r.t===t}).sort(function(a,b){return gcVal(b,mode)-gcVal(a,mode)||b.pr-a.pr});if(S.gcN)l=l.slice(0,S.gcN);
    return '<div class="lteam"><h3>'+tmL(t)+(s.conf?' <span class="tag w">LINEUP POSTED</span>':'')+' <span class="o">model '+f2(s.model)+(s.scale!==1?" → "+f2(s.model*s.scale)+" goals":" goals")+'</span></h3>'+
      '<div class="kv f3"><span>Faces '+gkLine(info,t,op)+'</span></div>'+
      '<div class="kv f3"><span>Defense in front of him <b>'+f2(defF(op))+'×</b></span>'+(s.f.ob2b>1?'<span class="tag q">'+op+' ON A BACK-TO-BACK</span>':'')+(s.f.b2b<1?'<span class="tag l">'+t+' ON A BACK-TO-BACK</span>':'')+'</div>'+
      '<div class="phd"><span></span><span>Player</span><span class="pv pv4 pvg">'+[["pr","Chance"],["px","Best price"],["","Fair"],["ev","Edge"],["vs","Value"]].map(function(c){return '<span'+(c[0]?' class="hs'+(c[0]===mode?" on":"")+'" tabindex="0" data-gcs="'+c[0]+'"':'')+'>'+c[1]+'</span>'}).join("")+'</span></div>'+
      '<ol>'+l.map(function(r){var lv=level(fairP(r));return '<li data-player="'+r.p+'" class="pick prow'+(r.res&&r.res[1]>0?' win':'')+'" tabindex="0"><span class="lpos">'+esc(r.pos)+'</span><span class="pn"><span class="pname">'+esc(r.name)+'</span><span class="ptags">'+unitTag(r.unit)+injTag(r)+resTag(r)+'</span></span>'+
        '<span class="pv pv4 pvg">'+chH(r)+'<span class="pxb"><b>'+pxH(r.px,r.name,[r.p,"g"])+'</b>'+bkTag(r.px)+'</span><span class="o">'+fairOdds(fairP(r))+'</span><span>'+(r.px?edgeTag(r):'')+'</span><span class="vsc">'+(r.vs==null?'':vsTxt(r.vs))+'</span></span></li>'}).join("")+'</ol></div>'}).join("");
  return '<section class="lcard" id="game-'+m.a+m.h+'">'+head+mk+'<div class="lteams">'+sides+'</div></section>'}

/* ================= Slate table ================= */
function slateCols(){ // the Slate table's columns, shared with the player card
  var cols=[
    {k:"t",l:"Team",v:function(r){return r.t},f:function(r){return tmL(r.t)}},
    {k:"name",l:"Player",v:function(r){return r.name},f:function(r){return '<span class="o lposi">'+esc(r.pos)+'</span> <b>'+esc(r.name)+'</b> '+unitTag(r.unit)+injTag(r)+resTag(r)}},
    {k:"opp",l:"Opponent",v:function(r){return r.opp},f:function(r){return '<span class="o">'+(r.home?"vs ":"@ ")+'</span>'+r.opp}},
    {k:"pr",l:"Chance",num:1,v:function(r){return fairP(r)},f:chH},
    {k:"fair",l:"Fair price",num:1,v:function(r){return fairP(r)},f:function(r){return fairOdds(fairP(r))}},
    {k:"price",l:"Best price",num:1,v:function(r){return r.px?r.pay:null},f:function(r){return '<b>'+pxH(r.px,r.name,[r.p,"g"])+'</b>'}},
    {k:"book",l:"Book",v:function(r){return r.px?r.px.book:"~"},f:function(r){return r.px?esc(r.px.book)+(r.px.one?(r.px.best!==r.px.price?' <span class="o" title="The best price across all books">best '+fmtP(r.px.best)+' '+esc(r.px.bestBook)+'</span>':' <span class="o">best price</span>'):(r.px.n>1?' <span class="o">of '+r.px.n+'</span>':'')):'<span class="o">–</span>'}},
    {k:"be",l:"Break-even",num:1,v:function(r){return r.be},f:function(r){return r.be?p1(r.be):"–"}},
    {k:"ev",l:"Edge",num:1,v:function(r){return r.ev},f:edgeTag},
    {k:"vs",l:"Value score",num:1,v:function(r){return r.vs},f:function(r){return vsTxt(r.vs)}},
    {k:"stk",l:"Units",num:1,v:function(r){return r.px?kellyU(r.ps,r.pay):null},f:function(r){return r.px?stakeTxt(r.ps,r.pay):""}},
    {k:"evm",l:"Model edge",num:1,v:function(r){return r.evM},f:function(r){return r.evM==null?"":'<span class="o" title="The edge if the model alone were right, ignoring the market">'+(r.evM>0?"+":"")+Math.round(r.evM*100)+'%</span>'}},
    {k:"lam",l:"Exp. goals",num:1,v:function(r){return r.lam},f:function(r){return f2(r.lam)}},
    {k:"xs",l:"xSOG",num:1,v:function(r){return r.xs},f:function(r){return f2(r.xs)}},
    {k:"toi",l:"Ice time",num:1,v:function(r){return r.b.tev+r.b.tpp},f:function(r){return mmss(r.b.tev+r.b.tpp)}},
    {k:"pp",l:"PP time",num:1,v:function(r){return r.b.tpp},f:function(r){return mmss(r.b.tpp)}},
    {k:"xg",l:"xG / 60",num:1,v:function(r){return (r.b.evr*r.b.tev+r.b.ppr*r.b.tpp)/(r.b.tev+r.b.tpp)},f:function(r){return f2((r.b.evr*r.b.tev+r.b.ppr*r.b.tpp)/(r.b.tev+r.b.tpp)*3600)}},
    {k:"fin",l:"Finishing",num:1,v:function(r){return r.b.finRel},f:function(r){return f2(r.b.finRel)+"×"}},
    {k:"ctx",l:"Matchup",num:1,v:function(r){var s=r.info.side[r.t];return s.f.all*s.scale},f:function(r){var s=r.info.side[r.t];return f2(s.f.all/s.f.k*s.scale)+"×"}}];
  return cols}
function vSlate(){
  var dl=dayList(),day=S.day,rows=slate(day),priced=rows.filter(function(r){return r.px}).length,at="";
  rows.forEach(function(r){if(r.info.o&&r.info.o.at&&r.info.o.at>at)at=r.info.o.at});
  var show=S.slateAll?rows:rows.filter(function(r){return r.px||r.pr>=.12});
  var cols=slateCols();
  view.innerHTML='<section class="panel"><div class="phead"><h2>Slate value table</h2><div class="pickers">'+dayPicker(dl)+'</div></div>'+
    '<div class="bar"><label class="f">Rows '+seg("seg-all",[[0,"Priced or 12%+"],[1,"Everyone"]],S.slateAll)+'</label>'+bookPicker(day)+(rows.some(function(r){return r.info.mk})?'<label class="f">Team goals '+seg("seg-mkt",[[1,"Market"],[0,"Model"]],S.mkt)+'</label>':'')+'</div>'+
    '<p class="note">Every skater on the slate against '+(S.book?'the anytime-goalscorer price at <b>'+esc(S.book)+'</b>':'the best anytime-goalscorer price across books')+(at?", fetched "+esc(at.replace("T"," "))+" ET":"")+'. '+priced+' of '+rows.length+' have a price. Click a column to sort. '+
    '<b>Chance</b> is the number to go by: the model\'s chance and the chance the books\' middle price implies with their margin removed, averaged half and half. Hover over it to see the two apart. A player with no price shows the model alone. <b>Fair price</b>, <b>Edge</b> and <b>Value score</b> are all judged on it, the same numbers the Nightly Picks are chosen and ranked on, so a player the model likes and no book agrees with is marked down. <b>Units</b> is a suggested stake: a quarter of the Kelly stake (value score ÷ 4, taking one unit as 1% of your bankroll), rounded to 0.25u and capped at 1.5u; a dash means the edge is too thin to stake on. <b>Model edge</b> is what the edge would be on the model alone. '+
    'Hover over a price, or tap it, to see every book\'s price for that player. <b>Matchup</b> is everything outside the player himself multiplied together: home ice, the defense and goalie he faces, rest, and the market scaling. Click a name for the full working.</p>'+
    table("slate",cols,show,{k:priced?"vs":"pr",dir:-1},{pin:1,row:function(r){return ' class="pick'+(r.res&&r.res[1]>0?" glit":"")+'" data-player="'+r.p+'"'}})+'</section>';
}

/* ================= Lineups ================= */
function dfLines(t){ // Daily Faceoff's projected forward lines for a team, as player ids; null if not fetched or too few names match
  var x=D.dfl&&D.dfl.t[t];if(!x)return null;var ok=0,tot=0,ros={};((D.rost||{})[t]||[]).forEach(function(p){ros[Array.isArray(p)?p[0]:p]=1});
  var out=x.f.map(function(tr){return tr.map(function(n){tot++;var c=(IX.names[normName(n)]||[]).filter(function(p){return ppos(p)!=="G"});
    var hit=c.filter(function(p){return ros[p]||(IX.P[p]&&IX.P[p].team===t)})[0]||(c.length===1?c[0]:null);if(hit)ok++;return hit}).filter(Boolean)}).filter(function(tr){return tr.length});
  return ok>=9&&ok>=tot*.75?out:null}
function recentLines(t){var T=IX.T[t];if(!T||!T.games.length)return null;var g=T.games[T.games.length-1];return{g:g,l:g.l[t]||[]}}
function vLineups(){
  var dl=dayList(),day=S.day,rows=slate(day),ms=matchups(day),SH=S.luView==="s";
  if(SH)rows.forEach(function(r){shotPrep(r,day)});
  function shRes(r){if(!r.sh){var q=shotAct(r);r.sv.act=q?q[0]:null;r.sv.fin=q?q[1]:0}var a=r.sv.act;if(a==null)return "";var c=!r.sh?(r.sv.fin?"x":"live"):a>r.sh.line?"so":r.sv.fin?"su":"live",t=a+(a===1?" shot":" shots")+(r.sh?(a>r.sh.line?", over ":r.sv.fin?", under ":", line ")+r.sh.line:"")+(r.sv.fin?"":" · live");
    return '<span class="res '+c+' shn" title="'+t+'">'+a+(r.sv.fin?"":" · LIVE")+'</span>'}
  function shSide(r,k){var h=r.sh,px=h&&h[k],fp=h?fairOdds(k==="o"?r.sv.pso:r.sv.psu):"";return px?'<span class="pxb pxf"><span><b>'+pxH({price:px.price,book:px.book,all:px.all},r.name+(k==="o"?" over ":" under ")+h.line,[r.p,k,h.line])+'</b><span class="bk" title="'+esc(px.bk)+'">'+esc(bkAb(px.bk))+'</span></span><small title="Fair price: the odds that match the chance of the '+(k==="o"?"over":"under")+'">fair '+fp+'</small></span>':h?'<span class="pxb pxf"><span class="o">–</span><small>fair '+fp+'</small></span>':'<span class="o">–</span>'}
  function shRow(r){var h=r.sh,v=r.sv;return '<span class="pv pv4 pvs"><b>'+(r.xs==null?"–":f2(r.xs))+'</b><span class="lwline">'+(h?f1(h.line):'<span class="o">–</span>')+'</span><span>'+(h?shH(r,"o"):'<span class="o">–</span>')+'</span>'+shSide(r,"o")+shSide(r,"u")+
    '<span>'+(h&&v.best>-9?'<span class="o">'+(v.side==="o"?"O":"U")+'</span> '+pill(v.best):'')+'</span></span>'}
  var SHC=[["xs","xSOG"],["ln","Line"],["po","Over"],["","Best over"],["","Best under"],["sev","Edge"],["","2+"],["","3+"],["","4+"],["","5+"],["","6+"],["","Last 10"],["toi","Ice time"]];
  function shRung(r,alt,k){var a=alt[k-.5]||null,pa=r.sh?rungChance(r,k):nbOver(r.xs,k-.5),hit=r.sv.act!=null&&r.sv.act>=k,cls="n rg"+(r.sh&&Math.ceil(r.sh.line)===k?" rgm":"")+(hit?" rgh":"");
    if(!a)return '<td class="'+cls+'"><span class="pxf"><span class="o">'+Math.round(pa*100)+'%</span><small>fair '+fairOdds(pa)+'</small></span></td>';
    var ev=pa*payout(a.price)-1;return '<td class="'+cls+'"><span class="pxf"><span><b>'+pxH({price:a.price,book:a.book,all:a.all},r.name+" "+k+"+ shots",[r.p,"o",k-.5])+'</b><span class="bk" title="'+esc(a.bk)+'">'+esc(bkAb(a.bk))+'</span></span><small class="'+(ev>0?"up":"")+'" title="Chance '+Math.round(pa*100)+'%, fair '+fairOdds(pa)+'">'+(ev>0?"+":"")+Math.round(ev*100)+'% · fair '+fairOdds(pa)+'</small></span></td>'}
  function shTr(p,lab,r){ // one player's row in the scrolling shots table: name pinned, then his line, both sides and every rung
    var nmc='<td class="lshn"><span class="lpos">'+lab+'</span><span class="pname">'+nm(p)+'</span>'+(r?unitTag(r.unit)+injTag(r)+(r.sv.lad?'<span class="tag lad">LADDER</span>':'')+shRes(r):'<span class="tag l">NOT EXPECTED</span>')+'</td>';
    if(!r)return '<tr data-player="'+p+'" class="pick" tabindex="0">'+nmc+'<td colspan="'+SHC.length+'"></td></tr>';
    var h=r.sh,v=r.sv,alt=altOf(r.info.o,r.name),side=function(k){return '<td class="n">'+shSide(r,k)+'</td>'};
    return '<tr data-player="'+p+'" class="pick" tabindex="0">'+nmc+'<td class="n"><b>'+(r.xs==null?"–":f2(r.xs))+'</b></td><td class="n lwline">'+(h?f1(h.line):'<span class="o">–</span>')+'</td><td class="n">'+(h?shH(r,"o"):'<span class="o">–</span>')+'</td>'+side("o")+side("u")+
      '<td class="n">'+(h&&v.best>-9?'<span class="o">'+(v.side==="o"?"O":"U")+'</span> '+pill(v.best):'')+'</td>'+[2,3,4,5,6].map(function(k){return shRung(r,alt,k)}).join("")+
      '<td class="n">'+(h&&v.l10?v.h10+' of '+v.l10:'<span class="o">–</span>')+'</td><td class="n"><span class="o">'+mmss(r.b.tev+r.b.tpp)+'</span></td></tr>'}
  var cards=ms.map(function(m){var key=gameKey(m),mine=rows.filter(function(r){return r.info.key===key});if(!mine.length)return "";var info=mine[0].info;
    var sides=[m.a,m.h].map(function(t){var op=t===m.h?m.a:m.h,my=mine.filter(function(r){return r.t===t}),by={};my.forEach(function(r){by[r.p]=r});
      var dfl=m.g?null:dfLines(t),src=m.g?{g:m.g,l:m.g.l[t]||[]}:dfl?{df:1,l:dfl}:recentLines(t),used={};
      if(src&&!src.df){var toi=function(tr){var s=0;tr.forEach(function(p){if(by[p])s+=by[p].b.tev+by[p].b.tpp});return s/tr.length};src={g:src.g,l:src.l.slice().sort(function(x,y){return toi(y)-toi(x)})}}
      function li(p,lab){var r=by[p];used[p]=1;if(SH)return shTr(p,lab,r);return '<li data-player="'+p+'" class="pick prow'+(!SH&&r&&r.res&&r.res[1]>0?' win':'')+'" tabindex="0"><span class="lpos">'+lab+'</span><span class="pn"><span class="pname">'+nm(p)+'</span><span class="ptags">'+(r?unitTag(r.unit)+injTag(r)+(SH?(r.sv.lad?'<span class="tag lad">LADDER</span>':'')+shRes(r):resTag(r)):'<span class="tag l">NOT EXPECTED</span>')+'</span></span>'+(r&&SH?shRow(r):r?'<span class="pv pv4 pvl">'+chH(r)+'<span class="o" title="Fair price: the odds that match his pick chance (model and market averaged), or the model\'s chance if he has no price">'+fairOdds(fairP(r))+'</span><span class="pxb"><b>'+pxH(r.px,r.name,[r.p,"g"])+'</b>'+bkTag(r.px)+'</span><span>'+(r.px?edgeTag(r):'')+'</span><span class="vsc" title="Value score: edge divided by payout">'+(r.vs==null?'':vsTxt(r.vs))+'</span><span class="o">'+mmss(r.b.tev+r.b.tpp)+' ice</span></span>':'')+'</li>'}
      var h='<div class="lteam"><h3>'+tmL(t)+(info.side[t].conf?' <span class="tag w">LINEUP POSTED</span>':'')+' <span class="o">'+(src&&src.df?'projected lines · Daily Faceoff':'lines from '+(src?fmtD(src.g.d)+" "+(src.g.h===t?"vs ":"at ")+opp(src.g,t):"–"))+'</span></h3>'+(SH?'<div class="tw lsh"><table class="lsht"><thead><tr><th class="lshn hs'+(S.luSort==="lines"?" on":"")+'" tabindex="0" data-lus="lines">Player</th>'+SHC.map(function(c){return '<th class="n'+(c[0]?' hs'+(c[0]===S.luSort?" on":"")+'" tabindex="0" data-lus="'+c[0]:'')+'">'+c[1]+'</th>'}).join("")+'</tr></thead><tbody>':'<div class="phd"><span></span><span class="hs'+(S.luSort==="lines"?" on":"")+'" tabindex="0" data-lus="lines">Player</span><span class="pv pv4 '+(SH?"pvs":"pvl")+'">'+(SH?[["xs","xSOG"],["ln","Line"],["po","Over"],["","Best over"],["","Best under"],["sev","Edge"]]:[["pr","Chance"],["","Fair"],["px","Best price"],["ev","Edge"],["vs","Value"],["toi","Ice time"]]).map(function(c){return '<span'+(c[0]?' class="hs'+(c[0]===S.luSort?" on":"")+'" tabindex="0" data-lus="'+c[0]+'"':'')+'>'+c[1]+'</span>'}).join("")+'</span></div><ol>');
      var lab={},ord=[];(src?src.l:[]).forEach(function(tr,i){tr.forEach(function(p){lab[p]="L"+(i+1);ord.push(p)})});
      if(S.luSort==="lines"){ord.forEach(function(p){h+=li(p,lab[p])});
        my.filter(function(r){return !used[r.p]&&r.pos!=="D"}).forEach(function(r){h+=li(r.p,"F")});
        my.filter(function(r){return r.pos==="D"}).sort(function(a,b){return b.b.tev-a.b.tev}).forEach(function(r){h+=li(r.p,"D")})}
      else{var k=S.luSort,val=function(r){return k==="xs"?(r.xs==null?-9:r.xs):k==="ln"?(r.sh?r.sh.line:-9):k==="po"?(r.sh?r.sv.pso:-9):k==="sev"?(r.sh&&r.sv.best>-9?r.sv.best:-9):k==="pr"?fairP(r):k==="ev"?(r.ev==null?-9:r.ev):k==="vs"?(r.vs==null?-999:r.vs):k==="px"?(r.px?-r.pay:-99):r.b.tev+r.b.tpp};
        my.slice().sort(function(a,b){return val(b)-val(a)}).forEach(function(r){h+=li(r.p,lab[r.p]||(r.pos==="D"?"D":"F"))})}
      h+=SH?'</tbody></table></div>':'</ol>';
      var pp=[1,2].map(function(u){var l=my.filter(function(r){return r.unit===u}).sort(function(a,b){return b.b.tpp-a.b.tpp});return l.length?'<div><b>PP'+u+'</b> '+l.map(function(r){return esc(r.name)}).join(", ")+'</div>':""}).join("");
      var inj=((D.inj||{})[t]||[]).map(function(x){return '<div>'+esc(x.f)+' <span class="tag '+(isOut(x)?"l":"q")+'">'+esc(x.st.toUpperCase())+'</span> <span class="o">'+esc(x.ty)+'</span></div>'}).join("");
      return h+'<div class="lrep">'+pp+'<div><b>In goal for '+t+'</b> '+gkLine(info,op,t)+'</div>'+(inj?'<small>Injury list</small>'+inj:(D.inj?'<small>Nobody on the injury list.</small>':''))+'</div></div>'}).join("");
    return '<section class="lcard" id="lu-'+m.a+m.h+'"><div class="lhead"><span class="tm">'+vsL(m.a,m.h)+'</span><span class="o">'+(m.g?"Final "+m.g.sc[0]+"–"+m.g.sc[1]:esc(m.t||""))+'</span></div><div class="lteams">'+sides+'</div></section>'}).join("");
  view.innerHTML='<section class="panel"><div class="phead"><h2>Lineups</h2><div class="pickers">'+dayPicker(dl)+'</div></div>'+
    '<div class="bar"><label class="f">Show '+seg("seg-luv",[["g","Goals"],["s","Shots"]],SH?"s":"g")+'</label><label class="f">Sort each team by '+seg("seg-lu",SH?[["lines","Lines"],["xs","xSOG"],["po","Over chance"],["sev","Edge"],["toi","Ice time"]]:[["lines","Lines"],["pr","Chance"],["px","Shortest price"],["ev","Edge"],["vs","Value score"],["toi","Ice time"]],S.luSort)+'</label>'+bookPicker(day)+'</div>'+
    '<p class="note">'+(SH?'Each team is a table that scrolls sideways with the names pinned. Each row reads: expected shots on goal, the books\' line, the chance of the over (hover for the model\'s and the book\'s own figures), the best over and under prices on that line with the fair price under each (a best price longer than its fair price is a positive edge), the edge on whichever side is better (O or U beside it), then every rung from 2+ to 6+: the best price a book posts with its edge and fair price, or the chance and fair price alone where no book has posted it. The amber mark is his main line, and a rung he has reached turns green. Last 10 is how often he cleared the line in his last ten games. Click a price to add it to My bets; click a name for his rungs and the rest. ':'Each row reads: chance to score, fair price (the odds that match that chance; a best price longer than it is a positive edge), best price, edge, value score (edge divided by payout, the number Blend ranks by), expected ice time. ')+'<b>Lines</b> order is first line to fourth, then spare forwards, then defensemen by ice time; the label on the left of each row (L1, L2, D) stays put however you sort. For games still to be played, forward lines are Daily Faceoff\'s projected combinations when the heading says so. Otherwise, and for finished games, they are the three-man groups that shared the most five-on-five ice in the game shown, read from the shift charts and ordered by expected ice time. Power-play units rank the expected lineup by recent power-play minutes: the top five are PP1. '+
    'Who is expected to dress is the team\'s last lineup, less anyone listed out'+(D.inj?"":" (no injury feed in this copy)")+'. Change the starting goalie here or on the Picks tab and every number that depends on him follows.</p></section>'+
    (ms.length>1?'<section class="panel jump"><div class="phead"><h2>'+fmtD(day)+' · '+ms.length+' games</h2></div><div class="jumps">'+ms.map(function(m){return '<button data-jump="lu-'+m.a+m.h+'">'+m.a+' @ '+m.h+' <span>'+gameWhen(m).replace(" ET","")+'</span></button>'}).join("")+'</div></section>':'')+
    (cards?'<div class="lgrid">'+cards+'</div>':'<p class="empty">No games on this day.</p>');
}



