/* Vuurklas live-dia's voor de lesmaker: peiling, leerdoelencheck, quiz (tegen elkaar), 3D-eiland.
   Leerlingen doen mee via doe.html met een code van 4 letters. Alleen anonieme of zelfgekozen bijnamen gaan online. */
'use strict';
const LDB='https://vuurklas-b9b6c-default-rtdb.europe-west1.firebasedatabase.app';
const LZK=['#1f5fbf','#e8590c','#2b8a3e','#7048e8'],LZL=['A','B','C','D'];
const LIVE_TYPES=['peiling','doelcheck','quiz','eiland'];
const LIVE_SJ={
  peiling:{naam:'Peiling',groep:'standaard',uit:'Anonieme meerkeuzevraag, uitslag pas na jouw klik',maak:()=>({type:'peiling',fase:'Samen',titel:'Wat vind jij?',opties:['Eens','Beetje','Oneens']})},
  doelcheck:{naam:'Leerdoelencheck',groep:'standaard',uit:'Per leerdoel: snap ik, bijna, nog niet (anoniem). Haalt je leerdoelen vanzelf op',maak:()=>({type:'doelcheck',fase:'Afsluiten',titel:'Hoe ver ben jij?'})},
  quiz:{naam:'Quiz',groep:'spel',vorm:'Tegen elkaar',uit:'Zoals Kahoot: snel en goed = meer punten, ranglijst',maak:()=>({type:'quiz',fase:'Samen',titel:'Quiz',tijd:20,namen:'schuil',vragen:[{t:'Vraag 1',o:['Antwoord A','Antwoord B','Antwoord C','Antwoord D'],g:0,n:''}]})},
  eiland:{naam:'3D-eiland',groep:'spel',vorm:'Tegen elkaar',uit:'Iedereen loopt met een bol naar het antwoord op een 3D-eiland',maak:()=>({type:'eiland',fase:'Samen',titel:'Loop naar je antwoord',tijd:20,vragen:[{t:'Vraag 1',o:['Antwoord A','Antwoord B','Antwoord C','Antwoord D'],g:0,n:''}]})}
};
const BN1=['Snelle','Slimme','Stille','Vrolijke','Dappere','Rustige','Koele','Gouden','Blije','Sterke','Vlugge','Wijze','Zilveren','Taaie'];

/* ---------- voorbeeld in de editor ---------- */
function tekenLiveVoorbeeld(st,d){
  const S=LIVE_SJ[d.type];const vak=h('div','vak');const w=h('div','twee');w.style.height='100%';
  const l=h('div','pan');l.style.display='flex';l.style.flexDirection='column';l.style.gap='14px';
  l.appendChild(h('div','kop',(S.groep==='spel'?'Spel':'Live')+(S.vorm?' · '+S.vorm:'')));
  l.appendChild(h('div','t34',S.naam));
  const info=d.type==='peiling'?(d.opties||[]).filter(Boolean).join(' / '):d.type==='doelcheck'?'Je leerdoelen komen er vanzelf in':(d.vragen||[]).length+' vragen · '+(d.tijd||20)+' s per vraag';
  l.appendChild(h('div','t24',info));
  if(d.type==='quiz')l.appendChild(h('div','t24',d.namen==='zelf'?'Leerlingen kiezen zelf een naam':'Leerlingen krijgen een schuilnaam'));
  const r=h('div','pan');r.style.display='flex';r.style.flexDirection='column';r.style.justifyContent='center';r.style.gap='10px';
  r.appendChild(h('div','t24','Leerlingen doen mee op'));r.appendChild(h('div','t34','vvuuren.github.io/vuurklas/doe'));r.appendChild(h('div','t24','Code en QR verschijnen bij Presenteren'));
  w.appendChild(l);w.appendChild(r);vak.appendChild(w);st.appendChild(vak);
}

/* ---------- editor-paneel ---------- */
function livePaneel(p,d){
  if(d.type==='peiling'){veld(p,'Vraag',d,'titel','lang');veld(p,'Antwoordopties (één per regel, max 6)',d,'opties','lijst');return}
  if(d.type==='doelcheck'){veld(p,'Titel',d,'titel');p.appendChild(h('div','uitleg','Leerlingen kiezen per leerdoel: snap ik, bijna of nog niet. Je leerdoelen komen van je dia Leerdoelen.'));return}
  veld(p,'Titel',d,'titel');
  veld(p,'Seconden per vraag',d,'tijd','getal');
  if(d.type==='quiz'){p.appendChild(h('label','','Namen van leerlingen'));const s=h('select');[['schuil','Schuilnaam (automatisch, niets persoonlijks online)'],['zelf','Zelf een naam of bijnaam kiezen (met filter)']].forEach(([v,t])=>{const o=h('option','',t);o.value=v;o.selected=(d.namen||'schuil')===v;s.appendChild(o)});s.onchange=()=>{d.namen=s.value;verander()};p.appendChild(s)}
  p.appendChild(h('label','','Vragen'));
  (d.vragen||[]).forEach((q,k)=>{const b=h('div');b.style.cssText='border:1px solid var(--line);border-radius:10px;padding:10px;margin:8px 0';
    const t=h('textarea');t.value=q.t;t.placeholder='Vraag '+(k+1);t.style.minHeight='50px';t.oninput=()=>{q.t=t.value;verander()};b.appendChild(t);
    q.o.forEach((o,j)=>{const r=h('div');r.style.cssText='display:flex;gap:6px;align-items:center;margin-top:6px';const rb=h('input');rb.type='radio';rb.name='g'+d.id+k;rb.checked=q.g===j;rb.title='Dit is het goede antwoord';rb.onchange=()=>{q.g=j;verander()};
      const lt=h('b','',LZL[j]);lt.style.cssText='width:24px;height:24px;border-radius:6px;color:#fff;display:flex;align-items:center;justify-content:center;flex:none;background:'+LZK[j];
      const i=h('input');i.type='text';i.value=o;i.style.flex='1';i.oninput=()=>{q.o[j]=i.value;verander()};r.appendChild(rb);r.appendChild(lt);r.appendChild(i);b.appendChild(r)});
    const n=h('input');n.type='text';n.value=q.n||'';n.placeholder='Uitleg na het antwoord (mag leeg)';n.style.marginTop='6px';n.oninput=()=>{q.n=n.value;verander()};b.appendChild(n);
    const rr=h('div','rij');rr.style.marginTop='6px';const x=h('button','weg','Vraag weg');x.onclick=()=>{d.vragen.splice(k,1);tekenPaneel();verander()};rr.appendChild(x);b.appendChild(rr);p.appendChild(b)});
  p.appendChild(h('div','uitleg','Rondje = goed antwoord. Lege opties worden niet getoond.'));
  const nb=h('button','','+ Vraag');nb.style.cssText='border:1px solid var(--line);background:#fff;border-radius:8px;padding:6px 10px;margin-top:6px';nb.onclick=()=>{d.vragen.push({t:'',o:['','','',''],g:0,n:''});tekenPaneel();verander()};p.appendChild(nb);
}

/* ---------- presenteren ---------- */
const LIVE={code:null,qr:'',spelers:{},punten:{},weg:new Set()};
function liveCode(){if(!LIVE.code){const L='ABCDEFGHJKLMNPRSTUVWXYZ';LIVE.code=Array.from({length:4},()=>L[Math.floor(Math.random()*L.length)]).join('');try{const q=qrcode(0,'M');q.addData('https://vvuuren.github.io/vuurklas/doe?c='+LIVE.code);q.make();LIVE.qr=q.createSvgTag({cellSize:4,margin:1,scalable:true})}catch(e){}}return LIVE.code}
function lput(pad,body,methode){return fetch(LDB+'/kamers/'+LIVE.code+pad+'.json',{method:methode||'PUT',body:body==null?undefined:JSON.stringify(body)}).then(r=>{if(!r.ok)throw new Error('Firebase '+r.status);return r}).catch(e=>{liveFout(e.message.includes('Firebase')?e.message+' (regels?)':'Geen verbinding');})}
function lget(pad){return fetch(LDB+'/kamers/'+LIVE.code+pad+'.json').then(r=>r.json()).catch(()=>null)}
function liveFout(t){const f=spel.st&&spel.st.querySelector('.lfout');if(f)f.textContent=t}
function filterOpties(o){return (o||[]).map((t,i)=>({t:(t||'').trim(),i})).filter(x=>x.t)}

function startLive(st,d){
  liveCode();stopLive();const L={d,st,stap:0,poll:null,klok:null};spel.live=L;
  st.querySelectorAll('.vak,.voet').forEach(e=>e.remove());
  const vak=h('div','vak lvak');st.appendChild(vak);const fout=h('div','lfout');fout.style.cssText='position:absolute;left:64px;bottom:14px;font-size:20px;color:var(--or)';st.appendChild(fout);
  if(d.type==='peiling')peilingStart(L);else if(d.type==='doelcheck')doelcheckStart(L);else if(d.type==='quiz')quizStart(L);else if(d.type==='eiland')eilandStart(L);
}
function stopLive(){const L=spel.live;if(!L)return;clearInterval(L.poll);clearInterval(L.klok);if(L.stop)L.stop();spel.live=null}
function liveVerder(){const L=spel.live;return L&&L.verder?L.verder():false}
function codeBlok(klein){const b=h('div','pan');b.style.cssText='display:flex;align-items:center;gap:24px;'+(klein?'padding:16px':'');const q=h('div');q.innerHTML=LIVE.qr;q.style.cssText='width:'+(klein?150:220)+'px;height:'+(klein?150:220)+'px;background:#fff;border-radius:10px;padding:6px;flex:none';b.appendChild(q);
  const t=h('div');t.appendChild(h('div','t24','Scan of ga naar vvuuren.github.io/vuurklas/doe'));const c=h('div','',LIVE.code);c.style.cssText='font-size:'+(klein?64:96)+'px;font-weight:700;letter-spacing:.12em';t.appendChild(c);b.appendChild(t);return b}
function balken(el,tellingen,labels,goed){el.innerHTML='';const tot=Math.max(1,tellingen.reduce((a,b)=>a+b,0));const g=h('div');g.style.cssText='display:flex;flex-direction:column;gap:14px;height:100%;justify-content:center';
  labels.forEach((lab,k)=>{const r=h('div');r.style.cssText='display:grid;grid-template-columns:330px 1fr 70px;gap:16px;align-items:center;font-size:28px'+(goed!=null&&goed!==k?';opacity:.4':'');r.appendChild(h('div','',lab));const bar=h('div');bar.style.cssText='height:44px;background:var(--panel2);border-radius:8px;overflow:hidden';const i=h('i');i.style.cssText='display:block;height:100%;width:0;transition:width .8s;background:'+(LZK[k%4]);bar.appendChild(i);r.appendChild(bar);r.appendChild(h('b','',tellingen[k]));g.appendChild(r);setTimeout(()=>i.style.width=(100*tellingen[k]/tot)+'%',30)});el.appendChild(g)}

/* peiling */
function peilingStart(L){const d=L.d,op=filterOpties(d.opties).slice(0,6),v=d.id;const vak=L.st.querySelector('.lvak');
  lput('/status',{vraag:v,label:'Peiling',tekst:d.titel,opties:op.map(x=>x.t)});
  const w=h('div','twee');w.style.height='100%';const links=h('div');links.style.cssText='display:flex;flex-direction:column;gap:20px';links.appendChild(codeBlok(true));const tel=h('div','pan t34','0 antwoorden');links.appendChild(tel);links.appendChild(h('div','t24','Klik of pijltje rechts: uitslag tonen'));const rechts=h('div','pan');w.appendChild(links);w.appendChild(rechts);vak.appendChild(w);
  let ant=[];const haal=()=>lget('/antwoorden').then(a=>{ant=Object.values(a||{}).filter(x=>x.v===v);tel.textContent=ant.length+' antwoord'+(ant.length===1?'':'en')});haal();L.poll=setInterval(haal,1500);
  L.verder=()=>{if(L.stap)return false;L.stap=1;haal().then(()=>{const t=op.map(x=>ant.filter(a=>a.a===x.i).length);rechts.style.gridColumn='1/-1';links.remove();balken(rechts,t,op.map(x=>x.t))});return true}}
/* leerdoelencheck */
function doelcheckStart(L){const d=L.d,v=d.id,doelen=((les.dias.find(x=>x.type==='doelen')||{items:[]}).items||[]).filter(Boolean),OPT=['Snap ik','Bijna','Nog niet'];const vak=L.st.querySelector('.lvak');
  lput('/status',{type:'reflectie',vraag:v,tekst:d.titel,items:doelen,opties:OPT});
  const w=h('div','twee');w.style.height='100%';const links=h('div');links.style.cssText='display:flex;flex-direction:column;gap:20px';links.appendChild(codeBlok(true));const tel=h('div','pan t34','0 antwoorden');links.appendChild(tel);const rechts=h('div','pan');rechts.style.cssText='display:flex;flex-direction:column;gap:16px;justify-content:center';doelen.forEach((t,k)=>{const r=h('div','t24',(k+1)+'. '+t);rechts.appendChild(r)});w.appendChild(links);w.appendChild(rechts);vak.appendChild(w);
  let ant=[];const haal=()=>lget('/antwoorden').then(a=>{ant=Object.values(a||{}).filter(x=>x.v===v&&Array.isArray(x.a));tel.textContent=ant.length+' antwoord'+(ant.length===1?'':'en')});haal();L.poll=setInterval(haal,1500);
  L.verder=()=>{if(L.stap)return false;L.stap=1;haal().then(()=>{links.remove();rechts.style.gridColumn='1/-1';rechts.innerHTML='';const KL=['#2b8a3e','#f08c00','#e8590c'];
    doelen.forEach((t,k)=>{const r=h('div');r.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:center';r.appendChild(h('div','t24',(k+1)+'. '+t));const bar=h('div');bar.style.cssText='display:flex;height:44px;border-radius:8px;overflow:hidden;background:var(--panel2)';const n=Math.max(1,ant.length);
      [0,1,2].forEach(j=>{const c=ant.filter(a=>a.a[k]===j).length;if(!c)return;const s=h('div','',c);s.style.cssText='display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:22px;width:'+(100*c/n)+'%;background:'+KL[j];bar.appendChild(s)});r.appendChild(bar);rechts.appendChild(r)});
    const lg=h('div','t24');lg.innerHTML=OPT.map((o,j)=>'<span style="display:inline-block;width:16px;height:16px;border-radius:4px;background:'+KL[j]+';margin:0 6px 0 18px"></span>'+o).join('');rechts.appendChild(lg)});return true}}

/* quiz */
const VIES_NAAM=/kanker|tering|tyfus|hoer|kut|lul|homo|mongool|debiel|flikker|neuk|fuck|bitch|kech|nigg|n[i1]k|sukkel|pik|piemel|tiet|sex|seks|hitler|nazi/i;
function quizStart(L){const d=L.d,Q=(d.vragen||[]).filter(q=>q.t&&filterOpties(q.o).length>1),T=Math.max(5,+d.tijd||20);const vak=L.st.querySelector('.lvak');const h1=L.st.querySelector('h1');
  L.k=-1;L.fase='lobby';LIVE.punten={};LIVE.weg=new Set();
  const status=x=>lput('/status',Object.assign({type:'quiz',namen:d.namen||'schuil',aantal:Q.length},x));
  const spelers=()=>Object.entries(LIVE.spelers).filter(([id,p])=>p&&p.n&&!LIVE.weg.has(id)&&!VIES_NAAM.test(p.n));
  const haalSp=()=>lget('/spelers').then(s=>{LIVE.spelers=s||{};if(L.fase==='lobby')lobby()});
  function lobby(){vak.innerHTML='';const w=h('div');w.style.cssText='display:grid;grid-template-columns:560px 1fr;gap:28px;height:100%';const l=h('div');l.style.cssText='display:flex;flex-direction:column;gap:20px';l.appendChild(codeBlok(false));l.appendChild(h('div','t24',(d.namen==='zelf'?'Kies een naam op je telefoon. ':'Je krijgt een schuilnaam. ')+'Klik of pijltje rechts: start.'));
    const r=h('div','pan');r.style.cssText='display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start;overflow:hidden';const sp=spelers();r.appendChild(h('div','kop',sp.length+' speler'+(sp.length===1?'':'s')));const br=h('div');br.style.cssText='flex-basis:100%;height:0';r.appendChild(br);
    sp.forEach(([id,p])=>{const c=h('span','',p.n);c.title='Klik om deze naam weg te halen';c.style.cssText='background:'+(p.k||'#16213a')+';color:#fff;border-radius:30px;padding:6px 16px;font-size:24px;font-weight:700;cursor:pointer';c.onclick=ev=>{ev.stopPropagation();LIVE.weg.add(id);lput('/spelers/'+id,null,'DELETE');lobby()};r.appendChild(c)});
    w.appendChild(l);w.appendChild(r);vak.appendChild(w)}
  function vraag(){L.fase='vraag';const q=Q[L.k],op=filterOpties(q.o);L.op=op;L.eind=Date.now()+T*1000;h1.textContent=q.t;
    status({fase:'vraag',vraag:d.id+'-'+L.k,nr:L.k,tekst:q.t,opties:op.map(x=>x.t),optI:op.map(x=>x.i),tijd:T});
    vak.innerHTML='';const g=h('div');g.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:20px;height:330px';op.forEach((x,j)=>{const t=h('div');t.className='qopt';t.style.cssText='background:'+LZK[j]+';color:#fff;border-radius:14px;display:flex;align-items:center;gap:20px;padding:0 28px;font-size:34px;font-weight:700;transition:opacity .4s';t.appendChild(h('span','',LZL[j]));const s=h('span','',x.t);s.style.fontWeight='400';t.appendChild(s);const n=h('b','qn');n.style.marginLeft='auto';t.appendChild(n);g.appendChild(t)});vak.appendChild(g);
    const voet=h('div');voet.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-top:24px;font-size:28px';const tel=h('span','','0 antwoorden');const klok=h('b','',String(T));klok.style.cssText='font-size:56px;font-variant-numeric:tabular-nums';voet.appendChild(h('span','t24','Vraag '+(L.k+1)+' van '+Q.length));voet.appendChild(tel);voet.appendChild(klok);vak.appendChild(voet);
    const n=spelers().length;L.ant=[];
    L.poll=setInterval(()=>lget('/antwoorden').then(a=>{const v=d.id+'-'+L.k,ge={};Object.values(a||{}).forEach(x=>{if(x.v===v&&x.id&&!ge[x.id])ge[x.id]=x});L.ant=Object.values(ge);tel.textContent=L.ant.length+' van '+n+' antwoorden';if(n&&L.ant.length>=n)uitslag()}),1000);
    L.klok=setInterval(()=>{const s=Math.max(0,Math.ceil((L.eind-Date.now())/1000));klok.textContent=s;if(s<=0)lget('/antwoorden').then(()=>uitslag())},250)}
  function uitslag(){if(L.fase!=='vraag')return;clearInterval(L.poll);clearInterval(L.klok);L.fase='uitslag';const q=Q[L.k],goedI=q.g,op=L.op;const v=d.id+'-'+L.k;
    lget('/antwoorden').then(a=>{const ge={};Object.values(a||{}).forEach(x=>{if(x.v===v&&x.id&&!ge[x.id])ge[x.id]=x});const ant=Object.values(ge);
      ant.forEach(x=>{const p=LIVE.punten[x.id]=LIVE.punten[x.id]||{p:0,g:0};if(x.a===goedI){const ms=Math.min(T*1000,Math.max(0,+x.ms||0));p.p+=Math.round(1000-500*ms/(T*1000));p.g++}});
      const rang=rangLijst();const pm={};rang.forEach((r,i)=>pm[r.id]={p:r.p,r:i+1});
      status({fase:'uitslag',vraag:v,nr:L.k,tekst:q.t,opties:op.map(x=>x.t),goed:op.findIndex(x=>x.i===goedI),uitleg:q.n||'',punten:pm});
      vak.querySelectorAll('.qopt').forEach((t,j)=>{if(op[j].i!==goedI)t.style.opacity='.3';t.querySelector('.qn').textContent=ant.filter(x=>x.a===op[j].i).length});
      if(q.n){const u=h('div','pan t24',q.n);u.style.marginTop='16px';const vt=vak.lastChild;vak.replaceChild(u,vt)}})}
  function rangLijst(){return spelers().map(([id,p])=>({id,n:p.n,k:p.k,p:(LIVE.punten[id]||{p:0}).p})).sort((a,b)=>b.p-a.p)}
  function stand(eind){L.fase=eind?'einde':'stand';const rang=rangLijst();h1.textContent=eind?'Eindstand':'Tussenstand';vak.innerHTML='';
    if(eind){const pm={};rang.forEach((r,i)=>pm[r.id]={p:r.p,r:i+1});status({fase:'einde',punten:pm})}
    const lijst=h('div');lijst.style.cssText='display:flex;flex-direction:column;gap:12px';rang.slice(0,5).forEach((r,i)=>{const rij=h('div','pan');rij.style.cssText='display:flex;align-items:center;gap:20px;padding:14px 24px;'+(eind&&i<3?'font-size:38px':'font-size:30px');const nr=h('div','nr',i+1);rij.appendChild(nr);const nm=h('b','',r.n);nm.style.color=r.k||'inherit';rij.appendChild(nm);const pt=h('span','',r.p+' punten');pt.style.marginLeft='auto';rij.appendChild(pt);lijst.appendChild(rij)});
    if(!rang.length)lijst.appendChild(h('div','pan t34','Nog geen spelers.'));vak.appendChild(lijst)}
  L.verder=()=>{if(L.fase==='lobby'||L.fase==='stand'){clearInterval(L.poll);if(L.k+1<Q.length){L.k++;vraag()}else stand(true);return true}
    if(L.fase==='vraag'){uitslag();return true}if(L.fase==='uitslag'){if(L.k+1<Q.length)stand(false);else stand(true);return true}return false};
  L.stop=()=>{if(L.fase==='einde'){Object.keys(LIVE.spelers||{}).forEach(id=>lput('/spelers/'+id,null,'DELETE'));LIVE.spelers={}}};
  if(!Q.length){vak.appendChild(h('div','pan t34','Deze quiz heeft nog geen vragen.'));L.verder=()=>false;return}
  status({fase:'lobby'});lobby();haalSp();L.poll=setInterval(haalSp,1500)}

/* 3D-eiland: opent het eiland-spel met jouw vragen */
function eilandStart(L){const d=L.d,vak=L.st.querySelector('.lvak');const Q=(d.vragen||[]).filter(q=>q.t&&filterOpties(q.o).length>1).map(q=>{const op=filterOpties(q.o).slice(0,4);return{t:q.t,o:op.map(x=>x.t),g:Math.max(0,op.findIndex(x=>x.i===q.g)),n:q.n||''}});
  const b=h('div','pan');b.style.cssText='height:100%;display:flex;flex-direction:column;justify-content:center;gap:20px';b.appendChild(h('div','t34',Q.length+' vragen · iedereen loopt met een bol naar het antwoord'));b.appendChild(h('div','t24','Klik of pijltje rechts om het eiland te openen. Leerlingen krijgen daar een nieuwe code. Sluiten met de knop linksboven.'));vak.appendChild(b);
  let open=false;L.verder=()=>{if(open||!Q.length)return false;open=true;const ov=h('div');ov.style.cssText='position:fixed;inset:0;z-index:96;background:#000';const f=h('iframe');f.src='lessen/eiland.html#'+encodeURIComponent(JSON.stringify({v:Q,t:+d.tijd||20,titel:d.titel}));f.style.cssText='width:100%;height:100%;border:0';const x=h('button','','Sluiten');x.style.cssText='position:fixed;left:12px;top:12px;z-index:97;border:0;border-radius:8px;padding:8px 14px;background:rgba(0,0,0,.6);color:#fff;font:16px Calibri,Arial';
    x.onclick=e=>{e.stopPropagation();ov.remove();L.ov=null};ov.appendChild(f);ov.appendChild(x);document.body.appendChild(ov);L.ov=ov;setTimeout(()=>f.focus(),300);return true};
  L.stop=()=>{if(L.ov)L.ov.remove()}}
