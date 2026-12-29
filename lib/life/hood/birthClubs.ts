/** LIFE · the clubs that have the opening film, and what it is told of each (rule life-opening-film). One line a club: the picture is made from it, live. A club that is not here opens its lives without one */
import type {BirthFacts} from './birthFilm'

/** `name`: the club's name as its own people knit it on a scarf */
export const BIRTH_CLUBS: Readonly<Record<string, Pick<BirthFacts, 'name' | 'p' | 's' | 'town' | 'sea'>>> = {
  'hapoel-tel-aviv': {name: 'Hapoel', p: '#c8102e', s: '#ffffff', town: 'tlv', sea: true},
  panathinaikos: {name: 'Παναθηναϊκός', p: '#0d7a41', s: '#ffffff', town: 'ath', sea: false},
}
/** `born`: the year of this life; none on file: the clothes and the cars of its first decade */
export const birthFacts = (club: string, crest: string | null, born: number | null): BirthFacts | null => { const c = Object.hasOwn(BIRTH_CLUBS, club) ? BIRTH_CLUBS[club]! : null; return c ? {...c, club, crest, born: born ?? FIRST_YEAR, place: '', dad: '', mum: '', hero: ''} : null }
const FIRST_YEAR = 1978
