export type Ride = 'walk' | 'bike' | 'scooter'
export const rides = (year: number | null): Ride[] => (year ?? 0) >= 2020 ? ['walk','bike','scooter'] : ['walk','bike']
export const fare = (m: number) => 2 + Math.floor(m / 250)
export const deadline = (m: number) => Math.ceil(8 + m / 6)
const clues: Record<string,string> = {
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
