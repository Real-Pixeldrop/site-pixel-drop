(() => {
  'use strict';
  const all=(selector,root=document)=>[...root.querySelectorAll(selector)];
  all('[data-pxe-diagram]').forEach(root=>{
    const data=JSON.parse(root.querySelector('[data-pxe-topics]').textContent);
    const nodes=all('[data-pxe-topic]',root);
    const select=key=>{
      if(!data[key])return;
      root.querySelector('[data-pxe-topic-title]').textContent=data[key][0];
      root.querySelector('[data-pxe-topic-copy]').textContent=data[key][1];
      nodes.forEach(node=>{const active=node.dataset.pxeTopic===key;node.classList.toggle('active',active);node.setAttribute('aria-pressed',String(active));});
    };
    nodes.forEach(node=>{
      node.addEventListener('click',()=>select(node.dataset.pxeTopic));
      if(node.tagName.toLowerCase()!=='button')node.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();select(node.dataset.pxeTopic);}});
    });
    select('agent');
  });
  all('[data-pxe-tabs]').forEach(root=>{
    const tabs=all('[role="tab"]',root),panels=all('[role="tabpanel"]',root);
    let selected=0;
    const show=(i,focus=false)=>{
      selected=(i+tabs.length)%tabs.length;
      tabs.forEach((tab,n)=>{tab.setAttribute('aria-selected',String(n===selected));tab.tabIndex=n===selected?0:-1;});
      panels.forEach((panel,n)=>{panel.hidden=n!==selected;});
      const position=root.querySelector('[data-pxe-case-position]');
      if(position)position.textContent='Étape '+(selected+1)+' sur '+tabs.length;
      const next=root.querySelector('[data-pxe-next]');
      if(next)next.textContent=selected===tabs.length-1?'Revoir le parcours →':'Étape suivante →';
      if(focus)tabs[selected].focus();
    };
    tabs.forEach((tab,i)=>{
      tab.addEventListener('click',()=>show(i));
      tab.addEventListener('keydown',e=>{
        const next={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:tabs.length-1}[e.key];
        if(next!==undefined){e.preventDefault();show(next,true);}
      });
    });
    root.querySelector('[data-pxe-next]')?.addEventListener('click',()=>{
      show(selected+1);tabs[selected].focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'auto'});
    });
  });
  const dialog=document.querySelector('.pxe-source-dialog'),sourceData=document.querySelector('[data-pxe-sources]');
  if(dialog&&sourceData){
    const sources=JSON.parse(sourceData.textContent);
    all('[data-pxe-source]').forEach(button=>button.addEventListener('click',()=>{
      const source=sources[button.dataset.pxeSource];if(!source)return;
      dialog.querySelector('#pxe-source-title').textContent=source.title;
      dialog.querySelector('[data-pxe-source-heading]').textContent=source.heading;
      dialog.querySelector('[data-pxe-source-copy]').textContent=source.copy;
      dialog.showModal();
    }));
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  }
  all('[data-pxe-copy]').forEach(button=>button.addEventListener('click',async()=>{
    const text=document.getElementById(button.dataset.pxeCopy)?.textContent;
    if(!text)return;
    try{await navigator.clipboard.writeText(text);button.textContent='Copié';}catch{button.textContent='Sélectionnez le texte';}
  }));
  all('[data-pxs-explorer]').forEach(root=>{
    const data=JSON.parse(root.querySelector('[data-pxs-data]').textContent);
    all('[data-pxs-mode]',root).forEach(button=>button.addEventListener('click',()=>{
      const key=button.dataset.pxsMode,mode=data.modes[key];if(!mode)return;
      all('[data-pxs-mode]',root).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      root.querySelector('[data-pxs-mode-title]').textContent=mode.title;
      root.querySelector('[data-pxs-mode-copy]').textContent=mode.copy;
      root.querySelector('[data-pxs-crossing]').textContent=mode.cross;
      root.querySelector('[data-pxs-image]').src='assets/'+mode.file;
      root.querySelector('[data-pxs-image]').alt='Schéma de principe : '+mode.title+'. Vos sources, Pixel Agent, le modèle et votre relecture. Architecture à valider.';
      root.querySelector('[data-pxs-download]').href='assets/'+mode.file;
      const mobile={cloud:['Modèle externe','Le contexte est envoyé au fournisseur autorisé.'],local:['Modèle local','Architecture cible : le moteur et les traitements restent dans votre environnement.'],hybrid:['Circuit local ou externe','Choix explicite selon les données et les usages autorisés.']}[key];
      root.querySelector('[data-pxs-mobile-model]').textContent=mobile[0];
      root.querySelector('[data-pxs-mobile-location]').textContent=mobile[1];
    }));
    all('[data-pxs-step]',root).forEach(button=>button.addEventListener('click',()=>{
      const step=data.steps[button.dataset.pxsStep];if(!step)return;
      all('[data-pxs-step]',root).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      root.querySelector('[data-pxs-step-title]').textContent=step[0];
      root.querySelector('[data-pxs-step-copy]').textContent=step[1];
    }));
  });
})();
