// Seat index (assigned by the realtime server) -> 3D character. Every seat has its own model,
// so two players in one room can never look alike. See assets/characters/README.txt.
export const SEAT_COUNT=11;
const HATS={2:0x17120f,5:0x2b2118,8:0x1c1c1f};
export const modelForSeat=i=>Number.isInteger(i)&&i>=0&&i<SEAT_COUNT?{glb:'assets/characters/seat'+i+'.glb?v=2',hat:HATS[i]??null}:null;
