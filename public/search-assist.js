// Local search suggestions; typing never spends credits or claims a price/stock.
(function(root){
  const clean=value=>String(value??'').replace(/\s+/g,' ').trim().slice(0,150);
  const normalize=value=>clean(value).normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const key=value=>normalize(value).replace(/[^a-z0-9]/g,'');
  const popular=['Furadeira Bosch','Smartphone Samsung Galaxy','Fone Bluetooth','Air fryer','Notebook Dell','Smart TV','Geladeira','Máquina de lavar','Parafusadeira','Pneu para moto','Pneu para carro','Bateria automotiva'];
  function variants(value){
    const raw=clean(value),n=normalize(raw),out=[];
    // Format a common model only as an optional suggestion; preserve the user's original query.
    const formatted=raw.replace(/\bmt[\s-]?0([379])\b/gi,'MT-0$1');
    if(formatted!==raw&&normalize(formatted)!==n)out.push(formatted);
    const p=formatted.replace(/^pneus?\s*/i,'').trim();
    if(/^pneus?(?:\s|$)/i.test(raw)&&!/(dianteir|traseir)/.test(n)){
      const tail=p?' '+p:'';
      out.push('Pneu dianteiro'+tail,'Pneu traseiro'+tail);
    }
    if(/\bfones?\b/.test(n)&&!/microfone/.test(n))out.push(raw+' com microfone');
    if(/\bfones?\b/.test(n)&&!/bluetooth|sem fio|com fio/.test(n))out.push(raw+' Bluetooth');
    if(/\b(furadeira|parafusadeira)\b/.test(n)&&!/bateria|sem fio|com fio/.test(n))out.push(raw+' a bateria',raw+' com fio');
    if(/^pneus?$/.test(n))out.push('Pneu para moto','Pneu para carro');
    return out.map(clean).filter(Boolean);
  }
  function suggestions(value,recent=[]){
    const raw=clean(value),n=normalize(raw),items=[],seen=new Set();
    const push=(query,kind,exact=false)=>{
      const q=clean(query);if(q.length<2)return;
      const id=exact?'exact:'+normalize(q):normalize(q);
      if(seen.has(id)||(!exact&&normalize(q)===n))return;
      seen.add(id);items.push({query:q,kind});
    };
    const history=Array.isArray(recent)?recent.filter(x=>typeof x==='string'):[];
    if(!raw){history.slice(0,5).forEach(q=>push(q,'recent'));popular.forEach(q=>push(q,'popular'));return items.slice(0,6)}
    if(raw.length>=2)push(raw,'exact',true);
    const tokens=n.split(/[^a-z0-9]+/).filter(Boolean);
    const matches=q=>{const s=normalize(q),k=key(q);return Boolean(key(raw))&&(s.includes(n)||k.includes(key(raw))||tokens.every(t=>s.includes(t)))};
    history.filter(matches).forEach(q=>push(q,'recent'));
    if(raw.length>=3)variants(raw).forEach(q=>push(q,'refine'));
    popular.filter(matches).forEach(q=>push(q,'popular'));
    return items.slice(0,6);
  }
  root.MGSearchAssist=Object.freeze({clean,suggestions});
})(globalThis);
