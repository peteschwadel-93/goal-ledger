function pzLegs(day,rows,openOnly){var out=[],now=Date.now();
  rows.forEach(function(r){var h=r.sh,m=r.info.m,ts=m.ts||(m.g&&m.g.ts)||null;if(!h||h.fairO==null||h.nl<SP.books||r.xs==null)return;if(openOnly&&(!ts||Date.parse(ts)<=now||m.g))return;
    var pm=nbOver(r.xs,h.line);if(Math.abs(pm-h.fairO)>SP.gap)return; // the model and the market disagree too much: same rule as Shot Picks
    var cands=[];
    [["o",h.o,SP.w*pm+(1-SP.w)*mkSide(h,"o")],["u",h.u,SP.w*(1-pm)+(1-SP.w)*mkSide(h,"u")]].forEach(function(x){var q=x[1];if(!q)return;var bk={};
      Object.keys(q.all||{}).forEach(function(l){var i=l.lastIndexOf(" · ");if(i>0&&+l.slice(i+3)===h.line)bk[l.slice(0,i)]=q.all[l]});if(!Object.keys(bk).length)bk[q.bk]=q.price;
      cands.push({side:x[0],line:h.line,ps:x[2],price:q.price,bk:bk,min:PZ.minMain})});
    var alt=altOf(r.info.o,r.name),main=Math.ceil(h.line);
    [main+1,main+2].forEach(function(need){var a=alt[need-.5];if(!a)return;var bk={};Object.keys(a.all||{}).forEach(function(b){bk[b]=a.all[b]});if(!Object.keys(bk).length)bk[a.bk]=a.price;
      cands.push({side:"o",line:need-.5,ps:rungChance(r,need),price:a.price,bk:bk,min:PZ.minRung})});
    var best=null;cands.forEach(function(c){c.ev=c.ps*payout(c.price)-1;c.ks=c.ev/(payout(c.price)-1);if(c.ps<c.min||c.ev<PZ.minEdge||c.ev>PZ.maxEdge)return;if(!best||c.ks>best.ks)best=c});
    if(best){best.r=r;best.p=r.p;best.g=r.info.key;best.ts=ts||day;out.push(best)}});
  return out.sort(function(a,b){return b.ks-a.ks}).slice(0,PZ.cand)}
function pzPrice(L){ // the best book that posts every leg, with every leg 3% or more over its price at that book (the same test a leg passes to be considered at all)
  var best=null;Object.keys(L[0].bk).forEach(function(b){var pay=1,ok=true;L.forEach(function(l){var pr=l.bk[b];if(pr==null||l.ps*payout(pr)-1<PZ.minEdge){ok=false;return}pay*=payout(pr)});
    if(ok&&(!best||pay>best.pay))best={book:b,pay:pay}});return best}
function pzPick(day,rows,kept,openOnly){ // tonight's ideas: the best three-leg and the best two two-leg parlays, ranked by edge over payout, no player used twice
  var legs=pzLegs(day,rows,openOnly),used={},combos=[];(kept||[]).forEach(function(k){k.legs.forEach(function(l){used[l.p]=1})});
  legs=legs.filter(function(l){return !used[l.p]});var n=legs.length;
  function add(ix){var L=ix.map(function(i){return legs[i]}),gs={};for(var i=0;i<L.length;i++){if(gs[L[i].g])return;gs[L[i].g]=1}
    var px=pzPrice(L);if(!px)return;var P=1;L.forEach(function(l){P*=l.ps});var ev=P*px.pay-1;if(ev<=0)return;combos.push({L:L,P:P,pay:px.pay,book:px.book,ev:ev,ks:ev/(px.pay-1)})}
  for(var i=0;i<n;i++)for(var j=i+1;j<n;j++){add([i,j]);for(var k=j+1;k<n;k++)add([i,j,k])}
  combos.sort(function(a,b){return b.ks-a.ks});
  var want={2:PZ.two,3:PZ.three},have={2:0,3:0};(kept||[]).forEach(function(k){have[k.legs.length]=(have[k.legs.length]||0)+1});var out=[];
  [3,2].forEach(function(sz){combos.forEach(function(c){if(c.L.length!==sz||have[sz]>=want[sz])return;if(c.L.some(function(l){return used[l.p]}))return;
    c.L.forEach(function(l){used[l.p]=1});have[sz]++;out.push(c)})});
  return out.map(function(c){var ts=null;c.L.forEach(function(l){if(!ts||l.ts<ts)ts=l.ts});
    return{legs:c.L.map(function(l){return{p:l.p,n:l.r.name,t:l.r.t,o:l.r.opp,side:l.side,line:l.line,price:l.bk[c.book],ps:+l.ps.toFixed(4)}}),book:c.book,price:amer(c.pay),P:+c.P.toFixed(4),ev:+c.ev.toFixed(4),ts:ts}})}
function pzUnits(z){var pay=payout(z.price),f=(z.P*pay-1)/(pay-1);if(!(f>0))return 0;return Math.min(PZ.ucap,Math.max(PZ.umin,Math.round(f*100*PZ.frac/.05)*.05))}
function pzIdeas(day,rows){var sv=((D.locks||{})[day]||{}).pz,by={},one=S.book&&!S.bookOff?S.book:null;rows.forEach(function(r){by[r.p]=r});
  function tracked(rs){return sv&&sv.length?sv.map(function(z){return Object.assign({saved:1},z)}):pzPick(day,rs,[],false)}
  var list;
  if(!one)list=tracked(rows);
  else{ // one book chosen: the tracked ideas priced at that book first, then any more that book's own prices allow
    var keep=S.book;S.book="";var base=tracked(slate(day)).filter(function(z){return z.book===keep});S.book=keep;
    var key=function(z){return z.legs.map(function(l){return l.p+l.side+l.line}).sort().join()},seen={};base.forEach(function(z){seen[key(z)]=1});
    list=base.concat(pzPick(day,rows,[],false).filter(function(z){return !seen[key(z)]}).map(function(z){z.extra=1;return z}))}
  list.forEach(function(z){var w=1,open=0;z.legs.forEach(function(l){var r=by[l.p],act=r?shotAct(r):null,g=shotGrade(l.side,l.line,act);l.act=act?act[0]:null;l.g=g;if(g===-1)w=-1;else if(g==null&&w>0){w=0;open=1}});
    z.win=w===-1?-1:open?null:1;z.u=z.win==null?null:z.win>0?payout(z.price)-1:-1;z.units=pzUnits(z)});
  return list}
function pzLegTxt(l){return l.side==="u"?"Under "+l.line+" shots":l.line%1?Math.ceil(l.line)+"+ shots":"Over "+l.line+" shots"}
function pzHtml(day,rows){var list=pzIdeas(day,rows);PZV=list;var gr=list.filter(function(z){return z.win!=null}),u=0,w=0;gr.forEach(function(z){u+=z.u;if(z.win>0)w++});
  function card(z,i){var pay=payout(z.price);
    return '<div class="pzc'+(z.win>0?" won":z.win<0?" lost":"")+'"><div class="pzh"><b>'+z.legs.length+'-leg</b> <span class="o">at</span> '+esc(z.book)+' <b class="pzp">'+fmtP(z.price)+'</b>'+
(z.extra?'<span class="tag">'+esc(z.book).toUpperCase()+' ONLY</span>':'')+
      (z.win!=null?'<span class="res '+(z.win>0?"m":"x")+'">'+(z.win>0?"WON":"LOST")+'</span>':z.legs.some(function(l){return l.act!=null})?'<span class="res live">LIVE</span>':'')+'</div>'+
      '<div class="pzl">'+z.legs.map(function(l){return '<div class="'+(l.g>0?"lw":l.g<0?"ll":"")+'"><span class="pick" data-player="'+l.p+'"><b>'+esc(l.n)+'</b></span> <span class="o">'+esc(l.t)+'</span> <span>'+pzLegTxt(l)+'</span><span class="o">'+fmtP(l.price)+' · '+p1(l.ps)+'</span>'+(l.act!=null?'<i>'+l.act+'</i>':'')+'</div>'}).join("")+'</div>'+
      '<div class="pzf"><span>Chance <b>'+p1(z.P)+'</b></span><span>Fair <b>'+fairOdds(z.P)+'</b></span><span>Edge <b class="'+(z.ev>0?"bup":"bdn")+'">'+(z.ev>0?"+":"")+Math.round(z.ev*100)+'%</b></span><span>Stake <b>'+(z.units?z.units.toFixed(2)+'u':'–')+'</b></span>'+
      (z.u!=null?'<span>Result <b class="'+(z.u>0?"bup":"bdn")+'">'+(z.u>=0?"+":"−")+Math.abs(z.u).toFixed(2)+'u</b></span>':'<button class="btn2 pzadd" data-pz="'+i+'">+ Add to My bets</button>')+'</div></div>'}
  var bkNote=S.book&&!S.bookOff?'<p class="note"><b>Showing '+esc(S.book)+' only:</b> the tracked ideas priced at '+esc(S.book)+' first, then any more its own prices allow (marked '+esc(S.book).toUpperCase()+' ONLY, not tracked). The full tracked list is under Best of all books.</p>':'';
  return '<section class="panel"><div class="phead"><h2>Parlay ideas</h2><div class="pickers">'+(gr.length?'<span class="tag nt'+(u>0?" w":u<0?" l":"")+'">'+w+' of '+gr.length+' · '+(u>=0?"+":"−")+Math.abs(u).toFixed(2)+'u</span>':'')+'<span class="tag nt">experiment · not in net units</span></div></div>'+bkNote+
    '<p class="note">Shot legs that each beat their own price, one a player and each from a different game, so the book pays the full multiplied price and the legs do not lean on each other. A leg is a main-line over or under with a 45% or better chance, or a ladder rung (one or two above the line) with 30% or better, each 3% to 25% over its price. Each idea is priced at the one book that posts every leg and pays the most, with every leg 3% or more over its price at that book, so choosing that book in the Book menu shows the same idea. The chance multiplies the legs\' chances; edges compound, and so do misses, so the stake is an eighth of Kelly, 0.1u to 0.5u. The ideas lock when their first game starts. Tracked on the Tracker, left out of the net units.</p>'+
    (list.length?'<div class="pzgrid">'+list.map(card).join("")+'</div>':'<p class="empty">No combination of legs beats its price at a single book on this slate.</p>')+'</section>'}
var PZV=[];
function pzAdd(i){var z=PZV[i];if(!z)return;var day=S.day,at=new Date().toISOString(),by={};slate(day).forEach(function(r){by[r.p]=r});
  var legs=z.legs.map(function(l){var r=by[l.p];return{id:betId(),at:at,d:day,p:l.p,nm:l.n,t:l.t,opp:r?r.opp:(l.o||""),home:r?(r.home?1:0):null,m:l.side,line:l.line,price:l.price,price0:l.price,book:z.book,u:1,res:"auto"}});
  S.bets.push({id:betId(),at:at,d:day,legs:legs,nm:"Parlay",m:"par",book:z.book,price:z.price,price0:z.price,u:z.units||.2,res:"auto"});saveBets();betCount();toast("Parlay added to My bets: "+z.legs.length+" legs at "+fmtP(z.price)+" · "+z.book)}
function pzRecord(season,lab){ // every finished night's ideas, one unit each at the saved price
  var days={};Object.keys(D.locks||{}).forEach(function(d){if(((D.locks[d]||{}).pz||[]).length)days[d]=1});
  Object.keys(D.odds||{}).forEach(function(k){var o=D.odds[k];if(o&&o.sa&&o.sa.length)days[k.slice(0,10)]=1});
  var keepB=S.book;S.book="";var R={n:0,w:0,u:0,days:[]};
  Object.keys(days).sort().forEach(function(d){if(!D.games.some(function(g){return g.d===d&&g.s===season}))return;
    var l=pzIdeas(d,slate(d)).filter(function(z){return z.win!=null});if(!l.length)return;var x={d:d,l:l,u:0,w:0,lock:((D.locks||{})[d]||{}).pz?1:0};
    l.forEach(function(z){R.n++;x.u+=z.u;if(z.win>0){R.w++;x.w++}});R.u+=x.u;x.run=R.u;R.days.push(x)});
  S.book=keepB;R.days.reverse();
  var h='<section class="panel"><div class="phead"><h2>Parlay ideas record · '+lab+'</h2></div>';
  if(!R.n)return h+'<p class="note">No finished night has a parlay idea yet. They need alternate-line prices, which are kept for about ten days.</p></section>';
  function usd(u){return (u<0?"−$":"$")+Math.abs(u*S.unit).toFixed(2)}
  return h+'<p class="note">Every Parlay idea on a finished night, one unit each at its price (the suggested stakes are much smaller). Days marked LOCKED use the ideas saved as their first game started; earlier nights are replayed on the stored lines. An experiment, left out of the net units.</p>'+
    '<div class="kv"><span>Parlays <b>'+R.w+' of '+R.n+'</b> · '+pct(R.w,R.n)+'</span><span>Units <b class="'+(R.u>0?"bup":R.u<0?"bdn":"")+'">'+(R.u>=0?"+":"")+R.u.toFixed(2)+'</b></span><span>Profit <b>'+usd(R.u)+'</b></span><span>ROI (return per bet) '+pill(R.u/R.n)+'</span><span>Nights <b>'+R.days.length+'</b></span></div>'+
    '<div class="tw"><table><thead><tr><th>Day</th><th class="n">Parlays</th><th class="n">Won</th><th class="n">Units</th><th class="n">Running</th><th>The parlays</th></tr></thead><tbody>'+
    R.days.slice(0,S.trkN).map(function(x){return '<tr><td>'+fmtD(x.d)+", "+x.d.slice(0,4)+(x.lock?' <span class="tag">LOCKED</span>':' <span class="o">replayed</span>')+'</td><td class="n">'+x.l.length+'</td><td class="n"><b>'+x.w+'</b></td><td class="n">'+pill2(x.u)+'</td><td class="n"><b>'+usd(x.run)+'</b></td><td class="cell"><div class="tlist">'+
      x.l.map(function(z){return '<span class="tl"><b>'+z.legs.map(function(l){return esc(l.n.split(" ").pop())+' '+pzLegTxt(l).replace(" shots","")+(l.g>0?" ✓":l.g<0?" ✗":"")}).join(" + ")+'</b><span class="o"><span class="tlr">'+fmtP(z.price)+' '+esc(bkAb(z.book))+'</span><span class="tlr">chance '+p1(z.P)+'</span></span><span class="res '+(z.win>0?"m":"x")+'">'+(z.win>0?"WON":"LOST")+'</span></span>'}).join("")+'</div></td></tr>'}).join("")+'</tbody></table></div></section>'}
/* ---- a bet's chance and edge, from the same numbers the tables use: the leg chances multiplied for a parlay ---- */
var BCD=0; // set when a bet's saved chance changed, so My bets is written back to the browser
function legChance(l){ // the chance a bet (or one leg) is worth, kept on the bet up to puck drop: once the game starts the saved figure stands, so a price list that changes or drops him later cannot erase it
  var c=BSL[l.d];if(!c||c.at!==D.built+"|"+(BSL.tick||0)){var by={};try{slate(l.d).forEach(function(r){by[r.p]=r})}catch(_){}c=BSL[l.d]={at:D.built+"|"+(BSL.tick||0),by:by}}
  var r=c.by[l.p],live=legLive(l,r),m=r&&r.info&&r.info.m,started=!r||m.g||(m.ts&&Date.parse(m.ts)<=Date.now())||/LIVE|CRIT|OFF|FINAL/.test(m.st||"");
  if(started)return l.pc!=null?l.pc:live;
  if(live!=null){var v=+live.toFixed(4);if(l.pc!==v){l.pc=v;BCD=1}}return live}
function legLive(l,r){if(!r)return null;if(l.m==="g")return fairP(r);var h=r.sh;if(!h||r.xs==null||l.line==null)return null;
  var po=l.line===h.line?(h.fairO!=null?SP.w*nbOver(r.xs,h.line)+(1-SP.w)*h.fairO:nbOver(r.xs,h.line)):l.line>h.line?rungChance(r,Math.ceil(l.line)):nbOver(r.xs,l.line);
  return l.m==="u"?1-po:po}
function betChance(b){if(b.man)return null;if(!b.legs)return legChance(b);return parChance(b.legs)} // a parlay: the legs' chances multiplied, with the allowance for legs in the same game that move together
/* ---- Closing price: the price at the last odds look before puck drop. Taken from the feed while it still holds the game and kept on the bet,
   so it outlasts the feed. Measured at the bet's own book when that book had him, otherwise the best price anywhere. ---- */
function legClose(l,bk){var pr={};try{pr=legPrices(l);if(l.m==="g"&&!Object.keys(pr).length){var r=legRow(l);if(r&&r.px&&r.px.price!=null&&r.px.book)pr[r.px.book]=r.px.price}}catch(_){}var v=null,b=null; // a goal pick locked at puck drop keeps only its best price
  if(bk&&pr[bk]!=null){v=pr[bk];b=bk}else Object.keys(pr).forEach(function(k){if(pr[k]!=null&&(v==null||payout(pr[k])>payout(v))){v=pr[k];b=k}});
  if(v!=null&&(l.cp!==v||l.cpb!==b)){l.cp=v;l.cpb=b;BCD=1}return l.cp!=null?{price:l.cp,book:l.cpb}:null}
function betClose(b){if(b.man)return null; // {dec, price, book, same}: same is 1 when it was read at the book the bet was placed at
  if(!b.legs){var c=legClose(b,b.book);return c?{dec:payout(c.price),price:c.price,book:c.book,same:c.book===b.book}:null}
  var dec=1,same=1;for(var i=0;i<b.legs.length;i++){var l=b.legs[i],bk=b.book||l.book,c=legClose(l,bk);if(!c)return null;dec*=payout(c.price);if(c.book!==bk)same=0}
  return{dec:dec,price:amer(dec),book:same?b.book:"",same:same}}
function betClv(b){var c=b.man?null:betClose(b);return c?payout(b.price)/c.dec-1:null} // above zero: your price paid more than the closing one
var CLVA=0; // the first render each visit fills the closing prices of the last two weeks of bets; after that only the last two nights are refreshed
function clvSweep(){var td=todayET(),lim=CLVA?1:14;CLVA=1;S.bets.forEach(function(b){if(!b.man&&days(b.d,td)<=lim)try{betClose(b)}catch(_){}})}
/* ---- Parlay builder: a slip in the corner that any price can feed. It prices the ticket at one book, works out the model's chance of every leg landing
   (with an allowance for legs that move together) and the edge, with or without a profit boost. ----
   How often two legs land together against what their separate chances say, measured on 2024-25 to 2026-27 games:
   shots overs: linemates 6% more often, other teammates about the same, opponents 2% less; goals: linemates 17% more, other teammates 7% more, opponents 5% more. */
var PCO={sl:1.06,st:1,so:.98,gl:1.17,gt:1.07,go:1.05};
function legRow(l){legChance(l);var c=BSL[l.d];return c&&c.by?c.by[l.p]:null}
function legPrices(l){var r=legRow(l),out={};if(!r)return out;
  if(l.m==="g"){var q=r.px&&r.px.all||{};Object.keys(q).forEach(function(b){out[b]=q[b]});return out}
  var h=r.sh;function main(all){Object.keys(all||{}).forEach(function(lb){var i=lb.lastIndexOf(" · ");if(i>0&&+lb.slice(i+3)===l.line&&out[lb.slice(0,i)]==null)out[lb.slice(0,i)]=all[lb]})}
  if(h)main(l.m==="o"?h.allO:h.allU);
  if(l.m==="o"){var a=altOf(r.info.o,r.name)[l.line];if(a&&a.all)Object.keys(a.all).forEach(function(b){if(out[b]==null)out[b]=a.all[b]})}
  return out}
function pairF(a,b,pa,pb){var ra=legRow(a),rb=legRow(b);if(!ra||!rb||ra.info.key!==rb.info.key)return 1;
  var same=ra.t===rb.t,mates=same&&((IX.P[a.p]||{}).mates||[]).indexOf(b.p)>=0;
  if(a.m==="g"&&b.m==="g")return same?(mates?PCO.gl:PCO.gt):PCO.go;
  if(a.m!=="g"&&b.m!=="g"){var r=same?(mates?PCO.sl:PCO.st):PCO.so,qa=a.m==="o"?pa:1-pa,qb=b.m==="o"?pb:1-pb,jo=r*qa*qb,
    j=a.m==="o"&&b.m==="o"?jo:a.m==="o"?qa-jo:b.m==="o"?qb-jo:1-qa-qb+jo;return pa*pb>0?Math.max(0,j)/(pa*pb):1}
  return 1}
function parChance(L){var ps=L.map(legChance);if(ps.some(function(q){return q==null}))return null;var P=1,lo=1;ps.forEach(function(q){P*=q;lo=Math.min(lo,q)});
  for(var i=0;i<L.length;i++)for(var j=i+1;j<L.length;j++)P*=pairF(L[i],L[j],ps[i],ps[j]);return Math.min(P,lo)}
var PB=(function(){try{return JSON.parse(localStorage.getItem("golParlay"))||null}catch(_){return null}})()||{legs:[],book:"FanDuel",boost:0,units:.3,open:false};
function savePB(){try{localStorage.setItem("golParlay",JSON.stringify(PB))}catch(_){}}
function pbAdd(bet,nm){if(!bet)return;var k=bet.split("|"),l={p:+k[0],d:k[1],m:k[2],line:k[3]===""?null:+k[3],nm:pname(+k[0])};
  if(PB.legs.some(function(x){return x.p===l.p&&x.d===l.d})){toast(l.nm+" is already in the parlay. Remove that leg first to swap it.");return}
  var r=legRow(l);if(r){l.t=r.t;l.opp=r.opp;l.home=r.home?1:0}
  PB.legs.push(l);savePB();toast("Parlay: added "+l.nm+" · "+betWhat(l)+" · "+PB.legs.length+" leg"+(PB.legs.length===1?"":"s"));renderSlip()}
function pbCalc(){var L=PB.legs,bk=PB.book,d=1,miss=0,warn=[],sg={},now=Date.now();
  L.forEach(function(l){var pr=legPrices(l)[bk];l._pr=pr==null?null:pr;if(pr==null)miss++;else d*=payout(pr);l._ch=legChance(l);l._ev=l._ch!=null&&pr!=null?l._ch*payout(pr)-1:null;
    var r=legRow(l);if(r){var m=r.info.m;l._st=!!(m.g||(m.ts&&Date.parse(m.ts)<=now));(sg[r.info.key]=sg[r.info.key]||[]).push(l)}});
  var P=L.length?parChance(L):null,same=Object.keys(sg).filter(function(k){return sg[k].length>1});
  if(same.length)warn.push("Some legs share a game, so this is a same-game parlay. Books shave those well below the multiplied price (FanDuel paid +1436 on a pair that multiplied to +1832), usually by more than the legs really move together. Type the slip's own price into My bets after adding.");
  same.forEach(function(k){var g=sg[k];for(var i=0;i<g.length;i++)for(var j=i+1;j<g.length;j++){var f=pairF(g[i],g[j],g[i]._ch||.5,g[j]._ch||.5);if(Math.abs(f-1)>=.02)warn.push(g[i].nm+" and "+g[j].nm+": these land together about "+Math.abs(Math.round((f-1)*100))+"% "+(f>1?"more":"less")+" often than their separate chances say; the chance allows for it.")}});
  L.forEach(function(l){if(l._st)warn.push(l.nm+": his game has started, so the pre-game price is gone.");else if(l._ev!=null&&l._ev<.03)warn.push(l.nm+" "+betWhat(l)+" is "+(l._ev>=0?"only +":"−")+Math.abs(Math.round(l._ev*100))+"% at "+bk+": under the +3% a leg should carry.")});
  if(L.length===1)warn.push("One leg is a single, not a parlay.");
  var res={P:P,d:miss?null:d,miss:miss,warn:warn};
  if(res.d&&P!=null){var bo=(+PB.boost||0)/100;res.ev=P*d-1;res.bd=1+(d-1)*(1+bo);res.bev=P*res.bd-1;res.be=P>0?(1/P-d)/(d-1):null}
  return res}
function slipBooks(){var m={};PB.legs.forEach(function(l){Object.keys(legPrices(l)).forEach(function(b){m[b]=(m[b]||0)+1})});var n=PB.legs.length;
  var full=Object.keys(m).filter(function(b){return m[b]===n}),rest=bookList().filter(function(b){return full.indexOf(b)<0});if(full.indexOf(PB.book)<0&&rest.indexOf(PB.book)<0)rest.unshift(PB.book);return{full:full,rest:rest}}
function renderSlip(){if(typeof document==="undefined"||!document.body||!D)return;var el=document.getElementById("slip");if(!el){el=document.createElement("div");el.id="slip";el.className="slip";document.body.appendChild(el)}
  var n=PB.legs.length,c=n?pbCalc():null;
  if(!PB.open){el.innerHTML='<button class="slipchip" type="button" id="pbTog">Parlay'+(n?' · '+n+' leg'+(n===1?'':'s')+(c&&c.d?' · '+fmtP(amer(PB.boost>0?c.bd:c.d)):''):' builder')+'</button>';return}
  var B=slipBooks(),bo=+PB.boost>0;
  function T(a,b,s,cls){return '<div class="pbt"><small>'+a+'</small><b'+(cls?' class="'+cls+'"':'')+'>'+b+'</b><span>'+s+'</span></div>'}
  var h='<div class="slipbox" role="dialog" aria-label="Parlay builder"><div class="sliph"><h3>Parlay builder</h3><button class="pm-x sm" type="button" id="pbX" aria-label="Close">×</button></div>'+
    '<div class="slipctl"><label class="f">Book <select id="pbBook" class="bsel">'+(B.full.length?'<optgroup label="Prices every leg">'+B.full.map(function(b){return '<option'+(b===PB.book?' selected':'')+'>'+esc(b)+'</option>'}).join("")+'</optgroup>':'')+'<optgroup label="'+(B.full.length?"Missing a leg":"Books")+'">'+B.rest.map(function(b){return '<option'+(b===PB.book?' selected':'')+'>'+esc(b)+'</option>'}).join("")+'</optgroup></select></label>'+
    '<label class="f">Boost <input type="text" inputmode="decimal" id="pbBoost" class="pxin" value="'+(PB.boost||"")+'" placeholder="0">%</label><label class="f">Units <input type="text" inputmode="decimal" id="pbUnits" class="pxin bun" value="'+PB.units+'"></label></div>';
  if(!n)h+='<p class="note">Click any price on the page and choose <b>+ Add to parlay</b>. Legs from different games pay the full multiplied price; the slip shows each leg\'s edge at the book you pick.</p>';
  else{h+='<ul class="pbl">'+PB.legs.map(function(l,i){return '<li><span class="pbn"><b>'+esc(l.nm)+'</b> <span class="o">'+esc(betWhat(l))+(l.d!==S.day?' · '+fmtD(l.d):'')+'</span></span><span class="o" title="Chance">'+(l._ch==null?"–":p1(l._ch))+'</span><span>'+(l._pr==null?'<span class="o">none</span>':'<b>'+fmtP(l._pr)+'</b>')+'</span><span class="'+(l._ev==null?"o":l._ev>=.03?"bup":l._ev>=0?"o":"bdn")+'">'+(l._ev==null?"–":(l._ev>=0?"+":"−")+Math.abs(Math.round(l._ev*100))+'%')+'</span><button class="bdel" type="button" data-pbdel="'+i+'" aria-label="Remove leg">×</button></li>'}).join("")+'</ul>';
    if(c.miss)h+='<p class="note">'+c.miss+' leg'+(c.miss===1?' has':'s have')+' no '+esc(PB.book)+' price. Pick another book or remove '+(c.miss===1?'it':'them')+'.</p>';
    else if(c.P!=null){var be=c.be==null?"–":c.be<=0?"none":Math.ceil(c.be*100)+"%";
      h+='<div class="pbtiles">'+T(esc(PB.book)+" price",fmtP(amer(c.d)),"legs multiplied")+T("Chance",p1(c.P),"fair "+fairOdds(c.P))+T("Edge",(c.ev>=0?"+":"−")+Math.abs(Math.round(c.ev*100))+"%","chance × price − 1",c.ev>=0?"bup":"bdn")+
        (bo?T("With "+PB.boost+"% boost",fmtP(amer(c.bd))+' <i class="'+(c.bev>=0?"bup":"bdn")+'">'+(c.bev>=0?"+":"−")+Math.abs(Math.round(c.bev*100))+'%</i>',"break-even boost "+be):T("Boost to break even",be,c.be!=null&&c.be<=0?"already a fair bet":"profit boost for edge 0"))+'</div>';
      var u=+PB.units||0,w=u*((bo?c.bd:c.d)-1);h+='<p class="pbw">'+u+'u to win <b>'+w.toFixed(2)+'u</b> · $'+(u*S.unit).toFixed(0)+' to win $'+(w*S.unit).toFixed(2)+'</p>'}
    if(c.warn.length)h+='<ul class="pbwarn">'+c.warn.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul>';
    h+='<div class="pbact"><button class="btn2" type="button" id="pbAdd"'+(c.d&&c.P!=null?'':' disabled')+'>Add to My bets</button><button class="btn2" type="button" id="pbClear">Clear</button></div>'}
  el.innerHTML=h+'</div>'}
function pbLog(){var c=pbCalc();if(!c.d)return;var at=new Date().toISOString(),bk=PB.book,day="";
  var legs=PB.legs.map(function(l){if(l.d>day)day=l.d;return{id:betId(),at:at,d:l.d,p:l.p,nm:l.nm,t:l.t||"",opp:l.opp||"",home:l.home==null?null:l.home,m:l.m,line:l.line,price:l._pr,price0:l._pr,book:bk,u:1,res:"auto",pc:l._ch==null?undefined:+l._ch.toFixed(4)}});
  var price=amer(+PB.boost>0?c.bd:c.d);
  S.bets.push({id:betId(),at:at,d:day,legs:legs,nm:"Parlay",m:"par",book:bk,price:price,price0:amer(c.d),u:+PB.units||.3,res:"auto"});saveBets();betCount();
  toast("Parlay added to My bets: "+legs.length+" legs at "+fmtP(price)+" · "+bk+(c.warn.some(function(x){return /same-game/.test(x)})?". Same-game: type the slip's price into My bets.":""));PB.legs=[];PB.open=false;savePB();renderSlip();if(S.tab==="bets")render()}


