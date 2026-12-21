import {island} from './physics.mjs';
import * as T from './vendor/three.module.min.js';

export function summerSky(scene,software){
  if(software)return;
  const dome=new T.Mesh(new T.SphereGeometry(113,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float sun=max(0.,dot(d,normalize(vec3(-.6,.45,-1.))));
        vec3 sky=mix(vec3(.77,.98,1.),vec3(.07,.63,.98),smoothstep(-.04,.35,d.y));
        sky=mix(sky,vec3(.035,.29,.85),smoothstep(.24,.87,d.y));
        sky+=pow(sun,26.)*vec3(.4,.28,.07);
        gl_FragColor=vec4(mix(sky,vec3(1.,.99,.82),smoothstep(.995,.996,sun)),1.);
      }`
  }));
  dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
}

// A single water surface, with animated refracted light in WebGL and
// the same turquoise pattern baked into a small texture for the CPU path.
export function poolMaterial(software){
  const c=document.createElement('canvas');
  c.width=512;c.height=288;
  const ctx=c.getContext('2d');
  const fill=ctx.createLinearGradient(0,0,64,288);
  fill.addColorStop(0,'#139bcb');fill.addColorStop(.47,'#16c7df');fill.addColorStop(1,'#4de4e3');
  ctx.fillStyle=fill;ctx.fillRect(0,0,512,288);
  for(let i=0;i<512;i+=18){
    ctx.fillStyle='rgba(21,89,158,.13)';
    ctx.fillRect(i,0,1,288);ctx.fillRect(0,i,512,1);
  }
  let seed=317;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const sites=[];
  for(let y=-1;y<13;y++)for(let x=-1;x<21;x++)
    sites.push([27*x+random()*18,27*y+random()*18]);
  const pixels=ctx.getImageData(0,0,512,288);
  for(let y=0;y<288;y++)for(let x=0;x<512;x++){
    const u=x+Math.sin(y*.08+x*.03)*4,v=y+Math.sin(x*.12+y*.055)*3;
    let a=1e4,b=1e4;
    const k=(Math.floor(y/27))*22+Math.floor(x/27);
    for(let j=k;j<=k+44;j+=22)for(let m=j;m<j+3;m++){
      const pt=sites[m];
      const d=(u-pt[0])**2+(v-pt[1])**2;
      if(d<a){b=a;a=d}else if(d<b)b=d;
    }
    const glimmer=Math.max(0,1-(Math.sqrt(b)-Math.sqrt(a))*.42);
    const f=glimmer*glimmer*(.16+.14*Math.sin(x*.092+y*.065))+.065*Math.sin(x*.025+y*.04);
    const d=Math.min(x,511-x,y,287-y);
    const fDeep=Math.min(1,d/86);
    const idx=(y*512+x)*4;
    pixels.data[idx]*=1-.68*fDeep;
    pixels.data[idx+1]*=1-.48*fDeep;
    pixels.data[idx+2]*=1-.11*fDeep;
    for(let m=0;m<3;m++)pixels.data[idx+m]+=(255-pixels.data[idx+m])*f;
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  const time={value:0};
  material.userData.time=time;
  if(!software)material.onBeforeCompile=shader=>{
    shader.uniforms.tick=time;
    shader.fragmentShader='uniform float tick;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      p+=vec2(.004*cos(p.y*36.+tick*1.6),.007*sin(p.x*47.+tick*1.35));
      vec3 water=texture2D(map,p).rgb;
      float line=sin(p.x*33.+p.y*51.+tick*2.)+sin(p.y*98.-p.x*22.+tick*1.7);
      diffuseColor.rgb=water+vec3(.25,.35,.37)*smoothstep(1.86,1.99,line);
    `);
  };
  return material;
}

export function drawMap(canvas,player,angle,yaw,targets,gates){
  const c=canvas.getContext('2d');
  const p=player.position;
  c.resetTransform();c.clearRect(0,0,280,280);
  c.save();
  c.translate(140,140);c.scale(3.48,3.48);
  c.rotate(yaw);
  c.translate(-p.x,-p.z);
  c.fillStyle='#f3dfa9';c.fillRect(-island.x-1,-island.z-1,2*island.x+2,2*island.z+2);
  c.fillStyle='#dd716b';for(const z of [-11,-4,3,10])c.fillRect(-36,z-2,4,4);
  c.fillStyle='#18acb3';c.fillRect(30.5,18,3,4);
  c.fillStyle='#d48e55';c.fillRect(-4,island.z,8,island.pier-island.z+1);
  c.fillStyle='#fff1d2';c.fillRect(-17,-12.5,34,25);
  c.fillStyle='#2ebaca';c.fillRect(-7,-5,14,8);
  c.fillStyle='#146ab4';c.fillRect(-5.5,-3.5,11,5);
  c.fillStyle='#ec8568';c.fillRect(-3.6,-11.5,7.2,2.7);
  c.strokeStyle='#fff';c.lineWidth=.42;c.strokeRect(-27,-8,10,16);
  for(const o of targets){
    if(o.done&&!(o.angry>0))continue;
    const {x,z}=o.g.position;
    c.fillStyle=o.angry>0?'#ff3143':o.type==='person'?'#5356ac':'#0a5964';
    c.beginPath();c.arc(x,z,o.angry>0?1.18:.74,0,Math.PI*2);c.fill();
  }
  for(const {g,center} of gates)if(g.visible){
    c.fillStyle='#ffae00';c.strokeStyle='#99651b';c.lineWidth=.24;
    c.beginPath();c.arc(center.x,center.z,.93,0,Math.PI*2);c.fill();c.stroke();
  }
  c.restore();
  c.save();c.translate(140,140);c.rotate(Math.PI+yaw-angle);
  c.fillStyle='#ff4f49';c.strokeStyle='#fff';c.lineWidth=4;c.lineJoin='round';
  c.beginPath();c.moveTo(0,-18);c.lineTo(14,14);c.lineTo(0,9);c.lineTo(-14,14);c.closePath();
  c.stroke();c.fill();c.restore();
}
