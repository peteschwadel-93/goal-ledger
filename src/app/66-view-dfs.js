function saveDfs(){try{var c={};Object.keys(DFS).forEach(function(k){c[k]=DFS[k]});localStorage.setItem("golDfs",JSON.stringify(c))}catch(_){}}
function csvRows(txt){var out=[],row=[],f="",q=false;for(var i=0;i<txt.length;i++){var c=txt[i];
  if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true;else if(c===","){row.push(f);f=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&txt[i+1]==="\n")i++;row.push(f);f="";if(row.length>1||row[0])out.push(row);row=[]}else f+=c}
  if(f||row.length){row.push(f);out.push(row)}return out}
function fdImport(inp){var fl=inp.files&&inp.files[0];if(!fl)return;var rd=new FileReader();rd.onload=function(){try{
    var R=csvRows(String(rd.result)),hd=R[0].map(function(h){return h.trim()}),ix=function(n){return hd.indexOf(n)},need=["Id","Position","Salary","Team"];
    if(need.some(function(n){return ix(n)<0}))throw 0;
    var list=R.slice(1).filter(function(r){return r[ix("Id")]}).map(function(r){var g=function(n){return ix(n)>=0?String(r[ix(n)]||"").trim():""};
      return{id:g("Id"),fppg:+g("FPPG")||0,pos:g("Position"),fn:g("First Name"),ln:g("Last Name"),nick:g("Nickname"),sal:+g("Salary")||0,team:eab(g("Team")),opp:eab(g("Opponent")),game:g("Game"),inj:g("Injury Indicator"),rp:g("Roster Position")}});
    FDSAL={at:new Date().toISOString(),day:S.day,file:fl.name,list:list,util:list.some(function(x){return /UTIL/i.test(x.rp)})};
    try{localStorage.setItem("golFDsal",JSON.stringify(FDSAL))}catch(_){}DFSOUT=null;toast(list.length+" FanDuel players loaded");render()}catch(_){toast("That file is not a FanDuel player list (it needs Id, Position, Salary and Team columns)")}};rd.readAsText(fl)}
function dfsPool(day){ // every skater and goalie with a projection, joined to the FanDuel list when one is loaded
  var rows=slate(day),TG={},SA={},byT={},out=[];rows.forEach(function(r){TG[r.t]=(TG[r.t]||0)+r.lam;SA[r.t]=(SA[r.t]||0)+(r.xs||0);(byT[r.t]=byT[r.t]||[]).push(r)});
  rows.forEach(function(r){if(r.xs==null)return;var st=IX.P[r.p];if(!st)return;var fr=fanRates(st,isD(r.p)),f=fanSkater(r.lam,TG[r.t]||0,r.xs,(r.b&&r.b.tev)||0,fr);
    out.push({p:r.p,name:r.name,t:r.t,opp:r.opp,home:r.home,pos:r.pos,g:0,fp:f[0],sd:f[1],G:f[2],A:f[3],S:f[4],B:f[5],unit:r.unit,mates:(st.mates||[]).slice(),r:r})});
  var seen={};rows.forEach(function(r){var m=r.info.m,k=r.info.key+"|"+r.t;if(seen[k])return;seen[k]=1;var op=r.opp,gk=r.info.side[op]&&r.info.side[op].gk;if(!gk||!gk.p)return; // his goalie is the one the other side shoots at
    var o=r.info.o,wp=o&&o.ln&&o.ln.wp!=null?(r.t===m.h?o.ln.wp:1-o.ln.wp):poisWin(TG[r.t]||0,TG[op]||0),f=fanGoalie(wp,TG[op]||0,SA[op]||0);
    out.push({p:gk.p,name:pname(gk.p),t:r.t,opp:op,home:r.t===m.h,pos:"G",g:1,fp:f[0],sd:f[1],W:f[2],GA:f[3],SV:f[4],src:gk.src||"",r:null})});
  if(FDSAL&&FDSAL.list){var ix={},grp=function(x){return x.g?"G":isD(x.p)?"D":"F"},fg=function(f){return f.pos==="G"?"G":/^D/.test(f.pos)?"D":"F"};out.forEach(function(x){ix[x.t+"|"+grp(x)+"|"+normName(x.name)]=x;var l=normName(String(x.name).trim().split(/\s+/).pop());var k2=x.t+"|"+grp(x)+"|~"+l;ix[k2]=ix[k2]?"dup":x}); // matched on team, position group and name, so two players with one name stay apart
    out.forEach(function(x){x.fd=null});var miss=[];
    FDSAL.list.forEach(function(f){var G=f.team+"|"+fg(f)+"|",full=normName(f.fn+" "+f.ln),nick=normName(f.nick||""),x=ix[G+full]||(nick&&ix[G+nick]);if(!x){var y=ix[G+"~"+normName(String(f.ln).trim().split(/\s+/).pop())];if(y&&y!=="dup")x=y}
      if(x&&((f.pos==="G")===!!x.g))x.fd=f;else miss.push(f)});
    out.miss=miss;dfsOwn(out,day)}
  return out}
/* ---- Estimated ownership: an educated guess at how much of the field picks each player, from what the field sorts by: FanDuel's own
   points-per-game (printed beside every name), value per $1,000, the team's expected goals, a top power-play spot and price. Each group's
   shares add up to what a lineup holds (goalie 100%, defensemen about 230%, forwards about 570%). Pasted real numbers replace the guess. ---- */
var OWN={tau:{G:.6,D:1.2,F:2.3},tot:{G:1,D:2.3,F:5.7},cap:.6}; // spread: forwards are spread widest, goalies most concentrated, as on a typical main slate
function dfsOwn(pool,day){var L=pool.filter(function(x){return x.fd&&x.fd.sal>0}),TG={};pool.forEach(function(x){if(!x.g&&x.r)TG[x.t]=(TG[x.t]||0)+x.r.lam});
  function z(a,f){var v=a.map(f),m=v.reduce(function(s,q){return s+q},0)/Math.max(1,v.length),sd=Math.sqrt(v.reduce(function(s,q){return s+(q-m)*(q-m)},0)/Math.max(1,v.length))||1;return function(x){return (f(x)-m)/sd}}
  ["G","D","F"].forEach(function(k){var grp=L.filter(function(x){return (x.g?"G":isD(x.p)?"D":"F")===k});if(!grp.length)return;
    var zf=z(grp,function(x){return x.fd.fppg||x.fp}),zv=z(grp,function(x){return (x.fd.fppg||x.fp)/x.fd.sal*1000}),zp=z(grp,function(x){return x.fp/x.fd.sal*1000}),zt=z(grp,function(x){return x.g?(x.W||0):(TG[x.t]||0)}),zs=z(grp,function(x){return x.fd.sal});
    var u=grp.map(function(x){var bad=/^(O|IR|NA|D)$/i.test(x.fd.inj||"")||!(x.fp>0);return bad?-9:.55*zf(x)+.7*zv(x)+.35*zp(x)+.4*zt(x)+(x.unit===1?.35:0)+.15*zs(x)}),mx=Math.max.apply(null,u);
    var e=u.map(function(q){return Math.exp((q-mx)/OWN.tau[k])}),own=e.map(function(){return 0}),left=OWN.tot[k],free=e.map(function(){return 1});
    for(var it=0;it<6&&left>1e-6;it++){var den=0;e.forEach(function(v,i){if(free[i])den+=v});if(!den)break;var spill=0;e.forEach(function(v,i){if(!free[i])return;var a=own[i]+left*v/den;if(a>=OWN.cap){spill+=a-OWN.cap;a=OWN.cap;free[i]=0}own[i]=a});left=spill} // shares over the cap spill to the rest
    grp.forEach(function(x,i){x.own=own[i];x.ownSrc="est"})});
  var ov=(DFS.ownOv||{})[day]||{};pool.forEach(function(x){var k=normName(x.name);if(ov[k]!=null){x.own=ov[k]/100;x.ownSrc="real"}})}
function ownImport(txt,day){var m={},n=0;String(txt||"").split(/\r?\n/).forEach(function(l){var mm=/^\s*"?([^",\t]+?)"?\s*[,\t]\s*"?(\d+(?:\.\d+)?)\s*%?"?\s*$/.exec(l);if(mm){m[normName(mm[1])]=+mm[2];n++}});
  DFS.ownOv=DFS.ownOv||{};if(n)DFS.ownOv[day]=m;else delete DFS.ownOv[day];saveDfs();toast(n?n+" ownership numbers in for "+fmtD(day):"Ownership numbers cleared");render()}
function dfsStacks(pool){ // stack candidates: each forward line and each team's top power-play unit, three players with salaries
  var by={},out=[],seen={};pool.forEach(function(x){if(x.fd&&!x.g)by[x.p]=x});
  pool.forEach(function(x){if(!by[x.p]||isD(x.p)||x.mates.length<2)return;var tr=[x.p].concat(x.mates.slice(0,2));if(tr.some(function(q){return !by[q]}))return;var k=tr.slice().sort().join(",");if(seen[k])return;seen[k]=1;out.push({k:"line",t:x.t,ps:tr})});
  var pp={};pool.forEach(function(x){if(by[x.p]&&x.unit===1)(pp[x.t]=pp[x.t]||[]).push(x)});
  Object.keys(pp).forEach(function(t){var l=pp[t].sort(function(a,b){return b.fp-a.fp}).slice(0,3);if(l.length===3){var k=l.map(function(x){return x.p}).sort().join(",");if(!seen[k]){seen[k]=1;out.push({k:"pp",t:t,ps:l.map(function(x){return x.p})})}}});
  return out}
function gauss(){var u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function dfsBuild(day){ // the lineups
  if(typeof solver==="undefined"){toast("The lineup solver did not load");return}
  var pool=dfsPool(day).filter(function(x){return x.fd&&x.fd.sal>0&&!DFS.ban[x.p]&&!/^(O|IR|NA)$/i.test(x.fd.inj||"")&&(x.fp>0)}),stacks=dfsStacks(pool).filter(function(s){return DFS.stack==="any"||s.k===DFS.stack}),by={};
  pool.forEach(function(x){by[x.p]=x});var util=FDSAL.util,n=Math.max(1,Math.min(50,+DFS.n||10)),cap=Math.max(1,Math.ceil(n*DFS.exp)),use={},stUse={},lineups=[],keys={};
  for(var it=0;lineups.length<n&&it<n*4;it++){
    var zt={},zl={};pool.forEach(function(x){if(zt[x.t]==null)zt[x.t]=gauss();var lk=x.mates&&x.mates.length?[x.p].concat(x.mates).sort().join(","):x.p;if(zl[lk]==null)zl[lk]=gauss();
      x.v=(x.fp+(DFS.obj==="ceil"?.5*x.sd:0))*(1-(+DFS.lev||0)*(x.own||0))+(it?DFS.rand:0)*x.sd*(.35*zt[x.t]+.35*zl[lk]+.6*gauss())}); // the first lineup has no randomness: the plain best lineup for the aim // leverage: a heavily owned player is worth a little less to a tournament lineup
    var st=null;if(DFS.stack!=="none"&&stacks.length){var best=-1e9;stacks.forEach(function(s){var k=s.ps.join(",");if((stUse[k]||0)>=Math.ceil(n*.4))return;if(s.ps.some(function(q){return DFS.ban[q]||(use[q]||0)>=cap}))return;
      var v=0;s.ps.forEach(function(q){v+=by[q].v});if(v>best){best=v;st=s}})}
    var L=dfsSolve(pool,st,util,use,cap,null);if(!L)continue;
    if(DFS.noOppG){var gk=L.filter(function(x){return x.g})[0];if(gk&&L.some(function(x){return !x.g&&x.t===gk.opp})){var L2=dfsSolve(pool,st,util,use,cap,gk);if(L2)L=L2}}
    var key=L.map(function(x){return x.p}).sort().join(",");if(keys[key])continue;keys[key]=1;
    L.forEach(function(x){use[x.p]=(use[x.p]||0)+1});if(st)stUse[st.ps.join(",")]=(stUse[st.ps.join(",")]||0)+1;
    lineups.push({ps:L,st:st,sal:L.reduce(function(a,x){return a+x.fd.sal},0),fp:L.reduce(function(a,x){return a+x.fp},0),sd:Math.sqrt(L.reduce(function(a,x){return a+x.sd*x.sd},0)),own:L.reduce(function(a,x){return a+(x.own||0)},0)})}
  dfsSort(lineups);DFSOUT={day:day,at:Date.now(),lineups:lineups,use:use,pool:pool.length};
  try{var sv=JSON.parse(localStorage.getItem("golDfsHist")||"{}");sv[day]=lineups.map(function(l){return{ps:l.ps.map(function(x){return x.p}),fp:+l.fp.toFixed(2),sal:l.sal}});localStorage.setItem("golDfsHist",JSON.stringify(sv))}catch(_){}
  render()}
function dfsSort(L){var k=DFS.sort||(DFS.obj==="ceil"?"ce":"fp");L.sort(function(a,b){return k==="own"?(a.own||0)-(b.own||0):k==="ce"?(b.fp+b.sd)-(a.fp+a.sd):b.fp-a.fp});return L} // best first: by ceiling, projection, or least owned
function dfsSolve(pool,st,util,use,cap,gk){ // one integer program: best total value under the cap and FanDuel's roster rules
  var m={optimize:"v",opType:"max",constraints:{sal:{max:55000,min:Math.min(55000,+DFS.minSal||0)},G:{equal:1},C:{min:2},W:{min:2},D:{min:2},SK:{equal:8}},variables:{},ints:{}};
  if(!util){m.constraints.C={equal:2};m.constraints.W={equal:4};m.constraints.D={equal:2}}
  var force={};if(st)st.ps.forEach(function(q){force[q]=1});Object.keys(DFS.lock).forEach(function(q){if(DFS.lock[q])force[q]=1});
  pool.forEach(function(x){var id="x"+x.p,v={v:x.v,sal:x.fd.sal},P=x.g?"G":/^C/.test(x.fd.pos)?"C":/^D/.test(x.fd.pos)?"D":"W";v[P]=1;if(!x.g){v.SK=1;v["t_"+x.t]=1;m.constraints["t_"+x.t]={max:4}}
    if(gk&&!x.g&&x.t===gk.opp)return;if(gk&&x.g&&x.p!==gk.p)return;
    if(!force[x.p]&&(use[x.p]||0)>=cap)return;v[id]=1;m.constraints[id]=force[x.p]?{min:1,max:1}:{max:1};m.variables[id]=v;m.ints[id]=1});
  var r;try{r=solver.Solve(m)}catch(_){return null}if(!r||!r.feasible)return null;
  var L=pool.filter(function(x){return r["x"+x.p]>.5});if(L.length!==9)return null;
  var teams={};L.forEach(function(x){teams[x.t]=1});if(Object.keys(teams).length<3)return null; // FanDuel wants players from at least three teams
  return L}
function dfsSlots(L,util){var g=L.filter(function(x){return x.g}),sk=L.filter(function(x){return !x.g}),P=function(x){return /^C/.test(x.fd.pos)?"C":/^D/.test(x.fd.pos)?"D":"W"},out=[],left=sk.slice();
  function take(pos,k){for(var i=0;i<k;i++){var j=left.findIndex(function(x){return P(x)===pos});if(j<0)return;out.push([pos,left[j]]);left.splice(j,1)}}
  take("C",2);take("W",util?2:4);take("D",2);left.forEach(function(x){out.push(["UTIL",x])});out.push(["G",g[0]]);return out}
function dfsExport(){if(!DFSOUT||!DFSOUT.lineups.length)return;var util=FDSAL.util,head=util?["C","C","W","W","D","D","UTIL","UTIL","G"]:["C","C","W","W","W","W","D","D","G"];
  var lines=[head.join(",")].concat(DFSOUT.lineups.map(function(l){return dfsSlots(l.ps,util).map(function(s){return s[1].fd.id}).join(",")}));
  var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([lines.join("\n")+"\n"],{type:"text/csv"}));a.download="goal-ledger-fanduel-"+DFSOUT.day+".csv";document.body.appendChild(a);a.click();a.remove()}
function dfsActual(day,p,g){ // FanDuel points he actually scored that night, from the archive (blocked shots once the data carries them)
  var gm=D.games.filter(function(x){return x.d===day&&(x.p[x.h].concat(x.p[x.a]).some(function(r){return r[0]===p})||(x.g[x.h].concat(x.g[x.a])).some(function(k){return k[0]===p}))})[0];if(!gm)return null;
  if(g){var t=gm.g[gm.h].some(function(k){return k[0]===p})?gm.h:gm.a,k=gm.g[t].filter(function(k){return k[0]===p})[0];if(!k||!k[4])return 0;var mine=t===gm.h?gm.sc[1]:gm.sc[0],their=t===gm.h?gm.sc[0]:gm.sc[1],ga=k[2],sv=Math.max(0,k[1]-ga);
    return FDS.win*(mine>their?1:0)+FDS.sv*sv+FDS.ga*ga+FDS.so*(ga===0&&k[5]>=3000?1:0)}
  var t2=gm.p[gm.h].some(function(r){return r[0]===p})?gm.h:gm.a,r=gm.p[t2].filter(function(r){return r[0]===p})[0],a=0,pp=0,sh=0;
  (gm.ge||[]).forEach(function(e){var inv=e[0]===p||e[4]===p||e[5]===p;if(!inv)return;if(e[0]!==p)a++;if(e[3]===1)pp++;if(e[3]===2)sh++});
  return FDS.g*r[1]+FDS.a*a+FDS.sog*r[2]+FDS.blk*(r.length>13?r[13]:0)+FDS.ppp*pp+FDS.shp*sh}
function vDfs(){
  var dl=dayList(),day=S.day,pool=dfsPool(day),has=FDSAL&&FDSAL.list&&FDSAL.list.length,matched=pool.filter(function(x){return x.fd}).length;
  var head='<section class="panel"><div class="phead"><h2>DFS · FanDuel · '+fmtD(day)+'</h2><div class="pickers">'+dayPicker(dl)+'</div></div>'+
    '<p class="note">Projections use the page\'s own model: goals, assists (his usual share of his team\'s goals, times tonight\'s expected team goals), shots on goal, blocked shots and the power-play bonus; goalies from the moneyline\'s win chance and the other side\'s expected shots and goals. Scoring is FanDuel\'s: goal 12, assist 8, shot 1.6, block 1.6, power-play point +0.5, short-handed point +2; goalie win 12, save 0.8, goal against −4, shutout 8. <b>Ceiling</b> is a good-night score (projection plus one spread). <b>Est. own</b> is a guess at how much of the field takes him, from FanDuel\'s own points-per-game, value per $1,000, his team\'s expected goals, a top power-play spot and price; it has not been checked against real ownership yet, so <b>Leverage</b> (how much a heavily owned player is marked down in the lineups) is best left low. Upload the player list from FanDuel\'s contest page (Download players list) to see salaries and build lineups.</p>'+
    '<div class="dfsbar"><label class="btn2 dfsup">Upload FanDuel players<input type="file" id="fdFile" accept=".csv,text/csv" hidden></label>'+(has?'<span class="o">'+esc(FDSAL.file||"list")+' · '+FDSAL.list.length+' players · '+matched+' matched to the model'+(pool.miss&&pool.miss.length?' · '+pool.miss.length+' not matched (not expected to dress or no projection)':'')+' · '+(FDSAL.util?'2C 2W 2D 2UTIL 1G':'2C 4W 2D 1G')+'</span>':'<span class="o">No FanDuel list loaded</span>')+'</div>';
  var opts=has?'<div class="dfsopt">'+
    '<label class="f">Lineups <input type="text" inputmode="numeric" class="pxin bun" id="dfsN" value="'+DFS.n+'"></label>'+
    '<label class="f">Aim <select class="bsel" id="dfsObj"><option value="ceil"'+(DFS.obj==="ceil"?" selected":"")+'>Ceiling (tournaments)</option><option value="proj"'+(DFS.obj==="proj"?" selected":"")+'>Projection</option></select></label>'+
    '<label class="f">Stack <select class="bsel" id="dfsStack">'+[["any","Line or PP1"],["line","Forward line"],["pp","Power-play unit"],["none","No stack"]].map(function(o){return '<option value="'+o[0]+'"'+(DFS.stack===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select></label>'+
    '<label class="f">Max exposure <select class="bsel" id="dfsExp">'+[.3,.4,.5,.6,.8,1].map(function(v){return '<option value="'+v+'"'+(+DFS.exp===v?" selected":"")+'>'+Math.round(v*100)+'%</option>'}).join("")+'</select></label>'+
    '<label class="f">Variety <select class="bsel" id="dfsRand">'+[[0,"None"],[.3,"Low"],[.5,"Medium"],[.8,"High"]].map(function(o){return '<option value="'+o[0]+'"'+(+DFS.rand===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select></label>'+
    '<label class="f">Min salary <input type="text" inputmode="numeric" class="pxin" id="dfsMin" value="'+DFS.minSal+'"></label>'+
    '<label class="f">Leverage <select class="bsel" id="dfsLev">'+[[0,"Off"],[.25,"Low"],[.5,"Medium"]].map(function(o){return '<option value="'+o[0]+'"'+(+DFS.lev===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select></label>'+'<label class="f"><input type="checkbox" id="dfsOppG"'+(DFS.noOppG?" checked":"")+'> No skaters against my goalie</label>'+
    '<button class="btn2" id="dfsGo">Build lineups</button>'+(DFSOUT&&DFSOUT.day===day&&DFSOUT.lineups.length?'<button class="btn2" id="dfsCsv">Download for FanDuel upload</button>':'')+'<details class="dfsown"><summary>Real ownership numbers'+((DFS.ownOv||{})[day]?' · '+Object.keys(DFS.ownOv[day]).length+' in':'')+'</summary><p class="note">If a site posts projected ownership, paste it here, one player a line: <i>Name, 23.5</i>. It replaces the estimate for those players on this night. Save with the box empty to go back to the estimates.</p><textarea id="ownTxt" rows="5" placeholder="Nikita Kucherov, 31&#10;Connor McDavid, 28"></textarea><button class="btn2" id="ownSave">Save</button></details>'+'</div>':'';
  var lu='';if(DFSOUT&&DFSOUT.day===day){var L=DFSOUT.lineups;
    dfsSort(L);var sk=DFS.sort||(DFS.obj==="ceil"?"ce":"fp");lu='<section class="panel"><div class="phead"><h2>Lineups · '+L.length+'</h2><div class="pickers"><label class="f">Sort <select class="bsel" id="dfsSort">'+[["ce","Ceiling"],["fp","Projection"],["own","Least owned"]].map(function(o){return '<option value="'+o[0]+'"'+(sk===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select></label></div></div>'+(L.length?'<div class="dfsls">'+L.map(function(l,i){var sl=dfsSlots(l.ps,FDSAL.util);
      return '<div class="dfsl"><div class="dfslh"><b>#'+(i+1)+'</b><span>'+(l.st?(l.st.k==="pp"?"PP1 ":"Line ")+l.st.t:"No stack")+'</span><span class="o">$'+l.sal.toLocaleString()+'</span><span><b>'+l.fp.toFixed(1)+'</b> <span class="o">proj · ceiling '+(l.fp+l.sd).toFixed(0)+' · own '+Math.round(100*(l.own||0))+'%</span></span></div>'+
        sl.map(function(s){var x=s[1];return '<div class="dfsr'+(l.st&&l.st.ps.indexOf(x.p)>=0?" stk":"")+'" data-player="'+x.p+'"><span class="o">'+s[0]+'</span><span>'+esc(x.name)+' <span class="o">'+x.t+(x.g?' vs '+x.opp:'')+'</span></span><span class="o">$'+(x.fd.sal/1000).toFixed(1)+'k</span><span>'+x.fp.toFixed(1)+'</span></div>'}).join("")+'</div>'}).join("")+'</div>':'<p class="empty">No lineup fits these settings. Loosen the stack, exposure or minimum salary.</p>')+'</section>'}
  var cols=[{k:"t",l:"Team",v:function(x){return x.t},f:function(x){return tmL(x.t)}},
    {k:"name",l:"Player",v:function(x){return x.name},f:function(x){return '<b>'+esc(x.name)+'</b> <span class="o">'+(x.g?"G":esc(x.fd?x.fd.pos:x.pos))+'</span>'+(x.unit===1?' <span class="tag">PP1</span>':'')+(x.g&&x.src?' <span class="o">'+esc(x.src)+'</span>':'')+(x.fd&&x.fd.inj?' <span class="tag l">'+esc(x.fd.inj)+'</span>':'')}},
    {k:"opp",l:"Opp",v:function(x){return x.opp},f:function(x){return '<span class="o">'+(x.home?"vs ":"@ ")+'</span>'+x.opp}},
    {k:"sal",l:"Salary",num:1,v:function(x){return x.fd?x.fd.sal:null},f:function(x){return x.fd?'$'+(x.fd.sal/1000).toFixed(1)+'k':'<span class="o">–</span>'}},
    {k:"fp",l:"Proj",num:1,v:function(x){return x.fp},f:function(x){return '<b>'+x.fp.toFixed(1)+'</b>'}},
    {k:"ce",l:"Ceiling",num:1,v:function(x){return x.fp+x.sd},f:function(x){return (x.fp+x.sd).toFixed(1)}},
    {k:"val",l:"Pts / $1k",num:1,v:function(x){return x.fd?x.fp/x.fd.sal*1000:null},f:function(x){return x.fd?(x.fp/x.fd.sal*1000).toFixed(2):'<span class="o">–</span>'}},
    {k:"mix",l:"G · A · SOG · BLK",v:function(x){return x.g?x.W:x.G},f:function(x){return x.g?'<span class="o">win '+p1(x.W)+' · GA '+x.GA.toFixed(2)+' · saves '+x.SV.toFixed(1)+'</span>':'<span class="o">'+x.G.toFixed(2)+' · '+x.A.toFixed(2)+' · '+x.S.toFixed(2)+' · '+x.B.toFixed(2)+'</span>'}},
    {k:"own",l:"Est. own",num:1,v:function(x){return x.own},f:function(x){return x.own==null?'<span class="o">–</span>':(x.ownSrc==="real"?"<b>":"")+(100*x.own).toFixed(1)+"%"+(x.ownSrc==="real"?"</b>":"")}},
    {k:"use",l:"In lineups",num:1,v:function(x){return DFSOUT&&DFSOUT.day===day?(DFSOUT.use[x.p]||0):0},f:function(x){var u=DFSOUT&&DFSOUT.day===day?(DFSOUT.use[x.p]||0):0;return u?u+' <span class="o">'+Math.round(100*u/Math.max(1,DFSOUT.lineups.length))+'%</span>':'<span class="o">–</span>'}},
    {k:"lk",l:"",v:function(x){return DFS.lock[x.p]?2:DFS.ban[x.p]?0:1},f:function(x){return '<button class="bdel bspl'+(DFS.lock[x.p]?" on":"")+'" data-dlock="'+x.p+'" title="Put him in every lineup">🔒</button><button class="bdel'+(DFS.ban[x.p]?" on":"")+'" data-dban="'+x.p+'" title="Leave him out">×</button>'}}];
  var rows=pool.filter(function(x){return !has||x.fd});
  var hist='';try{var H=JSON.parse(localStorage.getItem("golDfsHist")||"{}"),hd=Object.keys(H).filter(function(d){return d<todayET()&&D.games.some(function(g){return g.d===d})}).sort().reverse().slice(0,10);
    if(hd.length)hist='<section class="panel"><div class="phead"><h2>Past slates · projected against actual</h2></div><div class="tw"><table class="lwt"><thead><tr><th>Night</th><th class="n">Lineups</th><th class="n">Projected (avg)</th><th class="n">Actual (avg)</th><th class="n">Best lineup</th></tr></thead><tbody>'+
      hd.map(function(d){var ls=H[d],acts=ls.map(function(l){var s=0;l.ps.forEach(function(p){var a=dfsActual(d,p,ppos(p)==="G"||!!(IX.K[p]&&!IX.P[p]));s+=a||0});return s});
        return '<tr><td>'+fmtD(d)+'</td><td class="n">'+ls.length+'</td><td class="n">'+(ls.reduce(function(a,l){return a+l.fp},0)/ls.length).toFixed(1)+'</td><td class="n">'+(acts.reduce(function(a,b){return a+b},0)/acts.length).toFixed(1)+'</td><td class="n">'+Math.max.apply(null,acts).toFixed(1)+'</td></tr>'}).join("")+'</tbody></table></div><p class="note">Blocked shots count in the actual score once the data carries them (from the next build after this page went up).</p></section>'}catch(_){}
  view.innerHTML=head+opts+'</section>'+lu+'<section class="panel"><div class="phead"><h2>Player pool · '+rows.length+'</h2></div>'+table("dfs",cols,rows,{k:has?"val":"fp",dir:-1})+'</section>'+hist}
var TABS={dfs:vDfs,scores:vScores,picks:vPicks,slate:vSlate,shots:vShots,feed:vFeed,lineups:vLineups,matchup:vMatchup,player:vPlayer,leaders:vLeaders,teams:vTeams,tracker:vTracker,bets:vBets,movers:vMovers,games:vGames};
