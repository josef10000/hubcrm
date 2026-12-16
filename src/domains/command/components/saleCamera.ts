import { Camera, Spherical, Vector3, MathUtils, Group } from 'three';
import type { GlobeSaleRegion } from '../hooks/useGlobeSales';
import { latLonToVector3 } from '../three/earthGeo';

const ease = (value:number) => {
  const t=MathUtils.clamp(value,0,1);
  return t*t*(3-2*t);
};

// Fly on an orbit so that even antipodal destinations never cross the globe.
export function saleCamera(camera:Camera, target:Vector3, earth:Group) {
  const start=new Spherical(), end=new Spherical(), frame=new Spherical();
  let age=0, active=false, restingDistance=0;
  function focus({lat,lon}:GlobeSaleRegion){
    if(!Number.isFinite(lat) || !Number.isFinite(lon))return;
    start.setFromVector3(camera.position.clone().sub(target));
    if(!active) restingDistance=start.radius;
    end.setFromVector3(latLonToVector3(lat,lon,1).applyQuaternion(earth.quaternion).sub(target));
    end.makeSafe();
    const angle=end.theta-start.theta;
    end.theta=start.theta+Math.atan2(Math.sin(angle),Math.cos(angle));
    age=0;
    active=true;
  }
  function update(delta:number){
    if(!active)return false;
    age+=delta;
    const approach=ease(age/1.15);
    const release=ease((age-1.75)/1.1);
    const near=Math.min(restingDistance,2.1);
    frame.set(
      MathUtils.lerp(MathUtils.lerp(start.radius,near,approach),restingDistance,release),
      MathUtils.lerp(start.phi,end.phi,approach),
      MathUtils.lerp(start.theta,end.theta,approach),
    );
    camera.position.setFromSpherical(frame).add(target);
    if(release===1) active=false;
    return true;
  }
  return {focus,update,cancel(){active=false;}};
}
