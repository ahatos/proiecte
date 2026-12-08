(function(){
  const P=['PNL','USR','PSD','AUR'];
  const f1=d3.formatLocale({decimal:',',thousands:'.',grouping:[3],currency:['','']}).format('.1f');
  const pct=v=>(v==null||v==='')?'—':f1(+v)+'%';
  const skel=(el,st)=>el.classList.toggle('dash-skeleton',st==='loading');

  dash.calc('scor_lat',{inputs:['scor_parlamentari','scor_prior'],title:'Scorul de apropiere, pe parlamentar',description:'Pentru fiecare membru PNL, USR, PSD, AUR: din voturile la care propriul partid și partidul X au votat diferit, ponderea în care a votat ca X, corectată empiric-bayesian (beta-binomial) spre media partidului. Plus loialitatea față de propriul partid.',
    fn:(scor_parlamentari,scor_prior)=>{
      const PP=['PNL','USR','PSD','AUR'];
      const pri={};for(const r of scor_prior)pri[r.partid+'|'+r.catre]={a:+r.alfa,b:+r.beta};
      const r1=v=>Math.round(v*10)/10;
      return scor_parlamentari.map(r=>{
        const o={parlamentar:r.parlamentar,partid:r.partid,camera:r.camera,voturi:+r.voturi,loialitate:r1(100*(+r.k_propriu)/(+r.n_propriu))};
        for(const X of PP){
          if(X===r.partid||r['n_'+X]===''||r['n_'+X]==null){o['scor_'+X]=null;o['n_'+X]=null;o['k_'+X]=null;continue;}
          const n=+r['n_'+X],k=+r['k_'+X],p=pri[r.partid+'|'+X];
          o['n_'+X]=n;o['k_'+X]=k;o['scor_'+X]=p?r1(100*(k+p.a)/(n+p.a+p.b)):null;
        }
        return o;
      });
    }});

  dash.draw('scor-medii',el=>{
    const d=dash.data('scor_prior');skel(el,d.status);
    if(d.status!=='ok'){el.replaceChildren();return;}
    el.replaceChildren();
    const mk=(cls,txt)=>{const e=document.createElement('div');e.className=cls;if(txt!=null)e.textContent=txt;el.appendChild(e);return e;};
    const max=d3.max(d.data,r=>+r.medie_pct)||1;
    mk('dv-heat-h','Membrii … votează ca');
    for(const X of P){const h=mk('dv-heat-h');const dot=document.createElement('span');dot.className='dv-dot';dot.style.background=DV.color(X);h.append(dot,X);}
    for(const g of P){
      const lab=mk('dv-heat-r');const dot=document.createElement('span');dot.className='dv-dot';dot.style.background=DV.color(g);dot.style.marginRight='6px';lab.append(dot,g);
      for(const X of P){
        const c=mk('dv-heat-c');const bg=document.createElement('i');bg.className='dv-heat-bg';const s=document.createElement('span');
        const r=d.data.find(x=>x.partid===g&&x.catre===X);
        if(r){bg.style.background=DV.color(X);bg.style.opacity=(0.1+0.8*(+r.medie_pct)/max).toFixed(2);s.dataset.source='scor_prior';s.dataset.field='medie_pct';s.dataset.where='cheie='+DV.enc(r.cheie);s.textContent=pct(r.medie_pct);}
        else{s.textContent='—';s.style.color='var(--color-fg-muted)';}
        c.append(bg,s);
      }
    }
  });

  dash.draw('scor-top',el=>{
    const d=dash.data('scor_lat');skel(el,d.status);
    if(d.status!=='ok'){el.replaceChildren();return;}
    const g=el.dataset.party,X=el.dataset.catre;
    const rows=d.data.filter(r=>r.partid===g&&r['n_'+X]!=null&&r['n_'+X]>=20).sort((a,b)=>b['scor_'+X]-a['scor_'+X]).slice(0,5);
    const max=d3.max(d.data.filter(r=>r.partid===g),r=>r['scor_'+X])||1;
    el.replaceChildren();
    for(const r of rows){
      const where='parlamentar='+DV.enc(r.parlamentar);
      const li=document.createElement('li');li.className='dv-scor-li';
      const nm=document.createElement('span');nm.className='dv-scor-nm';nm.dataset.source='scor_lat';nm.dataset.field='parlamentar';nm.dataset.where=where;nm.textContent=r.parlamentar;
      if(r.camera==='Senat'){const s=document.createElement('span');s.className='dv-muted';s.textContent=' (S)';nm.appendChild(s);}
      const v=document.createElement('b');v.className='dv-scor-v';v.dataset.source='scor_lat';v.dataset.field='scor_'+X;v.dataset.where=where;v.textContent=pct(r['scor_'+X]);
      const bar=document.createElement('div');bar.className='dv-scor-bar';const i=document.createElement('i');i.style.width=(100*r['scor_'+X]/max)+'%';i.style.background=DV.color(X);bar.appendChild(i);
      const kn=document.createElement('span');kn.className='dv-muted dv-scor-kn';
      const k=document.createElement('span');k.dataset.source='scor_lat';k.dataset.field='k_'+X;k.dataset.where=where;k.textContent=r['k_'+X];
      const n=document.createElement('span');n.dataset.source='scor_lat';n.dataset.field='n_'+X;n.dataset.where=where;n.textContent=r['n_'+X];
      kn.append(k,' din ',n);
      li.append(nm,v,bar,kn);el.appendChild(li);
    }
  });

  dash.draw('scor-tabel',el=>{
    const d=dash.data('scor_lat');
    if(d.status!=='ok'){el.replaceChildren();return;}
    const sel=document.querySelector('#scor-partid');const g=sel?sel.value:'PNL';
    const sortX=P.filter(X=>X!==g);
    const rows=d.data.filter(r=>r.partid===g).sort((a,b)=>d3.max(sortX,X=>b['scor_'+X]||0)-d3.max(sortX,X=>a['scor_'+X]||0));
    el.replaceChildren();
    for(const r of rows){
      const tr=document.createElement('tr');tr.dataset.key=DV.enc(r.parlamentar);
      const td=(t,cls)=>{const c=document.createElement('td');if(cls)c.className=cls;c.textContent=t;tr.appendChild(c);return c;};
      td(r.parlamentar);td(r.camera||'—');td(DV.int(r.voturi),'n');td(pct(r.loialitate),'n');
      for(const X of P){td(r['scor_'+X]==null?'—':pct(r['scor_'+X]),'n');}
      el.appendChild(tr);
    }
  });

  document.querySelectorAll('#scor-partid').forEach(s=>s.addEventListener('change',()=>dash.draw('scor-tabel')));
})();
