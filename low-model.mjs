import {NodeIO} from '@gltf-transform/core';
import {simplify,weld,prune,textureCompress} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
const io=new NodeIO();const doc=await io.read('dist/miaowl.glb');await MeshoptSimplifier.ready;
await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.075,error:.045}),prune(),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[512,512],quality:86}));
console.log(doc.getRoot().listMeshes().map(m=>m.listPrimitives().map(p=>[p.getAttribute('POSITION').getCount(),p.getIndices().getCount()])));
await io.write('dist/miaowl-lite.glb',doc);
