(function(){
  const PARTIES=['PNL','USR','PSD','AUR'];
  window.DV={PARTIES};
  DV.color=p=>{const i=PARTIES.indexOf(p);return i<0?'var(--cds-chart-muted)':dash.colors[i%dash.colors.length];};
  const loc=d3.formatLocale({decimal:',',thousands:'.',grouping:[3],currency:['','']});
  DV.int=loc.format(',d');
  DV.pct=v=>loc.format('.2f')(v)+'%';
  DV.fmt=(v,kind)=>{if(v==null||v==='')return '—';if(kind==='pct')return DV.pct(+v);if(typeof v==='number'||/^-?\d+(\.\d+)?$/.test(String(v)))return DV.int(+v);return String(v);};
  DV.enc=s=>encodeURIComponent(s);
  DV.fmtDate=d3.utcFormat('%d.%m.%Y');
  DV.parseDate=d3.utcParse('%Y-%m-%d');

  dash.calc('grupuri',{inputs:['parlamentari'],title:'Rata voturilor diferite, pe grup',description:'Suma voturilor diferite / suma voturilor comparabile pentru membrii fiecărui grup (doar mandatele cu voturi comparabile); mediana individuală și numărul de mandate.',
    fn:(parlamentari)=>{
      const num=v=>(v==null||v==='')?0:+v;
      const by=d3.group(parlamentari.filter(r=>num(r.comparabile)>0),r=>r.grup);
      const out=[];
      for(const [grup,rs] of by){
        const c=d3.sum(rs,r=>num(r.comparabile)),d=d3.sum(rs,r=>num(r.diferite));
        out.push({grup,mandate:rs.length,comparabile:c,diferite:d,
          rata_pct:Math.round(10000*d/c)/100,
          mediana_pct:Math.round(10000*d3.median(rs,r=>num(r.diferite)/num(r.comparabile)))/100});
      }
      return out.sort((a,b)=>b.rata_pct-a.rata_pct);
    }});
  dash.calc('pondere_individuala',{inputs:['parlamentari'],title:'Ponderea voturilor diferite, pe parlamentar (%)',description:'Voturi diferite / voturi comparabile × 100, pentru fiecare parlamentar cu voturi comparabile.',
    fn:(parlamentari)=>{
      const num=v=>(v==null||v==='')?0:+v;
      return parlamentari.filter(r=>num(r.comparabile)>0).map(r=>({parlamentar:r.parlamentar,grup:r.grup,comparabile:num(r.comparabile),pondere_pct:Math.round(10000*num(r.diferite)/num(r.comparabile))/100}));
    }});
  dash.calc('teme',{inputs:['proiecte'],title:'Voturi divergente pe partid și temă',description:'Suma voturilor în afara opțiunii dominante, în proiectele cele mai divizante ale fiecărui grup, pe temă.',
    fn:(proiecte)=>{
      const out=[];
      for(const [k,rs] of d3.group(proiecte,r=>r.grup+'|'+r.tema)){
        const [grup,tema]=k.split('|');
        out.push({cheie:k,grup,tema,divergente:d3.sum(rs,r=>+r.divergente),proiecte:rs.length});
      }
      return out;
    }});
  dash.calc('teme_top',{inputs:['proiecte'],title:'Tema dominantă a fracturilor, pe partid',description:'Pentru fiecare grup: tema cu cele mai multe voturi divergente și totalul voturilor divergente.',
    fn:(proiecte)=>{
      const out=[];
      for(const [grup,rs] of d3.group(proiecte,r=>r.grup)){
        const tot=d3.sum(rs,r=>+r.divergente);
        const byT=d3.rollups(rs,v=>d3.sum(v,r=>+r.divergente),r=>r.tema).sort((a,b)=>b[1]-a[1]);
        out.push({grup,tema:byT[0][0],divergente_tema:byT[0][1],divergente_total:tot});
      }
      return out;
    }});

  document.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>{const t=document.getElementById(b.getAttribute('data-jump'));if(t)t.scrollIntoView({behavior:'smooth',block:'start'});}));
})();
