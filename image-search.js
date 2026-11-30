// image-search.js v32 - НАВ!
let _embCache = null, _origProducts = null, _pipe = null;
function cosSim(a,b){ let dot=0,na=0,nb=0; for(let i=0;i<a.length;i++){ dot+=a[i]*b[i]; na+=a[i]*a[i]; nb+=b[i]*b[i]; } return dot/(Math.sqrt(na)*Math.sqrt(nb)+0.000001); }
function imgCode(url){ if(!url) return 'noimg'; let h=0; let s=String(url); for(let i=0;i<s.length;i++){ h=((h<<5)-h)+s.charCodeAt(i); h=h&h; } return 'IMG_'+Math.abs(h)+'_'+s.length; }
function restoreAll(){ if(_origProducts){ try{ if(typeof renderProducts==='function') renderProducts(_origProducts); else if(typeof showProducts==='function') showProducts(_origProducts); else if(typeof displayProducts==='function') displayProducts(_origProducts); else location.reload(); }catch(e){ location.reload(); } } else location.reload(); }
window.restoreAllProducts = restoreAll;
async function getQueryEmbedding(file){
  if(!_pipe){
    const mod = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
    _pipe = await mod.pipeline('image-feature-extraction', 'Xenova/clip-vit-base-patch32', { quantized: true });
  }
  let dataUrl = await new Promise((res,rej)=>{ let r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); });
  let out = await _pipe(dataUrl);
  return Array.from(out.data);
}
async function searchByImage(input){
  try{
    let file = input?.files?.[0]; if(!file) return;
    let syncEl = document.getElementById("sync"); if(syncEl) syncEl.innerText = "⏳ Ҷустуҷӯ...";
    if(!_origProducts){ try{ if(typeof products!=='undefined' && products.length>0) _origProducts=[...products]; }catch(e){} }
    let list = _origProducts || [];
    if(list.length==0){ let r=await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/products_1.json?t='+Date.now()); list=await r.json(); _origProducts=[...list]; }
    let r=await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/embeddings.json?t='+Date.now());
    _embCache=r.ok?await r.json():{};
    const qEmb = await getQueryEmbedding(file);
    let results=[];
    for(let p of list){
      let imgs = p.imgs && p.imgs.length>0 ? p.imgs : [p.img];
      let best=0;
      for(let imgUrl of imgs){
        // МУҲИМ: Ҳамаи 3 калидро меҷӯем!
        let emb=_embCache[imgCode(imgUrl)]||_embCache[p.imgCode]||_embCache[p.id];
        if(!emb) continue;
        let s=cosSim(qEmb, emb);
        if(s>best) best=s;
      }
      if(best>0) results.push({p, score: best});
    }
    results.sort((a,b)=>b.score-a.score);
    let top = results.slice(0,8);
    let listEl=document.getElementById("list"); let pagEl=document.getElementById("pagination");
    if(top.length==0){
      if(listEl) listEl.innerHTML=`<div style="text-align:center;padding:30px 15px"><div style="font-size:50px">😕</div><h3>Ҳоло ҷустуҷӯи акс тайёр нест!</h3><button onclick="window.restoreAllProducts()" style="padding:12px 25px;background:#7c3aed;color:#fff;border:none;border-radius:12px;font-weight:bold;margin-top:10px">↩️ Ҳамаи молҳо</button></div>`;
      if(pagEl) pagEl.innerHTML="";
      if(syncEl) syncEl.innerText="😕 Ҷустуҷӯи акс тайёр нест";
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
      if(pagEl) pagEl.innerHTML=`<div style="text-align:center;padding:10px"><p style="font-size:13px;color:#666">${top.length} моли монанд ёфт шуд! Беҳтарин: ${Math.round(top[0].score*100)}%</p><button onclick="window.restoreAllProducts()" style="padding:10px 20px;background:#7c3aed;color:#fff;border:none;border-radius:12px;font-weight:bold">↩️ Ҳамаи молҳо</button></div>`;
      if(syncEl) syncEl.innerText="✅ "+top.length+" моли монанд ёфт шуд!";
    }
    window.scrollTo(0,400);
  }catch(e){ alert('Хатогӣ: '+(e.message||e)); }
}
window.searchByImage=searchByImage;
