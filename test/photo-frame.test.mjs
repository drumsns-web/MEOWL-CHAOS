import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector2,Vector4} from '../dist/vendor/three.module.min.js';
import {photoFrame,tileAt} from '../dist/imagery.mjs';
import {projectJapan} from '../dist/japan.mjs';

test('Aerial tints line up with terrain tiles near buildings across Japan',()=>{
 for(const [lat,lon] of [[35.69,139.69],[43.06,141.35],[26.21,127.68],[33.59,130.4]]){
  const x=4096*(.5+lon/360),y=4096*(.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI));
  const origin=new Vector2(),axes=new Vector4();
  photoFrame({x,y},projectJapan,origin,axes);
  for(const [u,v] of [[.086,-.06],[-.098,-.04],[0,.075],[0,0]]){
   const loc=tileAt(x+u,y+v),p=projectJapan(loc.lat,loc.lon);
   const dx=p.x-origin.x,dz=p.z-origin.y;
   const error=Math.hypot(dx*axes.x+dz*axes.y-u,dx*axes.z+dz*axes.w-v);
   assert.ok(error*4096<.2,'within a fifth of a zoom 16 pixel');
  }
 }
});