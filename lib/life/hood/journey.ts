export type Ride = 'walk' | 'bike' | 'scooter'
export const rides = (year: number | null): Ride[] => (year ?? 0) >= 2020 ? ['walk','bike','scooter'] : ['walk','bike']
export const fare = (m: number) => 2 + Math.floor(m / 250)
export const deadline = (m: number) => Math.ceil(8 + m / 6)
