(function(){
  const skel=(el,st)=>el.classList.toggle('dash-skeleton',st==='loading');
  const errBox=el=>{const p=document.createElement('p');p.className='dv-err';p.textContent='Datele nu s-au putut încărca.';el.replaceChildren(p);};

  dash.draw('dot',el=>{el.style.background=DV.color(el.dataset.party);});

  dash.draw('cell',el=>{
    const d=dash.data(el.dataset.source);skel(el,d.status);
    if(d.status!=='ok'){el.textContent='—';return;}
    const w=new URLSearchParams(el.dataset.where||'');
    const row=d.data.find(r=>[...w].every(([k,v])=>String(r[k])===v));
    el.textContent=row?DV.fmt(row[el.dataset.field],el.dataset.fmt):'—';
  });

  dash.draw('lede',el=>{
    const d=dash.data('grupuri');skel(el,d.status);
    if(d.status!=='ok'){el.textContent='—';return;}
    const rows=d.data.filter(r=>DV.PARTIES.includes(r.grup)).sort((a,b)=>b.rata_pct-a.rata_pct);
    if(rows.length<2){el.textContent='—';return;}
    const hi=rows[0],lo=rows[rows.length-1];
    const mk=(r,f,txt)=>{const s=document.createElement('b');s.textContent=txt;return s;};
    el.replaceChildren('Dintre cele patru partide, ',mk(hi,'grup',hi.grup),' votează cel mai des diferit de propria majoritate (',mk(hi,'rata_pct',DV.pct(hi.rata_pct)),' din voturi), iar ',mk(lo,'grup',lo.grup),' cel mai rar (',mk(lo,'rata_pct',DV.pct(lo.rata_pct)),'). Proiectele care i-au divizat au teme diferite: economie la PNL, legi simbolice și mediu la USR, legi simbolice, instituții și pensii la PSD, iar la AUR justiție, identitate și sănătate.');
  });

  dash.draw('bar-grupuri',el=>{
    const d=dash.data('grupuri');skel(el,d.status);
    if(d.status==='error'){errBox(el);return;}
    if(d.status!=='ok'){el.replaceChildren();return;}
    const rows=d.data, W=el.clientWidth||600, bh=26, gap=6;
    el.replaceChildren();
    const svg=d3.select(el).append('svg').attr('role','img').attr('aria-label','Ponderea voturilor diferite de majoritatea grupului, pe grup parlamentar');
    const tmp=svg.append('g');
    const lw=d3.max(rows,r=>{const t=tmp.append('text').text(r.grup);const w=t.node().getComputedTextLength();t.remove();return w;})||60;
    tmp.remove();
    const m={l:lw+12,r:56,t:4,b:22};
    const H=m.t+m.b+rows.length*(bh+gap);
    svg.attr('viewBox',`0 0 ${W} ${H}`).attr('height',H);
    const x=d3.scaleLinear().domain([0,d3.max(rows,r=>r.rata_pct)*1.05]).range([m.l,W-m.r]);
    const ax=svg.append('g').attr('transform',`translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(Math.max(2,Math.floor((W-m.l-m.r)/80))).tickFormat(v=>v+'%').tickSize(-(H-m.t-m.b)));
    ax.select('.domain').remove();ax.selectAll('line').style('stroke','var(--cds-chart-grid)');
    const tip=d3.select(el).append('div').attr('class','dv-tip').style('display','none');
    const g=svg.selectAll('g.r').data(rows).join('g').attr('class','r').attr('transform',(r,i)=>`translate(0,${m.t+i*(bh+gap)})`);
    g.append('text').attr('x',m.l-8).attr('y',bh/2).attr('dy','0.35em').attr('text-anchor','end').style('fill',r=>DV.PARTIES.includes(r.grup)?'var(--color-fg)':null).text(r=>r.grup);
    g.append('rect').attr('x',m.l).attr('height',bh).attr('rx',3).attr('width',r=>Math.max(1,x(r.rata_pct)-m.l)).style('fill',r=>DV.color(r.grup))
      .on('pointerenter pointermove pointerdown',(ev,r)=>{const [px,py]=d3.pointer(ev,el);tip.style('display',null).style('left',Math.max(0,Math.min(px+12,W-220))+'px').style('top',(py+12)+'px');tip.html('');tip.append('b').text(r.grup);tip.append('div').text(`${DV.pct(r.rata_pct)} voturi diferite · ${DV.int(r.diferite)} din ${DV.int(r.comparabile)} comparabile`);tip.append('div').text(`${r.mandate} mandate · mediană ${DV.pct(r.mediana_pct)}`);})
      .on('pointerleave',()=>tip.style('display','none'));
    g.append('text').attr('x',r=>x(r.rata_pct)+6).attr('y',bh/2).attr('dy','0.35em').text(r=>DV.pct(r.rata_pct));
  });

  dash.draw('strip',el=>{
    const d=dash.data('pondere_individuala');skel(el,d.status);
    if(d.status==='error'){errBox(el);return;}
    if(d.status!=='ok'){el.replaceChildren();return;}
    const pi=dash.data('parlamentari');
    const info=new Map((pi.status==='ok'?pi.data:[]).map(r=>[r.parlamentar,r]));
    const rows=d.data.filter(r=>DV.PARTIES.includes(r.grup)&&r.comparabile>=100);
    const W=el.clientWidth||600, band=58, m={l:44,r:16,t:8,b:24}, H=m.t+m.b+band*DV.PARTIES.length;
    el.replaceChildren();
    const svg=d3.select(el).append('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('height',H).attr('role','img').attr('aria-label','Distribuția ponderii voturilor diferite, pe parlamentar, pentru PNL, USR, PSD și AUR');
    const x=d3.scaleLinear().domain([0,Math.max(5,d3.max(rows,r=>r.pondere_pct)*1.04)]).range([m.l,W-m.r]);
    const y=d3.scaleBand().domain(DV.PARTIES).range([m.t,H-m.b]).padding(0.15);
    const ax=svg.append('g').attr('transform',`translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(Math.max(2,Math.floor((W-m.l-m.r)/70))).tickFormat(v=>v+'%').tickSize(-(H-m.t-m.b)));
    ax.select('.domain').remove();ax.selectAll('line').style('stroke','var(--cds-chart-grid)');
    svg.append('g').selectAll('text').data(DV.PARTIES).join('text').attr('x',4).attr('y',p=>y(p)+y.bandwidth()/2).attr('dy','0.35em').style('fill','var(--color-fg)').text(p=>p);
    const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return ((h>>>0)%1000)/1000;};
    for(const p of DV.PARTIES){
      const med=d3.median(rows.filter(r=>r.grup===p),r=>r.pondere_pct);
      if(med!=null)svg.append('line').attr('x1',x(med)).attr('x2',x(med)).attr('y1',y(p)).attr('y2',y(p)+y.bandwidth()).style('stroke','var(--color-fg)').style('stroke-width',2);
    }
    const tip=d3.select(el).append('div').attr('class','dv-tip').style('display','none');
    const show=(ev,r)=>{const [px,py]=d3.pointer(ev,el);const i=info.get(r.parlamentar)||{};tip.style('display',null).style('left',Math.max(0,Math.min(px+12,W-230))+'px').style('top',(py+12)+'px');tip.html('');tip.append('b').text(r.parlamentar);tip.append('div').text(`${r.grup} · ${i.camera||''} · ${i.circumscriptie||''}`);tip.append('div').text(`${DV.pct(r.pondere_pct)} voturi diferite (${DV.int(+i.diferite||0)} din ${DV.int(r.comparabile)})`);};
    svg.append('g').selectAll('circle').data(rows).join('circle')
      .attr('cx',r=>x(r.pondere_pct)).attr('cy',r=>y(r.grup)+4+hash(r.parlamentar)*(y.bandwidth()-8)).attr('r',4)
      .style('fill',r=>DV.color(r.grup)).style('fill-opacity',0.75).style('cursor','pointer')
      .on('pointerenter pointermove pointerdown',show).on('pointerleave',()=>tip.style('display','none'));
  });

  dash.draw('heat',el=>{
    const d=dash.data('teme'), pr=dash.data('proiecte');skel(el,d.status);
    if(d.status==='error'){errBox(el);return;}
    if(d.status!=='ok'){el.replaceChildren();return;}
    const rows=d.data, temas=d3.rollups(rows,v=>d3.sum(v,r=>r.divergente),r=>r.tema).sort((a,b)=>b[1]-a[1]).map(t=>t[0]);
    const max=d3.max(rows,r=>r.divergente)||1;
    const proj=pr.status==='ok'?pr.data:[];
    el.replaceChildren();
    const mk=(cls,txt)=>{const e=document.createElement('div');e.className=cls;if(txt!=null)e.textContent=txt;el.appendChild(e);return e;};
    mk('dv-heat-h','Temă');
    for(const p of DV.PARTIES){const h=mk('dv-heat-h');const dot=document.createElement('span');dot.className='dv-dot';dot.style.background=DV.color(p);h.append(dot,p);}
    const tip=document.createElement('div');tip.className='dv-tip';tip.style.display='none';
    for(const t of temas){
      mk('dv-heat-r',t);
      for(const p of DV.PARTIES){
        const r=rows.find(x=>x.grup===p&&x.tema===t);
        const c=mk('dv-heat-c');
        const bg=document.createElement('i');bg.className='dv-heat-bg';
        const s=document.createElement('span');
        if(r){bg.style.background=DV.color(p);bg.style.opacity=(0.12+0.78*r.divergente/max).toFixed(2);
          s.textContent=DV.int(r.divergente);
          const list=proj.filter(x=>x.grup===p&&x.tema===t).map(x=>x.titlu_scurt);
          const on=()=>{const b=el.getBoundingClientRect(),cb=c.getBoundingClientRect();tip.replaceChildren();const h=document.createElement('b');h.textContent=`${p} · ${t}: ${DV.int(r.divergente)} voturi divergente`;tip.appendChild(h);for(const l of list){const li=document.createElement('div');li.textContent='• '+l;tip.appendChild(li);}tip.style.display='';tip.style.left=Math.max(0,Math.min(cb.left-b.left,b.width-260))+'px';tip.style.top=(cb.bottom-b.top+4)+'px';};
          c.addEventListener('pointerenter',on);c.addEventListener('pointerdown',on);c.addEventListener('pointerleave',()=>{tip.style.display='none';});
        }else{s.textContent='·';s.style.color='var(--color-fg-muted)';}
        c.append(bg,s);
      }
    }
    el.appendChild(tip);
  });

  dash.draw('proiecte',el=>{
    const d=dash.data('proiecte');skel(el,d.status);
    if(d.status==='error'){const li=document.createElement('li');li.className='dv-err';li.textContent='Datele nu s-au putut încărca.';el.replaceChildren(li);return;}
    if(d.status!=='ok'){el.replaceChildren();return;}
    const p=el.dataset.party;
    const rows=d.data.filter(r=>r.grup===p).sort((a,b)=>+a.loc-+b.loc);
    el.replaceChildren();
    for(const r of rows){
      const li=document.createElement('li');li.className='dv-proj';
      const cell=(tag,f,txt,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=txt;return e;};
      const top=document.createElement('div');top.className='dv-proj-top';
      top.append(cell('span','loc',r.loc,'dv-rank'),cell('span','titlu_scurt',r.titlu_scurt,'dv-proj-title'));
      const chip=cell('span','tema',r.tema,'dv-chip');
      const meta=document.createElement('div');meta.className='dv-muted';
      const dt=DV.parseDate(r.data_vot);
      meta.append(cell('span','cod',r.cod),' · ',cell('span','camera',r.camera),' · ',cell('span','data_vot',dt?DV.fmtDate(dt):r.data_vot),' · opțiune dominantă: ',cell('span','optiune_majoritara',r.optiune_majoritara));
      const P=+r.pentru,I=+r.impotriva,A=+r.abtineri,T=P+I+A||1;
      const bar=document.createElement('div');bar.className='dv-split';bar.setAttribute('role','img');bar.setAttribute('aria-label',`${P} pentru, ${I} împotrivă, ${A} abțineri`);
      for(const [v,c] of [[P,'var(--color-ok)'],[I,'var(--color-bad)'],[A,'var(--cds-chart-muted)']]){const i=document.createElement('i');i.style.width=(100*v/T)+'%';i.style.background=c;bar.appendChild(i);}
      const leg=document.createElement('div');leg.className='dv-split-l';
      const it=(f,v,lab)=>{const s=document.createElement('span');s.append(cell('b',f,DV.int(+v)),' '+lab);return s;};
      leg.append(it('pentru',P,'pentru'),it('impotriva',I,'împotrivă'),it('abtineri',A,'abțineri'));
      const dv=document.createElement('span');dv.append(cell('b','divergente',DV.int(+r.divergente)),' din ',cell('span','exprimate',DV.int(+r.exprimate)),' în afara opțiunii dominante');leg.appendChild(dv);
      const ctx=document.createElement('p');ctx.className='dv-ctx';ctx.appendChild(cell('span','context_presa',r.context_presa));
      if(r.link_presa&&/^https?:\/\//.test(r.link_presa)){const a=document.createElement('a');a.href=r.link_presa;a.target='_blank';a.rel='noopener';let host='';try{host=new URL(r.link_presa).hostname.replace(/^www\./,'');}catch(e){}a.textContent=host||'sursă';const s=document.createElement('span');s.className='dv-muted';s.append(' Sursă: ',a);ctx.appendChild(s);}
      li.append(top,chip,meta,bar,leg,ctx);
      el.appendChild(li);
    }
  });

  const tableRow=(r,cols,pct)=>{const tr=document.createElement('tr');for(const c of cols){const td=document.createElement('td');if(c.n)td.className='n';td.textContent=c.f==='pondere_pct'?(pct.get(r.parlamentar)!=null?DV.pct(pct.get(r.parlamentar)):'—'):(c.n?DV.int(+r[c.f]):(r[c.f]||''));tr.appendChild(td);}return tr;};

  dash.draw('disidenti',el=>{
    const d=dash.data('parlamentari'),q=dash.data('pondere_individuala');
    if(d.status!=='ok'||q.status!=='ok'){el.replaceChildren();return;}
    const pct=new Map(q.data.map(r=>[r.parlamentar,r.pondere_pct]));
    const cols=[{f:'grup'},{f:'parlamentar'},{f:'camera'},{f:'circumscriptie'},{f:'comparabile',n:1},{f:'diferite',n:1},{f:'pondere_pct',n:1}];
    el.replaceChildren();
    for(const p of DV.PARTIES){
      d.data.filter(r=>r.grup===p&&+r.comparabile>=300).sort((a,b)=>(pct.get(b.parlamentar)||0)-(pct.get(a.parlamentar)||0)).slice(0,5).forEach(r=>el.appendChild(tableRow(r,cols,pct)));
    }
  });

  dash.draw('bihor',el=>{
    const d=dash.data('parlamentari'),q=dash.data('pondere_individuala');
    if(d.status!=='ok'||q.status!=='ok'){el.replaceChildren();return;}
    const pct=new Map(q.data.map(r=>[r.parlamentar,r.pondere_pct]));
    const cols=[{f:'parlamentar'},{f:'camera'},{f:'grup'},{f:'total_exprimat',n:1},{f:'comparabile',n:1},{f:'diferite',n:1},{f:'pondere_pct',n:1},{f:'nu_a_votat',n:1}];
    el.replaceChildren();
    d.data.filter(r=>r.circumscriptie==='BIHOR').sort((a,b)=>(pct.get(b.parlamentar)||0)-(pct.get(a.parlamentar)||0)).forEach(r=>el.appendChild(tableRow(r,cols,pct)));
  });

  dash.draw('metodologie',el=>{
    const d=dash.data('metodologie');
    if(d.status!=='ok'){el.replaceChildren();return;}
    el.replaceChildren();
    for(const r of d.data){const tr=document.createElement('tr');const a=document.createElement('td');a.textContent=r.cheie;const b=document.createElement('td');b.textContent=r.valoare;tr.append(a,b);el.appendChild(tr);}
  });
})();
