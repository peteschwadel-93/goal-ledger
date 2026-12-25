function pois(k,mu){var p=Math.exp(-mu);for(var i=1;i<=k;i++)p*=mu/i;return p}
function overShare(mu,line){var o=0,u=0,p;for(var k=0;k<=25;k++){p=pois(k,mu);if(k>line)o+=p;else if(k<line)u+=p}return o/(o+u)}
function homeWin(lh,la){var w=0,t=0;for(var i=0;i<=14;i++){var pi=pois(i,lh);for(var j=0;j<=14;j++){var q=pi*pois(j,la);if(i>j)w+=q;else if(i===j)t+=q}}return w+t/2}
function bis(f,lo,hi){for(var i=0;i<40;i++){var mid=(lo+hi)/2;if(f(mid)>0)hi=mid;else lo=mid}return (lo+hi)/2}
function marketTotals(ln){ // {a,h}: goals each side is priced to score by skaters (the shootout winner's bonus goal is taken out)
  if(!ln||!ln.tot)return null;var ck=ln.tot[0]+"|"+ln.tot[1]+"|"+ln.wp;if(ln._mt&&ln._mt.k===ck)return ln._mt.v; // worked out once per set of lines, not on every render
  var v=mtCalc(ln);try{Object.defineProperty(ln,"_mt",{value:{k:ck,v:v},writable:true})}catch(_){}return v}
function mtCalc(ln){
  var mu=bis(function(m){return overShare(m,ln.tot[0])-ln.tot[1]},2,11)-.08,wp=ln.wp==null?.5:ln.wp;
  var s=bis(function(x){return homeWin((mu+x)/2,(mu-x)/2)-wp},-3,3);
  return{h:(mu+s)/2,a:(mu-s)/2,mu:mu}}
/* ---- availability ---- */
function injOf(t,name){var l=(D.inj||{})[t]||[],k=normName(name);for(var i=0;i<l.length;i++)if(normName(l[i].f)===k)return l[i];return null}
function isOut(it){return !!it&&/out|reserve|suspen|ir/i.test(it.st)&&!/day/i.test(it.st)}
function gameKey(m){return m.d+"|"+m.a+"|"+m.h}
function oddsOf(m){var o=(D.odds||{})[gameKey(m)];if(!o)return null;
  if(o.ln&&o.lat){var ts=m.ts||(m.g&&m.g.ts);if(ts&&o.lat>=etWall(ts)){ // moneyline and total saved after puck drop are in-game lines (a team up 3-0 priced at 9.5 goals), so they are set aside
    if(!o._pre){var c={};Object.keys(o).forEach(function(k){if(k!=="ln")c[k]=o[k]});try{Object.defineProperty(o,"_pre",{value:c})}catch(_){return c}}return o._pre}}
  return o}
function etWall(iso){try{return new Intl.DateTimeFormat("sv-SE",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(iso)).replace(" ","T")}catch(_){return "9999"}} // "2026-11-19T19:00", the form the odds store uses for its times
function priceOf(o,name,day,pid){var man=S.px[day+"|"+pid];if(man)return{price:man,book:"your price",n:0,manual:1};
  if(!o||!o.p)return null;var k=normName(name);
  var i=nameIx(o.p)[k];if(i!=null){var x=o.p[i],q=x[5];
    if(S.book&&!S.bookOff){ // one book only: his price there, or nothing if that book has not posted him
      if(!q||q[S.book]==null)return null;
      return{price:q[S.book],book:S.book,n:x[3],mid:x[4],best:x[1],bestBook:x[2],one:1,all:q}}
    return{price:x[1],book:x[2],n:x[3],mid:x[4],all:q}}
  return null}
function booksOn(day){ // every book that has posted a price on this day's games
  var b={};matchups(day).forEach(function(m){var o=oddsOf(m);((o&&o.p)||[]).forEach(function(x){Object.keys(x[5]||{}).forEach(function(k){b[k]=(b[k]||0)+1})})});
  return Object.keys(b).sort(function(x,y){return b[y]-b[x]})}
function bookPicker(day){var l=booksOn(day);if(S.book&&l.indexOf(S.book)<0)l.push(S.book);
  if(!l.length)return '<label class="f">Book <select id="selBook" disabled title="This day\'s prices were stored before per-book prices were kept, so only the best price is known."><option>Best of all books</option></select><span class="o" style="text-transform:none;letter-spacing:0">single-book prices arrive with the next price fetch</span></label>';
  return '<label class="f">Book <select id="selBook"><option value="">Best of all books</option>'+l.map(function(b){return '<option value="'+esc(b)+'"'+(b===S.book?" selected":"")+'>'+esc(b)+'</option>'}).join("")+'</select></label>'}
function onRoster(t,p){var r=(D.rost||{})[t];return !r||r.indexOf(p)>=0}
function goaliesOf(t){ // the team's goalies now: on its roster if that is known, otherwise whoever played or dressed in its last five games this season
  var T=IX.T[t];if(!T||!T.games.length)return[];var c={},cur=T.games[T.games.length-1].s,known=!!(D.rost||{})[t];
  function row(p){return c[p]=c[p]||{p:p,st:0,gp:0,last:null}}
  if(known)D.rost[t].forEach(function(p){if(ppos(p)==="G")row(p)});
  if(!Object.keys(c).length)T.games.slice(-5).forEach(function(g){if(g.s!==cur)return;g.g[t].forEach(function(k){row(k[0])});((g.bk||{})[t]||[]).forEach(function(p){row(p)})});
  T.games.slice(-15).forEach(function(g){g.g[t].forEach(function(k){var x=c[k[0]];if(!x)return;x.gp++;if(k[4]){x.st++;x.last=g.d}})});
  return Object.keys(c).map(function(k){return c[k]}).filter(function(x){return !isOut(injOf(t,pname(x.p)))}).sort(function(a,b){return b.st-a.st||b.gp-a.gp})}
function stOf(p){return IX.P[p]||(IX.P[p]={a:[0,0,0,0,0,0,0,0],t:[0,0,0],team:null,last:null,log:[]})}
function dfGoalie(t,day,l){ // Daily Faceoff's starter for today, matched to a known goalie
  var d=D.dfg;if(!d||d.d!==day||!d.t[t])return null;var k=normName(d.t[t][0]),hit=null;
  l.forEach(function(x){if(normName(pname(x.p))===k)hit=x.p});
  if(!hit)(IX.names[k]||[]).forEach(function(p){if(ppos(p)==="G")hit=p});
  return hit?{p:hit,s:d.t[t][1]}:null}
function projGoalie(t,day,key,m){ // who starts: the NHL's own record once the puck drops, then your pick, then Daily Faceoff, then the usual starter (or his backup on a back-to-back)
  var l=goaliesOf(t),lu=m&&m.lu&&m.lu[t];
  if(lu&&lu.g.length){var by={};l.forEach(function(x){by[x.p]=x});l=lu.g.map(function(p){return by[p]||{p:p,st:0,gp:0,last:null}}).sort(function(a,b){return b.st-a.st})}
  if(lu&&lu.st)return{p:lu.st,list:[],src:"STARTED"};
  var ov=S.goalie[key+"|"+t];if(ov&&l.some(function(x){return x.p===ov}))return{p:ov,set:1,list:l};
  var df=dfGoalie(t,day,l);
  if(df&&/confirm|likely|expected/i.test(df.s)){if(!l.some(function(x){return x.p===df.p}))l=l.concat([{p:df.p,st:0,gp:0,last:null}]);return{p:df.p,list:l,src:df.s.toUpperCase()+" · DAILY FACEOFF"}}
  if(!l.length)return{p:null,list:l};
  var pick=l[0];if(l.length>1&&pick.last&&days(pick.last,day)===1)pick=l[1];
  return{p:pick.p,list:l,rest:pick!==l[0]}}
function projSkaters(t,day,m){ // the posted lineup when there is one; otherwise who is expected to dress: the last lineup less anyone listed out or off the roster, each gap filled by the busiest regular at that position
  if(m&&m.lu&&m.lu[t])return m.lu[t].sk.map(function(p){stOf(p);return{p:p,inj:null,conf:1}});
  var T=IX.T[t];if(!T||!T.games.length)return[];var last=T.games[T.games.length-1],gs=T.games.slice(-6).filter(function(g){return g.s===last.s}),seen={},out=[],gap={F:0,D:0},cand=[];
  function ok(p){return IX.P[p].team===t&&onRoster(t,p)&&!isOut(injOf(t,pname(p)))}
  last.p[t].forEach(function(r){seen[r[0]]=1;if(ok(r[0]))out.push({p:r[0],inj:injOf(t,pname(r[0]))});else gap[isD(r[0])?"D":"F"]++});
  gs.slice(0,-1).reverse().forEach(function(g){g.p[t].forEach(function(r){if(seen[r[0]])return;seen[r[0]]=1;var st=IX.P[r[0]];
    if(ok(r[0]))cand.push({p:r[0],inj:injOf(t,pname(r[0])),back:1,v:(st.t[0]+st.t[1])/st.t[2]})})});
  ((D.rost||{})[t]||[]).forEach(function(p){var st=IX.P[p];if(seen[p]||!st||ppos(p)==="G"||isOut(injOf(t,pname(p))))return;seen[p]=1; // on the roster, yet to play for this team this season
    cand.push({p:p,inj:injOf(t,pname(p)),back:1,v:(st.t[0]+st.t[1])/st.t[2]})});
  cand.sort(function(a,b){return b.v-a.v}).forEach(function(c){var k=isD(c.p)?"D":"F";if(gap[k]>0){gap[k]--;out.push(c)}});
  return out}
function ppUnits(list){ // rank a lineup by recent power-play minutes: first five are PP1, next five PP2
  var r=list.map(function(e){return{p:e.p,v:e.b.tpp}}).sort(function(a,b){return b.v-a.v}),u={};
  r.forEach(function(x,i){u[x.p]=x.v<20?0:i<5?1:i<10?2:0});return u}

/* ---- one day's slate: every skater expected (or known) to have dressed, with the model's reading ---- */
function matchups(day){
  var played=D.games.filter(function(g){return g.d===day}).map(function(g){return{d:g.d,h:g.h,a:g.a,g:g}});
  var ms=played.concat((D.sched||[]).filter(function(x){return x.d===day&&!played.some(function(p){return p.h===x.h&&p.a===x.a})}));
  ms.sort(function(x,y){return String(x.ts||"").localeCompare(String(y.ts||""))||x.h.localeCompare(y.h)});return ms}
function dayLog(day,p){var L=(D.locks||{})[day];return (L&&L.log&&L.log[p])||[]} // what changed for him between refreshes today, oldest first
function logLine(e){var mv=[];if(e.c&&Math.abs(e.c[1]-e.c[0])>=.0005)mv.push('<span class="lgm '+(e.c[1]>e.c[0]?"up":"dn")+'">chance '+p1(e.c[0])+' → '+p1(e.c[1])+'</span>');if(e.x&&Math.abs(e.x[1]-e.x[0])>=.01)mv.push('<span class="lgm '+(e.x[1]>e.x[0]?"up":"dn")+'">xSOG '+f2(e.x[0])+' → '+f2(e.x[1])+'</span>');
  if(e.se&&Math.abs(e.se[1]-e.se[0])>=.005)mv.push('<span class="lgm '+(e.se[1]>e.se[0]?"up":"dn")+'">shots edge '+(e.se[0]>0?"+":"")+Math.round(e.se[0]*100)+'% → '+(e.se[1]>0?"+":"")+Math.round(e.se[1]*100)+'%</span>');
  return '<div class="lgr"><span class="o">'+esc(fmtClock(e.at).replace(" ET",""))+'</span><span>'+e.ch.map(function(c){return '<span class="lgc"><b>'+esc(c[0])+'</b> '+(c[1]?esc(c[1])+' → ':'')+esc(c[2])+'</span>'}).join("")+'</span><span>'+mv.join("")+'</span></div>'}
