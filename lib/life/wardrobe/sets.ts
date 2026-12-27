/**
 * LIFE · the wardrobe's index: every set there is. One line is one whole person; add a line and the street has it.
 *   named     our own people, each his own clothes at his own ages (nobody else ever wears them)
 *   terrace   the active end: the drummer, the banner crew, the old leaders
 *   matchday  the ordinary supporter on the way to the ground
 *   street    the town going about its day, by the decade
 * Colours are the club's by name, so every club's people wear their own. No yellow anywhere (rule yellow-hapoel-only).
 * The archive's own shirts are asked for by `jersey`: they are the real shirts of those seasons (lib/kit/worn).
 */
import type {Bottom, Hues, Piece, Top, TopCut, WearSet, Wearer} from './types'

const T = (cut: TopCut, a: Hues, b?: Hues, c?: Hues, sleeves?: 'short' | 'long'): Top => ({cut, a, b, c, sleeves})
const B = (cut: Bottom['cut'], a: Hues, b?: Hues): Bottom => ({cut, a, b})
/** a basketball vest over a tee, its number on the chest and the back (4 to 15, the numbers a team wore) */
const VEST = (no: number): Top => ({cut: 'singlet', a: 'club', b: 'club2', c: '#f0ece4', sleeves: 'short', no})
const KIT: Top = {cut: 'jersey', kit: 'season'}, RECENT: Top = {cut: 'jersey', kit: 'recent'}, OLD: Top = {cut: 'jersey', kit: 'old'}
const JEAN = ['#4b6382', '#38506e', '#60789a'] as const, FADED = ['#7f95ad', '#8fa3b8'] as const, DARK = ['#24272e', '#2f323a', '#1f2530'] as const
const CREAM = '#ece4d4', WHITE = '#f0ece4', BLACK = '#222327', NAVY = '#1b2a4a', KHAKI = '#a88d6e', SAND = '#c9b298', OLIVE = '#59603f', GREY = '#8b8d92', BROWN = '#5c4635'
const RUN = ['#e8e4dc', '#c9c9c6', '#3a3c44'] as const, CANVAS = '#7b2d2f', LEATHER = '#3f2f26'
const MEN: readonly Wearer[] = ['man', 'teen'], ALL_MEN: readonly Wearer[] = ['man', 'teen', 'elder'], ADULTS: readonly Wearer[] = ['man', 'woman', 'teen']

type Rest = Partial<Pick<WearSet, 'years' | 'when' | 'weight' | 'shoes' | 'idle' | 'ages' | 'not' | 'keeps' | 'make'>>
const named = (id: string, who: string, fits: readonly Wearer[], top: Top, bottom: Bottom, pieces: readonly Piece[], mark: string, o: Rest = {}): WearSet => ({id, group: 'named', who: [who], fits, years: [1950, null], top, bottom, pieces, mark, ...o})
const set = (group: WearSet['group']) => (id: string, fits: readonly Wearer[], years: WearSet['years'], top: Top, bottom: Bottom, pieces: readonly Piece[], mark: string, o: Rest = {}): WearSet => ({id, group, fits, years, top, bottom, pieces, mark, ...o})
const terrace = set('terrace'), match = set('matchday'), street = set('street')

export const SETS: readonly WearSet[] = [
  /* ---- our own people ---- */
  // Ofir: the club on him before anybody is awake; the striped shirt as a boy, the season's own later, the track top on the road
  named('ofir-classic', 'mate', ['boy'], T('stripes', 'club', 'club2'), B('jean-shorts', '#3f5878'), [['sling-bag', '#6b5138', '#8a6a48'], ['wristband', 'club', 'club2']], 'striped cotton shirt, denim shorts, the messenger bag', {ages: [0, 12], shoes: CANVAS}),
  named('ofir-legacy', 'mate', ['teen', 'boy'], KIT, B('jeans', '#6d86a6'), [['waist-jacket', 'club', 'club2'], ['wristband', 'club', 'club2']], 'the season’s shirt, the track top tied at his waist', {ages: [13, 19], when: 'match', shoes: WHITE}),
  named('ofir-street', 'mate', ['teen', 'boy'], T('track', 'club', 'club2'), B('joggers', '#262a33', 'club2'), [['beanie', 'club', 'club2']], 'the track jacket with the white yoke, joggers, the beanie with the badge', {ages: [13, 25], when: 'day', shoes: '#cfccc5'}),
  named('ofir-away', 'mate', MEN, T('track', 'club', 'club2'), B('jeans', '#38506e'), [['beanie', NAVY, 'club'], ['scarf-loose', 'club', 'club2']], 'away days: the track jacket, the scarf, the navy beanie', {ages: [20, 99], when: 'match', shoes: '#cfccc5'}),
  named('ofir-grown', 'mate', ['man'], T('denim', '#435a78', 'club', CREAM), B('trousers', '#2c313b'), [['wristband', 'club', 'club2']], 'the denim jacket he never gave back', {ages: [26, 99], when: 'day', shoes: LEATHER}),
  // Amit: he reads, and still ends up holding the banner
  named('amit-boy', 'amit', ['boy'], T('check', '#3d5273', WHITE), B('shorts', '#8c755a'), [['newspaper', '#dcd6c8'], ['wristband', 'club', 'club2']], 'the checked shirt, the paper folded at the small print', {ages: [0, 12], shoes: LEATHER}),
  named('amit-youth', 'amit', ['teen', 'boy', 'man'], T('faded', '#35363b', 'club'), B('cargo-shorts', '#9a8063'), [['waist-jacket', 'club', 'club2'], ['headband', 'club', 'club2'], ['wristband', 'club', 'club2']], 'faded black print, the windbreaker round his waist, cargo shorts', {ages: [13, 25], shoes: '#77706a'}),
  named('amit-grown', 'amit', ['man'], T('blazer', '#4a4f5a', '#d8dde0'), B('jeans', '#2f4260'), [['sling-bag', '#5b4433', '#7b5d44'], ['newspaper', '#dcd6c8']], 'the soft jacket, the bag full of paper', {ages: [26, 99], shoes: LEATHER}),
  named('efi-boy', 'efi', ['boy', 'teen'], T('hoodie', '#2f5a5d', '#24484b'), B('shorts', '#26282e', '#8b8d92'), [['keys', '#b9bcc2']], 'the teal hoodie, the hall keys already on him', {ages: [0, 19]}),
  named('efi-man', 'efi', ['man'], T('bomber', '#26272c', 'club', '#3a3b41'), B('cargo', '#33363d'), [['keys', '#b9bcc2'], ['lanyard', 'club', WHITE]], 'the black bomber, the bunch of hall keys', {ages: [20, 99], shoes: BLACK}),
  named('keren-girl', 'keren', ['girl'], T('hoops', '#6f5a86', CREAM), B('skirt', '#38506e'), [['ribbon', 'club']], 'hooped top, the ribbon in her hair', {ages: [0, 12], shoes: WHITE}),
  named('keren-grown', 'keren', ['woman', 'teen'], T('denim', '#5d7896', 'club', CREAM), B('trousers', '#26272d'), [['tote', CREAM, 'club']], 'the denim jacket with patches, the notebook in her bag', {ages: [13, 99], shoes: BLACK}),
  // the people a scene brings, by their job there: the gate, the men with the torches, the kickabout, a film's child, the man behind
  named('gate-coat', 'steward', ['man'], T('blazer', '#1f2430', '#d7dbe0', '#23262e'), B('trousers', '#23262e'), ['flat-cap', ['wristband', WHITE, 'club']], 'the gateman’s dark coat and cap, the band on his arm', {years: [1950, 1988], shoes: BLACK}),
  named('gate-bib', 'steward', ['man'], T('bib', '#1d222b', '#e4571f', '#d9dde0', 'long'), B('cargo', '#1d222b'), [['lanyard', '#23262e', WHITE]], 'the orange bib over the dark top, the pass at his neck', {years: [1989, null], shoes: BLACK}),
  named('torch-long', 'guard:0', ['man'], T('windbreaker', '#2b2f38', '#23272f'), B('trousers', '#1d222b'), [['keys', '#b9bcc2']], 'the long dark coat, the keys', {shoes: BLACK}),
  named('torch-knit', 'guard:1', ['man', 'elder'], T('cardigan', '#4a4038', '#b9b0a2'), B('trousers', '#2a2c33'), ['flat-cap'], 'the brown cardigan and the cap of a man at work', {shoes: LEATHER}),
  named('torch-bomber', 'guard:2', ['man'], T('bomber', '#2c3633', '#23292a', '#3a4441'), B('cargo', '#23262e'), [], 'the dark bomber', {shoes: BLACK}),
  named('pitch-training', 'man:0', ['man'], T('training', 'club', 'club2'), B('joggers', '#262a33', 'club2'), [], 'the club’s training top', {shoes: WHITE}),
  named('pitch-hoops', 'man:1', ['man'], T('hoops', 'club', 'club2'), B('jeans', '#4b6382'), [], 'the hooped top in the club’s colours', {shoes: CANVAS}),
  named('pitch-tee', 'man:2', ['man'], T('tee', 'club', 'club2'), B('cargo-shorts', '#6f665a'), [['wristband', 'club2', 'club']], 'a plain tee in the club’s colour', {shoes: WHITE}),
  named('pitch-white', 'man:3', ['man'], T('tee', '#e3e1da', '#c9c6bd'), B('joggers', '#3b414c', '#c9c6bd'), [], 'white tee, grey joggers: nobody’s colours', {shoes: '#cfccc5'}),
  named('pitch-check', 'man:4', ['man'], T('check', '#dedbd2', '#59606c'), B('jeans', '#3e4c6a'), [], 'the grey check, nobody’s colours', {shoes: LEATHER}),
  named('film-kid', 'kid', ['boy'], T('stripes', 'club', 'club2'), B('shorts', '#2f3440'), [], 'the striped shirt, his first scarf', {shoes: CANVAS}),
  named('film-behind', 'x-man', ['man'], T('polo', 'club', 'club2'), B('jeans', '#41527a'), [['wristband', 'club2', 'club']], 'the polo in the club’s colour, on his feet all night', {shoes: LEATHER}),
  named('film-old', 'x-old', ['elder'], T('vest', '#7d6a55', CREAM), B('trousers', '#4a4640'), [], 'the knitted vest, a set at his ear', {shoes: LEATHER}),
  // Dad: the denim of the childhood stays his look; from the nineties he dresses for his years
  // (THE WORKER's own father keeps the denim he was drawn in while the boy is small: hood/cast.ts)
  named('dad-denim', 'dad', ['man'], T('denim', '#5d7896', CREAM, '#7a5a48'), B('trousers', '#4c4135'), [['newspaper', '#dcd6c8']], 'the denim jacket over the open shirt, the sports pages', {ages: [18, 41], not: 'hapoel-tel-aviv', shoes: BROWN}),
  named('dad-track', 'dad', ['man'], T('track', 'club', 'club2'), B('jeans', '#4b6382'), [['newspaper', '#dcd6c8']], 'the club track jacket over the open shirt, the paper', {ages: [42, 48], shoes: '#cfccc5'}),
  named('dad-check', 'dad', ['man', 'elder'], T('check', '#efe6d6', '#7a5a48'), B('trousers', '#3a3f48'), [['newspaper', '#dcd6c8']], 'the checked shirt and slacks, the paper', {ages: [49, 60], shoes: LEATHER}),
  named('dad-jacket', 'dad', ['man', 'elder'], T('blazer', '#26282e', '#efe6d6'), B('trousers', '#3a3f48'), [['scarf-loose', 'club', 'club2']], 'the dark jacket, the scarf from the drawer', {ages: [61, 120], shoes: LEATHER}),
  // the kiosk: the shirt that was once khaki, and the apron over everything
  named('kiosk-apron', 'kiosk', ['man', 'elder'], T('shirt', '#b8a38a', '#a38d74'), B('trousers', '#8b7863'), [['apron', '#4a4540', '#5b554e']], 'short khaki shirt, linen trousers, the grey apron', {shoes: LEATHER, keeps: ['apron']}),
  named('barry-steps', 'barry', ['elder', 'man'], T('open', '#e2d8c6', 'club'), B('jeans', '#3a3d44'), ['flat-cap', ['radio', '#6b3f30', '#c9c2b2']], 'the cream shirt open over the club’s colour, dark jeans, the little radio', {shoes: WHITE}),
  named('barry-steps', 'elder', ['elder', 'man'], T('vest', 'deep', CREAM), B('trousers', '#6a6154'), ['flat-cap', ['radio', '#6b3f30', '#c9c2b2']], 'the knitted vest, the flat cap, the little radio', {shoes: LEATHER}),
  named('ilan-landing', 'neighbour', ['elder'], T('cardigan', '#6d665b', '#d8d2c4'), B('trousers', '#4d4a45'), [], 'the grey cardigan, buttoned one wrong', {shoes: BROWN}),
  named('yonatan-other', 'yonatan', ['teen', 'boy'], T('hoodie', '#3c5d57', '#2f4a45'), B('jeans', '#3a4a63'), [['headphones', '#2a2b30', '#8b8d92']], 'headphones round his neck, the other side’s ease', {shoes: WHITE}),
  named('teacher', 'teacher', ['woman'], T('vest', '#3d3e44', '#7d5634', undefined, 'long'), B('skirt', '#3a3b41'), [['books', '#7d5b46', '#4f6472']], 'the charcoal waistcoat over an ochre blouse, the marking under her arm', {shoes: BLACK}),
  named('usher', 'usher', ['elder', 'man'], T('blazer', NAVY, '#d7dbe0'), B('trousers', '#4a4d55'), ['flat-cap', ['wristband', 'club', 'club2']], 'the navy work jacket, the club’s armband', {shoes: BLACK}),
  named('vendor', 'vendor', ['man'], T('shirt', WHITE, '#d9d4c8'), B('trousers', '#e4dfd3'), [['apron', '#f1ede5', '#d8d2c6'], ['tray', '#8a6a48', 'club']], 'the long white apron, the tray at his side', {shoes: WHITE}),
  named('yosef-capo', 'yosef', ['man'], T('tee', '#1f2024', 'club'), B('jeans', '#24272c'), [ ], 'black, the chain, the megaphone', {shoes: BLACK}),
  named('liron-radio', 'liron', ['man'], T('shirt', WHITE, '#dcd8ce', undefined, 'long'), B('jeans', '#41527a'), [['radio', '#3b3d44', '#c9c2b2']], 'the open white shirt, a set he is listening to', {shoes: LEATHER}),
  named('aliza-tickets', 'crowd-aliza', ['woman'], T('cardigan', '#7c7d80', '#7a3a46'), B('skirt', '#2d2e33'), [['belt-pouch', '#4a3a30', '#6b5444']], 'the grey cardigan, the pouch of stubs', {shoes: BLACK}),
  named('melamed-drum', 'melamed', ['man'], T('faded', '#d8cfb8', '#8a4a32'), B('trousers', '#5a4a38'), [['drum', 'club', 'club2'], ['wraps', CREAM]], 'the loose linen, the drum on its harness', {idle: ['drum'], shoes: LEATHER}),
  named('shachor', 'shachor', ['man'], T('open', 'club', '#202126'), B('joggers', '#24252b', 'club2'), [['keys', '#c8ccd2'], ['scarf-loose', 'club', 'club2']], 'the club’s track jacket open over black, the keys on one finger', {shoes: WHITE}),
  named('omer-records', 'omer-hermesh', ['man'], T('faded', 'club', WHITE), B('jeans', '#3f5174'), [['tote', '#2a2b30', 'club2']], 'the washed red print, records in the bag', {shoes: '#cfccc5'}),
  named('organiser', 'organiser', ['man'], T('yoke', 'club', '#efece6', '#1f2a44'), B('joggers', 'club', '#efece6'), [['collar', 'club', '#efece6'], ['chain', '#b98d4e'], ['folders', '#8a6a48', WHITE]], 'the full zipped tracksuit, its white shoulders, the chain, the clipboard', {shoes: WHITE, keeps: ['collar', 'chain']}),
  named('soko-camera', 'soko', ['teen', 'man'], T('vest', '#6f5d48', '#7b5a48'), B('jeans', '#3e4c6a'), [['camera', '#26272b', '#8b8d92']], 'the pocketed vest, the camera on its strap', {shoes: '#77706a'}),
  named('freddy-suit', 'freddy', ['man'], T('blazer', '#2a2b31', '#e8e4dc', '#4a2a30'), B('trousers', '#2a2b31'), [], 'the dark suit, the loose tie', {shoes: BLACK}),
  named('dudu-sings', 'crowd-dudu', ['man'], RECENT, B('jeans', '#3b3d44'), [['scarf-loose', 'club', 'club2'], ['wristband', 'club2', 'club']], 'last year’s shirt, the scarf, singing', {shoes: WHITE}),
  named('limor-sells', 'crowd-limor', ['woman'], T('tee', '#222227', 'club'), B('jeans', '#3c4a66'), [['belt-pouch', '#2f3036', 'club']], 'black, the money pouch', {shoes: WHITE}),
  named('yaron-service', 'yaron', ['teen', 'man'], T('shirt', '#59603f', '#464c32', undefined, 'long'), B('cargo', '#535a3a'), [['sling-bag', '#4f5539', '#3d422c']], 'the service uniform, the bag for the weekend', {shoes: BLACK}),
  named('asaf-black', 'asaf', ['man'], T('track', '#1f2024', '#3a3b41'), B('joggers', '#25262b', '#3a3b41'), [['chest-pouch', '#2f3036', '#8b8d92']], 'the black track jacket, the pouch across it', {shoes: BLACK}),
  named('uli-driver', 'uli', ['man'], T('denim', '#3b536d', CREAM), B('trousers', '#4a4e58'), [['keys', '#c8ccd2']], 'the denim jacket, the van keys', {shoes: BLACK}),
  named('melanie', 'melanie', ['woman'], T('biker', '#211f22', '#121113'), B('jeans', '#41597a'), [['camera', '#292931', '#b9b6ab']], 'the leather jacket open over black, slim jeans, brown boots, her own plans', {shoes: '#4a2e1e', make: 'ankle'}),
  named('dor-leaflet', 'dor', ['teen', 'man'], T('windbreaker', '#5d4a34', '#4a3b2b', '#8a755e'), B('jeans', '#3b4658'), [['programmes', CREAM, 'club']], 'the old canvas jacket, the first leaflets', {shoes: '#77706a'}),
  named('erez-roller', 'crowd-erez', ['man'], T('tee', '#8f9296', '#b9bcbf'), B('jeans', '#50647e'), [['tool-belt', '#5c4635', '#b9bcc2'], ['roller', '#c8ccd2', 'club'], ['cap', '#4b4d52', '#8f9296']], 'the painter’s belt and cap, the roller', {shoes: BROWN, keeps: ['tool-belt', 'cap']}),
  named('inbal-volunteer', 'crowd-inbal', ['woman'], T('gilet', 'club', WHITE, '#a9acb0'), B('shorts', '#26272b', WHITE), [['lanyard', 'club', WHITE], ['belt-pouch', '#2f3036', '#8b8d92']], 'the volunteer’s vest, the cash pouch', {shoes: WHITE, keeps: ['belt-pouch']}),
  named('lior-hoodie', 'crowd-lior', ['teen', 'man'], T('hoodie', '#35363c', '#2a2b31'), B('cargo', '#292a2f'), [['chest-pouch', '#24252a', '#3a3b41']], 'the charcoal hoodie, a pouch for two phones', {shoes: BLACK, keeps: ['chest-pouch']}),
  named('shani-camera', 'crowd-shani', ['woman'], T('gilet', '#a28570', '#222327'), B('cargo', '#4f5c4b'), [['camera', '#26272b', 'club']], 'the vest with pockets, the camera strap', {shoes: BROWN}),
  named('noam-songs', 'crowd-noam', ['teen', 'man'], T('hoops', CREAM, 'club'), B('jeans', '#7f95ad'), [['sling-bag', 'deep', 'club']], 'the hooped tee, the bag with the notebook of songs', {shoes: WHITE, keeps: ['sling-bag']}),
  named('maya-supplies', 'crowd-maya', ['woman'], T('floral', '#8a5a3c', '#e2cfb4', '#c98a6a'), B('trousers', '#34353c'), [['tote', CREAM, 'club'], ['wristband', 'club', 'club2']], 'the printed blouse, the bag of supplies', {shoes: BROWN}),
  named('metuki', 'metuki', ['elder', 'man'], T('shirt', WHITE, '#dcd8ce'), B('trousers', '#3d3e44'), [['folders', '#7b5d44', WHITE]], 'the white shirt, the list', {shoes: BLACK}),
  named('roma-travel', 'roma', ['man'], T('bomber', '#5e2630', '#4a1d26', '#7a3a46'), B('jeans', '#2e3038'), [['travel-bag', '#3b3d44', 'club']], 'the burgundy jacket, the bag that is always packed', {shoes: BLACK}),
  named('lina', 'lina', ['woman'], T('blazer', '#2f6a6a', WHITE), B('trousers', '#25272d'), [['lanyard', '#25272d', WHITE], ['folders', '#d8d4ca', '#8b8d92']], 'the teal jacket, the pass', {shoes: BLACK}),
  named('nico-other', 'nico', ['man'], T('windbreaker', '#565e40', '#474b32', '#848d6a'), B('jeans', '#3a3e47'), [['travel-bag', '#4a3a30', '#6b5444']], 'the olive jacket of a man who came by bus', {shoes: LEATHER}),
  named('tamar-books', 'tamar', ['woman'], T('hoops', '#e6dcc6', '#d8cbb0', undefined, 'long'), B('skirt', '#4a3e34'), [['books', '#4f6472', '#8a5a4a']], 'the cream knit, the books', {shoes: BROWN}),
  named('alex-coat', 'alex', ['man'], T('open', '#26324a', WHITE), B('jeans', '#5a7090'), [['keys', '#c8ccd2'], ['folders', '#26272b', '#8b8d92']], 'the navy cardigan over a white tee, the keys', {shoes: WHITE}),
  named('michal-office', 'michal', ['woman'], T('blazer', '#5b5751', CREAM), B('trousers', '#222327'), [['folders', '#26272b', '#8b8d92']], 'the grey jacket, the black folder', {shoes: BLACK}),
  named('adam', 'adam', ['man'], T('shirt', '#f0f1f3', '#d8dade', undefined, 'long'), B('trousers', '#222327'), [['lanyard', '#26272b', WHITE]], 'the pressed white shirt, wants it today', {shoes: BLACK, keeps: ['lanyard']}),
  named('azoulay-food', 'fan-azoulay', ['man'], T('track', '#28473d', '#436050', undefined, 'long'), B('trousers', '#4b4d55'), [['tote', '#d8cbb0', 'club'], ['scarf-loose', 'club', 'club2']], 'the green shirt, the bag of food', {shoes: '#77706a'}),
  named('erez-haifa', 'fan-erez-haifa', ['man'], T('windbreaker', '#4a5560', '#39424c', '#8b949e'), B('trousers', '#3a3d45'), [['cap', '#39424c', '#8b949e']], 'the grey windbreaker, the plain cap', {shoes: '#77706a'}),
  named('shlomi', 'shlomi-tattoo', ['man'], T('tee', '#26272b', '#26272b'), B('jean-shorts', '#38465c'), [['chain', '#c8ccd2'], ['wraps', '#26272b']], 'the black tee, the chain', {shoes: BLACK}),
  named('yevgeny-loud', 'yevgeny', ['man'], T('bomber', '#1f2024', '#303138', 'club'), B('jeans', '#24262c'), [['megaphone', '#e6e2da', 'club']], 'the black bomber, the megaphone', {shoes: BLACK}),
  named('neta-bass', 'neta-katamin', ['teen', 'man'], T('faded', '#2a2b30', '#8b8d92'), B('jeans', '#2e3240'), [['headphones', '#1f2024', 'club'], ['sling-bag', '#26272b', '#3b3d44']], 'the band shirt, the studio headphones', {shoes: BLACK}),
  named('gur-sticks', 'gur-katamin', ['man'], T('gilet', '#2a2c33', '#1c1c1f'), B('ripped', '#2b2c31'), [['wraps', '#26272b']], 'the black denim vest over a band tee, torn jeans', {shoes: BLACK}),
  named('veteran', 'veteran', ['elder', 'man'], T('shirt', '#cfc9b8', '#b9b29f'), B('trousers', '#5a5146'), [['neckerchief', 'club', 'club2']], 'short sleeves, the old club kerchief', {shoes: BROWN}),
  named('coach', 'coach', ['man'], T('track', '#1f2c4a', '#e4e6ea'), B('joggers', '#1f2c4a', '#e4e6ea'), [['whistle', '#c8ccd2', 'club']], 'the navy tracksuit, the whistle', {shoes: WHITE, keeps: ['whistle']}),
  // the players: the season's own shirt on a match day, the training ground's things on every other
  named('winger-match', 'pl-winger', MEN, KIT, B('shorts', 'club2', 'club'), [['wristband', 'club2', 'club']], 'the season’s shirt out of his shorts', {when: 'match', shoes: BLACK}),
  named('winger-day', 'pl-winger', ['teen', 'man', 'boy'], T('polo', 'club', 'club2'), B('shorts', '#1f2025', 'club2'), [['wristband', WHITE, 'club']], 'the training shirt, black shorts', {shoes: BLACK}),
  named('keeper-day', 'pl-keeper', MEN, T('training', '#1f2a44', 'club', undefined, 'long'), B('joggers', '#1f2025', 'club'), [['wraps', WHITE]], 'long sleeves of the club’s colour on navy, taped wrists', {shoes: BLACK}),
  named('stopper-old', 'pl-stopper', ['man'], T('track', 'deep', CREAM), B('joggers', '#222327', CREAM), [['chain', '#c8ccd2']], 'the track top of a team that is only a photo now', {shoes: BLACK}),
  named('guard-vest', 'bb-guard', MEN, VEST(7), B('shorts', 'club', 'club2'), [['wristband', WHITE, 'club']], 'the number seven vest over a white tee', {shoes: WHITE}),
  named('centre-vest', 'bb-centre', ['man'], VEST(15), B('shorts', 'club', 'club2'), [['headband', WHITE, 'club'], ['wristband', WHITE, 'club']], 'the number fifteen vest, the headband', {shoes: WHITE}),
  named('forward-vest', 'bb-forward', MEN, VEST(11), B('shorts', 'club', 'club2'), [['wristband', 'club', 'club2']], 'the number eleven vest, one band on the wrist', {shoes: WHITE}),
  named('shooter-vest', 'bb-shooter', ['woman', 'teen'], VEST(9), B('shorts', 'club', 'club2'), [['headband', 'club', 'club2']], 'the number nine vest, the band that holds her hair', {shoes: WHITE}),
  named('ilan-headset', 'ilan-broadcast', ['man'], T('open', '#33322f', '#5e4a50'), B('jeans', '#34343a'), [['headphones', '#26272b', '#8b8d92'], ['lanyard', '#c9c4ba', WHITE]], 'the broadcaster’s dark jacket, the headset round his neck', {shoes: '#77706a', keeps: ['headphones', 'lanyard']}),

  /* ---- the active terrace ---- */
  terrace('drummer', ['man', 'teen'], [1975, null], T('training', 'club', 'club2'), B('joggers', NAVY, 'club2'), [['headband', '#1f2024', 'club'], ['drum', 'club', 'club2'], ['wraps', WHITE]], 'the drum on its white harness, wrapped wrists', {weight: 0.45, idle: ['drum'], shoes: WHITE}),
  terrace('capo', ['man'], [1975, null], KIT, B('jeans', DARK), [['megaphone', '#e6e2da', 'club'], ['scarf-loose', 'club', 'club2']], 'back to the pitch, the megaphone', {weight: 0.45, shoes: WHITE}),
  terrace('classic-casual', ['man'], [1979, null], T('bomber', ['deep', '#5a2730', '#2a2f3b'], '#33181d', 'club2'), B('cargo', ['#4a4c3c', '#3b3d42']), [['beanie', '#2a2c33', 'club'], ['scarf-loose', 'club', 'club2']], 'rolled beanie, bomber, the scarf hanging loose', {weight: 1.2, shoes: RUN}),
  terrace('banner-crew', ['teen', 'man'], [1985, null], T('hoodie', 'club', 'deep', 'club2'), B('cargo-shorts', [KHAKI, '#8c755a']), [['mask', 'club', 'club2'], ['tool-belt', '#5c4635', '#c9b298']], 'the hoodie, the scarf over his face, tape and gloves at his belt', {weight: 0.8, shoes: ['#77706a', '#3a3c44']}),
  terrace('veteran-leader', ['elder', 'man'], [1985, null], T('windbreaker', 'club', 'deep', 'club2'), B('jeans', JEAN), [['cap', 'club', 'club2'], ['lanyard', '#26272b', WHITE]], 'the faded windbreaker, the cap with the pin, the pass', {weight: 0.7, shoes: LEATHER}),
  terrace('old-terrace', ['man', 'elder'], [1950, 1984], T('blazer', ['#4a4540', '#5b5348', '#39404c'], CREAM), B('trousers', ['#4c4135', '#3a3a3e']), ['flat-cap', ['scarf-loose', 'club', 'club2']], 'his work jacket, his cap, the knitted scarf', {weight: 2, shoes: LEATHER}),
  terrace('seventies-end', ['man', 'teen'], [1968, 1986], T('denim', ['#4b6382', '#5d7896'], 'club', 'club2'), B('jeans', ['#38506e', '#60789a']), [['neckerchief', 'club', 'club2'], ['wristband', 'club', 'club2']], 'double denim, scarves at the neck and the wrist', {weight: 1.6, shoes: BROWN}),

  /* ---- on the way to the ground ---- */
  match('season-shirt', [...ALL_MEN, 'boy', 'woman'], [1975, null], KIT, B('jeans', JEAN), [], 'the season’s shirt and jeans', {weight: 2.2, shoes: RUN}),
  match('shirt-and-shorts', ['boy', 'teen', 'man'], [1975, null], KIT, B('shorts', ['#26282e', NAVY, 'club2']), [['wristband', 'club', 'club2']], 'the shirt, shorts and white trainers', {weight: 1.2, shoes: RUN}),
  match('family-day', ['man', 'elder'], [1975, null], T('polo', ['club', 'deep'], 'club2'), B('trousers', [KHAKI, SAND]), [['scarf-loose', 'club', 'club2'], ['cushion', 'club', 'club2']], 'the red polo, the scarf, a cushion for the concrete', {shoes: BROWN}),
  match('retro-collector', MEN, [1990, null], OLD, B('jeans', FADED), [['waist-jacket', NAVY, 'club']], 'a shirt from another decade, washed soft, the jacket round his waist', {weight: 1.2, shoes: RUN}),
  match('recent-shirt', ADULTS, [1980, null], RECENT, B('jeans', JEAN), [['scarf-loose', 'club', 'club2']], 'last season’s shirt, still good', {weight: 1.2, shoes: RUN}),
  match('girl-denim', ['girl', 'woman', 'teen'], [1978, null], T('denim', ['#7f95ad', '#5d7896'], 'club', 'club2'), B('jean-shorts', '#7f95ad'), [['ribbon', 'club'], ['wristband', 'club', 'club2']], 'the denim jacket with patches, the ribbon', {shoes: WHITE}),
  match('girl-stripes', ['girl', 'woman'], [1950, null], T('stripes', 'club', 'club2'), B('jean-skirt', '#4b6382'), [['ribbon', 'club']], 'the striped top, the denim skirt', {shoes: WHITE}),
  match('volunteer', ['teen', 'man', 'woman'], [1990, null], T('bib', '#55585f', 'club', 'club2'), B('jeans', '#3b4658'), [['cap-back', 'club', 'club2'], ['chest-pouch', '#2f3036', 'club'], ['programmes', CREAM, 'club']], 'the club bib, the cap backwards, programmes to sell', {weight: 0.5, shoes: '#3a3c44'}),
  match('programme-seller', ['man', 'elder'], [1950, 1989], T('vest', ['#4a4540', NAVY], CREAM), B('trousers', '#3a3a3e'), [['sling-bag', '#6b5138', '#8a6a48'], ['programmes', CREAM, 'club']], 'the waistcoat, the satchel of programmes', {weight: 0.5, shoes: LEATHER}),
  match('elder-supporter', ['elder'], [1950, null], T('vest', ['deep', '#6b3238'], CREAM), B('trousers', [KHAKI, '#6f6a5e']), ['flat-cap', ['newspaper', '#dcd6c8'], ['radio', '#6b3f30', '#c9c2b2']], 'flat cap, knitted vest, the sports pages, the pocket radio', {weight: 2, shoes: LEATHER}),
  match('elder-woman', ['elderwoman'], [1950, null], T('cardigan', ['deep', '#6b3238'], CREAM), B('trousers', '#3a3c44'), [['scarf-loose', 'club', 'club2']], 'the cardigan in the club’s colour, the scarf she knitted', {weight: 2, shoes: BLACK}),
  match('elder-woman-coat', ['elderwoman'], [1950, null], T('blazer', ['#5b5348', '#4a4f6a', '#39404c'], CREAM), B('trousers', '#3a3c44'), [['scarf-loose', 'club', 'club2'], ['tote', '#8c755a', CREAM]], 'her good coat, the scarf, a bag with food for everybody', {weight: 1.4, shoes: BLACK}),
  match('elder-woman-vest', ['elderwoman'], [1950, null], T('vest', ['club', 'deep'], CREAM), B('trousers', '#4d4a45'), [['cushion', 'club', 'club2']], 'the knitted vest, a cushion for the concrete', {weight: 1.2, shoes: BROWN}),
  match('scarf-and-coat', ['man', 'woman', 'elder'], [1950, 1992], T('blazer', ['#5b5348', '#39404c', '#6a4b35'], CREAM), B('trousers', ['#4c4135', '#2b3346']), [['scarf-loose', 'club', 'club2']], 'straight from work, the scarf over the jacket', {weight: 1.4, shoes: LEATHER}),
  match('striped-boy', ['boy', 'girl'], [1950, null], T('stripes', 'club', 'club2'), B('jean-shorts', '#3f5878'), [['wristband', 'club', 'club2']], 'the striped shirt his grandmother bought', {weight: 1.4, shoes: CANVAS}),
  match('boy-scarf', ['boy'], [1950, null], T('track', 'club', 'club2'), B('jeans', JEAN), [['scarf', 'club', 'club2']], 'the track jacket, a scarf twice round', {shoes: RUN}),
  match('matchday-track', ['man', 'teen', 'woman'], [1976, null], T('track', ['club', NAVY], 'club2'), B('jeans', JEAN), [['cap', 'club', 'club2']], 'the club’s track jacket and cap', {weight: 1.1, shoes: RUN}),
  match('wool-supporter', ['man', 'teen'], [1950, 1978], T('vest', 'club', WHITE), B('trousers', ['#4c4135', '#3a3a3e']), [['scarf', 'club', 'club2']], 'the hand-knitted vest in the club’s colour', {weight: 2, shoes: LEATHER}),

  /* ---- the street, by its years ---- */
  street('elder-walk', ['elder'], [1950, null], T('vest', ['#626b45', '#5a4a3c', '#6b3238', '#4a5568'], [CREAM, '#cfd8de']), B('trousers', [KHAKI, '#6f6a5e', '#4c4a46']), ['flat-cap', ['newspaper', '#dcd6c8']], 'the vest over the shirt, the paper under his arm', {weight: 2, shoes: LEATHER}),
  street('elder-linen', ['elder'], [1950, null], T('shirt', [CREAM, '#cfd8de', '#d8cfb8'], '#c9c0ac'), B('trousers', [SAND, '#8b7863']), [['radio', '#6b3f30', '#c9c2b2']], 'light linen, the pocket radio', {weight: 1.4, shoes: LEATHER}),
  street('elder-cardigan', ['elder', 'elderwoman'], [1950, null], T('cardigan', ['#6d665b', '#5a4a5f', '#3f5a55', '#7a4a42'], [CREAM, '#cfd8de']), B('trousers', ['#4d4a45', '#3a3f48']), [], 'the cardigan of every evening', {weight: 1.4, shoes: BROWN}),
  street('elder-floral', ['elderwoman'], [1950, null], T('floral', ['#4a4f6a', '#6a3f4a', '#3f5a55'], [CREAM, '#d8c8c0'], '#a86a6a'), B('trousers', '#3a3c44'), [['tote', '#8c755a', CREAM]], 'the printed dress, the shopping', {weight: 1.4, shoes: BLACK}),
  street('office-sixties', ['man'], [1950, 1978], T('shirt', [WHITE, '#a9c1d6', '#e2d6bd'], '#c9c4b8'), B('trousers', ['#3a3a3e', '#4c4135', '#2b3346']), [], 'the white shirt with the sleeves up, flannel trousers', {weight: 1.6, shoes: LEATHER}),
  street('suit-sixties', ['man'], [1950, 1980], T('blazer', ['#6b6f76', '#6a4b35', '#2e3b55'], CREAM, '#7a2e3a'), B('trousers', ['#3a3a3e', '#4c4135']), ['flat-cap'], 'the one suit, the cap', {weight: 1.2, shoes: LEATHER}),
  street('dress-sixties', ['woman'], [1950, 1985], T('floral', ['#7fa6c4', '#a85a5a', '#5f7a5a', '#8a6a8c'], CREAM, ['#e2cfc4', '#7a2e3a']), B('skirt', [NAVY, '#6a4b35', '#566136']), [['tote', '#8c755a', '#5c4635']], 'the printed blouse and skirt, the net bag', {weight: 2, shoes: BROWN}),
  street('blouse-sixties', ['woman'], [1950, 1979], T('shirt', [CREAM, '#cfa8a0', '#a9c1d6'], '#c9c0ac'), B('skirt', ['#4a5d6e', '#6e2b2f', '#5a5146']), [], 'a plain blouse, a skirt below the knee', {weight: 1.4, shoes: BLACK}),
  street('youth-fifties', ['teen'], [1950, 1972], T('check', ['#5a6f86', '#7b4a3a', '#5f6a4a'], CREAM), B('trousers', ['#4c4135', '#3a3a3e', '#2b3346']), [], 'the checked shirt, trousers a size too big', {weight: 1.4, shoes: LEATHER}),
  street('youth-knit', ['teen'], [1950, 1976], T('vest', ['#626b45', '#5a4a5f', '#4a5568'], CREAM), B('trousers', ['#4c4135', '#4a4f5e']), [], 'the knitted vest over a white shirt', {weight: 1.2, shoes: BROWN}),
  street('mens-cardigan', ['man', 'woman'], [1950, 1982], T('cardigan', ['#6d665b', '#4a5568', '#5a4a3c', '#7a4a42'], [CREAM, '#cfd8de']), B('trousers', ['#3a3a3e', '#4c4135']), [], 'the buttoned cardigan', {weight: 1.2, shoes: BROWN}),
  street('worker', ['man'], [1950, 1995], T('shirt', ['#5a6f86', '#626b45', '#7c7063'], '#46586b'), B('trousers', ['#46586b', '#5a5146']), [['tool-belt', '#5c4635', '#b9bcc2']], 'the blue work shirt, tools at his belt', {weight: 0.7, shoes: LEATHER}),
  street('seventies-check', ['man', 'teen'], [1968, 1984], T('check', ['#9c5530', '#566136', '#4a5d6e'], CREAM), B('jeans', ['#5c4033', '#38506e', '#6b543a']), [], 'the big check, the cord trousers', {weight: 1.6, shoes: BROWN}),
  street('seventies-knit', ['man', 'woman', 'teen'], [1968, 1983], T('hoops', ['#7a4a2a', '#566136', '#7f3a38'], [CREAM, '#b98a68']), B('trousers', ['#5c4033', '#3a3532', '#2f3b55']), [], 'the striped knit in brown and cream', {weight: 1.4, shoes: BROWN}),
  street('eighties-denim', ADULTS, [1978, 1999], T('denim', ['#5d7896', '#4b6382', '#8fa3b8'], '#d8cfbd', '#9e3f2e'), B('jeans', ['#6b84a3', '#2c3446', '#c2b9a2']), [], 'stone-washed denim, a white tee under it', {weight: 1.5, shoes: RUN}),
  street('eighties-wind', ADULTS, [1980, 1998], T('windbreaker', ['#2c6f70', '#6d5a8a', '#4a6a8c'], ['#e9e4da', '#cf8c86'], ['#7a2e3a', '#35506e']), B('jeans', ['#6b84a3', '#4a4f5e']), [], 'the two-colour windbreaker', {weight: 1.3, shoes: RUN}),
  street('eighties-blouse', ['woman'], [1980, 1999], T('floral', ['#cdb79c', '#8f7a5e', '#a8646a', '#5f7a86'], [CREAM, '#e6d8c4'], ['#7a5a42', '#7a2e3a']), B('jean-skirt', ['#3f5878', '#5d7896']), [['tote', CREAM, '#8c755a']], 'the patterned blouse, the denim skirt, back from the market', {weight: 2, shoes: BROWN}),
  street('eighties-polo', ['man', 'elder'], [1978, null], T('polo', ['#e9e4da', '#35506e', '#7a2e3a', '#8c755a'], ['#35506e', CREAM]), B('trousers', [KHAKI, '#4a4f5e', '#2b2b2e']), [], 'a polo shirt and light trousers', {weight: 1.2, shoes: LEATHER}),
  street('nineties-flannel', ['man', 'teen'], [1988, 2004], T('check', ['#7b2d26', '#2f4f3a', '#3c4a66'], ['#1f1f23', CREAM], undefined, 'long'), B('jeans', ['#3d5878', '#6f7d8f']), [], 'the flannel shirt, the wide jeans', {weight: 1.6, shoes: BROWN}),
  street('nineties-hood', ['teen', 'man'], [1988, null], T('hoodie', ['#8a8f99', '#3c4a66', '#2f4f3a', '#6a3d5a'], '#55585f'), B('jeans', ['#3d5878', '#22252c']), [['cap-back', ['#2b2f3a', '#7b2d26'], '#8a8f99']], 'the hoodie, the cap backwards', {weight: 1.1, shoes: RUN}),
  street('nineties-cardigan', ['woman'], [1986, 2006], T('cardigan', ['#6a3d5a', '#2f4f3a', '#a69a86', '#3c4a66'], [CREAM, '#dcd6cc']), B('trousers', ['#22252c', '#857563']), [['tote', '#4a3a30', '#8b8d92']], 'the long cardigan', {weight: 1.3, shoes: BLACK}),
  street('messenger', ADULTS, [1994, null], T('tee', ['#5e7d9a', '#b0b6bd', '#6b705c', '#9a4b3a'], [CREAM, '#2b2b2e']), B('jeans', ['#5a7290', '#2a2d35']), [['sling-bag', ['#3b3d44', '#59603f'], '#8b8d92']], 'the tee, the bag across him', {weight: 1.3, shoes: RUN}),
  street('two-thousands', ['man', 'teen'], [1998, 2013], T('track', ['#2b2b2e', '#3e6e8e', '#6b705c'], ['#b0b6bd', CREAM]), B('jeans', ['#5a7290', '#7c8796']), [], 'the zipped track top', {weight: 1.1, shoes: RUN}),
  street('casual-summer', ['man', 'teen', 'boy'], [1970, null], T('tee', ['#e9e6df', '#5a6b7b', '#3d5a40', '#9a4b3a', '#7fa6c4'], [CREAM, '#2c3e5c']), B('shorts', ['#8a8170', '#2c3e5c', '#55606e']), [], 'a tee and shorts, the summer half of the year', {weight: 1.4, shoes: RUN}),
  street('casual-tee', ADULTS, [1980, null], T('tee', ['#1f2328', '#c9c3b8', '#5a6b7b', '#a0553f', '#86a596'], CREAM), B('jeans', ['#2a3140', '#55606e', '#5b6470']), [], 'jeans and a plain tee', {weight: 1.2, shoes: RUN}),
  street('smart-now', ['man', 'woman'], [2005, null], T('blazer', ['#26364f', '#3d4452', '#6e6257'], [WHITE, '#d8dde4']), B('trousers', ['#1d1f24', '#8a8170', '#2a3140']), [], 'the soft jacket over a tee', {weight: 0.9, shoes: ['#e8e4dc', '#4a3a30']}),
  street('commuter', ADULTS, [2008, null], T('hoodie', ['#61707f', '#b0a89c', '#26364f'], '#4a5560'), B('joggers', ['#1c1e22', '#3d4452'], '#61707f'), [['chest-pouch', '#26272b', '#8b8d92'], ['headphones', '#26272b', '#8b8d92']], 'the hoodie, headphones, the pouch across him', {weight: 1.1, shoes: RUN}),
  street('kid-training', ['boy'], [1970, null], T('training', ['#3f6e9e', '#5f7a86', '#7a3a38'], ['#27476b', CREAM]), B('shorts', ['#3a3c44', '#4a4038']), [['wristband', '#3a3c44', CREAM]], 'the old training shirt, scuffed trainers, the ball', {weight: 1.6, idle: ['bounce'], shoes: '#77706a'}),
  street('girl-gingham', ['girl'], [1950, null], T('check', ['#a9c1d6', '#8d5a62', '#7d9382'], CREAM), B('skirt', ['#38506e', '#5b4a5f']), [], 'the gingham blouse and a skirt', {weight: 1.3, shoes: WHITE}),
  street('kid-hoops', ['boy', 'girl'], [1950, null], T('hoops', ['#c9d7e0', '#7f3a38', '#4a6a8c'], [CREAM, NAVY]), B('jean-shorts', ['#3f5878', '#60789a']), [], 'the striped tee and short jeans', {weight: 1.4, shoes: CANVAS}),
  street('kid-check', ['boy'], [1950, 1996], T('check', ['#5a6f86', '#7b4a3a', '#5f6a4a'], CREAM), B('shorts', ['#6f6a5e', '#4c4135']), [], 'the checked shirt buttoned to the top', {weight: 1.2, shoes: LEATHER}),
  street('kid-school', ['boy', 'girl', 'teen'], [1960, null], T('shirt', ['#cfd8de', '#a9c1d6', WHITE], '#9fb0bd'), B('trousers', [NAVY, '#4a4f5e']), [], 'the school shirt', {weight: 1.2, shoes: BLACK}),
  street('kid-now', ['boy', 'girl', 'teen'], [1995, null], T('hoodie', ['#5a6b7b', '#9a4b3a', '#455c46'], '#3a4450'), B('joggers', ['#2a3140', '#55606e'], CREAM), [], 'the hoodie and joggers', {weight: 1.2, shoes: RUN}),
]

/** the sets made for one person, by his id in the hood or the cast book */
export const setsOf = (who: string): readonly WearSet[] => SETS.filter(s => s.who?.includes(who))

