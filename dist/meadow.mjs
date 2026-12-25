import * as T from './vendor/three.module.min.js';
import {noonSun,solarShader,solarTexture} from './orbit.mjs';
import {terrainRings} from './terrain.mjs';
import {DRY_LAND,hasSnow,coreSnow,hillSnow,peakSnow,japan,lowCloudBase,atPort,lowland,snowfield,summit} from './valley.mjs';
import {nearLocal} from './locals.mjs';
import {onRoad,roadMesh,roadGrade,bridgeTop} from './roads.mjs';
import {CORE_X,CORE_Z,VALLEY_X as HALF_X,VALLEY_Z as HALF_Z,frontier,beyondValley,region,thermals,WATER_Y,seasons,land,bank,channel,slope,width,clamp,smooth,random,mix,clearing,nearby,villageAt,villages,orchard,roof,visitRoute} from './valley.mjs';

function canvas(w,h){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  return el.getContext('2d');
}
function texture(c){
  const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;
  return t;
}
function surface(scene,geo,mat,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);scene.add(obj);return obj;
}
const coreRadius=CORE_X+208,landRadius=HALF_X+208;
function rgb(hex){const v=parseInt(hex.slice(1),16);return [v>>16,(v>>8)&255,v&255]}

// Overall colour comes from the same area texture in both renderers.
// Keep the original vertices in the valley, including under saved nests.
// Outside, only column coordinates are permanent. Nearby tile meshes and
// collision probes share the same vertex function and triangle diagonal.
export function meadowTerrain(soft){
  const inner=soft?44:62,outer=Math.ceil((CORE_Z-252)/(soft?9:6.5));
  const nx=Math.ceil((coreRadius-28)/(soft?6:4)),nz=inner+outer+4;
  const unit=coreRadius,span=2*unit,depth=2*(CORE_Z+220);
  const dx=soft?8:6,dz=soft?14:10;
  const mx=nx+Math.ceil((HALF_X+1780-unit)/dx),mz=nz+Math.ceil((HALF_Z+1780-depth/2)/dz);
  const height=lowland;
  const columns=Array.from({length:2*mx+1},(_,k)=>{
    const i=k-mx,a=Math.abs(i);
    const x=Math.sign(i)*(a>nx?unit+(a-nx)*dx:Math.max(a*(soft?6:4),unit-(nx-a)*8));
    const centre=channel(x),half=width(x)*Math.hypot(1,slope(x));
    return {x,centre,half,bankRows:[0,half*.72,half-.35,half+1.1,half+3.8]};
  });
  function row(col,j){
    const {centre,half,bankRows}=col,d=Math.sign(j),b=Math.abs(j);
    if(b>=nz)return d*(depth/2+(b-nz)*dz);
    if(b<5)return Math.fround(centre+d*bankRows[b]);
    if(b>=inner)return Math.fround(d*(360+Math.min(1,(b-inner)/outer)*(CORE_Z-252)+Math.max(0,b-inner-outer)*28));
    return Math.fround(centre+d*mix(half+8,360-centre*d,(b-5)/(inner-5)));
  }
  function elevation(x,z,j){
    if(Math.abs(j)===1&&Math.abs(x)<HALF_X+280)return -1.17;
    const yard=Math.abs(x)<CORE_X&&Math.abs(z)<CORE_Z&&nearby(x,z,24);
    const path=yard&&Math.abs(x-yard.x)<=(soft?7:5)&&z>yard.z&&z-yard.z<(soft?22.5:20);
    return Math.fround(path?yard.y:roadGrade(x,z,height(x,z)));
  }
  function patch(x0,x1,z0,z1){
    const g=new T.PlaneGeometry(1,1,x1-x0,z1-z0);
    const {position,uv}=g.attributes;
    for(let i=x0;i<=x1;i++){
      const col=columns[i+mx],x=col.x;
      for(let j=z0;j<=z1;j++){
        const k=(j-z0)*(x1-x0+1)+i-x0,z=row(col,j);
        position.setXYZ(k,x,elevation(x,z,j),z);
        uv.setXY(k,(x+unit)/span,.5-z/depth);
      }
    }
    return g;
  }
  const geo=patch(-nx,nx,-nz,nz),pos=geo.attributes.position;
  // Direct calls (nest restore, wildlife, autopilot) also work when the
  // destination has no resident tile. Cache a handful of recent cells.
  const recent=new Map();
  function groundAt(x,z){
    return Math.max(snowfield.height(x,z),beyondValley(x,z)>=1200?frontier(x,z):baseGround(x,z));
  }
  function baseGround(x,z){
    let a=0,b=columns.length-1;
    while(b-a>1){
      const mid=(a+b)>>1;
      if(columns[mid].x>x)b=mid;else a=mid;
    }
    const A=columns[a],B=columns[b],u=clamp((x-A.x)/(B.x-A.x),0,1);
    let lo=-mz,hi=mz;
    while(hi-lo>1){
      const j=(lo+hi)>>1;
      if(mix(row(A,j),row(B,j),u)>z)hi=j;else lo=j;
    }
    const id=a*(2*mz+1)+lo+mz;
    let cell=recent.get(id);
    if(!cell){
      const i=a-mx;
      const sample=(col,k,j)=>Math.abs(k)<=nx&&Math.abs(j)<=nz?
        pos.getY((j+nz)*(2*nx+1)+k+nx):elevation(col.x,row(col,j),j);
      cell={tl:sample(A,i,lo),tr:sample(B,i+1,lo),bl:sample(A,i,hi),br:sample(B,i+1,hi),
        za:row(A,lo),zb:row(B,lo),zc:row(A,hi),zd:row(B,hi)};
      if(recent.size>=512)recent.clear();
      recent.set(id,cell);
    }
    const {tl,tr,bl,br,za,zb,zc,zd}=cell;
    if(z<=mix(zc,zb,u))return mix(tl,tr,u)+Math.max(0,(z-mix(za,zb,u))/(zc-za))*(bl-tl);
    return mix(bl,br,u)+Math.max(0,(mix(zc,zd,u)-z)/(zd-zb))*(tr-br);
  }
  function bands(limit,core,step,coord){
    const result=[];
    for(const [start,end] of [[-limit,-core],[-core,core],[core,limit]]){
      for(let i=start;i<end;i+=step){
        const stop=Math.min(i+step,end);
        result.push({start:i,end:stop,lo:coord(i),hi:coord(stop),inside:start===-core});
      }
    }
    return result;
  }
  const xs=bands(mx,nx,soft?23:32,i=>columns[mx+i].x);
  const zs=bands(mz,nz,soft?16:20,j=>row(columns[mx],j));
  return {geo,groundAt,height,span,depth,unit,patch,xs,zs};
}

// Share the grass and snow palette with the original valley. Each outer
// patch stores only heights and vertex colours, with no giant world texture.
function openCountry(scene,soft,grid,material){
  // Both levels of detail meet in the same band of aerial haze. Use
  // horizontal world distance, including at the sides of a wide lens.
  const active=new Map(),reach=soft?655:1040;
  let lastX=Infinity,lastZ=Infinity,season=null;
  function add(x,z,w){
    const g=grid.patch(x.start,x.end,z.start,z.end);
    const p=g.attributes.position,n=x.end-x.start+1;
    const color=new T.BufferAttribute(new Float32Array(p.count*3),3);
    const low=new T.Color(w.low),high=new T.Color(w.high),snow=new T.Color(0xe8f5ff);
    const sand=new T.Color(w===seasons[3]?0xc6dae1:0xffe5a0),bed=new T.Color(0x359bbb);
    const c=new T.Color(),pine=new T.Color(0x427d70),ochre=new T.Color(0xd6ad5e),bloom=new T.Color(0xe5acb7);
    for(let k=0;k<p.count;k++){
      const a=p.getX(k),b=p.getZ(k),y=p.getY(k);
      const l=k%n?k-1:k,r=(k+1)%n?k+1:k,t=k>=n?k-n:k,u=k+n<p.count?k+n:k;
      const slopeX=(p.getY(r)-p.getY(l))/(p.getX(r)-p.getX(l));
      const slopeZ=(p.getY(u)-p.getY(t))/(p.getZ(u)-p.getZ(t));
      const shade=clamp(1+.52*(slopeX-slopeZ),.55,1.34);
      const swath=.5+.26*Math.sin(.032*a-.014*b)+.18*Math.cos(.048*b+.017*a)+.06*Math.sin(.19*a-.25*b);
      c.copy(low).lerp(high,swath);
      const area=region(a,b);
      const f=smooth((Math.abs(b)-1100)/900)*smooth((Math.abs(a)-1450)/950);
      if(w!==seasons[3]){
        if(area===2)c.lerp(pine,.62*f);
        if(area===6)c.lerp(ochre,.60*f);
        if(area===8)c.lerp(bloom,.42*f*swath);
      }
      const apron=smooth((snowfield.height(a,b)+90)/115);
      c.lerp(snow,hillSnow(a,b,y,apron));
      const belt=apron*smooth((y-65)/265);
      if(belt)c.lerp(pine,belt);
      const shore=bank(a,b);
      c.lerp(sand,1-smooth((shore-.35)/4)).lerp(bed,smooth(-y*1.3)).multiplyScalar(mix(shade,1,belt));
      color.setXYZ(k,c.r,c.g,c.b);
    }
    g.setAttribute('color',color);
    const tile=surface(scene,g,material);
    tile.renderOrder=100.75;
    roadMesh(tile,g);
    return tile;
  }
  function release(tile){
    scene.remove(tile);tile.geometry.dispose();
    for(const path of tile.children)path.geometry.dispose();
  }
  return (p,w)=>{
    if(p.y>920||beyondValley(p.x,p.z)>3100)return;
    if(w===season&&Math.abs(p.x-lastX)<40&&Math.abs(p.z-lastZ)<40)return;
    lastX=p.x;lastZ=p.z;
    const needed=new Set();
    for(const x of grid.xs){
      const dx=Math.max(0,x.lo-p.x,p.x-x.hi);
      if(dx>reach)continue;
      for(const z of grid.zs){
        if(x.inside&&z.inside)continue;
        // The river rows curve by up to the width of a lake.
        const dz=Math.max(0,z.lo-p.z,p.z-z.hi)-(z.inside?300:0);
        if(dx*dx+Math.max(0,dz)**2>reach**2)continue;
        const id=x.start*4096+z.start;
        needed.add(id);
        if(!active.has(id)||season!==w){
          const old=active.get(id);
          if(old)release(old);
          active.set(id,add(x,z,w));
        }
      }
    }
    season=w;
    for(const [id,obj] of active)if(!needed.has(id)){
      release(obj);active.delete(id);
    }
  };
}
// The software renderer projects all vertices in a visible mesh. Split
// the ground into shared-edge patches so off-camera cells can be culled.
function terrainPatches(scene,geo,material){
  const {widthSegments:w,heightSegments:h}=geo.parameters;
  const {position,uv}=geo.attributes;
  const step=32;
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    const cols=Math.min(step,w-x),rows=Math.min(step,h-y);
    const tile=new T.PlaneGeometry(1,1,cols,rows);
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const source=(y+j)*(w+1)+x+i,target=j*(cols+1)+i;
      tile.attributes.position.copyAt(target,position,source);
      tile.attributes.uv.copyAt(target,uv,source);
    }
    surface(scene,tile,material).renderOrder=100.75;
  }
}
// A low-detail continuation of the valley below the snowfield. The river
// rows follow the playable channel and its lakes. Only beyond the playable
// bounds do the distant ranges rise above the local terrain.
export function alpineVista(scene,soft){
  const steps=soft?64:124,sides=2*steps,cols=sides+1;
  const geo=new T.PlaneGeometry(1,1,sides,sides),pos=geo.attributes.position;
  const color=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const moss=new T.Color(0x679686),meadow=new T.Color(0xa3b78d),fir=new T.Color(0x426977);
  const rock=new T.Color(0x4a6489),snow=new T.Color(0xf7fcff),ice=new T.Color(0x9cc6eb);
  const stream=new T.Color(0x2aa9d5),mist=new T.Color(0xb6d8ef),tint=new T.Color();
  const spacing=u=>u*(12800+47600*u*u);
  // Irregular patches of forest, without repeating stripes across the valley.
  const rng=random(682),patches=Float32Array.from({length:128*128},rng);
  const patch=(x,z)=>patches[(x&127)+128*(z&127)];
  function forest(x,z){
    const i=Math.floor(x),j=Math.floor(z),f=smooth(x-i);
    return mix(mix(patch(i,j),patch(i+1,j),f),mix(patch(i,j+1),patch(i+1,j+1),f),smooth(z-j));
  }
  for(let i=0;i<cols;i++){
    const x=summit.x+spacing(i/steps-1),bend=channel(x);
    const edge=smooth((Math.abs(x)-HALF_X)/3600);
    const centre=mix(bend,430*Math.sin(.0007*x)+760*Math.sin(.00024*x),edge);
    const bank=Math.max(58,width(x)*1.25);
    for(let j=0;j<cols;j++){
      const row=j-steps,k=j*cols+i;
      const z=centre+Math.sign(row)*(row?bank+spacing((Math.abs(row)-1)/(steps-1)):0);
      const beyond=Math.max(Math.abs(x)-HALF_X,Math.abs(z)-HALF_Z);
      const a=x+490*Math.sin(z*.00064)+160*Math.sin(.0014*x+.0011*z);
      const b=z+620*Math.sin(.00043*x)+250*Math.cos(.00094*z-.00063*x);
      const spine=Math.hypot(.14,Math.sin(.00034*a+.00019*b)+.33*Math.sin(.00073*b-.00017*a));
      const rib=Math.hypot(.21,Math.sin(.0008*a-.00048*b)+.5*Math.cos(.00032*a+.00096*b));
      const grain=Math.sin(.0031*x+.0026*z)*Math.cos(.0029*z-.0013*x);
      // The outer grid carries the actual skyline beyond the valley.
      // Broader folds in the foothills. Stay underneath playable terrain.
      const woods=forest(a*.00047,b*.00047)*.68+forest(b*.0014,a*.0014)*.32;
      const y=-36-18*spine-12*rib-22*woods-180*smooth(beyond/1150);
      pos.setXYZ(k,x,y,z);
      // Use the spare UVs for bands of forest and rock below the snow line.
      geo.attributes.uv.setXY(k,woods,.5+.5*grain);
    }
  }
  geo.computeVertexNormals();
  const normals=geo.attributes.normal,uv=geo.attributes.uv;
  const shore=new Float32Array(pos.count);
  for(let k=0;k<pos.count;k++){
    const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k);
    const d=Math.hypot(x-summit.x,z-summit.z);
    const field=uv.getX(k),grain=uv.getY(k),slope=normals.getY(k);
    const row=Math.abs(Math.floor(k/cols)-steps);
    tint.copy(moss).lerp(meadow,smooth((field-.42)*1.9)).lerp(fir,smooth((.59-field)*2.1));
    if(row<=1)tint.lerp(stream,row?.64:1);
    tint.lerp(rock,smooth((y+160)/2450));
    const frost=smooth((y-2440)/1900+.71*(slope-.53)+.32*(grain-.5));
    tint.lerp(ice,frost*.75).lerp(snow,frost*smooth((slope-.21)*1.7+.24*grain));
    tint.lerp(mist,.15+.63*smooth((d-11000)/39000));
    color.setXYZ(k,tint.r,tint.g,tint.b);
    // Blend out the valley before the underlying long-range grid
    // reaches it. Vary the transition with the forest line.
    const rim=smooth((beyondValley(x,z)+4700+1260*(field-.5))/3910);
    uv.setXY(k,rim,1);
    // Only the distant, non-playable skyline recedes into the Earth map.
    // Break up the rim with the existing forest noise and river valley.
    const coast=4300*(field-.5)+1800*Math.sin(x*.00041+z*.00023)+2300*Math.sin(z*.00031);
    shore[k]=Math.max(rim,smooth((d+coast-9100)/16700));
  }
  geo.setAttribute('color',color);
  const mesh=alpineSurface(scene,geo);
  mesh.material.userData.valleyBackdrop=true;
  const horizon=uv.array.slice();
  let last=-1;
  mesh.userData.orbit=y=>{
    const t=Math.round(96*smooth((y-13700)/21500))/96;
    if(t===last)return;
    last=t;
    for(let k=0;k<pos.count;k++)uv.setX(k,mix(horizon[k*2],shore[k],t));
    uv.needsUpdate=true;
  };
  mesh.renderOrder=100.5;mesh.name='雪羽の峰から望む谷と連峰';
  return mesh;
}
// The local valley streams up to a kilometre at a time. Give the alpine
// massif its own shared mesh, so the same summit is visible from across the
// map and from the cockpit long after the small ground tiles are released.
export function snowMountain(scene){
  const {xs,zs,heights,n}=snowfield;
  const geo=new T.PlaneGeometry(1,1,n,n),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,xs[i%(n+1)],heights[i],zs[Math.floor(i/(n+1))]);
  // Omit the submerged apron so no rectangular sheet floats above the valley.
  const index=geo.index.array,faces=[];
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    if(Math.max(heights[a],heights[b],heights[c])>0)faces.push(a,b,c);
  }
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const normal=geo.attributes.normal,colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const rock=new T.Color(0x747699),ice=new T.Color(0x8ec2e8),snow=new T.Color(0xe7f6ff);
  const foothill=new T.Color(0x77ab65),pine=new T.Color(0x427d70),c=new T.Color();
  function paint(winter){
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
    // Snow follows irregular gullies rather than regularly spaced stripes.
    const {frost,soft}=peakSnow(x,z,y,normal.getY(i),winter);
    c.copy(foothill).lerp(pine,smooth((y-50)/225)).lerp(rock,smooth((y-470)/1390)).lerp(ice,frost*.78).lerp(snow,frost*soft);
    colors.setXYZ(i,c.r,c.g,c.b);
    // Match the unlit grass at the seam, then gradually restore sunlight.
    geo.attributes.uv.setXY(i,0,smooth((y-460)/480));
   }
   colors.needsUpdate=true;
  }
  paint(false);
  geo.setAttribute('color',colors);
  const peak=alpineSurface(scene,geo,true);
  peak.renderOrder=101;peak.name='雪羽の峰';
  peak.userData.paintSnow=paint;
  return peak;
}
function alpineSurface(scene,geo,solid=false){
  const material=new T.MeshLambertMaterial({vertexColors:true,transparent:!solid,fog:false});
  // Only the distant panorama can have a nonzero U coordinate.
  material.userData.alpine=true;
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 slopeBlend;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n slopeBlend=uv;').replace('#include <project_vertex>',`
      #include <project_vertex>
      // Reserve extra depth precision for the valley once its clouds
      // have faded. At 100 km the normal depth bins span whole ridges.
      float orbit=smoothstep(18500.,38000.,cameraPosition.y);
      gl_Position.z-=orbit*5.*max(0.,1.-gl_Position.w/145000.);`);
    s.fragmentShader='varying vec2 slopeBlend;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.a*=1.-slopeBlend.x;
      if(diffuseColor.a<.002)discard;`).replace('#include <opaque_fragment>',`
      outgoingLight=mix(diffuseColor.rgb,outgoingLight,slopeBlend.y);
      float haze=.63*smoothstep(4500.,37000.,length(vViewPosition));
      outgoingLight=mix(outgoingLight,vec3(.46,.70,.91)*min(1.,.32+outgoingLight.g),haze);
      #include <opaque_fragment>`);
  };
  const peak=surface(scene,geo,material);
  if(!solid)peak.userData.glass=true;
  return peak;
}
// A moored ship and its summit must project to the same point, even in
// orbit. Only the clouds fade with altitude. The vista's outer skirt
// already fades into the globe in the material.
export function alpineView(mountain,vista,y){
  const high=smooth((y-310)/460);
  mountain.visible=true;
  if(vista){
    vista.userData.orbit(y);
    // The ridge line is world geometry, independent of altitude. Only the
    // cloud banks and foreground grass need a low-altitude transition.
    vista.visible=true;
    vista.material.opacity=1;
    // At orbital altitudes a depth bin spans hundreds of metres. Resolve
    // ties in favour of the near slope, not the valley floor behind it.
    vista.material.depthFunc=y>12500?T.LessDepth:T.LessEqualDepth;
  }
  return high*(1-smooth((y-13500)/5000));
}
// The local grid is recycled after 1,040 m (655 m in software).
// Fade the distant valley into the same atmospheric colour at that seam.
function valleyHaze(material,background){
  const compile=material.onBeforeCompile;
  material.customProgramCacheKey=()=>background?'valley-horizon':'valley-ground';
  material.onBeforeCompile=(s,renderer)=>{
    compile.call(material,s,renderer);
    s.vertexShader='varying vec3 valleyDelta;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      valleyDelta=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;`);
    s.fragmentShader='varying vec3 valleyDelta;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
      float d=length(valleyDelta.xz);
      vec2 q=valleyDelta.xz+cameraPosition.xz;
      float bank=sin(q.x*.005+q.y*.003)+.7*cos(q.y*.009-q.x*.002);
      vec2 border=abs(cameraPosition.xz)-vec2(${HALF_X.toFixed(2)},${HALF_Z.toFixed(2)});
      float fall=(1.-smoothstep(730.,1580.,cameraPosition.y))*
        (1.-smoothstep(850.,2000.,max(border.x,border.y)));
      float nearFog=smoothstep(235.,820.,d+68.*bank);
      float highFog=smoothstep(270.,810.,cameraPosition.y);
      float mist=${background?'(1.-smoothstep(1590.,5000.,d))*fall':
        'max(nearFog,.72*highFog)'};
      vec3 fogBank=vec3(.707,.834,.861)+.027*bank;
      ${background?`
      float meadows=smoothstep(1100.,5000.,max(border.x,border.y));
      // Irregular patches stay tied to the ground, and soften as they
      // become too small to distinguish from the air.
      vec2 cell=q*.0065+vec2(.32*bank,.29*sin(.004*q.x+.005*q.y));
      vec2 f=fract(cell);
      f=f*f*(3.-2.*f);
      vec2 baseCell=floor(cell);
      vec4 ix=baseCell.x+vec4(0.,1.,0.,1.);
      vec4 iz=baseCell.y+vec4(0.,0.,1.,1.);
      vec4 tint=fract(sin(ix*.817+iz*1.713)*1389.3);
      vec2 strips=mix(tint.xz,tint.yw,f.x);
      float cover=(mix(strips.x,strips.y,f.y)-.5)*2.6;
      cover*=1.-smoothstep(.12,.64,length(fwidth(cell)));
      float field=sin(.0021*q.x+.0033*q.y+bank)+.4*cover;
      float fade=(1.-smoothstep(1200.,9500.,d))*meadows;
      gl_FragColor.rgb*=1.+fade*(.046*field+.024*cover);
      mist=max(mist,.29*meadows*smoothstep(1150.,12900.,d)*(1.-smoothstep(5100.,18000.,cameraPosition.y)));
      `:''}
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogBank,mist);
      ${background?'':`// Fade the fine terrain out before the first tile can be retired.
      gl_FragColor.a*=1.-smoothstep(540.,908.,d+32.*bank);
      if(gl_FragColor.a<.003)discard;`}`);
  };
}
// Two independent wind directions and several wavelengths. A single
// small wrapping noise map supplies filtered ripples, even at grazing angles.
function seaNoise(){
 const rnd=random(8142),data=new Uint8Array(128*128*4);
 for(let i=0;i<data.length;i++)data[i]=rnd()*256;
 const map=new T.DataTexture(data,128,128);
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
function seaLight(material,clock,noise,sun){
 const compile=material.onBeforeCompile;
 material.customProgramCacheKey=()=>'island-shore';
 material.onBeforeCompile=(s,renderer)=>{
  compile.call(material,s,renderer);
  s.uniforms.tide=clock;s.uniforms.ripples={value:noise};s.uniforms.seaSun={value:sun};
  // Keep sub-metre ripples stable even 2,000 km from the origin. Each
  // wave completes an integer number of cycles per 1024 m repeat.
  const shared='uniform float tide; varying vec2 swellUV; varying float waterWeight;\n';
  s.vertexShader=shared+s.vertexShader.replace('#include <project_vertex>',`
    swellUV=mod(modelMatrix[3].xz,1024.)+position.xz;
    vec2 away=(modelMatrix[3].xz-cameraPosition.xz)+position.xz;
    float radius=length(away);
    waterWeight=step(0.,position.y)*(1.-smoothstep(.04,.52,position.y));
    vec2 q=swellUV*.00613592315;
    float swell=.11*sin(dot(q,vec2(13.,22.))+tide*1.26)
               +.07*cos(dot(q,vec2(27.,-9.))-tide*1.61);
    // Leave the hull's near wake clear. The boat has its own heave.
    transformed.y+=waterWeight*swell*(.16+.84*smoothstep(12.,34.,radius))*(1.-smoothstep(95.,285.,radius));
    #include <project_vertex>`);
  s.fragmentShader=shared+'uniform sampler2D ripples; uniform vec3 seaSun;\n'+s.fragmentShader.replace('float haze=.63',`
    float wet=waterWeight*(1.-smoothstep(3500.,11500.,length(valleyDelta)));
    if(wet>.001){
     vec2 sea=swellUV/1024.;
     float time=tide;
     vec2 drift=texture2D(ripples,sea*2.+vec2(.0012,.0023)*time).rg-.5;
     vec2 scaleUV=mat2(4.,-3.,3.,4.)*sea;
     vec2 w=texture2D(ripples,scaleUV*vec2(1.,5.)+.017*drift+vec2(-.002,.008)*time).rg-.5;
     vec2 chop=texture2D(ripples,mat2(19.,11.,-11.,19.)*sea*vec2(1.,3.)+.012*w+.019*drift-vec2(.011,.016)*time).ba-.5;
     vec2 grain=texture2D(ripples,scaleUV*vec2(19.,64.)+.009*chop+vec2(.016,.024)*time).rg-.5;
     vec2 slope=.21*drift+.33*w+.29*chop+.18*grain;
     vec3 normalSea=normalize(vec3(slope.x,1.,slope.y));
     vec3 eyeSea=normalize(-valleyDelta);
     vec3 reflected=reflect(-eyeSea,normalSea);
     float fresnel=pow(1.-max(0.,dot(eyeSea,normalSea)),3.);
     float sunGlare=pow(max(0.,dot(reflected,normalize(seaSun))),94.);
     float wave=.52*drift.y+.65*w.x+.49*chop.y+.32*grain.x;
     float glitter=smoothstep(.36,.625,wave)*(.35+.65*fresnel);
     vec3 deep=diffuseColor.rgb*vec3(.29,.73,.94);
     vec3 aqua=vec3(.025,.48,.56);
     vec3 water=mix(deep,aqua,clamp(.29+.52*wave+.22*drift.x,0.,1.));
     vec3 skyLight=mix(vec3(.65,.88,.98),vec3(.13,.48,.89),clamp(reflected.y,0.,1.));
     water=mix(water,skyLight,clamp(.06+.66*fresnel+.47*slope.y,0.,.86));
     water+=vec3(1.,.97,.88)*(glitter+sunGlare*.89);
     vec3 lightSea=clamp(outgoingLight/max(diffuseColor.rgb,vec3(.005)),vec3(.13),vec3(1.31));
     outgoingLight=mix(outgoingLight,water*lightSea,wet);
    }
    float haze=.63`);
 };
}
// Software mode reuses the fine terrain vertices for broad, moving
// ribbons of skylight. The underlying surface and collision stay level.
function rippleColors(mesh,t){
 const {position,color}=mesh.geometry.attributes;
 for(let i=0;i<position.count;i++){
  const h=position.getY(i);
  if(h<0||h>.04)continue;
  const x=position.getX(i)+mesh.position.x,z=position.getZ(i)+mesh.position.z;
  const w=.5+.26*Math.sin(.15*x+.26*z+t*1.26)+.24*Math.cos(.33*x-.11*z-t*1.61);
  const glint=.32*smooth((w-.79)*5);
  color.setXYZ(i,.013+glint,.207+.18*w+glint,.414+.15*w+glint);
 }
 color.needsUpdate=true;
}
function valleyFloor(scene,soft,ground){
  const time={value:0},weather={value:new T.Vector2()};
  const ripples=soft?null:seaNoise(),nearSea=[];
  const mountain=snowMountain(scene);
  // Keep the remote grids below the hand-built valley. Overlap the
  // lowland apron before releasing its last row of tiles.
  const pine=new T.Color(0x376d5b),meadow=new T.Color(0xc9d584),sand=new T.Color(0xe9d499);
  const landscape=terrainRings(scene,soft,alpineSurface,(x,z)=>{
    const d=beyondValley(x,z);
    return d<1200?8-126*(1-smooth((d-200)/1000)):frontier(x,z);
  },'空の大地',(mesh,step)=>{
    mesh.renderOrder=100.45;
    if(!soft){
      valleyHaze(mesh.material,true);
      seaLight(mesh.material,time,ripples,scene.userData.daylight.position);
    }else if(step<=16)nearSea.push(mesh);
  },(c,x,z,h,winter)=>{
    if(h>=0&&h<DRY_LAND||h>2400||winter&&h>95)return;
    const t=.5+.24*Math.sin(.0012*x+.0004*z)+.26*Math.cos(.0015*z-.0002*x+Math.sin(.0021*x));
    c.lerp(pine,.31*smooth(1-2*t)).lerp(meadow,.36*smooth(2*t-.4));
    if(h>=0&&h<19)c.lerp(sand,.78*smooth(1-h/19)*smooth((beyondValley(x,z)-39000)/30000));
  });
  let vista;
  const grass=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const grid=meadowTerrain(soft),country=openCountry(ground,soft,grid,grass);
  const {geo,groundAt,height,span,depth,unit}=grid;
  roadMesh(ground,geo);
  const c=canvas(soft?640:1408,soft?528:1152),w=c.canvas.width,h=c.canvas.height;
  const m=texture(c),material=new T.MeshBasicMaterial({map:m,side:T.DoubleSide});
  if(!soft){valleyHaze(grass,false);valleyHaze(material,false)}
  if(soft)terrainPatches(ground,geo,material);
  else surface(ground,geo,material).renderOrder=100.75;
  const base=new Uint8ClampedArray(w*h*4);
  // Cache elevations once. The terrain shader only needs a directional derivative.
  const field=new Float32Array(w*h),channels=new Float32Array(w),norm=new Float32Array(w),halfWidth=new Float32Array(w);
  for(let a=0;a<w;a++){
    const x=(a/w-.5)*span;channels[a]=channel(x);
    norm[a]=1/Math.sqrt(1+slope(x)**2);halfWidth[a]=width(x);
  }
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)field[y*w+x]=height((x/w-.5)*span,(y/h-.5)*depth);
  for(let y=0;y<h;y+=2)for(let x=1;x<w;x+=2)field[y*w+x]=(field[y*w+x-1]+field[y*w+Math.min(w-2,x+1)])/2;
  for(let y=1;y<h;y+=2)for(let x=0;x<w;x++)field[y*w+x]=(field[(y-1)*w+x]+field[Math.min(y+1,h-2)*w+x])/2;
  const r=soft?1:2;
  for(let j=0,i=0;j<h;j++)for(let a=0;a<w;a++,i+=4){
    const x=(a/w-.5)*span,z=(j/h-.5)*depth;
    const k=j*w+a,y=field[k];
    const fleck=Math.sin(x*.23+z*.3)*Math.cos(z*.18-x*.29)*.06+Math.sin(x*.043+z*.072)*.13;
    const patch=.49+.19*Math.cos(x*.032-z*.05)+.15*Math.sin(x*.12+z*.053)+fleck;
    const light=(k>=w*r&&k<w*(h-r)&&a>=r&&a<w-r)?(field[k+r]-field[k-r]+field[k-w*r]-field[k+w*r])*.061:0;
    base[i]=255*clamp(patch+y*.003,0,1);
    base[i+1]=128+clamp(light,-.31,.26)*220;
    base[i+2]=255*smooth(((Math.abs(z-channels[a])*norm[a]-halfWidth[a])-.35)/3.3);
    base[i+3]=255*coreSnow(y);
  }
  if(!soft)material.onBeforeCompile=s=>{
    s.uniforms.breeze=time;s.uniforms.flow=weather;
    s.fragmentShader='uniform float breeze;uniform vec2 flow;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 q=vMapUv*vec2(${span}.,-${depth}.);
      vec2 t=q-flow*breeze*0.75;
      float shadow=sin(t.x*.044+sin(t.y*.035))*sin(t.y*.051+t.x*.036);
      float field=sin(dot(q,flow)*.4-breeze*2.1+sin(q.y*.18)+cos(q.x*.47));
        diffuseColor.rgb*=1.-.21*smoothstep(.46,.68,shadow)+.045*smoothstep(.6,.85,field);`);
    bedLight(s,time);
  };
  function paint(s,trees){
    mountain.userData.paintSnow(s===seasons[3]);
    const lo=rgb(s.low),hi=rgb(s.high),sand=s===seasons[3]?[198,218,225]:[255,229,160];
    const pic=c.createImageData(w,h),v=pic.data,rnd=random(132);
    const bed=[46,153,178],shallows=[191,222,180];
    for(let i=0;i<base.length;i+=4){
      const b=base[i]/255,f=base[i+2]/255;
      const brightness=1+(base[i+1]-128)/220+(rnd()-.5)*.052;
      const submerged=smooth(-field[i/4]*2.6),depth=smooth(-field[i/4]/1.5);
      for(let a=0;a<3;a++){
        const g=mix(lo[a],hi[a],b);
        const dry=mix(sand[a],mix(g,[236,249,255][a],base[i+3]/255),f);
        const pool=mix(shallows[a],bed[a],depth)*(.92+.2*b);
        v[i+a]=mix(dry,pool,submerged)*brightness;
      }
      v[i+3]=255;
    }
    c.putImageData(pic,0,0);
    c.save();c.translate(w/2,h/2);c.scale(w/span,h/depth);
    for(const {x,z,size} of trees){
      c.fillStyle='rgba(13,65,80,.23)';c.beginPath();
      c.ellipse(x+size*.22,z-size*.17,size*.55,size*.34,-.52,0,Math.PI*2);c.fill();
    }
    c.restore();m.needsUpdate=true;
  }
  return {paint,groundAt,tick(t,wind,p){
    const high=smooth((p.y-310)/460);
    ground.visible=high<1;
    if(!vista){
      vista=alpineVista(scene,soft);
      if(!soft)valleyHaze(vista.material,true);
    }
    landscape(p);
    if(soft&&p.y<550&&beyondValley(p.x,p.z)>1200)
      for(const mesh of nearSea)rippleColors(mesh,t);
    scene.userData.localMist=1-smooth((beyondValley(p.x,p.z)-850)/1150);
    const range=alpineView(mountain,vista,p.y);
    // Crossfade the local grass over the distant valley before releasing
    // the tiles. Keep the player, clouds and nearer slopes depth-tested.
    const blend=smooth((high-.56)/.44);
    for(const m of [material,grass]){
      m.opacity=1-blend;
      const fade=!soft||blend>0;
      if(m.transparent!==fade){
        m.transparent=fade;m.forceSinglePass=true;m.needsUpdate=true;
        m.userData.overValley=m.transparent;
      }
    }
    scene.userData.alpineRange=2800000;
    country(p,wind);time.value=t;weather.value.set(wind.dx,wind.dz);
    return range;
  }};
}

// Broken bands of light drift across both the sand and the stones. They
// stay below the fish, so a bright crest never paints over a swimming fish.
function bedLight(shader,time){
  shader.uniforms.rippleClock=time;
  shader.vertexShader='varying vec3 bedPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    bedPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
  shader.fragmentShader='varying vec3 bedPoint; uniform float rippleClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    if(bedPoint.y<.04){
      float clock=rippleClock*.53;
      vec2 p=bedPoint.xz*vec2(3.45,4.1);
      p+=vec2(sin(p.y*.81+clock)+cos(dot(p,vec2(.51,.42))-clock),
              cos(p.x*.75-clock*.6)+sin(dot(p,vec2(.32,-.52))+clock))*.69;
      vec3 waves=sin(vec3(p.x+clock,p.y-clock*.42,.83*p.x-.7*p.y+clock*.28));
      float band=abs(waves.x+waves.y+waves.z*.81);
      float lens=(1.-smoothstep(.015,.25,band))*(.52+.32*waves.z);
      float pool=.5+.5*sin(.63*p.x+.79*p.y+clock);
      float fade=(1.-smoothstep(13.,54.,1./gl_FragCoord.w))*smoothstep(0.,.52,-bedPoint.y);
      diffuseColor.rgb+=vec3(.107,.172,.145)*fade*(lens+.16*pool);
    }`);
}

// Each reach uses its own seed. The batches stay fixed in world space and
// only nearby reaches are built. Stones never enter the swimming layer.
export function riverStones(start,length,groundAt,soft){
  const rand=random(12817+start*73),positions=[],colors=[],indices=[];
  const tones=[0x739ea2,0x99b9aa,0xb9c6ad,0x8ebfc0,0x7096a1,0x689d99,0xc6bf96,0x91a7b2].map(c=>new T.Color(c));
  function stone(x,z,r){
    const floor=groundAt(x,z);
    const depth=WATER_Y-floor;
    const shore=bank(x,z);
    const ceiling=shore<-1.45+r?-.78:-.26;
    if(floor>ceiling-.07||shore>-r*.7)return;
    const high=Math.min(ceiling-floor,r*(.42+rand()*.44));
    const angle=rand()*Math.PI,c=Math.cos(angle),s=Math.sin(angle),ratio=.57+rand()*.39;
    const n=r>.37?(soft?7:10):(soft?5:7);
    const base=positions.length/3;
    const shadow=r>(soft?.26:.155),stride=shadow?3:2;
    const tone=tones[Math.floor(rand()*tones.length)];
    const light=(1.22-.25*smooth(depth/1.55))*(.85+rand()*.27);
    function vertex(x,y,z,k){
      positions.push(x,y,z);
      colors.push(tone.r*k*light,tone.g*k*light,tone.b*k*light);
    }
    vertex(x-r*.13,floor+high,z+r*.09,1.14);
    for(let i=0;i<n;i++){
      const phi=(i+rand()*.21)*Math.PI*2/n;
      const rad=r*(.87+.17*rand()),u=rad*Math.cos(phi),v=rad*ratio*Math.sin(phi);
      const dx=u*c-v*s,dz=u*s+v*c;
      const sun=(dz-dx)*.24/r;
      vertex(x+dx*.68,floor+high*(.63+rand()*.17),z+dz*.68,.94+sun);
      const foot=shadow?Math.min(ceiling-.01,groundAt(x+dx,z+dz)+.012):floor-.02;
      vertex(x+dx,foot,z+dz,.45+sun*.65);
      if(shadow){
        // A short dark skirt follows the sloping bed, toward the shade.
        const sx=x+dx*1.17+r*.14,sz=z+dz*1.17-r*.11;
        positions.push(sx,Math.min(ceiling,groundAt(sx,sz)+.01),sz);
        colors.push(.028,.228,.262);
      }
      const a=base+1+i*stride,b=base+1+((i+1)%n)*stride;
      indices.push(base,b,a,a,b,b+1,a,b+1,a+1);
      if(shadow)indices.push(a+1,b+1,b+2,a+1,b+2,a+2);
    }
  }
  // Smooth rock clusters along the outer bends with smaller pebbles
  // scattered through the deeper, open channel.
  const clusters=Math.ceil(length*width(start+length*.5)*.21);
  for(let i=0;i<clusters;i++){
    const x=start+rand()*length;
    const side=(rand()<.5?-1:1)*(i%3===0?rand()*.73:.42+rand()*.54);
    const z=channel(x)+side*width(x)*Math.hypot(1,slope(x));
    const r=(i%5===0?.47+rand()*.49:.12+rand()*.34)*(.74+.35*Math.abs(side));
    stone(x,z,r);
    const count=3+Math.floor(rand()*6);
    for(let j=0;j<count;j++){
      const a=rand()*Math.PI*2,d=r*(1.12+rand()*1.7)+.08;
      const size=.042+(.06+.47*r)*rand()**2;
      if(!soft||size>.106)stone(x+d*Math.cos(a),z+d*.79*Math.sin(a),size);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeBoundingSphere();
  return geo;
}

function riverBottom(scene,soft,groundAt,time){
  const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  if(!soft)mat.onBeforeCompile=s=>bedLight(s,time);
  const pieces=new Map(),length=24,range=soft?46:89;
  // Align the riverbed with the original 24 m sections, even at the new edges.
  return p=>{
    const section=Math.floor(p.x/length);
    if(p.y<300&&Math.abs(p.z)<760&&Math.abs(p.x)<HALF_X+300){
      for(let i=section-12;i<=section+12;i++){
        if(pieces.has(i))continue;
        const x=i*length,mid=x+length*.5;
        pieces.set(i,{x,mid,z:channel(mid),reach:range+width(mid),mesh:null});
      }
    }
    for(const [i,part] of pieces){
      if(Math.abs(i-section)>12){
        if(part.mesh){scene.remove(part.mesh);part.mesh.geometry.dispose()}
        pieces.delete(i);continue;
      }
      const d2=(p.x-part.mid)**2+(p.z-part.z)**2+p.y*p.y;
      if(d2>part.reach**2){
        if(part.mesh){
          part.mesh.visible=false;
          if(d2>(part.reach*2)**2){
            scene.remove(part.mesh);part.mesh.geometry.dispose();part.mesh=null;
          }
        }
        continue;
      }
      if(!part.mesh){
        part.mesh=surface(scene,riverStones(part.x,length,groundAt,soft),mat);
        part.mesh.userData.bed=true;
      }
      const blend=smooth((part.reach-Math.sqrt(d2))/(range*.38));
      part.mesh.position.y=blend-1;
      part.mesh.visible=blend>0;
    }
  };
}

function river(scene,soft,groundAt){
  // Only the river within the streamed landscape can be visible. Reuse a
  // single strip in both renderers, sliding it in whole 128 m increments.
  const reachWater=soft?1024:1536,n=reachWater/1.6,g=new T.PlaneGeometry(1,1,n,2);
  const {position:p,uv}=g.attributes;
  let anchor=Infinity;
  function alignWater(player){
    const center=Math.round(player.x/128)*128;
    if(center===anchor)return;
    anchor=center;
    for(let i=0;i<=n;i++){
      const x=center+3.2*i-reachWater,z=channel(x);
      const h=width(x)*Math.sqrt(1+slope(x)**2)+.78;
      for(let b=0;b<3;b++){
        const k=b*(n+1)+i;
        p.setXYZ(k,x,WATER_Y,z+(b-1)*h);
        uv.setX(k,(x+landRadius)/(2*landRadius));
      }
    }
    p.needsUpdate=uv.needsUpdate=true;
    g.computeBoundingSphere();
  }
  const ctx=canvas(1024,192);
  const grad=ctx.createLinearGradient(0,0,0,192);
  for(const [k,c] of [[0,'#e6fff5'],[.045,'#87f4df'],[.2,'#2adccc'],[.53,'#0e9cce'],[.81,'#23cbd6'],[.96,'#7cf7dd'],[1,'#ddfff9']])grad.addColorStop(k,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,1024,192);
  const rand=random(311);
  for(let k=0;k<700;k++){
    const x=rand()*1024,y=rand()*192;
    ctx.fillStyle='rgba(231,255,252,'+(.1+.35*rand())+')';
    ctx.fillRect(x,y,rand()*14+1,.55+rand()*1.35);
  }
  const m=texture(ctx),mat=new T.MeshBasicMaterial({
    map:m,side:T.DoubleSide,transparent:true,opacity:.28,depthWrite:false
  });
  mat.forceSinglePass=true;
  const t={value:0};
  const bottom=riverBottom(scene,soft,groundAt,t);
  if(!soft){
    m.wrapS=T.RepeatWrapping;m.repeat.x=Math.round(landRadius/78);
    mat.onBeforeCompile=s=>{
      s.uniforms.flowTime=t;
      s.fragmentShader='uniform float flowTime;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        vec2 q=vMapUv;
        q.x-=.028*flowTime;
        q.y+=.014*sin(61.*q.x+flowTime)+.009*sin(q.x*114.+q.y*26.);
        vec3 col=texture2D(map,q).rgb;
        float sh=sin(q.y*115.+sin(q.x*56.+flowTime))+cos(q.x*124.+q.y*8.);
        float sparkle=smoothstep(1.93,2.,sh);
        float grazing=1.-smoothstep(.05,.61,cameraPosition.y*gl_FragCoord.w);
        float depth=smoothstep(.01,.35,min(q.y,1.-q.y));
        float refl=smoothstep(.6,.96,sin(33.*q.x+q.y*51.+flowTime)*cos(q.y*57.-q.x*62.));
        diffuseColor.a=clamp(.15+.14*depth+.27*grazing+.23*sparkle+.035*refl,0.,.84);
        diffuseColor.rgb=col+vec3(.52,.6,.58)*sparkle+vec3(.08,.18,.17)*refl;`);
    };
  }
  const sheet=surface(scene,g,mat);
  if(!soft){
    const flow=mat.onBeforeCompile;
    mat.onBeforeCompile=s=>{
      flow(s);
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        diffuseColor.a*=1.-smoothstep(295.,770.,1./gl_FragCoord.w);
        #include <opaque_fragment>`);
    };
  }
  sheet.renderOrder=100.85;sheet.userData.waterSheet=true;
  // One dynamic mesh for all the glints, on CPU and GPU alike.
  const reach=CORE_X+44,nFoam=soft?210:430;
  const foam=Array.from({length:nFoam},()=>({x:rand()*2*reach,d:rand()*1.91-.955,size:.5+rand()*2.7}));
  const glints=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(nFoam*12),3);
  glints.setAttribute('position',a.setUsage(T.DynamicDrawUsage));
  const index=[];
  for(let j=0;j<4*nFoam;j+=4)index.push(j,j+2,j+1,j+2,j+3,j+1);
  glints.setIndex(index);
  const shine=surface(scene,glints,new T.MeshBasicMaterial({color:0xd2fff7,side:T.DoubleSide}));
  shine.frustumCulled=false;
  return (time,player)=>{
    t.value=time;
    sheet.visible=Math.abs(player.x)<HALF_X+500&&Math.abs(player.z)<2200;
    if(sheet.visible)alignWater(player);
    bottom(player);
    shine.visible=Math.abs(player.x)<reach+900&&Math.abs(player.z)<850&&player.y<500;
    if(!shine.visible)return;
    let j=0;
    for(const f of foam){
      const phase=f.x+time*2.5;
      const x=phase-Math.round((phase-player.x)/(2*reach))*2*reach,dy=slope(x),length=Math.sqrt(1+dy*dy);
      const z=channel(x)+f.d*width(x)*length;
      const w=f.size*(.32+.18*Math.sin(time*3+x))/length,h=.053/length;
      a.setXYZ(j++,x-w,.105,z-dy*w);a.setXYZ(j++,x-h*dy,.105,z+h);
      a.setXYZ(j++,x+h*dy,.105,z-h);a.setXYZ(j++,x+w,.105,z+dy*w);
    }
    a.needsUpdate=true;
  };
}

// Only the crown within reach needs individual folded leaves. Share the
// forest palette so these catch the same seasonal colours as the tree.
function perchFoliage(scene,colors){
  const points=[],bands=[],rnd=random(5379);
  for(let i=0;i<26;i++){
    const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a);
    const len=.62+rnd()*.39,spread=.12+rnd()*.14,tip=.39+rnd()*.28;
    const at=(r,h,w=0)=>[dx*r+dz*w,h,dz*r-dx*w];
    const root=at(.02,-.13),mid=at(.54*len,.71*tip),end=at(len,tip,rnd()*.16-.08);
    for(const side of [-1,1]){
      const edge=at(.56*len,.49*tip,spread*side);
      points.push(...root,...edge,...mid,...mid,...edge,...end);
      const light=side>0?2:1;
      bands.push(light-1,light-1,light-1,light,light+1,light+1);
    }
  }
  const geo=new T.BufferGeometry(),uv=new T.BufferAttribute(new Float32Array(bands.length*2),2);
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',uv);
  const leaves=surface(scene,geo,new T.MeshBasicMaterial({map:colors,side:T.DoubleSide}));
  leaves.visible=false;
  let tree=null,growth=0;
  return (p,dt,t,gust)=>{
    const near=p.perch||p.branch;
    if(near&&near!==tree){
      tree=near;growth=0;
      bands.forEach((b,i)=>uv.setXY(i,((tree.pine?9:tree.kind)*4+b+.5)/64,.5));
      uv.needsUpdate=true;
    }
    if(!tree)return;
    growth=mix(growth,near?1:0,1-Math.exp(-dt*9));
    if(!near&&growth<.01){tree=null;leaves.visible=false;return}
    leaves.visible=true;
    leaves.position.set(tree.x,tree.perchY,tree.z);
    const r=growth*(tree.pine?.82:1.14);
    leaves.scale.set(r,growth*(1+.075*gust*Math.sin(t*4)),r);
    leaves.rotation.z=.058*gust*Math.sin(2.8*t);
  };
}

// Each tree shares an indexed shape with its species and level of detail.
// Keep the crown height and trunk fixed while simplifying the outline.
export function treeShape(kind,level,soft){
  const far=level===2,near=level===0;
  const sides=near?(soft?10:16):far?(soft?5:7):8;
  const pos=[],normals=[],uv=[],colors=[],indices=[];
  const n=new T.Vector3();
  function add(shape,x,y,z,w,h,d,tone,brightness=1){
    const {position:p,normal}=shape.attributes,base=pos.length/3;
    for(let i=0;i<p.count;i++){
      pos.push(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*d);
      n.fromBufferAttribute(normal,i);n.set(n.x/w,n.y/h,n.z/d).normalize();
      normals.push(n.x,n.y,n.z);
      // In the CPU renderer interpolate the palette vertically for soft
      // shading, instead of drawing a single colour per triangle.
      uv.push((tone*4+2.5)/64,soft?.5+.45*n.y-.12*n.x+.08*n.z:.5);
      const k=brightness*1.06;
      colors.push(k,k,k);
    }
    for(const index of shape.index.array)indices.push(base+index);
  }
  add(new T.CylinderGeometry(.64,1,2,near?9:5,1,true),0,.22,0,.063,.32,.063,6,.83);
  if(kind===5){
    const profile=far?[[0,-1],[1,-.72],[.58,.18],[0,1]]:
      near&&!soft?[[0,-1],[.5,-.97],[.8,-.91],[.94,-.83],[1,-.67],[.92,-.45],[.78,-.22],[.58,.14],[.37,.57],[.23,.83],[.14,.95],[0,1]]:
      [[0,-1],[.82,-.91],[1,-.67],[.86,-.33],[.5,.27],[.21,.87],[0,1]];
    const tier=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),sides);
    const p=tier.attributes.position;
    if(near){
      for(let i=0;i<p.count;i++){
        const wave=Math.cos(6*Math.atan2(p.getX(i),p.getZ(i)));
        const h=p.getY(i);
        p.setY(i,h-.018*wave*(1-h)*Math.hypot(p.getX(i),p.getZ(i)));
      }
      tier.computeVertexNormals();
    }
    add(tier,0,.463,0,.321,.298,.312,5,.88);
    if(!far)add(tier,0,.647,0,.272,.274,.269,5,1.15);
    add(tier,0,far?.775:.849,0,far?.25:.196,far?.295:.221,far?.25:.197,9,1.02);
  }else{
    const ball=new T.SphereGeometry(1,sides,near?(soft?6:10):far?4:5);
    const width=far?.39:.3;
    add(ball,0,far?.697:.744,0,width,far?.343:.296,width,kind,1.06);
    const count=far?0:near?6:4;
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count+kind*.74,r=(near?.175:.194)+.026*Math.cos(a*3.6);
      add(ball,.214*Math.cos(a),.633+.061*Math.sin(a*2.51),.208*Math.sin(a),r*1.09,r,r,kind,.91+.098*Math.cos(a+2.5));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeBoundingSphere();
  return g;
}

function roundedForest(scene,soft,trees,colors,sway){
  const material=soft?new T.MeshBasicMaterial({map:colors,vertexColors:true}):
    new T.MeshLambertMaterial({map:colors,vertexColors:true,emissive:0x1a2a28});
  if(!soft)material.onBeforeCompile=s=>{
    s.uniforms.wind=sway;
    s.vertexShader='uniform vec3 wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 trunk=instanceMatrix[3].xyz;
      float gust=.55+.45*sin(wind.z+trunk.x*.15+trunk.z*.18);
      vec3 offset=vec3(wind.x,0.,wind.y)*gust*smoothstep(.25,.9,position.y);
      transformed+=offset*mat3(instanceMatrix)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);`);
  };
  const groups=new Set(),batches=[],tr=new T.Object3D(),species=[];
  for(let kind=0;kind<6;kind++){
    const list=trees.filter(t=>t.kind===kind);
    const shapes=[0,1,2].map(level=>treeShape(kind,level,soft));
    const levels=soft?null:shapes.map(shape=>{
      const mesh=new T.InstancedMesh(shape,material,list.length+2600);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;mesh.count=0;
      scene.add(mesh);batches.push(mesh);return mesh;
    });
    species.push({shapes,levels});
    for(const t of list)add(t);
  }
  function add(t){
      const {shapes,levels}=species[t.kind];
      tr.position.set(t.x,t.h-t.size-1.4,t.z);
      tr.scale.setScalar(t.size);tr.rotation.y=t.x*.81+t.z*.67;tr.updateMatrix();
      const mesh=soft?surface(scene,shapes[2],material):null;
      if(mesh){mesh.matrixAutoUpdate=false;mesh.matrix.copy(tr.matrix)}
      const center=new T.Vector3(t.x,tr.position.y+t.size*.55,t.z);
      const entry={mesh,shapes,levels,matrix:tr.matrix.clone(),bounds:new T.Sphere(center,t.size*.71+.62),size:t.size,level:2};
      groups.add(entry);
      return entry;
  }
  const proj=new T.Matrix4(),frustum=new T.Frustum(),lod=new T.Matrix4(),scale=new T.Vector3();
  function draw(camera){
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const batch of batches)batch.count=0;
    for(const t of groups){
      const d2=t.bounds.center.distanceToSquared(camera.position);
      const reach=soft?430:810;
      const visible=d2<reach*reach&&frustum.intersectsSphere(t.bounds);
      if(t.mesh)t.mesh.visible=visible;
      if(!visible)continue;
      // Hysteresis keeps a hovering bird from flickering between meshes.
      const r=t.size*(soft?3.6:5.6);
      const near=r*(t.level===0?1.16:1),mid=r*(t.level===2?2.7:3.08);
      t.level=d2<near*near?0:d2<mid*mid?1:2;
      // Thin distant crowns into the haze before retiring the batch.
      // Only the drawing matrix changes. Trunks and perches stay fixed.
      const fade=smooth((1-Math.sqrt(d2)/reach)/.32);
      const matrix=fade<1?lod.copy(t.matrix).scale(scale.setScalar(fade)):t.matrix;
      if(soft){
        t.mesh.geometry=t.shapes[t.level];t.mesh.matrix.copy(matrix);t.mesh.matrixWorldNeedsUpdate=true;
      }
      else{
        const batch=t.levels[t.level];
        if(batch.count<batch.instanceMatrix.count)batch.setMatrixAt(batch.count++,matrix);
      }
    }
    for(const batch of batches){
      batch.visible=batch.count>0;
      if(!batch.visible)continue;
      batch.instanceMatrix.clearUpdateRanges();
      batch.instanceMatrix.addUpdateRange(0,batch.count*16);
      batch.instanceMatrix.needsUpdate=true;
    }
  }
  return {draw,add,remove(entry){groups.delete(entry);if(entry.mesh)scene.remove(entry.mesh)}};
}

// Palette lookup keeps entire groves in a handful of draw calls. A single
// shared colour change updates every leaf in the valley at the next season.
function woodland(scene,soft,groundAt){
  const ctx=canvas(64,64),colors=texture(ctx);
  const foliage=perchFoliage(scene,colors);
  colors.magFilter=colors.minFilter=T.NearestFilter;colors.generateMipmaps=false;
  const mat=new T.MeshBasicMaterial({map:colors,side:T.DoubleSide});
  const sway={value:new T.Vector3()};
  const rnd=random(719),tiles=new Map(),trees=[],grid=new Map();
  const key=(x,z)=>Math.floor(x/12)+Math.floor(z/12)*4096;
  const icosa=new T.IcosahedronGeometry(1,0);
  const triA=new T.Vector3(),triB=new T.Vector3(),triC=new T.Vector3();
  const light=new T.Vector3(-.48,.81,.34).normalize();
  function part(geom,x,y,z,w,h,d,shade){
    const id=Math.floor(x/88)+Math.floor(z/88)*32;
    if(!tiles.has(id))tiles.set(id,{v:[],u:[]});
    const {v,u}=tiles.get(id),p=geom.attributes.position;
    for(let i=0;i<p.count;i+=3){
      triA.fromBufferAttribute(p,i);triB.fromBufferAttribute(p,i+1);triC.fromBufferAttribute(p,i+2);
      for(const a of [triA,triB,triC])v.push(x+a.x*w,y+a.y*h,z+a.z*d);
      const dot=triB.sub(triA).cross(triC.sub(triA)).normalize().dot(light);
      const k=dot<-.15?0:dot<.29?1:dot<.68?2:3;
      const col=(shade*4+k+.5)/64;u.push(col,.5,col,.5,col,.5);
    }
  }
  function register(obj,remove=false){
    const {x,z}=obj;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const id=key(x+12*i,z+12*j);
      if(remove){
        const cell=grid.get(id),index=cell?.indexOf(obj)??-1;
        if(index>=0)cell.splice(index,1);
        if(!cell?.length)grid.delete(id);
        continue;
      }
      if(!grid.has(id))grid.set(id,[]);
      grid.get(id).push(obj);
    }
  }
  function tree(x,z,size,kind,extra=null,planted=false){
    if(onRoad(x,z,size*.42+1.5))return;
    const y=groundAt(x,z);
    // Reject sea and shallows before adding either meshes or colliders.
    if(y<DRY_LAND)return;
    // Thin the forest gradually as the hills rise. The trees and their
    // collision volumes share the same elevation and deterministic cutoff.
    const alpine=extra&&snowfield.height(x,z)>0;
    if(alpine&&y>147)kind=5;
    const limit=alpine?370+size*18:extra?(kind===5?222:147):56;
    if(clearing(x,z)<21||nearby(x,z,16)||atPort(x,z)||bank(x,z)<4||y>limit||extra&&!planted&&villageAt(x,z,48))return;
    if(!planted&&nearLocal(x,z,size*.42+3.4))return;
    const pine=kind===5;
    const crown=y+size*(pine?1.07:1.04);
    const obj={x,z,size,r:size*(pine?.33:.42)+1.5,h:y+size+1.4,
      perchY:crown-(pine?.45:.32),pine,kind};
    // A trunk outside a yard can still shade the entire approach with its crown.
    const yard=nearby(x,z,23);
    if(yard){
      const landing=visitRoute(yard);
      if(Math.hypot(x-landing.x,z-landing.z)<obj.r+1.4)return;
    }
    if(extra)extra.push({obj,entry:forest.add(obj)});
    else trees.push(obj);
    register(obj);
  }
  for(let n=0;n<110;n++){
    const cx=rnd()*780-390,cz=rnd()*600-300;
    const pine=cz< -105||rnd()<.28,kind=Math.floor(rnd()*5);
    for(let j=0;j<13;j++){
      const x=cx+64*(rnd()-.5),z=cz+48*(rnd()-.5);
      const h=4.5+rnd()*8.7;
      const k=pine?5:(j%4?kind:(kind+2)%5);
      if(!soft||j<7)tree(x,z,h,k);
    }
  }
  for(let i=0;i<160;i++){
    const x=rnd()*710-355,z=channel(x)+(i%2?1:-1)*(width(x)*Math.sqrt(1+slope(x)**2)+3+rnd()*12);
    if(i%3===0)tree(x,z,5.3+rnd()*4.5,i%5);
    else{
      const r=.6+rnd()*1.75;
      if(onRoad(x,z,r+1.1))continue;
      part(icosa,x,groundAt(x,z)+r*.27,z,r,r*.72,r*.87,7);
      trees.push({x,z,size:r*1.6});
      register({x,z,r:r+1.1,h:groundAt(x,z)+r});
    }
  }
  // Append to the original forest without disturbing any old tree or nest.
  for(let n=0;n<310;n++){
    const cx=(rnd()*2-1)*(CORE_X+40),cz=(rnd()*2-1)*(CORE_Z+38);
    if(Math.abs(cx)<375&&Math.abs(cz)<288)continue;
    const pine=cz< -280||rnd()<.27,kind=Math.floor(rnd()*5);
    for(let j=0;j<13;j++){
      const x=cx+76*(rnd()-.5),z=cz+62*(rnd()-.5),size=5+rnd()*8.4;
      if((!soft||j<7)&&(Math.abs(x)>354||Math.abs(z)>268))tree(x,z,size,pine?5:(j%4?kind:(kind+2)%5));
    }
  }
  for(let i=0;i<140;i++){
    const x=(i%2?1:-1)*mix(365,CORE_X+32,rnd());
    const z=channel(x)+(i%4<2?1:-1)*(width(x)*Math.hypot(1,slope(x))+7+rnd()*13);
    if(i%3)tree(x,z,4.5+rnd()*5,i%5);
    else{
      const r=.7+rnd()*1.65,y=groundAt(x,z);
      if(onRoad(x,z,r+1.1))continue;
      part(icosa,x,y+r*.27,z,r,r*.72,r*.87,7);
      trees.push({x,z,size:r*1.6});register({x,z,r:r+1.1,h:y+r});
    }
  }
  const forest=roundedForest(scene,soft,trees,colors,sway),drawTrees=forest.draw;
  // The same seed and candidate order on every visit keeps trees and
  // their collision volumes in sync, including after restoring a nest.
  const woods=new Map(),size=168;
  let lastX=Infinity,lastZ=Infinity;
  function streamTrees(p){
    if(p.y>620||Math.abs(p.x-lastX)<36&&Math.abs(p.z-lastZ)<36)return;
    lastX=p.x;lastZ=p.z;
    const reach=soft?500:884;
    const needed=new Set();
    for(let i=Math.floor((p.x-reach)/size);i<=Math.floor((p.x+reach)/size);i++)
    for(let j=Math.floor((p.z-reach)/size);j<=Math.floor((p.z+reach)/size);j++){
      const x0=(i+.5)*size,z0=(j+.5)*size;
      if(Math.hypot(x0-p.x,z0-p.z)>reach+124)continue;
      const id=i+j*512;needed.add(id);
      if(woods.has(id))continue;
      // Keep established trees in place while giving the new tiles distinct seeds.
      const seed=Math.abs(i)<=39&&Math.abs(j)<=32?i+j*128:id+50000;
      const extra=[],r=random(Math.imul(seed+7500,1971621));
      woods.set(id,extra);
      // Orchard groups frame the houses without blocking the landing paths.
      for(const v of villages){
        if(Math.abs(v.x-x0)>size/2+60||Math.abs(v.z-z0)>size/2+60)continue;
        for(const sign of [-1,1])for(const [k,[a,b,h]] of orchard.entries()){
          const x=v.x+sign*a,z=v.z+b;
          if(Math.floor(x/size)!==i||Math.floor(z/size)!==j)continue;
          const kind=[5,k%2?5:3,k%3?2:1,k%2?3:4,k%3?4:2,k%4?0:1][v.id];
          tree(x,z,h+(sign<0?k%3:0),kind,extra,true);
        }
      }
      const area=region(x0,z0),clusters=area===7?2:area===2?8:5;
      for(let a=0;a<clusters;a++){
        const cx=i*size+r()*size,cz=j*size+r()*size;
        const kind=area===2||area===0?5:area===8&&r()<.72?1:area===6?2:Math.floor(r()*6);
        for(let b=0;b<7;b++){
          const x=cx+(r()-.5)*59,z=cz+(r()-.5)*53,h=4.5+r()*9.5;
          if((soft&&b>=4)||Math.abs(x)<=CORE_X+35&&Math.abs(z)<=CORE_Z+35)continue;
          tree(x,z,h,kind,extra);
        }
      }
    }
    for(const [id,extra] of woods)if(!needed.has(id)){
      for(const {obj,entry} of extra){register(obj,true);forest.remove(entry)}
      woods.delete(id);
    }
  }
  const groves=[];
  for(const {v,u} of tiles.values()){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
    g.computeBoundingSphere();
    const mesh=surface(scene,g,mat);
    groves.push({mesh,center:g.boundingSphere.center,range:(g.boundingSphere.radius+(soft?388:745))**2});
  }
  function paint(s){
    const frost=s.name==='冬';
    const palette=[...s.leaves,frost?'#52798c':'#197653','#84533a',frost?'#deedfa':'#91a59c','#fff',frost?'#edfaff':'#37996a'];
    palette.forEach((v,i)=>{
      const c=rgb(v);
      for(let j=0;j<4;j++){
        const tint=f=>'rgb('+c.map((v,k)=>Math.round(v*[.67,.83,1,1.1][j]*f+(j<2?k*9:6))).join(',')+')';
        if(soft&&j===2){
          const shade=ctx.createLinearGradient(0,0,0,64);
          shade.addColorStop(0,tint(1.11));shade.addColorStop(.5,tint(.94));shade.addColorStop(1,tint(.68));
          ctx.fillStyle=shade;
        }else ctx.fillStyle=tint(1);
        ctx.fillRect(i*4+j,0,1,64);
      }
    });
    colors.needsUpdate=true;
  }
  return {trees,paint,drawTrees,tick(time,w,gust,p,dt){
      streamTrees(p);
      sway.value.set(w.dx*gust*.38,w.dz*gust*.38,time*2.1);
      for(const {mesh,center,range} of groves)mesh.visible=(center.x-p.x)**2+(center.z-p.z)**2<range;
      foliage(p,dt,time,gust);
    },
    perchAt(x,z,top){
      const all=grid.get(key(x,z));
      if(all)for(const tree of all){
        if(tree.perchY===undefined||tree.h!==top)continue;
        if(Math.abs(tree.x)>HALF_X||Math.abs(tree.z)>HALF_Z)continue;
        if(Math.hypot(x-tree.x,z-tree.z)>tree.size*.32+.92)continue;
        // Leave room for the head when crowns overlap.
        if(this.above(tree.x,tree.z,null,tree)>tree.h+.04)continue;
        return tree;
      }
      return null;
    },
    above(x,z,hiddenHouse=null,skipTree=null){
      let height=Math.max(0,groundAt(x,z),bridgeTop(x,z,true));
      const house=nearby(x,z,10);if(house&&house!==hiddenHouse)height=Math.max(height,roof(house,x,z,.53));
      const all=grid.get(key(x,z));
      if(all)for(const t of all){
        const dd=(t.x-x)**2+(t.z-z)**2;
        if(t!==skipTree&&dd<t.r**2)height=Math.max(height,t.h);
      }
      return height;
    }};
}


// Integrate a short segment of each camera ray through the actual moving
// puffs. Only nearby clouds use this small density buffer. The two planes
// leave Miaowl legible in front of the denser, distant vapour.
function mist(scene,clouds,soft,white,flow,detail,simple,alpine){
  const w=soft?96:144,h=soft?72:96,data=new Uint8Array(w*h*4);
  const map=new T.DataTexture(data,w,h);
  map.magFilter=map.minFilter=T.LinearFilter;map.colorSpace=T.SRGBColorSpace;
  const quad=new T.PlaneGeometry(2,2);
  function layer(order,opacity){
    const o=surface(scene,quad,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false,opacity}));
    o.userData.cloudLayer=order===12?'back':'front';
    o.frustumCulled=false;o.visible=false;o.renderOrder=order;return o;
  }
  const back=layer(12,1),front=layer(13,.23);
  // The visible outline and the mist use the same ellipsoid radii.
  const edge=white.clone();edge.transparent=true;edge.depthWrite=false;
  edge.userData.cloudEdge=true;
  const vapour=alpine.clone();vapour.depthWrite=false;vapour.userData.cloudEdge=true;
  if(!soft)for(const mat of [white,edge,alpine,vapour]){
    mat.customProgramCacheKey=()=>mat.depthWrite?'cloud-far':'cloud-near';
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying float facing;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        mat3 axes=mat3(instanceMatrix);
        vec3 n=normal/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
        facing=dot(normalize(normalMatrix*axes*n),normalize(-mvPosition.xyz));`);
      shader.fragmentShader='varying float facing;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=1.-smoothstep(0.,.54,facing);
        outgoingLight=mix(outgoingLight,vec3(1.,.968,1.),.26*rim);
        // Never punch holes in overlapping puffs by writing transparent
        // pixels to the depth buffer. The near material has no depth writes.
        ${mat.depthWrite?'':'diffuseColor.a*=smoothstep(0.,.27,facing)*smoothstep(4.,23.,1./gl_FragCoord.w);'}
        #include <opaque_fragment>`);
    };
  }
  const near=[],basis=new T.Matrix4(),direction=new T.Vector3();
  return function draw(camera,p){
    const eye=camera.position;
    vapour.opacity=alpine.opacity;
    near.length=0;
    let inside=0;
    for(const g of clouds){
      if(!g.visible)continue;
      const size=g.userData.size;
      const dist2=g.position.distanceToSquared(eye);
      const local=dist2<(size*3.9+39)**2;
      const fine=dist2<(size*(g.userData.fine?15:13))**2;
      if(fine!==g.userData.fine){
        g.userData.fine=fine;
        const geometry=fine?detail:simple;
        if(soft)for(const o of g.children)o.geometry=geometry;
        else g.geometry=geometry;
      }
      if(local!==g.userData.local){
        g.userData.local=local;
        const mat=g.userData.bank?(local?vapour:alpine):(local?edge:g.userData.fading?g.userData.haze:white);
        // Nearby puffs stop writing depth. Composite them over the sky
        // and ridges, just before the two layers of in-cloud vapour.
        const order=local?103:g.userData.bank||g.userData.fading?102:0;
        g.renderOrder=order;
        if(soft)for(const o of g.children){
          o.material=mat;o.userData.glass=order>0;o.renderOrder=order;
        }else g.material=mat;
      }
      if(!local)continue;
      const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);
      for(const puff of g.userData.puffs){
        const x=g.position.x+c*puff.x+s*puff.z,y=g.position.y+puff.y,z=g.position.z-s*puff.x+c*puff.z;
        const {rx,ry,rz}=puff;
        const dx=p.x-x,dy=p.y+1-y,dz=p.z-z;
        const radius=Math.hypot((c*dx-s*dz)/rx,dy/ry,(s*dx+c*dz)/rz);
        inside=Math.max(inside,1-smooth((radius-.64)/.36));
        const ex=eye.x-x,ey=eye.y-y,ez=eye.z-z;
        if(ex*ex+ey*ey+ez*ez>(Math.max(rx,ry,rz)+33)**2)continue;
        // In the ellipsoid's local frame the puff is a unit sphere.
        const ix=1/rx,iy=1/ry,iz=1/rz;
        puff.ox=(c*ex-s*ez)*ix;puff.oy=ey*iy;puff.oz=(s*ex+c*ez)*iz;
        puff.k=puff.ox**2+puff.oy**2+puff.oz**2-1;
        puff.ux=c*ix;puff.uz=-s*ix;puff.vy=iy;puff.wx=s*iz;puff.wz=c*iz;
        near.push(puff);
      }
    }
    scene.userData.cloud=inside;
    back.visible=front.visible=false;
    if(!near.length)return;
    const tan=Math.tan(camera.fov*Math.PI/360),wide=tan*camera.aspect;
    basis.makeRotationFromQuaternion(camera.quaternion);
    const m=basis.elements;
    // Anchor wisps to the moving cloud, so the player sees them slide past
    // even when hovering. The density buffer is reused for both depths.
    const xx=eye.x-flow.x,yy=eye.y,zz=eye.z-flow.z;
    let any=false;
    for(let j=0,k=0;j<h;j++){
      const v=tan*((2*j+1)/h-1);
      for(let i=0;i<w;i++,k++){
        const u=wide*((2*i+1)/w-1),d=1/Math.sqrt(1+u*u+v*v);
        const x=(u*m[0]+v*m[4]-m[8])*d,y=(u*m[1]+v*m[5]-m[9])*d,z=(u*m[2]+v*m[6]-m[10])*d;
        let density=0;
        for(let n=0;n<near.length;n++){
          const a=near[n],vx=x*a.ux+z*a.uz,vy=y*a.vy,vz=x*a.wx+z*a.wz;
          const q=vx*vx+vy*vy+vz*vz,b=vx*a.ox+vy*a.oy+vz*a.oz;
          const disc=b*b-q*a.k;
          if(disc<=0)continue;
          const span=Math.sqrt(disc),start=Math.max(0,(-b-span)/q),end=Math.min(32,(-b+span)/q);
          if(end<=start)continue;
          // Use the longest interval, avoiding hard seams where puffs overlap.
          density=Math.max(density,(end-start)*smooth(disc/(q*.42))*(1-smooth((start-4)/24)));
        }
        const pixel=k*4;
        if(density<=.001){data[pixel+3]=0;continue}
        any=true;
        const dx=xx+11*x,dy=yy+11*y,dz=zz+11*z;
        const wave=Math.sin(dx*.31+dy*.57-dz*.21)+.56*Math.sin(dy*1.36+dz*.47+.72*Math.sin(.77*dx));
        const a=1-Math.exp(-density*(.133+.032*wave));
        const light=clamp(.36+.34*j/h+.19*a+.12*wave,0,1);
        data[pixel]=179+76*light;data[pixel+1]=213+42*light;data[pixel+2]=253;data[pixel+3]=Math.round(a*248);
      }
    }
    if(!any)return;
    // Alpine terrain is drawn over the far sky at orders 100.5 and 101.
    back.renderOrder=eye.y>310?104:12;front.renderOrder=back.renderOrder+1;
    map.needsUpdate=true;
    const distance=direction.set(p.x,p.y+1,p.z).distanceTo(eye);
    front.material.opacity=.04+.28*inside;
    for(const o of [back,front]){
      const d=o===back?distance+2:1;
      o.position.set(0,0,-d).applyQuaternion(camera.quaternion).add(eye);
      o.quaternion.copy(camera.quaternion);o.scale.set(d*wide*1.004,d*tan*1.004,1);
      o.visible=true;
    }
  };
}

// Multi-layer ridges and moving cumulus share the wind vector with the grass.
function sky(scene,soft,ground){
  const dome=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{daylight:{value:scene.userData.daylight.position},zenith:{value:new T.Color(0x1588e6)},sunMap:{value:solarTexture}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
    fragmentShader:`varying vec3 ray;uniform vec3 zenith,daylight;
      ${solarShader}
      void main(){
        vec3 d=normalize(ray);
        float sun=max(0.,dot(d,daylight));
        vec3 sky=mix(vec3(.78,.97,1.),zenith,smoothstep(-.12,.56,d.y));
        sky+=pow(sun,25.)*vec3(.23,.20,.08);
        vec4 glare=solarDisc(d,daylight,1.);
        gl_FragColor=vec4(sky*(1.-glare.a)+glare.rgb,1.);
      }`
  });
  if(!soft){
    const ball=surface(scene,new T.SphereGeometry(1320,28,16),dome);
    ball.frustumCulled=false;ball.renderOrder=-8;
  }
  // The continuous alpine panorama already extends beyond the map. The
  // old vertical boundary strips left a blue line through distant ridges.
  return cloudBank(scene,soft);
}
// A small gradient makes the underside lilac and the sunlit crest warm
// white. Coordinates follow smooth normals even on the low-detail mesh.
function cloudShape(sides){
  const ball=new T.SphereGeometry(1,sides,Math.round(sides*.65));
  ball.userData.cloudPuff=true;
  const {position:p,uv}=ball.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.018*Math.sin(6*x+z)*Math.cos(5*y+3*z)+.012*Math.cos(9*z-3*x)*Math.sin(6*y);
    p.setXYZ(i,x*r,y*r,z*r);
    uv.setXY(i,.5,.5+.41*y-.12*x+.083*z);
  }
  ball.computeBoundingSphere();
  return ball;
}
export function cloudBank(scene,soft){
  const rand=random(610);
  const puff=cloudShape(soft?12:24),simple=cloudShape(soft?8:12);
  const data=new Uint8Array(64*4);
  for(let j=0;j<64;j++){
    const t=j/63,light=smooth((t-.06)/.72),blush=4*light*(1-light);
    data.set([211+44*light+6*blush,220+34*light,251+3*blush-4*light,255],j*4);
  }
  const ramp=new T.DataTexture(data,1,64);
  ramp.colorSpace=T.SRGBColorSpace;ramp.magFilter=ramp.minFilter=T.LinearFilter;ramp.needsUpdate=true;
  // The ground fog ends well below the cloud deck. Let the clouds have
  // their own draw distance, independent of the terrain fog and haze.
  const white=new T.MeshBasicMaterial({map:ramp,toneMapped:false,fog:false});
  // Draw the high banks after the distant terrain, retaining its depth so
  // each ridge occludes the clouds beyond it. Reuse the valley's puff mesh.
  const alpine=new T.MeshLambertMaterial({map:ramp,fog:false,transparent:true});
  // x and z relative to the summit, altitude and puff radius in metres.
  // Leave the south-facing run clear, with broken banks over the river below.
  const banks=[
    [-2540,9510,3970,322],[1550,9180,4800,385],[3830,10260,5050,273],
    [-6540,8870,1550,480],[5750,8810,-1510,374],[-960,9270,-5350,470],
    [-1750,7140,3800,190],[2910,6960,5820,285],[-3890,6500,6270,352],
    [-385,5110,5670,155],[1430,4760,6590,180],[-1960,4220,7140,285],
    [4230,3850,8110,390],[-5370,3430,8900,446],[130,3230,9860,340],
    [-2940,2140,10990,415],[3300,1840,12800,568],[-6790,1940,14800,510],
    [890,1980,7520,122],[-1060,1580,7860,173],[290,1460,8680,135],
    [2500,1510,8960,236],[-2960,1420,8040,214],[-480,1320,7400,87],
    [6900,3270,6400,410],[8970,4900,3080,345],[12560,2540,-1160,430],
    [7800,5580,-3580,405],[3620,5170,-6820,365],[-3750,5840,-5080,392],
    [-7230,5090,-3860,290],[-7250,4300,4500,333]
  ];
  const clouds=[],transform=new T.Object3D();
  // A wide footprint keeps clouds in view from the ground and leaves
  // space for the wrap to fade out, even at cruise speed.
  const reachX=soft?6600:8300,reachZ=soft?5600:7100;
  const valleyCount=scene.userData.japan?(soft?54:86):(soft?106:170);
  const ridgeCount=scene.userData.japan?0:banks.length;
  for(let k=0;k<valleyCount+ridgeCount;k++){
    const bank=banks[k-valleyCount],mat=bank?alpine:white;
    const g=soft?new T.Group():new T.InstancedMesh(puff,mat,11);scene.add(g);
    g.userData.puffs=[];
    const high=!bank&&k%3===2;
    const flat=bank?.48+.31*rand():high?.56:1;
    const size=bank?bank[3]:high?125+rand()*115:62+rand()*78;
    if(bank){
      g.userData.bank=bank;
      g.position.set(summit.x+bank[0],bank[1],summit.z+bank[2]);
      g.visible=false;g.renderOrder=102;
    }else{
      // Place the *bottom* of the main ellipsoid on the cloud base.
      // Its centre is .53 radii up, with a vertical radius of .98.
      const x=(rand()*2-1)*reachX;
      const base=high?3100+rand()*1500:lowCloudBase+rand()*450;
      const z=(rand()*2-1)*reachZ;
      g.position.set(x,base+.45*size*flat,z);
      g.userData.middle=high;
    }
    function billow(x,y,z,rx,ry,rz){
      const o=soft?surface(g,puff,mat):transform;
      y*=flat;ry*=flat;
      if(bank&&soft){o.userData.glass=true;o.renderOrder=102}
      const index=g.userData.puffs.length;
      g.userData.puffs.push({x,y,z,rx,ry,rz});
      o.position.set(x,y,z);o.scale.set(rx,ry,rz);
      if(!soft){o.updateMatrix();g.setMatrixAt(index,o.matrix)}
    }
    for(let i=0;i<8;i++){
      const r=size*(i===0?1:.42+.48*rand());
      const x=i===0?0:(rand()-.5)*size*3.8,z=(rand()-.5)*size*1.4;
      if(soft&&i>=5)continue;
      billow(x,r*.53,z,r*(i?1.24:1.32),r*(i?.79:.98),r*1.13);
    }
    // Use a separate variation for the small tufts so cloud locations
    // and the wind pattern stay identical to the original valley.
    const core=g.userData.puffs[0];
    for(let j=0;j<(soft?2:3);j++){
      const a=k*2.4+j*2.094,r=size*(.37+.088*Math.sin(3*k+j));
      billow(size*.88*Math.cos(a),size*(1.01+.13*Math.sin(4*a)),core.z+size*.72*Math.sin(a),r*1.37,r*1.16,r*1.25);
    }
    g.rotation.y=bank?(rand()-.5)*1.45:.36+rand()*.74;
    g.userData.size=size;clouds.push(g);
  }
  const flow={x:0,z:0};
  return {draw:mist(scene,clouds,soft,white,flow,puff,simple,alpine),tick(dt,wind,force,p={x:0,z:0},range=0){
    const drift=dt*(1+force*.55)*wind.v*.52;
    flow.x+=wind.dx*drift;flow.z+=wind.dz*drift;
    alpine.opacity=range;
    const count=[70,82,68,54][seasons.indexOf(wind)];
    clouds.forEach((g,i)=>{
      if(g.userData.bank){
        g.visible=range>0;
        if(!g.visible)return;
        // Ridge clouds drift in the seasonal wind, staying over their valley.
        const [x,,z,r]=g.userData.bank;
        g.position.x=summit.x+x+.8*r*Math.sin(flow.x/r+i*.7);
        g.position.z=summit.z+z+.6*r*Math.sin(flow.z/r+i*.5);
        return;
      }
      g.visible=i%82<count;
      g.position.x+=wind.dx*drift;
      g.position.x-=2*reachX*Math.round((g.position.x-p.x)/(2*reachX));
      g.position.z+=wind.dz*drift;
      g.position.z-=2*reachZ*Math.round((g.position.z-p.z)/(2*reachZ));
      // A cloud must be invisible at both ends of its wrap. Allow for
      // parallax between the aircraft, rear camera and cockpit.
      const margin=Math.min(reachX-Math.abs(g.position.x-p.x),reachZ-Math.abs(g.position.z-p.z));
      const above=(p.y||0)-(g.userData.middle?6000:3500);
      const alpha=smooth((margin-100)/(soft?1800:2400))*(1-smooth(above/4000));
      g.visible=g.visible&&alpha>.002;
      if(!g.visible)return;
      if(alpha<1&&!g.userData.haze){
        const mat=g.userData.haze=white.clone();
        mat.transparent=true;mat.onBeforeCompile=white.onBeforeCompile;
        mat.customProgramCacheKey=white.customProgramCacheKey;
      }
      if(g.userData.haze)g.userData.haze.opacity=alpha;
      const fading=alpha<1;
      if(fading!==g.userData.fading){
        g.userData.fading=fading;
        g.userData.local=null;
      }
    });
  }};
}
// One dynamic batch for the visible columns. Thin arcs spiral up the
// column and fade at each end by tapering the geometry to a point.
function risingLeaves(scene,soft,groundAt){
  const columns=thermals.map(a=>({...a,base:groundAt(a.x,a.z)+3}));
  const count=soft?68:102,segments=soft?7:12,arcs=13;
  const geo=new T.BufferGeometry();
  const data=new T.BufferAttribute(new Float32Array(columns.length*(count+arcs*segments)*18),3);
  geo.setAttribute('position',data.setUsage(T.DynamicDrawUsage));
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.76,depthWrite:false});
  const mesh=surface(scene,geo,mat);mesh.frustumCulled=false;
  let n=0;
  function quad(x,y,z,u,v,w,h){
    data.setXYZ(n++,x,y-h,z);data.setXYZ(n++,u,v,w);data.setXYZ(n++,x,y+h,z);
    data.setXYZ(n++,u,v,w);data.setXYZ(n++,u,v+2*h,w);data.setXYZ(n++,x,y+h,z);
  }
  return (p,season)=>{
    n=0;
    mat.color.set(season===seasons[3]?0xd2ffff:season===seasons[2]?0xffda75:0xfff5a1);
    for(const a of columns){
      const d=Math.hypot(a.x-p.x,a.z-p.z);
      if(d>390)continue;
      const height=a.top-a.base,fade=smooth((390-d)/140);
      for(let i=0;i<count+arcs;i++){
        const arc=i>=count,s=arc?segments:1;
        const t=(i*.618034+p.time*(arc?6:8+i%4)/height)%1;
        const angle=(i*2.39+t*8+p.time*.38)*a.spin;
        const radius=a.r*(arc?.57+.1*Math.sin(i):.27+.5*(i%17)/16);
        const y=a.base+height*t;
        const size=fade*Math.sin(Math.PI*t)*(arc?.215:.38+.09*Math.sin(i+p.time*3));
        for(let j=0;j<s;j++){
          const u=angle+a.spin*j*1.44/s,v=u+a.spin*(arc?1.44/s:.078);
          const h=arc?size*Math.sin(Math.PI*(j+.5)/s):size;
          const b=y+j*6/s;
          quad(a.x+radius*Math.cos(u),b,a.z+radius*Math.sin(u),
            a.x+radius*Math.cos(v),b+(arc?6/s:.24)-h,a.z+radius*Math.sin(v),h);
        }
      }
    }
    mesh.visible=n>0;geo.setDrawRange(0,n);data.needsUpdate=true;
  };
}
function details(scene,soft,groundAt){
  const rand=random(714),n=soft?350:1050;
  const grass=new T.BufferGeometry(),pts=new Float32Array(n*9),uv=new Float32Array(n*6);
  grass.setAttribute('position',new T.BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage));
  const c=canvas(4,2),tex=texture(c);
  tex.magFilter=tex.minFilter=T.NearestFilter;
  const tufts=[];
  for(let i=0;i<n;i++){
    const u=(i%15===0?3:i%3)+.5;
    for(let j=0;j<3;j++){uv[i*6+j*2]=u/4;uv[i*6+j*2+1]=.5}
    tufts.push({x:rand()*62,z:rand()*62,y:0,w:.07+rand()*.22,h:.23+rand()*.52,phase:rand()*6.28});
  }
  grass.setAttribute('uv',new T.BufferAttribute(uv,2));
  const blades=surface(scene,grass,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));blades.frustumCulled=false;
  const dust=new T.BufferGeometry(),cnt=soft?54:120,coords=new Float32Array(cnt*9);
  dust.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
  const motes=surface(scene,dust,new T.MeshBasicMaterial({side:T.DoubleSide}));motes.frustumCulled=false;
  const wrap=(x,r)=>x-2*r*Math.floor((x+r)/(2*r));
  return {
    paint(wind){
      [wind.high,wind.low,'#d4dd75','#fff7d2'].forEach((v,i)=>{c.fillStyle=v;c.fillRect(i,0,1,2)});
      tex.needsUpdate=true;motes.material.color.set(wind.dust);
    },
    tick(p,w,t,gust,dx,dz){
      blades.visible=p.y<300&&p.y-groundAt(p.x,p.z)<26&&w!==seasons[3];
      motes.visible=p.y<300;
      if(!motes.visible)return;
      if(blades.visible){
        for(let i=0;i<n;i++){
          const a=tufts[i],x=p.x+wrap(a.x-p.x,31),z=p.z+wrap(a.z-p.z,31);
          if(!a.ready||Math.abs(x-a.x)>.1||Math.abs(z-a.z)>.1){
            a.ready=true;a.x=x;a.z=z;a.y=groundAt(x,z);a.bare=a.y<DRY_LAND||onRoad(x,z)||hasSnow(x,z,a.y);
          }
          const l=i*9,h=!a.bare&&a.y>=DRY_LAND&&clearing(x,z)>2.2&&!nearby(x,z,15)?a.h:0;
          const sw=(.45+Math.sin(a.phase+t*3+x*.3+z*.21)*.36)*h*gust;
          pts[l]=x-a.w;pts[l+1]=a.y-.16;pts[l+2]=z-.11;
          pts[l+3]=x+a.w;pts[l+4]=a.y-.16;pts[l+5]=z+.11;
          pts[l+6]=x+w.dx*sw;pts[l+7]=h?a.y+h:a.y-.16;pts[l+8]=z+w.dz*sw;
        }
        grass.attributes.position.needsUpdate=true;
      }
      const winter=w===seasons[3],scale=winter?.058:.096;
      for(let i=0;i<cnt;i++){
        const x=p.x+wrap(i*61.731+dx-p.x+Math.sin(t*.9+i),16);
        const z=p.z+wrap(i*12.371+dz-p.z+Math.cos(t+i),16);
        const y=p.y+wrap(i*73.31-t*(winter?1.9:.8)+Math.sin(t*1.7+i)-p.y,9);
        const k=i*9,s=scale*Math.sin(t*2+i);
        coords[k]=x-s;coords[k+1]=y;coords[k+2]=z+scale;
        coords[k+3]=x+scale;coords[k+4]=y+s;coords[k+5]=z;
        coords[k+6]=x;coords[k+7]=y+scale*.55;coords[k+8]=z-scale;
      }
      dust.attributes.position.needsUpdate=true;
    }
  };
}
export function buildMeadow(soft){
  const scene=new T.Scene();
  scene.userData.soft=soft;
  scene.background=new T.Color(0x8ed3fa);scene.fog=new T.Fog(0xc7eff6,145,soft?630:1000);
  const skylight=new T.HemisphereLight(0xfff8ed,0xb9dfeb,1.86);
  scene.add(skylight);scene.userData.skylight=skylight;
  const sun=new T.DirectionalLight(0xfff6db,2.18);sun.position.copy(noonSun);scene.add(sun);
  scene.userData.daylight=sun;
  if(japan){
    const world=japan.build(scene,soft,alpineSurface);
    const cloud=cloudBank(scene,soft),tick=world.tick;
    world.drawView=cloud.draw;
    world.tick=(dt,p)=>{
      const gust=tick(dt,p);
      cloud.tick(dt,seasons[scene.userData.paint],gust,p);
      return gust;
    };
    return world;
  }
  // Hide the local tiles and boundary curtains once the altitude backdrop
  // is fully opaque. Their depth would punch rectangular holes in the vista.
  const ground=new T.Group();scene.add(ground);
  const floor=valleyFloor(scene,soft,ground),stream=river(ground,soft,floor.groundAt),grove=woodland(ground,soft,floor.groundAt),cloud=sky(scene,soft,ground),air=details(ground,soft,floor.groundAt);
  let wind,gust=.4,goal=.4,next=3,dx=0,dz=0;
  const columns=risingLeaves(scene,soft,floor.groundAt);
  const rnd=random(727);
  function change(i){
    wind=seasons[i];scene.userData.paint=i;scene.background.set(wind.sky);
    scene.fog.color.set(i===3?0xe4f0ff:i===2?0xfce2cb:0xb2e2f3);
    floor.paint(wind,grove.trees);grove.paint(wind);air.paint(wind);
  }
  change(0);
  return {scene,change,drawView(camera,p){grove.drawTrees(camera);cloud.draw(camera,p)},
    trees:grove.trees,above:grove.above,perchAt:grove.perchAt.bind(grove),groundAt:floor.groundAt,tick(dt,p){
    // Adapted from MEADOW2's shared gust, driving clouds, leaves and wind audio.
    next-=dt;
    if(next<=0){goal=rnd()<.36?.9+rnd()*.53:.18+rnd()*.38;next=2+rnd()*5}
    gust=mix(gust,goal,1-Math.exp(-dt*.52));
    dx+=dt*wind.dx*wind.v*gust;dz+=dt*wind.dz*wind.v*gust;
    columns(p,wind);
    stream(p.time,p);
    const range=floor.tick(p.time,wind,p);
    grove.tick(p.time,wind,gust,p,dt);
    cloud.tick(dt,wind,gust,p,range);air.tick(p,wind,p.time,gust,dx,dz);
    return gust;
  }};
}
