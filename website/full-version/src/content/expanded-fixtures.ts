// Fictional private-preview configuration for Phases 8-11. Every value is a
// synthetic placeholder awaiting client approval (B1, B3). Never publish it.
export const stayRooms = [
  {key:'room-jardin',fr:'Chambre Jardin',en:'Garden Room',units:2,maxGuests:2,
    weekdayXof:45_000,weekendXof:55_000},
  {key:'room-suite',fr:'Suite Paradis',en:'Paradis Suite',units:1,maxGuests:4,
    weekdayXof:85_000,weekendXof:95_000},
] as const;
export type StayRoom = typeof stayRooms[number];
export const stayRoom = (key:string) => stayRooms.find(room=>room.key===key);
export const stayLimits = {maxNights:7,horizonDays:60,checkInHour:14,checkOutHour:11} as const;
// Day offsets from tomorrow. The Suite is sold out on one night in the middle of the calendar.
export const staySoldOut = {room:'room-suite',dayOffset:9} as const;

export const disciplines = ['piano','singing'] as const;
export type Discipline = typeof disciplines[number];
export const lessonFixtures = {
  piano:{fr:'Piano',en:'Piano',resource:'teacher-piano',singleXof:15_000,
    package:{sessions:4,priceXof:54_000,validityDays:60}},
  singing:{fr:'Chant',en:'Singing',resource:'teacher-singing',singleXof:12_000,
    package:{sessions:4,priceXof:44_000,validityDays:60}},
} as const;
export const lessonMinutes = 45;
export const lessonBuffer = 15;
// Teacher shift 14:00-19:00 Abidjan. Starts every hour.
export const lessonStartMinutes = [0,60,120,180,240] as const;
export const lessonShift = {startHour:14,hours:5,days:56} as const;
// The piano teacher is unavailable on one fixture afternoon at 15:00.
export const lessonConflict = {discipline:'piano',dayOffset:8,startMinute:60} as const;

// Customer request policy. Synthetic until the client approves terms (B3).
export const requestPolicy = {changeCutoffHours:48,cancelCutoffHours:48} as const;
export const quoteDefaults = {validityDays:5} as const;
export const accessMinutes = {signIn:15,guestLink:30,grant:30,session:7*24*60} as const;
