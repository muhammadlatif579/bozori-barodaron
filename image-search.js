// image-search.js v23 - ТАЙЁР! Токен гузошта шуд!
let _embCache = null, _origProducts = null, _prototypes = null;

const HF_TOKEN = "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";

function cosSim(a,b){ let dot=0,na=0,nb=0; for(let i=0;i<a.length;i++){ dot+=a[i]*b[i]; na+=a[i]*a[i]; nb+=b[i]*b[i]; } return dot/(Math.sqrt(na)*Math.sqrt(nb)+0.000001); }
function getCategory(p){
  let t = ((p.name||'')+' '+(p.category||'')+' '+(p.cat||'')).toLowerCase();
  if(t.includes('красов')||t.includes('кроссов')||t.includes('пойафзол')||t.includes('ботин')||t.includes('туфл')||t.includes('кед')||t.includes('обув')||t.includes('sneaker')) return 'shoes';
  if(t.includes('соат')||t.includes('час')||t.includes('watch')) return 'watch';
  if(t.includes('куртка')||t.includes('курта')||t.includes('пальто')||t.includes('жакет')||t.includes('кофта')||t.includes('худи')||t.includes('свитер')||t.includes('либос')||t.includes('платье')||t.includes('костюм')||t.includes('рубашка')||t.includes('футболка')||t.includes('штаны')||t.includes('джинс')||t.includes('юбка')||t.includes('jacket')) return 'clothes';
  if(t.includes('сумка')||t.includes('рюкзак')||t.includes('кошелек')) return 'bag';
  if(t.includes('наушник')||t.includes('телефон')||t.includes('headphone')) return 'tech';
  if(t.includes('очк')||t.includes('очки')||t.includes('айнак')) return 'glasses';
  return 'other';
}
function buildPrototypes(list){
  if(_prototypes) return _prototypes;
  let sums={}, counts={};
  for(let p of list){
    let emb = _embCache[p.imgCode] || _embCache[p.id]; if(!emb) continue;
    let cat = getCategory(p);
    if(!sums[cat]){ sums[cat]=new Array(emb.length).fill(0); counts[cat]=0; }
    for(let i=0;i<emb.length;i++) sums[cat][i]+=emb[i];
    counts[cat]++;
  }
  _prototypes={};
  for(let cat in sums){ let n=counts[cat]; _prototypes[cat]=sums[cat].map(v=>v/n); }
  return _prototypes;
}
function restoreAll(){ if(_origProducts){ try{ if(typeof renderProducts==='function') renderProducts(_origProducts); else if(typeof showProducts==='function') showProducts(_origProducts); else if(typeof displayProducts==='function') displayProducts(_origProducts); else location.reload(); }catch(e){ location.reload(); } } else location.reload(); }
window.restoreAllProducts = restoreAll;

async function getQueryEmbedding(file){
  let res = await fetch("https://router.huggingface.co/hf-inference/models/openai/clip-vit-base-patch32", {
    method: "POST",
    headers: { "Authorization": "Bearer " + HF_TOKEN, "Content-Type": "application/octet-stream" },
    body: file
  });
  if(!res.ok) throw new Error("Сервер ҷавоб надод: "+res.status);
  let data = await res.json();
  if(Array.isArray(data)) return data;
  if(data.embedding) return data.embedding;
  if(Array.isArray(data[0])) return data[0];
  throw new Error("Embedding наомад");
}

async function searchByImage(input){
  try{
    let file = input?.files?.[0]; if(!file) return;
    let syncEl = document.getElementById("sync"); if(syncEl) syncEl.innerText = "⏳ Ҷустуҷӯ... 1 сония...";
    let t0 = Date.now();
    if(!_origProducts){ try{ if(typeof products!=='undefined' && products.length>0) _origProducts=[...products]; }catch(e){} }
    let list = _origProducts || [];
    if(list.length==0){ let r=await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/products_1.json?t='+Date.now()); list=await r.json(); _origProducts=[...list]; }
    if(!_embCache){
      try{ let c=localStorage.getItem('emb_cache_v1'); if(c && c.length>1000) _embCache=JSON.parse(c); }catch(e){}
      if(!_embCache){
        let r=await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/embeddings.json?t='+Date.now());
        _embCache=r.ok?await r.json():{};
        try{ localStorage.setItem('emb_cache_v1', JSON.stringify(_embCache)); }catch(e){}
      }
    }
    const qEmb = await getQueryEmbedding(file);
    let protos = buildPrototypes(list);
    let qCat=null, bestCat=-1;
    for(let cat in protos){ let s=cosSim(qEmb, protos[cat]); if(s>bestCat){ bestCat=s; qCat=cat; } }
    let results=[];
    for(let p of list){
      if(qCat && getCategory(p)!==qCat) continue;
      let emb=_embCache[p.imgCode]||_embCache[p.id]; if(!emb) continue;
      results.push({p, score: cosSim(qEmb, emb)});
    }
    results.sort((a,b)=>b.score-a.score);
    let MIN_SCORE=0.70;
    let good=results.filter(r=>r.score>=MIN_SCORE);
    let top=[];
    if(good.length>0){ let best=good[0].score; top=good.filter(r=>r.score>=best-0.08).slice(0,8); }
    let listEl=document.getElementById("list"); let pagEl=document.getElementById("pagination");
    console.log('Вақт:', Date.now()-t0+'ms, ёфт:', top.length);
    if(top.length==0){
      let bestScore=results.length?Math.round(results[0].score*100):0;
      if(listEl) listEl.innerHTML=`<div style="text-align:center;padding:30px 15px"><div style="font-size:50px">😕</div><h3>Моли монанд ёфт нашуд!</h3><p style="color:#666;font-size:14px">Монандии наздиктарин фақат ${bestScore}% буд (камтар аз 70%).</p><button onclick="window.restoreAllProducts()" style="padding:12px 25px;background:#7c3aed;color:#fff;border:none;border-radius:12px;font-weight:bold;margin-top:10px">↩️ Ҳамаи молҳо</button></div>`;
      if(pagEl) pagEl.innerHTML="";
      if(syncEl) syncEl.innerText="😕 Моли монанд нест";
    } else {
      let topProducts=top.map(r=>r.p);
      if(typeof renderProducts==='function') renderProducts(topProducts);
      else if(typeof showProducts==='function') showProducts(topProducts);
      else if(typeof displayProducts==='function') displayProducts(topProducts);
      setTimeout(()=>{
        if(!listEl) return;
        let cards=listEl.querySelectorAll(':scope > div');
        cards.forEach((c,i)=>{ if(!top[i]) return; c.style.position='relative'; let s=document.createElement('span'); s.innerText='✅ '+Math.round(top[i].score*100)+'% монанд'; s.style.cssText='position:absolute;top:8px;left:8px;background:#22c55e;color:#fff;font-size:11px;padding:3px 8px;border-radius:10px;font-weight:bold;z-index:5;pointer-events:none'; c.appendChild(s); });
      },200);
      if(pagEl) pagEl.innerHTML=`<div style="text-align:center;padding:10px"><p style="font-size:13px;color:#666">${top.length} моли монанд ёфт шуд!</p><button onclick="window.restoreAllProducts()" style="padding:10px 20px;background:#7c3aed;color:#fff;border:none;border-radius:12px;font-weight:bold">↩️ Ҳамаи молҳо</button></div>`;
      if(syncEl) syncEl.innerText="✅ "+top.length+" моли монанд ёфт шуд!";
    }
    window.scrollTo(0,400);
  }catch(e){ alert('Хатогӣ: '+e.message+'\nТокени HuggingFace-ро санҷ!'); }
}
window.searchByImage=searchByImage;
