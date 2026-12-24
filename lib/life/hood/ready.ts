/**
 * LIFE · which rebuilt places are shown (22.12.2026: the picture is rebuilt one place at a time, each shown only once its
 * real frames on a phone stand beside its target picture, docs/rules/life-visual-target.md). A place not ready keeps the
 * one it had; its new model is not even fetched. The street itself has no line here: it is the first that is ready.
 */
/** the QA stand alone may look at the other state: `/qa/…?ready=home,shop` */
const ASKED = typeof window !== 'undefined' && window.location.pathname.startsWith('/qa/') ? new URLSearchParams(window.location.search).get('ready') : null
const on = (id: string, is: boolean) => (ASKED === null ? is : ASKED.split(',').includes(id))
export const READY = {
  /** the flat made as one Blender set, and its kit */ home: on('home', true),
  /** the Israeli flat as ONE baked set: off since 24.12.2026, its furniture reads black and its floor cold beside the same
   *  flat built from the kit and the real pieces, which every town now wears */ homeSet: on('homeSet', false),
  /** the club's and the FAN LIFE store's rooms */ shop: on('shop', true),
  /** the terrace inside old Bloomfield and its tunnel (the ground from the street is the street's) */ stand: on('stand', true),
}
