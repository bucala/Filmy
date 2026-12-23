/* AUTO-SPLIT from app.js. Shared state/functions live on the S namespace. */
import { S } from './state.js';
import { esc, tmdbSrcset, tmdbBackdropSrcset, castPreview } from './lib/text.js';
import { createLibrarySearch, pageRange, needsMoreCards } from './lib/browse.js';
import { trailerTarget } from './lib/trailer.js';
import { countryLabel, movieCountries } from './lib/countries.js';
import { movieGenres } from './lib/genres.js';
import { barRows, ratingClass } from './lib/visual.js';
import { movieImdbUrl, movieTmdbId } from './lib/links.js';

const librarySearch=createLibrarySearch(movies=>{
  S.fuseInst=new Fuse(movies,S.FUSE_OPTS);
  return S.fuseInst;
});
let recentMovies=null;
let moreCardsFrame=null;

S.invalidateSearch = function invalidateSearch(){
  librarySearch.reset();
  S.fuseInst=null;
  recentMovies=null;
};

function prefersReducedMotion(){
  return typeof window!=='undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

S.fpActiveCount = function fpActiveCount(){var n=0;if(S.fpState.yearFrom>0)n++;if(S.fpState.yearTo>0)n++;if(S.fpState.minRating>0)n++;if(S.fpState.minRatingCsfd>0)n++;if(S.fpState.country)n++;if(S.fpState.genres.length>0)n++;if(S.fpState.tag)n++;return n;};

S.renderAll = function renderAll(){
  // Fuse index is rebuilt only when data changes.
  S.applyFilters();
};

S.buildFuse = function buildFuse(){
  // Existing import/sync callers invalidate here. Build the index only if a
  // query has no exact matches, never on the critical first-render path.
  S.invalidateSearch();
};

/* Builds one horizontal-scroll poster row (reuses the detail screen's
   "similar films" card markup: data-id makes each card a TV D-pad stop
   for free, via tv.js's [data-id] rule). */
S.buildHomeRow = function buildHomeRow(title,movies,rowId){
  const cards=movies.map(m=>{
    const poster=m.poster_thumb&&m.poster_thumb.length>10
      ?`<img class="sim-poster" src="${esc(m.poster_thumb)}" srcset="${esc(tmdbSrcset(m.poster_thumb))}" sizes="96px" alt="" loading="lazy" decoding="async" width="96" height="144">`
      :'<div class="sim-poster-ph">🎬</div>';
    return `<div class="sim-card" data-id="${m.id}" tabindex="0" role="button" aria-label="${esc(m.title)}">${poster}<div class="sim-title">${esc(m.title)}</div></div>`;
  }).join("");
  return `<div class="sec">${esc(title)}</div><div class="similar-row" id="${rowId}">${cards}</div>`;
};

/* "Continue watching" (watchlist minus already-watched) and "Recently
   added" (highest movie numbers) rows, shown only on the default,
   unfiltered browsing view — see applyFilters(). */
S.buildHomeRows = function buildHomeRows(){
  const el=document.getElementById("homeRows");
  if(!el)return;
  const continuing=S.all.filter(m=>S.wl.has(m.id)&&!S.watched.has(m.id)).slice(0,12);
  let html="";
  if(continuing.length)html+=S.buildHomeRow("Pokračovať v sledovaní",continuing,"homeContinueRow");
  if(S.prefs.showRecent){
    if(!recentMovies)recentMovies=S.all.slice().sort((a,b)=>(b.num||0)-(a.num||0)).slice(0,12);
    if(recentMovies.length)html+=S.buildHomeRow("Naposledy pridané",recentMovies,"homeRecentRow");
  }
  if(el._homeMarkup!==html){el.innerHTML=html;el._homeMarkup=html;}
  el.style.display=html?"block":"none";
  if(!el._delegated){
    el._delegated=function(e){
      const card=e.target.closest('[data-id]');
      if(card)S.openDet(parseInt(card.dataset.id,10));
    };
    el.addEventListener('click',el._delegated);
  }
};

S.applyFilters = function applyFilters(){
  if(S.cancelSearch)S.cancelSearch();
  const raw=(document.getElementById("srchInp")||{}).value||"";
  const q=raw.trim();
  const badge=document.getElementById("srchModeBadge");
  S.fuseHighlights={};

  const pool=S.all.filter(m=>{
    if(S.favMode&&!S.favs.has(m.id))return false;
    if(S.wlMode&&!S.wl.has(m.id))return false;
    if(S.watchedMode&&!S.watched.has(m.id))return false;
    if(S.fpState.genres.length>0){
      if(!S.fpState.genres.some(g=>movieGenres(m).includes(g)))return false;
    }
    if(S.fpState.yearFrom>0&&(m.year||0)<S.fpState.yearFrom)return false;
    if(S.fpState.yearTo>0&&(m.year||0)>S.fpState.yearTo)return false;
    if(S.fpState.minRating>0){
      const pct=S.getMoviePct(m);
      if(pct===null||pct<S.fpState.minRating)return false;
    }
    if(S.fpState.minRatingCsfd>0){
      if(m._pctCsfd==null||m._pctCsfd<S.fpState.minRatingCsfd)return false;
    }
    if(S.fpState.country){
      if(!movieCountries(m).includes(S.fpState.country))return false;
    }
    if(S.fpState.tag){
      if(!(m._tags||[]).some(function(t){return t.toLowerCase().includes(S.fpState.tag.toLowerCase());}))return false;
    }
    return true;
  });

  const result=librarySearch.search(S.all,pool,q);
  const list=result.items;
  S._searchMode=result.mode;
  S._searchQuery=result.query;
  S._searchMatches=result.matches;
  if(badge){
    badge.className="srch-mode-badge"+(result.mode?" "+result.mode:"");
    badge.textContent=result.mode==="exact"?"Presné":result.mode==="fuzzy"?"Podobné":"";
  }

  S.sortList(list);
  S.filt=list;
  S.renderList(list);
  const fpN=S.fpActiveCount();
  const modeActive=q||S.favMode||S.wlMode||S.watchedMode||fpN>0;
  const hr=document.getElementById("homeRows");
  if(hr){if(modeActive){hr.style.display="none";}else{S.buildHomeRows();}}
  [["btnAll",!S.favMode&&!S.wlMode&&!S.watchedMode],["btnFav",S.favMode],["btnWl",S.wlMode],["btnWatched",S.watchedMode]].forEach(([id,on])=>{
    const btn=document.getElementById(id);
    if(btn){btn.classList.toggle("active",on);btn.setAttribute("aria-pressed",String(on));}
  });
};

S.buildExactHighlights = function buildExactHighlights(m,ql){
  var out={};
  ["title","director"].forEach(function(f){
    var val=(m[f]||"").toLowerCase();
    var idx=val.indexOf(ql);
    if(idx>=0)out[f]=[{start:idx,end:idx+ql.length}];
  });
  return out;
};

S.parseFuseMatches = function parseFuseMatches(matches){
  if(!matches)return{};
  var out={};
  matches.forEach(function(m){
    if(m.indices&&m.indices.length){
      out[m.key]=m.indices.map(function(pair){return{start:pair[0],end:pair[1]+1};});
    }
  });
  return out;
};

S.applyHL = function applyHL(text,ranges){
  if(!ranges||!ranges.length)return esc(text);
  // Sort and merge overlapping ranges
  var rs=ranges.slice().sort(function(a,b){return a.start-b.start;});
  var merged=[],cur=rs[0];
  for(var i=1;i<rs.length;i++){
    if(rs[i].start<=cur.end)cur={start:cur.start,end:Math.max(cur.end,rs[i].end)};
    else{merged.push(cur);cur=rs[i];}
  }
  merged.push(cur);
  var out="",pos=0;
  merged.forEach(function(r){
    if(r.start>pos)out+=esc(text.slice(pos,r.start));
    out+='<mark class="fz-hl">'+esc(text.slice(r.start,r.end))+'</mark>';
    pos=r.end;
  });
  if(pos<text.length)out+=esc(text.slice(pos));
  return out;
};

S.hlField = function hlField(m,field){
  var val=m[field]||"";
  var hl=S.fuseHighlights[m.id];
  if(!hl){
    hl=S._searchMode==="exact"?S.buildExactHighlights(m,S._searchQuery):
      S.parseFuseMatches(S._searchMatches&&S._searchMatches.get(m.id));
    S.fuseHighlights[m.id]=hl;
  }
  var ranges=hl&&hl[field]?hl[field]:null;
  return S.applyHL(val,ranges);
};

S.sortList = function sortList(list){
  var s=S.prefs.sort||"num";
  var asc=(S.prefs.sortDir||"desc")==="asc";

  if(s==="pct"){
    var rated=[],unrated=[];
    list.forEach(function(m){
      var p=S.getMoviePct(m);
      if(p!=null)rated.push(m);
      else unrated.push(m);
    });
    rated.sort(function(a,b){
      var pa=S.getMoviePct(a);
      var pb=S.getMoviePct(b);
      if(pa!==pb)return asc?pa-pb:pb-pa;
      return a.num-b.num;
    });
    // Unrated keep original order (sort by num)
    unrated.sort(function(a,b){return a.num-b.num;});
    // Rebuild list in place
    var merged=rated.concat(unrated);
    for(var i=0;i<list.length;i++)list[i]=merged[i];
    return;
  }

  if(s==="title"){
    list.sort(function(a,b){
      var r=a.title.localeCompare(b.title,"sk");
      if(r!==0)return asc?r:-r;
      return (parseInt(b.year)||0)-(parseInt(a.year)||0);
    });
    return;
  }

  if(s==="year"){
    list.sort(function(a,b){
      var ya=parseInt(a.year)||0,yb=parseInt(b.year)||0;
      // desc=newest first, asc=oldest first
      return asc?ya-yb:yb-ya;
    });
    return;
  }

  if(s==="dur"){
    list.sort(function(a,b){
      var da=parseInt(a.duration)||0,db=parseInt(b.duration)||0;
      if(da!==db)return asc?da-db:db-da;
      return a.num-b.num;
    });
    return;
  }

  // num (default)
  list.sort(function(a,b){return asc?a.num-b.num:b.num-a.num;});
};

S.renderList = function renderList(list){
  var ml=document.getElementById("mlist"),em=document.getElementById("emptySt"),nr=document.getElementById("noRes");
  if(!ml)return; // guard: DOM not ready
  if(moreCardsFrame!==null){cancelAnimationFrame(moreCardsFrame);moreCardsFrame=null;}
  var focused=document.activeElement;
  var focusedCard=focused&&focused.closest('#mlist [data-id]');
  var focusId=focusedCard&&focusedCard.dataset.id;
  var focusButton=focusedCard&&focused!==focusedCard?
    (focused.matches('.cfav,.lfav')?'.cfav,.lfav':focused.matches('.copy-select')?'.copy-select':focused.matches('.list-select')?'.list-select':focused.matches('.cpost-play')?'.cpost-play':null):null;
  ml._list=list;
  S.curPage=0;
  ml.innerHTML="";
  var scroller=document.getElementById("scrnBody");
  if(scroller)scroller.scrollTop=0;
  if(!S.all.length){
    if(em)em.style.display="flex"; ml.style.display="none"; if(nr)nr.style.display="none";
    if(focusId)document.getElementById('btnAll').focus();
    return;
  }
  if(em)em.style.display="none";
  if(!list.length){
    ml.style.display="none"; if(nr)nr.style.display="flex";
    var q=(document.getElementById("srchInp")||{}).value||"";
    var nrt=document.getElementById("noResTxt");
    if(nrt)nrt.textContent=q?`Pre „${q}“ sa nenašiel žiadny film. Skúste kratší názov alebo zrušte filtre.`:S.favMode?"Zatiaľ tu nemáte obľúbené filmy. Pridajte ich pomocou hviezdičky.":S.wlMode?"Váš watchlist je zatiaľ prázdny.":S.watchedMode?"Zatiaľ nemáte žiadne filmy označené ako videné.":"Žiadny film nezodpovedá filtrom. Skúste ich upraviť alebo zrušiť.";
    if(focusId)document.getElementById('noResReset').focus();
    return;
  }
  nr.style.display="none";ml.style.display="";
  ml.className=(S.posterWall?"mlist posterwall":S.grid?"mlist grid":"mlist")+(S.bulkMode?" bulk-mode":"")+(S.copyMode?" copy-mode":"")+(S.listMode?" list-mode":"");
  if(!ml._delegated){
    ml._delegated=function(e){
      if(S.bulkMode)return;
      var cb=e.target.closest(".copy-select");
      if(cb){e.preventDefault();e.stopPropagation();S.toggleCopyCard(cb.closest("[data-id]"));return;}
      var lb=e.target.closest(".list-select");
      if(lb){e.preventDefault();e.stopPropagation();S.toggleListCard(lb.closest("[data-id]"));return;}
      var pb=e.target.closest(".cpost-play");
      if(pb){e.preventDefault();e.stopPropagation();var pid=parseInt(pb.closest("[data-id]").dataset.id,10);S.playMovie(pid);return;}
      var fb=e.target.closest(".cfav,.lfav");
      if(fb){e.stopPropagation();var cid=parseInt(fb.closest("[data-id]").dataset.id,10);S.togFav(cid,fb);return;}
      var card=e.target.closest("[data-id]");
      if(card)S.openDet(parseInt(card.dataset.id,10));
    };
    ml.addEventListener("click",ml._delegated);
    if(scroller)scroller.addEventListener("scroll",S.queueMoreCards,{passive:true});
  }
  S.appendCards(list,ml);
  if(focusId){
    var next=Array.from(ml.children).find(card=>card.dataset.id===focusId)||ml.firstElementChild;
    if(next){if(focusButton)next=next.querySelector(focusButton)||next;next.focus({preventScroll:true});}
  }
  S.queueMoreCards();
};

S.appendCards = function appendCards(list,ml){
  var {start,end}=pageRange(S.curPage,S.PAGE_SIZE,list.length);
  if(start>=list.length)return;
  // Parse each page once, not once per card. Existing cards/focus stay intact.
  ml.insertAdjacentHTML("beforeend",list.slice(start,end).map(S.cardHTML).join(""));
};

S.queueMoreCards = function queueMoreCards(){
  if(moreCardsFrame!==null)return;
  moreCardsFrame=requestAnimationFrame(function(){
    moreCardsFrame=null;
    // Home rows and cards share one scroller, so the rows scroll away.
    var ml=document.getElementById("mlist"),sc=document.getElementById("scrnBody");
    if(!ml||!sc||!ml._list||!needsMoreCards(sc.scrollTop,sc.clientHeight,sc.scrollHeight,ml._list.length-ml.children.length))return;
    S.curPage++;
    S.appendCards(ml._list,ml);
    S.queueMoreCards();
  });
};

S.pctBadge = function pctBadge(cached,m){
  var p=m?S.getMoviePct(m):(cached&&cached.pct!=null?cached.pct:null);
  if(p==null)return "";
  var cls=ratingClass(p);
  var lbl=S.RATING_LABELS[S.ratingSource]||'ČSFD';
  return '<div class="pct-badge '+cls+'"><div class="pct-badge-lbl">'+lbl+'</div><div class="pct-badge-val">'+p+'%</div></div>';
};

S.cardHTML = function cardHTML(m){
  const fav=S.favs.has(m.id), cached=S.liveCache[m.id];
  const selected=(S.bulkMode&&S.bulkSel.has(m.id)?" bulk-sel":"")+(S.copyMode&&S.copySel.has(m.id)?" copy-sel":"")+(S.listMode&&S.listSel.has(m.id)?" list-sel":"");
  const copySelect=S.copySelectionHTML?S.copySelectionHTML(m):"";
  const listSelect=S.listSelectionHTML?S.listSelectionHTML(m):"";
  const bulkPressed=S.bulkMode?` aria-pressed="${S.bulkSel.has(m.id)}"`:"";
  const genres=movieGenres(m).slice(0,2).map(g=>`<span class="gtag">${esc(g)}</span>`).join("");
  const ym=[m.year||"",m.duration].filter(Boolean).join(" · ");
  const badge=S.pctBadge(cached,m);
  const titleH=S.hlField(m,"title");
  const dirH=m.director?S.hlField(m,"director"):"";
  const cast=castPreview(m.cast);
  const castH=cast?`<div class="ccast" title="${esc(cast)}">${esc(cast)}</div>`:"";
  const favBtn=`<button class="cfav" aria-label="${fav?'Odstrániť z obľúbených':'Pridať do obľúbených'}" aria-pressed="${fav}">${fav?S.STAR_ON:S.STAR_OFF}</button>`;
  if(S.posterWall){
    const hp=m.poster_thumb&&m.poster_thumb.length>10;
    return `<div class="pwcard${selected}" data-id="${m.id}" tabindex="0" role="button"${bulkPressed} aria-label="${esc(m.title||'')} (${m.year||''})" title="${esc(m.title||'')} (${m.year||''})">${copySelect}${listSelect}${hp?`<img class="pw-poster" src="${esc(m.poster_thumb)}" srcset="${esc(tmdbSrcset(m.poster_thumb))}" sizes="(max-width:700px) 33vw, 180px" alt="" loading="lazy" decoding="async" width="200" height="300">`:`<div class="pw-ph">${esc((m.title||'').substring(0,20))}</div>`}<div class="pw-info"><div class="pw-title">${titleH}</div><div class="pw-meta">${esc(ym)}</div>${m.director?`<div class="pw-dir">${dirH}</div>`:""}${castH}</div></div>`;
  }
  if(S.grid){
    const hp=m.poster_thumb&&m.poster_thumb.length>10;
    const post=hp
      ?`<div class="cpost-wrap"><img class="cpost" src="${esc(m.poster_thumb)}" srcset="${esc(tmdbSrcset(m.poster_thumb))}" sizes="(max-width:700px) 114px, 126px" alt="" loading="lazy" decoding="async" width="200" height="300"><a class="cpost-play" href="#" title="Prehráť" aria-label="Prehráť ${esc(m.title||'')}"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="6,3 20,12 6,21"/></svg></a></div>`
      :`<div class="cpost-ph"><div class="cpost-n">#${m.num}</div>${S.FILM_ICO}</div>`;
    return `<div class="mcard${selected}" data-id="${m.id}" tabindex="0" role="button"${bulkPressed} draggable="${!S.bulkMode}" aria-label="${esc(m.title||'')} (${m.year||''})">${copySelect}${listSelect}${post}<div class="cbody"><div class="cmain"><div class="ctitle">${titleH}</div><div class="cmeta">${esc(ym)}</div>${m.director?`<div class="cdir">${dirH}</div>`:""}${castH}<div class="cgenres">${genres}</div></div><div class="cbot">${badge}${favBtn}</div></div></div>`;
  }
  const lfavBtn=`<button class="lfav" aria-label="${fav?'Odstrániť z obľúbených':'Pridať do obľúbených'}" aria-pressed="${fav}">${fav?S.STAR_ON:S.STAR_OFF}</button>`;
  return `<div class="mcard lcard${m.director||cast?" has-people":""}${selected}" data-id="${m.id}" tabindex="0" role="button"${bulkPressed} draggable="${!S.bulkMode}" aria-label="${esc(m.title||'')} (${m.year||''})">${copySelect}${listSelect}<div class="lnum">${m.num}</div>${m.poster_thumb&&m.poster_thumb.length>10?`<img class="lposter" src="${esc(m.poster_thumb)}" srcset="${esc(tmdbSrcset(m.poster_thumb))}" sizes="44px" alt="" loading="lazy" decoding="async" width="44" height="66">`:`<div class="lposter lposter-ph" aria-hidden="true">${S.FILM_ICO}</div>`}<div class="lbody"><div class="ltitle">${titleH}</div><div class="lmeta">${esc(ym)}</div>${m.director?`<div class="ldir">${dirH}</div>`:""}${cast?`<div class="lcast" title="${esc(cast)}">${esc(cast)}</div>`:""}</div><div class="lright">${genres}${badge}</div>${lfavBtn}</div>`;
};

S.togFav = function togFav(id,btn){
  if(S.favs.has(id))S.favs.delete(id);else S.favs.add(id);
  S.safeSave(S.FK,JSON.stringify(Array.from(S.favs)));
  S.scheduleAutoPush('togFav');
  if(btn){btn.innerHTML=S.favs.has(id)?S.STAR_ON:S.STAR_OFF;btn.setAttribute("aria-pressed",String(S.favs.has(id)));btn.setAttribute("aria-label",S.favs.has(id)?"Odstrániť z obľúbených":"Pridať do obľúbených");}
  var db=document.getElementById("dfavBtn");if(db&&S.curId===id)S.updFavBtn(db,id);
  if(S.favMode)S.applyFilters();
};

S.togWl = function togWl(id,btn){
  if(S.wl.has(id))S.wl.delete(id);else S.wl.add(id);
  S.safeSave(S.WK,JSON.stringify(Array.from(S.wl)));
  S.scheduleAutoPush('togWl');
  if(btn)btn.innerHTML=S.wl.has(id)?S.EYE_ON:S.EYE_OFF;
  var db=document.getElementById("dwlBtn");if(db&&S.curId===id)S.updWlBtn(db,id);
  if(S.wlMode)S.applyFilters();
};

S.updWlBtn = function updWlBtn(btn,id){var w=S.wl.has(id);btn.innerHTML=S.EYE_ON+'<span>Watchlist</span>';btn.setAttribute('aria-pressed',String(w));btn.className="btn-fav"+(w?" on":"");};

S.updFavBtn = function updFavBtn(btn,id){var f=S.favs.has(id);btn.innerHTML=(f?S.STAR_ON:S.STAR_OFF)+'<span>Obľúbené</span>';btn.setAttribute('aria-pressed',String(f));btn.className="btn-fav"+(f?" on":"");};

/* Every source the film has a rating for, the preferred one first. */
S.ratingsHTML = function ratingsHTML(m,loading){
  const live=S.liveCache[m.id];
  const all={tmdb:live&&live.pct,imdb:m._pctImdb,csfd:m._pctCsfd};
  const main=S.ratingSource;
  const order=[main,...Object.keys(all).filter(k=>k!==main&&all[k]!=null)];
  return order.map((k,i)=>{
    const p=all[k],lbl=S.RATING_LABELS[k];
    if(p==null)return `<div class="rating-pill rating-pill-na"><span>${lbl}</span><b>${loading&&k==='tmdb'?"…":"–"}</b></div>`;
    return `<div class="rating-pill ${i?"rating-pill-alt":ratingClass(p)}"><span>${lbl}</span><b>${p}%</b></div>`;
  }).join("");
};

/* One hero image: the backdrop, else the poster blurred to fill the area. */
S.setDetailImages = function setDetailImages(poster,backdrop){
  const cover=document.getElementById("detCover"),inset=document.getElementById("detInset"),img=document.getElementById("detInsetImg");
  const src=backdrop||poster;
  cover.style.display=src?"block":"none";
  cover.classList.toggle("is-poster",!backdrop);
  if(src){
    cover.sizes="100vw";
    cover.srcset=backdrop?tmdbBackdropSrcset(backdrop):"";
    cover.src=src;
  }
  inset.style.display=poster?"block":"none";
  if(poster){img.sizes="(max-width:700px) 104px, 190px";img.srcset=tmdbSrcset(poster);img.src=poster;}
};

S.openDet = function openDet(id){
  const m=S.all.find(x=>x.id===id); if(!m)return;
  if(!document.getElementById("mainSc").classList.contains("hidden"))S._detailReturnFocus=document.activeElement;
  S.curId=id;
  const cached=S.liveCache[id];
  document.getElementById("detTitle").textContent=m.title;
  document.getElementById("detYr").textContent=[m.year||"",m.duration,movieCountries(m).join(", ")].filter(Boolean).join(" · ");
  document.getElementById("detGenres").innerHTML=movieGenres(m).map(g=>`<span class="dg-tag">${esc(g)}</span>`).join("");
  const hp=m.poster_thumb&&m.poster_thumb.length>10;
  S.setDetailImages(hp?m.poster_thumb:"",(cached&&cached.backdropUrl)||"");

  const fav=S.favs.has(id);
  const items=[];
  if(m.director)items.push(["Režíser",'<a class="det-person-link" data-person="'+esc(m.director)+'" tabindex="0" role="button">'+esc(m.director)+'</a>']);
  items.push(["Rok",esc(String(m.year||"–"))],["Dĺžka",esc(String(m.duration||"–"))],["Krajina",esc(movieCountries(m).map(countryLabel).join(", ")||"–")],["#",esc(String(m.num))]);
  const tmdbId=movieTmdbId(m);
  const tmdbUrl=tmdbId?`https://www.themoviedb.org/movie/${tmdbId}`:(cached&&cached.tmdbUrl)||`https://www.themoviedb.org/search?query=${encodeURIComponent(m.title)}`;
  const imdbUrl=movieImdbUrl(m,cached)||null;
  const csfdUrl=m._csfdUrl||null;

  const play='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="6,3 20,12 6,21"/></svg>';
  const html=
    `<div class="det-frow">
      <div class="det-ratings" id="ratingBox">${S.ratingsHTML(m,!cached&&!!S.tmdbKey)}</div>
      <div class="det-toggles">
        <button class="btn-fav${fav?" on":""}" id="dfavBtn"></button>
        <button class="btn-fav${S.wl.has(id)?" on":""}" id="dwlBtn"></button>
        <button class="btn-fav${S.watched.has(id)?" on":""}" id="dwatchedBtn"></button>
      </div>
      ${S.watchedDates[id]?`<span class="watched-date">Videné ${esc(S.watchedDates[id])}</span>`:""}
    </div>
    <div class="det-actions">
      <button id="playMovieBtn" class="det-play" data-tv-focus>${play}<span class="sett-btn-label">Prehráť film</span></button>
      <button class="det-btn" id="btnTr">${play}<span>Trailer</span></button>
      <button class="det-btn" id="btnPlayCopy" title="Kopírovať cestu k súboru"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Kopírovať cestu</span></button>
    </div>
    <div class="det-cols">
      <div class="det-main">
        ${m.description&&m.description.trim()?`<div class="sec">Popis</div><div class="det-desc">${esc(m.description)}</div>`:""}
        ${m.cast&&m.cast.trim()?`<div class="sec">Obsadenie</div><div class="det-cast">${m.cast.split(',').map(function(a){var n=a.trim();return n?'<a class="det-person-link" data-person="'+esc(n)+'" tabindex="0" role="button">'+esc(n)+'</a>':'';}).filter(Boolean).join('')}</div>`:""}
        <div class="sec">Tagy</div>
        <div class="det-tags" id="detTags">
          ${(m._tags||[]).map(function(t){return '<span class="det-tag">'+esc(t)+'<button class="det-tag-x" data-tag="'+esc(t)+'" aria-label="Odstrániť tag '+esc(t)+'">&times;</button></span>';}).join('')}
          <span class="det-tag-add" id="detTagAdd" tabindex="0" role="button">+ pridať</span>
        </div>
      </div>
      <div class="det-side">
        <div class="sec">Detaily</div>
        <dl class="det-grid">${items.map(it=>`<div class="det-item"><dt class="det-item-l">${it[0]}</dt><dd class="det-item-v">${it[1]}</dd></div>`).join("")}</dl>
        <div class="sec">Odkazy</div>
        <div class="tr-row">
          <a class="det-link" id="btnTmdb" href="${esc(tmdbUrl)}" target="_blank" rel="noopener noreferrer">TMDB</a>
          <a class="det-link" id="btnImdb" href="${esc(imdbUrl||'#')}" target="_blank" rel="noopener noreferrer"${imdbUrl?"":' style="display:none"'}>IMDb</a>
          <a class="det-link" id="btnCsfd" href="${esc(csfdUrl||'#')}" target="_blank" rel="noopener noreferrer"${csfdUrl?"":' style="display:none"'}>ČSFD</a>
          ${m._rtUrl?`<a class="det-link" href="${esc(m._rtUrl)}" target="_blank" rel="noopener noreferrer">Rotten Tomatoes</a>`:""}
          <a class="det-link" href="https://www.justwatch.com/sk/vyh%C4%BEad%C3%A1va%C5%A5?q=${encodeURIComponent(m.title)}" target="_blank" rel="noopener noreferrer">Kde pozerať</a>
          <button class="det-link" id="btnMatch" title="Ručné TMDB párovanie">Párovanie TMDB</button>
          <a class="det-link" href="${esc(S.csfdMatcherLink(m))}" target="_blank" rel="noopener noreferrer" title="Otvorí párovač ČSFD s týmto filmom">Párovanie ČSFD</a>
        </div>
      </div>
    </div>
    ${S.buildSimilarHtml(m)}`;

  document.getElementById("detBody").innerHTML=html;
  document.getElementById("dfavBtn").onclick=function(){S.togFav(id,null);S.updFavBtn(document.getElementById("dfavBtn"),id);};
  document.getElementById("dwlBtn").onclick=function(){S.togWl(id,null);S.updWlBtn(document.getElementById("dwlBtn"),id);};
  S.updFavBtn(document.getElementById("dfavBtn"),id);
  S.updWlBtn(document.getElementById("dwlBtn"),id);
  S.updWatchedBtn(document.getElementById("dwatchedBtn"),id);
  document.getElementById("dwatchedBtn").onclick=function(){S.togWatched(id,null);S.updWatchedBtn(document.getElementById("dwatchedBtn"),id);};
  document.getElementById("detBody").querySelectorAll(".sim-card").forEach(c=>{c.onclick=function(){S.openDet(parseInt(c.dataset.sid,10));};});
  const playBtn=document.getElementById("playMovieBtn");
  if(playBtn){
    playBtn.querySelector('.sett-btn-label').textContent = 'Prehráť · ' + S.getPlayModeLabel();
    playBtn.onclick=function(){
      var _m=S.all.find(function(x){return x.id===id;})||m;
      S.playMovie(_m.id);
    };
  }
  document.getElementById("btnPlayCopy").onclick=function(){S.copyMoviePath(id);};
  document.getElementById("btnTr").onclick=function(){S.openTrailer(id);};
  document.getElementById("btnMatch").onclick=function(){S.openMatchPanel(id);};
  document.querySelectorAll(".det-person-link").forEach(function(el){
    el.onclick=function(e){e.preventDefault();S.closeDet();var inp=document.getElementById("srchInp");if(inp){inp.value=el.dataset.person;inp.dispatchEvent(new Event("input"));}};
  });
  var tagAdd=document.getElementById("detTagAdd");
  if(tagAdd) tagAdd.onclick=async function(){
    var tag=await S.promptDialog("Nový tag",{placeholder:"napr. vianočný",ok:"Pridať"});
    if(!tag||!tag.trim())return;
    tag=tag.trim();
    if(!m._tags)m._tags=[];
    if(m._tags.indexOf(tag)<0){m._tags.push(tag);S.saveAllData();S.scheduleAutoPush('tag');S.openDet(id);}
  };
  document.querySelectorAll(".det-tag-x").forEach(function(btn){
    btn.onclick=function(e){
      e.stopPropagation();
      var tag=btn.dataset.tag;
      if(m._tags){m._tags=m._tags.filter(function(t){return t!==tag;});if(!m._tags.length)delete m._tags;S.saveAllData();S.scheduleAutoPush('tag');S.openDet(id);}
    };
  });
  document.getElementById("mainSc").classList.add("hidden");
  var detEl=document.getElementById("detSc");
  var wasHidden=detEl.classList.contains("hidden");
  if(wasHidden && !prefersReducedMotion()){
    // Start from the offscreen/faded state, then release it a couple of
    // frames later so the browser actually paints the start state first —
    // otherwise the enter transition gets skipped straight to its end value.
    detEl.classList.add("det-anim-init");
    detEl.classList.remove("hidden");
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){ detEl.classList.remove("det-anim-init"); });
    });
  } else {
    // Already open (e.g. similar-film click, tag edit refresh) — just swap
    // content in place, no re-entrance animation.
    detEl.classList.remove("hidden");
  }
  detEl.scrollTop=0;
  if(!S._tvOn)document.getElementById("btnBack").focus({preventScroll:true});
  if(!cached)S.fetchLiveData(id);
};

S.closeDet = function closeDet(){
  var detEl=document.getElementById("detSc");
  var mainEl=document.getElementById("mainSc");
  function restoreMain(){
    mainEl.classList.remove("hidden");
    if(!S._tvOn){
      var target=S._detailReturnFocus;
      if(!target||!target.isConnected)target=mainEl.querySelector('#mlist [data-id]')||document.getElementById('btnAll');
      target.focus({preventScroll:true});
    }
    S.queueMoreCards();
  }
  if(detEl.classList.contains("hidden")){ mainEl.classList.remove("hidden"); return; }
  if(prefersReducedMotion()){
    detEl.classList.add("hidden");
    restoreMain();
    return;
  }
  var done=false;
  function finish(){
    if(done)return; done=true;
    detEl.classList.add("hidden");
    detEl.classList.remove("det-anim-init");
    restoreMain();
  }
  detEl.addEventListener("transitionend",finish,{once:true});
  setTimeout(finish,260);
  detEl.classList.add("det-anim-init");
};

S.openTrailer = function openTrailer(id){
  var m=S.all.find(function(x){return x.id===id;});if(!m)return;
  var target=trailerTarget(m,S.liveCache[id]);
  if(S._tvOn){
    if(S.hasNativeAppBridge&&S.hasNativeAppBridge()){
      return S.nativeAppRequest('youtube',{videoId:target.videoId,query:target.query})
        .catch(function(){S.toast('YouTube sa nepodarilo otvoriť. Skontroluj nainštalovanú aplikáciu.');});
    }
    if(S._isAndroid){
      // Older APKs already handle intent://, but have no FilmyApp bridge.
      window.location.href=target.url.replace('https://','intent://')+
        '#Intent;scheme=https;package=com.google.android.youtube.tv;end';
    } else window.open(target.url,'_blank','noopener,noreferrer');
    return;
  }
  if(target.videoId){
    var ov=document.getElementById("trOv");
    var fr=document.getElementById("trFrame");
    fr.src="https://www.youtube.com/embed/"+target.videoId+"?autoplay=1";
    ov.classList.remove("hidden");
    ov.style.display="flex";
  } else {
    window.open(target.url,"_blank","noopener,noreferrer");
  }
};

S.closeTr = function closeTr(){
  var fr=document.getElementById("trFrame");
  var ov=document.getElementById("trOv");
  fr.src="";
  ov.classList.add("hidden");
  ov.style.display="";
};

const STAT_ICONS={
  film:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 3v18M16 3v18M3 8h5M3 16h5M16 8h5M16 16h5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="M21 15l-5-5L5 21"/>',
  star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  check:'<path d="M20 6L9 17l-5-5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>'
};

S.sc = function sc(icon,label,value,sub){
  return `<div class="scard"><div class="sic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${STAT_ICONS[icon]}</svg></div><div class="slbl">${label}</div><div class="sval">${value}</div>${sub?`<div class="ssub">${sub}</div>`:""}</div>`;
};

/* Plain HTML bars: they follow the active skin, work offline and need no
   chart library. The value is always printed next to its bar. */
S.barChart = function barChart(title,entries,columns){
  if(!entries.length)return "";
  const rows=barRows(entries).map(r=>`<li style="--v:${r.pct/100}"><span class="bar-l">${esc(r.label)}</span><span class="bar-t" aria-hidden="true"><i></i></span><span class="bar-v">${r.value}</span></li>`).join("");
  return `<section class="chart-card${columns?" chart-wide":""}"><h3 class="chart-title">${title}</h3><ul class="bars${columns?" bars-col":""}">${rows}</ul></section>`;
};

S.showStats = function showStats(){
  if(!S.all.length){S.toast('Žiadne filmy');return;}
  const count=values=>{const c={};values.forEach(v=>{if(v)c[v]=(c[v]||0)+1;});return Object.entries(c);};
  const top=(entries,n)=>entries.sort((a,b)=>b[1]-a[1]).slice(0,n);

  const years=S.all.filter(m=>m.year>0).map(m=>m.year);
  const minYear=years.length?Math.min(...years):"–";
  const maxYear=years.length?Math.max(...years):"–";

  // Films without a stored duration count as 105 minutes.
  const totalMins=S.all.reduce((acc,m)=>acc+(m.duration?(parseInt(m.duration.replace(/\D/g,""))||0):105),0);
  const withPoster=S.all.filter(m=>m.poster_thumb&&m.poster_thumb.length>10).length;
  const ratings=S.all.map(S.getMoviePct).filter(p=>p!=null);
  const avgRating=ratings.length?Math.round(ratings.reduce((a,p)=>a+p,0)/ratings.length):null;

  const genres=top(count(S.all.flatMap(movieGenres)),10);
  const directors=top(count(S.all.flatMap(m=>(m.director||"").split(/,\s*/).map(d=>d.trim()))),10);
  const decades=count(years.map(y=>Math.floor(y/10)*10+"s")).sort((a,b)=>parseInt(a[0])-parseInt(b[0]));
  const months=count(Object.values(S.watchedDates).map(d=>d&&d.slice(0,7))).sort((a,b)=>a[0].localeCompare(b[0])).slice(-12);

  document.getElementById("statBody").innerHTML=
    '<div class="stat-tiles">'+
    S.sc("film","Filmov celkom",S.all.length)+
    S.sc("clock","Hodín sledovania",Math.round(totalMins/60),"odhad")+
    (avgRating!=null?S.sc("star","Priemerné hodnotenie",avgRating+'%',ratings.length+' hodnotených'):"")+
    S.sc("calendar","Roky",`${minYear}–${maxYear}`)+
    S.sc("heart","Obľúbené",S.favs.size)+
    S.sc("eye","Watchlist",S.wl.size)+
    S.sc("check","Videné",S.watched.size)+
    S.sc("image","S plagátom",withPoster,"TMDB dáta: "+Object.keys(S.liveCache).length)+
    '</div><div class="stat-charts">'+
    S.barChart("Filmy podľa dekády",decades,true)+
    (months.length>1?S.barChart("Videné podľa mesiaca",months,true):"")+
    S.barChart("Top žánre",genres)+
    S.barChart("Top režiséri",directors)+
    '</div>';
  document.getElementById("mainSc").classList.add("hidden");
  document.getElementById("statSc").classList.remove("hidden");
};

S.closeStat = function closeStat() {
  document.getElementById('statSc').classList.add('hidden');
  document.getElementById('mainSc').classList.remove('hidden');
};

S.openFp = function openFp() {
  S.closeSett();
  var panel   = document.getElementById('fpPanel');
  var overlay = document.getElementById('fpOverlay');

  // ── Populate country dropdown ────────────────────────────────
  var countries = {};
  S.all.forEach(function(m) {
    movieCountries(m).forEach(function(c) { countries[c] = (countries[c] || 0) + 1; });
  });
  var cSorted = Object.entries(countries).sort(function(a,b) { return b[1]-a[1]; });
  var cSel = document.getElementById('fpCountry');
  cSel.innerHTML = '<option value="">Všetky krajiny</option>';
  cSorted.forEach(function(e) {
    var opt = document.createElement('option');
    opt.value = e[0];
    opt.textContent = countryLabel(e[0]) + ' (' + e[1] + ')';
    if (e[0] === S.fpState.country) opt.selected = true;
    cSel.appendChild(opt);
  });

  // ── Populate genre checkboxes ─────────────────────────────────
  var gc = {};
  S.all.forEach(function(m) { movieGenres(m).forEach(function(g) { gc[g]=(gc[g]||0)+1; }); });
  var gSorted = Object.entries(gc).sort(function(a,b) { return b[1]-a[1]; });
  var gBox = document.getElementById('fpGenreChips');
  gBox.innerHTML = '';
  gSorted.forEach(function(e) {
    var g   = e[0];
    var cnt = e[1];
    var ch  = document.createElement('div');
    ch.className = 'fp-genre-chip' + (S.fpState.genres.indexOf(g) >= 0 ? ' on' : '');
    ch.textContent = g + ' (' + cnt + ')';
    ch.dataset.genre = g;
    ch.tabIndex=0;
    ch.setAttribute('role','button');
    ch.setAttribute('aria-pressed',String(S.fpState.genres.includes(g)));
    ch.addEventListener('click', function() {
      var idx = S.fpState.genres.indexOf(g);
      if (idx >= 0) S.fpState.genres.splice(idx, 1);
      else          S.fpState.genres.push(g);
      ch.classList.toggle('on', S.fpState.genres.indexOf(g) >= 0);
      ch.setAttribute('aria-pressed',String(S.fpState.genres.includes(g)));
    });
    gBox.appendChild(ch);
  });

  // ── Restore slider / year / tag values ──────────────────────────────
  document.getElementById('fpYearFrom').value    = S.fpState.yearFrom || '';
  document.getElementById('fpYearTo').value      = S.fpState.yearTo   || '';
  document.getElementById('fpRatingSlider').value = S.fpState.minRating;
  document.getElementById('fpRatingVal').textContent = S.fpState.minRating + '%';
  document.getElementById('fpCsfdSlider').value = S.fpState.minRatingCsfd;
  document.getElementById('fpCsfdVal').textContent = S.fpState.minRatingCsfd + '%';
  var tagInp=document.getElementById('fpTag');if(tagInp)tagInp.value=S.fpState.tag||'';

  overlay.classList.add('open');
  panel.classList.add('open');
  document.getElementById('fpBtn').setAttribute('aria-expanded','true');
  document.body.style.overflow = 'hidden';
};

S.closeFp = function closeFp() {
  var restoreFocus=document.getElementById('fpPanel').contains(document.activeElement);
  document.getElementById('fpPanel').classList.remove('open');
  document.getElementById('fpOverlay').classList.remove('open');
  document.getElementById('fpBtn').setAttribute('aria-expanded','false');
  document.body.style.overflow = '';
  if(restoreFocus)document.getElementById('fpBtn').focus();
};

S.applyFp = function applyFp() {
  S.fpState.yearFrom  = parseInt(document.getElementById('fpYearFrom').value)  || 0;
  S.fpState.yearTo    = parseInt(document.getElementById('fpYearTo').value)    || 0;
  S.fpState.minRating = parseInt(document.getElementById('fpRatingSlider').value) || 0;
  S.fpState.minRatingCsfd = parseInt(document.getElementById('fpCsfdSlider').value) || 0;
  S.fpState.country   = document.getElementById('fpCountry').value;
  S.fpState.tag       = (document.getElementById('fpTag')||{}).value||'';
  // genres already updated live via chip clicks

  S.closeFp();
  S.updateFpBadge();
  S.updateFpPills();
  S.applyFilters();
};

S.resetFp = function resetFp() {
  S.fpState = { yearFrom:0, yearTo:0, minRating:0, minRatingCsfd:0, country:'', genres:[], tag:'' };
  document.getElementById('fpYearFrom').value     = '';
  document.getElementById('fpYearTo').value       = '';
  document.getElementById('fpRatingSlider').value = 0;
  document.getElementById('fpRatingVal').textContent = '0%';
  document.getElementById('fpCsfdSlider').value   = 0;
  document.getElementById('fpCsfdVal').textContent = '0%';
  document.getElementById('fpCountry').value      = '';
  var tagInp=document.getElementById('fpTag');if(tagInp)tagInp.value='';
  document.querySelectorAll('.fp-genre-chip').forEach(function(c) { c.classList.remove('on');c.setAttribute('aria-pressed','false'); });
  S.closeFp();
  S.updateFpBadge();
  S.updateFpPills();
  S.applyFilters();
};

S.resetBrowse = function resetBrowse() {
  const focusWasInResults=document.getElementById('noRes').contains(document.activeElement);
  if(S.cancelSearch)S.cancelSearch();
  document.getElementById('srchInp').value='';
  document.getElementById('srchClr').style.display='none';
  S.favMode=false;S.wlMode=false;S.watchedMode=false;
  S.resetFp();
  if(focusWasInResults)document.getElementById('btnAll').focus();
};

S.updateFpBadge = function updateFpBadge() {
  var cnt   = S.fpActiveCount();
  var badge = document.getElementById('fpBadge');
  var btn   = document.getElementById('fpBtn');
  badge.textContent = cnt;
  badge.className   = 'fp-badge' + (cnt ? ' show' : '');
  btn.className     = 'ctrl-btn fp-btn' + (cnt ? ' active' : '');
};

S.updateFpPills = function updateFpPills() {
  var pills = document.getElementById('fpPills');
  pills.innerHTML = '';

  function pill(label, resetFn) {
    var p  = document.createElement('div');
    p.className = 'fp-pill';
    var x  = document.createElement('button');
    x.className = 'fp-pill-x';
    x.type='button';
    x.setAttribute('aria-label','Zrušiť filter: '+label);
    x.textContent = '✕';
    x.addEventListener('click', function(){resetFn();document.getElementById('fpBtn').focus();});
    p.appendChild(document.createTextNode(label));
    p.appendChild(x);
    pills.appendChild(p);
  }

  if (S.fpState.yearFrom > 0 || S.fpState.yearTo > 0) {
    var yr = (S.fpState.yearFrom || '…') + '–' + (S.fpState.yearTo || '…');
    pill('📅 ' + yr, function() { S.fpState.yearFrom=0; S.fpState.yearTo=0; S.updateFpBadge(); S.updateFpPills(); S.applyFilters(); });
  }
  if (S.fpState.minRating > 0) {
    pill('⭐ min ' + S.fpState.minRating + '%', function() { S.fpState.minRating=0; S.updateFpBadge(); S.updateFpPills(); S.applyFilters(); });
  }
  if (S.fpState.minRatingCsfd > 0) {
    pill('ČSFD min ' + S.fpState.minRatingCsfd + '%', function() { S.fpState.minRatingCsfd=0; S.updateFpBadge(); S.updateFpPills(); S.applyFilters(); });
  }
  if (S.fpState.country) {
    pill(countryLabel(S.fpState.country), function() { S.fpState.country=''; S.updateFpBadge(); S.updateFpPills(); S.applyFilters(); });
  }
  if (S.fpState.tag) {
    pill('Tag: ' + S.fpState.tag, function() { S.fpState.tag=''; S.updateFpBadge(); S.updateFpPills(); S.applyFilters(); });
  }
  S.fpState.genres.forEach(function(g) {
    pill('🎬 ' + g, function() {
      var i = S.fpState.genres.indexOf(g);
      if (i >= 0) S.fpState.genres.splice(i,1);
          S.updateFpBadge();
      S.updateFpPills();
      S.applyFilters();
    });
  });
  // pills live inside the header — re-measure so the list doesn't hide under it
  S.adjustScrnBody();
};

S.initFp = function initFp() {
  document.getElementById('fpBtn').addEventListener('click', S.openFp);
  document.getElementById('fpClose').addEventListener('click', S.closeFp);
  document.getElementById('fpOverlay').addEventListener('click', S.closeFp);
  document.getElementById('fpApply').addEventListener('click', S.applyFp);
  document.getElementById('fpReset').addEventListener('click', S.resetFp);
  document.getElementById('fpRatingSlider').addEventListener('input', function() {
    document.getElementById('fpRatingVal').textContent = this.value + '%';
  });
  document.getElementById('fpCsfdSlider').addEventListener('input', function() {
    document.getElementById('fpCsfdVal').textContent = this.value + '%';
  });
};

S.openRandomMovie = function openRandomMovie() {
  if (!S.filt || !S.filt.length) { S.toast('Žiadne filmy na výber.'); return; }
  var pick = S.filt[Math.floor(Math.random() * S.filt.length)];
  S.openDet(pick.id);
};

S.togWatched = function togWatched(id, btn) {
  if (S.watched.has(id)) {
    S.watched.delete(id);
    delete S.watchedDates[id];
  } else {
    S.watched.add(id);
    S.watchedDates[id] = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  }
  S.safeSave(S.VK, JSON.stringify(Array.from(S.watched)));
  S.safeSave(S.VDK, JSON.stringify(S.watchedDates));
  S.scheduleAutoPush('togWatched');
  if (btn) S.updWatchedBtn(btn, id);
  // Update detail view badge if open
  var db = document.getElementById('dwatchedBtn');
  if (db && S.curId === id) S.updWatchedBtn(db, id);
  if (S.watchedMode) S.applyFilters();
};

S.updWatchedBtn = function updWatchedBtn(btn, id) {
  var seen = S.watched.has(id);
  btn.innerHTML = S.CHECK_ICO + '<span>Videné</span>';
  btn.setAttribute('aria-pressed', String(seen));
  btn.className = 'btn-fav' + (seen ? ' on' : '');
};

S.cycleWatchedMode = function cycleWatchedMode() {
  S.watchedMode = !S.watchedMode;
  // Deactivate other collection filters
  if (S.watchedMode) { S.favMode = false; S.wlMode = false;
    document.getElementById("btnFav").className="hdr-act hdr-act-fav";
    document.getElementById("btnWl").className="hdr-act hdr-act-wl";
  }
  var btn = document.getElementById('btnWatched');
  btn.className = 'hdr-act hdr-act-watch' + (S.watchedMode ? ' active' : '');
  btn.title     = S.watchedMode ? 'Videné — klikni pre všetky' : 'Zobraziť videné filmy';
  S.applyFilters();
};

S.getSimilarFilms = function getSimilarFilms(movie, n) {
  n = n || 4;
  var genres = movieGenres(movie);
  var scored = S.all
    .filter(function(m) { return m.id !== movie.id; })
    .map(function(m) {
      var score = 0;
      // Genre overlap (primary signal)
      genres.forEach(function(g) {
        if (movieGenres(m).indexOf(g) >= 0) score += 2;
      });
      // Same director (secondary)
      if (movie.director && m.director && movie.director === m.director) score += 3;
      // Same decade
      if (movie.year && m.year && Math.abs(movie.year - m.year) <= 5) score += 1;
      return { m: m, score: score };
    })
    .filter(function(x) { return x.score > 0; })
    .sort(function(a, b) { return b.score - a.score; });
  return scored.slice(0, n).map(function(x) { return x.m; });
};

S.buildSimilarHtml = function buildSimilarHtml(movie){
  const similar=S.getSimilarFilms(movie,6);
  if(!similar.length)return "";
  const cards=similar.map(m=>{
    const poster=m.poster_thumb&&m.poster_thumb.length>10
      ?`<img class="sim-poster" src="${esc(m.poster_thumb)}" srcset="${esc(tmdbSrcset(m.poster_thumb))}" sizes="96px" alt="" loading="lazy" decoding="async" width="96" height="144">`
      :'<div class="sim-poster-ph">🎬</div>';
    return `<div class="sim-card" data-sid="${m.id}" tabindex="0" role="button" aria-label="${esc(m.title)}">${poster}<div class="sim-title">${esc(m.title)}</div></div>`;
  }).join("");
  return `<div class="sec">Podobné filmy</div><div class="similar-row" id="simRow">${cards}</div>`;
};
