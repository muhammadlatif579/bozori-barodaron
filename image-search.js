// image-search.js v20 - ИСЛОҲИ АСОСӢ: Категория + Порог 85% - Дурӯғ нест!
let _embCache = null, _extractor = null, _origProducts = null;
async function getExt(){
  if(_extractor) return _extractor;
  const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
  _extractor = await pipeline('image-feature-extraction', 'Xenova/clip-vit-base-patch32');
  return _extractor;
}
function cosSim(a,b){ let dot=0,na=0,nb=0; for(let i=0;i<a.length;i++){ dot+=a[i]*b[i]; na+=a[i]*a[i]; nb+=b[i]*b[i]; } return dot/(Math.sqrt(na)*Math.sqrt(nb)+0.000001); }
function getMainImg(p){ if(p.imgs && p.imgs.length>0) return p.imgs[0]; if(p.img) return p.img; if(p.image) return p.image; return ''; }

// ИСЛОҲИ НАВ: Категорияи молро аз номаш мефаҳмем!
function getCategory(p){
  let t = ((p.name||'')+' '+(p.category||'')+' '+(p.cat||'')).toLowerCase();
  if(t.includes('красов')||t.includes('кроссов')||t.includes('пойафзол')||t.includes('ботин')||t.includes('туфл')||t.includes('кед')||t.includes('обув')) return 'shoes';
  if(t.includes('соат')||t.includes('час')||t.includes('watch')) return 'watch';
  if(t.includes('куртка')||t.includes('курта')||t.includes('пальто')||t.includes('жакет')||t.includes('кофта')||t.includes('худи')||t.includes('свитер')) return 'clothes';
  if(t.includes('либос')||t.includes('платье')||t.includes('костюм')||t.includes('рубашка')||t.includes('футболка')||t.includes('штаны')||t.includes('джинс')||t.includes('юбка')) return 'clothes';
  if(t.includes('сумка')||t.includes('рюкзак')||t.includes('кошелек')) return 'bag';
  if(t.includes('наушник')||t.includes('телефон')||t.includes('науш')) return 'tech';
  if(t.includes('очк')||t.includes('очки')||t.includes('айнак')) return 'glasses';
  if(t.includes('кулон')||t.includes('серьг')||t.includes('кольцо')||t.includes('браслет')||t.includes('украш')||t.includes('маҷмуаи соат')) return 'watch';
  return 'other';
}
// Категорияи расми ҷустуҷӯро бо CLIP месанҷем - zero-shot!
async function getQueryCategory(fileUrl){
  try{
    const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
    let clf = await pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32');
    let out = await clf(fileUrl, ['sneakers shoes', 'wrist watch', 'jacket clothes', 'dress clothes', 'handbag bag', 'headphones tech', 'sunglasses glasses']);
    let best = out[0]?.label || '';
    if(best.includes('shoes')||best.includes('sneakers')) return 'shoes';
    if(best.includes('watch')) return 'watch';
    if(best.includes('jacket')||best.includes('dress')) return 'clothes';
    if(best.includes('bag')) return 'bag';
    if(best.includes('headphones')||best.includes('tech')) return 'tech';
    if(best.includes('glasses')) return 'glasses';
  }catch(e){ console.log('Категория ёфт нашуд', e); }
  return null;
}
function restoreAll(){ if(_origProducts && typeof products!=='undefined'){ try{ if(typeof renderProducts==='function') renderProducts(_origProducts); else if(typeof showProducts==='function') showProducts(_origProducts); else if(typeof displayProducts==='function') displayProducts(_origProducts); else location.reload(); }catch(e){ location.reload(); } } else location.reload(); }
window.restoreAllProducts = restoreAll;

async function searchByImage(input){
  try{
    let file = input?.files?.[0]; if(!file) return;
    let syncEl = document.getElementById("sync"); if(syncEl) syncEl.innerText = "⏳ Ҷустуҷӯ...";
    if(!_origProducts){ try{ if(typeof products!=='undefined' && products.length>0) _origProducts=[...products]; }catch(e){} }
    let list = _origProducts || [];
    if(list.length==0){ let r=await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/products_1.json?t='+Date.now()); list=await r.json(); _origProducts=[...list]; }
    if(!_embCache){ let r=await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/embeddings.json?t='+Date.now()); _embCache=r.ok?await r.json():{}; }
    const extractor = await getExt();
    let fileUrl = URL.createObjectURL(file);
    const qOut = await extractor(fileUrl);
    const qEmb = Array.from(qOut.data);
    // 1) Категорияи расми ту чист? Пойафзол? Соат? Куртка?
    let qCat = await getQueryCategory(fileUrl);
    console.log('Категорияи ҷустуҷӯ:', qCat);
    let results=[];
    for(let p of list){
      // 2) Агар категорияи мол ба категорияи ту мувофиқ набошад - УМУМАН НИШОН НАМЕДИҲЕМ!
      // Мисол: Ту пойафзол ҷустуҷӯ кардӣ - соатро ҳатто агар 88% бошад ҳам - намегирем!
      if(qCat && getCategory(p) !== qCat) continue;
      let emb = _embCache[p.imgCode] || _embCache[p.id] || null;
      if(!emb){
        try{ let o = await extractor(getMainImg(p)); emb = Array.from(o.data); _embCache[p.id]=emb; }catch(e){ continue; }
      }
      results.push({p, score: cosSim(qEmb, emb)});
    }
    results.sort((a,b)=>b.score-a.score);
    // 3) Порогро аз 70% ба 85% бардоштем - дурӯғ кам мешавад!
    // Ва танҳо 6-тои беҳтаринро мегирем, на 12-то!
    let MIN_SCORE = 0.85;
    let good = results.filter(r=>r.score>=MIN_SCORE);
    // 4) Қоидаи нав: Танҳо онҳое ки ба беҳтарин наздиканд!
    // Агар беҳтарин 95% бошад - 86%-ро дигар нишон намедиҳем!
    let top = [];
    if(good.length>0){
      let best = good[0].score;
      top = good.filter(r=>r.score >= best - 0.05).slice(0,6);
    }
    let listEl=document.getElementById("list"); let pagEl=document.getElementById("pagination");
    if(top.length==0){
      let bestScore=results.length?Math.round(results[0].score*100):0;
      // ИСЛОҲИ АСОСӢ: Агар монандаш набошад - ДУРӮҒ НАМЕГӮЕМ! «Ёфт нашуд» мегӯем!
      if(listEl) listEl.innerHTML=`<div style="text-align:center;padding:30px 15px"><div style="font-size:50px">😕</div><h3>Моли монанд ёфт нашуд!</h3><p style="color:#666;font-size:14px">Моли ба расми шумо монанд дар мағоза нест.<br>Монандии наздиктарин фақат ${bestScore}% буд.</p><button onclick="window.restoreAllProducts()" style="padding:12px 25px;background:#7c3aed;color:#fff;border:none;border-radius:12px;font-weight:bold;margin-top:10px">↩️ Ҳамаи молҳо</button></div>`;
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
        cards.forEach((c,i)=>{
          if(!top[i]) return;
          c.style.position='relative';
          let s=document.createElement('span');
          s.innerText='✅ '+Math.round(top[i].score*100)+'% монанд';
          s.style.cssText='position:absolute;top:8px;left:8px;background:#22c55e;color:#fff;font-size:11px;padding:3px 8px;border-radius:10px;font-weight:bold;z-index:5;pointer-events:none';
          c.appendChild(s);
        });
      },200);
      if(pagEl) pagEl.innerHTML=`<div style="text-align:center;padding:10px"><p style="font-size:13px;color:#666">${top.length} моли монанд ёфт шуд!</p><button onclick="window.restoreAllProducts()" style="padding:10px 20px;background:#7c3aed;color:#fff;border:none;border-radius:12px;font-weight:bold">↩️ Ҳамаи молҳо</button></div>`;
      if(syncEl) syncEl.innerText="✅ "+top.length+" моли монанд ёфт шуд!";
    }
    window.scrollTo(0,400);
  }catch(e){ alert('Хатогӣ: '+e.message); }
}
window.searchByImage=searchByImage;
