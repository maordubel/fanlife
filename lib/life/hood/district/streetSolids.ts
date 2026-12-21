/**
 * The street furniture a body cannot walk through (owner, 19.12.2026: "no walking through things"; 21.12.2026: "objects
 * in the wrong place and you can walk through them"). look/district.ts lays each of these batches and hands their
 * footprints, at body height, to footprints.addSolids; everything else stands above his head, lies flat, or is a gate or
 * barrier he passes. Street trees are not here: their trunks are streetTrees.ts' and level.ts makes them solid.
 */
export const STREET_SOLIDS: ReadonlySet<string> = new Set([
  'district-palm', 'district-globe-lamp', 'district-sea-wall', 'district-bench', 'district-tree', 'district-ground-pillars',
  'district-ground-pillar-feet', 'district-ground-masts', 'district-kiosk', 'district-poster-pillar', 'district-trolley-poles', 'district-bicycles',
  'district-rental-scooters', 'district-promenade-totem', 'district-crates', 'district-parked', 'district-bin', 'district-scooter',
  // a shop's planter and stool at its door, the electricity cabinet against the wall, the café's table between its chairs
  'district-planter', 'district-stool', 'district-cabinet', 'district-cafe-table', 'district-kiosk-stools',
])
