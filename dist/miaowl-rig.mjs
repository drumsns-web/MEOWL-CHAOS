// Rest pose and weights are specific to the two bundled scans. Both renderers
// animate the same skeleton. Keep the source GLBs and their UV atlases intact.
import * as T from './vendor/three.module.min.js';
const smooth = T.MathUtils.smoothstep;
export const jointNames = ['body','head','tail','leftWing','rightWing','leftTip','rightTip','leftFoot','rightFoot'];

export function prepareGeometry(source, wingsOnly=false) {
  const {position:p, normal:n, uv} = source.attributes;
  const c=Math.cos(.235), s=Math.sin(.235);
  const xyz=[], normals=[], tex=[], joints=[], weights=[], faces=[];
  const original=new Int32Array(p.count).fill(-1), mirror=new Int32Array(p.count).fill(-1);
  const wing=new Int8Array(p.count);
  function vertex(i,x,y,z,reflected,part) {
    const ax=Math.abs(x), right=x>0 ? 1 : 0;
    let a=0, b=0, w=0;
    if(part) {
      // A narrow, overlapping collar at each cut keeps the roots embedded
      // in the breast even at full extension. Only the donor wing is visible.
      if (reflected || wingsOnly) {
        const f=1-smooth(ax,.274,.38);
        x-=Math.sign(x)*.155*f; y+=(.13-y)*f*.84; z+=(-.03-z)*f*.85;
        if(wingsOnly){
          // The outer primaries in the scan all end near x=1.16. Fan
          // them out progressively, keeping each textured tip intact.
          const span=Math.max(0,ax-.37)/.8;
          const leading=smooth(y,-.12,.71);
          x+=Math.sign(x)*(.25*span+(.11+.37*leading)*span*span);
          z+=span*span*(.032+.146*leading);
          y-=.082*span*span*leading;
        }
      } else if(x<0) {
        const f=smooth(ax,.24,.36);
        x+=.045*f; y+=(.13-y)*f*.98; z+=(-.03-z)*f*.98;
      }
      if(ax<.59) {b=3+right; w=smooth(ax,.245,.48);}
      else {a=3+right; b=5+right; w=smooth(ax,.59,.83);}
    } else if(y>.12) {
      b=1; w=smooth(y+.5*z,.29,.59);
    } else if(y<-.32 && z<-.27) {
      // Lift the tail feathers clear of the ground, leaving the toes planted.
      b=2; w=smooth(-y,.34,.68)*smooth(-z,.27,.39);
      const f=smooth(-y,.40,.98)*smooth(-z,.27,.41);
      y+=f*.39; z-=f*.39; x+=f*.075;
    } else if(y<-.29) {
      b=7+right; w=smooth(-y,.3,.56)*smooth(z,-.28,-.14);
    }
    xyz.push(x,y,z);
    normals.push((reflected?-1:1)*(c*n.getX(i)-s*n.getZ(i)),n.getY(i),s*n.getX(i)+c*n.getZ(i));
    tex.push(uv.getX(i),uv.getY(i));
    joints.push(a,b,0,0); weights.push(1-w,w,0,0);
    return xyz.length/3-1;
  }
  for(let i=0;i<p.count;i++) {
    const x=c*p.getX(i)-s*p.getZ(i)+.08, y=p.getY(i), z=s*p.getX(i)+c*p.getZ(i);
    // The ears, whiskers and tail also extend sideways. Never weight them as wings.
    const feather = y>-.31 && (Math.abs(x)>.47 || (z<.245 && y<.58));
    if(feather && x<-.36) {wing[i]=-1; continue;}
    if(wingsOnly && !(feather && x>.274)){wing[i]=-1;continue}
    original[i]=vertex(i,x,y,z,false,feather && Math.abs(x)>.24);
    if(feather && x>.274) {
      wing[i]=1;
      mirror[i]=vertex(i,-x,y,z,true,true);
    }
  }
  const idx=source.index.array;
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i],b=idx[i+1],d=idx[i+2];
    if(wing[a]<0 || wing[b]<0 || wing[d]<0) continue;
    faces.push(original[a],original[b],original[d]);
    if(wing[a]===1 && wing[b]===1 && wing[d]===1) faces.push(mirror[a],mirror[d],mirror[b]);
  }
  const g=new T.BufferGeometry();
  g.setIndex(faces);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.computeBoundingBox();
  return g;
}

// The new closed-wing scan supplies a continuous body from take-off to
// landing. Align the torso and the eye line independently around the neck.
export function foldedGeometry(source){
  const {position:p,normal:n}=source.attributes;
  const g=new T.BufferGeometry();
  const xyz=new Float32Array(p.count*3), normals=new Float32Array(xyz.length);
  const ids=new Uint16Array(p.count*4), wt=new Float32Array(ids.length);
  const body=new T.Matrix4().makeRotationY(-.48);
  const face=new T.Matrix4().makeRotationZ(.126).multiply(new T.Matrix4().makeRotationY(-.22));
  const pivot=new T.Vector3(0,.615,0);
  const a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i).applyMatrix4(body);
    a.x+=.054;
    const head=smooth(a.y+.35*a.z,.265,.57);
    b.fromBufferAttribute(p,i).applyAxisAngle(Y_AXIS,-.22).sub(pivot).applyAxisAngle(Z_AXIS,.126).add(pivot);
    b.x+=.009;
    a.lerp(b,head);
    const foot=smooth(-a.y,.47,.705)*smooth(a.z,-.31,-.105);
    const tail=smooth(-a.y,.35,.79)*smooth(-a.z,.31,.53);
    let id=1,w=head;
    if(foot>0){id=a.x<0?7:8;w=foot}
    else if(tail>0){id=2;w=tail}
    // Mobilise the folded feathers on the flanks. Keep the breast,
    // face, claws and centre of the tail on their original joints.
    const flank=(1-w)*smooth(Math.abs(a.x),.108,.282)*(1-smooth(a.z,.018,.19))*
      (1-smooth(a.y,.17,.36))*smooth(a.y,-.72,-.308);
    a.y+=.265*smooth(-a.y,.47,.96)*smooth(-a.z,.28,.47);
    a.z-=.18*tail;
    ids[i*4+1]=id;
    ids[i*4+2]=a.x<0?3:4;
    wt[i*4]=1-w-flank;wt[i*4+1]=w;wt[i*4+2]=flank;
    a.toArray(xyz,i*3);
    a.fromBufferAttribute(n,i).transformDirection(body);
    b.fromBufferAttribute(n,i).transformDirection(face);
    a.lerp(b,head).normalize().toArray(normals,i*3);
  }
  g.setIndex(source.index);
  g.setAttribute('uv',source.attributes.uv);
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.BufferAttribute(normals,3));
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(wt,4));
  g.computeBoundingBox();
  return g;
}
const Y_AXIS=new T.Vector3(0,1,0),Z_AXIS=new T.Vector3(0,0,1);
export function createMiaowl(source,gradient,kind='full') {
  const geometry=kind==='body'?foldedGeometry(source.geometry):prepareGeometry(source.geometry,kind==='wings');
  const material=new T.MeshToonMaterial({map:source.material.map,gradientMap:gradient,
    color:0xfff7eb,side:T.DoubleSide});
  material.userData.miaowl=true;
  // Soften high-frequency scan noise and keep a warm edge in backlight.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec3 fur=diffuseColor.rgb;
      float lum=dot(fur,vec3(.299,.587,.114));
      fur=mix(vec3(lum),fur,1.12);
      diffuseColor.rgb=mix(fur,floor(fur*14.+.5)/14.,.27);
    `).replace('#include <opaque_fragment>',`
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.36,.20,.12)*smoothstep(.57,1.,edge)*.44;
      #include <opaque_fragment>
    `);
  };
  return bindMiaowl(geometry,material,kind);
}

// The body and the flight feathers use the same bind pose for every bird.
export function bindMiaowl(geometry,material,kind){
  const model=new T.SkinnedMesh(geometry,material);
  model.name='Miaowl-'+kind;
  model.castShadow=model.receiveShadow=true;
  model.frustumCulled=false;
  const bones=jointNames.map(name=>Object.assign(new T.Bone(),{name}));
  function attach(id,parent,x,y,z) {
    (parent===null?model:bones[parent]).add(bones[id]);
    bones[id].position.set(x,y,z);
  }
  attach(0,null,0,0,0);
  attach(1,0,0,.325,.235);
  attach(2,0,0,-.34,-.34);
  for(let i=0;i<2;i++){
    const side=i===0?-1:1;
    attach(3+i,0,side*.256,.165,-.04);
    attach(5+i,3+i,side*.405,.119,-.115);
    attach(7+i,0,side*.146,-.342,-.05);
  }
  if(kind==='body'&&typeof document!=='undefined')addEyes(bones[1],geometry);
  model.bind(new T.Skeleton(bones));
  localSkin(model);
  model.scale.setScalar(1.10);
  model.position.set(0,(kind==='full'?.68:.745)*1.10,0);
  model.userData.miaowl=true;
  return model;
}

// Short paired lid movements, including an occasional double blink.
export function openEyes(time,asleep=false){
  if(asleep)return 0;
  const t=time%14.7;
  const d=Math.min(Math.abs(t-2.62),Math.abs(t-6.84),Math.abs(t-7.16),Math.abs(t-11.09));
  return T.MathUtils.smoothstep(d,.042,.123);
}
export function pose(model,{time,phase,stride,flight,glide,flap,land,action,bank,dive,menu,look=0,asleep=false,seated=false}) {
  if(!model)return;
  const b=model.skeleton.bones;
  if(b[1].userData.blink)b[1].userData.blink(openEyes(time,asleep));
  const idle=Math.sin(time*2.8);
  const paired=model.name==='Miaowl-body'||model.name==='Miaowl-wings';
  const lean=paired&&!menu?.385*flight*(1-.82*dive):0;
  b[0].rotation.x=lean;
  b[1].rotation.set(.035*idle+.16*land-.22*action-.13*flight-lean*.91,
    menu?.095*Math.sin(time*1.27):look, (menu?.065:.018)*Math.sin(time*1.74)+.14*bank,'YXZ');
  b[2].rotation.set(.075*idle-.14*flight,.16*Math.sin(time*3.2)+.22*bank,0);
  const beat=Math.sin(flap), lag=Math.sin(flap-.68);
  const spread=menu?1:flight;
  const extend=smooth(spread,.02,.985);
  if(model.name==='Miaowl-wings')model.visible=spread>.02;
  const rest=-.68+.036*idle+.11*stride+.065*stride*Math.cos(phase*2);
  const glideMix=Number(glide||0);
  const flying=T.MathUtils.lerp(-.19+.55*beat,-.16+.055*beat,glideMix);
  const shoulder=T.MathUtils.lerp(rest,flying,spread)+land*.32+action*.46-dive*.55;
  const tip=T.MathUtils.lerp(-.30+.07*idle,-.13+.36*lag*(1-glideMix),spread)-.28*dive;
  for(let i=0;i<2;i++){
    const side=i===0?-1:1;
    const arm=b[3+i],wrist=b[5+i];
    if(model.name==='Miaowl-body'){
      // Draw the folded contour up and into the shoulder as the primaries
      // swing out. The closed scan remains watertight underneath.
      arm.position.set(side*(.256-.064*extend),.165+.018*extend,-.04);
      arm.scale.set(1-.22*extend,1-.19*extend,1-.14*extend);
      arm.rotation.set(-.065*extend,0,side*(.014+.056*beat*(1-glideMix))*extend);
    }else if(model.name==='Miaowl-wings'){
      // Unfold from a swept-back rest along the body, shoulder first.
      const fan=smooth(spread,.13,.985);
      const flapAngle=T.MathUtils.lerp(-.18+.524*beat,-.145+.047*beat,glideMix);
      arm.position.set(side*(.132+.092*extend),.123+.04*extend,-.031-.041*extend);
      arm.scale.set(.34+.66*extend,.4+.6*extend,.37+.63*extend);
      arm.rotation.set(-.11*extend,side*(1.04-1.025*extend+.41*dive),
        side*(T.MathUtils.lerp(-1.23,flapAngle,extend)+action*.26-.47*dive),'YZX');
      wrist.rotation.set(0,side*(.176*(1-fan)+.011),
        side*T.MathUtils.lerp(-.16,-.079+.275*lag*(1-glideMix)-.25*dive,fan));
    }else{
      arm.rotation.set(-.13*spread,side*(.75*(1-spread)+.04+.48*dive),side*shoulder,'YZX');
      wrist.rotation.set(0,side*(.28*(1-spread)+.05),side*tip);
    }
    const step=-side*Math.sin(phase);
    const lift=Math.max(0,-side*Math.cos(phase));
    b[7+i].rotation.x=seated?-.59:-step*.54*stride+.86*flight-.66*lean-.19*land;
    b[7+i].position.y=seated?-.277:-.342+.086*stride*lift+.075*flight;
  }
}

// WebGL uploads a Float32 palette. At Japan-scale world coordinates even
// adjacent pixels can be closer than one float step. Cancel the moving
// parent in JS before upload. All parts of each bundled skin share a frame.
export function localSkin(root){
  const seen=new Set();
  root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const sk=mesh.skeleton;
    mesh.bindMode=T.DetachedBindMode;
    mesh.applyBoneTransform=localVertex;
    if(seen.has(sk))return;
    seen.add(sk);
    const base=new T.Matrix4(),joint=new T.Matrix4();
    sk.update=function(){
      // Detached binding applies inverse(bindMatrix) after the weighted sum.
      base.copy(mesh.matrixWorld).invert().premultiply(mesh.bindMatrix);
      for(let i=0;i<this.bones.length;i++){
        joint.multiplyMatrices(base,this.bones[i].matrixWorld)
          .multiply(this.boneInverses[i]).toArray(this.boneMatrices,i*16);
      }
      if(this.boneTexture)this.boneTexture.needsUpdate=true;
    };
  });
}

// Three's bounds and ray tests read the original world-space bones directly.
const toMesh=new T.Matrix4();
function localVertex(index,target){
  T.SkinnedMesh.prototype.applyBoneTransform.call(this,index,target);
  return target.applyMatrix4(this.bindMatrix).applyMatrix4(toMesh.copy(this.matrixWorld).invert());
}

// Project the same weighted joints as WebGL, including the feather blend
// where the moving mantle meets the body, feet or tail.
export function skinForCPU(model,q) {
  const sk=model.skeleton, attrs=model.geometry.attributes;
  const matrices=q.joints??=sk.bones.map(()=>new T.Matrix4());
  const inverse=q.inverse??=new T.Matrix4();
  inverse.copy(model.matrixWorld).invert();
  for(let i=0;i<matrices.length;i++)
    matrices[i].multiplyMatrices(inverse,sk.bones[i].matrixWorld).multiply(sk.boneInverses[i]);
  const out=q.posed??=new Float32Array(q.pos.length);
  const normals=q.posedNormals??=new Float32Array(q.normal.length);
  const ids=attrs.skinIndex.array, wt=attrs.skinWeight.array, p=q.pos, n=q.normal;
  for(let j=0,k=0;j<p.length;j+=3,k+=4){
    const a=matrices[ids[k]].elements,b=matrices[ids[k+1]].elements;
    const x=p[j],y=p[j+1],z=p[j+2],nx=n[j],ny=n[j+1],nz=n[j+2];
    const u=wt[k],v=wt[k+1],w=wt[k+2];
    const c=w?matrices[ids[k+2]].elements:null;
    for(let d=0;d<3;d++){
      const r=a[d]*u+b[d]*v,s=a[d+4]*u+b[d+4]*v,t=a[d+8]*u+b[d+8]*v;
      out[j+d]=r*x+s*y+t*z+a[d+12]*u+b[d+12]*v;
      normals[j+d]=r*nx+s*ny+t*nz;
      if(c){
        out[j+d]+=w*(c[d]*x+c[d+4]*y+c[d+8]*z+c[d+12]);
        normals[j+d]+=w*(c[d]*nx+c[d+4]*ny+c[d+8]*nz);
      }
    }
  }
  return out;
}

// Move the painted eyes together with their corneal caps. The surrounding
// fur keeps its own UVs, shading and markings as both lids come together.
export function eyelidPose(face,caps){
  const areas=[];
  function bind(geometry,side){
    const pos=geometry.attributes.position,changes=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      if(z<.39)continue;
      const dx=side?side*x:Math.abs(x)-.116,dy=side?y:y-.615;
      if(Math.abs(dx)>.09||Math.abs(dy)>.1)continue;
      const amount=side?1:1-smooth(Math.hypot(dx/.058,dy/.056),.95,1.56);
      if(!amount)continue;
      const u=T.MathUtils.clamp(dx/.056,-1,1);
      // Inner corner sits low. Follow the sweep of the dark outer stripe.
      const seam=-.012+.013*u-.005*u*u+.004*u*u*u;
      const surface=.492-.017*u-.009*u*u;
      const endY=y+(seam-dy*(side?.926:.956))*amount;
      const endZ=z+(surface+(side?.004:-.002)-z)*amount;
      changes.push({i,y,z,endY,endZ});
    }
    areas.push({pos,changes});
  }
  bind(face,0);
  for(const {eye,side} of caps)bind(eye.geometry,side);
  let previous=1;
  return open=>{
    if(open===previous)return;
    previous=open;
    for(const {pos,changes} of areas){
      for(const {i,y,z,endY,endZ} of changes){
        pos.setY(i,y+(endY-y)*(1-open));
        pos.setZ(i,z+(endZ-z)*(1-open));
      }
      pos.needsUpdate=true;
    }
    for(const {eye,uv} of caps){
      const attr=eye.geometry.attributes.uv;
      const iris=smooth(open,.06,.52);
      for(let j=0;j<uv.length;j++)attr.array[j]=.5+(uv[j]-.5)*iris;
      attr.needsUpdate=true;
    }
  };
}

// Matched corneal caps sit on the face, following the head joint. Both
// pupils use one shared, centered iris and the same upper-left catchlight.
let sharedIris;
function irisMaterial(){
  const c=document.createElement('canvas');c.width=c.height=192;
  const ctx=c.getContext('2d');
  ctx.translate(96,96);
  const iris=ctx.createLinearGradient(0,-90,0,90);
  for(const [v,color] of [[0,'#22221e'],[.34,'#5b5840'],[.65,'#928c58'],[.92,'#d9c880'],[1,'#504330']])iris.addColorStop(v,color);
  ctx.fillStyle=iris;ctx.fillRect(-96,-96,192,192);
  function ellipse(x,y,w,h,color){
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  for(let i=0;i<80;i++){
    ctx.rotate(Math.PI/40);
    ctx.fillStyle=i%3?'#fffbcb22':'#462e1529';
    ctx.fillRect(-1,60,2,21+Math.sin(i*4)*8);
  }
  ctx.strokeStyle='#291d1b';ctx.lineWidth=13;ctx.beginPath();ctx.arc(0,0,94,0,Math.PI*2);ctx.stroke();
  ellipse(0,0,67,78,'#17171e');
  ellipse(0,-7,63,66,'#0e1119');
  ellipse(-26,-33,18,19,'#fffff8');
  ellipse(23,33,7,8,'#fff7d5');
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:tex,toneMapped:false});
}
function addEyes(head,face){
  const mat=sharedIris??=irisMaterial();
  const pairs=[];
  for(const side of [-1,1]){
    const v=[],uv=[],ids=[],steps=36;
    for(let j=0;j<=6;j++)for(let i=0;i<steps;i++){
      const r=j/6,t=i*Math.PI*2/steps;
      const u=Math.cos(t)*r,w=Math.sin(t)*r;
      v.push(.048*u,.0415*w,.500-.018*r*r-side*.011*u);
      uv.push(.5+.5*u,.5+.5*w);
      const a=j*steps+i,b=j*steps+(i+1)%steps;
      if(j)ids.push(a-steps,a,b,b,b-steps,a-steps);
    }
    const g=new T.BufferGeometry();
    g.setIndex(ids);g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const eye=new T.Mesh(g,mat);
    eye.name='eye';eye.position.set(side*.116,.615,0).sub(head.position);
    head.add(eye);
    pairs.push({eye,side,uv:g.attributes.uv.array.slice()});
  }
  head.userData.blink=eyelidPose(face,pairs);
}
