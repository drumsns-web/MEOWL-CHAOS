// Assemble a local, self-contained build. No bundler or network required.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dist=fileURLToPath(new URL('./dist/',import.meta.url));
const read=file=>fs.readFileSync(path.join(dist,file),'utf8');
const files=['vendor/three.core.min.js','vendor/three.module.min.js','utils/BufferGeometryUtils.js','vendor/GLTFLoader.js',
  'bindings.mjs','miaowl-rig.mjs','real-flock.mjs','meadow-cat.mjs','physics.mjs','camera.mjs','island.mjs','action.mjs','clips.mjs','jet-clips.mjs','sea-clips.mjs','sea-sound.mjs','pool-clips.mjs','jets.mjs','skyguard.mjs','patrol.mjs','prize.mjs','lifeline.mjs','rescue.mjs','japan-data.mjs','airports.mjs','chart-tiles.mjs','imagery.mjs','rural.mjs','enoshima.mjs','city.mjs','plateau.mjs','aerial.mjs','terrain.mjs','castle-data.mjs','keeps.mjs','tokyo.mjs','kotoku.mjs','regional.mjs','landmarks.mjs','venues.mjs','shrines.mjs','pilgrimage.mjs','sights.mjs','japan.mjs','sound.mjs','summer.mjs','software3d.js','valley.mjs','orbit.mjs','valley-assets.mjs','roads.mjs','locals.mjs','meadow.mjs','wildlife.mjs','village.mjs','market.mjs','airframes.mjs','barrier.mjs','ski.mjs','propulsion.mjs','boat.mjs','cruiser.mjs','homestead.mjs','cockpit.mjs','nest.mjs','english-voice.mjs','english.mjs','twilight.mjs','atlas.mjs','roam.mjs','game.js','lite.js','boot.js'];
// Keep the path used by existing browser tabs, even as the title version changes.
const watch=process.argv.includes('--watch');
const fixed=fileURLToPath(new URL('../MIAOWL_CHAOS_v3.1.html',import.meta.url));
const out=process.argv.slice(2).find(a=>a!=='--watch')||fixed;
if(path.resolve(out).startsWith(path.resolve(dist)+path.sep))throw Error('Choose an output outside dist');
function build(){
const modules=[],loading=new Set(),ready=new Set();
function addModule(file){
  if(ready.has(file))return;
  if(loading.has(file))throw Error('Circular import: '+file);
  loading.add(file);
  const deps={};
  // Resolve relative import paths before the JavaScript becomes a Blob URL.
  let source=read(file).replace(/((?:\bfrom\s*|\bimport\s*\(\s*)['"])(three|\.\.?\/[^'"]+)(['"])/g,(_,start,name,end)=>{
    const target=name==='three'?'vendor/three.module.min.js':path.posix.normalize(path.posix.join(path.posix.dirname(file),name.split('?')[0]));
    if(!files.includes(target))throw Error('Unknown import '+target);
    deps[name]=target;
    return start+'__external__'+target+'__'+end;
  });
  if(file==='game.js')source=source.replace("loader.loadAsync('./'+name+suffix)","loader.loadAsync(window.localAsset(name+suffix))");
  if(file==='lite.js'){
    source=source.replace(/'\.\/(miaowl-[a-z-]+\.webp)'/g,"window.localAsset('$1')");
    source=source.replace("'./miaowl-'+i+'.png'","window.localAsset('miaowl-'+i+'.png')");
  }
  const dependencies=[...new Set(Object.values(deps))];
  for(const dep of dependencies)addModule(dep);
  modules.push([file,source,dependencies]);
  loading.delete(file);ready.add(file);
}
for(const file of files)addModule(file);
const assets={};
for(const file of fs.readdirSync(dist)){
  if(/\.(png|glb|webp|wav)$/.test(file))if(!file.startsWith('icon-'))assets[file]=fs.readFileSync(path.join(dist,file)).toString('base64');
}
function start(modules,assets){
  const urls=new Map();
  window.localAsset=name=>{
    if(!urls.has(name)){
      const s=atob(assets[name]), bytes=new Uint8Array(s.length);
      for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
      const type=name.endsWith('.wav')?'audio/wav':name.endsWith('.glb')?'model/gltf-binary':name.endsWith('.webp')?'image/webp':'image/png';
      urls.set(name,URL.createObjectURL(new Blob([bytes],{type})));
      delete assets[name];
    }
    return urls.get(name);
  };
  for(const [name,source,deps] of modules){
    let code=source;
    for(const dep of deps){
      if(!urls.has(dep))throw Error('Missing dependency '+dep);
      code=code.split('__external__'+dep+'__').join(urls.get(dep));
    }
    urls.set(name,URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  }
  import(urls.get('boot.js'));
}
const payload='('+start.toString()+')('+JSON.stringify(modules).replace(/</g,'\\u003c')+','+JSON.stringify(assets)+');';
const html=read('index.html')
  .replace(/<link rel="(?:apple-touch-icon|manifest)"[^>]*>/g,'')
  .replace('href="./icon-48.png"','href="data:image/png;base64,'+fs.readFileSync(path.join(dist,'icon-48.png')).toString('base64')+'"')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script type="importmap">.*?<\/script>/,()=> '<!--\n'+read('vendor/LICENSE')+'\n-->')
  .replace(/<script type="module" src="[^"]+"><\/script>/,()=>'<script>'+payload+'</script>');
// Swap only after a complete build, so a refresh never reads half a file.
const temp=out+'.'+process.pid+'.tmp';
try{
  fs.writeFileSync(temp,html);
  fs.renameSync(temp,out);
}finally{
  if(fs.existsSync(temp))fs.unlinkSync(temp);
}
console.log(out,fs.statSync(out).size,'bytes');
}
build();
if(watch){
  let timer;
  fs.watch(dist,{recursive:true},()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{
      try{build()}catch(err){console.error(err.message)}
    },260);
  });
  console.log('Watching dist. Refresh the same browser tab after a build.');
}
