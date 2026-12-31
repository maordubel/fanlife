# LIFE: an update never crashes the phone (owner, 28.12.2026)

The owner: "I still can't play and the game crashes on my iPhone!" and then: "Make clear rules that stop the crashes, because it is getting tiresome that every time there is an update there is also a crash."

**What was found.** In the reports of 25, 26 and 28.12.2026 the phone took the graphics card away at the end of the loading or within two seconds of it, on High and on the softest picture alike. It was not only how much was held, it was how much was handed over at once: the first frame of the street sent 36 MB of shapes, 85 first uses of a program and 378 draws. When the phone gave the card back, everything was built again in one frame, and that closed the page. Each round had been checked for how it looks and how much it holds; nobody measured what one frame sends, so each round could bring the crash back.

## The rules

1. **Nothing big reaches the card in one frame.** Pictures, programs, shapes and the first draw go in portions (`rush-render/look/layIn.ts`), and the next portion waits until the card has finished the last (`breathe`).
2. **Everything his first view shows is ready before the loading card goes**, including what came to the street during the loading.
3. **A cut, a jump or a lens that glides over the town** that needs more than `BREATH` of new shapes and pictures together is laid first; the picture before it stays until then.
4. **A card taken away is laid again the same way**, behind the loading card or the still picture; never by simply drawing on.
5. **The phone gate decides, not an opinion.** `npm run life:phone-gate` opens LIFE as a phone on High for both clubs on every pull request, measures every frame, takes the card away on purpose, and refuses the update when a limit is passed. It is part of the required checks: no merge and no upload past it. It also plays the films he sees on the way (a small thing won, a found packet, a mood cut, a day going by) and measures what each hands over and what the card holds in it.
6. **The limits only go down.** They live in `scripts/qa/life-phone-limits.mjs`. A round that does not fit is made lighter. A limit is never raised, and the gate never skipped, to let a round pass.
7. **Lowering the quality is the backup, not the answer.** It did not stop this crash.
8. **A crash report comes first.** Before any LIFE picture round is merged, the reports of the live version are read (`life-reports`). While an unexplained crash of that version is open, only its repair is merged.
9. **A crash the gate did not catch adds a case to the gate**, in the same pull request as its repair.

10. **His first whole picture is drawn behind the loading card**, and the card is watched for a moment (`STANDS_MS`) before the loading card goes.
11. **A phone that fell once holds less from that second on**, not only at its next opening (`stream.hold`, `cold.tighten`): what is far gives first, what he stands beside keeps all of its own.
12. **A place he leaves is given back in the dark of the night turn** (`stage.tidy`), before the next place comes.

13. **After a fall the card gets time, and less than it fell under** (`rush-render/look/calm.ts`). After a second fall within half a minute nothing is sent until it is over: Safari's engine closes the page at the third (WebKit r269703). The gate takes the card twice (`hapoel-card-twice`).
14. **A canvas painted once is put down when its picture is on the card** (`look/painted.ts`, `still`). On a phone a canvas lives in the same graphics process.
15. **The loading asks for less than the street**: its pictures rise to their full sharpness when the street has stood for a while (`LOADING`, `RISE_MS`).
16. **No picture is outside the ceiling, whatever form it came in** (`look/stream.ts`). A phone reads its packed copies with a helper that has to arrive and answer in twelve seconds. When it does not, every model comes with the desk's own files, and those were neither sized nor counted on a phone: 554 MB stood under a ceiling of 190. They are now sized, counted and put down like the rest. The gate plays once without the helper (`hapoel-plain-pictures`). Found because the gate refused PR 1057 on a slow runner: a refusal that passes on a second try is read before it is tried again.
17. **A portion's pictures go up before it is drawn** (`look/layIn.ts`, `pictures`). A thing drawn before its picture is on the card takes it along whole, and twenty things take twenty: 25 MB in one frame.

18. **Everybody who comes into one picture counts together, and so does everything the lens showed right after a laying** (`stage.ts → lastLook, TOGETHER, frameSent`). The film of the night cut to another street, all its people and its shops were new at once, and 17.8 MB went up in one frame. Who was in the last picture is still never taken apart; who comes into it comes whole, the nearest first, and the rest a picture later. No other list takes a mesh of a person out of a picture (`cold.ts → mayWait`). The heaviest frame of that case went from 17.8 MB to 8.4 (the loading), and to 4.3 in play.

**30.12.2026 (reports 20261230120352 and 20261230120725).** The live version lost the card at the end of the loading and again a quarter of a second after the street showed, on the light rungs too, and then the page was closed. What the engine does at the third fall was not known to us, so the street was sent again at once, whole. What was not known either is where in the loading it fell: a fall now writes down its step, its programs and its megabytes.

**28.12.2026, the same afternoon (report 20261228140648).** The first repair held the opening, and the page closed six minutes later, as a night went by. Three gaps: the portions counted shapes and not pictures, only a lens that jumped was asked, and a card that had fallen went on being filled to the full ceiling. Rules 3 and 10 to 12 close them; the gate plays a night turn, and its limits went down.

What the gate cannot know: the memory of a real iPhone and its heat. It proves the amounts, not the phone; the live version's own reports (rule 8) are the second half.

Held by `tests/life-lay-in.test.ts`, `tests/life-phone-gate.test.ts` and the `phone` job in `.github/workflows/ci.yml`. The ceiling on what is held: [life-phone-card](life-phone-card.md).
