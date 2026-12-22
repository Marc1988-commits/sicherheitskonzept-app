// Kern: Zustand, Fragenlogik, Rechner, Prüfliste und Zusammenführen. Ohne DOM, damit es sich in Node testen lässt.
const FORMAT=2;
const FRAGEN={}, KAP=INHALT.KATALOG, ABS=INHALT.ABSCHLUSS;
for(const k of [...KAP,ABS]) for(const q of k.q) if(q.i){ q.kap=k.id; FRAGEN[q.i]=q; }
const GEF={}; for(const g of INHALT.GRUPPEN) for(const e of g.e){ e.gr=g.id; GEF[e.i]=e; }
const PLAN={}; for(const p of INHALT.PLAENE) PLAN[p.i]=p;
const ANF={}; for(const g of INHALT.ANFORDERUNGEN) for(const e of g.e) ANF[e.i]=e;
const STATUS=['Entwurf','In Abstimmung','Abgestimmt','Archiviert'];
let cur=null;
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
const leer=()=>({v:FORMAT,title:'',a:{},tb:{},f:{},g:{},n:{},r:{},p:{},m:{status:'Entwurf'},alt:{}});
const istGbu=()=>!!(cur&&cur.typ==='gbu');
const liste=x=>x===undefined?[]:Array.isArray(x)?x:[x];
const titelVon=c=>(c&&((c.a&&c.a['dok.titel'])||c.title))||(c&&c.typ==='gbu'?'Unbenannte Gefährdungsbeurteilung':'Unbenanntes Konzept');

// Zahlen in deutscher Schreibweise: 1.250,5
function zahlVon(s){ if(typeof s==='number') return s; s=String(s??'').trim().replace(/\s/g,''); if(!s) return null;
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s=s.replace(/\./g,''); s=s.replace(',','.'); const m=/^-?\d+(\.\d+)?/.exec(s); return m?Number(m[0]):null; }
const de=n=>n==null?'':Number(n).toLocaleString('de-DE',{maximumFractionDigits:2});

// ---- Antworten ----
function gesetzt(i){ if(!cur) return false; const q=FRAGEN[i], v=cur.a[i];
  if(q&&q.t==='tabelle') return zeilen(i).length>0;
  if(q&&q.t==='baustein') return v!==false&&!!textVon(i).trim();
  if(v===true) return true; if(v===false||v==null) return false; return String(v).trim()!==''; }
const zeilen=i=>(cur.tb[i]||[]).map(z=>z.c||[]).filter(z=>z.some(x=>String(x||'').trim())&&!nurVorgabe(i,z));
function nurVorgabe(i,z){ const v=FRAGEN[i]&&FRAGEN[i].vor; return !!v&&!FRAGEN[i].leer&&z.slice(1).every(x=>!String(x||'').trim())&&v.some(r=>r[0]===z[0]); }
function sichtbar(q){ if(istGbu()&&!q.gbu) return false; return bedingung(q); }
function bedingung(q){ if(!q) return false; const w=liste(q.wenn);
  if(w.length&&!w.some(i=>i==='immer'||(FRAGEN[i]&&bedingung(FRAGEN[i])&&gesetzt(i)))) return false;
  if(q.wenn2&&!gesetzt(q.wenn2)) return false;
  if(q.ohne&&gesetzt(q.ohne)) return false; return true; }
function textVon(i){ const v=cur.a[i]; if(v===false) return ''; if(typeof v==='string') return v; return (INHALT.BAUSTEINE[i]||'').replace(/\{VERANSTALTUNG\}/g,()=>titelVon(cur)); }
const eigenerText=i=>typeof cur.a[i]==='string';

// ---- Gefährdungen ----
const BEWERTUNG=[3,3,2,2];
const stufe=r=>r>=15?['sehr hoch','#a61b1b']:r>=10?['hoch','#c2540a']:r>=5?['mittel','#8a6d00']:['gering','#2c6e3f'];
function gefAutomatisch(e){ if(cur.m&&cur.m.eigeneGb) return false; const w=liste(e.wenn); return w.some(i=>i==='immer'||(FRAGEN[i]&&bedingung(FRAGEN[i])&&gesetzt(i))); }
const nr15=(x,d)=>{ const n=parseInt(x,10); return n>=1&&n<=5?n:d; };
function gefZeile(i){ const e=GEF[i], o=(cur.r&&cur.r[i])||{}; if(!e&&!o.eigen) return null; const d=e||{}, v=d.v||BEWERTUNG;
  const z={i,eigen:!!o.eigen,gr:e?e.gr:(o.gr||'eigen'),x:o.x??d.x??'',p:o.p??d.p??'',m:o.m??(d.m||[]).join('\n'),q:o.q??d.q??'',wer:o.wer??'',bis:o.bis??'',
    w0:nr15(o.w0,v[0]),s0:nr15(o.s0,v[1]),w1:nr15(o.w1,v[2]),s1:nr15(o.s1,v[3]),auto:e?gefAutomatisch(e):true,nr:o.nr??0};
  z.r0=z.w0*z.s0; z.r1=z.w1*z.s1; z.an=o.on===undefined?z.auto:!!o.on; z.geaendert=Object.keys(o).some(k=>!['on','eigen'].includes(k)); return z; }
function gefListe(alle){ const eigene=Object.keys(cur.r||{}).filter(i=>cur.r[i]&&cur.r[i].eigen);
  const L=[...Object.keys(GEF),...eigene].map(gefZeile).filter(z=>z&&(alle||z.an)); const O=INHALT.GRUPPEN.map(g=>g.id);
  const rang=z=>{ const i=O.indexOf(z.gr); return i<0?99:i; }; return L.map((z,i)=>[z,i]).sort((a,b)=>rang(a[0])-rang(b[0])||a[0].nr-b[0].nr||a[1]-b[1]).map(x=>x[0]); }
const gruppenName=i=>(INHALT.GRUPPEN.find(g=>g.id===i)||{x:i==='eigen'?'Eigene Gefährdungen':i}).x;

// ---- Ereignispläne ----
function planVon(i){ const l=PLAN[i], o=(cur.g&&cur.g[i])||{}; if(!l&&!o.eigen) return null; const d=l||{}, v=d.v||BEWERTUNG;
  const w=liste(d.wenn); const auto=!!l&&!(cur.m&&cur.m.eigenePlaene)&&(w.length?w.some(k=>bedingung(FRAGEN[k])&&gesetzt(k)):true);
  return {i,eigen:!!o.eigen,g:o.gr??d.g??'Eigene Pläne',x:o.x??d.x??'',aus:o.d??d.aus??'',vor:o.vor??(d.vor||[]).join('\n'),durch:o.durch??d.durch??'',ende:o.txt??d.ende??'',
    s:o.s||(d.s||[]).map(([t,a,k])=>({t,a,k})),w0:nr15(o.w0,v[0]),s0:nr15(o.s0,v[1]),w1:nr15(o.w1,v[2]),s1:nr15(o.s1,v[3]),pflicht:!!d.pflicht,auto,an:o.on===undefined?auto:!!o.on,
    geaendert:Object.keys(o).some(k=>!['on','eigen'].includes(k)),nr:o.nr??0}; }
function planListe(alle){ const eigene=Object.keys(cur.g||{}).filter(i=>cur.g[i]&&cur.g[i].eigen);
  return [...INHALT.PLAENE.map(p=>p.i),...eigene].map(planVon).filter(p=>p&&(alle||p.an)).map((p,i)=>[p,i]).sort((a,b)=>(a[0].eigen-b[0].eigen)||a[0].nr-b[0].nr||a[1]-b[1]).map(x=>x[0]); }

// ---- Rollen ----
function rollen(alle){ const L=INHALT.ROLLEN.map(r=>({...r,...(cur.f[r.k]||{}),k:r.k,x:r.x}));
  for(const k in cur.f) if(cur.f[k]&&cur.f[k].eigen) L.push({k:cur.f[k].kz||k,id:k,x:cur.f[k].x||'',name:cur.f[k].name,kontakt:cur.f[k].kontakt,eigen:true});
  L.forEach(r=>{ r.id=r.id||r.k; r.da=!!(String(r.name||'').trim()||String(r.kontakt||'').trim()); });
  return alle?L:L.filter(r=>r.da); }
const rolle=k=>{ k=String(k||'').trim(); return k?rollen(true).find(r=>r.k===k)||null:null; };
const rolleText=k=>{ const r=rolle(k); return r?r.x+(r.name?' ('+String(r.name).split(/\n| \| /)[0]+')':''):String(k||''); };

// ---- Rechner ----
function kapazitaet(){ const innen=/200/.test(cur.a['ort.basis']||''), je=innen?200:600;
  const fl=zeilen('ort.flaechen').map(z=>{ const b=zahlVon(z[1])||0, ab=zahlVon(z[2])||0, d=zahlVon(z[3]); const netto=Math.max(0,b-ab); return {name:z[0],netto,dichte:d??2,p:Math.floor(netto*(d??2)+1e-9),fehlt:d==null}; });
  const au=zeilen('ort.ausgaenge').map(z=>{ const b=zahlVon(z[1])||0, nutz=!/^n/i.test(String(z[3]||'').trim()), schmal=b<1.2-1e-9; return {name:z[0],b,nutz,schmal,p:nutz&&!schmal?Math.floor(b/1.2*je+1e-9):0}; });
  const flaeche=fl.length?fl.reduce((s,x)=>s+x.p,0):null, aus=au.length?au.reduce((s,x)=>s+x.p,0):null;
  const ohneGroessten=au.length?aus-Math.max(...au.map(x=>x.p)):null;
  const werte=[flaeche,aus].filter(x=>x!=null); const max=werte.length===2?Math.min(...werte):null;
  const erw=zahlVon(cur.a['pub.gleichzeitig']), pers=zahlVon(cur.a['pub.personal'])||0, fest=zahlVon(cur.a['ort.festgelegt']);
  return {je,fl,au,flaeche,aus,ohneGroessten,max,erwartet:erw==null?null:erw+pers,erw,pers,fest,nutzbar:au.filter(x=>x.p>0).length,basis:!!cur.a['ort.basis']}; }
// MVStättVO § 12 Abs. 1 und 2, Fassung Juli 2014. Landesrecht kann andere Zahlen nennen.
function toiletten(){ const n=zahlVon(cur.a['pub.gleichzeitig']); if(!n) return null; const T=[[3,1,2],[1.2,.4,.8],[.9,.3,.6],[.6,.2,.4]];
  const soll=[0,1,2].map(i=>{ let s=T[0][i]; const h=(von,bis,t)=>{ const x=Math.min(n,bis)-von; if(x>0) s+=Math.ceil(x/100)*t; }; h(100,1000,T[1][i]); h(1000,20000,T[2][i]); h(20000,Infinity,T[3][i]); return Math.ceil(s-1e-9); });
  const frei=Math.ceil((soll[0]+soll[1])/12); const ist=['damen','herren','urinale','barrierefrei'].map(k=>zahlVon(cur.a['med.wc.'+k]));
  const S=[...soll,frei]; return {n,soll:S,ist,offen:ist.some(x=>x==null),reicht:ist.every((x,i)=>x!=null&&x>=S[i])}; }

// ---- Fristen ----
const tagVon=s=>{ const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||''); return m?new Date(+m[1],m[2]-1,+m[3]):null; };
function fristen(){ const t=tagVon(cur.a['ver.beginn']); if(!t) return []; const n=zahlVon(cur.a['pub.gleichzeitig'])||0;
  return INHALT.FRISTEN.filter(f=>f.i!=='anzeige'||(n>=5000&&cur.a['dok.land']==='Rheinland-Pfalz')).map(f=>{ const d=new Date(t); if(f.monate) d.setMonth(d.getMonth()+(n>15000?-6:f.monate)); if(f.wochen) d.setDate(d.getDate()+7*f.wochen);
    if(f.werktage){ let k=Math.abs(f.werktage); while(k>0){ d.setDate(d.getDate()-1); if(d.getDay()%6) k--; } } return {...f,d,erledigt:!!((cur.p['frist.'+f.i]||{}).ok)}; }); }

// ---- Prüfliste ----
const MARKE=/⚠|\[(?!\[)[^\]\n]{2,60}\](?!\])|\bTBD\b|\?\?\?/;
function pruefe(e){ const o=cur.p[e.i]||{}; const zutreffend=(!e.wenn||liste(e.wenn).some(i=>bedingung(FRAGEN[i])&&gesetzt(i)))&&(!e.wenn2||gesetzt(e.wenn2))&&(!e.ohne||!gesetzt(e.ohne))&&(!e.oderfrei||e.oderfrei.some(gesetzt));
  if(!zutreffend) return {st:'entfällt',fehlt:[],hin:[],auto:true};
  if(o.na&&String(o.txt||'').trim()) return {st:'begründet',fehlt:[],hin:[],txt:o.txt};
  const fehlt=[], hin=[]; let da=0, ges=0; const B=(ok,name,ziel)=>{ ges++; if(ok) da++; else fehlt.push({name,ziel}); };
  for(const i of [...(e.felder||[]),...(e.tabellen||[])]){ if(!bedingung(FRAGEN[i])) continue; B(gesetzt(i),FRAGEN[i].x,i); }
  if(e.eins) B(e.eins.some(i=>bedingung(FRAGEN[i])&&gesetzt(i)),e.eins.map(i=>FRAGEN[i].x).join(' oder '),e.eins.find(i=>bedingung(FRAGEN[i]))||e.eins[0]);
  for(const k of e.rollen||[]){ const r=rolle(k); B(!!(r&&String(r.name||'').trim()),'Rolle: '+(r?r.x:k),'rollen'); }
  for(const a of e.anlagen||[]){ const n=cur.n[a]; B(!!(n&&n.on),'Anlage: '+(INHALT.ANLAGEN.find(x=>x.i===a)||{}).x,'anlagen'); }
  if(e.rechnung) RECHNUNG[e.rechnung](B,hin,e);
  for(const i of [...(e.felder||[]),...(e.eins||[])]) if(FRAGEN[i].t!=='ja'&&FRAGEN[i].t!=='baustein'&&gesetzt(i)&&MARKE.test(String(cur.a[i]))) hin.push('„'+FRAGEN[i].x+'“ enthält noch einen Platzhalter oder Prüfvermerk');
  return {st:fehlt.length?(da?'teilweise':'offen'):(hin.length?'teilweise':'belegt'),fehlt,hin}; }
const RECHNUNG={
  kontakte(B,hin){ const L=rollen(false), o=L.filter(r=>r.name&&!String(r.kontakt||'').trim()&&!['POL','FW'].includes(r.k)); B(L.length>0&&!o.length,L.length?'Erreichbarkeit fehlt bei: '+o.map(r=>r.x).join(', '):'Rollen besetzen','rollen'); },
  kapazitaet(B){ const k=kapazitaet(); if(k.max==null){ B(false,'Kapazität berechnen','ort.flaechen'); return; } if(k.erwartet==null){ B(false,'Höchstens gleichzeitig erwartete Personen angeben','pub.gleichzeitig'); return; }
    B(k.erwartet<=k.max,'Erwartet sind '+de(k.erwartet)+' Personen, rechnerisch möglich '+de(k.max),'ort.rechner'); if(k.fest!=null) B(k.fest<=k.max&&k.fest>=k.erwartet,'Festgelegte Höchstzahl '+de(k.fest)+' passt nicht zu Berechnung oder Erwartung','ort.festgelegt'); },
  ausgaenge(B){ B(kapazitaet().nutzbar>=2,'Mindestens zwei nutzbare Ausgänge ab 1,20 m eintragen','ort.ausgaenge'); },
  toiletten(B,hin,e){ const t=toiletten(); if(!t){ B(false,'Personenzahl angeben','pub.gleichzeitig'); return; } if(t.offen){ B(false,'Vorhandene Toiletten eintragen','med.wc.damen'); return; }
    if(t.reicht) B(true); else if(gesetzt(e.loesung)){ B(true); hin.push('Weniger Toiletten als nach MVStättVO § 12, die Begründung muss die Behörde überzeugen'); } else B(false,'Zu wenige Toiletten, Abweichung begründen','med.wc.text'); },
  technik(B,hin){ const m=zahlVon(cur.a['ort.buehne.m2']); B(m!=null,'Größe der Szenenfläche','ort.buehne.m2'); const n=zahlVon(cur.a['pub.gleichzeitig'])||0;
    if((m>200||n>5000)&&!((rolle('TL2')||{}).name)) B(false,'Zweite verantwortliche Person für Veranstaltungstechnik (Szenenfläche über 200 m² oder mehr als 5.000 Personen)','rollen'); },
  zufahrt(B){ const v=cur.a['mob.zufahrt']; B(!!v&&v!=='Noch offen','Ergebnis der Betrachtung wählen','mob.zufahrt'); },
  gefaehrdungen(B,hin){ const L=gefListe(); B(L.length>0,'Gefährdungen aufnehmen','risiko'); const o=L.filter(z=>!z.m.trim()); B(!o.length,'Maßnahmen fehlen bei '+o.length+' Gefährdungen','risiko'); },
  restrisiko(B){ const L=gefListe().filter(z=>z.r1>=10); B(!L.length,'Hohes Restrisiko: '+L.slice(0,4).map(z=>z.x).join('; ')+(L.length>4?' und '+(L.length-4)+' weitere':''),'risiko'); },
  plaene(B,hin){ if(cur.m.eigenePlaene){ B(planListe().length>0,'Ereignispläne aufnehmen','plaene'); const da=new Set(planListe().flatMap(p=>[p.i,(cur.g[p.i]||{}).statt]).filter(Boolean)); INHALT.PLAENE.filter(p=>p.pflicht&&(!p.wenn||liste(p.wenn).some(gesetzt))&&!da.has(p.i)).forEach(p=>B(false,'Plan fehlt: '+p.x,'plaene')); return; }
    INHALT.PLAENE.filter(p=>p.pflicht&&(!p.wenn||liste(p.wenn).some(gesetzt))).forEach(p=>B(planVon(p.i).an,'Plan ausgeschaltet: '+p.x,'plaene')); },
};
function pruefErgebnis(){ const E=INHALT.ANFORDERUNGEN.map(g=>({...g,e:g.e.map(e=>({...e,...pruefe(e)}))})); const alle=E.flatMap(g=>g.e), rel=alle.filter(e=>e.st!=='entfällt'), ok=rel.filter(e=>e.st==='belegt'||e.st==='begründet').length;
  return {gruppen:E,ok,von:rel.length,anteil:rel.length?ok/rel.length:0}; }
function widersprueche(){ const L=[], k=kapazitaet(); const W=(t,z)=>L.push({t,z});
  if(k.max!=null&&k.erwartet>k.max) W('Es werden mehr Personen erwartet ('+de(k.erwartet)+'), als rechnerisch zulässig sind ('+de(k.max)+').','ort.rechner');
  if(k.fest!=null&&k.max!=null&&k.fest>k.max) W('Die festgelegte Höchstzahl ('+de(k.fest)+') liegt über der Berechnung ('+de(k.max)+').','ort.festgelegt');
  if(k.ohneGroessten!=null&&k.erwartet&&k.ohneGroessten<k.erwartet&&k.nutzbar>1) W('Fällt der breiteste Ausgang aus, reichen die übrigen rechnerisch nur für '+de(k.ohneGroessten)+' Personen. Eine Lösung dafür gehört in die Räumungsplanung.','kom.raeumung.text');
  const g=zahlVon(cur.a['pub.gesamt']), h=zahlVon(cur.a['pub.gleichzeitig']); if(g!=null&&h!=null&&h>g) W('Gleichzeitig ('+de(h)+') werden mehr Personen erwartet als insgesamt ('+de(g)+').','pub.gleichzeitig');
  if(gesetzt('ort.frei')&&/200/.test(cur.a['ort.basis']||'')&&!gesetzt('ort.gebaeude')) W('Die Veranstaltung ist im Freien, die Rettungswege sind aber wie in Räumen bemessen. Das ist strenger als nötig und sollte gewollt sein.','ort.basis');
  if(gesetzt('ort.gebaeude')&&/600/.test(cur.a['ort.basis']||'')&&!gesetzt('ort.frei')) W('Die Veranstaltung ist im Gebäude, die Rettungswege sind aber wie im Freien bemessen.','ort.basis');
  if(k.fl.some(f=>f.dichte>2)) W('Eine Fläche rechnet mit mehr als 2 Personen je m².','ort.flaechen');
  if(gesetzt('zug.offen')&&gesetzt('zug.ticket')) W('Freier Zugang und Eintritt mit Ticket sind beide angekreuzt. Bitte erklären, für welche Bereiche was gilt.','zug.einlass');
  if(gesetzt('org.treffpunkt')&&cur.a['org.treffpunkt']===cur.a['org.treffpunkt2']) W('Treffpunkt und Ersatztreffpunkt sind gleich.','org.treffpunkt2');
  if((zahlVon(cur.a['ort.buehne.m2'])||0)>200&&gesetzt('ort.buehne')&&!gesetzt('ret.wache')) W('Bei einer Szenenfläche über 200 m² ist eine Brandsicherheitswache der Feuerwehr vorgesehen (MVStättVO § 41). Bitte mit der Feuerwehr klären.','ret.wache');
  if(h>5000&&!gesetzt('zug.od')) W('Mehr als 5.000 Personen ohne Ordnungsdienst passt nicht zu MVStättVO § 43.','zug.od');
  return L; }
function vermerke(){ const L=[]; for(const i in cur.a) if(FRAGEN[i]&&FRAGEN[i].t!=='baustein'&&bedingung(FRAGEN[i])&&typeof cur.a[i]==='string'&&MARKE.test(cur.a[i])) L.push({x:FRAGEN[i].x,z:i});
  for(const k in cur.alt) if(cur.alt[k]&&MARKE.test(cur.alt[k].txt||'')) L.push({x:'Übernommen: '+cur.alt[k].t,z:'alt'}); return L; }

// ---- Nummerierung: gleiche Nummern in App und PDF ----
const ABSCHNITTE=[['rollen','Funktionen und Erreichbarkeit'],['risiko','Risikobeurteilung'],['plaene','Ereignis- und Verfahrenspläne'],['alt','Übernommene Angaben'],['abs','Abstimmung und Verteiler'],['anlagen','Anlagenverzeichnis'],['nachweis','Nachweis der Anforderungen']];
function druckbar(q){ return q.i&&sichtbar(q)&&q.t!=='ja'&&(q.t==='rechner'?(q.r==='kapazitaet'?kapazitaet().max!=null:!!toiletten()):gesetzt(q.i)); }
function nummern(){ const N={}; let k=0; for(const c of KAP){ k++; N[c.id]=String(k); let n=0; for(const q of c.q) if(druckbar(q)) N[q.i]=k+'.'+(++n); }
  for(const [i] of ABSCHNITTE){ if(i==='alt'&&!Object.keys(cur.alt||{}).length) continue; N[i]=String(++k); if(i==='abs'){ let n=0; for(const q of ABS.q) if(druckbar(q)) N[q.i]=k+'.'+(++n); } } return N; }

// ---- Fassungen vergleichen ----
function aufloesen(){ const L={}; const A=(key,ort,x,v)=>{ v=String(v??'').trim(); if(v) L[key]={ort,x,v}; };
  for(const c of [...KAP,ABS]) for(const q of c.q){ if(!q.i||!sichtbar(q)||q.t==='rechner') continue; const v=q.t==='ja'?(gesetzt(q.i)?'ja':''):q.t==='tabelle'?zeilen(q.i).map(z=>q.sp.map((_,i)=>z[i]||'').join(' | ')).join('\n'):q.t==='baustein'?textVon(q.i):cur.a[q.i]; A('a.'+q.i,c.x,q.x,v); }
  for(const r of rollen(false)) A('f.'+r.id,'Funktionen',r.x,[r.name,r.kontakt].filter(Boolean).join(' | '));
  for(const z of gefListe()) A('r.'+z.i,'Risikobeurteilung',z.x,[z.p,z.w0+'x'+z.s0+' > '+z.w1+'x'+z.s1,z.m,z.wer,z.bis].join('\n'));
  if(!istGbu()) for(const p of planListe()) A('g.'+p.i,'Ereignispläne',p.x,[p.aus,p.vor,p.s.map(s=>[s.t,s.a,s.k].join(' | ')).join('\n'),p.durch,p.ende].join('\n'));
  for(const k in cur.alt) if(cur.alt[k]) A('alt.'+k,'Übernommene Angaben',cur.alt[k].t,cur.alt[k].txt);
  for(const k in cur.n) if(cur.n[k]&&cur.n[k].on) A('n.'+k,'Anlagen',cur.n[k].title||(INHALT.ANLAGEN.find(a=>a.i===k)||{}).x||k,'ja '+(cur.n[k].txt||'')+' '+(cur.n[k].files||[]).join(','));
  return L; }
function vergleich(alt,neu){ const out=[]; for(const k of new Set([...Object.keys(alt||{}),...Object.keys(neu)])){ const a=alt&&alt[k], n=neu[k]; if(!a) out.push({k,art:'neu',...n}); else if(!n) out.push({k,art:'entfallen',...a}); else if(a.v!==n.v||a.x!==n.x) out.push({k,art:'geändert',...n}); } return out; }

// ---- Gemeinsames Bearbeiten: feldweise zusammenführen ----
const EINFACH=['a','tb','m'], GETEILT=['f','g','n','r','p','alt'], TR='\u0001';
function felder(d){ const L={}; if(!d) return L; L.title=d.title; L.typ=d.typ; L.v=d.v;
  for(const s of EINFACH) for(const k in d[s]||{}) L[s+TR+k]=d[s][k];
  for(const s of GETEILT) for(const k in d[s]||{}) for(const f in d[s][k]||{}) L[s+TR+k+TR+f]=d[s][k][f];
  return L; }
function feldSetzen(ziel,key,val){ const [s,k,f]=key.split(TR); if(k===undefined){ if(val===undefined) delete ziel[s]; else ziel[s]=val; return; }
  const S=ziel[s]||(ziel[s]={}); if(f!==undefined){ const o=S[k]||(S[k]={}); if(val===undefined){ delete o[f]; if(!Object.keys(o).length) delete S[k]; } else o[f]=clone(val); return; }
  if(val===undefined) delete S[k]; else if(Array.isArray(S[k])&&Array.isArray(val)){ S[k].length=0; S[k].push(...clone(val)); } else S[k]=clone(val); }
// Übernimmt fremde Änderungen, die hier nicht ebenfalls geändert wurden. Rückgabe: Zahl der übernommenen Felder
function zusammenfuehren(ziel,basis,fern){ const B=felder(basis), R=felder(fern), C=felder(ziel), J=x=>x===undefined?undefined:stabil(x); let n=0;
  for(const k of new Set([...Object.keys(B),...Object.keys(R)])){ const b=J(B[k]), r=J(R[k]); if(b!==r&&J(C[k])===b){ feldSetzen(ziel,k,R[k]); n++; } } return n; }
function stabil(x){ return JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((o,i)=>(o[i]=v[i],o),{}):v); }
