import {skinForCPU} from './miaowl-rig.mjs';
import * as THREE from 'three';
// A small CPU rasterizer for browsers where GPU/WebGL2 is disabled. It uses the
// actual scene, camera, indexed meshes, depth buffer and diffuse texture maps.
const C=THREE;
export class SoftwareRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas unavailable');this.shadowMap={enabled:false};this.isSoftware=true;this.cache=new WeakMap();this.textures=new WeakMap();this.mats=new WeakMap();this.mat=new C.Matrix4();this.vp=new C.Matrix4();this.color=new C.Color();this.frame=0;this.last=0;this.quality=1;this.slow=0;this.fast=0;this.domElement.style.width='100%';this.domElement.style.height='100%';this.domElement.style.imageRendering='auto'}
 setPixelRatio(){}
 setSize(w,h){this.viewportW=w;this.viewportH=h;let mobile=w<650,scale=Math.min(1,(mobile?480:950)/w,(mobile?720:650)/h);this.w=Math.max(1,Math.round(w*scale*this.quality));this.h=Math.max(1,Math.round(h*scale*this.quality));this.domElement.width=this.w;this.domElement.height=this.h;this.image=this.ctx.createImageData(this.w,this.h);this.pixels=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(this.w*this.h);this.mask=new Uint8Array(this.w*this.h)}
 geo(o){let g=o.geometry,q=this.cache.get(g);if(q&&q.paintVersion===(g.attributes?.color?.version))return q;let p=g.parameters||{},ng=g;
 // Lower-detail equivalents of repeated decorative primitives, not arbitrary model geometry.
 switch(g.type){
 case 'SphereGeometry':if(!g.userData.cloudPuff)ng=new C.SphereGeometry(p.radius,Math.min(9,p.widthSegments),Math.min(6,p.heightSegments),p.phiStart,p.phiLength,p.thetaStart,p.thetaLength);break;
 case 'CylinderGeometry':ng=new C.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,Math.min(9,p.radialSegments),1,p.openEnded,p.thetaStart,p.thetaLength);break;
 case 'ConeGeometry':ng=new C.ConeGeometry(p.radius,p.height,Math.min(9,p.radialSegments),1,p.openEnded,p.thetaStart,p.thetaLength);break;
 case 'TorusGeometry':ng=new C.TorusGeometry(p.radius,p.tube,Math.min(6,p.radialSegments),Math.min(14,p.tubularSegments),p.arc);break;
 case 'CapsuleGeometry':ng=new C.CapsuleGeometry(p.radius,p.length,2,7);break;
 }
 let a=ng.getAttribute('position'),n=ng.getAttribute('normal'),uv=ng.getAttribute('uv');q={pos:a.array,normal:n?.array,uv:uv?.array,idx:ng.index?.array,count:a.count};
 // Preserve live positions for blinking even if only the UVs are interleaved.
 for(const [key,attr] of [['pos',a],['normal',n],['uv',uv]]){
  if(!attr?.isInterleavedBufferAttribute)continue;
  const size=attr.itemSize,values=q[key]=new Float32Array(attr.count*size);
  for(let i=0;i<attr.count;i++)for(let j=0;j<size;j++)values[i*size+j]=attr.getComponent(i,j);
 }
 // Vertex colours on the illustrated model include all of its feather bands.
 const paint=ng.getAttribute('color');
 if(paint){
   q.tint=new Float32Array(q.count*3);
   for(let i=0;i<q.count;i++){
     this.color.fromBufferAttribute(paint,i).convertLinearToSRGB().toArray(q.tint,3*i);
   }
 }
 q.paintVersion=g.attributes?.color?.version;this.cache.set(g,q);return q}
 texture(map){if(!map)return null;
 let t=this.textures.get(map);if(t)return t;let img=map.image;if(!img||!img.width||!img.height)return null;
 if(map.isDataTexture&&img.data instanceof Uint8Array&&img.data.length===img.width*img.height*4){
   t={w:img.width,h:img.height,data:img.data,flip:map.flipY,softAlpha:map.userData.softAlpha};this.textures.set(map,t);return t;
 }
 try{const c=document.createElement('canvas');c.width=Math.min(img.width,640);c.height=Math.min(img.height,640);const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0,c.width,c.height);t={w:c.width,h:c.height,data:cx.getImageData(0,0,c.width,c.height).data,flip:map.flipY};this.textures.set(map,t);return t}catch{return null}}
 material(m){let a=this.mats.get(m);if(a){a.alpha=m.opacity??1;return a}m.color?.getRGB(this.color,C.SRGBColorSpace);a={r:Math.round((m.color?this.color.r:1)*255),g:Math.round((m.color?this.color.g:1)*255),b:Math.round((m.color?this.color.b:1)*255),veil:m.transparent&&m.depthWrite===false&&m.userData?.veil,basic:m.isMeshBasicMaterial,tex:this.texture(m.map),alpha:m.opacity??1,cover:m.userData?.coverPass,cloudEdge:m.userData?.cloudEdge,side:m.side,outline:m.userData?.outline,miaowl:m.userData?.miaowl===true,illustrated:m.userData?.illustrated===true};this.mats.set(m,a);return a}
 render(scene,camera){const now=performance.now();if(now-this.last<35)return;this.last=now;if(this.resizeNext){this.resizeNext=false;this.setSize(this.viewportW,this.viewportH)}const w=this.w,h=this.h;if(!w||!h)return;this.depth.fill(1e20);this.mask.fill(0);
 // Sky gradient, composed directly in the pixel buffer.
 this.sun=scene.userData.daylight?.position;
 this.direct=(scene.userData.daylight?.intensity??2.18)/2.18;
 this.fill=Math.sqrt((scene.userData.skylight?.intensity??1.86)/1.86);
 for(let y=0;y<h;y++){let f=y/h;let r=123+Math.round(49*f),g=202+Math.round(33*f),b=235+Math.round(7*f);this.pixels.fill(scene.userData.cabin?0xff513f19:(255<<24)|(b<<16)|(g<<8)|r,y*w,(y+1)*w)}
 if(this.lastSky!==scene.userData.paint){
    this.lastSky=scene.userData.paint;this.textures=new WeakMap();this.mats=new WeakMap();
 }
 this.near=Math.max(.22,camera.near);
 scene.updateMatrixWorld(true);camera.updateMatrixWorld();this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const frustum=this.frustum??=new C.Frustum();frustum.setFromProjectionMatrix(this.vp);
 // Composite the transparent river after the fish and bed populate the depth buffer.
 let river,back,front,contact;const mist=[],rings=[],covers=[],glass=[],exhaust=[];
 scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||!o.material||o.userData.gpuOnly||(o.frustumCulled&&!frustum.intersectsObject(o)))return;let m=Array.isArray(o.material)?o.material[0]:o.material;if(m.visible===false||m.opacity===0)return;if(o.userData.waterSheet){river=o;return}
 if(o.userData.contactShadow){contact=o;return}
 if(o.userData.glass||m.userData.overValley){glass.push(o);return}
 if(o.userData.exhaust){exhaust.push(o);return}
 if(m.userData.coverPass){covers.push(o);return}
 if(m.userData.cloudEdge){mist.push(o);return}
 if(o.userData.cloudLayer){if(o.userData.cloudLayer==='front')front=o;else back=o;return}
 if(o.geometry.type==='RingGeometry'&&m.transparent&&(scene.userData.paint!==undefined||scene.userData.cabin)){rings.push(o);return}
 this.draw(o,this.material(m))});
 if(contact)this.draw(contact,this.material(contact.material));
 if(river)this.draw(river,this.material(river.material));
 for(const o of rings)this.draw(o,this.material(o.material));
 for(const o of mist)this.draw(o,this.material(o.material));
 // Preserve the player mask during the depth pass, then blend the nearest
 // cover only over pixels occupied by Miaowl.
 for(const o of covers.sort((a,b)=>a.renderOrder-b.renderOrder))this.draw(o,this.material(o.material));
 if(back&&front&&back.renderOrder<100)this.fog(back,front,camera);
 // Match the horizon to the sky before distant terrain tiles are retired.
 this.valleyHaze=scene.userData.soft&&!scene.userData.japan?(scene.userData.localMist??1)*(1-C.MathUtils.smoothstep(camera.position.y,730,1580)):0;
 if(this.valleyHaze&&camera.position.y<820){
  const rgba=this.image.data,depth=this.depth;
  const m=camera.matrixWorld.elements,proj=camera.projectionMatrix.elements;
  for(let k=0;k<depth.length;k++){
   const z=depth[k];if(z<=245||z>=1e19)continue;
   const f=(k/w|0)/h,i=k*4;
   const drop=z*(m[9]-m[5]*(1-2*f)/proj[5]-m[1]*(2*(k%w)/w-1)/proj[0]);
   const height=camera.position.y-drop;
   const belt=C.MathUtils.smoothstep(height,270,560);
   const sx=(2*(k%w)/w-1)/proj[0],sy=(1-2*f)/proj[5];
   const d=Math.sqrt(Math.max(0,z*z*(1+sx*sx+sy*sy)-drop*drop))*(1-belt);
   if(d<=245)continue;
   const u=Math.min(1,(d-245)/266),a=u*u*(3-2*u)*this.valleyHaze;
   rgba[i]+=(180-rgba[i])*a;rgba[i+1]+=(213-rgba[i+1])*a;rgba[i+2]+=(220-rgba[i+2])*a;
  }
 }
 scene.userData.paintSky?.(this,camera);
 // The software rasterizer writes depth even for glass. Composite the
 // panes after the distant sky so they can't mask the earth and stars.
 // Composite the far valley and fading local ground before the cockpit
 // windshield. Even faint glass otherwise occludes the landscape behind it.
 const layer=o=>o.material.userData.valleyBackdrop?-2:o.material.userData.overValley?-1:o.renderOrder;
 for(const o of glass.sort((a,b)=>layer(a)-layer(b)))this.draw(o,this.material(o.material));
 if(back&&front&&back.renderOrder>100)this.fog(back,front,camera);
 scene.userData.twilight?.(this,camera);
 for(const o of exhaust)this.draw(o,this.material(o.material));
 // Draw a thin cel-style character silhouette, based on the visible 3D pixels.
 for(let k=w+1;k<this.mask.length-w-1;k++){if(this.mask[k]===1&&(!this.mask[k-1]||!this.mask[k+1]||!this.mask[k-w]||!this.mask[k+w]))this.pixels[k]=0xff423743;}this.ctx.putImageData(this.image,0,0);
 const cost=performance.now()-now;this.slow=cost>55?this.slow+1:Math.max(0,this.slow-1);if(!this.fixed&&this.slow>18&&this.quality>.63){this.quality*=.83;this.slow=0;this.resizeNext=true;}
 }
 // Composite each pixel exactly once. Adjacent triangles would otherwise
 // blend twice along the screen diagonal in the transparent cloud planes.
 fog(back,front,camera){
   const {data,width,height}=back.material.map.image;
   const far=back.position.distanceTo(camera.position),near=front.position.distanceTo(camera.position);
   const alpha=front.material.opacity,w=this.w,h=this.h,buf=this.image.data;
   for(let y=0,i=0;y<h;y++){
     const row=Math.floor((h-y-.5)*height/h)*width;
     for(let x=0;x<w;x++,i++){
       if(this.depth[i]<=near)continue;
       const k=4*(row+Math.floor((x+.5)*width/w)),a=data[k+3]/255;
       if(!a)continue;
       const mix=this.depth[i]>far?a+(1-a)*alpha*a:alpha*a;
       for(let c=0;c<3;c++)buf[4*i+c]+=(data[k+c]-buf[4*i+c])*mix;
     }
   }
 }
 draw(o,m){const q=this.geo(o),p=o.isSkinnedMesh?skinForCPU(o,q):q.pos,n=q.posedNormals||q.normal,uv=q.uv,idx=q.idx;const e=this.mat.multiplyMatrices(this.vp,o.matrixWorld).elements,world=o.matrixWorld.elements;
 // The roof shares its vertex colours across the depth and colour passes.
 // Reuse only the scratch object, never the previous pass's material flags.
 const tint=q.tint,face=tint?Object.assign(q.face??={},m):m;
 if(tint)face.alpine=o.material.userData.alpine;
 let v=q.project;if(!v||v.length!==q.count*4)v=q.project=new Float32Array(q.count*4);
 for(let i=0,j=0,k=0;i<q.count;i++,j+=3,k+=4){const x=p[j],y=p[j+1],z=p[j+2];
  v[k]=e[0]*x+e[4]*y+e[8]*z+e[12];v[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];v[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14];v[k+3]=e[3]*x+e[7]*y+e[11]*z+e[15];
 }
 const count=Math.min(idx?idx.length:q.count,o.geometry.drawRange.count);let A=[0,0,0,0,0],B=[0,0,0,0,0],D=[0,0,0,0,0];
 // Use normal matrix (inverse transpose) for scaled, shaded geometry.
 const nm=this.normalMatrix??=new C.Matrix3();nm.getNormalMatrix(o.matrixWorld);const ne=nm.elements;
 const near=this.near??.22;
 const direct=o.material.userData?.direct??this.direct;
 for(let i=0;i<count;i+=3){let a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2;let av=a*4,bv=b*4,cv=c*4;
  if(v[av+3]<near&&v[bv+3]<near&&v[cv+3]<near)continue;
  // Shade with smoothly averaged mesh normals, quantized to cel bands.
  let shade=1;
  if(!m.basic&&n){let ai=a*3,bi=b*3,ci=c*3;let nx=n[ai]+n[bi]+n[ci],ny=n[ai+1]+n[bi+1]+n[ci+1],nz=n[ai+2]+n[bi+2]+n[ci+2];let x=ne[0]*nx+ne[3]*ny+ne[6]*nz,y=ne[1]*nx+ne[4]*ny+ne[7]*nz,z=ne[2]*nx+ne[5]*ny+ne[8]*nz;
   const s=this.sun,dot=(s?s.x*x+s.y*y+s.z*z:-.39*x+.84*y+.37*z)/(Math.hypot(x,y,z)||1);
   if(s)shade=.71*this.fill+direct*(dot>.6?.41:dot>.15?.25:dot>0?.1:0);
   else shade=dot>.6?1.08:dot>.15?.96:dot>-.3?.80:.65;
  }
  if(tint){
    const i=a*3,j=b*3,k=c*3;
    face.r=85*(tint[i]+tint[j]+tint[k]);
    face.g=85*(tint[i+1]+tint[j+1]+tint[k+1]);
    face.b=85*(tint[i+2]+tint[j+2]+tint[k+2]);
    if(m.illustrated)shade=.32+.68*shade;
    if(face.alpine&&uv){
      shade=1+(shade-1)*(uv[a*2+1]+uv[b*2+1]+uv[c*2+1])/3;
      const t=Math.max(0,Math.min(1,((v[av+3]+v[bv+3]+v[cv+3])/3-4500)/32500));
      const haze=.63*t*t*(3-2*t),light=Math.min(1,.32+face.g*shade/255);
      face.r=face.r*shade*(1-haze)+173*light*haze;
      face.g=face.g*shade*(1-haze)+214*light*haze;
      face.b=face.b*shade*(1-haze)+243*light*haze;
      if(this.valleyHaze&&o.material.userData.valleyBackdrop){
       const dist=(v[av+3]+v[bv+3]+v[cv+3])/3;
       const mist=this.valleyHaze*(1-C.MathUtils.smoothstep(dist,1350,4700));
       face.r+=(180-face.r)*mist;face.g+=(213-face.g)*mist;face.b+=(220-face.b)*mist;
      }
      shade=1;
    }
  }
  A[0]=v[av];A[1]=v[av+1];A[2]=v[av+3];A[3]=uv?uv[a*2]:0;A[4]=uv?uv[a*2+1]:0;
  B[0]=v[bv];B[1]=v[bv+1];B[2]=v[bv+3];B[3]=uv?uv[b*2]:0;B[4]=uv?uv[b*2+1]:0;
  D[0]=v[cv];D[1]=v[cv+1];D[2]=v[cv+3];D[3]=uv?uv[c*2]:0;D[4]=uv?uv[c*2+1]:0;
  if(A[2]>=near&&B[2]>=near&&D[2]>=near)this.tri(A,B,D,face,shade);
  else{const poly=[A,B,D],out=[];for(let j=0;j<3;j++){let x=poly[j],y=poly[(j+1)%3];if(x[2]>=near)out.push(x);if((x[2]>=near)!==(y[2]>=near)){let t=(near-x[2])/(y[2]-x[2]);out.push(x.map((v,k)=>v+(y[k]-v)*t));}}for(let j=1;j<out.length-1;j++)this.tri(out[0],out[j],out[j+1],face,shade)}
 }
 }
 tri(a,b,c,m,shade){let w=this.w,h=this.h;
 let ax=(a[0]/a[2]+1)*w*.5,ay=(1-a[1]/a[2])*h*.5,bx=(b[0]/b[2]+1)*w*.5,by=(1-b[1]/b[2])*h*.5,cx=(c[0]/c[2]+1)*w*.5,cy=(1-c[1]/c[2])*h*.5;
 let minx=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxx=Math.min(w-1,Math.floor(Math.max(ax,bx,cx))),miny=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxy=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));if(minx>maxx||miny>maxy)return;
 let area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<.04||m.side===C.FrontSide&&area>0||m.side===C.BackSide&&area<0)return;
 const ia=1/area,dx1=(by-cy)*ia,dy1=(cx-bx)*ia,dx2=(cy-ay)*ia,dy2=(ax-cx)*ia;
 let wa=((bx-minx)*(cy-miny)-(by-miny)*(cx-minx))*ia,wb=((cx-minx)*(ay-miny)-(cy-miny)*(ax-minx))*ia;
 let za=1/a[2],zb=1/b[2],zc=1/c[2];let r=Math.min(255,Math.round(m.r*shade)),g=Math.min(255,Math.round(m.g*shade)),bl=Math.min(255,Math.round(m.b*shade)),pixel=(255<<24)|(bl<<16)|(g<<8)|r;
 let tex=m.tex,depth=this.depth,buf=this.pixels;
 for(let y=miny;y<=maxy;y++){let pa=wa,pb=wb,k=y*w+minx;for(let x=minx;x<=maxx;x++,k++,pa+=dx1,pb+=dx2){let pc=1-pa-pb;if(pa<-.001||pb<-.001||pc<-.001)continue;let iz=pa*za+pb*zb+pc*zc,z=1/iz;if(m.alpine&&(iz<=0||iz>Math.max(za,zb,zc)*1.001||iz<Math.min(za,zb,zc)*.999))continue;if(m.cover==='color'?Math.abs(z-depth[k])>1e-5:z>=depth[k])continue;
  if(m.cover==='depth'){depth[k]=z;continue}
  let pix=pixel,alpha=(m.cover&&this.mask[k]) ? .28 : m.alpha;
  if(m.alpine&&(a[3]||b[3]||c[3])){
    alpha-=(pa*a[3]*za+pb*b[3]*zb+pc*c[3]*zc)*z*alpha;
    if(alpha<.002)continue;
  }
  if(m.cloudEdge){
    const f=Math.max(0,Math.min(1,(z-4)/19));
    alpha*=f*f*(3-2*f);
    if(alpha<.002)continue;
  }
  if(tex){let u=(pa*a[3]*za+pb*b[3]*zb+pc*c[3]*zc)*z,v=(pa*a[4]*za+pb*b[4]*zb+pc*c[4]*zc)*z;if(tex.flip)v=1-v;let tx=Math.min(tex.w-1,Math.max(0,(u*tex.w)|0)),ty=Math.min(tex.h-1,Math.max(0,(v*tex.h)|0)),p=(ty*tex.w+tx)*4;
   if(tex.softAlpha){
    alpha*=tex.data[p+3]/255;
    if(alpha<.002)continue;
   }else if(tex.data[p+3]<80)continue;
   let rr=Math.min(255,(tex.data[p]*shade*m.r/255)|0),gg=Math.min(255,(tex.data[p+1]*shade*m.g/255)|0),bb=Math.min(255,(tex.data[p+2]*shade*m.b/255)|0);if(m.miaowl&&!m.illustrated){rr=Math.min(255,Math.round((rr*1.09+8)/9)*9);gg=Math.min(255,Math.round((gg*1.09+8)/9)*9);bb=Math.min(255,Math.round((bb*1.1+9)/9)*9)}pix=(255<<24)|(bb<<16)|(gg<<8)|rr;}
  if(alpha<.98){const old=buf[k],a=alpha;let rr=((pix&255)*a+(old&255)*(1-a))|0,gg=(((pix>>8)&255)*a+((old>>8)&255)*(1-a))|0,bb=(((pix>>16)&255)*a+((old>>16)&255)*(1-a))|0;pix=(255<<24)|(bb<<16)|(gg<<8)|rr}
  buf[k]=pix;
  if(!m.veil&&!m.cloudEdge&&!m.cover&&!tex?.softAlpha){depth[k]=z;this.mask[k]=m.miaowl?1:0}
 }wa+=dy1;wb+=dy2;}
 }
}
