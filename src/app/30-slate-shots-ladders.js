function frozenOf(day,key,m){ // the table numbers saved before a game's puck drop, used from the moment it starts until the finished game is in the archive
  var L=(D.locks||{})[day],z=L&&L.fz&&L.fz[key];if(!z)return null;
  return (m.ts&&Date.parse(m.ts)<=Date.now())||m.gl||/OFF|FINAL|LIVE|CRIT/.test(m.st||"")?z:null}
function slate(day){
  var out=[];
  matchups(day).forEach(function(m){
    var key=gameKey(m),o=oddsOf(m),mk=marketTotals(o&&o.ln),info={m:m,key:key,o:o,mk:mk,side:{}};
    var Z=m.g?null:frozenOf(day,key,m);
    [[m.a,m.h],[m.h,m.a]].forEach(function(pr){var t=pr[0],op=pr[1],rows=[],f,gk,z=null;
      if(m.g){f=IX.CTX[m.g.id][t];gk={p:f.goalie,list:[]};
        m.g.p[t].forEach(function(r){var x=IX.PRE[m.g.id][r[0]];rows.push({p:r[0],lam0:x[0],b:{tev:x[1],tpp:x[2],evr:x[3],ppr:x[4],fin:x[5],en:x[6],toiF:x[8],mt:x[9],role:x[8]*x[9],base:x[0]/f.all/(x[8]*x[9]),ev:x[5]*x[3]*x[1],pp:x[5]*x[4]*x[2],finRel:x[5]/IX.L[isD(r[0])?"D":"F"].fin},gp:x[7],res:r,xs:x[10]})})}
      else if(Z&&Z.s&&Z.s[t]){z=Z.s[t];f=z.f;gk={p:z.gk.p||null,list:[],src:z.gk.src||""};var finZ=/OFF|FINAL/.test(m.st||""); // his game has started: the numbers saved before puck drop, with only the live goals and shots laid on top
        z.r.forEach(function(e){if(!IX.P[e.p])return;var n=m.gl?(m.gl[e.p]||0):0,row={p:e.p,lam0:e.l,b:e.b,gp:IX.P[e.p].a[6],inj:e.inj,back:e.back,xs:e.x,fzu:e.u||undefined};
          if(m.gl&&(n||finZ))row.res=[e.p,n];if(m.sg)row.sgl=[m.sg[e.p]||0,finZ?1:0];rows.push(row)})}
      else{gk=projGoalie(op,day,key,m);var T=IX.T[t]||{},O=IX.T[op]||{};
        f=context(t===m.h,defF(op),gk.p?gkF(gk.p):1,O.last&&days(O.last,day)===1,T.last&&days(T.last,day)===1);f.goalie=gk.p;
        var fin=/OFF|FINAL/.test(m.st||"");
        var proj=projSkaters(t,day,m),ro=sogRole(t,proj.map(function(e){return{p:e.p,b:rate(IX.P[e.p],isD(e.p))}}));
        proj.forEach(function(e){var st=IX.P[e.p],x=rate(st,isD(e.p)),n=m.gl?(m.gl[e.p]||0):0,q=ro[e.p],row={p:e.p,lam0:x.base*x.role*f.all,b:x,gp:st.a[6],inj:e.inj,back:e.back,xs:sogX(day,x,q,t===m.h,op)};
          if(m.gl&&(n||fin))row.res=[e.p,n];if(m.sg)row.sgl=[m.sg[e.p]||0,fin?1:0];rows.push(row)})}
      var sum=0;rows.forEach(function(r){sum+=r.lam0});
      var scale=z?z.scale:S.mkt&&mk&&sum?Math.max(.6,Math.min(1.6,mk[t===m.h?"h":"a"]/sum)):1,u;
      if(z){u={};rows.forEach(function(r){u[r.p]=r.fzu})}else u=ppUnits(rows);
      info.side[t]={f:f,gk:gk,model:z?z.model:sum,scale:scale,mkt:z?z.mkt:mk?mk[t===m.h?"h":"a"]:null,conf:!m.g&&!!(m.lu&&m.lu[t]),frozen:z?1:0};
      var dn={};rows.forEach(function(r){var k=normName(pname(r.p));if(!dn[k]||(r.xs||0)>(dn[k].xs||0))dn[k]=r}); // two players with one name on a team (Elias Pettersson, VAN): the books' lines are the busier shooter's, so only he gets them
      rows.forEach(function(r){r.lam=r.lam0*scale;r.pr=1-Math.exp(-r.lam);r.t=t;r.opp=op;r.home=t===m.h;r.info=info;r.unit=u[r.p];r.name=pname(r.p);r.pos=ppos(r.p);r.dupName=dn[normName(r.name)]!==r?1:0;r.dupOf=!r.dupName&&rows.some(function(q){return q!==r&&normName(pname(q.p))===normName(r.name)})?1:0;
        var px=r.dupName?null:priceOf(o,r.name,day,r.p);if(px&&r.dupOf&&1/payout(px.price)<.4*r.pr)px=null; /* a shared name's price that looks like the other player's is left out */if(px){r.px=px;r.pay=payout(px.price);r.be=1/r.pay;r.ev=r.pr*r.pay-1;r.vs=valScore(r.pr,r.pay);
          var mid=1/payout(px.mid||px.price);r.mk=mktChance(mid,day);r.ps=C.np.w*r.pr+(1-C.np.w)*r.mk;r.evS=r.ps*r.pay-1;r.vsS=valScore(r.ps,r.pay);
          r.outl=!px.manual&&r.be<mid*C.np.out;r.np=r.ps>=C.np.minP&&r.evS>0&&(px.manual||px.n>=C.np.books);
          r.evM=r.ev;r.vsM=r.vs;r.ev=r.evS;r.vs=r.vsS} // edge and value score everywhere are judged on the pick chance (model and market averaged); the model-only figures are kept as evM and vsM
        r.sh=r.dupName?null:shotsOf(o,r.name);
        out.push(r)})})});
  return out}
function shotsOf(o,name){ // a player's shots-on-goal line: the commonest line across books and the best price each way on it, or one book's own line
  if(!o||!o.s)return null;var k=normName(name),q=null;var si=nameIx(o.s)[k];if(si!=null)q=o.s[si][1];
  if(!q)return null;var all=Object.keys(q);if(!all.length)return null;
  var cnt={},cons=null;all.forEach(function(b){cnt[q[b][0]]=(cnt[q[b][0]]||0)+1});Object.keys(cnt).forEach(function(l){if(cons==null||cnt[l]>cnt[cons]||(cnt[l]===cnt[cons]&&+l<+cons))cons=l});cons=+cons;
  // the market's own over chance on that line: each book's two prices with its margin taken out, then the middle book
  var fair=all.filter(function(b){return q[b][0]===cons&&q[b][1]!=null&&q[b][2]!=null}).map(function(b){var io=1/payout(q[b][1]),iu=1/payout(q[b][2]);return io/(io+iu)}).sort(function(x,y){return x-y});
  var bs=S.book&&!S.bookOff?all.filter(function(b){return b===S.book}):all;if(!bs.length)return null;
  var line=S.book&&!S.bookOff?q[bs[0]][0]:cons,out={line:line,n:bs.length,nl:cnt[cons],cons:cons,allO:{},allU:{},fairO:line===cons&&fair.length?fair[Math.floor(fair.length/2)]:null};
  all.forEach(function(b){var x=q[b],lab=b+" · "+x[0],mine=bs.indexOf(b)>=0;
    if(x[1]!=null){out.allO[lab]=x[1];if(mine&&x[0]===line&&(!out.o||payout(x[1])>payout(out.o.price)))out.o={price:x[1],book:lab,bk:b}}
    if(x[2]!=null){out.allU[lab]=x[2];if(mine&&x[0]===line&&(!out.u||payout(x[2])>payout(out.u.price)))out.u={price:x[2],book:lab,bk:b}}});
  if(out.o)out.o.all=out.allO;if(out.u)out.u.all=out.allU;
  [["o",1],["u",2]].forEach(function(z){var x=out[z[0]],b=x&&q[x.bk];if(!b||b[0]!==line||b[1]==null||b[2]==null)return;var io=1/payout(b[1]),iu=1/payout(b[2]);x.own=(z[1]===1?io:iu)/(io+iu)}); // that book's own chance on the side, its margin taken out
  return out}
function mkSide(h,s){ // the market's chance on one side: the middle book, or the book with the best price if its own two prices say less. A book posting a price well clear of the rest usually knows something, so the price only counts as value if it beats that book's own line too
  if(!h||h.fairO==null)return null;var m=s==="o"?h.fairO:1-h.fairO,x=h[s];return x&&x.own!=null?Math.min(m,x.own):m}
function altOf(o,name){ // best over price on every line a book offers for him: alternate lines plus each book's main line. {line: {price, bk, book, all}}
  var out={},k=normName(name),one=S.book&&!S.bookOff?S.book:null;
  function put(b,line,price){if(price==null||(one&&b!==one))return;var x=out[line]||(out[line]={all:{}}),lab=b+" · "+line+"+";lab=b;x.all[lab]=x.all[lab]==null||payout(price)>payout(x.all[lab])?price:x.all[lab];
    if(x.price==null||payout(price)>payout(x.price)){x.price=price;x.bk=b;x.book=b}}
  var ai=o&&o.sa?nameIx(o.sa)[k]:null;if(ai!=null){var q=o.sa[ai][1];Object.keys(q).forEach(function(b){q[b].forEach(function(lp){put(b,lp[0],lp[1])})})}
  var ni=o&&o.s?nameIx(o.s)[k]:null;if(ni!=null){var m=o.s[ni][1];Object.keys(m).forEach(function(b){put(b,m[b][0],m[b][1])})}
  return out}
/* ---- Rung value: a higher rung priced too long on a player the model and the market otherwise agree about ---- */
var RV={hair:.92,minPts:.04,minP:.15,gap:.12};
function rungValues(r){ // the rungs one and two above his line that pass: [{i, need, price, bk, book, all, p, pa, pts, ev}]
  var h=r.sh,out=[];if(!h||h.fairO==null||r.xs==null)return out;
  if(Math.abs(nbOver(r.xs,h.line)-h.fairO)>RV.gap)return out;            // they disagree about him on the main line: that is a CHECK or a LADDER, not this
  var alt=altOf(r.info.o,r.name);
  [1,2].forEach(function(i){var a=alt[h.line+i];if(!a)return;var p=nbOver(r.xs,h.line+i),pa=p*RV.hair,pts=pa-1/payout(a.price); // the model runs a little hot on high rungs, so its chance is trimmed before it is compared with the price
    if(pa>=RV.minP&&pts>=RV.minPts)out.push({i:i,line:h.line+i,need:Math.ceil(h.line+i),price:a.price,bk:a.bk,book:a.book,all:a.all,p:p,pa:pa,pts:pts,ev:pa*payout(a.price)-1})});
  return out}
function rungGrade(line,act){if(!act)return null;return act[0]>line?1:act[1]?-1:null} // won as soon as he clears it, lost only at the final whistle
/* ---- Ladder Watch: players with two or more rungs that each beat their price ---- */
var LW={lo:2,hi:5,ref:6,minEdge:.02,maxEdge:.2,minP:.2,minTop:3,step:.05}; // tightened on the first five nights of real prices: long shots and outsized edges were where the losses were
function rungChance(r,need){ // the chance a rung is judged on: the model averaged with the market on every rung. The market's rung chances come from the shots it expects, worked back from his main line; with no main-line market, the model alone, trimmed above his line
  var h=r.sh,p=nbOver(r.xs,need-.5),main=Math.ceil(h.line),xm=mktShots(h);
  if(xm!=null)return SP.w*p+(1-SP.w)*nbOver(xm,need-.5);
  return need>main?p*RV.hair:p}
function mktShots(h){ // the shots the market expects: the average at which his main-line over chance (checked against the best-price book's own line) comes out right. Over a season of ladder rungs this called the hits almost exactly, where the model alone ran about 15% high
  if(!h||h.fairO==null)return null;if(h._xm!=null)return h._xm;var t=mkSide(h,"o"),lo=.02,hi=15;
  for(var i=0;i<48;i++){var m=(lo+hi)/2;if(nbOver(m,h.line)<t)lo=m;else hi=m}
  try{Object.defineProperty(h,"_xm",{value:(lo+hi)/2})}catch(_){}return (lo+hi)/2}
function ladderOf(r,saved){ // every rung from 2+ to 6+ with its price and edge, which ones to bet and how to split one unit; saved = the list locked before his game
  var h=r.sh;if(!h||r.xs==null)return null;var alt=saved?null:altOf(r.info.o,r.name),cells=[],bet=[];
  for(var k=LW.lo;k<=LW.ref;k++){var a=saved?(saved.c[k]?{price:saved.c[k][0],bk:saved.c[k][1],book:saved.c[k][1],all:null}:null):alt[k-.5]||null,pa=rungChance(r,k),c={need:k,p:nbOver(r.xs,k-.5),pa:pa,a:a,ev:a?pa*payout(a.price)-1:null,w:0};
    if(saved)c.w=saved.c[k]&&saved.c[k][2]?saved.c[k][2]:0;else if(k<=LW.hi&&c.ev!=null&&c.ev>=LW.minEdge&&c.ev<=LW.maxEdge&&pa>=LW.minP)bet.push(c);cells.push(c)}
  if(saved)bet=cells.filter(function(c){return c.w>0});
  else{if(bet.length<2||bet[bet.length-1].need<LW.minTop)return null;
    // split one unit in proportion to each rung's edge over its payout, so the likelier rungs carry most of it; rounded to 0.05
    var tot=0;bet.forEach(function(c){c.k=c.ev/(payout(c.a.price)-1);tot+=c.k});var left=1;
    bet.forEach(function(c,i){c.w=i===bet.length-1?Math.max(LW.step,Math.round(left/LW.step)*LW.step):Math.max(LW.step,Math.round(c.k/tot/LW.step)*LW.step);left-=c.w});
    var sum=0;bet.forEach(function(c){sum+=c.w});bet.forEach(function(c){c.w=+(c.w/sum).toFixed(2)})}
  if(!bet.length)return null;var edge=0;bet.forEach(function(c){edge+=c.w*c.ev});
  var act=shotAct(r),u=0,open=0;bet.forEach(function(c){if(act&&act[0]>=c.need)u+=c.w*(payout(c.a.price)-1);else if(act&&act[1])u-=c.w;else open++});
  return{r:r,line:h.line,main:Math.ceil(h.line),cells:cells,bet:bet,edge:edge,act:act,u:act?u:null,open:open,
    chk:h.fairO!=null&&Math.abs(nbOver(r.xs,h.line)-h.fairO)>RV.gap}}
function ladderWatch(day,rows){var sv=(!S.book||S.bookOff)?((D.locks||{})[day]||{}).lw:null,out=[];
  if(sv&&sv.length){var by={};rows.forEach(function(r){by[r.p]=r});sv.forEach(function(k){var r=by[k.p];if(!r||!r.sh)return;var L=ladderOf(r,k);if(L){L.line=k.line;L.main=Math.ceil(k.line);L.saved=1;out.push(L)}})}
  else{rows.forEach(function(r){var L=ladderOf(r);if(L)out.push(L)});out.sort(function(a,b){return b.edge-a.edge});
    out.passed=out.length;var cut=out.slice(0,npCap(matchups(day).length));cut.passed=out.passed;return cut} // the same nightly cap as the picks: one for every three games, five at most
  return out.sort(function(a,b){return b.edge-a.edge})}
/* ---- Shot Picks: the model averaged with the market, a real edge, three books, and no pick where the two disagree wildly ---- */
var SP={w:.5,minVs:.02,books:3,gap:.12,cap:5}; // minVs: how far the pick chance must sit above the price's break-even chance. Measured in points of chance, it treats a long price and a short one alike
function shotAct(r){return r.info.m.g&&r.res?[r.res[2],1]:r.sgl||null} // [his shots so far, 1 once the game is over], or null before it starts
function shotGrade(side,line,act){ // 1 won, -1 lost, 0 push, null still open. An over is won the moment it is cleared; an under is lost the same moment
  if(!act)return null;var a=act[0];if(a>line)return side==="o"?1:-1;if(!act[1])return null;return a===line?0:side==="o"?-1:1}
function shotCands(day,rows){ // every side that passes the tests, best edge first; r.spx marks a row the model likes but the market disagrees with too much
  var out=[];(rows||slate(day)).forEach(function(r){var h=r.sh;r.spx=0;if(!h||h.fairO==null||h.nl<SP.books||r.xs==null)return;
    var pm=nbOver(r.xs,h.line),best=null;
    [["o",pm,mkSide(h,"o"),h.o],["u",1-pm,mkSide(h,"u"),h.u]].forEach(function(x){if(!x[3])return;var ps=SP.w*x[1]+(1-SP.w)*x[2],ev=ps*payout(x[3].price)-1;
      if(!best||ps-1/payout(x[3].price)>best.vs)best={r:r,p:r.p,side:x[0],line:h.line,price:x[3].price,book:x[3].bk,all:x[3].all,lab:x[3].book,pm:x[1],mk:x[2],ps:ps,ev:ev,vs:ps-1/payout(x[3].price),xs:r.xs,ts:r.info.m.ts||null}});
    if(!best||best.vs<SP.minVs)return;
    if(Math.abs(best.pm-best.mk)>SP.gap){r.spx=1;return}
    out.push(best)});
  return out.sort(function(a,b){return b.vs-a.vs})}
function shotSelect(cands,cap,kept){ // one per team, up to the cap, after the places already locked
  var teams={},out=[];(kept||[]).forEach(function(k){teams[k.t]=1});
  cands.forEach(function(c){var t=c.r.t;if(teams[t]||out.length>=Math.max(0,cap-(kept||[]).length))return;teams[t]=1;out.push(c)});return out}
function shotPicks(day,rows){ // tonight's list: the saved one where the build has locked or listed it, otherwise worked out now
  var by={};rows.forEach(function(r){by[r.p]=r});var L=(D.locks||{})[day],st=L&&L.shots&&(!S.book||S.bookOff)?L.shots:null,list;
  if(st&&st.length)list=st.map(function(k){var r=by[k.p];return r?{r:r,p:k.p,side:k.side,line:k.line,price:k.price,book:k.book,lab:k.book+" · "+k.line,all:null,pm:k.pm,mk:k.mk,ps:k.ps,ev:k.ev,vs:k.vs,xs:k.xs,ts:k.ts,locked:k.lk||(k.ts&&Date.parse(k.ts)<=Date.now())?1:0,saved:1}:null}).filter(Boolean);
  else list=shotSelect(shotCands(day,rows),npCap(matchups(day).length),[]);
  list.forEach(function(c){var act=shotAct(c.r);c.act=act?act[0]:null;c.live=act&&!act[1]?1:0;c.win=shotGrade(c.side,c.line,act);c.u=c.win==null?null:c.win>0?payout(c.price)-1:c.win<0?-1:0});
  return list}
/* ---- Parlay ideas: shot legs that each beat their price, from different games, all priced at one book ---- */
var PZ={minEdge:.03,maxEdge:.25,minMain:.45,minRung:.3,cand:24,two:2,three:1,frac:1/8,ucap:.5,umin:.1}; // legs: 3% to 25% edge each; a main-line side needs a 45% chance, a rung 30%. Stakes: an eighth of Kelly, 0.1u to 0.5u
