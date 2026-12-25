function league(gs){
  var L={F:{ev:0,pp:0,en:0,fin:0,tev:0,tpp:0,n:0,evt:0,ppt:0,g:0,xe:0,xp:0,sog:0},D:{ev:0,pp:0,en:0,fin:0,tev:0,tpp:0,n:0,evt:0,ppt:0,g:0,xe:0,xp:0,sog:0}},xg=0,tn=0,ga=0,xga=0,sog=0,fen=0,sa=0;
  gs.forEach(function(g){[g.h,g.a].forEach(function(t){
    g.p[t].forEach(function(r){var l=L[isD(r[0])?"D":"F"];l.n++;l.evt+=r[6]-r[7];l.ppt+=r[7];l.xe+=r[4]/1000;l.xp+=r[5]/1000;l.g+=r[1]-r[9];l.en+=r[9];l.sog+=r[2];sog+=r[2];fen+=r[3]});
    xg+=g.t[t][3]/100;sa+=g.t[t][1];tn++;g.g[t].forEach(function(k){ga+=k[2];xga+=k[3]/100})})});
  ["F","D"].forEach(function(k){var l=L[k];l.ev=l.xe/l.evt;l.pp=l.xp/l.ppt;l.fin=l.g/(l.xe+l.xp);l.tev=l.evt/l.n;l.tpp=l.ppt/l.n;l.en=l.en/l.n;l.sr=l.sog/(l.evt+l.ppt)});
  L.sfen=sog/fen;L.sa=sa/tn;L.xg=xg/tn;L.gk=ga/xga;return L}
function rate(st,d){ // a player's scoring rate before the opponent is considered
  var L=IX.L[d?"D":"F"],a=st.a,t=st.t;
  var tev=(t[0]+C.kt*L.tev)/(t[2]+C.kt),tpp=(t[1]+C.kt*L.tpp)/(t[2]+C.kt);
  var evr=(a[2]+C.k1*L.ev)/(a[0]+C.k1),ppr=(a[3]+C.k2*L.pp)/(a[1]+C.k2);
  var fin=(a[4]+C.m*L.fin)/(a[2]+a[3]+C.m),en=(a[5]+C.ke*L.en)/(a[6]+C.ke);
  var toiF=Math.pow(Math.max(300,Math.min(1500,tev+tpp))/900,C.toi),mt=1,q=st.s||[0,0,0];
  // shots: his shots-on-goal rate, leaning mostly on unblocked attempts (steadier than shots that happened to reach the net), with two hours of league-average ice mixed in
  var sr=SG.w*(q[0]+SG.k*L.sr)/(q[2]+SG.k)+(1-SG.w)*(q[1]*IX.L.sfen+SG.k*L.sr)/(q[2]+SG.k),sog0=sr*(tev+tpp);
  if(!d){var ms=st.mates||[],s=0;ms.forEach(function(q){var b=IX.P[q].a;s+=b[7]/(b[0]+b[1]+600)});mt=Math.max(.85,Math.min(1.2,Math.pow(((ms.length?s/ms.length:C.maNone)+1e-6)/C.ma,C.mates)))}
  return{tev:tev,tpp:tpp,evr:evr,ppr:ppr,fin:fin,en:en,ev:fin*evr*tev,pp:fin*ppr*tpp,base:fin*(evr*tev+ppr*tpp)+en,finRel:fin/L.fin,toiF:toiF,mt:mt,role:toiF*mt,sr:sr,sog0:sog0}}
function saF(t){var T=IX.T[t]||{sa:0,n:0};return ((T.sa||0)+C.KT*IX.L.sa)/(T.n+C.KT)/IX.L.sa} // shots the opponent allows against the league's
function sogMu(sog0,home,opp,unit){return Math.exp(SG.b[0]+SG.b[1]*Math.log(sog0)+SG.b[2]*(home?1:0)+SG.b[3]*Math.log(saF(opp))+(unit===1?SG.b[4]:unit===2?SG.b[5]:0))}
var VS={s:null,E:0,A:0,cur:null,dE:0,dA:0}; // this season's shots so far, expected against actual, for the volume adjustment: whole days only, so games on the same day never see each other
function volAdd(g,raw,act){if(VS.s!==g.s){VS={s:g.s,E:0,A:0,cur:null,dE:0,dA:0}}if(VS.cur!==g.d){VS.E+=VS.dE;VS.A+=VS.dA;VS.dE=VS.dA=0;VS.cur=g.d}VS.dE+=raw;VS.dA+=act}
function volF(day){if(!day||day<SG.volFrom)return 1;var E=VS.E,A=VS.A;if(VS.cur&&day>VS.cur){E+=VS.dE;A+=VS.dA}return (A+SG.volK)/(E+SG.volK)} // how this season is shooting against the model, shrunk towards 1 until there are thousands of shots behind it
function sogX(day,b,q,home,opp){return sogX0(day,b,q,home,opp)*volF(day)}
function sogX0(day,b,q,home,opp){return day>=SG.roleFrom?sogMu(q.sog0,home,opp,q.unit):Math.exp(SG.b0[0]+SG.b0[1]*Math.log(b.sog0)+SG.b0[2]*(home?1:0)+SG.b0[3]*Math.log(saF(opp)))} // games before the role change keep the numbers the earlier version gave, so the saved record stays as it was bet
function sogRole(t,list){ // tonight's role for shots: each skater's usual ice time scaled to who is dressed (minutes left by an absent regular are shared out), and his power-play unit in this lineup. list: [{p,b}] with b from rate()
  var T=IX.T[t],tt=T&&T.tt,sF=0,sD=0,sP=0,u=ppUnits(list),out={};
  list.forEach(function(e){if(isD(e.p))sD+=e.b.tev;else sF+=e.b.tev;sP+=e.b.tpp});
  function fac(usual,sum,lo,hi){return usual>0&&sum>0?Math.pow(Math.max(lo,Math.min(hi,usual/sum)),SG.role):1}
  var ok=tt&&tt[3]>0,fF=ok?fac(tt[0]/tt[3],sF,.8,1.25):1,fD=ok?fac(tt[1]/tt[3],sD,.8,1.25):1,fP=ok?fac(tt[2]/tt[3],sP,.6,1.6):1;
  list.forEach(function(e){out[e.p]={sog0:e.b.sr*(e.b.tev*(isD(e.p)?fD:fF)+e.b.tpp*fP),unit:u[e.p]||0}});return out}
function nbOver(mu,line){ // chance of more than `line` shots: a count a little more spread out than Poisson, as shots are
  var r=1/SG.alpha,p=r/(r+mu),k=Math.floor(line),pk=Math.pow(p,r),c=pk;for(var i=1;i<=k;i++){pk*=(r+i-1)/i*(1-p);c+=pk}return Math.max(0,1-c)}
function defF(t){var T=IX.T[t]||{xga:0,n:0};return (T.xga+C.KT*IX.L.xg)/(T.n+C.KT)/IX.L.xg}
function gkF(k){var K=IX.K[k]||{ga:0,xga:0};return (K.ga+C.KG*IX.L.gk)/(K.xga+C.KG)/IX.L.gk}
function context(home,od,gk,ob2b,b2b){ // multipliers for where and against whom
  var f={home:Math.exp(C.b.home*(home?1:0)),def:Math.pow(od,C.b.oxga),gk:Math.pow(gk,C.b.gk),ob2b:Math.exp(C.b.ob2b*(ob2b?1:0)),b2b:Math.exp(C.b.b2b*(b2b?1:0)),k:Math.exp(C.b.one)};
  f.all=f.home*f.def*f.gk*f.ob2b*f.b2b*f.k;return f}
/* ---- Fantasy (FanDuel) rates: his share of his team's goals as assists, how many of his points come on the power play or short-handed,
   and blocked shots per even-strength second, each pulled towards his position's league rate until he has the games behind it ---- */
var FDS={g:12,a:8,sog:1.6,blk:1.6,ppp:.5,shp:2,win:12,ga:-4,sv:.8,so:8}; // FanDuel NHL scoring
var FK={st:[1.077,-.5],as:30,pp:4,blk:3000,blkD:{F:.5/840,D:1.4/1200}}; // shrinkage: 30 team goals, 4 points, 50 even-strength minutes; block rates used until the data carries blocked shots
function fanRates(st,d){var F=st.f||[0,0,0,0,0,0,0],L=IX.FL[d?"D":"F"],las=L[1]?L[0]/L[1]:(d?.07:.1),lpp=L[4]?L[2]/L[4]:.3,lsh=L[4]?L[3]/L[4]:.02,lbr=L[6]?L[5]/L[6]:FK.blkD[d?"D":"F"];
  return[(F[0]+FK.as*las)/(F[1]+FK.as),(F[2]+FK.pp*lpp)/(F[4]+FK.pp),(F[3]+FK.pp*lsh)/(F[4]+FK.pp),(F[5]+FK.blk*lbr)/(F[6]+FK.blk),L[6]?1:0]}
function fanSkater(lam,teamG,xs,tev,fr){ // expected FanDuel points and a rough spread: [points, sd, goals, assists, shots, blocks]
  var G=lam,A=fr[0]*teamG,B=fr[3]*tev,P=G+A,fp=Math.max(0,FK.st[0]*(FDS.g*G+FDS.a*A+FDS.sog*xs+FDS.ppp*P*fr[1]+FDS.shp*P*fr[2])+FK.st[1])+FDS.blk*B; // the stretch: checked on 2025-26, actual points ran 1.077 x projected - 0.5 (blocks aside)
  var sd=Math.sqrt(FDS.g*FDS.g*G+FDS.a*FDS.a*A+FDS.sog*FDS.sog*(xs+SG.alpha*xs*xs)+FDS.blk*FDS.blk*B+2*FDS.g*FDS.a*.3*Math.sqrt(G*A));
  return[fp,sd,G,A,xs,B]}
function poisWin(a,b){ // chance a Poisson(a) side outscores a Poisson(b) side, ties split as overtime would
  var pa=[],pb=[],w=0,t=0,i,j;for(i=0;i<=15;i++){pa[i]=Math.exp(-a)*Math.pow(a,i)/fact(i);pb[i]=Math.exp(-b)*Math.pow(b,i)/fact(i)}
  for(i=0;i<=15;i++)for(j=0;j<=15;j++){if(i>j)w+=pa[i]*pb[j];else if(i===j)t+=pa[i]*pb[j]}return w+t/2}
function fact(n){var r=1;for(var i=2;i<=n;i++)r*=i;return r}
function fanGoalie(pw,ga,sa){var sv=Math.max(0,sa-ga),so=Math.exp(-ga)*.9,fp=FDS.win*pw+FDS.sv*sv+FDS.ga*ga+FDS.so*so;
  var sd=Math.sqrt(FDS.win*FDS.win*pw*(1-pw)+FDS.sv*FDS.sv*sv*.3+FDS.ga*FDS.ga*ga+FDS.so*FDS.so*so*(1-so));return[fp,sd,pw,ga,sv,so]}
function build(){
  IX={L:league(D.games),P:{},T:{},K:{},PRE:{},CTX:{},FL:{F:[0,0,0,0,0,0,0],D:[0,0,0,0,0,0,0]}};if(typeof window!=="undefined"&&window.__SGF)IX.SF=[];
  function pl(p){return IX.P[p]||(IX.P[p]={a:[0,0,0,0,0,0,0,0],t:[0,0,0],s:[0,0,0],f:[0,0,0,0,0,0,0],team:null,last:null,log:[]})}
  function tm(t){return IX.T[t]||(IX.T[t]={xga:0,sa:0,n:0,tt:[0,0,0,0],last:null,games:[]})}
  D.games.forEach(function(g){
    var pre=IX.PRE[g.id]={},cx=IX.CTX[g.id]={};
    [[g.h,g.a],[g.a,g.h]].forEach(function(pr){var t=pr[0],o=pr[1],T=tm(t),O=tm(o);
      var sg=g.g[o].length?g.g[o][0][0]:null;
      var f=context(t===g.h,defF(o),sg?gkF(sg):1,O.last&&days(O.last,g.d)===1,T.last&&days(T.last,g.d)===1);
      f.goalie=sg;cx[t]=f;
      var dressed=g.p[t].map(function(r){return{p:r[0],b:rate(pl(r[0]),isD(r[0])),r:r}}),ro=sogRole(t,dressed);
      dressed.forEach(function(e){var x=e.b,st=IX.P[e.p],q=ro[e.p];var raw=sogX0(g.d,x,q,t===g.h,o);pre[e.p]=[x.base*x.role*f.all,x.tev,x.tpp,x.evr,x.ppr,x.fin,x.en,st.a[6],x.toiF,x.mt,raw*volF(g.d),fanRates(st,isD(e.p))];volAdd(g,raw,e.r[2]);
        if(IX.SF)IX.SF.push([g.s,st.a[6],Math.log(q.sog0),t===g.h?1:0,Math.log(saF(o)),q.unit===1?1:0,q.unit===2?1:0,e.r[2],Math.log(x.sog0)])})});
    var FA={},TGx={};(g.ge||[]).forEach(function(e){var tt=e[1]?g.h:g.a;TGx[tt]=(TGx[tt]||0)+1;[e[0],e[4],e[5]].forEach(function(q,i){if(!q)return;var z=FA[q]||(FA[q]=[0,0,0,0]);if(i)z[0]++;z[1]++;if(e[3]===1)z[2]++;if(e[3]===2)z[3]++})}); // assists, points, power-play points, short-handed points this game
    [[g.h,g.a],[g.a,g.h]].forEach(function(pr){var t=pr[0],o=pr[1],T=tm(t);
      var fe=0,de=0,pe=0;g.p[t].forEach(function(r){if(isD(r[0]))de+=r[6]-r[7];else fe+=r[6]-r[7];pe+=r[7]});T.tt=[T.tt[0]*C.gt+fe,T.tt[1]*C.gt+de,T.tt[2]*C.gt+pe,T.tt[3]*C.gt+1];
      T.xga=T.xga*C.tDecay+g.t[o][3]/100;T.sa=T.sa*C.tDecay+g.t[o][1];T.n=T.n*C.tDecay+1;T.last=g.d;T.games.push(g);
      g.g[t].forEach(function(k){var K=IX.K[k[0]]||(IX.K[k[0]]={ga:0,xga:0,sa:0,team:t,gp:0});K.ga=K.ga*C.gDecay+k[2];K.xga=K.xga*C.gDecay+k[3]/100;K.team=t;K.gp++});
      g.p[t].forEach(function(r){var st=pl(r[0]),a=st.a,v=[r[6]-r[7],r[7],r[4]/1000,r[5]/1000,r[1]-r[9],r[9],1,r[10]];
        for(var i=0;i<8;i++)a[i]=a[i]*C.gm+v[i];
        st.s[0]=st.s[0]*SG.gm+r[2];st.s[1]=st.s[1]*SG.gm+r[3];st.s[2]=st.s[2]*SG.gm+r[6];
        st.t[0]=st.t[0]*C.gt+r[6]-r[7];st.t[1]=st.t[1]*C.gt+r[7];st.t[2]=st.t[2]*C.gt+1;
        if(g.ge){var z=FA[r[0]]||[0,0,0,0],F=st.f,LF=IX.FL[isD(r[0])?"D":"F"],v2=[z[0],TGx[t]||0,z[2],z[3],z[1]];for(var j=0;j<5;j++){F[j]=F[j]*SG.gm+v2[j];LF[j]+=v2[j]}
          if(r.length>13){F[5]=F[5]*SG.gm+r[13];F[6]=F[6]*SG.gm+(r[6]-r[7]);LF[5]+=r[13];LF[6]+=r[6]-r[7]}}
        st.team=t;st.last=g.d;st.log.push({g:g,t:t,r:r})});
      (g.l[t]||[]).forEach(function(tr){tr.forEach(function(p){if(IX.P[p])IX.P[p].mates=tr.filter(function(q){return q!==p&&IX.P[q]})})})})});
  IX.names={};Object.keys(D.players).forEach(function(p){var k=normName(D.players[p][0]);(IX.names[k]=IX.names[k]||[]).push(+p)});
  Object.keys((D.dfl||{}).t||{}).forEach(function(t){(dfLines(t)||[]).forEach(function(tr){tr.forEach(function(p){if(IX.P[p])IX.P[p].mates=tr.filter(function(q){return q!==p&&IX.P[q]})})})}); // projected lines replace last game's for the linemate step
}
/* ---- market lines: an expected goal count for each side from the total and the moneyline ---- */
