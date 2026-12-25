/* ================= goals feed: every goal of the day, newest first ================= */
var KIND=["Even","Power play","Short-handed","Empty net"];
function clockOf(sec){var per=Math.min(Math.floor(sec/1200),sec>=3600?3:2)+1,x=sec-(per-1)*1200;if(sec>=3600){per=4;x=sec-3600}
  return{per:per,txt:(per>3?"OT":"P"+per)+" "+Math.floor(x/60)+":"+("0"+x%60).slice(-2)}}
function goalEvents(day){ // one entry per goal: the archive's or the NHL feed's list, or ESPN's while a game is live, or bare counts if neither has the detail yet
  var out=[];matchups(day).forEach(function(m){var key=gameKey(m),L=LIVE[key]||{},base=m.g?m.g.ge:m.ge,ev=[];
    if(base&&base.length)ev=base.map(function(e,i){var c=clockOf(e[2]);var w=e[6]||(m.g&&m.g.gt?m.g.gt[i]:0);return{p:e[0],t:e[1]?m.h:m.a,sec:e[2],per:c.per,clk:c.txt,kind:e[3],a:[e[4],e[5]].filter(Boolean).map(pname),wall:w?w*1000:null,i:i}});
    if(!m.g&&L.ge&&L.ge.length>ev.length)ev=L.ge.map(function(e,i){return{p:e.p,t:e.t,sec:e.sec,per:e.per,clk:e.clk,kind:e.kind,a:e.a,wall:e.wall,i:i}});
    var gl=m.g?null:m.gl;if(gl){var seen={};ev.forEach(function(e){seen[e.p]=(seen[e.p]||0)+1}); // a goal the counts know about but the play list does not yet
      Object.keys(gl).forEach(function(p){for(var k=seen[p]||0;k<gl[p];k++)ev.push({p:+p,t:IX.P[p]&&(IX.P[p].team===m.h||IX.P[p].team===m.a)?IX.P[p].team:"",sec:null,per:null,clk:"",kind:null,a:[],i:ev.length})})}
var t0=Date.parse(m.ts||(m.g&&m.g.ts)||"")||0;
    ev.forEach(function(e){e.m=m;e.opp=e.t===m.h?m.a:e.t===m.a?m.h:"";e.home=e.t===m.h;e.first=0;
      // time of day: the real one where a feed gave it, otherwise worked out from the start time and the game clock
      // (puck drop about 8 minutes after the listed start, a period about 37 minutes of real time, 18-minute intermissions, a short break before overtime)
      if(e.wall){e.when=e.wall;e.est=0}
      else if(t0&&e.sec!=null){var p=Math.min(Math.floor(e.sec/1200),3),inP=e.sec-p*1200;e.when=t0+(8+(p<3?p*55:150))*6e4+inP*1850;e.est=1}
      else if(e.sec==null&&!m.g){e.when=Date.now();e.est=1} // a goal the count has but the play list does not: it has only just happened
      else e.when=null;
      e.ord=(e.when||e.sec*2500||0)+e.i});
    var c=ev.filter(function(e){return e.sec!=null}).sort(function(x,y){return x.sec-y.sec||x.i-y.i})[0];if(c)c.first=1;
    out=out.concat(ev)});
  var n={};out.slice().sort(function(x,y){return x.ord-y.ord}).forEach(function(e){e.nth=n[e.p]=(n[e.p]||0)+1});
  return out}
function vFeed(){
  var dl=dayList(),day=S.day,rows=slate(day),by={};rows.forEach(function(r){by[r.p]=r});
  var lk=lockedRows(day,rows),pk=lk?lk.filter(function(r){return !r.isVoid}):rows.filter(function(r){return r.np}).sort(function(a,b){return b.vsS-a.vsS}).slice(0,npCap(matchups(day).length)),isPk={};pk.forEach(function(r){isPk[r.p]=1});
  var ev=goalEvents(day);ev.forEach(function(e){e.r=by[e.p]||null;e.pick=isPk[e.p]?1:0});
  var scorers={},pkHit={},edgeHit={};ev.forEach(function(e){scorers[e.p]=1;if(e.pick)pkHit[e.p]=1;if(e.r&&e.r.ev>0)edgeHit[e.p]=1});
  var ms=matchups(day),live=ms.filter(function(m){return !m.g&&/LIVE|CRIT/.test(m.st||"")}).length,started=ms.filter(function(m){return m.g||m.gl}).length;
  var cols=[
    {k:"ord",l:"Time",v:function(e){return e.ord},f:function(e){return e.when?'<span class="fwhen"'+(e.est?' title="Estimated from the start time and the game clock"':'')+'>'+(e.est?'<span class="o">≈</span> ':'')+esc(fmtClock(new Date(e.when).toISOString()).replace(" ET",""))+'</span>':'<span class="o">–</span>'}},
    {k:"sec",l:"Clock",v:function(e){return e.sec==null?9e9:e.sec},f:function(e){return e.clk?'<span class="fwhen">'+esc(e.clk)+'</span>':'<span class="o">just in</span>'}},
    {k:"t",l:"Team",v:function(e){return e.t},f:function(e){return e.t?tmL(e.t):"–"}},
    {k:"name",l:"Player",v:function(e){return pname(e.p)},f:function(e){return '<span class="o lposi">'+esc(ppos(e.p))+'</span> <b>'+nm(e.p)+'</b>'+(e.first?' <span class="tag fg">FIRST GOAL</span>':'')+(e.pick?' <span class="tag pk">PICK</span>':'')}},
    {k:"opp",l:"Opponent",v:function(e){return e.opp},f:function(e){return e.opp?'<span class="o">'+(e.home?"vs ":"@ ")+'</span>'+e.opp:"–"}},
    {k:"kind",l:"Type",v:function(e){return e.kind==null?9:e.kind},f:function(e){return e.kind==null?'<span class="o">–</span>':KIND[e.kind]}},
    {k:"nth",l:"Goal #",num:1,v:function(e){return e.nth}},
    {k:"a",l:"Assists",v:function(e){return e.a.join(", ")},f:function(e){return e.a.length?'<span class="o">'+e.a.map(esc).join(", ")+'</span>':'<span class="o">'+(e.sec==null?"–":"unassisted")+'</span>'}},
    {k:"pr",l:"Chance",num:1,v:function(e){return e.r?fairP(e.r):null},f:function(e){return e.r?chH(e.r):"–"}},
    {k:"fair",l:"Fair",num:1,v:function(e){return e.r?-e.r.pr:null},f:function(e){return e.r?fairOdds(e.r.pr):"–"}},
    {k:"price",l:"Price",num:1,v:function(e){return e.r&&e.r.px?e.r.pay:null},f:function(e){return e.r&&e.r.px?'<b>'+pxH(e.r.px,e.r.name,[e.r.p,"g"])+'</b>'+bkTag(e.r.px):"–"}},
    {k:"ev",l:"Edge",num:1,v:function(e){return e.r&&e.r.px?e.r.ev:null},f:function(e){return e.r&&e.r.px?pill(e.r.ev):""}},
    {k:"vs",l:"Value",num:1,v:function(e){return e.r&&e.r.px?e.r.vs:null},f:function(e){return e.r&&e.r.px&&e.r.vs!=null?vsTxt(e.r.vs):""}},
    {k:"u",l:"Units",num:1,v:function(e){return e.nth===1&&e.r&&e.r.px?e.r.pay-1:null},f:function(e){return e.nth===1&&e.r&&e.r.px?"+"+(e.r.pay-1).toFixed(2):"–"}}];
  view.innerHTML='<section class="panel"><div class="phead"><h2>Goals feed</h2><div class="pickers">'+dayPicker(dl)+'</div></div>'+
    '<div class="bar"><span class="tag nt">'+ev.length+(ev.length===1?" goal":" goals")+' · '+Object.keys(scorers).length+' scorers</span>'+
      (pk.length?'<span class="tag nt pkc">Nightly Picks: '+Object.keys(pkHit).length+' of '+pk.length+'</span>':'')+
      '<span class="tag nt">Scorers with a positive edge: '+Object.keys(edgeHit).length+'</span>'+bookPicker(day)+'</div>'+
    '<p class="note">Every goal on '+fmtD(day)+', newest first: '+started+' of '+ms.length+' games started'+(live?', '+live+' in progress':'')+'. Click a heading to sort. <b>Time</b> is the time of day in Eastern time; a time marked ≈ is worked out from the start time and the game clock, usually within ten minutes, because that goal\'s real time was not captured. Rows that glow red are your Nightly Picks; rows with a red edge are the first goal of a game. Shootout goals are not counted, as the books do not count them. <b>Units</b> is what one unit on him at the price shown returned, on his first goal only. Chance, price and edge are the numbers the other tabs show for that day'+(dl.today===day?'; games in progress are checked every minute while this page is open':'')+'.</p>'+
    table("feed",cols,ev,{k:"ord",dir:-1},{row:function(e){return ' class="pick'+(e.pick?" fpick":"")+(e.first?" ffirst":"")+'" data-player="'+e.p+'"'}})+
    (ev.length?'':'<p class="empty">'+(started?"No goals yet.":"No game on this day has started.")+'</p>')+'</section>';
}

/* ================= shared aggregation for the research tabs ================= */
function lastN(a){return S.n?a.slice(-S.n):a}
function playerAgg(){ // per-player totals over the filtered games, honouring the Window switch per player
  var by={};G.forEach(function(g){[g.h,g.a].forEach(function(t){g.p[t].forEach(function(r){(by[r[0]]=by[r[0]]||[]).push({g:g,t:t,r:r})})})});
  return Object.keys(by).map(function(p){var l=lastN(by[p]),x={p:+p,name:pname(p),pos:ppos(p),team:l[l.length-1].t,gp:l.length,g:0,sog:0,fen:0,xg:0,toi:0,pp:0,ppg:0,eng:0,a1:0,hd:0,sc:0,pred:0};
    l.forEach(function(e){var r=e.r;x.g+=r[1];x.sog+=r[2];x.fen+=r[3];x.xg+=(r[4]+r[5])/1000;x.toi+=r[6];x.pp+=r[7];x.ppg+=r[8];x.eng+=r[9];x.a1+=r[10];x.hd+=r[11];if(r[1])x.sc++;var pr=IX.PRE[e.g.id][p];x.pred+=1-Math.exp(-pr[0])});
    return x})}
function teamAgg(){
  var by={};G.forEach(function(g){[g.h,g.a].forEach(function(t){(by[t]=by[t]||[]).push(g)})});
  return Object.keys(by).sort().map(function(t){var l=lastN(by[t]),x={t:t,gp:l.length,gf:0,ga:0,xgf:0,xga:0,sf:0,sa:0,ppf:0,ppa:0,ppg:0,ppga:0,enf:0,ena:0};
    l.forEach(function(g){var a=g.t[t],b=g.t[opp(g,t)];x.gf+=a[0];x.ga+=b[0];x.xgf+=a[3]/100;x.xga+=b[3]/100;x.sf+=a[1];x.sa+=b[1];x.ppf+=a[4];x.ppa+=b[4];x.ppg+=a[6];x.ppga+=b[6];x.enf+=a[7];x.ena+=b[7]});return x})}
function goalieAgg(){
  var by={};G.forEach(function(g){[g.h,g.a].forEach(function(t){g.g[t].forEach(function(k){(by[k[0]]=by[k[0]]||[]).push({g:g,t:t,k:k})})})});
  return Object.keys(by).map(function(p){var l=lastN(by[p]),x={p:+p,name:pname(p),team:l[l.length-1].t,gp:l.length,st:0,sa:0,ga:0,xga:0};
    l.forEach(function(e){x.st+=e.k[4];x.sa+=e.k[1];x.ga+=e.k[2];x.xga+=e.k[3]/100});return x})}

/* ================= Matchup ================= */
function vMatchup(){
  var ts=teams(),ta=teamAgg(),by={};ta.forEach(function(x){by[x.t]=x});
  function sel(id,v){return '<select id="'+id+'">'+ts.map(function(t){return '<option'+(t===v?" selected":"")+'>'+t+'</option>'}).join("")+'</select>'}
  var a=S.a,b=S.b,day=IX.T[b]&&IX.T[b].last||D.through,fake={d:"9999-12-31",a:a,h:b};
  function side(t,op,home,cls){var x=by[t]||{gp:0},gk=projGoalie(t,"9999-12-31","mu");
    return '<div class="side '+cls+'"><h3>'+(home?"Home":"Away")+'</h3>'+sel(home?"selB":"selA",t)+'<div class="big">'+f2(x.gp?x.gf/x.gp:NaN)+'</div><div class="kv"><span>goals a game</span></div>'+
      '<div class="kv"><span>xG for <b>'+f2(x.xgf/x.gp)+'</b></span><span>xG against <b>'+f2(x.xga/x.gp)+'</b></span></div>'+
      '<div class="kv"><span>Goals against <b>'+f2(x.ga/x.gp)+'</b></span><span>PP time <b>'+mmss(x.ppf/x.gp)+'</b></span><span>Shorthanded <b>'+mmss(x.ppa/x.gp)+'</b></span></div>'+
      '<div class="kv"><span>Usual starter <b>'+(gk.p?nm(gk.p):"–")+'</b></span><span>Goalie factor <b>'+(gk.p?f2(gkF(gk.p)):"–")+'×</b></span></div></div>'}
  var fa=defF(a),fb=defF(b);
  function scorers(t,op,home){var gk=projGoalie(op,"9999-12-31","mu"),f=context(home,defF(op),gk.p?gkF(gk.p):1,0,0);
    var rows=projSkaters(t,"9999-12-31").map(function(e){var st=IX.P[e.p],x=rate(st,isD(e.p)),lam=x.base*x.role*f.all;return{p:e.p,name:pname(e.p),pos:ppos(e.p),b:x,lam:lam,pr:1-Math.exp(-lam),inj:e.inj,back:e.back}});
    var u=ppUnits(rows);rows.forEach(function(r){r.unit=u[r.p]});
    return '<section class="panel"><div class="phead"><h2>'+tmL(t)+' scorers '+(home?"at home to ":"away at ")+op+'</h2></div>'+
      '<p class="note">Faces <b>'+(gk.p?nm(gk.p):"–")+'</b>. Matchup multiplier '+f2(f.all/f.k)+'× (defense '+f2(f.def)+'×, goalie '+f2(f.gk)+'×, '+(home?"home":"road")+' '+f2(f.home)+'×). No rest or market adjustment here.</p>'+
      table("mu"+(home?"h":"a"),[
        {k:"name",l:"Player",v:function(r){return r.name},f:function(r){return '<b>'+esc(r.name)+'</b> <span class="o">'+esc(r.pos)+'</span> '+unitTag(r.unit)+injTag(r)}},
        {k:"pr",l:"Chance",num:1,v:function(r){return r.pr},f:function(r){return '<span class="px c'+level(r.pr)+'">'+p1(r.pr)+'</span>'}},
        {k:"fair",l:"Fair",num:1,v:function(r){return r.pr},f:function(r){return fairOdds(r.pr)}},
        {k:"ev",l:"Even strength",num:1,v:function(r){return r.b.ev},f:function(r){return f2(r.b.ev)}},
        {k:"pp",l:"Power play",num:1,v:function(r){return r.b.pp},f:function(r){return f2(r.b.pp)}},
        {k:"en",l:"Empty net",num:1,v:function(r){return r.b.en},f:function(r){return f2(r.b.en)}},
        {k:"toi",l:"Ice time",num:1,v:function(r){return r.b.tev+r.b.tpp},f:function(r){return mmss(r.b.tev+r.b.tpp)}}],rows,{k:"pr",dir:-1},{limit:12,row:function(r){return ' class="pick" data-player="'+r.p+'"'}})+'</section>'}
  var h2h=D.games.filter(function(g){return (g.h===a&&g.a===b)||(g.h===b&&g.a===a)}).slice(-6).reverse();
  view.innerHTML='<section class="panel"><div class="phead"><h2>Matchup</h2></div><div class="circle">'+side(a,b,0,"")+
    '<div class="midw"><div class="mid"><span>'+a+' gets</span><b>'+f2(Math.pow(fb,C.b.oxga))+'×</b><span>'+b+' gets</span><b>'+f2(Math.pow(fa,C.b.oxga))+'×</b></div><span class="hh">defense faced, 1.00 is average</span></div>'+side(b,a,1,"r")+'</div>'+
    '<p class="note">Team numbers follow the Season, Games and Window switches above. The circle shows how each side\'s scoring chances are scaled by the other\'s defense: its expected goals allowed per game, recent games weighted most and pulled toward average by ten league-average games, raised to the weight the backtest gave it.</p></section>'+
    '<div class="grid2">'+scorers(a,b,false)+scorers(b,a,true)+'</div>'+
    (h2h.length?'<section class="panel"><div class="phead"><h2>Recent meetings</h2></div>'+h2h.map(gameLine).join("")+'</section>':'');
}
function gameLine(g){
  function sc(t){return g.p[t].filter(function(r){return r[1]>0}).map(function(r){var pr=IX.PRE[g.id][r[0]];return '<span data-player="'+r[0]+'" class="pick">'+nm(r[0])+(r[1]>1?" ×"+r[1]:"")+' <span class="o">'+p1(1-Math.exp(-pr[0]))+'</span></span>'}).join(", ")||'<span class="o">none</span>'}
  return '<div class="gamecard"><div class="gh"><span><b>'+fmtD(g.d)+", "+g.d.slice(0,4)+'</b> · '+vsL(g.a,g.h)+'</span><span><b>'+g.sc[0]+"–"+g.sc[1]+'</b>'+(g.ot?" OT/SO":"")+(g.po?" · playoffs":"")+'</span></div>'+
    '<div class="kv"><span><b>'+g.a+'</b> '+sc(g.a)+'</span></div><div class="kv"><span><b>'+g.h+'</b> '+sc(g.h)+'</span></div></div>'}

/* ================= Player ================= */
var TCOL={ANA:"#F47A38",BOS:"#FFB81C",BUF:"#003087",CGY:"#C8102E",CAR:"#CE1126",CHI:"#CF0A2C",COL:"#6F263D",CBJ:"#002654",DAL:"#006847",DET:"#CE1126",EDM:"#FF4C00",FLA:"#C8102E",LAK:"#A2AAAD",MIN:"#154734",MTL:"#AF1E2D",NSH:"#FFB81C",NJD:"#CE1126",NYI:"#00539B",NYR:"#0038A8",OTT:"#C52032",PHI:"#F74902",PIT:"#FCB514",SJS:"#006D75",SEA:"#99D9D9",STL:"#002F87",TBL:"#002868",TOR:"#00205B",UTA:"#71AFE5",VAN:"#00205B",VGK:"#B4975A",WSH:"#C8102E",WPG:"#041E42"};
var TCOL2={ANA:"#B9975B",BOS:"#111111",BUF:"#FFB81C",CGY:"#F1BE48",CAR:"#A2AAAD",CHI:"#111111",COL:"#236192",CBJ:"#CE1126",DAL:"#8F8F8C",DET:"#FFFFFF",EDM:"#041E42",FLA:"#041E42",LAK:"#111111",MIN:"#A6192E",MTL:"#192168",NSH:"#041E42",NJD:"#111111",NYI:"#F47D30",NYR:"#CE1126",OTT:"#C2912C",PHI:"#111111",PIT:"#111111",SJS:"#EA7200",SEA:"#001628",STL:"#FCB514",TBL:"#FFFFFF",TOR:"#FFFFFF",UTA:"#111111",VAN:"#00843D",VGK:"#333F42",WSH:"#041E42",WPG:"#004C97"};
function mugCard(p,t){ // the league's own headshot on the team's colour; falls back to the newest photo on file, then to initials
  var ys=D.seasons||[],y=ys[ys.length-1]||new Date().getFullYear(),base="https://assets.nhle.com/mugs/nhl/",ini=pname(p).split(/\s+/).map(function(w){return w.charAt(0)}).slice(0,2).join("");
  return '<div class="pphoto" style="--tc:'+(TCOL[t]||"#6cc4f5")+'"><span class="pini" aria-hidden="true">'+esc(ini)+'</span><img alt="'+nm(p)+'" loading="lazy" src="'+base+y+(y+1)+'/'+t+'/'+p+'.png" data-alt="'+base+'latest/'+p+'.png" onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.dataset.alt=\'\'}else this.remove()"></div>'}
function vPlayer(){
  var q=normName(S.q),hits=[];
  if(q.length>=2)Object.keys(D.players).forEach(function(p){if(normName(D.players[p][0]).indexOf(q)>=0&&D.players[p][1]!=="G"&&IX.P[p])hits.push(+p)});
  hits.sort(function(x,y){return IX.P[y].a[6]-IX.P[x].a[6]});
  var p=S.player,st=p&&IX.P[p];
  var hd='<section class="panel"><div class="phead"><h2>Player</h2><label class="f">Find <input type="search" id="q" placeholder="Type a name" value="'+esc(S.q)+'" autocomplete="off"></label></div>'+
    (q.length>=2?'<div class="tabs">'+hits.slice(0,14).map(function(x){return '<button data-pl="'+x+'">'+nm(x)+' <span class="o">'+(IX.P[x].team||"")+'</span></button>'}).join("")+(hits.length?"":'<span class="o">No skater matches.</span>')+'</div>':'')+
    '<p class="note">Search for a skater, or click any name on the other tabs, to open his card: season numbers, his next game, his game log and how his number is built.</p></section>';
  view.innerHTML=hd}
function playerModal(p){ // the player card that opens over the page
  var st=IX.P[p];if(!st)return "";
  var d=isD(p),L=IX.L[d?"D":"F"],x=rate(st,d),a=st.a,t=st.team;
  // tonight, if he is on the selected day's slate
  var dl=dayList(),row=slate(S.day).filter(function(r){return r.p===p})[0];
  var f=row?row.info.side[row.t].f:null,scale=row?row.info.side[row.t].scale:1;
  var b=row?row.b:x,lam0=b.base;
  function line(lab,val,how){return '<tr><td>'+lab+'</td><td class="n"><b>'+val+'</b></td><td class="cell" style="white-space:normal;line-height:1.5"><span class="o">'+how+'</span></td></tr>'}
  var work='<div class="tw"><table><thead><tr><th>Step</th><th class="n">Value</th><th>How it is reached</th></tr></thead><tbody>'+
    line("Even-strength ice time",mmss(b.tev),"His recent games, the newest counting most (each game back counts 8% less).")+
    line("Power-play ice time",mmss(b.tpp),"Same weighting. League average for a "+(d?"defenseman":"forward")+" is "+mmss(L.tpp)+".")+
    line("Even-strength shot quality",f2(b.evr*3600)+" xG / 60","Expected goals from his unblocked attempts per 60 minutes, each game back counting 1% less, with ten minutes of league-average shooting mixed in. League: "+f2(L.ev*3600)+".")+
    line("Power-play shot quality",f2(b.ppr*3600)+" xG / 60","Same, on the power play. League: "+f2(L.pp*3600)+".")+
    line("Finishing",f2(b.finRel)+"×","Goals per expected goal against the league's, pulled hard toward average: 30 expected goals of league finishing are mixed in, because shooting luck fades. Raw, he has "+f1(a[4])+" goals on "+f1(a[2]+a[3])+" xG (weighted).")+
    line("Empty-net goals",f2(b.en)+" a game","His empty-netters per game with 20 league-average games mixed in.")+
    line("Baseline goals a game",f2(lam0),"Finishing × (even-strength rate × time + power-play rate × time) + empty net = "+f2(b.ev)+" + "+f2(b.pp)+" + "+f2(b.en)+".")+
    line("Role",f2(b.toiF)+"×","Players a coach leans on score more than their rates alone predict, and depth players less: total ice time against 15 minutes, raised to 0.31.")+
    line("Linemates",f2(b.mt)+"×",d?"Not applied to defensemen.":"His two most recent linemates' primary assists per minute against the typical forward's, raised to 0.08"+((st.mates||[]).length?": "+st.mates.map(nm).join(" and ")+".":"."))+
    (row?line("Home or road",f2(f.home)+"×",(row.home?"Home":"Road")+" game. Home skaters scored about 6% more in the fit.")+
      line(row.opp+" defense",f2(f.def)+"×",row.opp+" allows "+f2(defF(row.opp))+"× the league's expected goals a game; the fit gives that a weight of 0.80.")+
      line("Goalie",f2(f.gk)+"×",(f.goalie?nm(f.goalie):"Unknown")+" allows "+(f.goalie?f2(gkF(f.goalie)):"1.00")+"× the goals his shots against would predict (60 expected goals of an average goalie mixed in); weight 0.64.")+
      line("Rest",f2(f.ob2b*f.b2b)+"×",(f.ob2b>1?row.opp+" played yesterday (+4%). ":"")+(f.b2b<1?row.t+" played yesterday (−7%). ":"")+(f.ob2b===1&&f.b2b===1?"Neither side played yesterday.":""))+
      line("Market scaling",f2(scale)+"×",row.info.side[row.t].mkt!=null&&S.mkt?row.t+"'s skaters add up to "+f2(row.info.side[row.t].model)+" goals in the model; the moneyline and total price the team at "+f2(row.info.side[row.t].mkt)+".":"No market line in use for this game.")+
      line("Expected goals",f2(row.lam),"Everything above multiplied together, times a fixed "+f2(f.k)+" that keeps the league total right.")+
      line("Chance to score",'<span class="px c'+level(row.pr)+'">'+p1(row.pr)+'</span>',"1 − e^(−expected goals). Fair price "+fairOdds(row.pr)+"."+(row.px?" Best price "+fmtP(row.px.price)+" at "+esc(row.px.book)+": on the model alone that is an edge of "+(row.evM>0?"+":"")+Math.round(row.evM*100)+"%. The page judges value on the pick chance instead, the model averaged with the market\'s "+p1(row.mk)+": "+p1(row.ps)+", edge "+(row.ev>0?"+":"")+Math.round(row.ev*100)+"%, value score "+row.vs.toFixed(1)+".":"")):
      line("Chance to score, neutral game",p1(1-Math.exp(-lam0*b.role*Math.exp(C.b.one))),"He is not on the slate for "+fmtD(S.day)+", so no opponent is applied."))+
    '</tbody></table></div>';
  var ys=(D.seasons||[]).slice(),cnt={};st.log.forEach(function(e){cnt[e.g.s]=(cnt[e.g.s]||0)+1});
  var sel=S.pmS;if(sel==null||(sel!=="all"&&!cnt[sel])){sel=null;for(var i=ys.length-1;i>=0;i--)if(cnt[ys[i]]){sel=ys[i];break}} // the current season first; an earlier one only if he has not played yet
  var win=st.log.filter(function(e){return sel==="all"||e.g.s===sel}),tot={g:0,sog:0,xg:0,toi:0,pp:0,sc:0,pred:0,fen:0,s2:0,s3:0,s4:0,s5:0};
  win.forEach(function(e){var r=e.r;tot.g+=r[1];tot.sog+=r[2];tot.fen+=r[3];tot.xg+=(r[4]+r[5])/1000;tot.toi+=r[6];tot.pp+=r[7];if(r[1])tot.sc++;tot.pred+=1-Math.exp(-IX.PRE[e.g.id][p][0]);
    if(r[2]>=2)tot.s2++;if(r[2]>=3)tot.s3++;if(r[2]>=4)tot.s4++;if(r[2]>=5)tot.s5++});
  var n=win.length,n1=n||1,slab=sel==="all"?"All seasons":sel+"-"+String(sel+1).slice(2)+" season";
  function tile(k,v,sub){return '<div class="pm-tile"><small>'+k+'</small><b>'+v+'</b><span>'+sub+'</span></div>'}
  var tiles='<div class="pm-tiles">'+
    tile("Games",n,slab.replace(" season",""))+
    tile("Ice time",mmss(tot.toi/n1),"a game · "+mmss(tot.pp/n1)+" on the power play")+
    tile("Goals",tot.g,f1(tot.xg)+" expected")+
    tile("Scored in",pct(tot.sc,n),tot.sc+" of "+n+" · model said "+pct(tot.pred,n))+
    tile("Shots",f1(tot.sog/n1),"a game · "+f1(tot.fen/n1)+" attempts")+
    tile("Shooting",pct(tot.g,tot.sog),tot.g+" of "+tot.sog)+
    tile("2+ shots",pct(tot.s2,n),tot.s2+" of "+n)+
    tile("3+ shots",pct(tot.s3,n),tot.s3+" of "+n)+
    tile("4+ shots",pct(tot.s4,n),tot.s4+" of "+n)+
    tile("5+ shots",pct(tot.s5,n),tot.s5+" of "+n)+'</div>';
  var odds="",stbl="",gtbl="";
  if(row){shotPrep(row,S.day);var o=row.info.o,al=altOf(o,row.name),hh=row.sh,ot=[];
    function ot1(lab,px,nmx,bet,ev,sub){ot.push('<div class="pm-tile pm-odd"><small>'+lab+'</small><b>'+pxH(px,nmx,bet)+'</b><span>'+esc(bkAb(px.bk||px.book))+(ev==null?'':' · edge '+(ev>0?"+":"")+Math.round(ev*100)+'%')+(sub?'<br>'+sub:'')+'</span></div>')}
    if(row.px)ot1("Anytime goal",row.px,row.name,[row.p,"g"],row.ev,'fair '+fairOdds(fairP(row)));
    if(hh&&hh.u)ot1("Under "+f1(hh.line),{price:hh.u.price,book:hh.u.book,bk:hh.u.bk,all:hh.u.all},row.name+" under "+hh.line,[row.p,"u",hh.line],row.sv.eu,'fair '+fairOdds(row.sv.psu));
    Object.keys(al).map(Number).sort(function(a,b){return a-b}).forEach(function(ln){var a=al[ln],k=Math.ceil(ln),pa=ln%1&&hh?rungChance(row,k):nbOver(row.xs,ln);if(!a)return;
      ot1(hh&&ln===hh.line?(ln%1?k+"+":"Over "+ln)+' <i>· main line</i>':(ln%1?k+"+ shots":"Over "+ln),{price:a.price,book:a.book,bk:a.bk,all:a.all},row.name+" "+(ln%1?k+"+ shots":"over "+ln),[row.p,"o",ln],pa*payout(a.price)-1,'fair '+fairOdds(pa))});
    odds=ot.length?'<h4>'+(row.info.m.g?"Odds":"Tonight\'s odds")+' · '+fmtD(S.day)+' '+(row.home?"vs ":"at ")+row.opp+(row.info.m.g?"":' · '+esc(row.info.m.t||""))+(o&&o.at?' <span>fetched '+esc(String(o.at).replace("T"," "))+' ET · click a price to add it to My bets</span>':'')+'</h4><div class="pm-tiles pm-odds">'+ot.join("")+'</div>':'<h4>Tonight\'s odds</h4><p class="pm-next"><span class="o">No prices are stored for him on '+fmtD(S.day)+'.</span></p>';
    function oneRow(cs){return '<table><thead><tr>'+cs.map(function(c){return '<th'+(c.num?' class="n"':'')+'>'+c.l+'</th>'}).join("")+'</tr></thead><tbody><tr>'+cs.map(function(c){return '<td'+(c.num?' class="n"':'')+'>'+(c.f?c.f(row):esc(c.v(row)))+'</td>'}).join("")+'</tr></tbody></table>'}
    gtbl='<h4>Goalscorer</h4><div class="tw pm-shots">'+oneRow(slateCols().slice(3))+'</div>';
    var sc=shotCols({}).slice(3);
    stbl=!hh&&row.xs==null?'':'<h4>Shots on goal</h4><div class="tw pm-shots"><table><thead><tr>'+sc.map(function(c){return '<th'+(c.num?' class="n"':'')+'>'+c.l+'</th>'}).join("")+'</tr></thead><tbody><tr>'+sc.map(function(c){return '<td'+(c.num?' class="n"':'')+'>'+(c.f?c.f(row):esc(c.v(row)))+'</td>'}).join("")+'</tr></tbody></table></div>'}
  var next="";if(row){var h=row.sh,ch=[1,2,3,4,5].map(function(k){var q=nbOver(row.xs,k-.5);return '<b>'+k+'+</b> '+Math.round(q*100)+'% <span class="o">('+fairOdds(q)+')</span>'}).join(" · ");
    next='<h4>'+(row.info.m.g?"Game":"Next game")+' · '+fmtD(S.day)+' '+(row.home?"vs ":"at ")+row.opp+(row.info.m.g?"":' · '+esc(row.info.m.t||""))+'</h4>'+
      '<p class="pm-next">Chance to score <b>'+p1(row.pr)+'</b> <span class="o">(fair '+fairOdds(row.pr)+')</span>'+(row.px?', best price <b>'+fmtP(row.px.price)+'</b> at '+esc(row.px.book)+', edge '+pill(row.ev):'')+'. '+
      'Projected <b>'+f2(row.xs)+'</b> shots on goal in <b>'+mmss(b.tev+b.tpp)+'</b> of ice time'+(h?', against a line of <b>'+f1(h.line)+'</b>':'')+'. Shot chances: '+ch+'.</p>'}
  else next='<h4>Next game</h4><p class="pm-next"><span class="o">He is not on the slate for '+fmtD(S.day)+'. Pick a day he plays to see his chances.</span></p>';
  var rows=win.slice().reverse();
  var tbl='<div class="tw pm-log"><table><thead><tr><th>Date</th><th>Opp</th><th>Result</th><th class="n">Model</th><th class="n">Shots</th><th class="n">Projected</th><th class="n">Attempts</th><th class="n">xG</th><th class="n">Ice time</th><th class="n">PP time</th><th>Goalie faced</th></tr></thead><tbody>'+
    rows.map(function(e){var r=e.r,g=e.g,o=opp(g,e.t),gk=g.g[o].length?g.g[o][0][0]:null,pre=IX.PRE[g.id][p];return '<tr><td>'+fmtD(g.d)+", "+g.d.slice(0,4)+(g.po?' <span class="tag">PO</span>':'')+'</td><td><span class="o">'+(g.h===e.t?"vs ":"@ ")+'</span>'+tmL(o)+'</td><td>'+(r[1]?'<span class="res m">'+(r[1]>1?r[1]+" GOALS":"GOAL")+(r[8]?" · PP":"")+(r[9]?" · EN":"")+'</span>':'<span class="res x">–</span>')+'</td><td class="n">'+p1(1-Math.exp(-pre[0]))+'</td><td class="n"><b>'+r[2]+'</b></td><td class="n"><span class="o">'+(pre[10]!=null?f2(pre[10]):"–")+'</span></td><td class="n">'+r[3]+'</td><td class="n">'+f2((r[4]+r[5])/1000)+'</td><td class="n">'+mmss(r[6])+'</td><td class="n">'+mmss(r[7])+'</td><td>'+(gk?nm(gk):"–")+'</td></tr>'}).join("")+
    (rows.length?'':'<tr><td colspan="11" class="empty">No games in this season.</td></tr>')+'</tbody></table></div>';
  var base="https://assets.nhle.com/",y=ys[ys.length-1]||new Date().getFullYear(),ini=pname(p).split(/\s+/).map(function(w){return w.charAt(0)}).slice(0,2).join("");
  var seasons=ys.filter(function(yy){return cnt[yy]}).reverse().map(function(yy){return[yy,yy+"-"+String(yy+1).slice(2)]});if(seasons.length>1)seasons.push(["all","All"]);
  return '<div class="pm" role="dialog" aria-modal="true" aria-label="'+nm(p)+'" style="--tc:'+(TCOL[t]||"#2b6b99")+';--tc2:'+(TCOL2[t]||TCOL[t]||"#2b6b99")+'">'+
    '<div class="pm-head"><img class="pm-wm" alt="" src="'+base+'logos/nhl/svg/'+t+'_dark.svg" onerror="this.remove()">'+
      '<div class="pm-mug"><span aria-hidden="true">'+esc(ini)+'</span><img alt="" src="'+base+'mugs/nhl/'+y+(y+1)+'/'+t+'/'+p+'.png" data-alt="'+base+'mugs/nhl/latest/'+p+'.png" onload="this.parentNode.classList.add(\'has\')" onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.dataset.alt=\'\'}else this.remove()"></div>'+
      '<div class="pm-id"><h2>'+nm(p)+'</h2><div class="pm-sub">'+tmL(t)+' <span>· '+((D.num||{})[p]!=null?'<b class="pm-num">#'+D.num[p]+'</b> · ':'')+esc(ppos(p))+' · '+slab+'</span></div></div>'+
      '<button class="pm-x" id="pmClose" aria-label="Close">×</button></div>'+
    '<div class="pm-body">'+(seasons.length>1?'<div class="pm-seas"><span class="seg">'+seasons.map(function(o){return '<button data-pms="'+o[0]+'" aria-pressed="'+(String(o[0])===String(sel))+'">'+o[1]+'</button>'}).join("")+'</span></div>':'')+
      tiles+(row?'':next)+odds+(function(){var mb=S.bets.filter(function(b){if(!(b.p===p||(b.legs&&b.legs.some(function(l){return l.p===p}))))return false;var g=betGrade(b);return g.st==="open"||g.st==="live"}).sort(function(x,y){return x.d.localeCompare(y.d)||x.at-y.at});return mb.length?'<h4>Your open bets <span>'+mb.length+' open or live, from My bets</span></h4><div class="pm-bets">'+mb.map(function(b){return (b.d!==S.day?'<div class="o pmbd">'+fmtD(b.d)+'</div>':'')+betLine(b,null,b.legs?0:1)}).join('')+'</div>':''})()+gtbl+stbl+(function(){var lg=dayLog(S.day,p);return lg.length?'<h4>Changes on '+fmtD(S.day)+' <span>'+lg.length+' between refreshes, newest first</span></h4><div class="pm-chg">'+lg.slice().reverse().map(logLine).join("")+'</div>':''})()+'<h4>Game log</h4>'+tbl+
      '<button class="more pm-more" id="pmWork" aria-expanded="'+(S.pmW?"true":"false")+'">'+(S.pmW?"Hide how his number is built":"How his number is built")+'</button>'+
      '<div class="pm-work"'+(S.pmW?"":" hidden")+'>'+work+'</div></div></div>';
}
var PM={p:null,el:null};
function openPlayer(p){if(!IX.P[p])return;PM.p=p;if(document.body.classList)document.body.classList.add("pm-open");var el=PM.el||(PM.el=document.body.appendChild(Object.assign(document.createElement("div"),{id:"pmRoot",className:"pm-back"})));
  el.innerHTML=playerModal(p);el.style.display="flex";document.body.style.overflow="hidden";var x=document.getElementById("pmClose");if(x)x.focus()}
function closePlayer(){if(PM.el){PM.el.style.display="none";PM.el.innerHTML=""}PM.p=null;S.pmS=null;S.pmW=0;document.body.style.overflow="";if(document.body.classList)document.body.classList.remove("pm-open")}

/* ================= Leaders ================= */
function vLeaders(){
  var rows=playerAgg().filter(function(x){return x.pos!=="G"&&x.gp>=S.ldMin&&(!S.ldTeam||x.team===S.ldTeam)&&(S.ldPos==="all"||(S.ldPos==="D")===(x.pos==="D"))});
  var ts=teams();
  var cols=[
    {k:"team",l:"Team",v:function(r){return r.team},f:function(r){return tmL(r.team)}},
    {k:"name",l:"Player",v:function(r){return r.name},f:function(r){return '<span class="o lposi">'+esc(r.pos)+'</span> <b>'+esc(r.name)+'</b>'}},
    {k:"gp",l:"GP",num:1,v:function(r){return r.gp}},
    {k:"g",l:"Goals",num:1,v:function(r){return r.g}},
    {k:"sc",l:"Scored in",num:1,v:function(r){return r.sc/r.gp},f:function(r){return pct(r.sc,r.gp)}},
    {k:"pred",l:"Model said",num:1,v:function(r){return r.pred/r.gp},f:function(r){return pct(r.pred,r.gp)}},
    {k:"xg",l:"xG",num:1,v:function(r){return r.xg},f:function(r){return f1(r.xg)}},
    {k:"gx",l:"Goals − xG",num:1,v:function(r){return r.g-r.eng-r.xg*IX.L[r.pos==="D"?"D":"F"].fin},f:function(r){var v=r.g-r.eng-r.xg*IX.L[r.pos==="D"?"D":"F"].fin;return '<span class="tag '+(v>0?"w":"l")+'">'+(v>0?"+":"")+f1(v)+'</span>'}},
    {k:"x60",l:"xG / 60",num:1,v:function(r){return r.xg/r.toi},f:function(r){return f2(r.xg/r.toi*3600)}},
    {k:"sog",l:"Shots / gm",num:1,v:function(r){return r.sog/r.gp},f:function(r){return f1(r.sog/r.gp)}},
    {k:"hd",l:"High-danger / gm",num:1,v:function(r){return r.hd/r.gp},f:function(r){return f2(r.hd/r.gp)}},
    {k:"sh",l:"Shooting",num:1,v:function(r){return r.sog?r.g/r.sog:0},f:function(r){return pct(r.g,r.sog)}},
    {k:"toi",l:"Ice time",num:1,v:function(r){return r.toi/r.gp},f:function(r){return mmss(r.toi/r.gp)}},
    {k:"pp",l:"PP time",num:1,v:function(r){return r.pp/r.gp},f:function(r){return mmss(r.pp/r.gp)}},
    {k:"ppg",l:"PP goals",num:1,v:function(r){return r.ppg}},
    {k:"a1",l:"Primary assists",num:1,v:function(r){return r.a1}}];
  view.innerHTML='<section class="panel"><div class="phead"><h2>Leaders</h2><div class="pickers"><label class="f">Team <select id="ldTeam"><option value="">All</option>'+ts.map(function(t){return '<option'+(t===S.ldTeam?" selected":"")+'>'+t+'</option>'}).join("")+'</select></label>'+
    '<label class="f">Skaters '+seg("seg-ldpos",[["all","All"],["F","Forwards"],["D","Defense"]],S.ldPos)+'</label>'+
    '<label class="f">Minimum games <select id="ldMin">'+[1,3,5,10,20,40].map(function(n){return '<option'+(n===S.ldMin?" selected":"")+'>'+n+'</option>'}).join("")+'</select></label></div></div>'+
    '<p class="note">Totals over the Season, Games and Window switches above; the window is each player\'s own last games. <b>Goals − xG</b> compares his goals at a tended net with what his shots were worth at league-average finishing: a big plus is a hot stick that the model only partly believes, a big minus is a player getting chances without the goals. <b>Model said</b> is the average chance the model gave him before each of those games, to set beside how often he scored. Top 60 by the sorted column.</p>'+
    table("lead",cols,rows,{k:"g",dir:-1},{limit:60,row:function(r){return ' class="pick" data-player="'+r.p+'"'}})+'</section>';
}

/* ================= Teams & goalies ================= */
function vTeams(){
  var ta=teamAgg(),ga=goalieAgg().filter(function(x){return x.xga>=5});
  var tc=[
    {k:"t",l:"Team",v:function(r){return r.t},f:function(r){return tmL(r.t)}},
    {k:"gp",l:"GP",num:1,v:function(r){return r.gp}},
    {k:"gf",l:"Goals for",num:1,v:function(r){return r.gf/r.gp},f:function(r){return f2(r.gf/r.gp)}},
    {k:"xgf",l:"xG for",num:1,v:function(r){return r.xgf/r.gp},f:function(r){return f2(r.xgf/r.gp)}},
    {k:"ga",l:"Goals against",num:1,v:function(r){return r.ga/r.gp},f:function(r){return f2(r.ga/r.gp)}},
    {k:"xga",l:"xG against",num:1,v:function(r){return r.xga/r.gp},f:function(r){return f2(r.xga/r.gp)}},
    {k:"sa",l:"Shots against",num:1,v:function(r){return r.sa/r.gp},f:function(r){return f1(r.sa/r.gp)}},
    {k:"def",l:"Defense factor now",num:1,v:function(r){return defF(r.t)},f:function(r){var v=defF(r.t);return '<span class="tag '+(v>1?"w":"l")+'">'+f2(v)+'×</span>'}},
    {k:"ppa",l:"Shorthanded / gm",num:1,v:function(r){return r.ppa/r.gp},f:function(r){return mmss(r.ppa/r.gp)}},
    {k:"ppga",l:"PP goals against",num:1,v:function(r){return r.ppga/r.gp},f:function(r){return f2(r.ppga/r.gp)}},
    {k:"ppf",l:"PP time / gm",num:1,v:function(r){return r.ppf/r.gp},f:function(r){return mmss(r.ppf/r.gp)}},
    {k:"ppg",l:"PP goals",num:1,v:function(r){return r.ppg/r.gp},f:function(r){return f2(r.ppg/r.gp)}},
    {k:"ena",l:"Empty-netters against",num:1,v:function(r){return r.ena}}];
  var gc=[
    {k:"team",l:"Team",v:function(r){return r.team},f:function(r){return tmL(r.team)}},
    {k:"name",l:"Goalie",v:function(r){return r.name},f:function(r){return '<b>'+esc(r.name)+'</b>'}},
    {k:"gp",l:"GP",num:1,v:function(r){return r.gp}},{k:"st",l:"Starts",num:1,v:function(r){return r.st}},
    {k:"sv",l:"Save %",num:1,v:function(r){return r.sa?1-r.ga/r.sa:0},f:function(r){return r.sa?(1-r.ga/r.sa).toFixed(3).slice(1):"–"}},
    {k:"ga",l:"Goals against",num:1,v:function(r){return r.ga}},
    {k:"xga",l:"xG against",num:1,v:function(r){return r.xga},f:function(r){return f1(r.xga)}},
    {k:"gsax",l:"Goals saved above expected",num:1,v:function(r){return r.xga*IX.L.gk-r.ga},f:function(r){var v=r.xga*IX.L.gk-r.ga;return '<span class="tag '+(v>0?"l":"w")+'">'+(v>0?"+":"")+f1(v)+'</span>'}},
    {k:"f",l:"Goalie factor now",num:1,v:function(r){return gkF(r.p)},f:function(r){var v=gkF(r.p);return '<span class="tag '+(v>1?"w":"l")+'">'+f2(v)+'×</span>'}}];
  view.innerHTML='<section class="panel"><div class="phead"><h2>Team defense and offense</h2></div>'+
    '<p class="note">Per game, over the switches above. <b>Defense factor now</b> is what the model multiplies an opposing skater by today: above 1.00 (green) is a softer matchup for scorers. It always uses every game to date with recent ones weighted most, whatever the switches say. Expected goals leave out shots at an empty net.</p>'+table("teams",tc,ta,{k:"xga",dir:-1})+'</section>'+
    '<section class="panel"><div class="phead"><h2>Goalies</h2></div>'+
    '<p class="note">Goals saved above expected sets the goals a goalie allowed against what the shots he faced were worth, after scaling expected goals to the league\'s actual scoring. Green marks goalies who are good news for shooters. <b>Goalie factor now</b> is the multiplier the model applies to skaters facing him; it mixes in 60 expected goals of an average goalie, so a few bad nights do not move it far.</p>'+table("goalies",gc,ga,{k:"gsax",dir:1})+'</section>';
}

