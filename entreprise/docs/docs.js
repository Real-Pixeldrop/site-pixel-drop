(() => {
  'use strict';
  const one=(s,r=document)=>r.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)];
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const themeButton=one('.pd-theme');
  let theme='light';
  try { theme=localStorage.getItem('pixel-docs-theme') || 'light'; } catch { /* optional */ }
  const setTheme=(next)=>{
    theme=next==='dark'?'dark':'light';
    document.documentElement.dataset.docTheme=theme;
    themeButton?.setAttribute('aria-label',theme==='light'?'Activer le thème sombre':'Activer le thème clair');
  };
  setTheme(theme);
  themeButton?.addEventListener('click',()=>{setTheme(theme==='light'?'dark':'light');try{localStorage.setItem('pixel-docs-theme',theme);}catch{}});

  const menuButton=one('.pd-menu-button'),sidebar=one('.pd-sidebar'),shade=one('.pd-sidebar-shade');
  const closeMenu=()=>{sidebar.classList.remove('is-open');shade.hidden=true;shade.classList.remove('is-visible');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Ouvrir la navigation');};
  menuButton?.addEventListener('click',()=>{
    if(sidebar.classList.contains('is-open'))return closeMenu();
    sidebar.classList.add('is-open');shade.hidden=false;shade.classList.add('is-visible');menuButton.setAttribute('aria-expanded','true');menuButton.setAttribute('aria-label','Fermer la navigation');
  });
  shade?.addEventListener('click',closeMenu);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&sidebar?.classList.contains('is-open')){closeMenu();menuButton.focus();}});

  const current=one('.pd-sidebar [aria-current=page]');
  if(current){sidebar.scrollTop=Math.max(0,current.offsetTop-sidebar.clientHeight/2);}

  const copyBtn=one('.pd-copy-page');
  if(copyBtn){
    const origHtml=copyBtn.innerHTML;
    copyBtn.addEventListener('click',async event=>{
      const button=event.currentTarget;
      try{
        await navigator.clipboard.writeText(one('.pd-main').innerText);
        button.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>';
        button.setAttribute('aria-label','Page copiée');
        window.setTimeout(()=>{button.innerHTML=origHtml;button.setAttribute('aria-label','Copier le contenu de la page');},2200);
      }catch{
        button.textContent='!';
        button.setAttribute('aria-label','Copie indisponible');
      }
    });
  }

  all('.pd-example').forEach(example=>{
    const button=document.createElement('button');button.type='button';button.textContent='Copier';
    button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(one('p',example).textContent);button.textContent='Copié';window.setTimeout(()=>{button.textContent='Copier';},2000);}catch{button.textContent='Copie indisponible';}});example.appendChild(button);
  });

  const tocLinks=all('.pd-toc>a');
  if(tocLinks.length&&'IntersectionObserver'in window){
    const observer=new IntersectionObserver(entries=>{
      const hit=entries.find(e=>e.isIntersecting);if(!hit)return;
      tocLinks.forEach(a=>a.classList.toggle('is-active',a.getAttribute('href')==='#'+hit.target.id));
    },{rootMargin:'-100px 0px -65% 0px'});
    all('.pd-article>section[id]').forEach(section=>observer.observe(section));
  }

  all('[data-release-filter]').forEach(button=>button.addEventListener('click',()=>{
    const toggle=button.getAttribute('aria-pressed')!=='true';
    all('[data-release-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.releaseFilter===button.dataset.releaseFilter&&toggle)));
    all('[data-release-kind]').forEach(entry=>{entry.hidden=toggle&&entry.dataset.releaseKind!==button.dataset.releaseFilter;});
  }));

  const modal=one('.pd-search-modal'),input=one('#pd-search-input'),results=one('.pd-search-results'),status=one('.pd-search-status');
  let indexPromise,lastFocus;
  const loadIndex=()=>indexPromise||(indexPromise=fetch('search-index.json').then(r=>{if(!r.ok)throw Error('index');return r.json();}).catch(e=>{indexPromise=undefined;throw e;}));
  const emptyResults=()=>{results.replaceChildren();};
  let queryVersion=0;
  const search=async()=>{
    const version=++queryVersion,q=normalize(input.value.trim());emptyResults();
    if(!q){status.textContent='Saisissez un mot ou une question.';return;}
    status.textContent='Recherche…';
    try{
      const rows=await loadIndex();if(version!==queryVersion)return;
      const words=q.split(/\s+/).filter(Boolean);
      const ranked=rows.map(row=>{
        const title=normalize(row.title),description=normalize(row.description),text=normalize(row.text);
        return {row,score:words.reduce((n,w)=>n+(title.includes(w)?8:0)+(description.includes(w)?3:0)+(text.includes(w)?1:0),0)};
      }).filter(hit=>hit.score>0).sort((a,b)=>b.score-a.score).slice(0,10);
      status.textContent=ranked.length?ranked.length+' résultat'+(ranked.length>1?'s':''):'Aucun résultat. Essayez « sources », « agent » ou « validation ».';
      ranked.forEach(({row})=>{const a=document.createElement('a');a.href=row.url;const strong=document.createElement('strong'),summary=document.createElement('span');strong.textContent=row.title;summary.textContent=row.description;a.append(strong,summary);results.appendChild(a);});
    }catch{if(version===queryVersion)status.textContent='La recherche n’a pas pu charger les guides. Réessayez ou utilisez la navigation.';}
  };
  const openSearch=()=>{lastFocus=document.activeElement;modal.hidden=false;input.focus();search();};
  const closeSearch=()=>{modal.hidden=true;++queryVersion;lastFocus?.focus?.();};
  one('.pd-search-trigger')?.addEventListener('click',openSearch);
  one('.pd-search-close')?.addEventListener('click',closeSearch);
  modal?.addEventListener('click',e=>{if(e.target===modal)closeSearch();});
  input?.addEventListener('input',search);
  input?.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const first=one('a',results);if(first){e.preventDefault();first.focus();}}if(e.key==='Enter'){const first=one('a',results);if(first){e.preventDefault();first.click();}}});
  modal?.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();closeSearch();return;}
    if(e.key==='Tab'){
      const focusable=all('button,input,a[href]',modal).filter(el=>el.getClientRects().length),first=focusable[0],last=focusable.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
    if(e.target.matches('.pd-search-results a')&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();const links=all('a',results),i=links.indexOf(e.target);links[(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();
    }
  });
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();modal.hidden?openSearch():closeSearch();}});
})();
