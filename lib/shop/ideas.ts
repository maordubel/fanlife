/**
 * THE DESIGN STUDIO'S IDEAS (owner, 7–8.12.2026: "a unique full print for every club, like the Bloomfield jacket — interesting,
 * sellable, fashionable"; "a board that helps design and suggests designs"). Each idea is the Bloomfield recipe — a vintage
 * collage of the club's own ground, streets and people, in its colours only — written out as the prompt the owner pastes into
 * Google Flow. No crests, no names, no letters on the print (marketplaces refuse club marks), and every palette keeps the club's
 * rival lock: no red near Panathinaikos or Maccabi Haifa, no green near Olympiacos, no yellow near Hapoel Tel Aviv.
 * Pure: the studio ranks them by what each club still lacks.
 */
export type Idea={id:string;subject:string;name:string;story:string;palette:string;scene:string;products:string[]}

const I=(subject:string,id:string,name:string,story:string,palette:string,scene:string,products=['bomber','hoodie','sweatshirt','tee','bucket','tote','pillow']):Idea=>({id:`${subject}:${id}`,subject,name,story,palette,scene,products})

export const IDEAS:Idea[]=[
 I('fanlife','terraces','Terraces of the World','Every ground in the universe on one jacket.','sepia and cream with ink black and one vermilion accent','a collage of old standing terraces from many cities — Athens, Glasgow, Hamburg, Tel Aviv, Mostar — floodlights, torn match tickets, fathers lifting sons onto the fence'),
 I('fanlife','father-son','Passed Down','The club passing from father to son.','warm sepia, cream and faded denim blue','fathers and sons on old terraces across the decades: a boy on shoulders in the 1960s, the same seat in the 1990s, scarves handed down, worn season-ticket books'),
 I('hapoel-tel-aviv','bloomfield-nights','Bloomfield Nights','The sequel to the Old Bloomfield jacket: the same ground under the lights.','deep red, black and white only — no yellow','the old Bloomfield ground in Jaffa at night in the 1970s: floodlight pylons, red smoke over the eastern stand, workers in red shirts, the sea and the Jaffa clock tower beyond'),
 I('hapoel-tel-aviv','may-day','First of May','The workers’ club and its street.','red and white with ink black — no yellow','a 1950s May Day march through Tel Aviv streets with red flags, Bauhaus balconies, workers in caps, a football ground packed behind them'),
 I('panathinaikos','leoforos','Leoforos ’78','The old ground on the avenue, the greens of Ambelokipi.','deep green and white only — no red','the old Leoforos Alexandras ground in the 1970s: the gate thirteen terrace packed, green flares, apartment balconies over the stands, the avenue traffic, Lycabettus hill behind'),
 I('panathinaikos','clover','Three Leaves','The clover in the city of marble.','emerald green, white and marble grey — no red','green clover leaves scattered over a collage of Athens: marble columns, old trams, green smoke over a crowded concrete terrace, a 1971 European night under floodlights'),
 I('olympiacos','neo-faliro','Neo Faliro ’75','The port, the ground by the sea and the red of Piraeus.','deep red and white only — no green','the old Karaiskakis ground in Neo Faliro in the 1970s: red flares, dockers and sailors on the terraces, the Piraeus harbour, ferries and cranes, the sea behind the stand'),
 I('olympiacos','piraeus','Piraeus Lights','The harbour city at night, all in red.','red, black and white only — no green','the port of Piraeus at night: ferries lit up, fishermen’s boats, tavernas on the quay, a red-lit terrace packed under floodlights, the old ground by the sea'),
 I('aek-athens','nea-filadelfeia','Nea Filadelfeia','The refugees’ ground in the suburb of pines.','golden yellow and black only','the old Nea Filadelfeia ground in the 1970s: supporters on the roofs of small houses, black and yellow striped flags, a Byzantine church dome, pine trees, old trams'),
 I('aek-athens','double-eagle','Constantinople to Athens','The journey the club was born of.','golden yellow, black and old sepia','a ferry crossing in the 1920s with refugee families and suitcases dissolving into a 1970s terrace in Athens packed with yellow and black'),
 I('celtic','the-jungle','The Jungle','The old covered terrace in the rain.','emerald green and white only, cold grey sepia','a 1970s Glasgow ground on a rainy night: the long covered terrace with a corrugated roof, flat caps and hooped scarves held high, floodlights in the drizzle, red-brick tenements behind'),
 I('celtic','lisbon','Lisbon ’67','The night the European Cup came north.','emerald green, white and warm Lisbon gold','supporters in 1967 travelling by coach and plane, a sunlit Lisbon stadium, a pitch invasion of men in shirtsleeves, tenement streets of Glasgow welcoming them home'),
 I('st-pauli','millerntor','Millerntor Nights','The harbour club, punks and dockers.','chocolate brown and white with a little neon','a 1980s harbour-district ground in Hamburg: a wooden terrace of punks, dockers and students, brown and white flags, harbour cranes, wet cobblestones, neon signs of the night street'),
 I('st-pauli','harbour','Hafen','The river, the cranes and the terrace.','brown, white and river grey','container cranes over the Elbe at dawn, squatted houses with banners, a small ground packed beside the bunker tower, skull-and-bones flags (no letters)'),
 I('zrinjski-mostar','white-hill','Under the White Hill','Mostar’s ground under the limestone hill.','deep red and white only','a 1970s ground in Mostar under a white limestone hill: small stone stands, red and white flags and red smoke, the old arch bridge over the emerald river, stone rooftops'),
 I('maccabi-haifa','green-mountain','Under the Green Mountain','Kiryat Eliezer at the foot of Carmel.','deep green and white only — no red','a 1970s ground in a port city at the foot of a green mountain: a horseshoe of concrete terraces, green and white flags and smoke, terraced gardens on the slope, the bay and port cranes below'),
 I('maccabi-haifa','port','Bay of Haifa','The port, the mountain and the green.','green, white and sea blue — no red','the Haifa bay at sunset with ships and cranes, the gardens climbing Mount Carmel, green flags on a terrace, old buses to the ground'),
 I('hapoel-petah-tikva','orange-groves','Orange Groves','The pioneer town’s ground among the orchards.','royal blue, white and faded orange — no flags','an old 1960s town ground among orange groves: a wooden stand and dirt terraces, supporters in white shirts, citrus orchards and water towers, eucalyptus trees, red-tiled roofs'),
 I('raja-casablanca','derb-sultan','Derb Sultan','The people’s club of Casablanca.','deep green and white only','the old Derb Sultan quarter of Casablanca: green smoke over a packed stadium, tiled doorways, rooftops with satellite dishes, the Atlantic and the Hassan II minaret beyond'),
 I('wydad-casablanca','red-castle','Red Castle','The red of Casablanca.','deep red and white only','a packed stadium in Casablanca at night under red flares, white medina walls, palm trees and the ocean road, old photographs of supporters'),
 I('al-ahly','nile-nights','Nile Nights','Cairo, the river and the red.','deep red, white and desert gold','Cairo at night: red flares over a huge stadium, felucca boats on the Nile, the minarets of old Cairo, crowds on the bridges'),
 I('atalanta','citta-alta','Città Alta','The old ground under the upper town.','deep blue and black only','Bergamo’s walled upper town on its hill above the old ground, blue and black flags on the curva, Venetian walls, funicular, Alpine foothills'),
 I('fenerbahce','kadikoy','Kadıköy','The Asian shore’s ground by the ferry.','canary yellow and navy blue only','ferries crossing the Bosphorus to Kadıköy, the old stadium packed with yellow and navy, seagulls, street simit sellers, the Haydarpaşa station'),
 I('partizan-belgrade','grobari','Black and White Belgrade','The grave-diggers’ terrace.','black and white only','a 1970s Belgrade ground: the south terrace packed in black and white, flares, socialist apartment blocks, the confluence of the rivers below the fortress'),
]

/** the prompt for Google Flow (Nano Banana): portrait, full bleed, the Bloomfield collage recipe, no marks */
export function promptOf(i:Idea,product='all-over-print bomber jacket'):string{
 return `Full-bleed textile artwork for an ${product}, portrait. A vintage photographic collage of ${i.scene}. Layered torn-paper pieces of aged photographs, warm sepia and cream paper with ${i.palette} as the only strong colours, halftone dots, film grain, scratches, fold marks, edge to edge with no border. No text, no letters, no numbers, no logos, no crests, no badges.`
}

/** ideas ranked by need: clubs with no full-print design first, then the fewest designs; a design already made is not offered again */
export function rankIdeas(have:{subject:string;designs:string[]}[],limit=8):Idea[]{
 const made=new Set(have.flatMap(h=>h.designs.map(d=>d.toLowerCase()))),count=new Map(have.map(h=>[h.subject,h.designs.length]))
 return IDEAS.filter(i=>!made.has(i.name.toLowerCase())).map((i,k)=>({i,k,n:count.get(i.subject)??0})).sort((a,b)=>a.n-b.n||a.k-b.k).map(x=>x.i).slice(0,limit)
}
