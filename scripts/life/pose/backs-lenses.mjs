/** where each picture is taken from: [x, y, z, looks at x, y, z, how wide], the hour, and his age when the place changed with the years */
const GOLD = {clock: 990}, MORNING = {clock: 640}
export const BACKS = {
  'hapoel-tel-aviv': {
    living: {lens: [24.2, 1.5, 3.5, 19, 1.15, -1.2, 60]}, kitchen: {lens: [22.6, 1.5, 6.9, 19, 1.15, 3.3, 58]},
    kiosk: {lens: [45, 1.55, -28.6, 40, 1.45, -30.2, 55], ...GOLD}, corner: {lens: [38.4, 1.6, -8, 46, 1.8, -26, 55], ...GOLD},
    street: {lens: [30, 1.6, 8, 30, 2, -20, 55], ...GOLD}, pitch: {lens: [-9, 1.6, 101, 0, 1.4, 82, 58], ...GOLD},
    school: {lens: [0.9, 1.6, 82, 0.9, 2.6, 64, 58], ...MORNING}, station: {lens: [35, 1.6, -1255, 29, 2.4, -1274, 58], ...GOLD},
    ground: {lens: [2.5, 4.4, -1637, -6, 0.6, -1690, 62], ...GOLD}, 'ground-new': {lens: [4, 4.4, -1636, -34, 1.6, -1688, 60], ...GOLD, age: 45},
    class: {lens: [-1.5, 1.65, 53.7, -8.4, 1.2, 50.4, 62], ...MORNING}, cafe: {lens: [212.45, 1.6, -399.45, 207.3, 1.05, -395.3, 64], ...GOLD}, workshop: {lens: [12.45, 1.6, -716.65, 6.3, 1.05, -711.5, 64], ...GOLD},
    office: {lens: [-52.9, 1.6, -1598.6, -56.6, 1.05, -1595, 66], ...GOLD, age: 30}, adult: {lens: [206.15, 1.6, -60.85, 202, 1.05, -56.7, 64], ...GOLD, age: 30}, shop: {lens: [-13.4, 2.6, -1295.6, -18.6, 1, -1285.6, 60], ...GOLD, age: 30}, hall: {lens: [33.4, 4.4, 245.2, 26.9, 1.8, 221.7, 60], ...GOLD},
  },
  panathinaikos: {
    living: {lens: [-9.6, 1.5, -21, -14.8, 1.15, -25.6, 60]}, kitchen: {lens: [-11.1, 1.5, -17.6, -14.7, 1.15, -21.2, 58]},
    kiosk: {lens: [26, 1.55, 1.5, 20.9, 1.45, -3, 55], ...GOLD}, corner: {lens: [16, 1.6, 8, 20, 1.8, -12, 55], ...GOLD},
    street: {lens: [-4, 1.6, -14, -4, 2, -44, 55], ...GOLD}, pitch: {lens: [8, 1.6, 38, 15, 1.4, 20, 58], ...GOLD},
    school: {lens: [76.3, 1.6, -35.5, 76.3, 2.6, -46, 60], ...MORNING}, station: {lens: [-123, 1.6, -228, -130, 2, -238, 58], ...GOLD},
    ground: {lens: [2.5, 4.4, -531, -6, 0.6, -584, 62], ...GOLD},
    class: {lens: [75.2, 1.65, -57.4, 68.3, 1.2, -60.7, 62], ...MORNING}, cafe: {lens: [-49.05, 1.6, -208.55, -54.2, 1.05, -204.4, 64], ...GOLD}, workshop: {lens: [-11.05, 1.6, -52.05, -17.2, 1.05, -46.9, 64], ...GOLD},
    office: {lens: [-16.3, 1.6, -501.2, -20, 1.05, -497.6, 66], ...GOLD, age: 30}, adult: {lens: [-51.25, 1.6, -17.55, -55.4, 1.05, -13.4, 64], ...GOLD, age: 30}, shop: {lens: [-27.6, 2.6, -501.6, -32.8, 1, -491.6, 60], ...GOLD, age: 30}, hall: {lens: [-111.4, 1.7, -566, -123, 1.1, -578, 62], ...GOLD},
  },
}
