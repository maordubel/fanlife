/**
 * LIFE · the hood — the words of the HUD's corners, the action bar and the layout settings (lib/life/hood/hud.ts).
 * English, short: a corner is read in half a second.
 */
export const HUD_WORDS: Record<string, string> = {
  'hud.hello.morning': 'Morning, {name}', 'hud.hello.day': 'Afternoon, {name}', 'hud.hello.evening': 'Evening, {name}', 'hud.hello.night': 'Late out, {name}',
  'hud.hello.anon': 'On the street',
  'hud.you': 'You', 'hud.breath': 'Breath', 'hud.breath.low': 'Out of breath', 'hud.people': 'Remember you', 'hud.people.label': '{n} people on this street remember you',
  'hud.album': 'Album', 'hud.bag': 'Bag', 'hud.cash': 'Cash', 'hud.heart': 'Heart',
  'hud.act.talk': 'Talk', 'hud.act.use': 'Use', 'hud.act.sprint': 'Sprint', 'hud.act.cam': 'Eyes', 'hud.act.map': 'Map', 'hud.act.bag': 'Bag',
  'hud.state.ready': 'ready', 'hud.state.on': 'on', 'hud.state.cooling': 'coming back', 'hud.state.locked': 'nobody in reach', 'hud.state.lacking': 'out of breath',
  'hud.act.label': '{act} · {state} · key {key}', 'hud.act.label.touch': '{act} · {state}',
  'hud.deny.talk': 'Nobody close enough to talk to', 'hud.deny.sprint': 'Get your breath back first', 'hud.deny.knock': 'Find your feet first',
  'hud.keys.title': 'Actions', 'hud.key.esc': 'Esc',
  // settings: his layout
  'hud.set.head': 'Your HUD', 'hud.set.hand': 'Thumb side', 'hud.set.hand.right': 'Right', 'hud.set.hand.left': 'Left',
  'hud.set.text': 'Text size', 'hud.set.text.s': 'S', 'hud.set.text.m': 'M', 'hud.set.text.l': 'L',
  'hud.set.glass': 'HUD glass', 'hud.set.glass.clear': 'Clear', 'hud.set.glass.balanced': 'Balanced', 'hud.set.glass.solid': 'Solid',
  'hud.set.note': 'The glass always stays dark enough to read over the brightest street.',
  // the card stand only (app/qa/life-cards): a moment's line for each kind of MISSED IT
  'hood.miss.qa.line': 'They walked out to the roar while you were still on the stairs.', 'hood.miss.qa.soft': 'Dad waited at the corner, then went on alone.',
}
