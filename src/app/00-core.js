

(function(){
"use strict";
var D=null,G=[],IX=null;
var S={tab:"picks",po:"all",ssn:"all",n:0,day:null,rank:"blend",pos:"all",minP:.25,luSort:"lines",gcSort:"vs",gcN:6,unit:10,book:"",mkt:1,topN:12,slateAll:0,a:null,b:null,player:null,q:"",ldTeam:"",ldPos:"all",ldMin:5,logTeam:"",logN:30,trkN:30,goalie:{},px:{},sort:{}};
var $=function(id){return document.getElementById(id)};
var view=$("view");
/* ---- the model's constants. Fitted on 2024-25 and 2025-26 (every skater in every game, about 100,000 player-games),
   reading each game only from what had been played before it. See the Tracker tab for how it has done since. ---- */
var SG={gm:.98,k:7200,w:.3,b:[-.1174,1.013,.0396,1.0254,.1433,.0814],b0:[-.1071,1.1363,.0398,1.0235],role:.5,roleFrom:"2026-10-08",alpha:.06,ladder:1,volFrom:"2026-10-14",volK:2000}; // shots on goal: fitted on 2024-25, checked on 2025-26
var C={gm:.99,   // each older game counts 1% less than the one after it (half weight about 70 games back)
       gt:.92,   // ice time looks back much less far: half weight about 8 games back
       k1:600,   // seconds of league-average even-strength shooting mixed into every player's rate
       k2:800,   // the same for the power play
       m:30,     // expected goals of league-average finishing mixed into a player's goals-per-expected-goal
       ke:20,    // games of league-average empty-net scoring
       kt:1,     // games of league-average ice time
       KT:10,KG:100,tDecay:.97,gDecay:.98,
       b:{one:-.0969,home:.0606,oxga:.7966,gk:.6436,ob2b:.0396,b2b:-.0719},
       toi:.3075,    // players who get more ice than 15 minutes score more than their rates alone say, and those with less score less
       mates:.0778,  // weight on linemates' playmaking (primary assists per minute against the typical forward's)
       ma:1.709e-4,maNone:2.0e-4,
       /* Nightly Picks. The model's chance is averaged with the market's before any edge is counted, because the market knows
          things the model does not. The market's chance is the middle price across books with the bookmaker margin taken out:
          over the first 21 games of 2026-27 the middle price implied 1.16 goals for every one scored. Both numbers should be
          re-measured once a few hundred games of prices are stored. */
       np:{w:.5,vig:1.15,minP:.15,books:3,out:.85,cap:5,
         /* From Oct 9 2026 the market's chance comes from the middle price raised to a power rather than divided by a flat 1.15: books take a far bigger cut
            on long shots than on likely scorers (over Sep 29-Oct 6, a unit at the best price on players the books put under 10% came back 0.77, against 1.06
            the flat cut implied), so the flat cut made long shots look like value. The power was fitted on those 1,806 priced skaters. Shots are untouched. */
         pow:1.1133,powFrom:"2026-10-09"}};
function mktChance(mid,day){return Math.min(.95,day>=C.np.powFrom?Math.pow(mid,C.np.pow):mid/C.np.vig)} // a goal price's chance with the books' cut taken out
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function pname(p){var x=D.players[p];return x?x[0]:"#"+p}
function ppos(p){var x=D.players[p];return x?x[1]:""}
function isD(p){return ppos(p)==="D"}
function nm(p){return esc(pname(p))}
function pct(w,n){return n?Math.round(100*w/n)+"%":"–"}
function p1(x){return (100*x).toFixed(1)+"%"}
function f1(x){return x==null||isNaN(x)?"–":x.toFixed(1)}
function f2(x){return x==null||isNaN(x)?"–":x.toFixed(2)}
function mmss(s){s=Math.round(s);return Math.floor(s/60)+":"+("0"+(s%60)).slice(-2)}
function fmtClock(iso){try{return new Date(iso).toLocaleTimeString("en-US",{timeZone:"America/New_York",hour:"numeric",minute:"2-digit"})+" ET"}catch(_){return iso}}
function fmtD(d){var m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return m[+d.slice(5,7)-1]+" "+(+d.slice(8))}
function days(a,b){return Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(a+"T12:00:00Z"))/864e5)}
function todayET(){ // the hockey day: it turns over at 6am Eastern, so a late game still belongs to the night it started
  try{return new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(Date.now()-6*36e5))}catch(_){return new Date().toISOString().slice(0,10)}}
function opp(g,t){return g.h===t?g.a:g.h}
function teams(){var s={};D.games.forEach(function(g){s[g.h]=1;s[g.a]=1});return Object.keys(s).sort()}
function lg(t){return '<img class="tlogo" alt="" loading="lazy" src="https://assets.nhle.com/logos/nhl/svg/'+t+'_dark.svg" onerror="this.remove()">'}
function tmL(t){return '<span class="tml">'+lg(t)+t+'</span>'}
function vsL(a,b){return tmL(a)+' <span class="at">@</span> '+tmL(b)}
function fmtP(x){return x==null?"–":(x>0?"+":"")+x}
function payout(price){return price>0?1+price/100:1+100/-price}
function breakEven(price){return 1/payout(price)}
function fairOdds(p){return p>0&&p<1?fmtP(p<=.5?Math.round((1/p-1)*100/5)*5:-Math.round(p/(1-p)*100/5)*5):"–"}
/* Value score: the edge divided by the payout, per 100. It is the share of a bankroll a bettor sizing by edge would stake,
   so a fair price on a likely scorer ranks above the same percentage edge on a long shot, where a small error in the
   estimate matters most. This is the "blend" of likelihood and value. */
function valScore(p,pay){return (p*pay-1)/(pay-1)*100}
var NN={},NNn=0; // names are matched thousands of times a render: each one is cleaned once and remembered
function normName(s){s=String(s||"");var v=NN[s];if(v!==undefined)return v;if(++NNn>30000){NN={};NNn=1}
  return NN[s]=s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/\b(jr|sr|ii|iii)\b/g,"").replace(/[^a-z]/g,"")}
function nameIx(a){ // a price list's rows by cleaned name, built once per list: the first row for a name wins, as the old loops did
  if(!a._ix){var m={};for(var i=0;i<a.length;i++){var k=normName(a[i][0]);if(!(k in m))m[k]=i}try{Object.defineProperty(a,"_ix",{value:m})}catch(_){return m}}return a._ix}
function level(p){return p>=.40?4:p>=.35?3:p>=.30?2:p>=.25?1:0}
function chev(lv,cls){var s='<svg class="chev lv'+lv+' '+(cls||"")+'" viewBox="0 0 86 28" aria-hidden="true">';
  for(var i=0;i<4;i++)s+='<polyline points="'+(8+i*20)+',4 '+(20+i*20)+',14 '+(8+i*20)+',24"'+(i<lv?' class="on"':'')+'/>';return s+'</svg>'}

/* ---- the index: one pass through every game in date order. Before each game it writes down what the model would have
   said about every skater who dressed (PRE), then adds the game to the running totals. What is left at the end is the
   state used for games still to be played. ---- */
