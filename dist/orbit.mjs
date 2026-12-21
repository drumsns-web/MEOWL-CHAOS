import * as T from './vendor/three.module.min.js';
import {smooth,clamp,mix,random,MAX_ALT} from './valley.mjs';

// The tangent to a globe of radius R is R/(R+y) of the way from nadir
// to the horizon in sine space. Altitudes here and in flight are metres.
const earthRadius=6371000;
// Keep the background behind the complete horizon model, including its wings.
export const skyDepth=300;
export const noonSun=new T.Vector3(.84,.37,-.33).normalize();
export const settingSun=new T.Vector3(-.61,.1,-1).normalize();
export const moonDirection=new T.Vector3(.34,.31,-1).normalize();
// Early night in the valley. Keep this world ray when the pilot climbs:
// only the tangent to Earth changes, never the direction of incoming light.
const depression=6*Math.PI/180;
const nightSun=new T.Vector3(-moonDirection.x,0,-moonDirection.z).normalize()
  .multiplyScalar(Math.cos(depression)).setY(-Math.sin(depression));
const suns=[noonSun,settingSun,nightSun];
export function sunDirection(mode){return suns[mode]??noonSun}
// Match the game's illustrated solar disc (midpoint of the soft edge).
const solarRadius=Math.acos(.9978);
// One mirrored quadrant, shared by the valley, the orbital sky and CPU.
// RGB contains the light to add, alpha the part of the sky hidden by the disc.
const sunSpan=6*Math.sin(solarRadius),sunSize=256;
export const solarPixels=new Uint8ClampedArray(sunSize*sunSize*4);
for(let j=0;j<sunSize;j++)for(let i=0;i<sunSize;i++){
  const x=(i+.5)*6/sunSize,y=(j+.5)*6/sunSize,r=Math.hypot(x,y);
  if(r>=6)continue;
  const d=1-Math.sqrt(1-(r*sunSpan/6)**2);
  const disk=1-smooth((d-.002)/.0004);
  const edge=Math.max(0,r-1),fade=1-smooth(edge/5);
  const rim=.86/(1+7*edge+19*edge*edge);
  const halo=.39/(1+.96*edge+.28*edge*edge);
  const rays=.26/(1+190*y*y)+.13/(1+115*x*x)+.1/(1+60*(x-y)**2);
  const beam=rays/(1+.82*edge*edge);
  const k=4*(j*sunSize+i),glare=fade*(1-disk);
  solarPixels[k]=255*(disk+glare*(rim+halo+beam));
  solarPixels[k+1]=255*(disk+glare*(.91*rim+.70*halo+.91*beam));
  solarPixels[k+2]=255*(disk+glare*(.71*rim+.34*halo+.74*beam));
  solarPixels[k+3]=255*disk;
}
export const solarTexture=texture({n:sunSize,rgba:new Uint8Array(solarPixels.buffer)},false);
export const solarShader=`
  uniform sampler2D sunMap;
  vec4 solarDisc(vec3 d,vec3 sun,float exposure){
    float a=dot(d,sun);
    if(a<.91||exposure<=0.)return vec4(0.);
    vec2 uv=abs(vec2(d.x*sun.z-d.z*sun.x,d.y-a*sun.y))/(${sunSpan}*length(sun.xz));
    vec4 light=texture2D(sunMap,uv);
    light.rgb*=mix(exposure,1.,light.a);
    return light;
  }`;
// Project into the same fixed solar frame as the shader, even during rolls.
export function solarPixel(alignment,up,sun){
  const v=(up-alignment*sun.y)/Math.sqrt(1-sun.y*sun.y);
  const u=Math.sqrt(Math.max(0,1-alignment*alignment-v*v));
  return 4*(solarIndex(u)+solarIndex(v)*sunSize);
}
function solarIndex(t){return Math.min(sunSize-1,Math.floor(Math.abs(t)*sunSize/sunSpan))}
export function solarExposure(sun,dip){
  const u=clamp((Math.asin(sun.y)+dip)/solarRadius,-1,1);
  return (Math.acos(-u)+u*Math.sqrt(1-u*u))/Math.PI;
}
const east=new T.Vector3(-moonDirection.z,0,moonDirection.x).normalize();
const north=east.clone().cross(moonDirection);
export const moonRadius=.047;
const sight=new T.Vector3(),inverse=new T.Quaternion();
export function bearing(camera,ray){
  const v=sight.copy(ray).normalize().applyQuaternion(inverse.copy(camera.quaternion).invert());
  if(v.z<-.995)return '◎';
  // The target behind us needs a turn, even if it's high in the sky.
  const azimuth=Math.atan2(v.x,-v.z),elevation=Math.asin(clamp(v.y,-1,1));
  return '→↗↑↖←↙↓↘'[Math.round(Math.atan2(elevation,azimuth)*4/Math.PI)&7];
}

// A small relief map, sampled in a fixed celestial frame in both renderers.
// Its last channel is the visible surface normal towards the observer.
function moonRelief(){
  const n=128,rgba=new Uint8Array(n*n*4),noise=noiseField();
  const seas=[[-.38,.31,.38],[.25,.17,.235],[.49,-.06,.21],[-.65,-.05,.21],[-.17,-.37,.17],[.71,.34,.12]];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(2*i+1)/n-1,y=(2*j+1)/n-1,k=(j*n+i)*4;
    const grain=noise(57*x,57*y),edge=.18*noise(9*x,9*y)+.08*grain;
    let mare=0;
    for(const [cx,cy,r] of seas)mare=Math.max(mare,smooth((r+edge-.13-Math.hypot(x-cx,y-cy))/.068));
    const rock=208+24*noise(x*8,y*8)+grain*20-mare*48;
    rgba[k]=rock;rgba[k+1]=rock+3;rgba[k+2]=Math.min(255,rock+14+mare*13);
    rgba[k+3]=255*Math.sqrt(Math.max(0,1-x*x-y*y));
  }
  return {n,rgba};
}
const moonMap=moonRelief();
export function moonLighting(ray){
  // Local normal faces the observer at the centre of the lunar disc.
  return new T.Vector3(ray.dot(east),ray.dot(north),-ray.dot(moonDirection));
}
const phases=suns.map(moonLighting);
export function skyView(y){
  const dip=Math.acos(earthRadius/(earthRadius+clamp(y,0,MAX_ALT)));
  const high=smooth((Math.log(Math.max(1,y))-Math.log(450))/Math.log(120));
  return {dip,high,fade:smooth((y-310)/460),night:smooth((y-6500)/47000)};
}

function canvas(n){
  const c=document.createElement('canvas');
  c.width=c.height=n;
  return c.getContext('2d',{willReadFrequently:true});
}

// Concentrate the texture budget near the point under the player. The
// compression is only for UVs and never changes the shape of the horizon.
const centreScale=.022,edgeScale=.91;
const mapScale=(x,y)=>1/(centreScale+edgeScale*Math.sqrt(x*x+y*y));

// Regional map off the Pacific coast of Honshu. Subdivide long shores
// before projecting so a bay stays in place through the radial UV warp.
function coastline(n){
  const c=canvas(n),rad=Math.PI/180,lat=34.35*rad;
  c.translate(n/2,n/2);c.scale(n/2,n/2);
  c.fillStyle='#fff';
  function island(...points){
    c.beginPath();
    for(let i=0;i<points.length;i+=2){
      const j=(i+2)%points.length;
      const steps=Math.ceil(8*Math.hypot(points[j]-points[i],points[j+1]-points[i+1]));
      for(let s=0;s<steps;s++){
        const l=(mix(points[i],points[j],s/steps)-140.35)*rad,b=mix(points[i+1],points[j+1],s/steps)*rad;
        const x=Math.cos(b)*Math.sin(l),y=Math.cos(lat)*Math.sin(b)-Math.sin(lat)*Math.cos(b)*Math.cos(l);
        const k=mapScale(x,y);
        c.lineTo(x*k,-y*k);
      }
    }
    c.closePath();c.fill();
  }
  // East Asian coast, peninsulas, the Sea of Okhotsk and Kamchatka
  island(60,77,99,77,113,73,140,72,154,71,163,68,180,69,190,66,180,64,173,60,164,60,163,56,161,54,157,51,156,57,160,61,154,59,146,60,140,57,137,54,141,53,140,48,136,44,131,42,128,40,130,37,129,35,126,34,126,37,124,39,122,40,121,38,118,39,118,37,123,37,120,35,122,31,120,30,122,29,119,25,117,23,113,22,110,21,108,22,106,20,109,15,109,12,105,9,105,11,101,13,100,8,104,2,102,1,97,10,96,16,91,21,87,21,81,16,78,8,74,13,69,22,63,24,55,33,55,55);
  island(142,54,144,53,143,49,143,46,141.8,47,142,50);
  // Hokkaido, Honshu, Shikoku, Kyushu
  island(141.6,45.6,144.3,44,145.7,44.3,145.3,43.4,143.3,42.6,143.2,42,141.7,42.6,140.3,41.45,139.9,42.3,141.4,43.4);
  island(140,41.3,141.5,41.3,142.1,39.3,141,38.1,140.9,36.6,140.55,36.16,140.86,35.72,
    140.51,35.56,140.36,35.26,140.4,35.1,140.04,34.92,139.76,34.89,139.83,35.13,
    139.91,35.34,140.09,35.56,139.94,35.68,139.77,35.61,139.65,35.43,139.73,35.28,
    139.61,35.14,139.52,35.31,139.21,35.31,139.12,35.14,139.15,34.86,138.85,34.6,
    138.74,34.94,138.89,35.09,138.65,35.14,138.46,34.97,138.2,34.59,137.58,34.67,
    137.03,34.58,137.25,34.75,136.9,34.88,136.85,35.05,136.55,34.63,136.9,34.34,
    136,33.55,135.2,33.5,134.8,34.7,132,34.2,130.75,34,131.5,34.85,133.3,35.55,135,35.6,
    136,35.65,137.2,37.45,137.3,36.9,139.7,38.1,139.7,40.2);
  island(139.36,34.79,139.44,34.72,139.43,34.68,139.38,34.68,139.34,34.75);
  island(139.25,34.44,139.31,34.42,139.28,34.32,139.24,34.38);
  island(139.47,34.13,139.55,34.1,139.54,34.04,139.46,34.06);
  island(139.72,33.16,139.82,33.1,139.83,33.06,139.77,33.08);
  island(138.25,38.3,138.53,38.08,138.44,37.83,138.24,37.99);
  island(132,33.4,133.6,34.32,134.8,34.15,134,33.25,133.5,33.5,132.7,32.75);
  island(129.4,33.3,130.9,34,132,33.35,131.55,31.6,130.6,31,130.3,32.1,129.6,32.7);
  island(122,25.3,121.4,22.5,120.6,21.9,120.1,23.6,121,25.2);
  island(110,20.2,111,19,109,18,108.6,19.5);
  // Philippines, Indonesia and Oceania
  island(120.3,18.6,122.3,18.2,121.6,15.4,124.4,13,123.2,12.9,120.4,14.4);
  island(123.3,9,126.3,9.7,126.5,6,124.2,5.5,123.8,7.6,122,7);
  island(124,12.8,125.5,12.5,124.9,10,123.4,10.8);
  island(109,1,114,3,117,7,119,5,117,1,116,-4,110,-3);
  island(96,6,102,2,106,-6,102,-4);
  island(106,-6,115,-7.5,113,-8.5,106,-7.6);
  island(119,-5,119,1,124.7,1.6,121,0,123,-4,121,-3,120,-5);
  island(131,-1,134,0,136,-2.8,141,-1.8,147,-5,151,-10,146,-8,144,-7,141,-9,137,-5,134,-4);
  island(113,-22,119,-19,123,-17,126,-14,129,-15,132,-11,137,-12,136,-15,141,-17,142,-10,145,-15,146,-19,150,-22,154,-28,151,-34,149,-38,143,-38,138,-35,133,-32,127,-32,124,-34,116,-35,113,-29);
  island(166,-46,174,-40,171,-45);
  island(174,-34,178,-38,175,-42);
  return c.getImageData(0,0,n,n).data;
}

function noiseField(){
  const rand=random(12519),table=Float32Array.from({length:65536},rand);
  return (x,y)=>{
    const ix=Math.floor(x),iy=Math.floor(y),l=ix&255,r=(ix+1)&255,u=(iy&255)<<8,v=((iy+1)&255)<<8;
    const a=x-ix,b=y-iy,wx=a*a*(3-2*a),wy=b*b*(3-2*b);
    return mix(mix(table[u+l],table[u+r],wx),mix(table[v+l],table[v+r],wx),wy);
  };
}

// Bake the coastal shelves, foothills, broken cloud bands and a spiral
// storm a few rows at a time during ascent. No downloads or per-frame noise.
function atlas(n){
  const land=coastline(n),noise=noiseField(),rgba=new Uint8Array(n*n*4);
  const shore=(x,y)=>land[4*(y*n+x)+3]/255;
  let row=0;
  return {rgba,n,step(rows){
    const stop=Math.min(n,row+rows);
    for(;row<stop;row++){
      const y=row/n*2-1;
      for(let i=0;i<n;i++){
        const x=i/n*2-1,k=(row*n+i)*4;
        if(x*x+y*y>1.03)continue;
        const a=noise(x*9,y*9)-.5,b=noise(x*13+3,y*13+17)-.5;
        const h=noise(x*47,y*47)-.5,f=noise(x*155,y*155)-.5,g=noise(x*442,y*442)-.5;
        const j=clamp(Math.round(i+n*(.005*h+.003*f+.0015*g)),12,n-13);
        const l=clamp(Math.round(row+n*(.005*b+.003*g+.002*f)),12,n-13);
        const inland=shore(j,l),shelf=(shore(j-7,l)+shore(j+7,l)+shore(j,l+7)+shore(j,l-7))*.25;
        const grain=.65*h+.42*f+.26*g;
        const coast=smooth(shelf*2+grain*.25);
        let r=12+15*a+14*grain+8*coast,green=107+37*a+20*b+28*grain+97*coast,blue=183+33*a+22*grain+33*coast;
        if(inland>.01){
          const sun=.45*a+.32*b+.85*grain;
          const ridge=smooth((sun-.14)*3.4+Math.max(0,-y-.37)*3.3);
          const sand=(1-shelf)**3;
          r=mix(r,91+96*sun+63*ridge+84*sand,inland);
          green=mix(green,169+59*sun+4*ridge+52*sand,inland);
          blue=mix(blue,111+50*sun+62*ridge+38*sand,inland);
        }
        const dx=x-.54,dy=y-.26,dist=Math.sqrt(dx*dx+dy*dy);
        const turn=3.6*smooth(1-dist/.185),co=Math.cos(turn),si=Math.sin(turn);
        const u=dx*co-dy*si,v=dx*si+dy*co;
        const bend=v+.074*Math.sin(7*u+5*v)+.032*a+.023*h+.009*f;
        let vapour=.40*noise(u*7,bend*13)+.28*noise(u*21,bend*47)+.18*noise(u*54,v*95)+.14*noise(x*260,y*260)+.095*g;
        vapour+=.06*Math.cos(16*y+5*x)+.23*smooth(1-dist/.114)-.37*smooth(1-dist/.015);
        const white=.32*smooth((vapour-.425)*5)+.68*smooth((vapour-.556)*6);
        rgba[k]=clamp(mix(r,252,white),0,255);
        rgba[k+1]=clamp(mix(green,253,white),0,255);
        rgba[k+2]=clamp(mix(blue,255,white),0,255);
        rgba[k+3]=Math.floor(255*white);
      }
    }
    return row===n;
  }};
}

function stars(n){
  const rand=random(3684),noise=noiseField(),band=new Float32Array(192*192);
  const data=new Uint8ClampedArray(n*n*4);
  let row=0,star=0;
  // Rows and stars are both incremental. Avoid thousands of Canvas draws
  // and a blocking GPU readback on the first flight.
  for(let i=0;i<192;i++){
    const mid=81+61*Math.sin(i/48+.6);
    for(let j=0;j<192;j++){
      const v=(j-mid)/22;
      band[i+j*192]=Math.exp(-v*v)*(.2+noise(i/13,j/13)+.5*noise(i/4,j/4));
    }
  }
  return {n,rgba:new Uint8Array(data.buffer),step(rows){
    const stop=Math.min(row+rows,n);
    for(;row<stop;row++){
      const y=row*191/n,iy=Math.floor(y),a=y-iy;
      for(let i=0;i<n;i++){
        const x=i*191/n,ix=Math.floor(x),b=x-ix,k=ix+192*iy;
        const f=mix(mix(band[k],band[k+1],b),mix(band[k+192],band[k+193],b),a);
        const j=4*(row*n+i);
        data[j]=3+f*16;data[j+1]=8+f*22;data[j+2]=33+f*52;data[j+3]=255;
      }
    }
    if(row<n)return false;
    const end=Math.min(star+rows*32,7800);
    for(;star<end;star++){
      const x=9+rand()*(n-18),y=9+rand()*(n-18),size=.43+rand()**6*1.06;
      const r=star<210?8:2;
      for(let i=Math.floor(x)-r;i<=x+r;i++)for(let j=Math.floor(y)-r;j<=y+r;j++){
        const u=i-x,v=j-y,d=u*u+v*v,k=(j*n+i)*4;
        const point=Math.max(0,1-Math.sqrt(d)/(size+.55));
        let glow=star<210?.88*Math.exp(-d*.075):0;
        if(star<65)glow+=.9*Math.exp(-Math.min(u*u,v*v)*3-d*.048);
        data[k]+=point*295+110*glow;data[k+1]+=point*280+165*glow;
        data[k+2]+=point*(star%4?320:198)+236*glow;
      }
    }
    return star===7800;
  }};
}

// The horizon is the tangent to a sphere below the camera. Both renderers
// sample this same atmospheric gradient, including the thin luminous limb.
function tint(data,dip,high,night){
  const h=Math.sin(dip);
  for(let i=0;i<data.length;i+=4){
    const q=2*i/data.length-1,edge=q-h;
    let r,g,b,a;
    if(edge>=0){
      const mist=Math.exp(-edge*39);
      a=(.4+.55*high)*(1-.87*mist)*(.43+.57*smooth(edge*4.7));
      r=(1-a)*mix(155,216,mist);g=(1-a)*mix(208,255,mist);b=(1-a)*255;
    }else{
      const air=Math.exp(edge*(4+24*high)),glow=Math.exp(edge*165);
      const horizon=Math.exp(edge*6);
      a=night*(1-air);
      r=(1-night)*(25+161*horizon)+air*19*night+glow*(33+134*night);
      g=(1-night)*(125+109*horizon)+air*143*night+glow*(21+113*night);
      b=(1-night)*(223+32*horizon)+air*255*night+glow*110;
    }
    data[i]=Math.min(255,r);data[i+1]=Math.min(255,g);data[i+2]=Math.min(255,b);data[i+3]=255*a;
  }
}

function texture(map,filter=true){
  const tx=new T.DataTexture(map.rgba,map.n,map.rgba.length/(4*map.n));
  tx.magFilter=T.LinearFilter;tx.minFilter=filter?T.LinearMipmapLinearFilter:T.LinearFilter;
  tx.generateMipmaps=filter;tx.needsUpdate=true;
  return tx;
}

function backdrop(scene,earth,sky,haze){
  const uniforms={
    behindTerrain:{value:false},
    earth:{value:texture(earth)},sky:{value:texture(sky)},haze:{value:texture(haze,false)},sunMap:{value:solarTexture},
    lens:{value:new T.Vector2()},origin:{value:new T.Vector2()},h:{value:0},radius:{value:1},fade:{value:1},
    lightRay:{value:new T.Vector3()},exposure:{value:1},cloud:{value:new T.Vector2()},
    moon:{value:moonDirection},lunarMap:{value:texture(moonMap,false)},phase:{value:null},lunarFade:{value:0}
  };
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,uniforms,
    vertexShader:`
      uniform vec2 lens;
      uniform bool behindTerrain;
      varying vec3 ray;
      void main(){
        ray=vec3(lens*position.xy,-1.)*mat3(viewMatrix);
        // Keep the entire hull in front of the horizon in portrait chase view.
        float z=behindTerrain?1.:-projectionMatrix[2][2]+projectionMatrix[3][2]/${skyDepth}.;
        gl_Position=vec4(position.xy,z,1.);
      }`,
    fragmentShader:`
      uniform sampler2D earth,sky,haze;
      uniform vec2 origin,cloud;
      uniform vec3 lightRay;
      uniform vec3 moon,phase;
      uniform sampler2D lunarMap;
      uniform float lunarFade,exposure;
      uniform float h,radius,fade;
      varying vec3 ray;
      ${solarShader}
      void main(){
        vec3 d=normalize(ray);
        float q=-d.y;
        vec4 air=texture2D(haze,vec2(.5+.5*q,.5));
        vec3 base;
        float scatter=0.;
        // Sun elevation at the limb in this azimuth, or at the actual
        // surface intersection below. A sunlit ship can look down on night.
        float incidence=lightRay.y*radius+h*dot(d.xz,lightRay.xz)/max(.0001,length(d.xz));
        if(q>=h){
          float t=h*h/((q+sqrt(max(0.,q*q-h*h)))*radius);
          vec2 uv=vec2(dot(d.xz,vec2(-.776,-.63)),dot(d.xz,vec2(-.63,.776)));
          vec2 ground=origin+t*uv;
          vec4 tile=texture2D(earth,.5+.5*ground/(${centreScale}+${edgeScale}*length(ground)));
          base=tile.rgb;
          float clouds=tile.a;
          vec3 normal=vec3(0.,1./radius,0.)+d*t;
          incidence=dot(normal,lightRay);
          if(cloud.x>0.){
            vec2 field=.5+origin*.5+cloud.y*uv/(q+.55);
            float white=texture2D(earth,field).a;
            base=mix(base,vec3(.98,1.,1.),white*cloud.x);
            clouds=mix(clouds,1.,white*cloud.x);
          }
          float water=smoothstep(.06,.34,base.b-base.r);
          float direct=smoothstep(-.023,.045,incidence);
          float light=.50+.59*sqrt(clamp(2.5*incidence,0.,1.));
          base*=mix(vec3(.12,.18,.29),vec3(light),direct);
          // A grazing sun catches the cloud tops before the ground below.
          float low=1.-smoothstep(.025,.18,incidence);
          float tops=clouds*low*smoothstep(-.044,.014,incidence);
          float glint=clamp(dot(d,reflect(lightRay,normal)),0.,1.);
          float gleam=pow(glint,68.)*water*smoothstep(0.,.025,incidence);
          base+=vec3(1.,.67,.30)*tops*.76+vec3(1.,.86,.58)*gleam*mix(.26,1.45,low);
          float forwardGlow=max(0.,1.-32.*(1.-dot(d,lightRay)));
          scatter=forwardGlow*forwardGlow*low*smoothstep(-.06,.05,incidence);
        }else{
          base=texture2D(sky,.5+.499*d.xz/(1.+abs(d.y))).rgb;
        }
        float twilight=smoothstep(-.13,.09,incidence);
        vec3 color=air.rgb*mix(vec3(.075,.16,.30),vec3(1.),twilight)+base*air.a;
        color+=vec3(.38,.17,.035)*scatter;
        if(q<h){
          vec4 glare=solarDisc(d,lightRay,exposure);
          color=color*(1.-glare.a)+glare.rgb;
          float gap=1.-dot(d,moon);
          if(gap<.056){
            color+=vec3(.12,.19,.35)*lunarFade*max(0.,1./(1.+260.*gap)-.065);
            if(gap<.0013){
              vec3 east=normalize(vec3(-moon.z,0.,moon.x));
              vec2 xy=vec2(dot(d,east),dot(d,cross(east,moon)))/${moonRadius};
              vec4 rock=texture2D(lunarMap,.5+.5*xy);
              float sunlit=smoothstep(-.08,.08,dot(vec3(xy,rock.a),phase));
              vec3 surface=rock.rgb*(vec3(.13,.18,.31)+sunlit*(vec3(.84,.81,.73)+.10*rock.a));
              color=mix(color,surface,lunarFade*(1.-smoothstep(.95,1.05,dot(xy,xy))));
            }
          }
        }
        gl_FragColor=vec4(color,fade);
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  quad.frustumCulled=false;quad.renderOrder=100;quad.userData.gpuOnly=true;
  scene.add(quad);
  return {quad,uniforms};
}

// Same ray/sphere intersection as the shader. The software depth buffer
// keeps Miaowl, the fish in its claws and nearby feathers in front.
function softwareView(renderer,camera,view,earth,sky,haze){
  const {w,h,depth,image}=renderer,m=camera.matrixWorld.elements,out=image.data;
  const {tan,wide,fade,horizon,radius,ox,oy,cover,span,sun}=view;
  for(let j=0,k=0;j<h;j++){
    const v=(1-(2*j+1)/h)*tan;
    for(let i=0;i<w;i++,k++){
      if(depth[k]<view.depth)continue;
      const u=((2*i+1)/w-1)*wide,f=1/Math.sqrt(1+u*u+v*v);
      const x=(m[0]*u+m[4]*v-m[8])*f,q=-(m[1]*u+m[5]*v-m[9])*f,z=(m[2]*u+m[6]*v-m[10])*f;
      const a=4*Math.min(haze.n-1,Math.floor((.5+.5*q)*haze.n)),p=k*4;
      const alignment=x*sun.x-q*sun.y+z*sun.z;
      let tex,idx,white=0,incidence,red=1,green=1,blue=1,specular=0,tops=0,scatter=0;
      if(q>=horizon){
        const t=horizon*horizon/((q+Math.sqrt(q*q-horizon*horizon))*radius);
        const east=-.776*x-.63*z,south=-.63*x+.776*z;
        const gx=ox+t*east,gy=oy+t*south,scale=mapScale(gx,gy)*.5;
        idx=4*(Math.floor((.5+scale*gx)*earth.n)+earth.n*Math.floor((.5+scale*gy)*earth.n));
        incidence=sun.y/radius+t*alignment;
        const direct=smooth((incidence+.023)/.068);
        const light=.50+.59*Math.sqrt(clamp(2.5*incidence,0,1));
        red=mix(.12,light,direct);green=mix(.18,light,direct);blue=mix(.29,light,direct);
        const glint=alignment-2*incidence*(t-q/radius);
        tex=earth.rgba;
        if(cover>0){
          const s=span/(q+.55),cx=(.5+.5*ox+s*east)*earth.n,cy=(.5+.5*oy+s*south)*earth.n;
          white=cover*tex[4*(Math.floor(cx)+earth.n*Math.floor(cy))+3]/255;
        }
        const low=1-smooth((incidence-.025)/.155);
        if(low&&alignment>.96875)scatter=255*(1-32*(1-alignment))**2*low*smooth((incidence+.06)/.11);
        if(low&&incidence>-.044)tops=mix(tex[idx+3],255,white)*low*smooth((incidence+.044)/.058)*.76;
        if(glint>.80&&incidence>0){
          const water=smooth((((tex[idx+2]-tex[idx])*(1-white)/255+.02*white)-.06)/.28);
          specular=255*Math.min(1,glint)**68*water*smooth(incidence/.025)*mix(.26,1.45,low);
        }
      }else{
        incidence=sun.y*radius+horizon*(x*sun.x+z*sun.z)/Math.sqrt(Math.max(1e-8,1-q*q));
        const s=.499/(1+Math.abs(q));
        idx=4*(Math.floor((.5+s*x)*sky.n)+sky.n*Math.floor((.5+s*z)*sky.n));
        tex=sky.rgba;
      }
      const dusk=smooth((incidence+.13)/.22),alpha=haze.rgba[a+3]/255;
      const gain=alpha*(1-white),shine=white*haze.rgba[a+3];
      out[p]=mix(out[p],haze.rgba[a]*mix(.075,1,dusk)+(tex[idx]*gain+.98*shine)*red+(specular+tops)*alpha+.38*scatter,fade);
      out[p+1]=mix(out[p+1],haze.rgba[a+1]*mix(.16,1,dusk)+(tex[idx+1]*gain+shine)*green+(.86*specular+.67*tops)*alpha+.17*scatter,fade);
      out[p+2]=mix(out[p+2],haze.rgba[a+2]*mix(.30,1,dusk)+(tex[idx+2]*gain+shine)*blue+(.58*specular+.30*tops)*alpha+.035*scatter,fade);
      if(q>=horizon)continue;
      const gap=1-(x*moonDirection.x-q*moonDirection.y+z*moonDirection.z);
      if(gap>=.056)continue;
      const glow=view.lunarFade*fade*Math.max(0,1/(1+260*gap)-.065);
      out[p]+=31*glow;out[p+1]+=48*glow;out[p+2]+=89*glow;
      if(gap>=.0013)continue;
      const X=(x*east.x+z*east.z)/moonRadius,Y=(x*north.x-q*north.y+z*north.z)/moonRadius;
      const opacity=view.lunarFade*fade*(1-smooth((X*X+Y*Y-.95)/.1));
      const {n,rgba}=moonMap,ix=v=>clamp(Math.floor((v+1)*.5*n),0,n-1);
      const off=4*(ix(X)+ix(Y)*n),front=rgba[off+3]/255,L=view.phase;
      const sunlit=smooth((X*L.x+Y*L.y+front*L.z+.08)/.16);
      out[p]=mix(out[p],rgba[off]*(.13+sunlit*(.84+.1*front)),opacity);
      out[p+1]=mix(out[p+1],rgba[off+1]*(.18+sunlit*(.81+.1*front)),opacity);
      out[p+2]=mix(out[p+2],rgba[off+2]*(.31+sunlit*(.73+.1*front)),opacity);
    }
  }
}

// The software renderer has no sky dome. Apply the same glowing disc in
// direction space to uncovered pixels, including below the orbital layer.
function paintSun(r,camera,view){
 const {sun,fade,exposure,horizon}=view;
 if(!exposure)return;
 const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
 const x=m[0]*sun.x+m[1]*sun.y+m[2]*sun.z,y=m[4]*sun.x+m[5]*sun.y+m[6]*sun.z,
       z=-m[8]*sun.x-m[9]*sun.y-m[10]*sun.z;
 if(z<=0)return;
 const {w,h,depth,image}=r,pixels=image.data;
 const u0=(1/w-1+p[8])/p[0],dx=2/(w*p[0]);
 for(let j=0,k=0;j<h;j++){
  const v=(1-(2*j+1)/h+p[9])/p[5],a=y*v+z,b=1+v*v;
  for(let i=0,u=u0;i<w;i++,k++,u+=dx){
   if(depth[k]<(fade===1?view.depth:1e19))continue;
   const dot=x*u+a;
   if(dot<=0||dot*dot<.91*.91*(b+u*u))continue;
   const length=Math.sqrt(b+u*u);
   const up=(m[1]*u+m[5]*v-m[9])/length;
   if(up<=-horizon)continue;
   const s=solarPixel(dot/length,up,sun),disk=solarPixels[s+3]/255;
   const light=mix(exposure,1,disk),at=k*4;
   for(let c=0;c<3;c++)pixels[at+c]=pixels[at+c]*(1-disk)+solarPixels[s+c]*light;
  }
 }
}

export function sunlight(mode,exposure,color){
  color.set(mode===2?0xffd1a1:mode===1?0xffb779:0xfff6db);
  return (mode===1?1.85:2.18)*exposure;
}
export function lightSky(scene,{dip,high},mode){
  const sun=sunDirection(mode),exposure=solarExposure(sun,dip);
  const light=scene.userData.daylight,ambient=scene.userData.skylight;
  if(ambient){
    ambient.intensity=1.86-high*(mode===2?1.09:.65);
    ambient.color.set(mode===2?0xc9dcff:0xfff8ed);
  }
  if(light){
    light.position.copy(sun);
    light.intensity=sunlight(mode,exposure,light.color);
  }
  return exposure;
}
export function upperSky(scene,soft){
  let earth,sky,layer,prev=-1,prevNight=-1;
  const haze={n:2048,rgba:new Uint8Array(2048*4)},view={};
  const paint=(renderer,camera)=>{
    if(view.fade)softwareView(renderer,camera,view,earth,sky,haze);
    paintSun(renderer,camera,view);
  };
  return (camera,p,skyState,mode=0)=>{
    // The summit remains visible beyond the local streaming radius.
    const far=scene.userData.alpineRange||36000;
    if(camera.far<far){camera.far=far;camera.updateProjectionMatrix()}
    if(!sky&&p.y>160)sky=stars(soft?1024:1536);
    if(!earth&&p.y>170)earth=atlas(soft?768:1280);
    const {fade,high,dip,night}=skyState;
    if(sky&&sky.step&&sky.step(fade?sky.n:28))delete sky.step;
    if(earth&&earth.step&&earth.step(fade?earth.n:8))delete earth.step;
    view.sun=sunDirection(mode);view.fade=fade;
    view.horizon=Math.sin(dip);view.exposure=lightSky(scene,skyState,mode);
    view.phase=phases[mode];view.lunarFade=mode===2?1:smooth((p.y-600)/9500);
    scene.userData.paintSky=soft?paint:null;
    if(layer)layer.quad.visible=fade>0;
    if(!fade)return;
    if(!soft&&!layer)layer=backdrop(scene,earth,sky,haze);
    // A sky drawn at 300 m paints over valley tiles but leaves their depth,
    // blocking the more distant ground behind them. Use the far plane here.
    const behindTerrain=far>42000;
    view.depth=behindTerrain?1e19:skyDepth;
    if(layer)layer.uniforms.behindTerrain.value=behindTerrain;
    const tan=Math.tan(camera.fov*Math.PI/360),wide=camera.aspect*tan;
    const horizon=Math.sin(dip),radius=Math.cos(dip);
    // Map motion to the hemisphere's tangent plane. The player keeps the
    // same valley coordinates, including when returning under guidance.
    const ox=(-.776*p.x-.63*p.z)*.0000016,oy=(-.63*p.x+.776*p.z)*.0000016;
    const dark=mode===2?1:night;
    if(dip!==prev||prevNight!==dark){
      tint(haze.rgba,dip,high,dark);
      if(layer)layer.uniforms.haze.value.needsUpdate=true;
      prev=dip;prevNight=dark;
    }
    // Resolve cloud detail below the player while the visible area of
    // the sphere is still only a few texels across.
    const cover=.87*(1-smooth(p.y/38000)),span=.082+.13*high;
    if(soft)Object.assign(view,{tan,wide,horizon,radius,ox,oy,fade,cover,span});
    else{
      const u=layer.uniforms;
      u.lightRay.value.copy(view.sun);u.exposure.value=view.exposure;
      u.lunarFade.value=view.lunarFade;u.phase.value=view.phase;
      u.lens.value.set(wide,tan);u.origin.value.set(ox,oy);
      u.h.value=horizon;u.radius.value=radius;u.fade.value=fade;
      u.cloud.value.set(cover,span);
    }
  };
}
