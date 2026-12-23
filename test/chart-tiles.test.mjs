import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectJapan,coordinatesJapan} from '../dist/japan.mjs';
import {AtlasView,sameLocation} from '../dist/atlas.mjs';
import {ChartTiles,chartPlan,mapLink} from '../dist/chart-tiles.mjs';

const locations=[[35.69389,139.70361],[35.54968,139.78696],[43.06,141.35],[26.21,127.68],[35.36063,138.72736]];
test('The external link refers to the selected point, including destinations far from the projection centre',()=>{
 for(const [lat,lon] of [...locations,[33.5,136.1]]){
  const p=projectJapan(lat,lon),q=coordinatesJapan(p);
  assert.ok(Math.abs(q.lat-lat)+Math.abs(q.lon-lon)<1e-8);
  const link=new URL(mapLink(p));
  assert.equal(link.origin+link.pathname,'https://www.google.com/maps/search/');
  assert.equal(link.searchParams.get('api'),'1');
  assert.equal(link.searchParams.get('query'),lat.toFixed(6)+','+lon.toFixed(6));
  assert.equal(link.searchParams.size,2);
 }
});
test('Detailed charts stay within the published zoom ranges, using a bounded visible tile set',()=>{
 const view=new AtlasView();
 for(const [lat,lon] of locations){
  for(const zoom of [1,16,32,192,500,512,800,1024,2500,8192]){
   view.center(projectJapan(lat,lon),zoom);
   assert.equal(view.zoom,zoom);
   assert.deepEqual(chartPlan(view,'terrain'),[]);
   for(const kind of ['ort','std']){
    const photo=kind==='ort',plan=chartPlan(view,kind);
    if(zoom<(photo?512:32)){assert.deepEqual(plan,[]);continue}
    assert.ok(plan.length>0&&plan.length<=48);
    for(const tile of plan){
     const [type,level]=tile.key.split('/');
     assert.equal(type,kind);
     assert.ok(+level>=(photo?14:9)&&+level<=18);
     assert.ok(tile.key.endsWith(photo?'.jpg':'.png'));
    }
    const {centre,dx,dz,ex,ez,key}=plan[0],z=+key.split('/')[1],n=2**z;
    const x=view.x-centre.x,y=view.z-centre.z,det=dx*ez-ex*dz;
    const u=.5+(x*ez-y*ex)/det,v=.5+(y*dx-x*dz)/det;
    const a=n*(.5+lon/360),b=n*(.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI));
    assert.ok(Math.abs(u+Number(key.split('/')[2])-a)*256<1);
    assert.ok(Math.abs(v+parseInt(key.split('/')[3])-b)*256<1);
   }
  }
 }
 view.center({x:0,z:0},1e6);
 assert.equal(view.zoom,8192);
});
test('Closing the chart cancels pending requests, releases decoded images and prevents stale redraws',async t=>{
 const view=new AtlasView();
 view.center(projectJapan(...locations[0]),1024);
 let closed=0;
 const status={},signals=[];
 t.mock.method(globalThis,'fetch',async(url,{signal,credentials,referrerPolicy})=>{
  signals.push({url,signal,credentials,referrerPolicy});
  return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('closed'))));
 });
 const tiles=view.tiles=new ChartTiles(view,{querySelectorAll:()=>[]},status);
 tiles.kind='std';
 tiles.plan();
 clearTimeout(tiles.timer);
 tiles.timer=0;
 tiles.pump();
 assert.equal(signals.length,3);
 tiles.cache.set('sample',{close(){closed++}});
 globalThis.cancelAnimationFrame=()=>{};
 try{tiles.close()}finally{delete globalThis.cancelAnimationFrame}
 await new Promise(r=>setImmediate(r));
 assert.equal(view.tiles,null);
 assert.equal(status.textContent,'');
 assert.equal(closed,1);
 assert.equal(signals.length,3);
 for(const r of signals){
  assert.ok(r.url.startsWith('https://cyberjapandata.gsi.go.jp/xyz/std/'));
  assert.ok(r.signal.aborted);
  assert.equal(r.credentials,'omit');
  assert.equal(r.referrerPolicy,'no-referrer');
 }
});
test('The game links the GSI tile catalogue and credits processed sources in the chart',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 const credits=html.split('id="jpCredits"')[1].split('</details>')[0];
 assert.ok(credits.includes('https://maps.gsi.go.jp/development/ichiran.html'));
 for(const label of ['国土地理院','標高タイル','標準地図','オルソ画像','加工','国土地理院最適化ベクトルタイル','PLATEAU','localgovjp','OurAirports'])assert.ok(credits.includes(label));
 assert.ok(!html.includes('maps.googleapis.com'));
});

test('Route framing includes the aircraft and destination at both local and national scales',()=>{
 const view=new AtlasView();
 const hnd=projectJapan(...locations[1]);
 for(const origin of [hnd,...locations.map(q=>projectJapan(...q)),projectJapan(35.06,138.71)]){
  view.frameRoute(origin,hnd);
  for(const p of [origin,hnd]){
   const [u,v]=view.project(p);
   assert.ok(u>=.13&&u<=.87&&v>=.22&&v<=.78);
  }
  assert.ok(view.zoom>=1&&view.zoom<=1024);
 }
 assert.ok(sameLocation(hnd,{...hnd,name:'copy'}));
 assert.ok(!sameLocation({...hnd,name:'Tokyo'},{...hnd,x:hnd.x+100,name:'Tokyo'}));
 assert.ok(!sameLocation(null,hnd));
});

test('Layer changes retain only the map at the current location and discard failed coverage',()=>{
 const view=new AtlasView();
 view.center(projectJapan(...locations[0]),1024);
 const tiles=new ChartTiles(view,{querySelectorAll:()=>[]},{});
 tiles.repaint=()=>{};
 try{
  tiles.kind='std';
  tiles.plan();
  const standard=tiles.tiles;
  for(const tile of standard)tiles.cache.set(tile.key,{close(){}});
  tiles.kind='ort';
  tiles.plan();
  assert.equal(tiles.previous,standard);
  assert.match(tiles.status.textContent,/航空写真/);
  for(const tile of tiles.tiles)tile.failed=true;
  tiles.progress();
  assert.equal(tiles.previous,null);
  assert.match(tiles.status.textContent,/地形/);
  tiles.kind='std';tiles.plan();
  tiles.kind='ort';
  view.center(projectJapan(...locations[2]));
  tiles.plan();
  assert.equal(tiles.previous,null);
 }finally{clearTimeout(tiles.timer)}
});

test('Switching to an already available layer starts a short transition, without more requests',()=>{
 const view=new AtlasView();
 view.center(projectJapan(...locations[0]),1024);
 const tiles=new ChartTiles(view,{querySelectorAll:()=>[]},{});
 tiles.repaint=()=>{};
 try{
  for(const kind of ['std','ort']){
   for(const t of chartPlan(view,kind))tiles.cache.set(t.key,{close(){}});
   tiles.kind=kind;
   tiles.plan();
  }
  assert.ok(tiles.previous);
  assert.ok(Number.isFinite(tiles.blendStart));
  assert.equal(tiles.active.size,0);
  assert.equal(tiles.status.textContent,'');
  tiles.kind='terrain';tiles.plan();
  assert.equal(tiles.previous,null);
  assert.equal(tiles.tiles.length,0);
 }finally{clearTimeout(tiles.timer)}
});