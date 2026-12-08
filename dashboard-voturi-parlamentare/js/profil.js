(function(){
  const f1=d3.formatLocale({decimal:',',thousands:'.',grouping:[3],currency:['','']}).format('.1f');
  const pct1=v=>(v==null||!isFinite(v))?'—':f1(v)+'%';
  const norm=s=>[...String(s||'').normalize('NFD')].filter(c=>{const k=c.charCodeAt(0);return k<0x300||k>0x36f;}).join('').toLowerCase().replace(/[şș]/g,'s').replace(/[ţț]/g,'t').replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim();
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
  const fmtDate=s=>{const p=String(s).split('-');return p.length===3?p[2]+'.'+p[1]+'.'+p[0]:s;};
  const OPT_CLS={'Pentru':'dv-v-da','Împotrivă':'dv-v-nu','Abținere':'dv-v-ab'};
  let current=null;

  dash.calc('profil_index',{inputs:['parlamentari','profil_finale'],title:'Index pentru căutarea profilurilor',description:'Parlamentarii cu cel puțin un vot exprimat, cu voturile finale pe legi atașate, pentru căutare după nume.',
    fn:(parlamentari,profil_finale)=>{
      const fin=new Map(profil_finale.map(r=>[r.cod_mandat,r]));
      return parlamentari.filter(r=>+r.total_exprimat>0).map(r=>{
        const f=fin.get(r.cod_mandat)||{};
        return {cod_mandat:r.cod_mandat,parlamentar:r.parlamentar,camera:r.camera,circumscriptie:r.circumscriptie,grup:r.grup,
          total_exprimat:+r.total_exprimat,comparabile:+r.comparabile,diferite:+r.diferite,nu_a_votat:+r.nu_a_votat,
          loialitate_pct:+r.comparabile>0?Math.round(1000*(1-(+r.diferite)/(+r.comparabile)))/10:null,
          finale_exprimate:+f.finale_exprimate||0,finale_comparabile:+f.finale_comparabile||0,finale_diferite:+f.finale_diferite||0,
          cheie:norm(r.parlamentar)};
      }).sort((a,b)=>a.parlamentar.localeCompare(b.parlamentar,'ro'));
    }});

  function pick(cod){
    current=cod;
    const inp=document.querySelector('#profil-cauta');
    const d=dash.data('profil_index');
    if(inp&&d.status==='ok'){const r=d.data.find(x=>x.cod_mandat===cod);if(r)inp.value=r.parlamentar;}
    dash.draw('profil');dash.draw('profil-sugestii');
  }
  DV.openProfile=pick;

  dash.draw('profil-lista',dl=>{
    const d=dash.data('profil_index');
    if(d.status!=='ok'){dl.replaceChildren();return;}
    dl.replaceChildren(...d.data.map(r=>{const o=document.createElement('option');o.value=r.parlamentar;o.label=(r.camera==='Senat'?'Senat':'Camera')+' · '+r.grup+' · '+r.circumscriptie;return o;}));
  });

  function matches(q){
    const d=dash.data('profil_index');if(d.status!=='ok')return [];
    const k=norm(q);if(!k)return [];
    const toks=k.split(' ');
    return d.data.filter(r=>toks.every(t=>r.cheie.includes(t)));
  }

  dash.draw('profil-sugestii',box=>{
    const inp=document.querySelector('#profil-cauta');
    const q=inp?inp.value:'';
    box.replaceChildren();
    const m=matches(q);
    const cur=m.length===1?m[0]:m.find(r=>norm(r.parlamentar)===norm(q));
    if(!q||cur&&cur.cod_mandat===current)return;
    if(!m.length){box.appendChild(el('p','dv-muted','Niciun parlamentar nu se potrivește cu „'+q+'”.'));return;}
    for(const r of m.slice(0,14)){
      const b=el('button','dv-sug');b.type='button';
      const dot=el('span','dv-dot');dot.style.background=DV.color(r.grup);
      b.append(dot,r.parlamentar,el('span','dv-muted',' '+(r.camera==='Senat'?'S':'D')+' · '+r.grup));
      b.addEventListener('click',()=>pick(r.cod_mandat));
      box.appendChild(b);
    }
    if(m.length>14)box.appendChild(el('span','dv-muted','și încă '+(m.length-14)+'…'));
  });

  dash.draw('profil',box=>{
    const idx=dash.data('profil_index'),dv=dash.data('profil_divergente'),lg=dash.data('profil_legi');
    box.classList.toggle('dash-skeleton',idx.status==='loading');
    if(idx.status!=='ok'){box.replaceChildren();return;}
    const r=idx.data.find(x=>x.cod_mandat===current);
    box.replaceChildren();
    if(!r){box.appendChild(el('p','dv-muted','Scrie un nume (sau o parte din el) în câmpul de mai sus. Exemple: Bolojan, Grindeanu, Simion, Cerva.'));return;}
    const where='cod_mandat='+DV.enc(r.cod_mandat);
    const head=el('div','dv-prof-h');
    const dot=el('span','dv-dot');dot.style.background=DV.color(r.grup);dot.style.width=dot.style.height='14px';
    const nm=el('h3',null,r.parlamentar);nm.dataset.source='profil_index';nm.dataset.field='parlamentar';nm.dataset.where=where;
    head.append(dot,nm);
    const sub=el('p','dv-muted',(r.grup==='Neafiliati'?'Neafiliat':r.grup)+' · '+(r.camera==='Senat'?'senator':'deputat')+' · '+r.circumscriptie);
    const kp=el('div','dv-prof-kpis');
    const kpi=(lab,val,field,note)=>{const c=el('div','dv-prof-kpi');const v=el('div','dv-prof-v',val);if(field){v.dataset.source='profil_index';v.dataset.field=field;v.dataset.where=where;}c.append(el('div','dv-muted',lab),v);if(note)c.appendChild(el('div','dv-muted',note));kp.appendChild(c);};
    kpi('Voturi exprimate',DV.int(r.total_exprimat),'total_exprimat','toate voturile electronice, ' + DV.int(r.nu_a_votat)+' „prezent, nu a votat”');
    kpi('Loialitate față de grup',pct1(r.loialitate_pct),'loialitate_pct',r.comparabile?DV.int(r.comparabile-r.diferite)+' din '+DV.int(r.comparabile)+' voturi comparabile'+(r.grup==='Neafiliati'?', din perioadele în grup':', ca membru '+r.grup):'fără voturi comparabile (neafiliat)');
    const fl=r.finale_comparabile?100*(1-r.finale_diferite/r.finale_comparabile):null;
    kpi('Voturi finale pe legi',DV.int(r.finale_exprimate),'finale_exprimate','toată perioada, în orice grup: loialitate '+pct1(fl)+' pe '+DV.int(r.finale_comparabile)+' comparabile');
    kpi('Legi votate altfel decât grupul',DV.int(r.finale_diferite),'finale_diferite',null);
    box.append(head,sub,kp);
    if(dv.status!=='ok'||lg.status!=='ok'){box.appendChild(el('p','dv-muted','Se încarcă lista voturilor…'));return;}
    const L=new Map(lg.data.map(x=>[x.id_vot,x]));
    const rows=dv.data.filter(x=>x.cod_mandat===r.cod_mandat).map(x=>Object.assign({},L.get(x.id_vot),x)).sort((a,b)=>b.data.localeCompare(a.data)||a.cod.localeCompare(b.cod));
    if(!rows.length){box.appendChild(el('p',null,r.comparabile?'Nu a votat niciodată altfel decât majoritatea grupului la voturile finale pe legi.':'Ca neafiliat, voturile sale nu sunt comparate cu un grup.'));return;}
    const grps=[...new Set(rows.map(x=>x.grup_la_vot))];
    const h=el('h3',null,'Legile la care a votat altfel decât grupul ('+rows.length+')');
    const note=el('p','dv-muted','Votul final pe fiecare proiect; „majoritatea grupului” = opțiunea a peste jumătate dintre colegii de grup din aceeași Cameră care au votat. La voturile pe respingere, „Pentru” înseamnă pentru respingerea proiectului.'+(grps.length>1?' Parlamentarul a votat în grupuri diferite în perioadă; coloana Grup arată grupul de la data votului.':''));
    const wrap=el('div','dv-tablewrap dv-prof-tab');const t=el('table');
    const th=el('thead');const trh=el('tr');['Data','Cameră','Proiect','Titlu','Vot pe','Votul său','Majoritatea grupului','Grup'].forEach(x=>trh.appendChild(el('th',null,x)));th.appendChild(trh);
    const tb=el('tbody');
    for(const x of rows){
      const tr=el('tr');
      const w2='cod_mandat='+DV.enc(x.cod_mandat)+'&id_vot='+DV.enc(x.id_vot);
      const td=(txt,cls,src,field)=>{const c=el('td',cls,txt);if(src){c.dataset.source=src;c.dataset.field=field;c.dataset.where=src==='profil_legi'?'id_vot='+DV.enc(x.id_vot):w2;}tr.appendChild(c);return c;};
      td(fmtDate(x.data),'dv-nowrap','profil_legi','data');
      td(x.sursa==='Camera Deputaților'?'Camera':x.sursa==='Senat'?'Senat':'Comună');
      const c=td('','dv-nowrap');const a=el('a',null,x.cod);a.href=x.link;a.target='_blank';a.rel='noopener';c.appendChild(a);
      td(x.titlu,null,'profil_legi','titlu');
      td(x.tip==='Respingere'?'respingere':'adoptare');
      td(x.vot_propriu,OPT_CLS[x.vot_propriu],'profil_divergente','vot_propriu');
      td(x.majoritate_grup,null,'profil_divergente','majoritate_grup');
      td(x.grup_la_vot);
      tb.appendChild(tr);
    }
    t.append(th,tb);wrap.appendChild(t);
    box.append(h,note,wrap);
  });

  const inp=document.querySelector('#profil-cauta');
  if(inp){
    const onInput=()=>{
      const m=matches(inp.value);
      const exact=m.find(r=>norm(r.parlamentar)===norm(inp.value));
      if(exact)pick(exact.cod_mandat);else if(m.length===1)pick(m[0].cod_mandat);else dash.draw('profil-sugestii');
    };
    inp.addEventListener('input',onInput);
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){const m=matches(inp.value);if(m.length)pick(m[0].cod_mandat);}});
  }
})();
