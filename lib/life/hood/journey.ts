export type Ride = 'walk' | 'bike' | 'scooter'
export const rides = (year: number | null): Ride[] => (year ?? 0) >= 2020 ? ['walk','bike','scooter'] : ['walk','bike']
export const fare = (m: number) => 2 + Math.floor(m / 250)
export const deadline = (m: number) => Math.ceil(8 + m / 6)
const clues: Record<string,string> = {
  park: 'A patch of green between the blocks.',
  cafe: 'Coffee cups and yesterday’s sports page.',
  training: 'Whistles behind a fence.',
  workshop: 'Listen for the tools.',
  ticket: 'Find the queue before kick-off.',
  office: 'Where the club keeps the books.',
  station: 'Follow the commuters.',
  business: 'The other side of a sponsorship deal.',
  media: 'Look for the microphones.',
  adult_home: 'A front door of your own.',
  flat_cheap: 'A spare key on a tight budget.',
  flat_average: 'Room for more than a bed.',
  flat_luxury: 'The expensive end of town.',
  kiosk: 'A radio behind a stack of papers.',
  school: 'The bell. Then a hundred feet on concrete.',
  corner: 'Where your mates wait after school.',
  pitch: 'Two jackets for goalposts.',
  hall: 'Listen for the squeak of trainers.',
  ground: 'Follow the scarves.',
  'club-store': 'Look for the shirts in the window.',
  'fanlife-store': 'Look for the supporters’ shop.'
}
export const clue = (id: string) => clues[id] ?? 'Unexplored street'

export const streetOffers: Record<string,string> = {
  'story.m.open-radio.offer': '“Come here. All I get is rain.”',
  'story.m.open-wall.offer': '“Jackets down. Last goal wins.”',
  'story.m.f01-drawer.offer': '“Grab that handle. Pull with me.”',
  'story.m.f02-colour.offer': '“Cold out. Scarf’s on the chair.”',
  'story.m.f03-window.offer': '“Still staring? Six. Count it.”',
  'story.m.f04-round.offer': '“Twenty minutes till we leave.”',
  'story.m.f05-after.offer': '“They’re asking. Were you there?”',
  'story.m.f06-envelope.offer': '“Fresh packs. Still sealed.”',
  'story.m.f07-holder.offer': '“Your missing one. Three doors down.”',
  'story.m.f08-table.offer': '“Other colours. Eats alone.”',
  'story.m.f09-place.offer': '“Our spot. I’m heading up.”',
  'story.m.f10-way.offer': '“One seat left. Nobody’s got a map.”',
  'story.m.f11-last.offer': '“Last bus. Gone.”',
  'story.m.f12-face.offer': '“That face on your wall. Heard the news?”',
  'story.m.bio-yard.offer': '“Saturday trials. Watch my left foot.”',
  'story.m.bio-kiosk.offer': '“Mind my book of doubles?”',
  'story.m.bio-crew.offer': '“They want you up front.”',
  'story.m.bio-maker.offer': '“Wrong letter. They’re lifting it.”',
  'story.m.bio-hall.offer': '“Grab a chair. Help me fold these.”',
  'story.m.bio-music.offer': '“Soundcheck. Lend us your ears?”',
  'story.m.bio-away.offer': '“Coach list’s a mess. Help?”',
  'story.m.bio-family.offer': '“Our step. Coming up?”',
}
