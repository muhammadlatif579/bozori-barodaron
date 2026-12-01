// image-search.js v35 - ОХИРИН! Фақат ҳамин намуд! 70%+! 1-2 сония!
let _embCache = null, _origProducts = null, _pipe = null, _embLoaded = false;
function cosSim(a,b){ let dot=0,na=0,nb=0; for(let i=0;i<a.length;i++){ dot+=a[i]*b[i]; na+=a[i]*a[i]; nb+=b[i]*b[i]; } return dot/(Math.sqrt(na)*Math.sqrt(nb)+0.000001); }
function imgCode(url){ if(!url) return 'noimg'; let h=0; let s=String(url); for(let i=0;i<s.length;i++){ h=((h<<5)-h)+s.charCodeAt(i); h=h&h; } return 'IMG_'+Math.abs(h)+'_'+s.length; }
function restoreAll(){ try{ if(typeof render==='function'){ render(); } else location.reload(); }catch(e){ location.reload(); } let pagEl=document.getElementById("pagination"); if(pagEl) pagEl.innerHTML=""; let syncEl=document.getElementById("sync"); if(syncEl) syncEl.innerText="✅ Молҳо аз GitHub меоянд"; }
window.restoreAllProducts = restoreAll;
// Намуди молро аз ном мегирем: соат, куртка, красовка...
function getType(name){
  let n=(name||"").toLowerCase();
  let types=["соат","красовка","куртка","кофта","пойафзол","туфли","сумка","кулоҳ","шарф","футболка","ҷинс","шиму","пироҳан","шуба","двойка","гарданбанд","айнак","тапочка","кроссовки","часы","куртка","обувь","сумка","шапка","рубашка","джинсы","брюки"];
  for(let t of types){ if(n.includes(t)) return t; }
  return "";
}
async function cropQuery(file){
  let dataUrl=await new Promise((res,rej)=>{ let r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); });
  return new Promise((res)=>{
    let img=new Image();
    img.onload=()=>{
      let c=document.createElement("canvas");
      let s=Math.min(img.width,img.height)*0.85;
      c.width=224; c.height=224;
      let ctx=c.getContext("2d");
      ctx.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,224,224);
      res(c.toDataURL("image/jpeg",0.8));
    };
    img.onerror=()=>res(dataUrl);
    img.src=dataUrl;
  });
}
async function searchByImage(input){
  let startTime=Date.now();
  try{
    let file=input?.files?.[0]; if(!file) return;
    let syncEl=document.getElementById("sync"); if(syncEl) syncEl.innerText="⏳ Ҷустуҷӯ... 1 сония...";
    if(!_origProducts){ try{ if(typeof products!=='undefined'&&products.length>0) _origProducts=[...products]; }catch(e){} }
    let list=_origProducts||[];
    if(list.length==0){
      let idx=await (await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/products_index.json?t='+Date.now())).json();
      list=[];
      for(let i=1;i<=idx.chunks;i++){
        let part=await (await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/products_'+i+'.json?t='+Date.now())).json();
        list=list.concat(part);
      }
      _origProducts=[...list];
    }
    if(!_embLoaded){
      let r=await fetch('https://raw.githubusercontent.com/muhammadlatif579/bozori-barodaron/main/embeddings.json?t='+Date.now());
      if(!r.ok) throw new Error("embeddings наомад");
      _embCache=await r.json(); _embLoaded=true;
    }
    if(!_pipe){
      const mod=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
      _pipe=await mod.pipeline('image-feature-extraction','Xenova/clip-vit-base-patch32',{quantized:true});
    }
    let cropped=await cropQuery(file);
    let out=await _pipe(cropped);
    let qEmb=Array.from(out.data);
    let results=[];
    for(let p of list){
      let imgs=p.imgs&&p.imgs.length>0?p.imgs:[p.img];
      let best=0;
      for(let imgUrl of imgs){
        let emb=_embCache[imgCode(imgUrl)]||_embCache[p.imgCode]||_embCache[p.id];
        if(!emb) continue;
        let s=cosSim(qEmb,emb);
        if(s>best) best=s;
      }
      if(best>0) results.push({p,score:best});
    }
    results.sort((a,b)=>b.score-a.score);
    if(results.length==0){ alert("Ҳеҷ монанд ёфт нашуд!"); return; }
    // ИСЛОҲИ АСОСӢ: Намудро аз беҳтарин мол мегирем — на Кат-ро!
    let bestType=getType(results[0].p.name);
    let filtered;
    if(bestType){
      filtered=results.filter(r=>getType(r.p.name)===bestType && r.score>=0.70).slice(0,8);
      if(filtered.length==0) filtered=results.filter(r=>getType(r.p.name)===bestType).slice(0,3);
    } else {
      filtered=results.filter(r=>r.score>=0.70).slice(0,8);
      if(filtered.length==0) filtered=results.slice(0,3);
    }
    let top=filtered;
    let topProducts=top.map(r=>r.p);
    let listEl=document.getElementById("list");
    if(listEl && typeof cardHtml==='function'){
      listEl.innerHTML=topProducts.map(p=>cardHtml(p, products.indexOf(p))).join("");
      let cards=listEl.querySelectorAll(':scope > div');
      cards.forEach((c,i)=>{ if(!top[i]) return; c.style.position='relative'; let s=document.createElement('span'); s.innerText='✅ '+Math.round(top[i].score*100)+'% монанд'; s.style.cssText='position:absolute;top:8px;left:8px;background:#22c55e;color:#fff;font-size:11px;padding:3px 8px;border-radius:10px;font-weight:bold;z-index:5;pointer-events:none'; c.appendChild(s); });
    }
    let pagEl=document.getElementById("pagination");
    if(pagEl) pagEl.innerHTML=`<div style="text-align:center;padding:10px"><p style="font-size:13px;color:#666">${top.length} моли монанд ёфт шуд! Беҳтарин: ${Math.round(top[0].score*100)}% — ${((Date.now()-startTime)/1000).toFixed(1)} сония</p><button onclick="window.restoreAllProducts()" style="padding:10px 20px;background:#7c3aed;color:#fff;border:none;border-radius:12px;font-weight:bold">↩️ Ҳамаи молҳо</button></div>`;
    if(syncEl) syncEl.innerText="✅ "+top.length+" моли монанд ёфт шуд! "+((Date.now()-startTime)/1000).toFixed(1)+" сония";
    window.scrollTo(0,400);
  }catch(e){ alert("Интернет суст аст! Wi-Fi-ро пайваст кун ва аз нав кӯшиш кун!"); }
}
window.searchByImage=searchByImage;
