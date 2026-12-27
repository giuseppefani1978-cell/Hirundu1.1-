(() => {
  // Do not disable Safari editing, links or scrolling outside the play area.
  const play = '.legacy-level-page,.game,#__battle_ui__,#__battle_intro__,.hirundu-flight main,.hirundu-arkanoid #app';
  function guard(event){
    const target=event.target?.nodeType===3?event.target.parentElement:event.target;
    if(!target?.closest?.(play)||target.closest('a,select,textarea,input,[contenteditable=true]'))return;
    if(event.cancelable)event.preventDefault();
  }
  for(const name of ['contextmenu','selectstart','dragstart'])document.addEventListener(name,guard,true);

  // The HUD is fixed over the arena. Never resize the level when the clue
  // changes or expose the scene behind an introduction.
  const cover=document.getElementById('cover');
  if(cover){
    const flight=document.body.classList.contains('hirundu-flight');
    const sync=()=>{
      const open=!cover.hidden&&!cover.classList.contains('hidden');
      const screen=open?cover.dataset.screen:'';
      document.body.classList.toggle('level-intro',screen==='intro'||screen==='battleReady');
      if(flight){
        const tags={fr:'Adriatique',it:'Adriatico',en:'Adriatic',es:'Adriático'};
        const header=document.querySelector('header small');
        const id=Number(document.body.dataset.territory);
        if(header&&id===4)header.textContent='04 · '+(tags[document.documentElement.lang]||tags.fr);
      }
    };
    new MutationObserver(sync).observe(cover,{attributes:true,attributeFilter:['hidden','class','data-screen']});
    sync();
  }
  // Rasterize a battle landscape once per arena and resolution. A 3px
  // overscan hides the edges during impact, even on a fractional DPR.
  let saved;
  window.HirunduArena=(ctx,image,w,h,scale)=>{
    if(!image?.naturalWidth)return false;
    const W=Math.round(w*scale),H=Math.round(h*scale);
    if(!saved||saved.image!==image||saved.W!==W||saved.H!==H){
      const canvas=document.createElement('canvas');
      canvas.width=W+12;canvas.height=H+12;
      const c=canvas.getContext('2d',{alpha:false});
      const k=Math.max(canvas.width/image.naturalWidth,canvas.height/image.naturalHeight);
      const dw=image.naturalWidth*k,dh=image.naturalHeight*k;
      c.drawImage(image,(canvas.width-dw)/2,(canvas.height-dh)/2,dw,dh);
      saved={canvas,W,H,image};
    }
    ctx.drawImage(saved.canvas,-6/scale,-6/scale,(W+12)/scale,(H+12)/scale);
    return true;
  };
})();
