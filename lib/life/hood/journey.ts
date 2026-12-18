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

