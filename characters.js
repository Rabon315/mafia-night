// users.profile id -> 3D character model. The id belongs to the ACCOUNT, never to a seat.
// GLB files are NOT shipped yet; see assets/characters/README.txt. Missing file => labelled placeholder.
export const CHARACTER_IDS=['vito','michael','sonny','fredo','kay','connie'];
export const CHARACTER_MODELS={};
CHARACTER_IDS.forEach(id=>{CHARACTER_MODELS[id]={id,glb:'assets/characters/'+id+'.glb'};});
export const modelFor=id=>CHARACTER_MODELS[id]||null;
