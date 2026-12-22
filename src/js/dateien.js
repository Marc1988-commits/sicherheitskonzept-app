// Dateien am Konzept: konzepte/<id>/dateien/<fid> mit Stücken unter teile/<n>.
// Neben Plänen liegen dort auch festgehaltene Fassungen (application/json) und die Bilder der gewählten Firma.
const FILE_MAX=15*1024*1024, CHUNK=700000;
const T_FASSUNG='application/json', T_FIRMA='application/x-firma', FIRMA_FID='firmenbilder';
let files=[], fassungen=[], firmenDatei=null, filesFor=null;
async function filesLoad(force){ if(!curId||!db) { files=[]; return files; } if(!force && filesFor===curId) return files;
  const r=await api('GET','konzepte/'+curId+'/dateien',null,'&pageSize=300'); filesFor=curId;
  const alle=((r&&r.documents)||[]).map(d=>Object.assign({id:d.name.split('/').pop()},decDoc(d))).sort((a,b)=>(a.order||0)-(b.order||0)||(a.at||0)-(b.at||0));
  fassungen=alle.filter(f=>f.type===T_FASSUNG).sort((a,b)=>(b.at||0)-(a.at||0)); firmenDatei=alle.find(f=>f.id===FIRMA_FID)||null;
  files=alle.filter(f=>f.type!==T_FASSUNG&&f.type!==T_FIRMA); return files; }
async function jsonDatei(fid,name,label,type,obj){ const s=b64(new TextEncoder().encode(JSON.stringify(obj))), n=Math.ceil(s.length/CHUNK);
  for(let i=0;i<n;i++) await api('PATCH','konzepte/'+curId+'/dateien/'+fid+'/teile/'+i,{fields:{d:{stringValue:s.slice(i*CHUNK,(i+1)*CHUNK)}}});
  const meta={name,type,size:s.length,n,label,pdf:false,order:0,at:Date.now(),by:myName()||''}; await api('PATCH','konzepte/'+curId+'/dateien/'+fid,{fields:encFields(meta)}); return Object.assign({id:fid},meta); }
async function jsonLesen(f){ return JSON.parse(new TextDecoder().decode(await fileBytes(f))); }
const b64=buf=>{ let s=''; const u=new Uint8Array(buf); for(let i=0;i<u.length;i+=0x8000) s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return btoa(s); };
const unb64=s=>{ const b=atob(s), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; };
async function shrinkImage(file){ // große Fotos/Scans verkleinern (max. 2400 px, JPEG)
  const url=URL.createObjectURL(file);
  try{ const img=await new Promise((ok,err)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>err(new Error('Bild nicht lesbar')); i.src=url; });
    const mx=2400, sc=Math.min(1,mx/Math.max(img.naturalWidth,img.naturalHeight));
    if(sc===1 && file.size<1.5e6 && /jpe?g|png/.test(file.type)) return {buf:await file.arrayBuffer(),type:file.type};
    const c=document.createElement('canvas'); c.width=Math.round(img.naturalWidth*sc); c.height=Math.round(img.naturalHeight*sc);
    const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
    const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.85)); return {buf:await blob.arrayBuffer(),type:'image/jpeg'};
  } finally { URL.revokeObjectURL(url); } }
async function fileUpload(list,onstep){
  for(const f of list){
    const isPdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name), isImg=/^image\//.test(f.type);
    if(!isPdf&&!isImg){ sag('„'+f.name+'“: nur PDF oder Bilder (JPG, PNG) möglich.'); continue; }
    onstep&&onstep('Lade „'+f.name+'“ hoch …');
    let buf,type; if(isPdf){ buf=await f.arrayBuffer(); type='application/pdf'; } else ({buf,type}=await shrinkImage(f));
    if(buf.byteLength>FILE_MAX){ sag('„'+f.name+'“ ist zu groß ('+(buf.byteLength/1048576).toFixed(1)+' MB). Höchstens 15 MB je Datei. Tipp: PDF verkleinern oder als Bild exportieren.'); continue; }
    const s=b64(buf), n=Math.ceil(s.length/CHUNK), fid='f'+rid(16);
    for(let i=0;i<n;i++){ onstep&&onstep('Lade „'+f.name+'“ hoch … '+Math.round(i/n*100)+' %'); await api('PATCH','konzepte/'+curId+'/dateien/'+fid+'/teile/'+i,{fields:{d:{stringValue:s.slice(i*CHUNK,(i+1)*CHUNK)}}}); }
    const order=files.length?Math.max(...files.map(x=>x.order||0))+1:1;
    const meta={name:f.name,type,size:buf.byteLength,n,label:f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' '),pdf:true,order,at:Date.now(),by:myName()||''};
    await api('PATCH','konzepte/'+curId+'/dateien/'+fid,{fields:encFields(meta)}); files.push(Object.assign({id:fid},meta));
  }
  onstep&&onstep('');
}
async function fileMeta(f,patch){ Object.assign(f,patch); const keys=Object.keys(patch);
  await api('PATCH','konzepte/'+curId+'/dateien/'+f.id,{fields:encFields(patch)},keys.map(k=>'&updateMask.fieldPaths='+k).join('')); }
async function fileBytes(f){ const parts=[]; for(let i=0;i<f.n;i++){ const d=await api('GET','konzepte/'+curId+'/dateien/'+f.id+'/teile/'+i); if(!d) throw new Error('Teil '+i+' von „'+f.name+'“ fehlt'); parts.push(decDoc(d).d); } return unb64(parts.join('')); }
async function fileDelete(f){ for(let i=0;i<f.n;i++) await api('DELETE','konzepte/'+curId+'/dateien/'+f.id+'/teile/'+i); await api('DELETE','konzepte/'+curId+'/dateien/'+f.id); files=files.filter(x=>x!==f); }
async function fileOpen(f){ const w=window.open('','_blank'); try{ const u=URL.createObjectURL(new Blob([await fileBytes(f)],{type:f.type})); if(w) w.location=u; else location.href=u; }catch(e){ if(w) w.close(); sag('Öffnen fehlgeschlagen: '+e.message); } }
// PDF: Dateien hinten anfügen
async function appendFiles(pdfBytes,title,partName,stand,onstep){
  await filesLoad(true); const sel=anlList().flatMap(a=>a.files).filter(f=>f.type!=='link'); if(!sel.length) return pdfBytes;
  await loadScript('lib/pdf-lib.min.js'); const {PDFDocument,StandardFonts,rgb}=PDFLib;
  const C=farbeRgb(firma().farbe); const doc=await PDFDocument.load(pdfBytes); const font=await doc.embedFont(StandardFonts.Helvetica), bold=await doc.embedFont(StandardFonts.HelveticaBold);
  const safe=s=>String(s||'').replace(/[^\x20-\x7E -ÿ€–—„“”‚‘’·•]/g,'?');
  for(let i=0;i<sel.length;i++){ const f=sel[i]; onstep&&onstep('Anlage '+(i+1)+' von '+sel.length+' …');
    const bytes=await fileBytes(f); const cap=f._cap||(f.label||f.name);
    if(f.type==='application/pdf'){ let src; try{ src=await PDFDocument.load(bytes,{ignoreEncryption:true}); }catch(e){ sag('„'+f.name+'“ konnte nicht eingebunden werden (geschützt oder beschädigt).'); continue; }
      const pages=await doc.copyPages(src,src.getPageIndices());
      pages.forEach((p,k)=>{ doc.addPage(p); if(k===0){ const {width}=p.getSize(); p.drawRectangle({x:0,y:p.getHeight()-18,width,height:18,color:rgb(1,1,1),opacity:0.85}); p.drawText(safe(cap),{x:12,y:p.getHeight()-13,size:8,font:bold,color:rgb(0.24,0.24,0.23)}); } }); }
    else { const img=/png/.test(f.type)?await doc.embedPng(bytes):await doc.embedJpg(bytes);
      const land=img.width>img.height; const W=land?841.89:595.28, H=land?595.28:841.89; const p=doc.addPage([W,H]);
      p.drawText(safe(cap),{x:36,y:H-34,size:11,font:bold,color:rgb(...C)});
      p.drawText(safe(title+' · '+partName+' · Stand '+stand),{x:36,y:H-48,size:7.5,font,color:rgb(0.44,0.44,0.44)});
      const bw=W-72, bh=H-100, sc=Math.min(bw/img.width,bh/img.height); const w=img.width*sc, h=img.height*sc;
      p.drawImage(img,{x:(W-w)/2,y:36+(bh-h)/2,width:w,height:h}); }
  }
  return await doc.save();
}

