import { NodeIO } from '@gltf-transform/core';
import { simplify, weld, prune, textureCompress, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const io = new NodeIO();
const doc = await io.read(process.argv[2]);
await MeshoptSimplifier.ready;
console.log('loaded');
// Do not keep unnecessary metallic and normal maps in this realtime, stylized prototype.
for(const m of doc.getRoot().listMaterials()) {m.setMetallicFactor(0).setMetallicRoughnessTexture(null).setNormalTexture(null).setRoughnessFactor(.85)}
await doc.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:0.025,error:0.025}),prune(), textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[1024,1024],quality:82}));
console.log(doc.getRoot().listMeshes().map(m=>m.listPrimitives().map(p=>[p.getAttribute('POSITION').getCount(),p.getIndices().getCount()])));
await io.write('dist/miaowl.glb',doc);
