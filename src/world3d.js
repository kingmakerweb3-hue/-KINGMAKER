import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";

(() => {
  "use strict";
  const host=document.getElementById("world3d-viewport");
  if(!host)return;
  let scene,camera,renderer,controls,sunLight,starField,moonObject,auroraMesh,landGroup,buildingGroup,peopleGroup,remotePeopleGroup,roadGroup,playerRoadGroup,districtGroup,trafficGroup,resourceGroup,territoryGroup,shippingGroup,passengerGroup,cloudGroup,harborGroup,cargoShip,lighthouseBeacon,windFarmGroup,solarFarmGroup,waterMesh,waterPositions,terrainMesh;
  const trafficVehicles=[];
  const shippingVessels=[];
  const passengerVessels=[];
  const windTurbineRotors=[];
  const solarTrackers=[];
  let lastState=null,animationId=0,autoRotate=true,resizeObserver,clock,selectedBuilding=null,roadMode=false,roadStart=null,selectedDistrict=null,districtMode=false,exploreMode=false,selectedCitizenId=null,selectedCitizenTerritoryId=null,groundViewMode=false,groundViewCitizenId=null,groundViewTerritoryId=null,groundViewControlsState=null,groundResourceNodeId=null,groundBuildingSelection=null,raycaster,groundPlane,previewMarker,placementPointer=null,territorySignature="",shippingSignature="",passengerSignature="",navigationSignature="",remoteResidentSignature="",worldFitted=false,fittedWorldExtent=0,waypointGroup,lastAnimationTime=0,waterNormalFrame=0;
  const residentPathHistory=new Map();
  const COLORS={farm:0xc6a35d,mine:0x78838d,workshop:0x9c7652,factory:0x697b8e,transport:0x9b9b8b,market:0xc49b52,academy:0x8b80b8,power:0x75b9c9,housing:0xd6c5a3};
  const material=(color,roughness=.86)=>new THREE.MeshStandardMaterial({color,roughness});
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const rand=(x,z)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);};
  const heightAt=(x,z)=>{const angle=Math.atan2(z,x),coast=14.1+Math.sin(angle*3+1.1)*.85+Math.sin(angle*7-.6)*.34,edge=THREE.MathUtils.smoothstep(coast-Math.hypot(x,z),0,2.2),raw=Math.sin(x*.19+Math.cos(z*.13))*Math.cos(z*.21)*.72+Math.sin((x+z*.62)*.43)*Math.cos((z-x*.28)*.37)*.42+Math.sin(x*.91+z*.36)*Math.cos(z*.83-x*.2)*.11+Math.max(0,1-Math.hypot(x+3,z-2)/7)*1.05;return raw*edge*1.35-.2;};
  function islandHeightAt(x,z,territory){
    const dx=x-territory.x,dz=z-territory.z,distance=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
    const coast=territory.radius+Math.sin(angle*3+territory.phase)*.42+Math.sin(angle*5-territory.phase)*.2;
    const edge=THREE.MathUtils.smoothstep(coast-distance,0,1.35);
    const raw=Math.sin(dx*.54+territory.phase)*Math.cos(dz*.61-territory.phase)*.46+
      Math.sin((dx+dz*.62)*.82)*Math.cos((dz-dx*.28)*.73)*.28+
      Math.max(0,1-Math.hypot(dx+1.1,dz-1.4)/(territory.radius*.52))*.62;
    return raw*edge*.92-.18;
  }
  function heightAtWorld(x,z,territoryId){
    if(!territoryId||territoryId==="home")return heightAt(x,z);
    const territory=lastState?.world?.territories?.find(item=>item.id===territoryId);
    return territory?islandHeightAt(x,z,territory):-.18;
  }

  function makeTree(x,z,scale=1){
    const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);g.scale.setScalar(scale);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.075,.14,.82,8),material(0x594331,.98));trunk.position.y=.4;trunk.castShadow=true;g.add(trunk);
    const tone=rand(x,z),crownMat=material(tone>.66?0x315d43:tone>.33?0x426f4b:0x587d50,1);
    for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.58-i*.09,2),crownMat);crown.position.set((rand(x+i,z)-.5)*.18,.92+i*.34,(rand(x,z+i)-.5)*.18);crown.scale.set(1,.9,1);crown.castShadow=true;g.add(crown);}
    landGroup.add(g);
  }
  function makeResourceMarker(node){
    const palette={"Fertile soil":0x82a95d,Iron:0x87929a,Copper:0xc27b4b,Coal:0x3c4650,Timber:0x6e9a59,Stone:0x9c9b91,"Fresh water":0x58a8d4,"Rare crystals":0x9a82d8};
    const color=node.depleted?0x6d7780:(palette[node.resource]||0xc7ad72);
    const group=new THREE.Group();
    group.position.set(node.x,heightAtWorld(node.x,node.z,node.territoryId)+.12,node.z);
    group.userData.resourceNodeId=node.id;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.065,8,28),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:node.operational && !node.depleted ? 0.34 : 0.08,roughness:.62,transparent:node.depleted,opacity:node.depleted ? 0.5 : 1}));
    ring.rotation.x=-Math.PI/2;group.add(ring);
    const crystalGeometry=node.resource==="Rare crystals"?new THREE.OctahedronGeometry(.34,1):new THREE.DodecahedronGeometry(.32,0);
    const count=node.resource==="Rare crystals"?3:2;
    for(let i=0;i<count;i++){
      const crystal=new THREE.Mesh(crystalGeometry,material(color,.72));
      crystal.position.set((i-(count-1)/2)*.22,.28+(i%2)*.12,(i%2?-.12:.12));
      crystal.scale.set(.72,1.1,.72);crystal.rotation.y=i*.8;crystal.userData.resourceNodeId=node.id;group.add(crystal);
    }
    if(node.operational&&!node.depleted){
      const rig=new THREE.Mesh(new THREE.BoxGeometry(.48,.34,.42),material(0x596a70,.9));
      rig.position.set(0,.18,0);group.add(rig);
      const mast=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.62,7),material(0xd7c08b,.7));
      mast.position.set(.28,.42,0);group.add(mast);
    }
    resourceGroup.add(group);
  }
  function makeBuilding(type,index,total,position,territoryId="home",ownerId=position?.ownerId||"player"){
    const angle=index*2.399963,ring=2.7+Math.floor(index/9)*1.7;
    const x=position?.x??Math.cos(angle)*ring,z=position?.z??Math.sin(angle)*ring;
    const g=new THREE.Group();g.position.set(x,heightAtWorld(x,z,territoryId),z);const level=Number.isInteger(position?.level)?Math.max(1,Math.min(3,position.level)):1;g.scale.setScalar(1+(level-1)*.1);
    const palette={farm:0x9b865f,mine:0x697783,workshop:0x8b7866,factory:0x697985,transport:0x929b9b,market:0x9b8668,academy:0x777f93,power:0x718e96,housing:0x9c9a8b};
    const color=palette[type]||0x8c989d;
    const floors=type==="factory"?4:type==="academy"?5:type==="housing"?4:type==="market"?3:type==="transport"?3:2;
    const w=type==="factory"?1.35:type==="farm"?1.6:.9,depth=type==="farm"?1.45:.9,height=floors*.42;
    const base=new THREE.Mesh(new THREE.BoxGeometry(w,height,depth),new THREE.MeshStandardMaterial({color,roughness:.76,metalness:.12}));base.position.y=height/2;base.castShadow=true;base.receiveShadow=true;g.add(base);
    if(type==="farm"){
      const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.12,.14,depth+.12),material(0x59483c));roof.position.y=height+.06;g.add(roof);
      for(let row=0;row<4;row++){const crop=new THREE.Mesh(new THREE.BoxGeometry(1.3,.035,.08),material(0x527344));crop.position.set(0,.08,(row-1.5)*.28);g.add(crop);}
    }else{
      const windowMat=new THREE.MeshStandardMaterial({color:0x9eb8bb,emissive:0x314c54,emissiveIntensity:.22,metalness:.35,roughness:.28});
      for(let floor=0;floor<floors;floor++)for(let col=0;col<3;col++)for(const side of [-1,1]){
        const win=new THREE.Mesh(new THREE.BoxGeometry(.16,.17,.025),windowMat);win.position.set((col-1)*w*.29,height-(floor+.55)*.42,side*(depth/2+.014));g.add(win);
      }
      const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.1,.12,depth+.1),material(0x414e59,.72));roof.position.y=height+.06;g.add(roof);
      const rooftop=new THREE.Mesh(new THREE.BoxGeometry(w*.38,.18,depth*.38),material(color));rooftop.position.set(0,height+.2,0);g.add(rooftop);
    }
    if(type==="factory"){
      for(let k=0;k<2;k++){const stack=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,.85,10),material(0x555f68));stack.position.set(.3+k*.38,height+.48,0);stack.castShadow=true;g.add(stack);}
    }
    if(type==="power"){
      const mast=new THREE.Mesh(new THREE.CylinderGeometry(.025,.045,2.2,8),material(0xb7c2c5));mast.position.set(.55,height+.95,0);g.add(mast);
      for(let k=-1;k<=1;k++){const arm=new THREE.Mesh(new THREE.BoxGeometry(.85,.045,.05),material(0xb7c2c5));arm.position.set(.55,height+1.65+k*.2,0);g.add(arm);}
    }
    if(type==="transport"){
      const canopy=new THREE.Mesh(new THREE.BoxGeometry(1.2,.1,1.05),material(0x4d6675));canopy.position.y=height+.25;g.add(canopy);
      for(let k=0;k<3;k++){const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.5,8),material(0xc0c5c2));pillar.position.set((k-1)*.42,height,0);g.add(pillar);}
    }
    if(type!=="farm"&&type!=="transport"){
      const door=new THREE.Mesh(new THREE.BoxGeometry(.22,.34,.045),material(type==="market"?0x725039:0x394b57));
      door.position.set(0,.17,depth/2+.025);g.add(door);
      const canopy=new THREE.Mesh(new THREE.BoxGeometry(.42,.055,.18),material(type==="market"?0xd3a65f:0x536b79));
      canopy.position.set(0,.39,depth/2+.06);g.add(canopy);
    }
    if(["factory","academy","market","housing"].includes(type)){
      const panelMat=new THREE.MeshStandardMaterial({color:0x294d68,metalness:.62,roughness:.28,emissive:0x102c42,emissiveIntensity:.24});
      const panelFrame=material(0x9ba9ad,.7);
      for(let k=0;k<2;k++){
        const panel=new THREE.Mesh(new THREE.BoxGeometry(w*.34,.045,depth*.32),panelMat);
        panel.position.set((k-.5)*w*.42,height+.18,0);panel.rotation.x=-.12;g.add(panel);
        const frame=new THREE.Mesh(new THREE.BoxGeometry(w*.36,.035,depth*.34),panelFrame);
        frame.position.set((k-.5)*w*.42,height+.145,0);frame.rotation.x=-.12;g.add(frame);
      }
    }
    if(type==="market"){
      const sign=new THREE.Mesh(new THREE.BoxGeometry(.62,.18,.055),material(0xe1bd72));
      sign.position.set(0,height*.72,depth/2+.055);g.add(sign);
    }
    if(ownerId!=="player"){const ownerColor=TERRITORY_COLORS[ownerId]||0x9aa5ad,pole=new THREE.Mesh(new THREE.CylinderGeometry(.018,.025,.62,6),material(0xc5c9c4));pole.position.set(w*.48,height+.36,0);g.add(pole);const banner=new THREE.Mesh(new THREE.BoxGeometry(.38,.22,.035),material(ownerColor));banner.position.set(w*.48+.18,height+.57,0);g.add(banner);}
    g.userData.buildingType=type;g.userData.territoryId=territoryId;g.userData.worldPosition={x,z};g.userData.facilityId=position?(position.id||window.KingmakerEngine?.facilityIdForPlacement?.({type,x,z,territoryId})):null;g.userData.ownerId=ownerId;g.userData.facilityLevel=level;g.userData.rivalFacilityId=ownerId==="player"?null:(position?.id||null);
    buildingGroup.add(g);
  }
  function clearGroup(group){while(group.children.length){const obj=group.children.pop();obj.traverse?.(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});}}
  const TERRITORY_COLORS={player:0xe5bd62,aurelia:0x69a9c8,northreach:0x9a8b79,meridian:0x71b98d,solenne:0xd6a96c,ironmarch:0xb87972,duneward:0xc18c5b,unclaimed:0x6ed2bd};
  function worldExtentFor(territories=lastState?.world?.territories||[]){
    let extent=30.5;
    for(const territory of territories){
      extent=Math.max(extent,Math.abs(territory.x)+territory.radius+2,Math.abs(territory.z)+territory.radius+2);
    }
    return extent;
  }
  function fitWorldView(){
    if(!camera||!controls)return;
    const aspect=Math.max(.5,host.clientWidth/Math.max(1,host.clientHeight));
    const halfExtent=worldExtentFor(),fov=camera.fov*Math.PI/180;
    const distance=halfExtent/(Math.tan(fov/2)*Math.min(1,aspect))*1.08;
    camera.position.set(0,distance*.6,distance*.8);
    controls.target.set(0,0,0);
    controls.maxDistance=Math.max(140,distance*1.8);
    controls.update();
    fittedWorldExtent=halfExtent;
  }
  function makeMilitaryInstallation(territory,parent){
    const level=Math.max(0,Math.min(3,territory.fortificationLevel||0));
    const units=Math.max(0,territory.garrison||0);
    const ownerColor=TERRITORY_COLORS[territory.owner]||0x8da0ad;
    if(level>0){
      const radius=territory.radius*(territory.id==="home" ? 0.52 : 0.56);
      const wallY=islandHeightAt(territory.x,territory.z,territory)+.12;
      const wall=new THREE.Mesh(new THREE.TorusGeometry(radius,.085+level*.035,7,64),material(0x858d94,.9));
      wall.rotation.x=-Math.PI/2;wall.position.set(territory.x,wallY,territory.z);parent.add(wall);
      const towerCount=Math.min(6,level*2);
      for(let index=0;index<towerCount;index++){
        const angle=territory.phase+index*Math.PI*2/towerCount;
        const x=territory.x+Math.cos(angle)*radius,z=territory.z+Math.sin(angle)*radius,y=islandHeightAt(x,z,territory);
        const tower=new THREE.Group();tower.position.set(x,y,z);
        const stone=material(0x8b9296,.92),roof=material(ownerColor,.72);
        const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.2,.27,.76,8),stone);shaft.position.y=.38;shaft.castShadow=true;tower.add(shaft);
        const cap=new THREE.Mesh(new THREE.ConeGeometry(.3,.38,8),roof);cap.position.y=.94;cap.castShadow=true;tower.add(cap);
        parent.add(tower);
      }
    }
    if(units>0){
      const x=territory.x-territory.radius*.13,z=territory.z+territory.radius*.12,y=islandHeightAt(x,z,territory);
      const barracks=new THREE.Group();barracks.position.set(x,y+.02,z);
      const walls=material(0x8b897c,.94),roof=material(0x4a5360,.86);
      const body=new THREE.Mesh(new THREE.BoxGeometry(.95,.58,.82),walls);body.position.y=.29;body.castShadow=true;barracks.add(body);
      const canopy=new THREE.Mesh(new THREE.ConeGeometry(.72,.48,4),roof);canopy.position.y=.82;canopy.rotation.y=Math.PI/4;canopy.castShadow=true;barracks.add(canopy);
      const banner=new THREE.Mesh(new THREE.BoxGeometry(.32,.22,.035),new THREE.MeshStandardMaterial({color:ownerColor,roughness:.7,side:THREE.DoubleSide}));
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.018,.024,.8,6),material(0xc2c5c4,.7));pole.position.set(.68,.55,0);barracks.add(pole);
      const cloth=banner.clone();cloth.position.set(.68,.82,0);barracks.add(cloth);
      parent.add(barracks);
      for(let index=0;index<Math.min(4,units);index++){
        const angle=index*Math.PI/2+.35,marker=new THREE.Group();
        marker.position.set(x+Math.cos(angle)*1.05,y+.03,z+Math.sin(angle)*1.05);
        const shield=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.08,6),new THREE.MeshStandardMaterial({color:ownerColor,emissive:ownerColor,emissiveIntensity:.12,roughness:.65}));
        shield.rotation.x=Math.PI/2;marker.add(shield);parent.add(marker);
      }
    }
  }
  function makeGeneratedSettlement(territory,parent){
    const profile=window.KingmakerEngine?.settlementProfile?.(territory,lastState?.rivals||{});
    if(!profile)return null;
    const settlement=new THREE.Group();
    settlement.userData.generatedSettlement=true;
    settlement.userData.territoryId=territory.id;
    settlement.userData.ownerId=territory.owner;
    settlement.userData.tier=profile.tier;
    settlement.userData.buildingCount=profile.buildingCount+1;
    settlement.userData.capital=profile.capital;
    const ownerColor=TERRITORY_COLORS[territory.owner]||0x8da0ad;
    const focusColors={residential:0xcdbd9e,commercial:0xc9a86c,industrial:0x718493,agricultural:0x8aab68};
    const hallX=territory.x+territory.radius*.08,hallZ=territory.z-territory.radius*.1;
    const hallY=islandHeightAt(hallX,hallZ,territory);
    const plaza=new THREE.Mesh(new THREE.CircleGeometry(Math.min(1.05,territory.radius*.2),28),material(0xb9ad91));
    plaza.rotation.x=-Math.PI/2;plaza.position.set(hallX,hallY+.035,hallZ);settlement.add(plaza);
    const addBuilding=(x,z,kind,index,central=false)=>{
      const y=islandHeightAt(x,z,territory),building=new THREE.Group();
      building.position.set(x,y,z);
      const width=central?1.02:kind==="industrial"?.78:kind==="commercial"?.68:.58;
      const depth=central?.92:kind==="industrial"?.72:.58;
      const height=central?1.18:kind==="commercial"?.82+(index%2)*.12:kind==="industrial"?.62:.48+(index%3)*.07;
      const wallColor=central?0xd7c8a7:(focusColors[kind]||focusColors.residential);
      const body=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material(wallColor));
      body.position.y=height/2;body.castShadow=true;building.add(body);
      const roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(width,depth)*.78,central?.42:.25,4),material(central?ownerColor:0x46596a));
      roof.position.y=height+(central?.2:.12);roof.rotation.y=Math.PI/4;roof.castShadow=true;building.add(roof);
      if(kind==="industrial"){
        const chimney=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.58,7),material(0x59636b));
        chimney.position.set(width*.28,height+.27,0);building.add(chimney);
      }else if(kind==="agricultural"){
        for(let row=0;row<3;row++){
          const crop=new THREE.Mesh(new THREE.BoxGeometry(.38,.035,.07),material(0x668f4e));
          crop.position.set(-.28+row*.22,.06,depth*.62);building.add(crop);
        }
      }else if(kind==="commercial"){
        const awning=new THREE.Mesh(new THREE.BoxGeometry(width*.9,.12,depth*.18),material(ownerColor));
        awning.position.set(0,height*.58,depth*.56);building.add(awning);
      }
      building.userData.generatedSettlementBuilding=true;
      building.userData.territoryId=territory.id;
      building.userData.ownerId=territory.owner;
      building.userData.buildingType=kind;
      settlement.add(building);
    };
    addBuilding(hallX,hallZ,"civic",0,true);
    if(profile.capital){
      const spire=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,1.35,7),material(ownerColor));
      spire.position.set(hallX,hallY+1.65,hallZ);settlement.add(spire);
      const crown=new THREE.Mesh(new THREE.ConeGeometry(.25,.42,6),material(0xd8bd78));
      crown.position.set(hallX,hallY+2.52,hallZ);settlement.add(crown);
    }
    for(let index=0;index<profile.buildingCount;index++){
      const angle=(territory.phase||0)+index*2.399963229728653;
      const ring=territory.radius*(.34+(index%3)*.085);
      const x=territory.x+Math.cos(angle)*ring,z=territory.z+Math.sin(angle)*ring;
      const kind=index%3===0?profile.focusDistrict:"residential";
      addBuilding(x,z,kind,index);
      if(index%2===0){
        const curve=new THREE.LineCurve3(
          new THREE.Vector3(hallX,hallY+.055,hallZ),
          new THREE.Vector3(x,islandHeightAt(x,z,territory)+.055,z)
        );
        settlement.add(new THREE.Mesh(new THREE.TubeGeometry(curve,12,.045,5,false),material(0xb9ad91)));
      }
    }
    parent.add(settlement);
    return profile;
  }
  function makeTerritoryIsland(territory){
    const group=new THREE.Group();group.userData.territoryId=territory.id;
    const n=48,extent=territory.radius+1.05,verts=[],indices=[],colors=[];
    for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){
      const lx=(ix/n-.5)*extent*2,lz=(iz/n-.5)*extent*2;
      const wx=territory.x+lx,wz=territory.z+lz,y=islandHeightAt(wx,wz,territory);
      verts.push(lx,y,lz);
      const color=new THREE.Color(y>.52?0x777e72:y>.12?0x587c55:Math.hypot(lx,lz)>territory.radius-.7?0xa99d78:0x52764e);
      colors.push(color.r,color.g,color.b);
      if(ix<n&&iz<n){const a=iz*(n+1)+ix,b=a+1,c=a+n+1,d=c+1;indices.push(a,c,b,b,c,d);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
    const terrain=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,flatShading:false}));
    terrain.userData.territoryTerrain=true;terrain.position.set(territory.x,0,territory.z);terrain.receiveShadow=true;terrain.castShadow=true;group.add(terrain);
    const beach=new THREE.Mesh(new THREE.CircleGeometry(territory.radius+.28,56),material(0xb8b080));
    beach.rotation.x=-Math.PI/2;beach.position.set(territory.x,-.22,territory.z);group.add(beach);
    const ownerColor=TERRITORY_COLORS[territory.owner]||0x8da0ad;
    const border=new THREE.Mesh(new THREE.TorusGeometry(territory.radius+.34,.105,8,64),new THREE.MeshStandardMaterial({color:ownerColor,emissive:ownerColor,emissiveIntensity:.18,roughness:.65}));
    border.rotation.x=-Math.PI/2;border.position.set(territory.x,-.08,territory.z);group.add(border);
    const flag=new THREE.Group();flag.position.set(territory.x,islandHeightAt(territory.x,territory.z,territory)+.1,territory.z);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.065,2.05,8),material(0xd7d9d3,.65));pole.position.y=1.02;flag.add(pole);
    const cloth=new THREE.Mesh(new THREE.BoxGeometry(.78,.43,.055),new THREE.MeshStandardMaterial({color:ownerColor,roughness:.75,side:THREE.DoubleSide}));
    cloth.position.set(.4,1.72,0);flag.add(cloth);
    const beacon=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:ownerColor,emissive:ownerColor,emissiveIntensity:.7}));
    beacon.position.y=2.16;flag.add(beacon);group.add(flag);
    if(territory.harborLevel>0){
      const angle=territory.phase+Math.PI/2,dx=Math.cos(angle),dz=Math.sin(angle);
      const dockX=territory.x+dx*(territory.radius-.35),dockZ=territory.z+dz*(territory.radius-.35);
      const harbor=new THREE.Group();harbor.position.set(dockX,islandHeightAt(dockX,dockZ,territory)+.04,dockZ);harbor.rotation.y=-angle;
      const timber=material(0x76583d),metal=material(0x56636a,.55),cranePaint=material(0xd5a43e,.58);
      const pier=new THREE.Mesh(new THREE.BoxGeometry(.72,.18,2.65),timber);pier.position.set(0,.08,1.05);pier.castShadow=true;harbor.add(pier);
      for(let plank=0;plank<6;plank++){const board=new THREE.Mesh(new THREE.BoxGeometry(.75,.035,.38),material(plank%2?0x9a7650:0x806044));board.position.set(0,.19,.05+plank*.42);harbor.add(board);}
      for(const side of [-1,1])for(let postIndex=0;postIndex<3;postIndex++){const post=new THREE.Mesh(new THREE.CylinderGeometry(.075,.095,.72,7),timber);post.position.set(side*.28,-.13,.2+postIndex*.86);harbor.add(post);}
      const warehouse=new THREE.Mesh(new THREE.BoxGeometry(1.05,.72,.82),material(0xb8aa8b));warehouse.position.set(0,.42,-.78);harbor.add(warehouse);
      const roof=new THREE.Mesh(new THREE.BoxGeometry(1.2,.12,.95),metal);roof.position.set(0,.84,-.78);harbor.add(roof);
      if(territory.harborLevel>=2){const crane=new THREE.Group();const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,1.25,.12),cranePaint);leg.position.y=.62;crane.add(leg);const boom=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,1.2),cranePaint);boom.position.set(0,1.22,.42);crane.add(boom);const cable=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.5,5),metal);cable.position.set(0,.94,.86);crane.add(cable);harbor.add(crane);}
      if(territory.harborLevel>=3){const beacon=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:0x8be1d8,emissive:0x43bdb3,emissiveIntensity:1.3}));beacon.position.set(0,1.3,1.25);harbor.add(beacon);}
      group.add(harbor);
    }
    const settlement=makeGeneratedSettlement(territory,group);
    if(settlement)group.userData.settlement={...settlement,renderedBuildingCount:settlement.buildingCount+1};
    makeMilitaryInstallation(territory,group);
    territoryGroup.add(group);
  }
  function syncTerritories(territories){
    if(!territoryGroup||!Array.isArray(territories))return;
    const signature=territories.map(t=>[t.id,t.owner,t.x,t.z,t.radius,t.phase,t.harborLevel,t.garrison||0,t.fortificationLevel||0,t.development||0,lastState?.rivals?.[t.owner]?.economicPriority||""].join(":")).join("|");
    if(signature===territorySignature)return;
    clearGroup(territoryGroup);territorySignature=signature;
    territories.filter(t=>t.id!=="home").forEach(makeTerritoryIsland);
    const nextExtent=worldExtentFor(territories);
    if(!worldFitted||Math.abs(nextExtent-fittedWorldExtent)>.5){fitWorldView();worldFitted=true;}
  }
  function syncShippingRoutes(routes,territories){
    if(!shippingGroup||!Array.isArray(routes))return;
    const signature=routes.map(route=>[route.id,route.ownerId||"player",route.partnerId||"",route.sourceId,route.destinationId,route.resource,route.status,route.capacity,route.travelTurns,route.tariffPercent||0].join(":")).join("|");
    if(signature===shippingSignature)return;
    clearGroup(shippingGroup);shippingVessels.length=0;shippingSignature=signature;
    const byId=new Map((territories||[]).map(territory=>[territory.id,territory]));
    const routeColors={food:0x78c88b,materials:0xd4b06a,ore:0x9caab8,power:0x7fc8e8,science:0xb99ce8};
    const nationColors={aurelia:0x78a8d8,northreach:0xd28b70,meridian:0xa58bd8,solenne:0x7ab98b,ironmarch:0xc5a66b,duneward:0xd77c54};
    routes.filter(route=>route.status==="active").forEach((route,index)=>{
      const source=byId.get(route.sourceId),destination=byId.get(route.destinationId),ownerId=route.ownerId||"player";
      if(!source||!destination)return;
      const international=!!route.partnerId;
      const endpointsValid=international
        ? ownerId==="player"&&((source.owner==="player"&&destination.owner===route.partnerId)||(source.owner===route.partnerId&&destination.owner==="player"))
        : source.owner===ownerId&&destination.owner===ownerId;
      if(!endpointsValid)return;
      const rivalOwned=ownerId!=="player";
      const distance=Math.hypot(destination.x-source.x,destination.z-source.z);
      const curve=new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(source.x,.45,source.z),
        new THREE.Vector3((source.x+destination.x)/2,1.7+distance*.055,(source.z+destination.z)/2),
        new THREE.Vector3(destination.x,.45,destination.z)
      );
      const color=international?0xe4bd65:rivalOwned?(nationColors[ownerId]||0x8b9cae):(routeColors[route.resource]||0x80d4d0);
      const line=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.065,6,false),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:international ? .34 : rivalOwned ? .18 : .28,transparent:true,opacity:international ? .9 : rivalOwned ? .58 : .82,roughness:.4}));
      line.userData.shippingRouteId=route.id;line.userData.ownerId=ownerId;line.userData.partnerId=route.partnerId||null;shippingGroup.add(line);
      const vessel=new THREE.Group();
      const hull=new THREE.Mesh(new THREE.BoxGeometry(.48,.2,.95),material(international?0x9a7c42:rivalOwned?color:0x29495b,.5));vessel.add(hull);
      const deck=new THREE.Mesh(new THREE.BoxGeometry(.42,.12,.78),material(0x9a7650));deck.position.y=.14;vessel.add(deck);
      const cargo=new THREE.Mesh(new THREE.BoxGeometry(.27,.25,.3),material(routeColors[route.resource]||0x80d4d0));cargo.position.set(0,.31,-.08);vessel.add(cargo);
      const bridge=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,.2),material(0xd9d5c6));bridge.position.set(0,.3,-.34);vessel.add(bridge);
      shippingGroup.add(vessel);
      shippingVessels.push({mesh:vessel,curve,phase:index*.31,speed:.018+Math.min(.012,1/Math.max(1,route.travelTurns)*.012)});
    });
  }
  function syncPassengerRoutes(routes,territories){
    if(!passengerGroup||!Array.isArray(routes))return;
    const signature=routes.map(route=>[route.id,route.sourceId,route.destinationId,route.status,route.capacity,route.travelTurns,route.inTransit?.passengers||0,route.inTransit?.remainingTurns||0,route.inTransit?.returning?1:0,(route.inTransit?.citizenIds||[]).join(",")].join(":")).join("|");
    if(signature===passengerSignature)return;
    clearGroup(passengerGroup);passengerVessels.length=0;passengerSignature=signature;
    const byId=new Map((territories||[]).map(territory=>[territory.id,territory]));
    routes.filter(route=>route.status==="active"||route.inTransit).forEach((route,index)=>{
      const source=byId.get(route.sourceId),destination=byId.get(route.destinationId);
      if(!source||!destination)return;
      if(!route.inTransit&&(source.owner!=="player"||destination.owner!=="player"||source.harborLevel<1||destination.harborLevel<1))return;
      const distance=Math.hypot(destination.x-source.x,destination.z-source.z);
      const curve=new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(source.x,.5,source.z),
        new THREE.Vector3((source.x+destination.x)/2,2.2+distance*.06,(source.z+destination.z)/2),
        new THREE.Vector3(destination.x,.5,destination.z)
      );
      const line=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.045,6,false),new THREE.MeshStandardMaterial({color:0x7fd8c7,emissive:0x2c8879,emissiveIntensity:.28,transparent:true,opacity:.72,roughness:.42}));
      line.userData.passengerRouteId=route.id;passengerGroup.add(line);
      const ferry=new THREE.Group();
      const hull=new THREE.Mesh(new THREE.BoxGeometry(.62,.22,1.2),material(0x315d67,.48));hull.position.y=0;ferry.add(hull);
      const deck=new THREE.Mesh(new THREE.BoxGeometry(.54,.1,.92),material(0x9b805c));deck.position.y=.15;ferry.add(deck);
      const cabin=new THREE.Mesh(new THREE.BoxGeometry(.36,.34,.42),material(0xe8e2d3,.72));cabin.position.set(0,.36,-.18);ferry.add(cabin);
      const windowMat=material(0x6ca8b1,.35);
      for(const side of [-1,1]){const windowMesh=new THREE.Mesh(new THREE.BoxGeometry(.035,.12,.2),windowMat);windowMesh.position.set(side*.19,.39,-.18);ferry.add(windowMesh);}
      const passengerIds=route.inTransit?.citizenIds||[],passengerRecords=[...(lastState?.citizens||[]),...(lastState?.world?.remoteCitizens||[])],roleColors={farmer:0x6f8954,builder:0xb77a43,engineer:0x547f9d,merchant:0x98734e,researcher:0x766b9d,medic:0x4c9b91,courier:0xc18d42,artisan:0x9a657d};
      for(let seat=0;seat<(route.inTransit?.passengers?3:0);seat++){
        const citizen=passengerRecords.find(item=>item.id===passengerIds[seat]);
        const coat=material(citizen?(roleColors[citizen.role]||0xffd98a):0xffd98a,.72);
        const body=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.14,6),coat);body.position.set((seat-1)*.14,.25,.2);body.userData.citizenId=citizen?.id||null;ferry.add(body);
        const head=new THREE.Mesh(new THREE.SphereGeometry(.04,7,6),material(0xc89d7b,.8));head.position.set((seat-1)*.14,.35,.2);head.userData.citizenId=citizen?.id||null;ferry.add(head);
      }
      ferry.userData.passengerIds=passengerIds.slice();ferry.userData.passengerCount=route.inTransit?.passengers||0;
      passengerGroup.add(ferry);
      passengerVessels.push({mesh:ferry,curve,phase:index*.23,speed:.018+Math.min(.01,1/Math.max(1,route.travelTurns)*.01),routeId:route.id,passengers:route.inTransit?.passengers||0,passengerIds:passengerIds.slice()});
    });
  }
  function inspectPassengerFerries(){
    const records=[...(lastState?.citizens||[]),...(lastState?.world?.remoteCitizens||[])];
    return passengerVessels.map(vessel=>({routeId:vessel.routeId,passengers:vessel.passengers,passengerIds:vessel.passengerIds.slice(),passengerNames:vessel.passengerIds.map(id=>records.find(citizen=>citizen.id===id)?.name).filter(Boolean),position:{x:Number(vessel.mesh.position.x.toFixed(2)),z:Number(vessel.mesh.position.z.toFixed(2))}}));
  }
  function makeDistrict(d){
    const surface=(x,z)=>heightAtWorld(x,z,d.territoryId||"home");
    const colors={residential:0x65b9a0,commercial:0xe4bd65,industrial:0x8c9bb3,agricultural:0x8dbb68};
    const color=colors[d.type]||0xffffff;
    const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.19,side:THREE.DoubleSide,depthWrite:false});
    const ring=new THREE.Mesh(new THREE.CircleGeometry(d.radius,48),mat);ring.rotation.x=-Math.PI/2;ring.position.set(d.x,surface(d.x,d.z)+.075,d.z);districtGroup.add(ring);
    const edge=new THREE.Mesh(new THREE.RingGeometry(d.radius-.055,d.radius,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,side:THREE.DoubleSide}));edge.rotation.x=-Math.PI/2;edge.position.set(d.x,surface(d.x,d.z)+.09,d.z);districtGroup.add(edge);
    const detail=new THREE.Group();detail.position.set(d.x,surface(d.x,d.z)+.1,d.z);districtGroup.add(detail);
    const addBox=(x,z,w,h,depth,tint,roof=true)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,depth),material(tint));b.position.set(x,h/2,z);detail.add(b);if(roof){const r=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,depth)*.72,.28,4),material(0x43596a));r.position.set(x,h+.12,z);r.rotation.y=Math.PI/4;detail.add(r);}};
    if(d.type==="residential"){
      [[-.8,-.65],[.75,-.55],[0,.8]].forEach((p,i)=>addBox(p[0],p[1],.58,.62+(i%2)*.12,.58,0xd8c6a6));
      const tree=new THREE.Mesh(new THREE.SphereGeometry(.3,7,6),material(0x56865c));tree.position.set(1.05,.42,.95);detail.add(tree);
    }else if(d.type==="commercial"){
      [[-.72,-.45],[.65,-.4],[0,.72]].forEach((p,i)=>{const h=1.15+i*.38;const tower=new THREE.Mesh(new THREE.BoxGeometry(.62,h,.62),material(i===1?0xc6d4d8:0xb7a16e));tower.position.set(p[0],h/2,p[1]);detail.add(tower);});
    }else if(d.type==="industrial"){
      addBox(-.45,0,1.05,.72,.85,0x718394,false);
      for(let i=0;i<2;i++){const stack=new THREE.Mesh(new THREE.CylinderGeometry(.1,.13,.95,7),material(0x555f68));stack.position.set(.25+i*.35,.95,-.12);detail.add(stack);}
    }else if(d.type==="agricultural"){
      for(let row=0;row<4;row++){const crop=new THREE.Mesh(new THREE.BoxGeometry(1.55,.045,.12),material(0x668f4e));crop.position.set(0,.08,(row-1.5)*.36);detail.add(crop);}
      const barn=new THREE.Mesh(new THREE.BoxGeometry(.55,.48,.5),material(0x9a6547));barn.position.set(.82,.24,.72);detail.add(barn);
      const roof=new THREE.Mesh(new THREE.ConeGeometry(.48,.3,4),material(0x704a38));roof.position.set(.82,.62,.72);roof.rotation.y=Math.PI/4;detail.add(roof);
    }
  }
  function makeStreetLamp(x,z,territoryId="home"){
    const lamp=new THREE.Group();lamp.position.set(x,heightAtWorld(x,z,territoryId),z);
    const metal=material(0x53616a,.58),glow=new THREE.MeshStandardMaterial({color:0xffe6a6,emissive:0xffc96b,emissiveIntensity:1.35,roughness:.3});
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.055,1.18,8),metal);pole.position.y=.59;pole.castShadow=true;lamp.add(pole);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.34,.045,.055),metal);arm.position.set(.14,1.12,0);lamp.add(arm);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),glow);bulb.position.set(.29,1.08,0);lamp.add(bulb);
    const shade=new THREE.Mesh(new THREE.ConeGeometry(.16,.12,10),metal);shade.position.set(.29,1.17,0);lamp.add(shade);
    playerRoadGroup.add(lamp);
  }
  function makePlayerRoad(a,b,territoryId="home"){
    const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
    const curve=new THREE.LineCurve3(new THREE.Vector3(a.x,heightAtWorld(a.x,a.z,territoryId)+.06,a.z),new THREE.Vector3(b.x,heightAtWorld(b.x,b.z,territoryId)+.06,b.z));
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,24,.09,6,false),material(0xd7c39b));playerRoadGroup.add(mesh);
    if(length>3){const nx=-dz/length,nz=dx/length;for(const t of [.25,.75])for(const side of [-1,1])makeStreetLamp(a.x+dx*t+nx*side*.48,a.z+dz*t+nz*side*.48,territoryId);}
  }
  function makeTrafficVehicle(a,b,index){
    const car=new THREE.Group();
    const body=new THREE.Mesh(new THREE.BoxGeometry(.48,.22,.78),material(index%2?0x3d6478:0xb65d48));body.position.y=.2;car.add(body);
    const cabin=new THREE.Mesh(new THREE.BoxGeometry(.34,.2,.34),material(0xb9d0d5));cabin.position.set(0,.39,-.04);car.add(cabin);
    const wheelMat=material(0x263039);
    for(const x of [-.25,.25])for(const z of [-.24,.24]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.055,8),wheelMat);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.105,z);car.add(wheel);}
    const headlight=new THREE.MeshStandardMaterial({color:0xfff1c7,emissive:0xffd98a,emissiveIntensity:1.1,roughness:.3});
    const taillight=new THREE.MeshStandardMaterial({color:0x9f2828,emissive:0xff2020,emissiveIntensity:.65,roughness:.35});
    for(const x of [-.16,.16]){
      const front=new THREE.Mesh(new THREE.BoxGeometry(.09,.065,.025),headlight);front.position.set(x,.25,.397);car.add(front);
      const rear=new THREE.Mesh(new THREE.BoxGeometry(.09,.065,.025),taillight);rear.position.set(x,.25,-.397);car.add(rear);
    }
    trafficGroup.add(car);trafficVehicles.push({mesh:car,a,b,phase:index*.47,speed:.055+(index%3)*.012});
  }
  function makeRoad(points){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],heightAt(p[0],p[1])+.035,p[1])));
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,100,.075,5,false),material(0xb9a88c));roadGroup.add(mesh);
  }
  function createCitizenAvatar(index,citizen,inTransit=false){
    const person=new THREE.Group();
    const role=String(citizen?.role||"citizen");
    const palette={farmer:0x6f8954,builder:0xb77a43,engineer:0x547f9d,merchant:0x98734e,researcher:0x766b9d,medic:0x4c9b91,courier:0xc18d42,artisan:0x9a657d};
    const coat=material(palette[role]||[0x9c684e,0x435c72,0xc0b18f][index%3],.82);
    const torso=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,.42,8),coat);torso.position.y=.46;person.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),material(0xc89d7b));head.position.y=.72;person.add(head);
    const limbs=[];
    for(const side of [-1,1]){
      const arm=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.25,7),coat);arm.position.set(side*.13,.48,0);person.add(arm);
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.24,7),material(0x34414c));leg.position.set(side*.055,.19,0);person.add(leg);
      limbs.push({arm,leg,side});
    }
    person.userData.limbs=limbs;
    syncCitizenAvatar(person,index,citizen,false,inTransit);
    return person;
  }

  function citizenNavigationContext(territoryId="home"){
    const state=lastState||{},territory=(state.world?.territories||[]).find(item=>item.id===territoryId);
    if(!territory)return {radius:11.5,center:{x:0,z:0},step:.5,clearance:.18,obstacles:[],roads:[],heightAt};
    const home=territoryId==="home",center={x:territory.x||0,z:territory.z||0},radius=home?11.5:Math.max(3,territory.radius*.82),obstacles=home?[{x:0,z:0,radius:1.3}]:[];
    if(home){let index=0;for(const[type,countValue]of Object.entries(state.buildings||{})){const count=Math.min(18,Math.max(0,Number(countValue)||0)),savedItems=(state.world?.placedBuildings||[]).filter(item=>item.type===type);for(let localIndex=0;localIndex<count;localIndex++){const saved=savedItems[localIndex],angle=index*2.399963,ring=2.7+Math.floor(index/9)*1.7,itemTerritory=saved?.territoryId||"home",x=Number.isFinite(saved?.x)?saved.x:Math.cos(angle)*ring,z=Number.isFinite(saved?.z)?saved.z:Math.sin(angle)*ring;if(itemTerritory==="home")obstacles.push({x,z,radius:type==="farm"?.92:type==="factory"?.84:.72});index++;}}}
    else for(const item of state.world?.placedBuildings||[])if((item.territoryId||"home")===territoryId)obstacles.push({x:item.x,z:item.z,radius:item.type==="farm"?.92:item.type==="factory"?.84:.72});
    if(territory.garrison>0)obstacles.push({x:center.x-territory.radius*.13,z:center.z+territory.radius*.12,radius:home ? .52 : .42});
    if(territory.fortificationLevel>0){const count=Math.min(6,territory.fortificationLevel*2),ring=territory.radius*.52;for(let i=0;i<count;i++){const angle=(territory.phase||0)+i*Math.PI*2/count;obstacles.push({x:center.x+Math.cos(angle)*ring,z:center.z+Math.sin(angle)*ring,radius:.3});}}
    return {radius,center,step:.5,clearance:.18,obstacles,roads:(state.world?.placedRoads||[]).filter(road=>(road.territoryId||"home")===territoryId),heightAt:(x,z)=>heightAtWorld(x,z,territoryId)};
  }
  function findCitizenPath(start,destination,territoryId="home"){const options=citizenNavigationContext(territoryId);return window.KingmakerCitizens?.findTerritoryPath?.(start,destination,options)||window.KingmakerCitizens?.findHomeIslandPath?.(start,destination,options)||null;}
  function navigationSignatureFor(state){return JSON.stringify({buildings:state.buildings||{},placedBuildings:(state.world?.placedBuildings||[]).map(item=>[item.type,item.x,item.z,item.territoryId||"home"]),roads:(state.world?.placedRoads||[]).map(item=>[item.from?.x,item.from?.z,item.to?.x,item.to?.z,item.territoryId||"home"]),defenses:(state.world?.territories||[]).map(item=>[item.id,item.garrison||0,item.fortificationLevel||0])});}

  function syncCitizenAvatar(person,index,citizen,forcePath=false,inTransit=false){
    const role=String(citizen?.role||"citizen");
    person.userData.citizenId=citizen?.id||"citizen-"+(index+1);
    person.userData.citizenName=citizen?.name||"Resident "+(index+1);
    person.userData.role=role;
    person.userData.territoryId=citizen?.territoryId||"home";
    person.userData.activity=String(citizen?.activity||"walking");
    person.userData.mood=Number(citizen?.mood)||0;
    person.userData.phase=index*.53;
    person.userData.idleRadius=.22+(index%4)*.07;
    person.userData.walkFactor=/rest|study|care|seek/i.test(person.userData.activity)?.35:1;
    person.visible=!inTransit;
    const location=citizen?.location&&Number.isFinite(citizen.location.x)&&Number.isFinite(citizen.location.z)?citizen.location:{x:0,z:0};
    const prior=person.userData.syncedLocation;
    if(!prior||Math.hypot(location.x-prior.x,location.z-prior.z)>.05){
      person.position.set(location.x,heightAtWorld(location.x,location.z,person.userData.territoryId),location.z);
      person.userData.syncedLocation={x:location.x,z:location.z};
    }
    if(inTransit){person.userData.destination=null;person.userData.path=[];person.userData.pathIndex=0;person.userData.awaitingArrival=false;return;}
    const destination=citizen?.destination&&Number.isFinite(citizen.destination.x)&&Number.isFinite(citizen.destination.z)?citizen.destination:null;
    const previous=person.userData.destination;
    const changed=(!previous&&destination)||(previous&&!destination)||(previous&&destination&&Math.hypot(destination.x-previous.x,destination.z-previous.z)>.05);
    if(changed||forcePath){
      person.userData.destination=destination?{x:destination.x,z:destination.z}:null;
      person.userData.awaitingArrival=false;
      person.userData.path=destination?(findCitizenPath({x:person.position.x,z:person.position.z},destination,person.userData.territoryId)||[]):[];
      person.userData.pathIndex=0;
      if(person.userData.path.length)residentPathHistory.set(person.userData.citizenId,person.userData.path.map(point=>({x:point.x,z:point.z})));
    }
  }
  function syncCitizenPopulation(citizens,forcePath=false,inTransitIds=new Set()){
    if(!peopleGroup)return;
    const residents=Array.isArray(citizens)?citizens.slice(0,48):[];
    while(peopleGroup.children.length>residents.length){
      const avatar=peopleGroup.children[peopleGroup.children.length-1];
      peopleGroup.remove(avatar);
      avatar.traverse(node=>{node.geometry?.dispose();if(Array.isArray(node.material))node.material.forEach(m=>m.dispose());else node.material?.dispose();});
    }
    while(peopleGroup.children.length<residents.length){
      const i=peopleGroup.children.length;
      peopleGroup.add(createCitizenAvatar(i,residents[i],inTransitIds.has(residents[i].id)));
    }
    residents.forEach((citizen,i)=>syncCitizenAvatar(peopleGroup.children[i],i,citizen,forcePath,inTransitIds.has(citizen.id)));
  }

  function syncRemoteResidentPopulation(territories,residents,forcePath=false,inTransitIds=new Set()){
    if(!remotePeopleGroup||!Array.isArray(territories)||!Array.isArray(residents))return;
    const remote=residents.filter(c=>c&&c.territoryId),signature=remote.map(c=>[c.id,c.territoryId,c.location?.x,c.location?.z,c.destination?.x??"",c.destination?.z??"",inTransitIds.has(c.id)?1:0].join(":")).join("|");
    if(signature!==remoteResidentSignature){clearGroup(remotePeopleGroup);remoteResidentSignature=signature;remote.forEach((citizen,index)=>{const avatar=createCitizenAvatar(index,citizen,inTransitIds.has(citizen.id));avatar.userData.territoryId=citizen.territoryId;avatar.userData.phase=index*.53+(territories.find(t=>t.id===citizen.territoryId)?.phase||0);avatar.userData.idleRadius=.09+(index%3)*.05;remotePeopleGroup.add(avatar);});return;}
    remote.forEach((citizen,index)=>{const avatar=remotePeopleGroup.children[index];if(avatar)syncCitizenAvatar(avatar,index,citizen,forcePath,inTransitIds.has(citizen.id));});
  }

  function syncWaypointMarkers(citizens){
    if(!waypointGroup)return;
    clearGroup(waypointGroup);
    for(const citizen of Array.isArray(citizens)?citizens:[]){
      const target=citizen?.destination;
      if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.z))continue;
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.055,8,24),new THREE.MeshStandardMaterial({color:0xffd36e,emissive:0x6b430d,emissiveIntensity:.65,roughness:.35}));
      ring.rotation.x=Math.PI/2;
      ring.position.set(target.x,heightAtWorld(target.x,target.z,citizen.territoryId||"home")+.12,target.z);
      waypointGroup.add(ring);
    }
  }

  function createHarbor(){
    harborGroup=new THREE.Group();scene.add(harborGroup);
    const timber=material(0x76583d),metal=material(0x56636a,.55);
    const dockY=heightAt(8.2,8.2)+.02;
    const dock=new THREE.Mesh(new THREE.BoxGeometry(.72,.2,6.2),timber);dock.position.set(8.2,dockY,8.2);dock.rotation.y=.75;dock.castShadow=true;harborGroup.add(dock);
    for(let i=0;i<13;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(.76,.035,.075),material(i%2?0x9a7650:0x806044));plank.position.set(8.2,dockY+.12,5.35+i*.47);plank.rotation.y=.75;harborGroup.add(plank);}
    for(const side of [-1,1])for(let z=0;z<4;z++){const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.9,8),timber);post.position.set(8.2+side*.38,dockY-.18,5.5+z*1.65);harborGroup.add(post);}
    for(const side of [-1,1]){const bollard=new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.28,8),metal);bollard.position.set(8.2+side*.23,dockY+.3,5.35);harborGroup.add(bollard);}
    const warehouse=new THREE.Group();const walls=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.25,1.55),material(0xb8aa8b));walls.position.set(6.6,heightAt(6.6,7.5)+.68,7.5);warehouse.add(walls);const roof=new THREE.Mesh(new THREE.BoxGeometry(2.3,.18,1.75),material(0x53636b));roof.position.set(6.6,heightAt(6.6,7.5)+1.38,7.5);warehouse.add(roof);harborGroup.add(warehouse);
    const crane=new THREE.Group(),cranePaint=material(0xd5a43e,.58),darkMetal=material(0x414d53,.5);
    const cx=5.25,cz=9.45,cy=heightAt(cx,cz);
    for(const x of [-.62,.62]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.16,2.65,.18),cranePaint);leg.position.set(x,1.32,0);crane.add(leg);const foot=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.48),darkMetal);foot.position.set(x,.08,0);crane.add(foot);}
    const crossbar=new THREE.Mesh(new THREE.BoxGeometry(1.5,.18,.2),cranePaint);crossbar.position.y=2.55;crane.add(crossbar);
    const boom=new THREE.Mesh(new THREE.BoxGeometry(.22,.2,3.5),cranePaint);boom.position.set(0,2.9,1.55);crane.add(boom);
    const counter=new THREE.Mesh(new THREE.BoxGeometry(.52,.42,.58),darkMetal);counter.position.set(0,2.65,-.5);crane.add(counter);
    const trolley=new THREE.Mesh(new THREE.BoxGeometry(.38,.2,.42),darkMetal);trolley.position.set(0,2.72,1.55);crane.add(trolley);
    const cable=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.9,6),darkMetal);cable.position.set(0,2.15,1.55);crane.add(cable);
    const hook=new THREE.Mesh(new THREE.TorusGeometry(.12,.025,6,12,Math.PI*1.5),darkMetal);hook.position.set(0,1.67,1.55);hook.rotation.x=Math.PI/2;crane.add(hook);
    crane.position.set(cx,cy,cz);crane.rotation.y=-.72;crane.traverse(o=>{if(o.isMesh)o.castShadow=true;});harborGroup.add(crane);
    const cargoColors=[0x426e83,0xb45c43,0x597b62,0xc29a50];
    for(let i=0;i<4;i++){const container=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(.72,.58,1.28),material(cargoColors[i],.72));body.castShadow=true;container.add(body);for(let rib=-2;rib<=2;rib++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.025,.52,1.3),material(0x26343a,.8));bar.position.x=rib*.13;container.add(bar);}container.position.set(5.15+(i%2)*.82,cy+.31,7.45+Math.floor(i/2)*1.42);container.rotation.y=-.72;harborGroup.add(container);}
    for(const [lx,lz] of [[7.25,6.25],[9.05,9.35]]){const lamp=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.065,1.9,8),darkMetal);pole.position.y=.95;lamp.add(pole);const arm=new THREE.Mesh(new THREE.BoxGeometry(.55,.055,.055),darkMetal);arm.position.set(.22,1.83,0);lamp.add(arm);const glow=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:0xffe3a0,emissive:0xffc45a,emissiveIntensity:1.7}));glow.position.set(.46,1.76,0);lamp.add(glow);lamp.position.set(lx,heightAt(lx,lz),lz);harborGroup.add(lamp);}
    cargoShip=new THREE.Group();
    const hull=new THREE.Mesh(new THREE.BoxGeometry(1.05,.48,2.9),material(0x263f50,.48));hull.position.y=.02;cargoShip.add(hull);
    const bow=new THREE.Mesh(new THREE.ConeGeometry(.56,.85,4),material(0x314f60));bow.rotation.x=Math.PI/2;bow.position.set(0,.02,1.72);cargoShip.add(bow);
    const deck=new THREE.Mesh(new THREE.BoxGeometry(.94,.12,2.55),material(0x9a7650));deck.position.y=.29;cargoShip.add(deck);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){const box=new THREE.Mesh(new THREE.BoxGeometry(.39,.48,.72),material([0xb45c43,0x426e83,0xc29a50,0x597b62][row*2+col]));box.position.set(col?.23:-.23,.57,row?.48:-.38);cargoShip.add(box);}
    const bridge=new THREE.Mesh(new THREE.BoxGeometry(.52,.62,.48),material(0xd9d5c6));bridge.position.set(0,.66,-1.02);cargoShip.add(bridge);
    const windows=new THREE.Mesh(new THREE.BoxGeometry(.4,.16,.025),new THREE.MeshStandardMaterial({color:0x8fc5d2,emissive:0x315765,emissiveIntensity:.35}));windows.position.set(0,.82,-.77);cargoShip.add(windows);
    const mast=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.8,6),metal);mast.position.set(.22,1.05,-.92);cargoShip.add(mast);
    cargoShip.position.set(12.1,-.13,12.4);cargoShip.rotation.y=.75;harborGroup.add(cargoShip);
  }

  function createCoastalLighthouse(){
    const tower=new THREE.Group(),stone=material(0xe5dfc9),red=material(0xb95748),dark=material(0x394b55,.55);
    const x=-9.8,z=-7.4,base=heightAt(x,z);
    const footing=new THREE.Mesh(new THREE.CylinderGeometry(.78,.9,.32,20),dark);footing.position.y=.16;tower.add(footing);
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.42,.66,3.65,20),stone);shaft.position.y=2.05;shaft.castShadow=true;tower.add(shaft);
    for(const y of [.95,2.05,3.12]){const stripe=new THREE.Mesh(new THREE.CylinderGeometry(.55-(y-1)*.08,.62-(y-1)*.08,.24,20),red);stripe.position.y=y;tower.add(stripe);}
    const balcony=new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.13,24),dark);balcony.position.y=3.85;tower.add(balcony);
    const rail=new THREE.Mesh(new THREE.TorusGeometry(.68,.035,6,24),dark);rail.rotation.x=Math.PI/2;rail.position.y=4.02;tower.add(rail);
    for(let i=0;i<12;i++){const post=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.34,6),dark);const a=i*Math.PI/6;post.position.set(Math.cos(a)*.68,3.99,Math.sin(a)*.68);tower.add(post);}
    const lantern=new THREE.Mesh(new THREE.CylinderGeometry(.38,.42,.62,12),new THREE.MeshStandardMaterial({color:0x9dcbd0,emissive:0x427e88,emissiveIntensity:.5,metalness:.25,roughness:.22,transparent:true,opacity:.78}));lantern.position.y=4.38;tower.add(lantern);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(.48,.48,12),red);cap.position.y=4.93;tower.add(cap);
    const beacon=new THREE.Group();beacon.position.y=4.38;
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.15,12,10),new THREE.MeshStandardMaterial({color:0xffefb2,emissive:0xffd15a,emissiveIntensity:3}));beacon.add(lamp);
    const beam=new THREE.Mesh(new THREE.ConeGeometry(.28,5.8,16,1,true),new THREE.MeshBasicMaterial({color:0xffe8a3,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide}));beam.rotation.x=-Math.PI/2;beam.position.z=2.9;beacon.add(beam);
    const glow=new THREE.PointLight(0xffd77a,2.2,10);glow.position.set(0,0,.35);beacon.add(glow);
    tower.add(beacon);lighthouseBeacon=beacon;tower.position.set(x,base,z);tower.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(tower);
  }

  function createWindFarm(){
    windFarmGroup=new THREE.Group();
    const concrete=material(0x8a918f),steel=material(0xd9dedb,.48),dark=material(0x53636a,.58),bladeMat=material(0xf0f1e9,.5);
    const sites=[[-5.2,-9.1],[-1.4,-10.2],[2.5,-9.5]];
    sites.forEach(([x,z],index)=>{
      const turbine=new THREE.Group(),base=heightAt(x,z);
      const pad=new THREE.Mesh(new THREE.CylinderGeometry(.72,.8,.16,20),concrete);pad.position.y=.08;turbine.add(pad);
      const tower=new THREE.Mesh(new THREE.CylinderGeometry(.13,.25,3.55,12),steel);tower.position.y=1.86;tower.castShadow=true;turbine.add(tower);
      const nacelle=new THREE.Mesh(new THREE.BoxGeometry(.42,.34,.78),dark);nacelle.position.set(0,3.7,.08);nacelle.castShadow=true;turbine.add(nacelle);
      const rotor=new THREE.Group();rotor.position.set(0,3.7,.49);
      rotor.add(new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),steel));
      for(let blade=0;blade<3;blade++){const arm=new THREE.Group();arm.rotation.z=blade*Math.PI*2/3;const vane=new THREE.Mesh(new THREE.BoxGeometry(.105,1.62,.07),bladeMat);vane.position.y=.91;vane.castShadow=true;arm.add(vane);const tip=new THREE.Mesh(new THREE.SphereGeometry(.075,8,6),bladeMat);tip.position.y=1.72;arm.add(tip);rotor.add(arm);}
      turbine.add(rotor);turbine.position.set(x,base,z);windFarmGroup.add(turbine);windTurbineRotors.push({rotor,phase:index*.65,speed:.62+index*.08});
    });
    const sign=new THREE.Group(),post=new THREE.Mesh(new THREE.BoxGeometry(.09,.85,.09),dark);post.position.y=.42;sign.add(post);
    const panel=new THREE.Mesh(new THREE.BoxGeometry(1.15,.42,.08),material(0x28566a));panel.position.y=.88;sign.add(panel);
    const label=new THREE.Mesh(new THREE.BoxGeometry(.82,.07,.02),material(0x9de1d1));label.position.set(0,.91,.052);sign.add(label);
    sign.position.set(4.7,heightAt(4.7,-8.7),-8.7);windFarmGroup.add(sign);scene.add(windFarmGroup);
  }

  function createSolarFarm(){
    solarFarmGroup=new THREE.Group();
    const frameMat=material(0x66757a,.52),panelMat=new THREE.MeshPhysicalMaterial({color:0x163d59,metalness:.62,roughness:.24}),silver=material(0xc4ccd0,.42),cabinetMat=material(0x87979a,.68);
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      const x=6.0+col*1.12,z=-6.7+row*1.12,base=heightAt(x,z),rack=new THREE.Group();
      const legA=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.72,7),frameMat);legA.position.set(-.43,.36,.18);rack.add(legA);
      const legB=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.48,7),frameMat);legB.position.set(.43,.24,-.18);rack.add(legB);
      const panel=new THREE.Mesh(new THREE.BoxGeometry(1.02,.055,.78),panelMat);panel.position.y=.72;panel.rotation.x=-.36;panel.castShadow=true;rack.add(panel);
      for(let line=1;line<4;line++){const grid=new THREE.Mesh(new THREE.BoxGeometry(.012,.008,.75),silver);grid.position.set(-.38+line*.19,.758,.0);grid.rotation.x=-.36;rack.add(grid);}
      const rail=new THREE.Mesh(new THREE.BoxGeometry(1.1,.055,.055),silver);rail.position.set(0,.54,.19);rack.add(rail);
      rack.position.set(x,base,z);solarFarmGroup.add(rack);solarTrackers.push({rack,phase:row*.3+col*.12});
    }
    const station=new THREE.Group(),foundation=new THREE.Mesh(new THREE.BoxGeometry(1.75,.18,1.2),material(0x777f7d));foundation.position.y=.09;station.add(foundation);
    const cabinet=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.1,.78),cabinetMat);cabinet.position.y=.72;cabinet.castShadow=true;station.add(cabinet);
    for(let side=-1;side<=1;side+=2){const vent=new THREE.Mesh(new THREE.BoxGeometry(.08,.58,.045),frameMat);vent.position.set(side*.64,.72,.1);station.add(vent);}
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.38,.09,.9),silver);roof.position.y=1.31;station.add(roof);
    const statusLight=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),new THREE.MeshStandardMaterial({color:0x73f0b0,emissive:0x2ab879,emissiveIntensity:1.8}));statusLight.position.set(0,1.05,.42);station.add(statusLight);
    station.position.set(10.2,heightAt(10.2,-4.7),-4.7);solarFarmGroup.add(station);
    const pole=new THREE.Group(),mast=new THREE.Mesh(new THREE.CylinderGeometry(.055,.08,2.25,8),silver);mast.position.y=1.12;pole.add(mast);
    for(let i=-1;i<=1;i++){const insulator=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.3,8),material(0x4d7180));insulator.rotation.z=Math.PI/2;insulator.position.set(i*.23,2.18,0);pole.add(insulator);}
    pole.position.set(9.4,heightAt(9.4,-6.3),-6.3);solarFarmGroup.add(pole);
    scene.add(solarFarmGroup);
  }

  function createPowerNetwork(){
    const cableMat=new THREE.MeshStandardMaterial({color:0x263943,metalness:.42,roughness:.48});
    const insulatorMat=material(0x8eb8c1,.42);
    const pole={x:9.4,z:-6.3,y:heightAt(9.4,-6.3)+2.18};
    const station={x:10.2,z:-4.7,y:heightAt(10.2,-4.7)+1.28};
    const cable=(points,radius=.025)=>{
      const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p.x,p.y,p.z)));
      const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,32,radius,7,false),cableMat);
      mesh.castShadow=true;scene.add(mesh);
    };
    const sites=[[-5.2,-9.1],[-1.4,-10.2],[2.5,-9.5]];
    sites.forEach(([x,z],index)=>{
      const y=heightAt(x,z)+3.7;
      const dx=pole.x-x,dz=pole.z-z,length=Math.hypot(dx,dz)||1;
      const ox=-dz/length*.13,oz=dx/length*.13;
      for(let phase=-1;phase<=1;phase++){
        const offset=phase*.13;
        cable([
          {x:x+ox*phase,y:y+offset,z:z+oz*phase},
          {x:x+dx*.48+ox*phase,y:y-.58+offset,z:z+dz*.48+oz*phase},
          {x:pole.x+offset,y:pole.y+.12,z:pole.z}
        ],.018);
      }
      const insulator=new THREE.Mesh(new THREE.SphereGeometry(.095,8,8),insulatorMat);
      insulator.position.set(x,y,z);scene.add(insulator);
    });
    for(let phase=-1;phase<=1;phase++){
      cable([
        {x:pole.x,y:pole.y+phase*.13,z:pole.z},
        {x:9.85,y:pole.y-.28+phase*.13,z:-5.55},
        {x:station.x,y:station.y,z:station.z}
      ],.02);
    }
    const junction=new THREE.Mesh(new THREE.BoxGeometry(.36,.18,.3),material(0x667c80,.52));
    junction.position.set(9.82,heightAt(9.82,-5.45)+.22,-5.45);junction.castShadow=true;scene.add(junction);
  }

  function createScene(){
    scene=new THREE.Scene();scene.background=new THREE.Color(0x9bb8c7);scene.fog=new THREE.FogExp2(0x9bb8c7,.005);
    // Distant stars and a moon make the existing day/night cycle read as a complete sky transition.
    const starVertices=[];
    for(let i=0;i<420;i++){const y=THREE.MathUtils.randFloatSpread(1),angle=Math.random()*Math.PI*2,r=Math.sqrt(1-y*y),radius=92;starVertices.push(Math.cos(angle)*r*radius,y*radius,Math.sin(angle)*r*radius);}
    const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(starVertices,3));
    const starMaterial=new THREE.PointsMaterial({color:0xd9eaff,size:.15,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});
    starField=new THREE.Points(starGeometry,starMaterial);scene.add(starField);
    const moonMaterial=new THREE.MeshBasicMaterial({color:0xdce8f2,transparent:true,opacity:0,fog:false});
    moonObject=new THREE.Mesh(new THREE.SphereGeometry(2.15,24,18),moonMaterial);moonObject.position.set(38,30,-52);scene.add(moonObject);
    // Procedural aurora curtain, driven by the same day/night cycle.
    const auroraMaterial=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uDaylight:{value:1}},vertexShader:"varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",fragmentShader:"uniform float uTime; uniform float uDaylight; varying vec2 vUv;\nvoid main(){\nfloat wave=sin(vUv.x*18.0+uTime*.16)*.10+sin(vUv.x*7.0-uTime*.09)*.13;\nfloat curtain=sin((vUv.y+wave)*19.0+uTime*.22);\nfloat bands=smoothstep(.12,.92,curtain)*smoothstep(0.0,.2,vUv.y)*(1.0-smoothstep(.72,1.0,vUv.y));\nfloat drift=.55+.45*sin(vUv.x*11.0-uTime*.12);\nfloat alpha=bands*drift*pow(1.0-uDaylight,1.8)*.32;\nvec3 aurora=mix(vec3(.08,.82,.67),vec3(.28,.48,1.0),vUv.x);\ngl_FragColor=vec4(aurora,alpha);\n}",transparent:true,depthWrite:false,side:THREE.DoubleSide});
    auroraMesh=new THREE.Mesh(new THREE.PlaneGeometry(76,25),auroraMaterial);auroraMesh.position.set(0,22,-30);scene.add(auroraMesh);
    camera=new THREE.PerspectiveCamera(42,1,.1,500);camera.position.set(17,15,20);
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,window.innerWidth<760?1.35:1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    host.innerHTML="";host.appendChild(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute("aria-label","Interactive 3D world. In ground view, use WASD, arrow keys or the movement pad to guide a resident.");
    controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.maxPolarAngle=Math.PI*.48;controls.minDistance=9;controls.maxDistance=140;controls.target.set(0,0,0);controls.autoRotate=true;controls.autoRotateSpeed=.42;
    scene.add(new THREE.HemisphereLight(0xd9efff,0x465b45,1.45));scene.add(new THREE.AmbientLight(0x9fb7c4,.34));
    sunLight=new THREE.DirectionalLight(0xffe3b5,3.4);sunLight.position.set(-18,28,14);sunLight.castShadow=true;sunLight.shadow.mapSize.set(2048,2048);sunLight.shadow.camera.left=-22;sunLight.shadow.camera.right=22;sunLight.shadow.camera.top=22;sunLight.shadow.camera.bottom=-22;sunLight.shadow.bias=-.00018;sunLight.shadow.normalBias=.025;scene.add(sunLight);
    const waterGeo=new THREE.BufferGeometry(),waterVerts=[],waterIndices=[],waterRings=28,waterSegments=128;
    for(let ring=0;ring<=waterRings;ring++){const radius=42*ring/waterRings;for(let seg=0;seg<=waterSegments;seg++){const angle=seg/waterSegments*Math.PI*2;waterVerts.push(Math.cos(angle)*radius,-.5,Math.sin(angle)*radius);if(ring<waterRings&&seg<waterSegments){const a=ring*(waterSegments+1)+seg,b=a+1,c=a+waterSegments+1,d=c+1;waterIndices.push(a,c,b,b,c,d);}}}
    waterGeo.setAttribute("position",new THREE.Float32BufferAttribute(waterVerts,3));waterGeo.setIndex(waterIndices);waterGeo.computeVertexNormals();
    waterMesh=new THREE.Mesh(waterGeo,new THREE.MeshPhysicalMaterial({color:0x286b80,roughness:.23,metalness:.12,clearcoat:.8,clearcoatRoughness:.16,transparent:true,opacity:.94,side:THREE.DoubleSide}));scene.add(waterMesh);waterPositions=waterMesh.geometry.attributes.position.array.slice();
    landGroup=new THREE.Group();buildingGroup=new THREE.Group();peopleGroup=new THREE.Group();remotePeopleGroup=new THREE.Group();roadGroup=new THREE.Group();playerRoadGroup=new THREE.Group();districtGroup=new THREE.Group();trafficGroup=new THREE.Group();resourceGroup=new THREE.Group();territoryGroup=new THREE.Group();shippingGroup=new THREE.Group();passengerGroup=new THREE.Group();cloudGroup=new THREE.Group();waypointGroup=new THREE.Group();scene.add(landGroup,roadGroup,districtGroup,playerRoadGroup,resourceGroup,territoryGroup,shippingGroup,passengerGroup,buildingGroup,peopleGroup,remotePeopleGroup,trafficGroup,cloudGroup,waypointGroup);createHarbor();createCoastalLighthouse();createWindFarm();createSolarFarm();createPowerNetwork();
    const n=176,verts=[],indices=[],colors=[];
    for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){
      const x=(ix/n-.5)*30,z=(iz/n-.5)*30,d=Math.hypot(x,z),y=heightAt(x,z);verts.push(x,y,z);
      const col=new THREE.Color(y>.88?0x777c78:y>.52?0x737e69:y>.1?0x55734f:d>12.5?0x8b9478:d>10.7?0xa49b78:0x53764f);colors.push(col.r,col.g,col.b);
      if(ix<n&&iz<n){const a=iz*(n+1)+ix,b=a+1,c=a+n+1,d2=c+1;indices.push(a,c,b,b,c,d2);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
    terrainMesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,flatShading:false}));terrainMesh.receiveShadow=true;terrainMesh.castShadow=true;landGroup.add(terrainMesh);
    const beach=new THREE.Mesh(new THREE.CircleGeometry(15.3,80),material(0xb8b080));beach.rotation.x=-Math.PI/2;beach.position.y=-.22;beach.scale.set(1,1,.98);landGroup.add(beach);
    for(let i=0;i<210;i++){const x=(rand(i,3)-.5)*27,z=(rand(i,8)-.5)*27,d=Math.hypot(x,z);if(d>7.2&&d<13.35&&Math.abs(x)>1.5)makeTree(x,z,.65+rand(i,5)*.75);}
    for(let i=0;i<8;i++){const cloud=new THREE.Group();cloud.position.set((rand(i,91)-.5)*38,8+rand(i,92)*5,(rand(i,93)-.5)*34);for(let j=0;j<5;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.75+rand(i,j)*.55,14,10),new THREE.MeshStandardMaterial({color:0xf1f4f2,roughness:1,transparent:true,opacity:.78}));puff.position.set((j-2)*.58,rand(j,i)*.24,Math.sin(j)*.24);puff.scale.y=.42;cloud.add(puff);}cloudGroup.add(cloud);}
    makeRoad([[-13,-2],[-8,-1],[-4,0],[0,0],[5,2],[9,5]]);
    makeRoad([[-3,-12],[-2,-7],[0,-3],[0,0],[1,6],[3,11]]);
    const plaza=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.3,.12,32),material(0xd6c79e));plaza.position.y=.03;scene.add(plaza);
    const keep=new THREE.Group();const stone=material(0xb8b8ae,.82),roofMat=material(0x475b67,.72),glass= new THREE.MeshStandardMaterial({color:0xa6c3c5,emissive:0x314d50,emissiveIntensity:.3,roughness:.3});
    const podium=new THREE.Mesh(new THREE.BoxGeometry(3.4,.35,3.1),stone);podium.position.y=.18;keep.add(podium);
    const hall=new THREE.Mesh(new THREE.BoxGeometry(2.35,2.25,2.1),stone);hall.position.y=1.42;hall.castShadow=true;keep.add(hall);
    for(const side of [-1,1])for(let floor=0;floor<3;floor++){const win=new THREE.Mesh(new THREE.BoxGeometry(.24,.48,.035),glass);win.position.set(side*.68, .72+floor*.58,1.075);keep.add(win);}
    for(const side of [-1,1]){const wing=new THREE.Mesh(new THREE.BoxGeometry(.62,1.55,1.8),stone);wing.position.set(side*1.48,.95,0);keep.add(wing);}
    const roof=new THREE.Mesh(new THREE.BoxGeometry(2.55,.18,2.3),roofMat);roof.position.y=2.62;keep.add(roof);
    const spire=new THREE.Mesh(new THREE.ConeGeometry(.72,.95,4),material(0x8d4e42));spire.position.y=3.18;spire.rotation.y=Math.PI/4;keep.add(spire);
    keep.position.set(0,.1,0);buildingGroup.add(keep);
    for(let i=0;i<22;i++) peopleGroup.add(createCitizenAvatar(i, null));
    clock=new THREE.Clock();
    raycaster=new THREE.Raycaster();groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
    previewMarker=new THREE.Mesh(new THREE.RingGeometry(.55,.78,32),new THREE.MeshBasicMaterial({color:0xffd36e,side:THREE.DoubleSide}));previewMarker.rotation.x=-Math.PI/2;previewMarker.visible=false;scene.add(previewMarker);
    renderer.domElement.addEventListener("pointermove",updatePlacementPreview);
    renderer.domElement.addEventListener("pointerdown",event=>{placementPointer={x:event.clientX,y:event.clientY};});
    renderer.domElement.addEventListener("pointerup",event=>{if(placementPointer&&Math.hypot(event.clientX-placementPointer.x,event.clientY-placementPointer.y)<5){if(roadMode)placeRoadPoint(event);else if(districtMode)placeSelectedDistrict(event);else if(selectedBuilding)placeSelectedBuilding(event);else if(exploreMode)placeCitizenWaypoint(event);else if(groundViewMode){if(!inspectResource(event)&&!inspectGroundBuilding(event))placeGroundViewWaypoint(event);}else if(!inspectResource(event)&&!inspectRemoteResident(event)&&!inspectTerritory(event))inspectCitizen(event);}placementPointer=null;});
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
    document.getElementById("world3d-home")?.addEventListener("click",()=>{if(groundViewMode)exitGroundView();else fitWorldView();});
    document.getElementById("world3d-explore-cancel")?.addEventListener("click",cancelCitizenWaypointMode);
    document.getElementById("world3d-ground-exit")?.addEventListener("click",exitGroundView);
    document.getElementById("world3d-ground-controls")?.addEventListener("click",event=>{const button=event.target.closest("[data-ground-step]");if(button)moveGroundView(button.dataset.groundStep);});
    host.addEventListener("click",event=>{const button=event.target.closest("[data-citizen-ground-view]");if(button)enterGroundView(button.dataset.citizenGroundView);});
    document.getElementById("world3d-rotate")?.addEventListener("click",e=>{autoRotate=!autoRotate;controls.autoRotate=autoRotate;e.currentTarget.setAttribute("aria-pressed",String(autoRotate));e.currentTarget.textContent="Auto-rotate: "+(autoRotate?"on":"off");});
    document.getElementById("world3d-road")?.addEventListener("click",e=>{exitGroundView();cancelCitizenWaypointMode();roadMode=!roadMode;roadStart=null;districtMode=false;selectedDistrict=null;selectedBuilding=null;if(previewMarker)previewMarker.visible=false;e.currentTarget.classList.toggle("selected",roadMode);e.currentTarget.setAttribute("aria-pressed",String(roadMode));e.currentTarget.textContent=roadMode?"Cancel road":"Build road · 8 materials / 12 credits";const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent=roadMode?"Tap two points on the same player-controlled island to connect them.":"Select a structure or build a road.";if(renderer)renderer.domElement.style.cursor=roadMode?"crosshair":"grab";});
    document.querySelectorAll("[data-world-district]").forEach(button=>button.addEventListener("click",()=>{
      exitGroundView();cancelCitizenWaypointMode();
      const togglingOff=districtMode&&selectedDistrict===button.dataset.worldDistrict;
      selectedDistrict=togglingOff?null:button.dataset.worldDistrict;districtMode=!togglingOff;
      roadMode=false;roadStart=null;selectedBuilding=null;
      document.getElementById("world3d-road")?.classList.remove("selected");document.getElementById("world3d-road")?.setAttribute("aria-pressed","false");
      const roadButton=document.getElementById("world3d-road");if(roadButton)roadButton.textContent="Build road · 8 materials / 12 credits";
      document.querySelectorAll("[data-world-build]").forEach(b=>b.classList.remove("selected"));
      document.querySelectorAll("[data-world-district]").forEach(b=>b.classList.toggle("selected",districtMode&&b===button));
      const hint=document.getElementById("world3d-build-hint");
      if(hint)hint.textContent=districtMode?"Tap a player-controlled island to place a "+selectedDistrict+" district.":"Select a structure or a world object to inspect.";
      if(renderer)renderer.domElement.style.cursor=districtMode?"crosshair":"grab";
    }));
    animate();
  }
  function setCitizenWaypointMode(citizenId){
    exitGroundView();
    const citizen=(lastState?.citizens||[]).find(item=>item.id===citizenId)||(lastState?.world?.remoteCitizens||[]).find(item=>item.id===citizenId),territoryId=citizen?.territoryId||"home",territory=(lastState?.world?.territories||[]).find(item=>item.id===territoryId);
    const inTransit=(lastState?.world?.passengerRoutes||[]).some(route=>(route.inTransit?.citizenIds||[]).includes(citizenId));
    if(!citizen||citizen.destination||inTransit||territory?.owner!=="player")return false;
    selectedCitizenId=citizenId;selectedCitizenTerritoryId=territoryId;exploreMode=true;roadMode=false;roadStart=null;districtMode=false;selectedDistrict=null;selectedBuilding=null;
    const roadButton=document.getElementById("world3d-road");roadButton?.classList.remove("selected");roadButton?.setAttribute("aria-pressed","false");if(roadButton)roadButton.textContent="Build road · 8 materials / 12 credits";
    document.querySelectorAll("[data-world-build],[data-world-district]").forEach(button=>button.classList.remove("selected"));document.getElementById("world3d-citizen-inspector")?.remove();if(previewMarker)previewMarker.visible=false;
    const cancel=document.getElementById("world3d-explore-cancel");if(cancel)cancel.hidden=false;if(renderer)renderer.domElement.style.cursor="crosshair";
    const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="Choose open ground for "+citizen.name+" on "+territory.name+".";return true;
  }
  function cancelCitizenWaypointMode(){
    exploreMode=false;selectedCitizenId=null;selectedCitizenTerritoryId=null;
    if(previewMarker)previewMarker.visible=false;
    const cancel=document.getElementById("world3d-explore-cancel");if(cancel)cancel.hidden=true;
    if(renderer)renderer.domElement.style.cursor="grab";
    const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="Select a resident in the 3D world to issue an exploration order.";
  }
  function findCitizenAvatar(citizenId){
    return [...(peopleGroup?.children||[]),...(remotePeopleGroup?.children||[])].find(item=>item.userData.citizenId===citizenId)||null;
  }
  function setGroundViewHint(message){const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent=message;}
  function enterGroundView(citizenId){
    const citizen=(lastState?.citizens||[]).find(item=>item.id===citizenId)||(lastState?.world?.remoteCitizens||[]).find(item=>item.id===citizenId);
    const territoryId=citizen?.territoryId||"home",territory=(lastState?.world?.territories||[]).find(item=>item.id===territoryId);
    const inTransit=(lastState?.world?.passengerRoutes||[]).some(route=>(route.inTransit?.citizenIds||[]).includes(citizenId));
    const avatar=findCitizenAvatar(citizenId);
    if(!citizen||!territory||territory.owner!=="player"||inTransit||!avatar?.visible)return false;
    if(groundViewMode&&groundViewCitizenId===citizenId)return true;
    if(groundViewMode)exitGroundView();
    cancelCitizenWaypointMode();
    roadMode=false;roadStart=null;districtMode=false;selectedDistrict=null;selectedBuilding=null;
    groundViewControlsState={autoRotate:controls.autoRotate,enablePan:controls.enablePan,minDistance:controls.minDistance,maxDistance:controls.maxDistance,minPolarAngle:controls.minPolarAngle,maxPolarAngle:controls.maxPolarAngle};
    groundViewMode=true;groundViewCitizenId=citizenId;groundViewTerritoryId=territoryId;
    autoRotate=false;controls.autoRotate=false;controls.enablePan=false;controls.minDistance=1.8;controls.maxDistance=9;controls.minPolarAngle=.08;controls.maxPolarAngle=1.48;
    const target=avatar.position.clone().add(new THREE.Vector3(0,1.05,0));
    const offset=new THREE.Vector3(-Math.sin(avatar.rotation.y)*4.6,2.45,-Math.cos(avatar.rotation.y)*4.6);
    camera.position.copy(target).add(offset);controls.target.copy(target);controls.update();
    const exit=document.getElementById("world3d-ground-exit");if(exit)exit.hidden=false;
    const pad=document.getElementById("world3d-ground-controls");if(pad)pad.hidden=false;
    const rotate=document.getElementById("world3d-rotate");if(rotate){rotate.setAttribute("aria-pressed","false");rotate.textContent="Auto-rotate: off";}
    if(renderer){renderer.domElement.style.cursor="crosshair";renderer.domElement.focus({preventScroll:true});}
    document.getElementById("world3d-ground-inspector")?.remove();
    showCitizenInspector(citizen);
    setGroundViewHint("Ground view · "+citizen.name+" · click open terrain to walk, or use WASD / arrow keys / the movement pad.");
    return true;
  }
  function exitGroundView(){
    if(!groundViewMode)return false;
    const previous=groundViewControlsState,previousCitizenId=groundViewCitizenId;
    groundViewMode=false;groundViewCitizenId=null;groundViewTerritoryId=null;groundViewControlsState=null;
    if(controls&&previous){controls.enablePan=previous.enablePan;controls.minDistance=previous.minDistance;controls.maxDistance=previous.maxDistance;controls.minPolarAngle=previous.minPolarAngle;controls.maxPolarAngle=previous.maxPolarAngle;controls.autoRotate=previous.autoRotate;autoRotate=previous.autoRotate;}
    const exit=document.getElementById("world3d-ground-exit");if(exit)exit.hidden=true;
    const pad=document.getElementById("world3d-ground-controls");if(pad)pad.hidden=true;
    const rotate=document.getElementById("world3d-rotate");if(rotate){rotate.setAttribute("aria-pressed",String(autoRotate));rotate.textContent="Auto-rotate: "+(autoRotate?"on":"off");}
    if(renderer)renderer.domElement.style.cursor="grab";
    groundResourceNodeId=null;
    document.getElementById("world3d-ground-inspector")?.remove();
    if(camera&&controls)fitWorldView();
    const citizen=(lastState?.citizens||[]).find(item=>item.id===previousCitizenId)||(lastState?.world?.remoteCitizens||[]).find(item=>item.id===previousCitizenId);
    if(citizen)showCitizenInspector(citizen);
    setGroundViewHint("Select a resident in the 3D world to explore the island at ground level.");
    return true;
  }
  function commitGroundViewWaypoint(point){
    const citizen=(lastState?.citizens||[]).find(item=>item.id===groundViewCitizenId)||(lastState?.world?.remoteCitizens||[]).find(item=>item.id===groundViewCitizenId);
    const avatar=findCitizenAvatar(groundViewCitizenId),territory=(lastState?.world?.territories||[]).find(item=>item.id===groundViewTerritoryId);
    const inTransit=(lastState?.world?.passengerRoutes||[]).some(route=>(route.inTransit?.citizenIds||[]).includes(groundViewCitizenId));
    if(!groundViewMode||!citizen||!avatar?.visible||!territory||territory.owner!=="player"||inTransit||citizen.destination||!point||point.territoryId!==groundViewTerritoryId){setGroundViewHint("Finish the current journey before issuing another movement order.");return false;}
    const destination={x:Number(point.x.toFixed(2)),z:Number(point.z.toFixed(2))};
    const path=findCitizenPath({x:avatar.position.x,z:avatar.position.z},destination,groundViewTerritoryId);
    if(!path?.length){setGroundViewHint("That direction is blocked or outside the island. Choose another route.");return false;}
    residentPathHistory.set(groundViewCitizenId,path.map(item=>({x:item.x,z:item.z})));
    const detail={citizenId:groundViewCitizenId,territoryId:groundViewTerritoryId,x:destination.x,z:destination.z,accepted:false};
    window.dispatchEvent(new CustomEvent("kingmaker:citizen-waypoint",{detail}));
    if(detail.accepted!==true){setGroundViewHint("The resident could not accept that movement order. Try another direction.");return false;}
    setGroundViewHint(citizen.name+" is walking. Click another open location after arrival to continue exploring.");
    return true;
  }
  function moveGroundView(direction){
    if(!groundViewMode||!camera)return false;
    const avatar=findCitizenAvatar(groundViewCitizenId);
    if(!avatar?.visible)return false;
    if(avatar.userData.destination){setGroundViewHint("Wait for "+(avatar.userData.citizenName||"the resident")+" to reach the current waypoint.");return false;}
    const forward=camera.getWorldDirection(new THREE.Vector3());forward.y=0;
    if(forward.lengthSq()<.001)forward.set(0,0,-1);forward.normalize();
    const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
    const vectors={forward,backward:forward.clone().negate(),right,left:right.clone().negate()};
    const step=vectors[direction];if(!step)return false;
    return commitGroundViewWaypoint({x:avatar.position.x+step.x*2.6,z:avatar.position.z+step.z*2.6,territoryId:groundViewTerritoryId});
  }
  function getGroundViewState(){
    const avatar=findCitizenAvatar(groundViewCitizenId);
    return {active:groundViewMode,citizenId:groundViewCitizenId,territoryId:groundViewTerritoryId,position:avatar?{x:avatar.position.x,y:avatar.position.y,z:avatar.position.z}:null,cameraPosition:camera?{x:camera.position.x,y:camera.position.y,z:camera.position.z}:null,destination:avatar?.userData.destination?{...avatar.userData.destination}:null};
  }
  function updateGroundViewCamera(){
    if(!groundViewMode||!camera||!controls)return;
    const avatar=findCitizenAvatar(groundViewCitizenId);
    if(!avatar?.visible){exitGroundView();return;}
    const target=avatar.position.clone().add(new THREE.Vector3(0,1.05,0));
    const offset=camera.position.clone().sub(controls.target),desired=target.clone().add(offset),direction=desired.clone().sub(target),distance=direction.length();
    if(distance>.2&&buildingGroup?.children.length){
      raycaster.set(target,direction.clone().normalize());raycaster.near=.1;raycaster.far=distance;
      const obstruction=raycaster.intersectObjects(buildingGroup.children,true).find(hit=>hit.distance>.35);
      if(obstruction)desired.copy(target).addScaledVector(direction.normalize(),Math.max(1.9,obstruction.distance-.42));
      raycaster.far=Infinity;
    }
    desired.y=Math.max(desired.y,heightAtWorld(desired.x,desired.z,groundViewTerritoryId)+1.55);
    const nextTarget=controls.target.clone().lerp(target,.24),shift=nextTarget.clone().sub(controls.target);
    camera.position.add(shift);controls.target.copy(nextTarget);camera.position.lerp(desired,.24);
  }
  function handleGroundViewKeydown(event){
    if(!groundViewMode)return;
    if(event.target?.closest?.("input,textarea,select,[contenteditable=true]"))return;
    const direction={KeyW:"forward",ArrowUp:"forward",KeyS:"backward",ArrowDown:"backward",KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"}[event.code];
    if(!direction)return;event.preventDefault();if(!event.repeat)moveGroundView(direction);
  }
  function showCitizenInspector(citizen){
    if(!citizen)return false;
    let panel=document.getElementById("world3d-citizen-inspector");
    if(!panel){panel=document.createElement("aside");panel.id="world3d-citizen-inspector";panel.className="world3d-citizen-inspector";panel.setAttribute("aria-live","polite");host.appendChild(panel);}
    panel.dataset.citizenId=String(citizen.id);
    const esc=value=>String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const needs=citizen.needs||{};
    const bars=Object.entries(needs).map(([key,value])=>'<div class="citizen-need"><span>'+esc(key)+'</span><b>'+Math.max(0,Math.min(100,Number(value)||0))+'%</b><i><em style="width:'+Math.max(0,Math.min(100,Number(value)||0))+'%"></em></i></div>').join("");
    const memories=(citizen.memory||[]).slice(-4).reverse().map(m=>'<li>Turn '+Number(m.turn||0)+': '+esc(m.text)+'</li>').join("")||"<li>No recorded memories yet.</li>";
    const location=citizen.location||{x:0,z:0},destination=citizen.destination,territoryId=citizen.territoryId||"home",territory=(lastState?.world?.territories||[]).find(item=>item.id===territoryId),ferryRoute=(lastState?.world?.passengerRoutes||[]).find(route=>(route.inTransit?.citizenIds||[]).includes(citizen.id)),ferrySource=(lastState?.world?.territories||[]).find(item=>item.id===(ferryRoute?.inTransit?.returning?ferryRoute.destinationId:ferryRoute?.sourceId)),ferryDestination=(lastState?.world?.territories||[]).find(item=>item.id===(ferryRoute?.inTransit?.returning?ferryRoute.sourceId:ferryRoute?.destinationId)),canOrder=territory?.owner==="player"&&!ferryRoute;
    const route=ferryRoute?'<p class="citizen-route-status">Aboard passenger ferry '+esc(ferryRoute.id)+' · '+esc(ferrySource?.name||ferryRoute.sourceId)+' → '+esc(ferryDestination?.name||ferryRoute.destinationId)+' · '+Number(ferryRoute.inTransit.remainingTurns||0)+' turns remaining.</p>':destination?'<p class="citizen-route-status">Travelling to '+Number(destination.x).toFixed(1)+', '+Number(destination.z).toFixed(1)+'. The saved order resumes when the world is reopened.</p>':canOrder?'<button type="button" class="citizen-waypoint-action" data-citizen-waypoint="'+esc(citizen.id)+'">Set exploration waypoint</button>':'<small class="muted">Exploration orders are available on player-controlled islands.</small>';
    const groundAction=canOrder?'<button type="button" class="citizen-ground-view-action" data-citizen-ground-view="'+esc(citizen.id)+'" '+(groundViewMode&&groundViewCitizenId===citizen.id?'disabled':'')+'>'+(groundViewMode&&groundViewCitizenId===citizen.id?'Ground view active':'Enter ground view')+'</button>':"";
    panel.innerHTML='<button type="button" class="citizen-inspector-close" aria-label="Close citizen details">×</button><span class="eyebrow">CITIZEN PROFILE · '+esc(citizen.id)+'</span><h3>'+esc(citizen.name)+'</h3><p>'+esc(citizen.role)+' · '+esc(citizen.activity)+'</p><small class="citizen-location">'+esc(territory?.name||"Island")+' position '+Number(location.x).toFixed(1)+', '+Number(location.z).toFixed(1)+'</small><strong class="citizen-mood">'+Math.max(0,Math.min(100,Number(citizen.mood)||0))+'% mood</strong><div class="citizen-needs">'+bars+'</div>'+route+groundAction+'<h4>Recent memories</h4><ul>'+memories+'</ul>';
    panel.querySelector(".citizen-inspector-close").addEventListener("click",()=>panel.remove());
    return true;
  }
  function inspectCitizenPath(citizenId){
    const avatar=(peopleGroup?.children||[]).find(item=>item.userData.citizenId===citizenId);
    const active=avatar?.userData.path||[];
    return active.length?active.map(point=>({x:point.x,z:point.z})):(residentPathHistory.get(citizenId)||[]).map(point=>({x:point.x,z:point.z}));
  }
  function resume(){
    if(!renderer||animationId||document.hidden)return false;
    lastAnimationTime=clock?clock.getElapsedTime():0;
    animate();
    return true;
  }
  function inspectCitizenById(citizenId){
    const citizen=(lastState?.citizens||[]).find(item=>item.id===citizenId)||(lastState?.world?.remoteCitizens||[]).find(item=>item.id===citizenId);
    return showCitizenInspector(citizen);
  }
  function inspectRemoteResidents(){return(remotePeopleGroup?.children||[]).map(agent=>({id:agent.userData.citizenId,territoryId:agent.userData.territoryId,name:agent.userData.citizenName,role:agent.userData.role,activity:agent.userData.activity,location:{...(agent.userData.syncedLocation||{x:agent.position.x,z:agent.position.z})},destination:agent.userData.destination?{...agent.userData.destination}:null}));}
  function inspectRemoteResidentById(residentId){const citizen=(lastState?.world?.remoteCitizens||[]).find(item=>item.id===residentId);if(!citizen)return false;window.dispatchEvent(new CustomEvent("kingmaker:inspect-territory",{detail:{id:citizen.territoryId}}));return showCitizenInspector(citizen);}
  function inspectRemoteResidentPath(residentId){const avatar=(remotePeopleGroup?.children||[]).find(item=>item.userData.citizenId===residentId),active=avatar?.userData.path||[];return active.length?active.map(point=>({x:point.x,z:point.z})):(residentPathHistory.get(residentId)||[]).map(point=>({x:point.x,z:point.z}));}
  function inspectRemoteResident(event){
    if(!renderer||!camera||!remotePeopleGroup)return false;
    const rect=renderer.domElement.getBoundingClientRect();
    const pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(remotePeopleGroup.children,true)[0];
    if(!hit)return false;
    let avatar=hit.object;
    while(avatar&&avatar.parent!==remotePeopleGroup)avatar=avatar.parent;
    return inspectRemoteResidentById(avatar?.userData?.citizenId);
  }
  function inspectCitizen(event){
    if(!renderer||!camera||!peopleGroup||!lastState)return;
    const rect=renderer.domElement.getBoundingClientRect();
    const pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(peopleGroup.children,true)[0];
    if(!hit)return;
    let avatar=hit.object;
    while(avatar&&avatar.parent!==peopleGroup)avatar=avatar.parent;
    return inspectCitizenById(avatar?.userData?.citizenId);
  }
  function inspectTerritory(event){
    if(!renderer||!camera||!peopleGroup||!lastState)return;
    const rect=renderer.domElement.getBoundingClientRect();
    const pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(peopleGroup.children,true)[0];
    if(!hit)return;
    let avatar=hit.object;
    while(avatar&&avatar.parent!==peopleGroup)avatar=avatar.parent;
    const id=avatar?.userData?.citizenId;
    const citizen=(lastState.citizens||[]).find(c=>c.id===id);
    if(!citizen)return;
    let panel=document.getElementById("world3d-citizen-inspector");
    if(!panel){
      panel=document.createElement("aside");panel.id="world3d-citizen-inspector";panel.className="world3d-citizen-inspector";
      panel.setAttribute("aria-live","polite");host.appendChild(panel);
    }
    const esc=value=>String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const needs=citizen.needs||{};
    const bars=Object.entries(needs).map(([key,value])=>'<div class="citizen-need"><span>'+esc(key)+'</span><b>'+Math.max(0,Math.min(100,Number(value)||0))+'%</b><i><em style="width:'+Math.max(0,Math.min(100,Number(value)||0))+'%"></em></i></div>').join("");
    const memories=(citizen.memory||[]).slice(-4).reverse().map(m=>'<li>Turn '+Number(m.turn||0)+': '+esc(m.text)+'</li>').join("")||"<li>No recorded memories yet.</li>";
    panel.innerHTML='<button type="button" class="citizen-inspector-close" aria-label="Close citizen details">×</button><span class="eyebrow">CITIZEN PROFILE · '+esc(citizen.id)+'</span><h3>'+esc(citizen.name)+'</h3><p>'+esc(citizen.role)+' · '+esc(citizen.activity)+'</p><strong class="citizen-mood">'+Math.max(0,Math.min(100,Number(citizen.mood)||0))+'% mood</strong><div class="citizen-needs">'+bars+'</div><h4>Recent memories</h4><ul>'+memories+'</ul>';
    panel.querySelector("button").addEventListener("click",()=>panel.remove());
  }
  function inspectTerritory(event){
    if(!renderer||!camera||!territoryGroup)return false;
    const rect=renderer.domElement.getBoundingClientRect();
    const pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(territoryGroup.children,true)[0];
    if(hit){
      let marker=hit.object;
      while(marker&&marker.parent!==territoryGroup)marker=marker.parent;
      const id=marker?.userData?.territoryId;
      if(id){window.dispatchEvent(new CustomEvent("kingmaker:inspect-territory",{detail:{id}}));return true;}
    }
    const homeHit=terrainMesh?raycaster.intersectObject(terrainMesh,false)[0]:null;
    if(!homeHit||Math.hypot(homeHit.point.x,homeHit.point.z)>13.2)return false;
    window.dispatchEvent(new CustomEvent("kingmaker:inspect-territory",{detail:{id:"home"}}));
    return true;
  }
  function showGroundBuildingInspector(building){
    const source=building?.userData?.buildingType?{type:building.userData.buildingType,territoryId:building.userData.territoryId||"home",position:building.userData.worldPosition||{x:building.position.x,z:building.position.z},facilityId:building.userData.facilityId||null,level:building.userData.facilityLevel||1}:building;
    if(!source?.type||!lastState)return false;
    groundResourceNodeId=null;
    const type=source.type,territoryId=source.territoryId||"home",position=source.position||{x:source.x,z:source.z},facilityLevel=Number.isInteger(source.level)?source.level:1;
    const territory=(lastState.world?.territories||[]).find(item=>item.id===territoryId),facilityId=source.facilityId||null;
    groundBuildingSelection={type,territoryId,position:{x:Number(position.x),z:Number(position.z)},facilityId};
    let panel=document.getElementById("world3d-ground-inspector");
    if(!panel){panel=document.createElement("aside");panel.id="world3d-ground-inspector";panel.className="world3d-ground-inspector";panel.setAttribute("aria-live","polite");host.appendChild(panel);}
    const esc=value=>String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const names={capital:"National capital",farm:"Farm",mine:"Mine",workshop:"Workshop",factory:"Factory",transport:"Transport hub",market:"Market",academy:"Academy",power:"Power station",housing:"Housing"};
    const snapshot=window.KingmakerEngine?.employmentSnapshot?.(lastState),facility=(snapshot?.facilities||[]).find(item=>item.facilityId===facilityId);
    const inTransit=new Set((lastState.world?.passengerRoutes||[]).flatMap(route=>route.inTransit?.citizenIds||[]));
    const residents=[...(lastState.citizens||[]),...(lastState.world?.remoteCitizens||[])];
    const available=residents.filter(citizen=>(citizen.territoryId||"home")===territoryId&&!citizen.employment&&!citizen.destination&&!inTransit.has(citizen.id));
    const workers=(facility?.workers||[]).map(worker=>'<li><span><b>'+esc(worker.name)+'</b><small>'+esc(worker.role)+' · '+esc(worker.activity||(worker.active?"working":"inactive"))+'</small></span><button type="button" data-action="unassign-worker" data-id="'+esc(worker.id)+'">Unassign</button></li>').join("");
    const ledger=facility?.ledger;
    const formatAmounts=values=>Object.entries(values||{}).filter(([,amount])=>Number(amount)>0).map(([resource,amount])=>amount+" "+resource).join(", ")||"none";
    const ledgerMarkup=ledger?'<section class="facility-ledger" data-facility-ledger="'+esc(facilityId)+'"><b>Production · '+esc(ledger.status.replace(/-/g," "))+'</b><small>Turn '+(ledger.lastTurn||"not yet simulated")+' · '+esc(ledger.reason)+'</small><small>Last output: '+esc(formatAmounts(ledger.lastOutputs))+'</small><small>Last inputs: '+esc(formatAmounts(ledger.lastInputs))+'</small></section>':"";
    const operationControl=facility&&lastState.status==="playing"&&territory?.owner==="player"
      ?'<div class="employment-controls"><button type="button" data-action="'+(facility.operational===false?"resume-facility":"pause-facility")+'" data-facility-id="'+esc(facilityId)+'">'+(facility.operational===false?"Resume production":"Pause production")+'</button></div>'
      :"";
    const priorityControl=facility&&lastState.status==="playing"&&territory?.owner==="player"
      ?'<div class="employment-controls"><label for="world3d-facility-priority">Production priority</label><select id="world3d-facility-priority" data-facility-priority><option value="0"'+(facility.priority===0?" selected":"")+'>Low</option><option value="1"'+(facility.priority===1?" selected":"")+'>Normal</option><option value="2"'+(facility.priority===2?" selected":"")+'>High</option></select><button type="button" data-action="set-facility-priority" data-facility-id="'+esc(facilityId)+'">Apply priority</button><small>Higher-priority facilities receive shared local inputs and storage first.</small></div>'
      :"";
    let staffing="";
    if(facility){
      const options=available.map(citizen=>'<option value="'+esc(citizen.id)+'">'+esc(citizen.name)+' · '+esc(citizen.role)+'</option>').join("");
      const assign=lastState.status==="playing"&&territory?.owner==="player"&&facility.assigned<facility.capacity&&available.length
        ?'<div class="employment-controls"><label for="world3d-employment-resident">Available resident</label><select id="world3d-employment-resident" data-employment-resident>'+options+'</select><button type="button" data-action="assign-worker" data-facility-id="'+esc(facilityId)+'">Assign resident</button></div>'
        :'<small>'+(facility.assigned>=facility.capacity?"All workforce slots are filled.":available.length?"Workplace management is unavailable.":"No unassigned residents are currently available on this island.")+'</small>';
      staffing='<section class="employment-panel"><div class="employment-summary"><b>Level '+facilityLevel+' · Workforce '+facility.assigned+'/'+facility.capacity+'</b><span>+'+facility.bonusPercent+'% specialist efficiency · '+["Low","Normal","High"][facility.priority]+' priority</span></div>'+ledgerMarkup+operationControl+priorityControl+'<ul class="employment-workers">'+(workers||'<li><small>No named residents assigned yet.</small></li>')+'</ul>'+assign+'<small>Named agents represent existing residents; assignments do not add population or duplicate the national wage/food ledger.</small></section>';
    }else if(!facilityId){
      staffing='<small>Place a facility from the construction palette to manage named workers here. Starting structures without a saved placement remain in the national workforce simulation.</small>';
    }else{
      staffing='<small>This facility is not currently available for player workforce management.</small>';
    }
    panel.innerHTML='<button type="button" class="ground-inspector-close" aria-label="Close building details">×</button><span class="eyebrow">WORLD OBJECT · WORKPLACE</span><h3>'+esc(names[type]||type)+'</h3><p>'+esc(territory?.name||"Home island")+' · Level '+facilityLevel+' · '+Number(position.x).toFixed(1)+', '+Number(position.z).toFixed(1)+'</p><small>Facility operations connect to the national economy. Named workers commute to this site and improve its production efficiency.</small>'+staffing;
    panel.querySelector(".ground-inspector-close")?.addEventListener("click",()=>{groundBuildingSelection=null;panel.remove();});
    return true;
  }
  function showGroundResourceInspector(node){
    if(!node?.id||!lastState)return false;
    groundBuildingSelection=null;
    groundResourceNodeId=node.id;
    let panel=document.getElementById("world3d-ground-inspector");
    if(!panel){panel=document.createElement("aside");panel.id="world3d-ground-inspector";panel.className="world3d-ground-inspector";panel.setAttribute("aria-live","polite");host.appendChild(panel);}
    const esc=value=>String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const territory=(lastState.world?.territories||[]).find(item=>item.id===(node.territoryId||"home"));
    const yields=window.KingmakerEngine?.RESOURCE_SITE_OUTPUT?.[node.resource]||{};
    const [resource,rate]=Object.entries(yields)[0]||["resource",0];
    const established=Number.isInteger(node.operatedSinceTurn);
    const status=node.depleted?"DEPLETED":node.operational?"EXTRACTING":established?"PAUSED":"UNDEVELOPED";
    const stock=territory?.id==="home"?(lastState.resources?.[resource]||0):(territory?.stockpile?.[resource]||0);
    const canManage=territory?.owner==="player"&&lastState.status==="playing";
    let action="";
    if(node.depleted)action="<small>Reserve exhausted. This site cannot produce further resources.</small>";
    else if(!canManage)action="<small>Only the nation controlling this island can manage extraction.</small>";
    else if(node.operational)action='<button type="button" data-action="pause-resource-site" data-id="'+esc(node.id)+'">Pause extraction</button><small>Pausing preserves the remaining reserve and local stockpile.</small>';
    else if(established)action='<button type="button" data-action="resume-resource-site" data-id="'+esc(node.id)+'">Resume extraction</button><small>Resume without paying the establishment cost again.</small>';
    else{
      const affordable=(lastState.resources?.materials||0)>=35&&(lastState.resources?.credits||0)>=55;
      action='<button type="button" data-action="develop-resource" data-id="'+esc(node.id)+'" '+(affordable?"":"disabled")+'>Establish extraction · 35 materials / 55 credits</button><small>Production begins on the next world turn.</small>';
    }
    panel.innerHTML='<button type="button" class="ground-inspector-close" aria-label="Close resource details">×</button><span class="eyebrow">RESOURCE OPERATION</span><h3>'+esc(node.resource)+' deposit</h3><p>'+esc(territory?.name||"Unknown island")+' · '+Number(node.quantity).toLocaleString()+' units remaining</p><p>Output: +'+rate+' '+esc(resource)+' / turn · '+(territory?.id==="home"?"national reserve":"local stockpile")+': '+Number(stock).toLocaleString()+'</p><span class="tag">'+status+'</span>'+action;
    panel.querySelector(".ground-inspector-close")?.addEventListener("click",()=>{panel.remove();groundResourceNodeId=null;});
    return true;
  }
  function inspectGroundBuilding(event){
    if(!groundViewMode||!renderer||!camera||!buildingGroup)return false;
    const rect=renderer.domElement.getBoundingClientRect(),pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(buildingGroup.children,true)[0];if(!hit)return false;
    let building=hit.object;while(building&&building.parent!==buildingGroup)building=building.parent;
    return showGroundBuildingInspector(building);
  }
  function inspectResource(event){
    if(!renderer||!camera||!resourceGroup||!lastState)return false;
    const rect=renderer.domElement.getBoundingClientRect();
    const pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(resourceGroup.children,true)[0];
    if(!hit)return false;
    let marker=hit.object;
    while(marker&&marker.parent!==resourceGroup)marker=marker.parent;
    const id=marker?.userData?.resourceNodeId;
    if(!id)return false;
    return inspectResourceById(id);
  }
  function inspectBuildingById(facilityId){
    const building=(buildingGroup?.children||[]).find(item=>item.userData.facilityId===facilityId);
    return building?showGroundBuildingInspector(building):false;
  }
  function inspectResourceById(id){
    const node=(lastState?.world?.resourceNodes||[]).find(item=>item.id===id);
    if(!node)return false;
    window.dispatchEvent(new CustomEvent("kingmaker:inspect-resource",{detail:{id}}));
    if(groundViewMode)return showGroundResourceInspector(node);
    return true;
  }
  function getGroundPoint(event){
    if(!renderer||!camera)return null;
    const rect=renderer.domElement.getBoundingClientRect();
    const pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hits=[];
    if(terrainMesh){const homeHit=raycaster.intersectObject(terrainMesh,false)[0];if(homeHit&&Math.hypot(homeHit.point.x,homeHit.point.z)<=13.2)hits.push({...homeHit,territoryId:"home"});}
    if(territoryGroup){
      const remoteHit=raycaster.intersectObjects(territoryGroup.children,true).find(hit=>hit.object.userData.territoryTerrain===true);
      if(remoteHit){
        let island=remoteHit.object;
        while(island&&island.parent!==territoryGroup)island=island.parent;
        const territoryId=island?.userData?.territoryId;
        const territory=lastState?.world?.territories?.find(item=>item.id===territoryId);
        if(territory&&Math.hypot(remoteHit.point.x-territory.x,remoteHit.point.z-territory.z)<=territory.radius-.15)hits.push({...remoteHit,territoryId});
      }
    }
    const hit=hits.sort((a,b)=>a.distance-b.distance)[0];
    return hit?{point:hit.point,territoryId:hit.territoryId}:null;
  }
  function updatePlacementPreview(event){
    if((!selectedBuilding&&!exploreMode&&!groundViewMode)||!renderer)return;
    const target=getGroundPoint(event);
    const valid=target&&(!exploreMode||target.territoryId===selectedCitizenTerritoryId)&&(!groundViewMode||target.territoryId===groundViewTerritoryId);
    if(valid){previewMarker.position.copy(target.point);previewMarker.position.y+=.045;previewMarker.visible=true;}
    else previewMarker.visible=false;
  }
  function placeSelectedBuilding(event){
    if(!selectedBuilding||event.button!==0)return;
    const target=getGroundPoint(event);if(!target)return;
    window.dispatchEvent(new CustomEvent("kingmaker:place-building",{detail:{type:selectedBuilding,x:target.point.x,z:target.point.z,territoryId:target.territoryId}}));
  }
  function placeSelectedDistrict(event){
    if(!selectedDistrict||event.button!==0)return;
    const target=getGroundPoint(event);if(!target)return;
    window.dispatchEvent(new CustomEvent("kingmaker:place-district",{detail:{type:selectedDistrict,x:Number(target.point.x.toFixed(2)),z:Number(target.point.z.toFixed(2)),radius:2.6,territoryId:target.territoryId}}));
  }
  function commitCitizenWaypoint(point){
    if(!exploreMode||!selectedCitizenId||!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return false;
    const territoryId=selectedCitizenTerritoryId||"home",territory=(lastState?.world?.territories||[]).find(item=>item.id===territoryId),center={x:territory?.x||0,z:territory?.z||0},radius=territoryId==="home"?11.5:(territory?.radius||0)*.82;
    const inTransit=(lastState?.world?.passengerRoutes||[]).some(route=>(route.inTransit?.citizenIds||[]).includes(selectedCitizenId));
    if(!territory||territory.owner!=="player"||inTransit||point.territoryId!==territoryId||Math.hypot(point.x-center.x,point.z-center.z)>radius)return false;
    const citizen=(lastState?.citizens||[]).find(item=>item.id===selectedCitizenId)||(lastState?.world?.remoteCitizens||[]).find(item=>item.id===selectedCitizenId);
    const plannedPath=citizen?findCitizenPath(citizen.location,point,territoryId):null;
    if(!citizen||!plannedPath){const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="No safe walking route reaches that point. Choose another open area.";return false;}
    residentPathHistory.set(selectedCitizenId,plannedPath.map(pathPoint=>({x:pathPoint.x,z:pathPoint.z})));
    const citizenId=selectedCitizenId,detail={citizenId,territoryId,x:Number(point.x.toFixed(2)),z:Number(point.z.toFixed(2)),accepted:false};
    window.dispatchEvent(new CustomEvent("kingmaker:citizen-waypoint",{detail}));
    if(detail.accepted!==true){const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="The resident could not accept that waypoint. Choose another open area.";return false;}
    exploreMode=false;selectedCitizenId=null;selectedCitizenTerritoryId=null;if(previewMarker)previewMarker.visible=false;
    const cancel=document.getElementById("world3d-explore-cancel");if(cancel)cancel.hidden=true;if(renderer)renderer.domElement.style.cursor="grab";
    const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="Waypoint assigned. "+citizen.name+" is exploring "+territory.name+".";return true;
  }
  function placeGroundViewWaypoint(event){
    if(event.button!==0||!groundViewMode)return false;
    const target=getGroundPoint(event);
    if(!target||target.territoryId!==groundViewTerritoryId){setGroundViewHint("Choose open ground on the island you are exploring.");return false;}
    return commitGroundViewWaypoint({x:target.point.x,z:target.point.z,territoryId:target.territoryId});
  }
  function placeCitizenWaypoint(event){
    if(event.button!==0||!exploreMode||!selectedCitizenId)return;
    const target=getGroundPoint(event),territoryId=selectedCitizenTerritoryId||"home";
    if(!target||target.territoryId!==territoryId){const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="Choose open ground on the selected resident's island.";return;}
    if(!commitCitizenWaypoint({x:target.point.x,z:target.point.z,territoryId:target.territoryId})){const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="No safe walking route reaches that point. Choose another open area.";}
  }
  function placeRoadPoint(event){
    if(event.button!==0)return;
    const target=getGroundPoint(event);if(!target)return;
    const spot={x:Number(target.point.x.toFixed(2)),z:Number(target.point.z.toFixed(2)),territoryId:target.territoryId};
    if(!roadStart){roadStart=spot;const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="Start selected. Tap a destination on the same island.";return;}
    if(spot.territoryId!==roadStart.territoryId){roadStart=spot;const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="Roads must stay on one island. New start selected.";return;}
    if(Math.hypot(spot.x-roadStart.x,spot.z-roadStart.z)<1){roadStart=spot;return;}
    window.dispatchEvent(new CustomEvent("kingmaker:place-road",{detail:{from:{x:roadStart.x,z:roadStart.z},to:{x:spot.x,z:spot.z},territoryId:spot.territoryId}}));
    roadStart=null;const hint=document.getElementById("world3d-build-hint");if(hint)hint.textContent="Road built. Tap two points to add another segment.";
  }
  function selectBuilding(type){
    exitGroundView();cancelCitizenWaypointMode();
    selectedBuilding=type&&selectedBuilding!==type?type:null;
    roadMode=false;roadStart=null;districtMode=false;selectedDistrict=null;
    const roadButton=document.getElementById("world3d-road");
    roadButton?.classList.remove("selected");roadButton?.setAttribute("aria-pressed","false");
    if(roadButton)roadButton.textContent="Build road · 8 materials / 12 credits";
    document.querySelectorAll("[data-world-district]").forEach(button=>button.classList.remove("selected"));
    if(previewMarker)previewMarker.visible=false;
    const hint=document.getElementById("world3d-build-hint");
    if(hint)hint.textContent=selectedBuilding?"Tap an open spot on a player-controlled island to build a "+selectedBuilding+".":"Select a structure or a world object to inspect.";
    document.querySelectorAll("[data-world-build]").forEach(button=>button.classList.toggle("selected",button.dataset.worldBuild===selectedBuilding));
    if(renderer)renderer.domElement.style.cursor=selectedBuilding?"crosshair":"grab";
  }
  function resize(){if(!renderer||!host.clientWidth)return;const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function animate(){
    animationId=requestAnimationFrame(animate);const worldPanel=document.getElementById("panel-world3d");if(worldPanel?.hidden){lastAnimationTime=clock.getElapsedTime();return;}const t=clock.getElapsedTime(),rawDelta=Math.max(0,t-lastAnimationTime),delta=Math.min(.05,rawDelta),movementDelta=delta;lastAnimationTime=t;controls.update();
    const daylight=THREE.MathUtils.clamp(Math.sin(t*.035)*.5+.5,0,1),nightSky=new THREE.Color(0x101d35),daySky=new THREE.Color(0x9bb8c7);scene.background.lerpColors(nightSky,daySky,daylight);if(auroraMesh){auroraMesh.material.uniforms.uTime.value=t;auroraMesh.material.uniforms.uDaylight.value=daylight;}if(starField)starField.material.opacity=Math.pow(1-daylight,1.7)*.92;if(moonObject)moonObject.material.opacity=Math.pow(1-daylight,1.5)*.88;if(scene.fog)scene.fog.color.copy(scene.background);sunLight.intensity=.22+daylight*3.15;sunLight.position.set(Math.cos(t*.035)*25,Math.max(3,Math.sin(t*.035)*28),14);sunLight.color.setRGB(1,.72+daylight*.2,.52+daylight*.42);
    if(waterMesh){const attr=waterMesh.geometry.attributes.position;for(let i=0;i<attr.count;i++){const x=waterPositions[i*3],z=waterPositions[i*3+2];attr.array[i*3+1]=waterPositions[i*3+1]+Math.sin(x*.32+t*.65)*.055+Math.cos(z*.27-t*.48)*.04;}attr.needsUpdate=true;if((++waterNormalFrame%8)===0)waterMesh.geometry.computeVertexNormals();}
    cloudGroup.children.forEach((cloud,i)=>{cloud.position.x+=.0012+Math.sin(t*.025+i)*.0005;if(cloud.position.x>24)cloud.position.x=-24;});
    peopleGroup.children.forEach((p,i)=>{
      if(!p.visible)return;
      const destination=p.userData.destination,path=Array.isArray(p.userData.path)?p.userData.path:[];
      let moving=false,heading=0;
      if(destination&&path.length&&!p.userData.awaitingArrival){
        let movementBudget=movementDelta*5.2,guard=0;
        while(movementBudget>0&&p.userData.destination&&guard++<=path.length+1){
          const target=path[p.userData.pathIndex||0]||path[path.length-1];
          const dx=target.x-p.position.x,dz=target.z-p.position.z,distance=Math.hypot(dx,dz);
          heading=Math.atan2(dx,dz);
          if(distance<=.08||distance<=movementBudget){
            p.position.x=target.x;p.position.z=target.z;
            movementBudget=Math.max(0,movementBudget-distance);
            if(p.userData.pathIndex<path.length-1)p.userData.pathIndex++;
            else{
              p.position.x=destination.x;p.position.z=destination.z;p.userData.awaitingArrival=true;p.userData.destination=null;
              window.dispatchEvent(new CustomEvent("kingmaker:citizen-arrived",{detail:{citizenId:p.userData.citizenId,x:destination.x,z:destination.z}}));
              break;
            }
          }else{
            p.position.x+=dx/distance*movementBudget;p.position.z+=dz/distance*movementBudget;
            movementBudget=0;
          }
          moving=true;
        }
      }else{
        const location=p.userData.syncedLocation||{x:0,z:0},a=t*(.12+.05*p.userData.walkFactor)+p.userData.phase;
        p.position.x=location.x+Math.cos(a)*p.userData.idleRadius;p.position.z=location.z+Math.sin(a)*p.userData.idleRadius;heading=-a;
      }
      p.position.y=heightAtWorld(p.position.x,p.position.z,p.userData.territoryId);p.rotation.y=heading;
      const swingPhase=moving?t*7+p.userData.phase:t*(2.1+1.2*p.userData.walkFactor)+p.userData.phase;
      for(const limb of p.userData.limbs){const swing=Math.sin(swingPhase)*(moving?.5:.42)*limb.side;limb.arm.rotation.x=-swing;limb.leg.rotation.x=swing;}
    });
    remotePeopleGroup.children.forEach(p=>{
      if(!p.visible)return;
      const destination=p.userData.destination,path=Array.isArray(p.userData.path)?p.userData.path:[];let moving=false,heading=0;
      if(destination&&path.length&&!p.userData.awaitingArrival){let movementBudget=movementDelta*5.2,guard=0;while(movementBudget>0&&p.userData.destination&&guard++<=path.length+1){
        const target=path[p.userData.pathIndex||0]||path[path.length-1],dx=target.x-p.position.x,dz=target.z-p.position.z,distance=Math.hypot(dx,dz);heading=Math.atan2(dx,dz);
        if(distance<=.08||distance<=movementBudget){p.position.x=target.x;p.position.z=target.z;movementBudget=Math.max(0,movementBudget-distance);if(p.userData.pathIndex<path.length-1)p.userData.pathIndex++;
          else{p.position.x=destination.x;p.position.z=destination.z;p.userData.awaitingArrival=true;p.userData.destination=null;window.dispatchEvent(new CustomEvent("kingmaker:remote-citizen-arrived",{detail:{citizenId:p.userData.citizenId,territoryId:p.userData.territoryId,x:destination.x,z:destination.z}}));break;}
        }else{p.position.x+=dx/distance*movementBudget;p.position.z+=dz/distance*movementBudget;movementBudget=0;}moving=true;}}
      else{const location=p.userData.syncedLocation||{x:p.position.x,z:p.position.z},angle=t*(.075+.018*p.userData.walkFactor)+p.userData.phase;p.position.x=location.x+Math.cos(angle)*p.userData.idleRadius;p.position.z=location.z+Math.sin(angle)*p.userData.idleRadius;heading=-angle;}
      p.position.y=heightAtWorld(p.position.x,p.position.z,p.userData.territoryId);p.rotation.y=heading;const swingPhase=moving?t*7+p.userData.phase:t*(2.1+1.2*p.userData.walkFactor)+p.userData.phase;
      for(const limb of p.userData.limbs){const swing=Math.sin(swingPhase)*(moving?.5:.38)*limb.side;limb.arm.rotation.x=-swing;limb.leg.rotation.x=swing;}
    });
    trafficVehicles.forEach(v=>{const p=(t*v.speed+v.phase)%1;const x=v.a.x+(v.b.x-v.a.x)*p,z=v.a.z+(v.b.z-v.a.z)*p;v.mesh.position.set(x,heightAt(x,z)+.055,z);v.mesh.rotation.y=Math.atan2(v.b.x-v.a.x,v.b.z-v.a.z);});
    if(cargoShip){cargoShip.position.x=12.1+Math.sin(t*.12)*.42;cargoShip.position.z=12.4+Math.cos(t*.12)*.32;cargoShip.position.y=-.13+Math.sin(t*1.35)*.045;cargoShip.rotation.y=.75+Math.sin(t*.12)*.035;}
    shippingVessels.forEach(vessel=>{const progress=(t*vessel.speed+vessel.phase)%1,point=vessel.curve.getPointAt(progress),tangent=vessel.curve.getTangentAt(progress);vessel.mesh.position.copy(point);vessel.mesh.position.y+=Math.sin(t*1.8+vessel.phase)*.035;vessel.mesh.rotation.y=Math.atan2(tangent.x,tangent.z);});
    passengerVessels.forEach(vessel=>{const progress=(t*vessel.speed+vessel.phase)%1,point=vessel.curve.getPointAt(progress),tangent=vessel.curve.getTangentAt(progress);vessel.mesh.position.copy(point);vessel.mesh.position.y+=Math.sin(t*1.6+vessel.phase)*.035;vessel.mesh.rotation.y=Math.atan2(tangent.x,tangent.z);});
    updateGroundViewCamera();
    if(lighthouseBeacon)lighthouseBeacon.rotation.y=-t*.42;
    windTurbineRotors.forEach(({rotor,phase,speed})=>{rotor.rotation.z=t*speed+phase;});
    solarTrackers.forEach(({rack,phase})=>{rack.rotation.z=Math.sin(t*.025+phase)*.018;});
    renderer.render(scene,camera);
  }
  function inspectGeneratedSettlements(){
    return (territoryGroup?.children||[]).filter(group=>group.userData.generatedSettlement||group.userData.settlement)
      .map(group=>({...group.userData.settlement,territoryId:group.userData.territoryId}));
  }
  function inspectRivalFacilities(){
    const rendered=new Set((buildingGroup?.children||[]).map(item=>item.userData.rivalFacilityId).filter(Boolean));
    const territories=new Map((lastState?.world?.territories||[]).map(item=>[item.id,item]));
    return (lastState?.world?.rivalFacilities||[]).map(facility=>({...facility,territoryName:territories.get(facility.territoryId)?.name||facility.territoryId,
      ownerName:lastState?.rivals?.[facility.ownerId]?.name||facility.ownerId,rendered:rendered.has(facility.id)}));
  }
  function inspectWorldBounds(){
    return {territoryCount:lastState?.world?.territories?.length||0,extent:worldExtentFor(),fittedExtent:fittedWorldExtent,
      cameraDistance:camera?.position?.length?.()||0,cameraFar:camera?.far||0};
  }
  function update(state){
    if(!state)return;lastState=state;
    if(groundViewMode){const explorer=(state.citizens||[]).find(item=>item.id===groundViewCitizenId)||(state.world?.remoteCitizens||[]).find(item=>item.id===groundViewCitizenId),territory=(state.world?.territories||[]).find(item=>item.id===groundViewTerritoryId),inTransit=(state.world?.passengerRoutes||[]).some(route=>(route.inTransit?.citizenIds||[]).includes(groundViewCitizenId));if(!explorer||!territory||territory.owner!=="player"||inTransit||(explorer.territoryId||"home")!==groundViewTerritoryId)exitGroundView();}
    if(groundResourceNodeId&&groundViewMode){
      const node=(state.world?.resourceNodes||[]).find(item=>item.id===groundResourceNodeId);
      if(node)showGroundResourceInspector(node);
      else{groundResourceNodeId=null;document.getElementById("world3d-ground-inspector")?.remove();}
    }
    const citizenPanel=document.getElementById("world3d-citizen-inspector");
    if(citizenPanel?.dataset.citizenId){const id=citizenPanel.dataset.citizenId,citizen=(state.citizens||[]).find(item=>item.id===id)||(state.world?.remoteCitizens||[]).find(item=>item.id===id);if(citizen)showCitizenInspector(citizen);else citizenPanel.remove();}
    const nextNavigationSignature=navigationSignatureFor(state),navigationChanged=nextNavigationSignature!==navigationSignature;
    navigationSignature=nextNavigationSignature;
    const inTransitIds=new Set((state.world?.passengerRoutes||[]).flatMap(route=>route.inTransit?.citizenIds||[]));
    syncCitizenPopulation(state.citizens||[],navigationChanged,inTransitIds);
    syncWaypointMarkers([...(state.citizens||[]),...(state.world?.remoteCitizens||[])]);
    const total=Object.values(state.buildings||{}).reduce((sum,n)=>sum+(Number(n)||0),0);
    const status=document.getElementById("world3d-status");if(status)status.textContent="TURN "+state.turn+" · "+total+" BUILDING LEVELS";
    const stats=document.getElementById("world3d-stats");
    const residents=Array.isArray(state.citizens)?state.citizens:[];
    const averageMood=residents.length?Math.round(residents.reduce((sum,c)=>sum+(Number(c.mood)||0),0)/residents.length):0;
    const zones=state.world?.placedDistricts||[];const zoneCount=zones.length;const territories=state.world?.territories||[];const unclaimed=territories.filter(t=>t.owner==="unclaimed").length;const deposits=state.world?.resourceNodes||[];const activeSites=deposits.filter(n=>n.operational&&!n.depleted).length;const undevelopedSites=deposits.filter(n=>!n.operational&&!n.depleted).length;const exhaustedSites=deposits.filter(n=>n.depleted).length;if(stats)stats.innerHTML=[["Citizens",state.nation.population],["3D Agents",residents.length+" · "+averageMood+"% mood"],["Outer-island agents",(remotePeopleGroup?.children.length||0)+" visible"],["Passenger ferries",(state.world?.passengerRoutes||[]).filter(route=>route.status==="active").length+" active"],["Infrastructure",total+" levels"],["Rival facilities",(state.world?.rivalFacilities||[]).length+" AI-owned"],["Districts",zoneCount+" zones"],["Resource sites",activeSites+" active · "+undevelopedSites+" undeveloped"],["Exhausted deposits",exhaustedSites+" · "+deposits.length+" total"],["Traffic",trafficVehicles.length+" vehicles"],["Stability",state.nation.stability+"%"],["Archipelago",territories.length+" islands · "+unclaimed+" unclaimed"],["Shipping",(state.world?.shippingRoutes||[]).filter(route=>route.status==="active").length+" active routes"],["Garrisons",territories.reduce((sum,t)=>sum+(t.garrison||0),0)+" units"],["Fortifications",territories.reduce((sum,t)=>sum+(t.fortificationLevel||0),0)+" levels"]].map(([label,value])=>'<div class="world3d-stat"><b>'+String(value).replace(/[&<>]/g,"") +'</b><small>'+label+'</small></div>').join("");
    syncTerritories(territories);
    syncRemoteResidentPopulation(territories,state.world?.remoteCitizens||[],navigationChanged,inTransitIds);
    syncShippingRoutes(state.world?.shippingRoutes||[],territories);
    syncPassengerRoutes(state.world?.passengerRoutes||[],territories);
    if(!buildingGroup)return;
    clearGroup(buildingGroup);clearGroup(playerRoadGroup);clearGroup(districtGroup);clearGroup(trafficGroup);clearGroup(resourceGroup);trafficVehicles.length=0;
    const roads=state.world?.placedRoads||[];roads.forEach((road,i)=>{const territoryId=road.territoryId||"home";makePlayerRoad(road.from,road.to,territoryId);if(territoryId==="home"&&i<30){makeTrafficVehicle(road.from,road.to,i*2);makeTrafficVehicle(road.to,road.from,i*2+1);}});
    (state.world?.placedDistricts||[]).forEach(makeDistrict);
    (state.world?.resourceNodes||[]).forEach(makeResourceMarker);
    const capital=new THREE.Group();capital.userData.buildingType="capital";capital.userData.territoryId="home";capital.userData.worldPosition={x:0,z:0};const base=new THREE.Mesh(boxGeo,material(0xe4dcc7));base.scale.set(1.7,2.8,1.7);base.position.y=1.4;capital.add(base);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(1.25,.9,4),material(0x9d4e3f));roof.position.y=3.25;roof.rotation.y=Math.PI/4;capital.add(roof);buildingGroup.add(capital);
    const homeTerritory=(state.world?.territories||[]).find(territory=>territory.id==="home");if(homeTerritory)makeMilitaryInstallation(homeTerritory,buildingGroup);
    let index=0;const placed=state.world?.placedBuildings||[];for(const [type,count] of Object.entries(state.buildings||{})){const savedItems=placed.filter(item=>item.type===type).slice(0,Math.min(Number(count)||0,18));let placedLevels=0;for(const saved of savedItems){makeBuilding(type,index++,total,saved,saved.territoryId||"home","player");placedLevels+=Number.isInteger(saved.level)?saved.level:1;}for(let i=placedLevels;i<Math.min(Number(count)||0,18);i++)makeBuilding(type,index++,total,null,"home","player");}for(const facility of state.world?.rivalFacilities||[]){const territory=state.world?.territories?.find(item=>item.id===facility.territoryId);if(territory?.owner===facility.ownerId)makeBuilding(facility.type,index++,total,facility,facility.territoryId,facility.ownerId);}
    if(lastState&&state.nation.name){const title=document.getElementById("world3d-status");if(title)title.title=state.nation.name+" · population "+state.nation.population;}
    if(groundBuildingSelection)showGroundBuildingInspector(groundBuildingSelection);
  }
  function handleVisibilityChange(){
    if(document.hidden){cancelAnimationFrame(animationId);animationId=0;return;}
    if(renderer&&!animationId){lastAnimationTime=clock?clock.getElapsedTime():0;animate();}
  }
  window.addEventListener("keydown",handleGroundViewKeydown,{passive:false});
  document.addEventListener("visibilitychange",handleVisibilityChange);
  function dispose(){cancelAnimationFrame(animationId);animationId=0;window.removeEventListener("keydown",handleGroundViewKeydown);document.removeEventListener("visibilitychange",handleVisibilityChange);resizeObserver?.disconnect();renderer?.dispose();controls?.dispose();}
  window.addEventListener("pagehide",dispose,{once:true});
  try{createScene();window.KingmakerWorld3D={update,resume,selectBuilding,setCitizenWaypointMode,cancelCitizenWaypointMode,commitCitizenWaypoint,enterGroundView,exitGroundView,moveGroundView,getGroundViewState,inspectCitizenById,inspectCitizenPath,inspectRemoteResidents,inspectRemoteResidentById,inspectRemoteResidentPath,inspectPassengerFerries,inspectResourceById,inspectBuildingById,inspectGeneratedSettlements,inspectRivalFacilities,inspectWorldBounds};window.dispatchEvent(new Event("kingmaker:world3d-ready"));if(lastState)update(lastState);}
  catch(error){host.innerHTML='<div class="world3d-loading">3D world could not initialize. Try a browser with WebGL enabled.</div>';const status=document.getElementById("world3d-status");if(status)status.textContent="3D ENGINE UNAVAILABLE";console.error("KINGMAKER 3D:",error);}
})();