import {checkedLayout} from './print-layout.js';

export const ULTRA_MESH_RESOLUTION=600;
export const DEFAULT_PRINT_WIDTH=200;

export const MODEL_LAYERS = {
  terrain:{label:'Terrain relief',color:'#D4D6C8',help:'100% preserves the terrain’s real proportions.',controls:[['relief','Vertical scale',10,500]]},
  buildings:{label:'Buildings',color:'#DDA95E',help:'Height scales all buildings. On regional maps, where real heights would be thinner than a printed layer, low buildings are raised so a typical house is about 1.2 mm tall. Taller buildings are raised progressively less and never above their compressed height, so towers stay in proportion. Estimated height variation affects buildings with missing heights. At 0% they share a typical height.',controls:[['buildingHeight','Height',10,1000],['heightVariation','Estimated height variation',0,100]]},
  roads:{label:'Streets',color:'#536C68',help:'Widths follow the map scale and road class. Printed lines are at least 0.4 mm wide. Streets below 0.1 mm at the selected scale are omitted. On wide maps, local streets must reach 0.4 mm. Groove depth recesses streets into the terrain instead (100% = 0.4 mm) with sloped edges, ready for a paint pen.',controls:[['roadWidth','Width',10,300],['roadHeight','Raise above terrain',10,300],['roadGroove','Groove depth',0,200]]},
  water:{label:'Water areas',color:'#6A9EA9',help:'Wide rivers follow the terrain. Each lake uses its mapped or estimated shoreline level. Seas and oceans use mean sea level. Land step puts the lowest water (sea, harbours, a tidal river) and all water within 3 m of it on one flat level and lifts all land at least this much above it (100% = 0.5 mm), so one filament change at that height separates water from land; it needs terrain relief. Join water within widens that range, measured as printed height above the lowest water, to pull in canals and rivers that sit just above it. Separate lake pieces exports every lake above the lowest water level as a flat insert on its own 3MF plate, to print in another color and glue in; the value sets the fit gap per side (100% = 0.15 mm, 0 = off).',controls:[['landStep','Land step above water',0,300],['waterJoin','Join water within',0,20,' mm',.5],['lakePieces','Separate lake pieces · fit gap',0,200]]},
  green:{label:'Green areas',color:'#91AA85',help:'Changes the surface height of parks and other green areas. Separate park pieces cuts a flat-bottomed pocket under every park at least 4 mm across and exports the park as a loose piece with a flat underside, on the same plate as lake pieces. Buildings standing on a park go with its piece as a second part in the buildings' filament; streets, landmarks and buildings only partly on the park stay in the map. The value sets the fit gap per side (100% = 0.15 mm, 0 = off).',controls:[['greenHeight','Raise above terrain',10,300],['parkPieces','Separate park pieces · fit gap',0,200]]},
  rivers:{label:'Rivers',color:'#6A9EA9',help:'Widths follow the map scale, with a 0.4 mm minimum for printed lines. Rivers below 0.1 mm at the selected scale and covered culverts are omitted. Groove depth recesses river lines instead (100% = 0.4 mm) with sloped edges for painting.',controls:[['riverWidth','Width',10,300],['riverHeight','Raise above terrain',10,300],['riverGroove','Groove depth',0,200]]},
  route:{label:'Route',color:'#D9480F',help:'Your GPX, KML or GeoJSON route as a raised line above streets and water. At 100% the line is 1.2 mm wide.',controls:[['routeWidth','Width',35,400],['routeHeight','Raise above terrain',10,300]]}
};
export function modelColor(settings,layer){
  const color=settings.colors?.[layer];
  return typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color.toUpperCase():MODEL_LAYERS[layer].color;
}
export function filamentSlots(parts){
  const slots=new Map();
  for(const part of parts){
    const color=/^#[0-9a-f]{6}$/i.test(part.color)?part.color.toUpperCase():'#D4D6C8';
    if(!slots.has(color))slots.set(color,[]);
    slots.get(color).push(part.name);
  }
  return slots;
}
const layerControls=Object.values(MODEL_LAYERS).flatMap(layer=>layer.controls);
// The land step and grooves are opt-in: they change the profile of every map.
export const MODEL_SCALES={...Object.fromEntries(layerControls.map(([key])=>[key,100])),landStep:0,waterJoin:0,roadGroove:0,riverGroove:0,lakePieces:0,parkPieces:0};

export const MODEL_PRESETS = {
  overview:{name:'City overview',description:'Whole-city relief with larger buildings. Draft mesh; streets off for faster modeling.',terrain:true,buildings:true,roads:false,water:true,green:false,rivers:false,resolution:40,minBuildingArea:.16},
  landscape:{name:'Landscape model',description:'Terrain relief with buildings, streets and water areas.',terrain:true,buildings:true,roads:true,water:true,green:false,rivers:false},
  city:{name:'City block',description:'A flat architectural base with buildings and street context.',terrain:false,buildings:true,roads:true,water:true,green:true,rivers:false},
  relief:{name:'Terrain study',description:'Terrain relief at Ultra quality.',terrain:true,buildings:false,roads:false,water:false,green:false,rivers:false,resolution:ULTRA_MESH_RESOLUTION}
};
export const defaultModel = () => ({...MODEL_PRESETS.landscape,...MODEL_SCALES,preset:'landscape',width:DEFAULT_PRINT_WIDTH,resolution:100,base:2,fallbackHeight:9,minBuildingArea:.16,dropBuildingArea:0,format:'3mf'});

const OPTIONAL_DEFAULTS={heightVariation:100,dropBuildingArea:0,landStep:0,waterJoin:0,roadGroove:0,riverGroove:0,lakePieces:0,parkPieces:0};
export function validateModelSettings(s) {
  if(s.resolution>240 && s.resolution!==ULTRA_MESH_RESOLUTION)throw new Error('Check mesh quality: select a listed mesh setting.');
  const layout=checkedLayout(s.layout);
  const scales=layerControls.map(([key,,min,max])=>[key,min,max]);
  for(const [key,min,max] of [['width',50,layout.bed*layout.columns],['resolution',40,ULTRA_MESH_RESOLUTION],['base',1,10],['fallbackHeight',1,100],['minBuildingArea',0,20],['dropBuildingArea',0,100],...scales]) {
    // Settings saved before these options existed keep their old behaviour.
    const value=s[key]===undefined&&key in OPTIONAL_DEFAULTS?OPTIONAL_DEFAULTS[key]:s[key];
    if(!Number.isFinite(value)||value<min||value>max) throw new Error(`Check ${key}: use a value between ${min} and ${max}.`);
  }
}
