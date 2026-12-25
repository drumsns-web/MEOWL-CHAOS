import {clamp} from './valley.mjs';

// Shared throttle and ignition curve for the airship and the sea cruiser.
// Altitude, navigation and the available stopping distance belong to each vehicle.
export const soundSpeed=340,jetAccel=115,jetBrake=185;
export const hyperSpeed=12000/3.6,hyperAccel=1250,hyperBrake=2000,ignitionDelay=4.8;

export function jetSpeed(v,target,dt){
 return v+clamp(target-v,-jetBrake*dt,jetAccel*dt);
}
export const hyperActive=a=>a.hyper==='run'||a.hyper==='align';
export function ignite(a){
 a.v=Math.max(0,a.v);
 a.sonic=a.speedLock=0;
 a.hyper=a.route?'align':'run';
 a.spool=ignitionDelay;
}
export function stopHyper(a){
 if(hyperActive(a)){a.spool=0;a.hyper='brake'}
}
export function hyperVelocity(v,target,dt){
 return v+clamp(target-v,-hyperBrake*dt,hyperAccel*dt);
}
