(() => {
  "use strict";
  const canvas = document.getElementById('garden'), c = canvas.getContext('2d');
  const audio = document.getElementById('soundtrack');
  let reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W=0,H=0,D=1,backdrop,scale=1,cx=0,base=0,startAt=null,now=0,last=0,musicGlow=0,stage='welcome',raf,gustAt=-99,gustDirection=1,pointerWind=0;
  const TAU = 2*Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>1-Math.pow(1-clamp(t),3), smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const seeded=(n)=>()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296};
  const random=seeded(8621);
  const rgba=(r,g,b,a)=>`rgba(${r},${g},${b},${a})`;
  const sprites={};
  function circle(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill();}
  function glow(ctx,x,y,r,color,outer='rgba(0,0,0,0)'){
    if(r<=0)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,outer);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Each species is rigged separately. Petals are cached as individual shaded
  // sprites, rather than a single photograph, so every petal can move.
  const palettes={
    rose:{base:'#63263d',low:'#b95372',mid:'#ef9f9e',high:'#ffe1cb',rim:'#fff1db',center:'#61253d',glow:'rgba(255,130,153,.25)'},
    sun:{base:'#a64c1b',low:'#d78429',mid:'#ffc04a',high:'#ffdf7e',rim:'#fff4b1',center:'#51291a',glow:'rgba(255,191,74,.26)'},
    lily:{base:'#985565',low:'#d99695',mid:'#ffe3bd',high:'#fff7dd',rim:'#fffdec',center:'#7e5e3f',glow:'rgba(255,218,176,.23)'},
    tulip:{base:'#6d2854',low:'#b84d81',mid:'#ef91ab',high:'#ffcfca',rim:'#fff0db',center:'#6a3451',glow:'rgba(255,124,174,.24)'},
    tulipGold:{base:'#86452d',low:'#c1703f',mid:'#f5af68',high:'#ffdc9f',rim:'#fff2c7',center:'#8b5932',glow:'rgba(255,180,97,.23)'},
    lavender:{base:'#403d76',low:'#716aaa',mid:'#ae9cde',high:'#ddd1ff',rim:'#f6dfff',center:'#4d466e',glow:'rgba(176,153,255,.20)'},
    hydrangea:{base:'#375676',low:'#5d8bb2',mid:'#96cde3',high:'#e2f9ef',rim:'#f6fff5',center:'#486b72',glow:'rgba(116,217,233,.24)'},
    daisy:{base:'#a38e73',low:'#d8ccae',mid:'#f7e7c9',high:'#fff9e8',rim:'#ffffff',center:'#a0692b',glow:'rgba(255,242,180,.20)'}
  };
  function artwork(w,h,ox,oy,draw){
    const s=document.createElement('canvas');s.width=w;s.height=h;
    const x=s.getContext('2d');x.translate(ox,oy);draw(x);
    return {s,ox,oy};
  }
  function paint(ctx,asset){ctx.drawImage(asset.s,-asset.ox,-asset.oy);}
  function petalAsset(name,kind,len,width,variation=0){
    const key=[name,kind,len,width,variation].join(',');if(sprites[key])return sprites[key];
    const p=palettes[name];const a=artwork(280,280,140,140,(x)=>{
      const bend=(variation-1)*width*.12;
      x.beginPath();x.moveTo(0,7);
      if(kind==='rose'){
        x.bezierCurveTo(-width*.52,1,-width*.90,-len*.39,-width*.92,-len*.68);
        x.bezierCurveTo(-width*1.01,-len*.90,-width*.38+bend,-len*1.04,0,-len*.89);
        x.bezierCurveTo(width*.33+bend,-len*1.07,width*.99,-len*.91,width*.91,-len*.66);
        x.bezierCurveTo(width*.82,-len*.35,width*.46,-len*.04,0,7);
      }else if(kind==='lily'){
        x.bezierCurveTo(-width*.63,-len*.18,-width*1.08,-len*.49,-width*.55,-len*.73);
        x.bezierCurveTo(-width*.24,-len*.87,bend,-len*.96,bend,-len*1.04);
        x.bezierCurveTo(width*.60,-len*.89,width*.91,-len*.55,width*.57,-len*.30);
        x.quadraticCurveTo(width*.31,-len*.09,0,7);
      }else if(kind==='sun'){
        x.bezierCurveTo(-width*.73,-len*.29,-width*.87,-len*.67,-width*.22+bend,-len*.96);
        x.quadraticCurveTo(bend,-len*1.03,width*.22+bend,-len*.96);
        x.bezierCurveTo(width*.86,-len*.67,width*.66,-len*.30,0,7);
      }else if(kind==='tulip'){
        x.bezierCurveTo(-width*.8,-len*.12,-width*1.05,-len*.63,-width*.60,-len*.88);
        x.bezierCurveTo(-width*.19,-len*1.03,width*.51,-len*1.04,width*.73,-len*.78);
        x.bezierCurveTo(width*.99,-len*.43,width*.58,-len*.10,0,7);
      }else{
        x.bezierCurveTo(-width*.80,-len*.26,-width*.83,-len*.76,-width*.45,-len*.93);
        x.bezierCurveTo(-width*.12,-len*1.07,width*.42,-len*1.06,width*.63,-len*.91);
        x.bezierCurveTo(width*.83,-len*.67,width*.63,-len*.20,0,7);
      }
      x.closePath();
      const g=x.createLinearGradient(-width*.3,8,width*.2,-len);
      g.addColorStop(0,p.base);g.addColorStop(.21,p.low);g.addColorStop(.57,p.mid);g.addColorStop(.86,p.high);g.addColorStop(1,p.rim);
      x.shadowColor='#160e246b';x.shadowBlur=7;x.shadowOffsetY=3;x.fillStyle=g;x.fill();
      x.shadowBlur=0;x.shadowOffsetY=0;x.strokeStyle=p.rim+'90';x.lineWidth=.75;x.stroke();
      x.save();x.clip();
      const shade=x.createLinearGradient(-width,0,width,0);shade.addColorStop(0,'#361d3d46');shade.addColorStop(.28,'#ffffff09');shade.addColorStop(.53,'#fff9dc35');shade.addColorStop(.78,'#99446c15');shade.addColorStop(1,'#50334955');
      x.fillStyle=shade;x.fillRect(-width*1.25,-len*1.15,width*2.5,len*1.3);
      const r=seeded(len*123+width*67+variation*12);
      if(kind==='rose'||kind==='tulip'){
        x.beginPath();x.moveTo(-width*.83,-len*.68);x.bezierCurveTo(-width*.42,-len*.94,width*.24,-len*.79,width*.82,-len*.73);x.strokeStyle='#7e315c30';x.lineWidth=2.2;x.stroke();
        x.beginPath();x.moveTo(-width*.81,-len*.76);x.bezierCurveTo(-width*.4,-len*.94,width*.27,-len*.83,width*.82,-len*.76);x.strokeStyle=p.rim+'8a';x.lineWidth=1.3;x.stroke();
      }
      const veinCount=kind==='rose'?5:kind==='lily'?7:5;
      for(let j=0;j<veinCount;j++){
        let k=(j-(veinCount-1)/2)/(veinCount/2);
        x.beginPath();x.moveTo(k*3,0);x.bezierCurveTo(k*width*.24,-len*.29,k*width*.62,-len*.64,k*width*.38+bend,-len*(.84-Math.abs(k)*.07));
        x.strokeStyle=kind==='lily'?'#b95e7755':'#fff5db39';x.lineWidth=.85;x.stroke();
      }
      if(kind==='lily'){
        for(let i=0;i<26;i++){const yy=-len*(.22+r()*.38),xx=(r()-.5)*width*.9;circle(x,xx,yy,.65+r()*.9,'#a848675e');}
      }
      x.restore();
    });
    return sprites[key]=a;
  }
  function seededDisc(name,radius){
    const key=name+'disc'+radius;if(sprites[key])return sprites[key];
    const p=palettes[name];
    return sprites[key]=artwork(130,130,65,65,(x)=>{
      const g=x.createRadialGradient(-radius*.27,-radius*.26,2,0,0,radius);
      g.addColorStop(0,name==='sun'?'#a76a30':'#ffe8a5');g.addColorStop(.55,name==='sun'?'#6c361e':'#dd9c39');g.addColorStop(1,p.center);
      x.shadowColor='#24151d99';x.shadowBlur=8;circle(x,0,0,radius,g);x.shadowBlur=0;
      const r=seeded(782);
      for(let j=0;j<(name==='sun'?205:82);j++){
        const a=j*2.39996323,k=Math.sqrt(j/(name==='sun'?205:82))*radius*.91,xx=Math.cos(a)*k,yy=Math.sin(a)*k,sz=.6+r()*1.5;
        circle(x,xx+.7,yy+1,sz,'#442a2780');circle(x,xx,yy,sz*.77,j%4===0?'#ffe298':name==='sun'?'#c59350':'#f4ce74');
      }
      glow(x,-radius*.25,-radius*.25,radius*.9,'rgba(255,218,143,.21)');
    });
  }
  const ringSpecs={
    rose:[[8,110,60,.07],[7,87,51,.42],[6,64,39,.11],[5,42,26,.53],[4,25,16,.16]],
    sun:[[18,110,19,.06],[15,90,22,.19]],
    lily:[[3,117,33,.10],[3,108,38,Math.PI/3+.10]],
    daisy:[[12,97,13,.12],[10,78,14,.29]],
    hydrangea:[[4,28,12,0]],
    lavender:[[4,17,7,.07]]
  };
  const assets={};
  for(const [name,rings] of Object.entries(ringSpecs)){
    assets[name]=rings.map(([n,len,w,offset])=>({n,offset,petals:[0,1,2].map(v=>petalAsset(name,name,len,w,v))}));
  }
  for(const name of ['tulip','tulipGold'])assets[name]=[petalAsset(name,'tulip',116,43,0),petalAsset(name,'tulip',127,47,1),petalAsset(name,'tulip',101,41,2)];
  const roseHeart=[0,1,2].map(j=>petalAsset('rose','rose',18,12,j));
  const sunDisc=seededDisc('sun',39),daisyDisc=seededDisc('daisy',25);
  function openPetal(ctx,asset,angle,unfold,flap,stagger,wide=1){
    if(unfold<.005)return;
    ctx.save();ctx.rotate(angle+(1-unfold)*stagger+flap*.11);
    ctx.scale((.18+.82*unfold)*wide*(1+flap*.045),(.10+.90*unfold)*(1+flap*.085));
    ctx.globalAlpha*=smooth(unfold*2.8);paint(ctx,asset);ctx.restore();
  }
  function ring(ctx,name,ringIndex,phase,t,seed,preview,amount=1){
    const a=assets[name][ringIndex];
    for(let j=0;j<a.n;j++){
      const angle=j*TAU/a.n+a.offset;
      const open=preview?.83:smooth((phase-ringIndex*.17-(j%3)*.072)/1.25);
      const flutter=reduce?0:Math.sin(t*2.45+j*.71+seed*2+ringIndex*.6)*amount+Math.sin(t*4.3+j*.9)*amount*.33;
      openPetal(ctx,a.petals[j%3],angle,open,flutter,(j%2?1:-1)*.47,1);
    }
  }
  function drawFlower(name,phase,t,index,preview){
    const opened=preview?.83:smooth(phase/1.25);
    if(opened<=0)return;
    if(name==='rose'){
      for(let k=0;k<assets.rose.length;k++)ring(c,'rose',k,phase,t,index,preview,.65+k*.15);
      // Tight curled heart, not a daisy-like disc.
      c.save();c.rotate(-.5+Math.sin(t*.6+index)*.07);c.scale(.93,.87);
      for(let j=0;j<3;j++)openPetal(c,roseHeart[j],j*TAU/3,opened,0,.3);
      c.restore();
    }else if(name==='sun'||name==='daisy'){
      for(let k=0;k<assets[name].length;k++)ring(c,name,k,phase,t,index,preview,1);
      c.save();c.scale(opened,opened);paint(c,name==='sun'?sunDisc:daisyDisc);c.restore();
    }else if(name==='lily'){
      ring(c,'lily',0,phase,t,index,preview,1.5);ring(c,'lily',1,phase,t,index,preview,1.2);
      c.save();c.scale(opened,opened);
      for(let j=0;j<6;j++){
        c.save();c.rotate(j*TAU/6+.37+Math.sin(t*1.8+j)*.08);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(2,-16,5,-29);c.lineWidth=2.4;c.strokeStyle='#bdac65';c.stroke();
        c.translate(5,-29);c.rotate(.35);c.fillStyle='#a44b46';c.beginPath();c.ellipse(0,0,3,7,0,0,TAU);c.fill();
        c.fillStyle='#e99d58';c.beginPath();c.ellipse(-.8,-1,1.1,5,0,0,TAU);c.fill();c.restore();
      }circle(c,0,0,6,'#d7be83');circle(c,0,0,3,'#fff0be');c.restore();
    }else if(name==='tulip'||name==='tulipGold'){
      // The cup stays upright. Back petals open outward, front petals flex independently.
      const f=reduce?0:Math.sin(t*2.1+index)*.09;
      const o=preview?.85:smooth(phase/1.45);
      for(const [j,angle,wide] of [[0,-.51,1],[1,.1,1.12],[2,.49,1],[3,-.25,.88],[4,.27,.91]]){
        let unfold=preview?.9:smooth((phase-j*.13)/1.14);
        if(unfold<.01)continue;
        c.save();c.rotate(angle*o+f*(j%2?1:-1));
        c.scale((.32+.68*unfold)*wide,(.13+.87*unfold)*(1+Math.sin(t*1.8+j)*.035*(reduce?0:1)));
        paint(c,assets[name][j<3?(j%2):2]);c.restore();
      }
      c.beginPath();c.moveTo(-12,0);c.quadraticCurveTo(0,16,13,0);c.fillStyle='#4f8666';c.fill();
    }else if(name==='lavender'){
      c.save();const h=155*opened,wind=reduce?0:Math.sin(t*1.5+index)*13;
      c.beginPath();c.moveTo(0,2);c.quadraticCurveTo(wind*.28,-h*.55,wind,-h);c.strokeStyle='#a3b993';c.lineWidth=3.5;c.stroke();
      for(let j=0;j<11;j++){
        const f=(j+.5)/11,v=smooth((phase-f*.8)/.82);
        if(v<=0&&!preview)continue;
        const open=preview?.85:v;
        for(const side of [-1,1,0]){
          if(side===0&&j%2===0)continue;
          c.save();c.translate(wind*f*f+side*(11-6*f)*open,-h*f+side*2.8+Math.sin(j*2.3)*2.3);c.rotate(side*(.6+.38*f)+Math.sin(t*2.3+j+index)*.13*(reduce?0:1));c.scale(open*(1-.34*f)*(side===0?.76:1),open*(1-.34*f));
          for(let k=0;k<3;k++)openPetal(c,assets.lavender[0].petals[k],(k-1)*.70,1,Math.sin(t*2+j+k)*.50*(reduce?0:1),0);
          c.restore();
        }
      }
      c.save();c.translate(wind,-h);c.scale(.7*opened,.8*opened);paint(c,assets.lavender[0].petals[1]);c.restore();c.restore();
    }else if(name==='hydrangea'){
      const clusters=[[-32,-25],[-11,-52],[20,-48],[43,-17],[34,19],[7,39],[-27,28],[-50,5],[-7,-10],[13,8]];
      for(let j=0;j<clusters.length;j++){
        const [xx,yy]=clusters[j],v=preview?.87:smooth((phase-j*.095)/1.0);
        if(v<=0)continue;
        const flicker=reduce?0:Math.sin(t*2.4+j*.8+index);
        c.save();c.translate(xx*v+flicker*2,yy*v+Math.sin(t+j)*1.5*(reduce?0:1));c.rotate(j*.9+flicker*.10);c.scale(v*(.88+(j%3)*.08),v);
        for(let k=0;k<4;k++)openPetal(c,assets.hydrangea[0].petals[k%3],k*TAU/4,1,flicker*.65,0);
        circle(c,0,0,4,'#dce6b2');circle(c,0,0,2,'#fff8c3');c.restore();
      }
    }
  }
  // Florist-style arrangement, distinct heights and silhouettes.
  const blooms=[
    {x:-150,y:-440,root:-53,r:.94,p:'lavender',tilt:-.24,flat:1,d:.42},
    {x:153,y:-505,root:40,r:.80,p:'sun',tilt:.11,flat:.90,d:.65},
    {x:-185,y:-357,root:-76,r:.82,p:'lily',tilt:-.18,flat:.95,d:.85},
    {x:-12,y:-468,root:4,r:1.04,p:'rose',tilt:-.04,flat:.94,d:.53},
    {x:221,y:-259,root:66,r:.88,p:'tulip',tilt:.27,flat:1,d:1.13},
    {x:114,y:-302,root:35,r:1.04,p:'hydrangea',tilt:.20,flat:.94,d:1.28},
    {x:-224,y:-219,root:-78,r:.75,p:'tulipGold',tilt:-.26,flat:1,d:1.46},
    {x:-64,y:-205,root:-24,r:.78,p:'daisy',tilt:-.13,flat:.90,d:1.78}
  ];
  const grass=Array.from({length:78},()=>({x:(random()-.5)*830,h:35+random()*145,b:(random()-.5)*130,w:.7+random()*2,a:.19+random()*.48,front:random()>.55}));
  const sparkles=Array.from({length:68},()=>({x:random(),y:random(),phase:random()*TAU,r:.6+random()*1.9,s:.18+random()*.5,gold:random()>.22}));
  const fireflies=Array.from({length:42},()=>({x:(random()-.5)*630,y:-110-random()*500,rd:random()*TAU,r:.55+random()*1.9,s:.3+random()*.5}));
  const clicks=[];
  const drifting=Array.from({length:13},()=>({x:(random()-.5)*670,y:random(),r:2.4+random()*4.7,s:.037+random()*.026,p:random()*TAU,pink:random()>.65}));
  function resize(){
    W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,1.7);
    canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);canvas.style.width=W+'px';canvas.style.height=H+'px';
    const mobile=W<=760;
    cx=mobile?W/2:W*.71;
    base=mobile?H-13:H-12;
    // Fit the whole flower garden, even on very small phones.
    scale=mobile?Math.min(W/640,(H-(H<660?242:286))/718):Math.min(W*.59/700,H*.92/690,1.55);
    scale=Math.max(.25,scale);
    makeBackdrop();
  }
  function makeBackdrop(){
    backdrop=document.createElement('canvas');backdrop.width=canvas.width;backdrop.height=canvas.height;
    const x=backdrop.getContext('2d');x.scale(D,D);
    let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#071222');g.addColorStop(.48,'#0b2c36');g.addColorStop(.82,'#103b3b');g.addColorStop(1,'#061b24');x.fillStyle=g;x.fillRect(0,0,W,H);
    glow(x,W*.67,H*.46,Math.max(W*.55,H*.54),'rgba(49,114,102,.3)');
    glow(x,W*.88,H*.17,Math.max(W*.26,H*.3),'rgba(54,91,127,.23)');
    glow(x,cx,H*.77,Math.max(W*.23,H*.4),'rgba(175,135,65,.12)');
    // Wisps of moonlit mist, across rather than covering the subject.
    for(let i=0;i<5;i++){
      x.save();x.translate(W*(.13+i*.2),H*(.67+Math.sin(i)*.045));x.scale(1,.15);
      glow(x,0,0,Math.max(W*.33,130),'rgba(107,171,154,.095)');x.restore();
    }
    const r=seeded(179);const count=Math.min(480,Math.floor(W*H/2300));
    for(let j=0;j<count;j++){
      let xx=r()*W,yy=r()*H*.83;let z=.28+r()*.95,a=.12+r()*.61;
      circle(x,xx,yy,z,rgba(244,236,201,a));
      if(j%29===0)glow(x,xx,yy,5,'rgba(255,229,168,.22)');
    }
    const moonX=W*(W<=760?.83:.89),moonY=H*(W<=760?.43:.15),mr=Math.min(W,H)*.052;
    glow(x,moonX,moonY,mr*3.8,'rgba(253,219,154,.115)');
    x.save();x.translate(moonX,moonY);x.rotate(-.34);
    x.beginPath();x.arc(0,0,mr,-1.03,1.03,true);
    const tipX=mr*Math.cos(1.03),tipY=mr*Math.sin(1.03);
    x.bezierCurveTo(-mr*.49,mr*.57,-mr*.49,-mr*.57,tipX,-tipY);x.closePath();
    const mg=x.createLinearGradient(-mr,0,mr,0);mg.addColorStop(0,'#cfad79');mg.addColorStop(.7,'#ffe8b0');mg.addColorStop(1,'#fff4cd');
    x.fillStyle=mg;x.shadowColor='#ffe0a0';x.shadowBlur=12;x.fill();x.restore();
    // layered meadow silhouettes
    for(let k=0;k<3;k++){
      let y=H*(.76+k*.09);x.beginPath();x.moveTo(0,H);
      for(let j=0;j<=32;j++){let f=j/32;x.lineTo(f*W,y+Math.sin(f*9+k*1.5)*H*.025+Math.sin(f*18+k)*H*.018);}
      x.lineTo(W,H);x.closePath();x.fillStyle=['#103138','#092b30','#061e25'][k];x.fill();
    }
    // distant fine grass silhouettes
    for(let i=0;i<Math.floor(W/4);i++){
      let xx=r()*W,hh=8+r()*H*.095,yy=H+5,bend=(r()-.5)*28;
      x.beginPath();x.moveTo(xx,yy);x.quadraticCurveTo(xx+bend*.25,yy-hh*.52,xx+bend,yy-hh);x.strokeStyle=rgba(23,67,60,.16+r()*.2);x.lineWidth=.7+r()*1.1;x.stroke();
    }
  }
  function leaf(ctx,x,y,angle,len,w,alpha){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=alpha;
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-w*.48,-len*.22,-w*.7,-len*.64,0,-len);ctx.bezierCurveTo(w*.63,-len*.65,w*.65,-len*.22,0,0);
    const g=ctx.createLinearGradient(-w*.6,0,w*.6,-len*.55);g.addColorStop(0,'#093b3b');g.addColorStop(.36,'#247467');g.addColorStop(.54,'#63a57b');g.addColorStop(1,'#143e41');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#99d2a34f';ctx.lineWidth=.7;ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(3,-len*.5,0,-len*.97);ctx.strokeStyle='#b9d6a873';ctx.lineWidth=.9;ctx.stroke();
    ctx.lineWidth=.55;ctx.strokeStyle='#c8e6b739';for(let i=1;i<=4;i++){let yy=-len*i/6,xx=w*.48*Math.sin(i*Math.PI/6);ctx.beginPath();ctx.moveTo(1,yy+5);ctx.quadraticCurveTo(xx*.5,yy,xx,yy-len*.12);ctx.moveTo(1,yy+5);ctx.quadraticCurveTo(-xx*.5,yy,-xx,yy-len*.12);ctx.stroke();}
    ctx.restore();
  }
  function stemPoint(b,t,x,y){const r=b.root;return {x:r+(x-r)*t*t + Math.sin(Math.PI*t)*b.x*.13,y:y*t};}
  function drawPlant(b,t,elapsed,index,preview){
    const phase=elapsed-b.d, grow=preview?.94:ease(phase/1.55);
    const opening=preview?1.2:phase-.66;
    if(grow<=.001)return;
    // Bend from the roots. Each blossom has a different natural frequency, plus
    // a common breeze. Large movement is intentional and visibly continuous.
    const height=Math.abs(b.y)/520;
    const gustAge=now-gustAt-index*.035;
    const impulse=gustAge>0?gustDirection*63*Math.sin(gustAge*4.2)*Math.exp(-gustAge*.80):0;
    const common=Math.sin(t*1.55)*24+Math.sin(t*.69+.3)*12;
    const own=Math.sin(t*(1.75+(index%3)*.14)+index*.91)*17;
    const sway=reduce?0:(common+own+impulse+pointerWind)*(.65+height*.46);
    const nod=reduce?0:Math.sin(t*1.7+index*.82)*8+Math.sin(t*2.8+index)*2.5;
    const narrow=W<=760&&!preview;
    const margin=({rose:124,sun:122,lily:126,tulip:100,tulipGold:100,lavender:67,hydrangea:85,daisy:105}[b.p]||100)*b.r;
    const bounds=preview?Infinity:(W-cx-4)/scale-margin;
    const lo=preview?-Infinity:-(cx-4)/scale+margin;
    const x=clamp(b.x*(narrow?.90:1)+sway,lo,bounds),y=b.y*(narrow?1.10:1)+nod;
    const q=stemPoint(b,grow,x,y);
    c.save();
    const sg=c.createLinearGradient(b.root-9,0,b.root+14,y);sg.addColorStop(0,'#194842');sg.addColorStop(.5,'#68a67b');sg.addColorStop(1,'#b4c896');
    c.beginPath();c.moveTo(b.root,8);
    for(let i=1;i<=28;i++){const v=stemPoint(b,grow*i/28,x,y);c.lineTo(v.x,v.y);}
    c.lineCap='round';c.strokeStyle='#021b22bb';c.lineWidth=9*b.r;c.stroke();c.strokeStyle=sg;c.lineWidth=(b.p==='lavender'?4:5.8)*b.r;c.stroke();c.strokeStyle='#b2d9b64d';c.lineWidth=1.1;c.stroke();
    const isThin=b.p==='lavender', isTulip=b.p==='tulip'||b.p==='tulipGold';
    for(let j=0;j<(isTulip?3:4);j++){
      const k=.21+j*.16;if(k>grow)continue;
      const v=stemPoint(b,k,x,y),side=(j+index)%2===0?-1:1;
      const gate=preview?.85:ease((phase-k*1.22-.08)/.78);
      const flap=reduce?0:Math.sin(t*2.9+j*.65+index*.73)*.18+Math.sin(t*4.1+j)*.045;
      const len=(isThin?75:isTulip?120:103)-j*10;
      const wide=(isThin?13:isTulip?32:37)-j*2;
      if(gate>0)leaf(c,v.x,v.y,side*(isTulip?.58+j*.12:.93+j*.07)+sway*.004+flap,len*b.r*gate,wide*b.r*gate,.95);
    }
    if(opening>0){
      glow(c,q.x,q.y,122*b.r*(.88+musicGlow*.23),palettes[b.p].glow);
      c.translate(q.x,q.y);
      const headTilt=reduce?0:sway*.0047+Math.sin(t*1.75+index*.8)*.105;
      // Perspective change simulates a flower tilting toward/away from the light.
      const turn=reduce?0:Math.sin(t*1.65+index*.83);
      c.rotate(b.tilt+headTilt);
      c.scale(b.r*(1+turn*.075), b.r*b.flat*(1-turn*.105));
      drawFlower(b.p,opening,t,index,preview);
    }else if(grow>.50){
      c.save();c.translate(q.x,q.y);c.rotate(b.tilt+sway*.003);
      leaf(c,0,3,-.31,25,20,1);leaf(c,0,3,.31,25,20,1);c.restore();
    }
    c.restore();
  }
  function drawGrass(t,elapsed,front,preview){
    for(let i=0;i<grass.length;i++){
      const g=grass[i];if(g.front!==front)continue;
      let f=preview?.72:ease((elapsed-.2-(i%8)*.12)/1.9);if(f<=0)continue;
      let h=g.h*f,b=g.b+(reduce?0:Math.sin(t*1.55+i*.17)*23+Math.sin(t*2.5+i)*12);
      c.beginPath();c.moveTo(g.x,15);c.quadraticCurveTo(g.x+b*.33,-h*.53,g.x+b,-h);
      c.strokeStyle=rgba(front?84:52,front?139:108,front?102:95,g.a*(front?.84:.7));c.lineWidth=g.w;c.stroke();
      if(i%9===0&&f>.7){
        circle(c,g.x+b,-h,1.55,'#fbd694');glow(c,g.x+b,-h,8,'rgba(255,198,96,.28)');
      }
    }
  }
  function star(x,y,r,a,color='#ffe8a9'){
    c.save();c.globalAlpha=a;c.fillStyle=color;c.beginPath();c.moveTo(x,y-r*2.5);c.quadraticCurveTo(x+r*.24,y-r*.26,x+r*1.6,y);c.quadraticCurveTo(x+r*.24,y+r*.22,x,y+r*2.5);c.quadraticCurveTo(x-r*.24,y+r*.22,x-r*1.6,y);c.quadraticCurveTo(x-r*.24,y-r*.24,x,y-r*2.5);c.fill();c.restore();
  }
  function butterfly(x,y,size,t,phase){
    c.save();c.translate(x,y);c.rotate(Math.sin(t*1.1+phase)*.35);c.scale(size,size);
    let flap=.23+Math.abs(Math.sin(t*5+phase))*.77;
    glow(c,0,0,22,'rgba(255,193,107,.16)');
    const g=c.createLinearGradient(0,-13,0,10);g.addColorStop(0,'#fff2c5');g.addColorStop(.54,'#edb26d');g.addColorStop(1,'#b66d55');
    for(const side of [-1,1]){
      c.save();c.scale(side*flap,1);c.beginPath();c.moveTo(0,2);c.bezierCurveTo(5,-19,25,-22,18,-4);c.bezierCurveTo(15,2,9,2,0,2);c.bezierCurveTo(14,0,15,15,7,11);c.quadraticCurveTo(0,7,0,2);c.fillStyle=g;c.fill();c.strokeStyle='#f8e6b8a0';c.lineWidth=.7;c.stroke();c.restore();
    }
    c.strokeStyle='#5c3d31';c.lineWidth=1.8;c.beginPath();c.moveTo(0,-4);c.lineTo(0,7);c.stroke();
    c.restore();
  }
  function draw(frame){
    now=frame*.001;const delta=Math.min(.08,last?now-last:.016);last=now;
    const elapsed=startAt===null?0:Math.max(0,now-startAt);
    const preview=stage==='welcome';const motion=reduce?0:(preview?now:elapsed);pointerWind*=Math.pow(.11,delta);
    const env=window.MUSIC_ENVELOPE||[];
    const source=audio.paused?0:(env[Math.floor(audio.currentTime*8)%env.length]||0)/100;
    musicGlow=mix(musicGlow,source,.11);
    c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);c.drawImage(backdrop,0,0,W,H);
    // Atmosphere: twinkling stars and firefly trails.
    for(let i=0;i<sparkles.length;i++){
      let p=sparkles[i],x=p.x*W+Math.sin(motion*p.s+p.phase)*12,y=p.y*H*.93;
      let a=.18+.48*(.5+.5*Math.sin(motion*p.s*3+p.phase));
      if(i%11===0){star(x,y,p.r,a);glow(c,x,y,7*p.r,'rgba(255,223,150,.11)');}else circle(c,x,y,p.r*.6,rgba(p.gold?255:160,p.gold?226:226,p.gold?160:220,a));
    }
    if(!preview&&!reduce){const time=elapsed%17;if(time>8&&time<9.2){let u=(time-8)/1.2,x=W*(.86-u*.24),y=H*(.08+u*.16);let grad=c.createLinearGradient(x,y,x+W*.1,y-H*.075);grad.addColorStop(0,'rgba(255,240,192,.85)');grad.addColorStop(1,'rgba(255,240,192,0)');c.strokeStyle=grad;c.lineWidth=1.3;c.beginPath();c.moveTo(x,y);c.lineTo(x+W*.1,y-H*.075);c.stroke();star(x,y,2,.8);}}
    c.save();
    let pos=preview?W/2:cx,sz=preview?Math.min(W/740,H/970)*.9:scale;
    // Fade in the garden while its plants grow, rather than moving the page.
    if(preview){c.globalAlpha=.36;c.translate(pos,H+85);c.scale(sz,sz);}
    else{c.translate(pos,base);c.scale(sz,sz);}
    let phase=reduce?20:elapsed;
    drawGrass(motion,phase,false,preview);
    for(let i=0;i<blooms.length;i++)drawPlant(blooms[i],motion,phase,i,preview);
    drawGrass(motion,phase,true,preview);
    if(!preview){
      const gate=ease((phase-1.5)/2.0);
      for(let i=0;i<fireflies.length;i++){
        let p=fireflies[i],x=p.x+Math.sin(motion*p.s+p.rd)*33,y=p.y+Math.cos(motion*p.s*.75+p.rd)*26;
        let a=gate*(.1+.7*(.5+.5*Math.sin(motion*1.4+p.rd)))*(1+musicGlow*.18);
        glow(c,x,y,9+p.r*2,rgba(255,204,102,a*.28));circle(c,x,y,p.r,rgba(255,233,159,a));if(i%13===0)star(x,y,p.r*1.3,a);
      }
      // A brief luminous spiral around the stems as the final petals open.
      if(!reduce&&phase>.9&&phase<5.2){
        for(let j=0;j<46;j++){
          const u=clamp((phase-.9-j*.038)/2.5);
          if(u<=0||u>=1)continue;
          const a=u*TAU*1.65+j*.18,rad=35+200*Math.sin(u*Math.PI*.82);
          const xx=Math.cos(a)*rad, yy=-u*575+Math.sin(a)*19;
          const intensity=Math.sin(u*Math.PI)*.63;
          glow(c,xx,yy,9,rgba(255,203,111,intensity*.25));star(xx,yy,1.7,intensity);
        }
      }
      if(phase>3&&!reduce){
        for(const p of drifting){
          const frac=(p.y+elapsed*p.s)%1,px=p.x+Math.sin(motion*.6+p.p)*27,py=-650+frac*720;
          c.save();c.translate(px,py);c.rotate(motion*.7+p.p);c.scale(1,.48+.52*Math.abs(Math.sin(motion*.9+p.p)));
          c.globalAlpha=Math.sin(frac*Math.PI)*.68*ease((phase-3)/3);
          const pg=c.createLinearGradient(-p.r,0,p.r,0);pg.addColorStop(0,p.pink?'#d08f89':'#b57d43');pg.addColorStop(1,p.pink?'#ffc5ab':'#ffe1a2');
          c.beginPath();c.moveTo(0,-p.r*1.5);c.bezierCurveTo(p.r*1.6,-p.r,p.r*1.3,p.r,0,p.r*1.5);c.bezierCurveTo(-p.r,p.r,-p.r*1.4,-p.r,0,-p.r*1.5);c.fillStyle=pg;c.fill();c.restore();
        }
        c.save();c.globalAlpha=ease((phase-3)/2);
        butterfly(-215+Math.sin(motion*.53)*41,-445+Math.cos(motion*.7)*40,.65,motion,.3);
        butterfly(205+Math.cos(motion*.49)*53,-535+Math.sin(motion*.63)*32,.78,motion,2);
        c.restore();
      }
    }
    c.restore();
    for(let i=clicks.length-1;i>=0;i--){
      const p=clicks[i];p.life-=delta;if(p.life<=0){clicks.splice(i,1);continue;}p.x+=p.vx*delta;p.y+=p.vy*delta;p.vy+=17*delta;let a=clamp(p.life/p.total);
      glow(c,p.x,p.y,p.r*6,rgba(255,215,142,a*.27));star(p.x,p.y,p.r,a);
    }
    raf=requestAnimationFrame(draw);
  }
  function burst(x,y){
    if(stage==='welcome'||reduce)return;
    gustAt=now;gustDirection=x<cx?1:-1;
    for(let i=0;i<22;i++){let ang=random()*TAU,v=20+random()*86,life=.65+random()*1.2;clicks.push({x,y,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v-28,r:1+random()*1.8,life,total:life});}
    if(clicks.length>180)clicks.splice(0,clicks.length-180);
  }
  window.Garden={
    begin(){stage='reveal';startAt=performance.now()*.001;},
    restart(){startAt=performance.now()*.001;clicks.length=0;gustAt=-99;},
    get motionEnabled(){return !reduce;},
    setMotion(enabled){reduce=!enabled;if(enabled)startAt=performance.now()*.001-6;},
    breeze(x,y){if(stage==='reveal'&&!reduce&&y>H*.23&&Math.abs(x-cx)<scale*370){pointerWind=clamp((x-cx)/Math.max(1,scale)*.12,-24,24);}},
    burst
  };
  resize();window.addEventListener('resize',resize,{passive:true});raf=requestAnimationFrame(draw);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);}else{last=0;raf=requestAnimationFrame(draw);}});
})();
