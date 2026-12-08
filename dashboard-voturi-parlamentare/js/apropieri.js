(function(){
  const BLOCS=['SOS RO','UPR','Neafiliați','PACE'];
  const MAINP=['PNL','USR','PSD','AUR'];
  const bcol=b=>{const i=BLOCS.indexOf(b);const c=dash.colors;return i<0?'var(--cds-chart-muted)':c[(4+i)%c.length];};
  const p1=v=>(v==null||v==='')?'—':d3.formatLocale({decimal:',',thousands:'.',grouping:[3],currency:['','']}).format('.1f')(+v)+'%';
  const skel=(el,st)=>el.classList.toggle('dash-skeleton',st==='loading');
  const errBox=el=>{const p=document.createElement('p');p.className='dv-err';p.textContent='Datele nu s-au putut încărca.';el.replaceChildren(p);};

  dash.calc('apr_sumar',{inputs:['apr_parlamentari'],title:'Parlamentari după partidul cel mai apropiat',description:'Pentru fiecare bloc: câți parlamentari au acordul cel mai mare cu AUR, pe toate voturile și pe voturile finale.',
    fn:(apr_parlamentari)=>{
      const out=[];
      for(const b of ['SOS RO','UPR','Neafiliați','PACE']){
        const rs=apr_parlamentari.filter(r=>r.bloc===b);
        const fin=rs.filter(r=>r.cel_mai_apropiat_finale);
        out.push({bloc:b,membri:rs.length,aproape_AUR:rs.filter(r=>r.cel_mai_apropiat==='AUR').length,cu_finale:fin.length,aproape_AUR_finale:fin.filter(r=>r.cel_mai_apropiat_finale==='AUR').length});
      }
      return out;
    }});

  dash.draw('apr-cell',el=>{
    const d=dash.data(el.dataset.source);skel(el,d.status);
    if(d.status!=='ok'){el.textContent='—';return;}
    const w=new URLSearchParams(el.dataset.where||'');
    const row=d.data.find(r=>[...w].every(([k,v])=>String(r[k])===v));
    if(!row){el.textContent='—';return;}
    const v=row[el.dataset.field];
    el.textContent=el.dataset.fmt==='p1'?p1(v):String(v);
  });

  dash.draw('apr-bloc',el=>{
    const d=dash.data('apr_blocuri');skel(el,d.status);
    if(d.status==='error'){errBox(el);return;}
    if(d.status!=='ok'){el.replaceChildren();return;}
    const set=el.dataset.set;
    const rows=d.data.filter(r=>r.set_voturi===set);
    el.replaceChildren();
    const mk=(cls,txt)=>{const e=document.createElement('div');e.className=cls;if(txt!=null)e.textContent=txt;el.appendChild(e);return e;};
    mk('dv-heat-h','');
    for(const p of MAINP){const h=mk('dv-heat-h');const dot=document.createElement('span');dot.className='dv-dot';dot.style.background=DV.color(p);h.append(dot,p);}
    for(const b of BLOCS){
      const br=rows.filter(r=>r.bloc===b);
      if(!br.length)continue;
      const lab=mk('dv-heat-r');const dot=document.createElement('span');dot.className='dv-dot';dot.style.background=bcol(b);dot.style.marginRight='6px';lab.append(dot,b);
      const best=d3.max(br,r=>+r.acord_pct);
      for(const p of MAINP){
        const r=br.find(x=>x.partid===p);const c=mk('dv-heat-c');
        const bg=document.createElement('i');bg.className='dv-heat-bg';const s=document.createElement('span');
        if(r){bg.style.background=DV.color(p);bg.style.opacity=(0.1+0.8*(+r.acord_pct/100)).toFixed(2);
          s.dataset.source='apr_blocuri';s.dataset.field='acord_pct';s.dataset.where='cheie='+DV.enc(r.cheie);s.textContent=p1(r.acord_pct);
          if(+r.acord_pct===best)s.style.fontWeight='var(--cds-font-weight-medium)';
        }else{s.textContent='·';}
        c.append(bg,s);
      }
    }
  });

  dash.draw('apr-map',el=>{
    const d=dash.data('apr_parlamentari'),c=dash.data('apr_centre');skel(el,d.status);
    if(d.status==='error'||c.status==='error'){errBox(el);return;}
    if(d.status!=='ok'||c.status!=='ok'){el.replaceChildren();return;}
    const pts=d.data.map(r=>({...r,x:+r.dim1,y:+r.dim2}));const cs=c.data.map(r=>({...r,x:+r.dim1,y:+r.dim2,sx:+r.sd1,sy:+r.sd2}));
    const W=el.clientWidth||600,H=Math.max(320,Math.min(520,W*0.62)),m={l:16,r:16,t:16,b:40};
    el.replaceChildren();
    const svg=d3.select(el).append('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('height',H).attr('role','img').attr('aria-label','Harta de vot: parlamentarii SOS RO, UPR, PACE și neafiliați față de centrele PNL, USR, PSD, AUR, UDMR și minorități');
    const all=[...pts,...cs];
    const x=d3.scaleLinear().domain(d3.extent(all,p=>p.x)).nice().range([m.l,W-m.r]);
    const y=d3.scaleLinear().domain(d3.extent(all,p=>p.y)).nice().range([H-m.b,m.t]);
    svg.append('line').attr('x1',x(0)).attr('x2',x(0)).attr('y1',m.t).attr('y2',H-m.b).style('stroke','var(--cds-chart-grid)');
    svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(0)).attr('y2',y(0)).style('stroke','var(--cds-chart-grid)');
    svg.append('text').attr('x',m.l).attr('y',H-12).text('← coaliția PSD–PNL–UDMR');
    svg.append('text').attr('x',W-m.r).attr('y',H-12).attr('text-anchor','end').text('AUR →');
    const cg=svg.append('g');
    for(const k of cs){
      const col=MAINP.includes(k.grup)?DV.color(k.grup):'var(--cds-chart-muted)';
      cg.append('ellipse').attr('cx',x(k.x)).attr('cy',y(k.y)).attr('rx',Math.max(6,Math.abs(x(k.x+2*k.sx)-x(k.x)))).attr('ry',Math.max(6,Math.abs(y(k.y+2*k.sy)-y(k.y)))).style('fill',col).style('fill-opacity',0.12).style('stroke',col).style('stroke-opacity',0.6);
    }
    const tip=d3.select(el).append('div').attr('class','dv-tip').style('display','none');
    const show=(ev,r)=>{const [px,py]=d3.pointer(ev,el);tip.style('display',null).style('left',Math.max(0,Math.min(px+12,W-240))+'px').style('top',Math.min(py+12,H-90)+'px');tip.html('');tip.append('b').text(r.parlamentar);tip.append('div').text(`${r.bloc} · ${r.camera} · acum: ${r.grup_actual}`);tip.append('div').text(`acord: PNL ${p1(r.acord_PNL)} · USR ${p1(r.acord_USR)} · PSD ${p1(r.acord_PSD)} · AUR ${p1(r.acord_AUR)}`);tip.append('div').text('cel mai apropiat: '+r.cel_mai_apropiat);};
    const sym=d3.symbol().size(46);
    const shp={'SOS RO':d3.symbolCircle,'UPR':d3.symbolSquare,'Neafiliați':d3.symbolTriangle,'PACE':d3.symbolDiamond};
    svg.append('g').selectAll('path').data(pts).join('path').attr('d',r=>sym.type(shp[r.bloc]||d3.symbolCircle)()).attr('transform',r=>`translate(${x(r.x)},${y(r.y)})`)
      .style('fill',r=>bcol(r.bloc)).style('fill-opacity',0.85).style('stroke','var(--color-bg)').style('stroke-width',0.8).style('cursor','pointer')
      .on('pointerenter pointermove pointerdown',show).on('pointerleave',()=>tip.style('display','none'));
    const lg=svg.append('g');
    const left=cs.filter(k=>x(k.x)<x(-0.15)).sort((a,b)=>y(a.y)-y(b.y));
    left.forEach((k,i)=>{lg.append('text').attr('x',x(k.x)).attr('y',y(k.y)-26+i*0).attr('dy',(i-(left.length-1)/2)*13).attr('text-anchor','middle').style('fill','var(--color-fg)').style('font-weight','var(--cds-font-weight-medium)').text(k.grup);});
    for(const k of cs.filter(k=>x(k.x)>=x(-0.15))){lg.append('text').attr('x',x(k.x)).attr('y',y(k.y)).attr('dy','0.35em').attr('text-anchor','middle').style('fill','var(--color-fg)').style('font-weight','var(--cds-font-weight-medium)').text(k.grup);}
  });

  dash.draw('apr-trim',el=>{
    const d=dash.data('apr_trimestre');skel(el,d.status);
    if(d.status==='error'){errBox(el);return;}
    if(d.status!=='ok'){el.replaceChildren();return;}
    const b=el.dataset.bloc;const rows=d.data.filter(r=>r.bloc===b).map(r=>({...r,v:+r.acord_pct,n:+r.voturi}));
    const qs=[...new Set(d.data.map(r=>r.trimestru))].sort();
    const W=el.clientWidth||320,H=220,m={l:36,r:10,t:10,b:28};
    el.replaceChildren();
    const svg=d3.select(el).append('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('height',H).attr('role','img').attr('aria-label',`Acordul ${b} cu PNL, USR, PSD și AUR, pe trimestre`);
    const x=d3.scalePoint().domain(qs).range([m.l,W-m.r]).padding(0.2);const y=d3.scaleLinear().domain([0,100]).range([H-m.b,m.t]);
    const ya=svg.append('g').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat(v=>v+'%').tickSize(-(W-m.l-m.r)));ya.select('.domain').remove();ya.selectAll('line').style('stroke','var(--cds-chart-grid)');
    const step=W<420?2:1;
    const xa=svg.append('g').attr('transform',`translate(0,${H-m.b})`).call(d3.axisBottom(x).tickValues(qs.filter((q,i)=>i%step===0)).tickFormat(q=>q.replace('20','').replace('-T','T')).tickSize(0));xa.select('.domain').remove();xa.selectAll('text').attr('dy','1em');
    const tip=d3.select(el).append('div').attr('class','dv-tip').style('display','none');
    for(const p of MAINP){
      const s=qs.map(q=>rows.find(r=>r.partid===p&&r.trimestru===q)).filter(Boolean);
      svg.append('path').datum(s).attr('d',d3.line().x(r=>x(r.trimestru)).y(r=>y(r.v))).style('fill','none').style('stroke',DV.color(p)).style('stroke-width',2);
      svg.append('g').selectAll('circle').data(s).join('circle').attr('cx',r=>x(r.trimestru)).attr('cy',r=>y(r.v)).attr('r',r=>r.n<60?2.5:3.5).style('fill',r=>r.n<60?'var(--color-bg)':DV.color(p)).style('stroke',DV.color(p)).style('stroke-width',1.5)
        .on('pointerenter pointerdown',(ev,r)=>{const [px,py]=d3.pointer(ev,el);tip.style('display',null).style('left',Math.max(0,Math.min(px+10,W-200))+'px').style('top',(py+10)+'px');tip.html('');tip.append('b').text(`${b} – ${p}, ${r.trimestru}`);tip.append('div').text(`${p1(r.v)} acord · ${r.n} voturi`);})
        .on('pointerleave',()=>tip.style('display','none'));
    }
  });

  dash.draw('apr-tabel',el=>{
    const d=dash.data('apr_parlamentari');
    if(d.status!=='ok'){el.replaceChildren();return;}
    el.replaceChildren();
    const cols=['parlamentar','camera','bloc','grup_actual','acord_PNL','acord_USR','acord_PSD','acord_AUR','cel_mai_apropiat','marja_pp','cel_mai_apropiat_finale'];
    const num=new Set(['acord_PNL','acord_USR','acord_PSD','acord_AUR','marja_pp']);
    for(const r of d.data){
      const tr=document.createElement('tr');tr.dataset.key=DV.enc(r.parlamentar);
      for(const c of cols){const td=document.createElement('td');if(num.has(c)){td.className='n';td.textContent=c==='marja_pp'?(r[c]===''?'—':d3.formatLocale({decimal:',',thousands:'.',grouping:[3],currency:['','']}).format('.1f')(+r[c])):p1(r[c]);}else td.textContent=r[c]||'—';
        if(c==='bloc'){const dot=document.createElement('span');dot.className='dv-dot';dot.style.background=bcol(r.bloc);dot.style.marginRight='6px';td.prepend(dot);}
        tr.appendChild(td);}
      el.appendChild(tr);
    }
  });

  dash.draw('apr-legend',el=>{
    el.replaceChildren();
    const sym={'SOS RO':'●','UPR':'■','Neafiliați':'▲','PACE':'◆'};
    for(const b of BLOCS){const s=document.createElement('span');const i=document.createElement('b');i.textContent=sym[b]+' ';i.style.color=bcol(b);s.append(i,b);el.appendChild(s);}
    const e=document.createElement('span');e.textContent='· elipsele: centrul ±2 abateri standard pentru membrii stabili ai partidelor';el.appendChild(e);
  });
})();
