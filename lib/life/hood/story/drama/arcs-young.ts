/**
 * LIFE · the hood — the cast book's people of his childhood and teens, each given the two scenes the GOLD cast round
 * left out: a PRESSURE scene (what he wants collides with what the hero wants) and a PAYOFF (what was done comes back,
 * read from the flags the first meeting and the pressure scene wrote). Restored from THE WORKER where the source has
 * them (Efi's promise, Limor's side door, the drummer's rhythm, the radio man's static); authored where it does not.
 */
import {bible, c, d} from './build'
import type {Drama} from './types'

export const ARCS_YOUNG: readonly Drama[] = [
  /* RACHEL — Mum: curfew, trust, home obligations */
  d('rachel-curfew', 'rachel', 13, 16, 'Ten o’clock', [...bible('rachel', 'pressure'), 'the-worker:lib/life/content/chapter1991.ts#curfew'], [
    ['n', 'The kitchen clock says ten to ten. She is drying the same plate for the third time.'],
    ['rachel', 'The match finishes at nine. Home from {stadium} is forty minutes. So tell me where the other forty went.', 'close'],
    ['hero', 'We waited for the players.'],
    ['rachel', 'In the rain. For the players. Who drove off.'],
  ], [
    c('truth', 'Tell her the truth: you walked your mate home the long way', [['rachel', 'Then next time you ring from the kiosk. The kiosk has a phone. I checked.'], ['n', 'She puts the plate down. That’s the end of it, and a rule.']], 'A rule, not a punishment: ring from the kiosk.', 'She points at the phone as you go out.', {aff: 1, trust: 2, mem: 'told-her-the-truth', fx: [{flag: 'rule:ring-home', v: true}]}),
    c('dad', 'Say Dad said it was fine', [['rachel', 'Your father says a lot of things are fine.'], ['n', 'From the living room, a newspaper goes very still.']], 'You dragged Dad into it. She noticed; so did he.', 'She looks at you, then at the living room door.', {aff: -1, trust: -1, fx: [{bond: 'dad', n: -1}]}),
    c('dry', 'Take the plate and dry it yourself', [['n', 'You dry three plates. She washes. Nobody talks. It is ten past ten when she says “go to bed”, and it sounds like “thank you”.']], 'You stayed in the kitchen with her. That was the answer.', 'She hands you a tea towel when you come in.', {aff: 2, trust: 1, act: 'cuff-roll', after: ['Sleeves rolled, every plate dried and stacked. She laughed at how seriously you took it.', 'One plate wet, one plate chipped. She said it was already chipped. It wasn’t.', 'You broke a glass. She said “that one was ugly”, which it was.']}),
  ]),
  d('rachel-song', 'rachel', 30, 48, 'The song to the end', [...bible('rachel', 'payoff'), 'GOLD-02:rachel#want'], [
    ['n', 'The old radio, moved to her new flat. She has kept it tuned to the same station for thirty years.'],
    ['rachel', 'They played it this morning. The old one. I listened to the end. Nobody needed anything.', 'smile'],
    ['rachel', 'Sit. You always had somewhere to be.'],
  ], [
    c('sit', 'Sit with her till the next song is over too', [['n', 'Two songs. She hums the second. You never knew she knew it.']], 'Two songs with your mother, with nowhere to be.', 'She turns the radio up a notch when you arrive.', {aff: 2, trust: 1, needs: {has: ['scene:cb-rachel']}, act: 'radio-dial', after: ['You found her station without asking. She pretended not to be impressed.', 'You found it on the second sweep. She hummed until you did.', 'You found a news station. She let you listen, then fixed it.']}),
    c('ask', 'Ask her which song it was', [['rachel', 'You won’t know it.'], ['hero', 'Try me.'], ['n', 'She sings the first line. You do know it. She stops, surprised, and doesn’t finish.']], 'You knew her song. She didn’t expect that.', 'She hums two notes. Your cue.', {aff: 2, trust: 2}),
    c('go', 'Kiss her and go: kick-off', [['rachel', 'Go. Ring from the kiosk.'], ['n', 'There’s no phone in the kiosk any more. She knows. It’s a joke now.']], 'She still says “ring from the kiosk”. It’s yours now, the joke.', 'She waves you off: “the kiosk”.', {aff: 0, trust: 1}),
  ], {needs: {has: ['dr:rachel-curfew']}}),

  /* AMIT — the friend who reads */
  d('amit-wrong-number', 'amit', 11, 14, 'The wrong number', bible('amit', 'pressure'), [
    ['amit', 'They’ve printed the attendance wrong in {paper}. Again. Off by a zero.'],
    ['n', 'Behind him, the older boys are passing the same paper round and laughing at something else.'],
    ['amit', 'If nobody writes to them, in ten years that’s what happened.', 'close'],
  ], [
    c('letter', 'Write the letter to {paper} with him', [['n', 'A letter, his handwriting, your signature under his. He posts it like it’s a bomb.'], ['amit', 'They won’t print it. But they’ll know.']], 'Your name on a letter to {paper}, next to his.', 'He tells you whether they printed it (they didn’t).', {aff: 2, trust: 1, act: 'programme-hunt', after: ['You found the right figure in last week’s programme. He circled it in red.', 'You found a figure. Not the right one, but close.', 'Nothing in the programmes. He said that was a finding too.']}),
    c('laugh', 'Go and laugh with the older boys', [['n', 'The older boys make room. He folds the paper and puts it under his arm.']], 'You went with the older boys. He folded the paper.', 'He folds the paper as you come up.', {aff: -1, trust: -1, fx: [{rep: 1}]}),
    c('both', 'Bring the older boys over to see the zero', [['n', 'They look. One of them says “oh”. For a minute he is the one who knows things.']], 'For a minute he was the one who knew. You did that.', 'He shows you the next mistake before anyone else.', {aff: 2, trust: 2}),
  ]),
  d('amit-arts-page', 'amit', 17, 20, 'The arts page', bible('amit', 'payoff'), [
    ['n', 'He has a job now: proofreading, nights. He has brought you a page still warm from the press.'],
    ['amit', 'My first line in print. Not football. A review. Two hundred words.', 'proud'],
  ], [
    c('read', 'Read all two hundred words, there, out loud', [['n', 'You stumble on one word. He corrects you, gently. Then he goes red.']], 'You read his first two hundred words out loud.', 'He has torn out his latest column for you.', {aff: 2, trust: 2, needs: {any: ['dr:amit-wrong-number', 'story:done:the-arts-page']}}),
    c('keep', 'Ask to keep the page', [['amit', 'Keep it? It’s just — yes. Keep it.']], 'His first page, in your Box.', 'He signs the next one before he hands it over.', {aff: 2, trust: 1, fx: [{keep: 'friends-first-page'}]}),
    c('football', 'Ask when he’ll write about football', [['amit', 'When they get the numbers right.'], ['n', 'He laughs. He means it.']], 'He’ll write about football when the numbers are right.', 'He sends you every wrong number he finds.', {aff: 0, trust: 0}),
  ], {needs: {any: ['dr:amit-wrong-number', 'story:done:the-arts-page']}}),

  /* EFI — the older boy from the hall; the promise (THE WORKER 1993: "whatever happens," you said) */
  d('efi-promise', 'efi', 13, 16, 'Whatever happens', [...bible('efi', 'pressure'), 'the-worker:lib/life/content/chapter1993galil.ts#after-efi'], [
    ['efi', 'Saturday, away. We need hands for the banner. Are you coming?', 'close'],
    ['n', 'He doesn’t ask twice. He never asks twice.'],
  ], [
    c('promise', '“Whatever happens, I’m there.”', [['efi', 'Whatever happens. I’ll hold you to that.']], 'A promise to him: whatever happens. He will check.', 'He holds up a finger: whatever happens.', {aff: 1, trust: 1, fx: [{flag: 'promise:efi', v: 'made'}]}),
    c('maybe', '“If I can.”', [['efi', 'If you can. Fine. Honest is better than whatever.']], 'An honest maybe. He respects that more than he shows.', 'He pushes a chair out for you with his foot: the honest one.', {aff: 0, trust: 1}),
    c('carry', 'Carry the banner poles to his door, now', [['n', 'Three trips. He watches you from the doorway, then takes the last pole himself.']], 'You carried before you were asked. He saw.', 'He hands you a pole without a word.', {aff: 2, trust: 1, act: 'shirt-rescue', after: ['Everything at his door in three trips. He said “nobody does three trips.”', 'Four trips and a dropped pole. Still done.', 'You ran out of breath on the stairs. He carried the last ones and said nothing about it.']}),
  ]),
  d('efi-checked', 'efi', 15, 19, 'He checks', [...bible('efi', 'payoff'), 'the-worker:lib/life/content/chapter1993galil.ts#after-efi'], [
    ['n', 'The day after. He is stacking chairs in the empty hall. He doesn’t look up.'],
    ['efi', 'Were you there?', 'close'],
  ], [
    c('was', '“I was there.”', [['efi', '“Whatever happens,” you said. So that’s that.'], ['n', 'That’s all he’s capable of. It is a lot.']], 'You were there. His trust is the hardest in the street to earn. You have it.', 'He tosses you the hall key without looking.', {aff: 2, trust: 3, needs: {any: ['pres:inside', 'story:been-away']}, short: {label: '“I wasn’t. I’m sorry.”', lines: [['efi', '“Whatever happens,” you said. And you weren’t.'], ['n', 'He doesn’t shout. That is worse.']], note: 'You broke a promise to him and owned it. He remembers both.', stay: 'He says your name, flatly, and goes on stacking.', aff: 1, trust: -2}}),
    c('excuse', '“There was no money. There was no way.”', [['n', 'An excuse, and you both know it’s true, and that it changes nothing.']], 'An excuse that was true. It didn’t help.', 'He stacks another chair as you come in.', {aff: -1, trust: -2, fx: [{flag: 'promise:efi', v: 'broken'}]}),
    c('stack', 'Pick up the next chair and stack with him', [['n', 'Twenty chairs. Then he says: “Next time.” It isn’t a question.']], 'No words, twenty chairs, and “next time”.', 'He leaves the last chair for you to stack.', {aff: 1, trust: 1}),
  ], {needs: {has: ['dr:efi-promise']}}),

  /* KEREN — her own plans */
  d('keren-not-tell', 'keren', 14, 18, 'I can not-tell you', bible('keren', 'pressure'), [
    ['n', 'A night the match is on tape-delay. You are avoiding every radio in the street.'],
    ['keren', 'I know the score. I can not-tell you for exactly as long as it takes to hear my song.', 'smile'],
  ], [
    c('song', 'Hear the song first', [['n', 'She sings it on the bench, quietly, all of it. She doesn’t tell you the score. She never does.']], 'Her song first, and the score kept from you.', 'She hums the first bar when she sees you.', {aff: 2, trust: 2, act: 'encore-beat', after: ['You clapped on the count, every time. She laughed in the middle of a note.', 'You clapped a beat early, twice. She sang around it.', 'You lost the count and just listened. That was the right thing.']}),
    c('ask', 'Beg for the score', [['keren', 'No.'], ['n', 'She is serious. She has plans tonight, and spoiling yours isn’t one of them.']], 'She kept the score from you. You begged; she didn’t mind.', 'She mimes zipping her mouth.', {aff: 1, trust: 0}),
    c('go', 'Go: you want to see it fresh', [['keren', 'Go then. I have plans too.']], 'She has plans of her own. You weren’t in them that night.', 'She waves, and keeps writing.', {aff: -1, trust: 0}),
  ]),
  d('keren-her-night', 'keren', 24, 34, 'Her night', bible('keren', 'payoff'), [
    ['n', 'A poster on the café door: her name, a Thursday. The same Thursday as a match you’d sell a kidney for.'],
    ['keren', 'I’m not asking you to come. I’m telling you it’s on.', 'close'],
  ], [
    c('come', 'Go to her night, and miss the match', [['n', 'You are there for the first note. She finds you in the room and doesn’t stop.'], ['n', 'Somebody tells you the score at the bar. You don’t mind which way it went, quite.']], 'You chose her night. She will never say it out loud. She knows.', 'She closes her notebook when you walk in: your turn to talk.', {aff: 3, trust: 2, presence: 'outside'}),
    c('both', 'Radio in your ear for the first half, then her set', [['n', 'You make the second half of her set. She sees the earpiece and laughs.']], 'Half and half. She laughed. It was honest.', 'She taps her ear at you: still the radio?', {aff: 1, trust: 1, presence: 'radio'}),
    c('match', 'The match. You tell her you’re sorry', [['keren', 'Don’t be sorry. Be where you are.']], 'She meant it. Be where you are.', 'She waves from across the street, busy.', {aff: 0, trust: 0, presence: 'inside'}),
  ], {needs: {has: ['dr:keren-not-tell']}}),

  /* THE TEACHER */
  d('teacher-essay', 'teacher', 13, 16, 'Write what you saw', bible('teacher', 'pressure'), [
    ['teacher', '“A day I will remember.” Four hundred words. And not the score, please. I don’t care who won. I care who was there.', 'close'],
  ], [
    c('true', 'Write the walk home with Dad, not the game', [['n', 'She reads it out to the class. She leaves your name off. You know it’s yours.']], 'She read yours out, without your name.', 'She gives you a look that means “four hundred words”.', {aff: 2, trust: 2, act: 'fanzine-deadline', after: ['Four hundred, exactly, and the best line kept.', 'Four hundred and thirty. She crossed out thirty. They were the weak ones.', 'Two hundred and a promise. She took the promise.']}),
    c('score', 'Write the match, minute by minute', [['teacher', 'You were there, and you wrote a radio commentary.']], 'You wrote a commentary. She wanted you.', 'She marks on. Your name is the last she reads.', {aff: 0, trust: 0}),
    c('ask', 'Ask her what day she remembers', [['teacher', 'That’s not the assignment.'], ['n', 'Then, quietly: a station, a train, a man waving. She doesn’t say more. You don’t ask.']], 'She told you something she doesn’t tell classes.', 'She nods you to your desk before the bell.', {aff: 2, trust: 1}),
  ], {needs: {has: ['scene:cb-teacher']}}),
  d('teacher-reference', 'teacher', 17, 20, 'The reference', bible('teacher', 'payoff'), [
    ['n', 'You need a reference for a job. She is the only grown-up you can think of who knows what you write like.'],
    ['teacher', 'I’ll write it. I’ll write what I saw. Is that a risk you want?', 'smile'],
  ], [
    c('yes', '“Yes. Write what you saw.”', [['n', 'It’s three lines. The third one says “turns up”. You get the job.']], '“Turns up.” Three words that got you a job.', 'She asks how the job is, every time.', {aff: 2, trust: 2, fx: [{rep: 1}]}),
    c('help', 'Ask her to leave out the year you stopped trying', [['teacher', 'I’ll leave it out. You won’t.']], 'She left it out. You didn’t forget.', 'She gives you a careful smile.', {aff: 1, trust: 1}),
    c('none', 'Thank her and ask someone else', [['n', 'She doesn’t mind. She marks on.']], 'You asked someone else. Nobody minded.', 'She marks on.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:teacher-essay']}}),

  /* THE USHER */
  d('usher-short', 'usher', 9, 11, 'A child who can’t see', bible('usher', 'pressure'), [
    ['n', 'Big night. A small boy behind you is on tiptoe, seeing the backs of coats.'],
    ['usher', 'You. You’re tall now. Are you a wall or are you a step?', 'close'],
  ], [
    c('swap', 'Swap places with the small boy', [['n', 'He sees the whole pitch. You see his face seeing it.']], 'You gave your sightline to a boy who couldn’t see.', 'He moves a chair for you without a word.', {aff: 2, trust: 2, act: 'four-sightlines', after: ['Every small one can see. The usher counted them twice.', 'All but one. You put him on your shoulders.', 'A muddle of elbows. The usher sorted the last two himself.']}),
    c('stay', 'Stay where you are', [['n', 'Fair. The usher moves the boy himself, down the front.']], 'You stayed put. The usher did it instead.', 'He checks your ticket like anyone’s.', {aff: 0, trust: 0}),
    c('lift', 'Lift the boy up on the barrier', [['usher', 'Not on the barrier. Never on the barrier.'], ['n', 'He finds the boy a crate. A proper one.']], 'Right idea, wrong barrier. He found a crate.', 'He points at the crate by the gate: still there.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-usher']}}),
  d('usher-last-night', 'usher', 12, 12, 'His last night on the door', bible('usher', 'payoff'), [
    ['n', 'He is in a jacket you’ve never seen. No cap.'],
    ['usher', 'Last one. Thirty years on this door. You’ve grown four heads in it.', 'warm'],
  ], [
    c('shake', 'Shake his hand', [['n', 'A dry hand, a strong one. He holds on one second longer than needed.']], 'You shook his hand on his last night.', 'His cap is on a hook by the door now.', {aff: 2, trust: 1}),
    c('ticket', 'Ask him to keep your ticket stub', [['usher', 'I keep nothing. Except this.'], ['n', 'He tears your stub the old way, by hand, and gives both halves back.']], 'A ticket torn by hand, both halves yours.', 'The new man tears tickets with a machine.', {aff: 1, trust: 1, fx: [{keep: 'hand-torn-stub'}]}),
    c('wave', 'Wave from the stand at half time', [['n', 'He looks up. He waves back with his whole arm, once.']], 'He waved back with his whole arm.', 'The door is someone else’s now.', {aff: 1, trust: 0}),
  ], {needs: {has: ['dr:usher-short']}}),

  /* THE VENDOR */
  d('vendor-tray', 'vendor', 12, 14, 'Between two rows', bible('vendor', 'pressure'), [
    ['n', 'Half time. Everybody between the rows wants {bite} and a cup.'],
    ['vendor', 'Half time is ninety seconds of my week. Hold the tray. Count the change. Don’t watch the game.', 'close'],
  ], [
    c('count', 'Hold the tray and count the change', [['n', 'Ninety seconds. Twenty cups. Not one coin wrong.']], 'You didn’t watch one minute of half time. Not one coin wrong.', 'He keeps the last cup back for you.', {aff: 2, trust: 2, fx: [{money: 1}], act: 'coin-count', after: ['Exact. He tipped you a coin and a cup.', 'One coin wrong. He paid it himself and said nothing.', 'You gave a man too much. He came back with it. That happens too.']}),
    c('watch', 'Hold the tray, and watch the game anyway', [['n', 'A goal-mouth scramble, and a man takes two cups and pays for one.']], 'You watched the game. The tray paid for it.', 'He serves you fast and turns away.', {aff: -1, trust: -1}),
    c('tell', 'Say no, but offer to tell him what happened', [['vendor', 'Deal. With details. The minute.']], 'You are his eyes on the game now.', 'He tells a customer the goal the way you told it.', {aff: 1, trust: 1}),
  ], {needs: {has: ['scene:cb-vendor']}}),
  d('vendor-gone', 'vendor', 15, 15, 'The tray, empty', bible('vendor', 'payoff'), [
    ['n', 'A new kiosk with a machine, and a boy with a till. The old tray leans on the wall behind the bins.'],
    ['n', 'Someone has written on the tray in marker: “Half time. 90 seconds.”'],
  ], [
    c('take', 'Take the tray home', [['n', 'Mum asks what it is. You say “ninety seconds”, and she doesn’t ask again.']], 'The old tray is in your Box.', 'The wall where the tray stood is bare.', {aff: 1, trust: 0, fx: [{keep: 'vendors-tray'}]}),
    c('ask', 'Ask the new boy where the old man went', [['n', '“Retired. He comes on Sundays, sits in the stand. Row twelve.”']], 'Row twelve, Sundays.', 'Row twelve, Sundays: he waves a cup at you.', {aff: 1, trust: 1}),
    c('leave', 'Leave it where it is', [['n', 'It is gone the next week.']], 'You left it. It went.', 'Nothing there.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:vendor-tray']}}),

  /* LIRON — the radio man (THE WORKER: the radio in two hands, l1-whistle) */
  d('liron-static', 'liron', 10, 15, 'Listen for what’s wrong', [...bible('liron', 'pressure'), 'the-worker:lib/life/content/chapter1998laces.ts#l1-whistle'], [
    ['n', 'A radio with its back off on the workbench, valves glowing.'],
    ['liron', 'This one belongs to a man who listens to every match in his shop. It died Thursday. Saturday we play {derby}. Hold this.', 'close'],
  ], [
    c('fix', 'Hold the probe where he points, and listen', [['liron', 'There. Hear the crackle under the hum? That’s the fault. Not the voice. Never the voice.']], 'You fixed a radio for a man you’ll never meet.', 'He hands you the screwdriver as you come in.', {aff: 2, trust: 2, act: 'radio-dial', after: ['Clean on the first sweep. He let you put the back on.', 'Static, then clear. He finished the last turn himself.', 'A crackle you couldn’t chase. He found it, and showed you where.']}),
    c('guess', 'Say you think it’s the valve', [['liron', 'Think, or know?'], ['n', 'He goes back to listening. It wasn’t the valve.']], 'A guess dressed as a fact. He noticed.', 'He keeps his ear to the set when you come in.', {aff: -1, trust: -1}),
    c('own', 'Ask if he’d teach you on a broken one of your own', [['n', 'He reaches under the bench and gives you one: dead, heavy, yours.']], 'A broken radio of your own to listen to.', 'He asks how your broken one is getting on.', {aff: 2, trust: 1, fx: [{keep: 'dead-radio'}]}),
  ], {needs: {has: ['scene:cb-liron']}}),
  d('liron-drawer', 'liron', 19, 26, 'The one in the drawer', bible('liron', 'payoff'), [
    ['n', 'The drawer he never opens. Inside, a receiver older than you, wrapped in a cloth.'],
    ['liron', 'Twenty years I couldn’t fix this. Your ears are younger. Go on.', 'close'],
  ], [
    c('try', 'Try, the way he taught you', [['n', 'Hum. Crackle. And then, for the first time in twenty years, a voice.'], ['liron', '(very quietly) That’s my father’s station.']], 'You fixed the radio in the drawer. It was his father’s.', 'The old receiver is on the shelf now, on.', {aff: 3, trust: 3, needs: {any: ['dr:liron-static']}, act: 'radio-dial', after: ['A voice, clear, from twenty years ago.', 'Mostly crackle, and then one word clear. Enough for him.', 'Nothing. He wrapped it back up and said, “it was good to try with someone.”']}),
    c('back', 'Hand it back: it should be his', [['liron', 'You’re right. It should be.'], ['n', 'He keeps it on the bench after that, not in the drawer.']], 'It came out of the drawer. That was a start.', 'The receiver sits on the bench, waiting.', {aff: 2, trust: 2}),
    c('shop', 'Ask about his own shop', [['liron', 'This is the shop. It always was.']], 'This bench is the shop.', 'He wipes the bench with his sleeve: the shop.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:liron-static']}}),

  /* ALIZA — the ticket woman: who came with whom */
  d('aliza-tin', 'crowd-aliza', 9, 14, 'The tin of stubs', bible('crowd-aliza', 'pressure'), [
    ['n', 'A biscuit tin, full of ticket stubs, each with something written on the back.'],
    ['crowd-aliza', 'I keep who came with whom. The scores are in every book. This isn’t. Help me find the night your father first brought you.', 'close'],
  ], [
    c('find', 'Find the stub together', [['n', 'There it is: your father’s handwriting. Two names. One of them is yours, spelled wrong.']], 'Your first stub, with Dad’s spelling mistake.', 'She tells you who you came with, years ago, from the stub.', {aff: 2, trust: 2, act: 'who-was-there', after: ['Every stub to its night. She cried a little at one and didn’t say which.', 'Most of them placed. Two nights she wasn’t sure of either.', 'A muddle. She sorted it later and kept your pile apart.']}),
    c('score', 'Ask her for the score of that night', [['crowd-aliza', 'Everyone wants the score.'], ['n', 'She closes the tin, kindly.']], 'You asked for the score. She keeps people, not scores.', 'She remembers the score. Nothing else.', {aff: 0, trust: 0}),
    c('add', 'Add today’s stub to her tin, with your mate’s name', [['n', 'She reads it twice and puts it right on top.']], 'Today is in her tin. Your mate’s name too.', 'She taps the tin: you’re in there.', {aff: 2, trust: 1, fx: [{bond: 'mate', n: 1}]}),
  ], {needs: {has: ['scene:cb-crowd-aliza']}}),
  d('aliza-tin-given', 'crowd-aliza', 15, 17, 'Who keeps the tin', bible('crowd-aliza', 'payoff'), [
    ['crowd-aliza', 'My eyes are going. Somebody has to keep the tin. I don’t want a museum. I want somebody who writes on the back.', 'close'],
  ], [
    c('keep', 'Take the tin', [['n', 'It rattles. All of it is people.']], 'Her tin of stubs is in your Box now. You write on the backs.', 'She asks what you wrote on the back last week.', {aff: 3, trust: 3, fx: [{keep: 'tin-of-stubs'}]}),
    c('soko', 'Say the man who writes everything down should have it', [['crowd-aliza', 'Him? He writes the score too.'], ['n', 'She thinks about it. She gives it to him, with a list of conditions.']], 'The tin went to the record keeper, on her terms.', 'She waves at you from the kiosk.', {aff: 1, trust: 2}),
    c('no', '“I’d lose it.”', [['crowd-aliza', 'You wouldn’t. But fine.']], 'You said no. She believes you wouldn’t lose it.', 'She keeps the tin under her arm.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:aliza-tin']}}),

  /* MELAMED — the drummer (THE WORKER 1996: "like this? or like this?") */
  d('melamed-rhythm', 'melamed', 15, 19, 'Like this, or like this?', [...bible('melamed', 'pressure'), 'the-worker:lib/life/content/chapter1996army.ts#asaf-gate5'], [
    ['n', 'Under the stand. A drum between his knees, twenty lads, a sheet someone painted by hand.'],
    ['melamed', 'Let him hear it first. (three beats, a pause, two) Like this? Or like this? (two, a pause, three)', 'close'],
  ], [
    c('first', 'The first: three, pause, two', [['melamed', 'Three, two. You picked it. You’ll hear it for twenty years. Remember you picked it.']], 'The rhythm of the end is the one you picked.', 'He plays three-and-two when he sees you.', {aff: 2, trust: 2, fx: [{flag: 'rhythm', v: 'three-two'}], act: 'drum-tempo', after: ['Ninety minutes in time. He gave you the sticks for the last five.', 'You rushed it twice. He slowed you with a look.', 'You lost it, and he carried it, and nobody heard the gap.']}),
    c('second', 'The second: two, pause, three', [['melamed', 'Two, three. Slower. Good for losing. Good for winning too.']], 'Two-and-three: the slow one. Yours.', 'He plays two-and-three when he sees you.', {aff: 2, trust: 1, fx: [{flag: 'rhythm', v: 'two-three'}]}),
    c('none', '“Whatever the stand wants.”', [['melamed', 'The stand wants somebody to choose.']], 'You didn’t choose. Somebody else did.', 'He drums on, eyes on the crowd.', {aff: 0, trust: 0}),
  ], {needs: {has: ['scene:cb-melamed']}}),
  d('melamed-sticks', 'melamed', 28, 37, 'The sticks', bible('melamed', 'payoff'), [
    ['n', 'His wrists are bad now. He holds the sticks out like they’re hot.'],
    ['melamed', 'Remember? You chose this rhythm. So you keep it going.', 'close'],
  ], [
    c('drum', 'Take the sticks', [['n', 'The first beat is yours. The end comes in on the second, the way it has for years.']], 'You drum now. The rhythm you chose.', 'He taps his knee in your rhythm when you come.', {aff: 3, trust: 3, act: 'drum-tempo', after: ['Ninety minutes. He clapped the whole second half.', 'A wobble in the second half. He hummed it straight.', 'You lost it. The end carried it. That’s what an end is for.']}),
    c('young', 'Find a younger one to give them to', [['n', 'A girl of sixteen who has been mouthing every beat. She doesn’t believe it until he nods.']], 'You passed the sticks on. He nodded.', 'He points at the new drummer: your pick.', {aff: 2, trust: 2}),
    c('no', '“They’re yours till you can’t.”', [['melamed', 'I can’t.'], ['n', 'He plays anyway, badly, and it is the best ninety minutes all year.']], 'He played one more, because you wouldn’t take them.', 'He shows you his wrists: one more season.', {aff: 1, trust: 0}),
  ], {needs: {has: ['dr:melamed-rhythm']}}),

  /* DUDU — the singer at the back of the bus */
  d('dudu-bus-song', 'crowd-dudu', 13, 16, 'The back seat', [...bible('crowd-dudu', 'pressure'), 'the-worker:lib/life/content/chapter1999basket.ts#seed-gate5'], [
    ['n', 'The bus home after a bad one. Nobody sings. He is at the back, deciding.'],
    ['crowd-dudu', 'I bring noise. Noise matters! (nobody laughs) …Tonight noise matters more.', 'close'],
  ], [
    c('sing', 'Start the song with him', [['n', 'Two voices, then four, then the bus. It isn’t happy. It’s together.']], 'You started the song on the bus home. The bus came with you.', 'He starts the song when he sees you, just the first line.', {aff: 2, trust: 2, act: 'terrace-echo', after: ['The whole bus on the answer. The driver hummed.', 'Half the bus, half-hearted. Still a song.', 'Just you and him. That was its own kind of song.']}),
    c('quiet', 'Tell him the quiet is right tonight', [['crowd-dudu', 'The quiet is right… (beat) the quiet is right for ten minutes.']], 'Ten minutes of quiet, then his song.', 'He mimes ten minutes on his watch.', {aff: 1, trust: 2}),
    c('sleep', 'Sleep against the window', [['n', 'You wake at the depot. He has put his scarf on you.']], 'You slept; he lent you his scarf.', 'He asks for his scarf back, every time, as a joke.', {aff: 1, trust: 0}),
  ], {needs: {has: ['scene:cb-crowd-dudu']}}),
  d('dudu-last-back-seat', 'crowd-dudu', 17, 19, 'His voice is gone', bible('crowd-dudu', 'payoff'), [
    ['n', 'He has lost his voice. Properly lost it: a whisper. And it’s the back of the bus, and it’s a long way home.'],
    ['crowd-dudu', '(whispering) Your turn.', 'close'],
  ], [
    c('lead', 'Lead the song yourself', [['n', 'Your voice, the bus answering. He conducts with both hands, silently.']], 'You led the bus home. He conducted.', 'He conducts at you across the street.', {aff: 3, trust: 2, act: 'terrace-echo', after: ['The bus answered every line. He cried. He blamed the window.', 'You forgot a verse. The bus made one up.', 'Thin, then strong. It got there.']}),
    c('his', 'Mouth it with him so it’s still his', [['n', 'Two of you mouthing, the bus singing. Nobody can tell whose song it is. That’s the point.']], 'It stayed his song, with your voice in it.', 'He gives you a thumbs-up, voiceless.', {aff: 2, trust: 2}),
    c('rest', 'Let the bus rest', [['n', 'The quiet, the depot, home.']], 'A quiet ride. Sometimes that’s right.', 'He hums it, quietly enough for two.', {aff: 0, trust: 1}),
  ], {needs: {has: ['dr:dudu-bus-song']}}),

  /* LIMOR — the side door, route knowledge (THE WORKER 1991/1993: the boy who admitted he knew nothing) */
  d('limor-side-door', 'crowd-limor', 13, 15, 'The side way in', [...bible('crowd-limor', 'pressure'), 'the-worker:lib/life/content/chapter1993cup.ts#limor-1993'], [
    ['crowd-limor', 'You heard there’s a way in from the side, right? Not the front. At the front the queue takes an hour.'],
    ['n', 'I know things. Usually before they happen.'],
    ['crowd-limor', 'And if you haven’t got a ticket, don’t pretend you have. The steward there knows everyone. Me too.', 'close'],
  ], [
    c('honest', '“I don’t know anything. Show me.”', [['crowd-limor', 'Good. The ones who say they know get lost.']], 'You admitted you knew nothing. She will remember that years from now.', 'She jerks her head at the side door: this way.', {aff: 2, trust: 3, mem: 'honest-about-nothing', fx: [{flag: 'knows:side', v: true}], act: 'platform-run', after: ['Through the side door before the front queue moved a yard.', 'In, with your elbows, ten minutes before kick-off.', 'You took a wrong turn and came out at the front. She laughed for a week.']}),
    c('thanks', '“Thanks. Really.”', [['crowd-limor', 'Don’t thank me. Be on time.']], 'She told you the side way. Use it on time.', 'She checks her watch at you.', {aff: 1, trust: 1, fx: [{flag: 'knows:side', v: true}]}),
    c('bluff', '“I’ve got a ticket.” (you haven’t)', [['n', 'She raises an eyebrow. That’s all.']], 'You bluffed. She noticed.', 'She raises the same eyebrow when you pass.', {aff: -1, trust: -2}),
  ], {needs: {has: ['scene:cb-crowd-limor']}}),
  d('limor-two-jobs', 'crowd-limor', 17, 21, 'The way in, not the bus', [...bible('crowd-limor', 'payoff'), 'the-worker:lib/life/content/chapter1993cup.ts#limor-1993'], [
    ['crowd-limor', 'You. The kid who told me he knew nothing. (beat) The side, as always.', 'smile'],
    ['crowd-limor', 'People keep asking me about the bus. I don’t do the bus. I do the way in. Two jobs, better when they’re not the same person.'],
  ], [
    c('show', 'Ask her to show the way in to a younger lad', [['n', 'She shows him. Then she makes him show you, to check he got it.']], 'A younger lad knows the side way now. You checked him.', 'She points: the lad you brought, at the side door.', {aff: 2, trust: 2, needs: {has: ['mem:crowd-limor:honest-about-nothing']}, short: {label: 'Ask her the way in, again', lines: [['crowd-limor', 'Again? Fine. Watch this time.']], note: 'Again. She showed you again.', stay: 'She sighs, and points.'}}),
    c('bus', 'Send the bus questions to the man with the list', [['crowd-limor', 'Exactly. Him: wheels. Me: doors.']], 'Wheels to him, doors to her. You keep them straight.', 'She says “doors” to you, like a password.', {aff: 1, trust: 2}),
    c('stay', 'Just walk in with her, the old way', [['n', 'Side door, steward’s nod, in. Like the first time, without the fear.']], 'The old way in, with her.', 'The steward nods you both through.', {aff: 1, trust: 1, presence: 'inside'}),
  ], {needs: {has: ['dr:limor-side-door']}}),

  /* THE OLD FAN — gate continuity before the elder (not him) */
  d('veteran-first-look', 'veteran', 6, 7, 'Before the gate', bible('veteran', 'pressure'), [
    ['n', 'An old man on a folding stool by the fence, reading the team sheet through a magnifying glass.'],
    ['veteran', 'First time? You can tell. You look at everything. Keep doing that.', 'warm'],
  ], [
    c('look', 'Look through his glass at the team sheet', [['n', 'The names swim up huge. He reads them out, one by one, like a register.']], 'The names, read out through his glass.', 'He lets you hold the glass.', {aff: 2, trust: 1, act: 'programme-hunt', after: ['You read the whole sheet back to him. He corrected one name.', 'Half the names, mispronounced proudly.', 'The glass made you dizzy. He laughed and read it himself.']}),
    c('dad', 'Run back to Dad', [['n', 'Dad waves at the old man. The old man waves back. They don’t know each other. They do.']], 'Two men who don’t know each other, who do.', 'He waves, like the first time.', {aff: 1, trust: 0, fx: [{bond: 'dad', n: 1}]}),
    c('ask', 'Ask how many he’s been to', [['veteran', 'All of them. Except one. I was getting married.']], 'All of them, except one.', 'He holds up one finger: the wedding.', {aff: 1, trust: 1}),
  ], {first: true}),

  /* THE COACH */
  d('coach-trial', 'coach', 11, 14, 'The trial', bible('coach', 'pressure'), [
    ['coach', 'Cones, then a fifty-fifty, then I watch what you do when it goes wrong. That last part is the trial.', 'close'],
  ], [
    c('try', 'Do the trial', [['n', 'Cones on the beat, a clean tackle, a fifty-fifty you lose. You get up first.']], 'You got up first. That was the trial.', 'He nods at the cones: set them out.', {aff: 2, trust: 2, act: 'dust-trials', after: ['Clean all the way. He said “we’ll see”, which from him is a contract.', 'Messy, then good. He liked the messy.', 'You fell twice and got up twice. He wrote something down.']}),
    c('mate', 'Push your mate forward instead', [['coach', 'He can try. And you?']], 'You pushed your mate forward. He asked about you anyway.', 'He asks after your mate.', {aff: 1, trust: 1, fx: [{bond: 'mate', n: 1}]}),
    c('stand', 'Watch from the fence', [['coach', 'The fence isn’t a position.']], 'The fence isn’t a position.', 'He points at the fence: not a position.', {aff: 0, trust: 0}),
  ], {needs: {has: ['scene:cb-coach']}}),
  d('coach-whistle', 'coach', 18, 20, 'The whistle', bible('coach', 'payoff'), [
    ['n', 'The little ones’ team. He has a bad knee and a whistle round his neck.'],
    ['coach', 'Saturday mornings. Nine-year-olds. I need somebody who gets up first.', 'close'],
  ], [
    c('yes', 'Take the whistle on Saturdays', [['n', 'Nine-year-olds, cones everywhere, a boy who cries and gets up first.']], 'Saturday mornings are yours now. The little ones.', 'He tosses you the cone bag.', {aff: 3, trust: 3, act: 'chalk-goal', after: ['Every kid knew where to stand by the end.', 'Chaos, and then, for ten minutes, football.', 'Total chaos. Two of them asked to come back.']}),
    c('match', '“Not Saturdays. Saturdays are the match.”', [['coach', 'Then Sundays. Same kids, same knees.']], 'Sundays, then. The match stays the match.', 'He calls Sundays “your day” now.', {aff: 2, trust: 2}),
    c('no', 'Say no', [['n', 'He puts it back in his pocket. He asks someone else, who doesn’t get up first.']], 'No. He found someone else.', 'He spins the whistle round one finger, and stops it.', {aff: 0, trust: 0}),
  ], {needs: {has: ['dr:coach-trial']}}),
]
