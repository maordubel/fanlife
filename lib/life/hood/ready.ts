/**
 * LIFE · which rebuilt places are shown (22.12.2026: the picture is rebuilt one place at a time, each shown only once its
 * real frames on a phone stand beside its target picture, docs/rules/life-visual-target.md). A place not ready keeps the
 * one it had; its new model is not even fetched. The street itself has no line here: it is the first that is ready.
 */
export const READY = {
  /** the flat made as one Blender set, and its kit */ home: false,
  /** the club's and the FAN LIFE store's rooms */ shop: false,
  /** the terrace inside old Bloomfield and its tunnel (the ground from the street is the street's) */ stand: false,
}
