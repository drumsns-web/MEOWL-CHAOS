// Offline conversion for the supplied closed-wing Meshy export.
// node build-folded.cjs "path/to/original.glb" (requires sharp).
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const source = fs.readFileSync(process.argv[2]);
const length = source.readUInt32LE(12);
const json = JSON.parse(source.toString('utf8',20,20+length));
const base=length+28;
const mesh=json.meshes[0].primitives[0];
function read(id){
  const a=json.accessors[id],v=json.bufferViews[a.bufferView];
  const type=a.componentType===5126?Float32Array:Uint32Array;
  if(v.byteStride || ![5126,5125].includes(a.componentType))throw Error('Unexpected Meshy format');
  return new type(source.buffer,source.byteOffset+base+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC2:2,VEC3:3}[a.type]));
}
const pos=read(mesh.attributes.POSITION),uv=read(mesh.attributes.TEXCOORD_0);
const norm=read(mesh.attributes.NORMAL), index=read(mesh.indices);
const image=json.bufferViews[json.images[0].bufferView];
const jpeg=source.subarray(base+image.byteOffset,base+image.byteOffset+image.byteLength);

async function build(size, pixels, name) {
  // Average positions across UV seams, but keep independent texture charts.
  // Subdivide the grid on the face to protect the eyes, ears and whiskers.
  const cells=new Map(), spatial=new Uint32Array(pos.length/3), ids=new Uint32Array(pos.length/3);
  const verts=[];
  for(let i=0;i<ids.length;i++){
    const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],u=uv[i*2],v=uv[i*2+1];
    const fine=y>.275&&z>.1;
    const r=fine?size*.655:size;
    const key=(Math.floor(x/r)+180)*512*512+(Math.floor(y/r)+180)*512+Math.floor(z/r)+180+(fine?512**3:0);
    let cell=cells.get(key);
    if(!cell){cell={i:cells.size,x:0,y:0,z:0,n:0,charts:[]};cells.set(key,cell)}
    spatial[i]=cell.i;
    cell.x+=x;cell.y+=y;cell.z+=z;cell.n++;
    let q;
    for(const a of cell.charts){
      if(Math.abs(a.u/a.n-u)<r && Math.abs(a.v/a.n-v)<r){q=a;break}
    }
    if(!q){
      q={i:verts.length,cell,n:0,u:0,v:0,a:0,b:0,c:0};
      cell.charts.push(q);verts.push(q);
    }
    ids[i]=q.i;q.n++;q.u+=u;q.v+=v;
    q.a+=norm[i*3];q.b+=norm[i*3+1];q.c+=norm[i*3+2];
  }
  const triangles=[], packed=[], remap=new Map(),lo=[9,9,9],hi=[-9,-9,-9];
  function push(i){
    const id=ids[i];
    if(!remap.has(id)){
      const q=verts[id],p=q.cell,len=Math.hypot(q.a,q.b,q.c)||1;
      const point=[p.x/p.n,p.y/p.n,p.z/p.n];
      for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],point[k]);hi[k]=Math.max(hi[k],point[k])}
      remap.set(id,remap.size);
      packed.push(...point,q.a/len,q.b/len,q.c/len,q.u/q.n,q.v/q.n);
    }
    triangles.push(remap.get(id));
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    if(spatial[a]===spatial[b]||spatial[b]===spatial[c]||spatial[c]===spatial[a])continue;
    push(a);push(b);push(c);
  }
  const large=remap.size>=65535;
  const indices=Buffer.from(new (large?Uint32Array:Uint16Array)(triangles).buffer);
  const data=Buffer.from(new Float32Array(packed).buffer);
  const tex=await sharp(jpeg).resize(pixels,pixels,{fit:'inside'}).jpeg({quality:87}).toBuffer();
  const align=n=>(4-n%4)%4;
  const texOffset=data.length+indices.length+align(indices.length);
  const bin=Buffer.concat([data,indices,Buffer.alloc(align(indices.length)),tex,Buffer.alloc(align(tex.length))]);
  const model={
    asset:{version:'2.0',generator:'MIAOWL CHAOS • folded LOD'},
    buffers:[{byteLength:bin.length}],
    bufferViews:[{buffer:0,byteOffset:0,byteStride:32,byteLength:data.length,target:34962},
      {buffer:0,byteOffset:data.length,byteLength:indices.length,target:34963},
      {buffer:0,byteOffset:texOffset,byteLength:tex.length}],
    accessors:[{bufferView:0,type:'VEC3',componentType:5126,count:remap.size,min:lo,max:hi},
      {bufferView:0,type:'VEC3',componentType:5126,count:remap.size,byteOffset:12},
      {bufferView:0,type:'VEC2',componentType:5126,count:remap.size,byteOffset:24},
      {bufferView:1,type:'SCALAR',componentType:large?5125:5123,count:triangles.length}],
    images:[{mimeType:'image/jpeg',bufferView:2}],textures:[{source:0}],
    materials:[{doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.86}}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],
    nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0
  };
  const raw=Buffer.from(JSON.stringify(model)),meta=Buffer.concat([raw,Buffer.alloc(align(raw.length),32)]);
  const header=Buffer.from(new Uint32Array([0x46546c67,2,28+meta.length+bin.length,meta.length,0x4e4f534a]).buffer);
  const body=Buffer.from(new Uint32Array([bin.length,0x004e4942]).buffer);
  fs.writeFileSync(path.join(__dirname,'dist',name),Buffer.concat([header,meta,body,bin]));
  console.log(name,remap.size,'vertices',triangles.length/3,'triangles',bin.length,'bytes');
}
(async()=>{
  await build(.0145,1024,'miaowl-folded.glb');
  await build(.0265,512,'miaowl-folded-lite.glb');
})();
