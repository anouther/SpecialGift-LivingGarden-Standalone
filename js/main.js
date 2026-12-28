(() => {
  'use strict';
  const welcome=document.getElementById('welcome'), reveal=document.getElementById('reveal'), controls=document.getElementById('controls');
  const open=document.getElementById('open-garden'), audio=document.getElementById('soundtrack'), music=document.getElementById('music'), replay=document.getElementById('replay');
  const letter=document.getElementById('letter'), letterButton=document.getElementById('open-letter');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const effect=document.getElementById('bloom-sound'), motion=document.getElementById('motion');
  let started=false,fadeToken=0;
  function shimmer(){effect.currentTime=0;effect.volume=.8;effect.play().catch(()=>{});}
  const update=()=>{
    const playing=!audio.paused;
    music.classList.toggle('paused',!playing);
    music.setAttribute('aria-pressed',String(playing));
    music.title=playing?'Pause music':'Play music';music.setAttribute('aria-label',music.title);
  };
  async function startMusic(){
    const token=++fadeToken;audio.volume=.02;
    try{
      // Starting playback in the actual click gesture avoids mobile autoplay restrictions.
      await audio.play();if(token!==fadeToken)return;
      const from=performance.now(),target=.78;
      function fade(t){if(token!==fadeToken||audio.paused)return;let p=Math.min(1,(t-from)/1600);audio.volume=.02+(target-.02)*p;if(p<1)requestAnimationFrame(fade);}
      requestAnimationFrame(fade);
    }catch(e){update();}
  }
  function begin(){
    if(started)return;started=true;open.disabled=true;
    shimmer();startMusic();window.Garden.begin();
    welcome.classList.add('leaving');reveal.hidden=false;controls.hidden=false;
    requestAnimationFrame(()=>reveal.classList.add('visible'));
    setTimeout(()=>{welcome.hidden=true;letterButton.focus({preventScroll:true});},reduce?20:1050);
  }
  function updateMotion(){
    const enabled=window.Garden.motionEnabled;
    motion.setAttribute('aria-pressed',String(enabled));
    motion.title=enabled?'Pause flower motion':'Enable flower motion';
    motion.setAttribute('aria-label',motion.title);
    motion.querySelector('.motion-text').textContent=enabled?'Motion on':'Motion off';
    document.querySelector('.garden-hint').innerHTML=enabled?'Touch the flowers to send a magical breeze <span>✧</span>':'Enable flower motion using the wind button <span>≋</span>';
  }
  motion.addEventListener('click',()=>{window.Garden.setMotion(!window.Garden.motionEnabled);updateMotion();});
  document.addEventListener('pointermove',e=>{if(started&&!letter.open&&e.pointerType==='mouse'&&!e.target.closest('button,a,dialog'))window.Garden.breeze(e.clientX,e.clientY);},{passive:true});
  updateMotion();
  open.addEventListener('click',begin);
  music.addEventListener('click',()=>{if(audio.paused)startMusic();else{++fadeToken;audio.pause();effect.pause();}update();});
  for(const event of ['play','pause','ended','error'])audio.addEventListener(event,update);
  replay.addEventListener('click',()=>{if(!window.Garden.motionEnabled){window.Garden.setMotion(true);updateMotion();}window.Garden.restart();if(!audio.paused)shimmer();});
  letterButton.addEventListener('click',()=>letter.showModal());
  for(const id of ['close-letter','back-garden'])document.getElementById(id).addEventListener('click',()=>letter.close());
  letter.addEventListener('click',e=>{if(e.target===letter){const b=letter.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)letter.close();}});
  letter.addEventListener('close',()=>letterButton.focus({preventScroll:true}));
  document.addEventListener('pointerdown',e=>{if(started&&!letter.open&&!e.target.closest('button,a,dialog'))window.Garden.burst(e.clientX,e.clientY);},{passive:true});
  update();
})();
