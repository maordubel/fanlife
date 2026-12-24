/** `say(key)`: the word in his language; `dir`: his reading direction, on the words only (the street and the buttons keep their places) */
export const markup=(say,dir)=>`<style>
*{box-sizing:border-box;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent}
 :host{display:block;position:relative;isolation:isolate;width:100%;height:100dvh;outline:none;direction:ltr;margin:0;background:#10121b;color:#fff4dc;font:bold 15px Arial,sans-serif;overflow:hidden;--team:var(--lg-navy);--ink:var(--lg-cream)}
canvas,.scene{position:absolute;inset:0;width:100%;height:100%;display:block}
.scene{pointer-events:none;background:linear-gradient(#050912de,transparent 23%,transparent 73%,#050912bb)}
button,select{pointer-events:auto;font:inherit;color:inherit;background:#0a101dec;border:1px solid #fff4;cursor:pointer;border-radius:10px;padding:12px 16px;min-height:48px;min-width:48px}
button:active,button.down{transform:scale(.94);background:var(--team);color:var(--ink)}
header,footer{position:absolute;display:flex;align-items:center;gap:8px;left:max(3%,env(safe-area-inset-left));right:max(3%,env(safe-area-inset-right))}
header{top:max(14px,env(safe-area-inset-top));justify-content:space-between}
footer{bottom:max(15px,env(safe-area-inset-bottom));justify-content:flex-end}
.brand{font:italic 1000 26px Arial;letter-spacing:-1px;border-left:6px solid var(--team);padding-left:9px;white-space:nowrap}
small{display:block;font:800 11px Arial;letter-spacing:1.6px;color:#ffe4ad;text-transform:uppercase;margin-bottom:3px}
#clubs{max-width:31vw;font-size:13px;margin-left:auto}
#pause{width:48px;padding:0}
#mission{position:absolute;top:17px;left:50%;transform:translateX(-50%);width:min(35%,420px);text-align:center;text-shadow:0 2px 6px black;font-size:15px}
.bar{margin:7px auto;height:5px;border-radius:4px;background:#ffffff42;overflow:hidden}
.bar i{display:block;height:100%;background:#ffde9a}
#warning{position:absolute;top:19%;left:50%;transform:translateX(-50%);font-size:13px;background:#08121fe8;border-radius:5px;padding:7px 13px;text-align:center;white-space:nowrap}
#warning:empty{display:none}
#start{position:absolute;left:6%;top:23%;text-shadow:0 3px 12px #000;width:min(550px,68%);background:radial-gradient(closest-side,#070a11cd,transparent)}
h1{font:italic 1000 clamp(58px,8vw,130px)/.87 Arial;letter-spacing:-.07em;margin:10px 0 15px}
p{font-size:clamp(14px,1.35vw,22px);line-height:1.45;max-width:410px;margin:12px 0 20px}
.primary{color:#121724;background:#fff2d6;padding:14px 28px;border:none;text-transform:uppercase;letter-spacing:.5px}
#start button{margin-block:0 6px;margin-inline:0 8px}
#move{position:relative;pointer-events:auto;width:104px;height:104px;flex-shrink:0;border-radius:50%;background:#070e1c66;border:1px solid #fffa;display:grid;place-items:center;margin-right:auto}
#move b{display:block;width:47%;height:47%;background:#fff5daab;border:2px solid #fff2d9;border-radius:50%}
footer button{min-width:94px;font-size:17px;padding:10px 15px;box-shadow:0 3px 12px #0004}
footer small{letter-spacing:.7px;font-size:10px;color:inherit}
#flare{background:var(--team);color:var(--ink)}
#energy{margin:4px 0 0}
#hint{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);font-size:12px;text-align:center;text-shadow:0 1px 3px black}
[hidden]{display:none!important}
@media(max-height:520px){header{top:8px}.brand{font-size:18px}#mission{font-size:12px;top:10px}#clubs{max-width:23%;font-size:12px;padding:7px}footer{bottom:8px}#move{width:78px;height:78px}#hint{display:none}#start{top:21%}h1{font-size:46px;margin:4px 0}p{margin:8px 0 12px;max-width:330px}footer button{font-size:15px;min-width:78px}}
@media(max-aspect-ratio:11/10){#mission{top:84px;width:86%}#warning{top:160px;max-width:94%;white-space:normal}#start{top:24%;width:90%}.brand{font-size:18px}#clubs{max-width:42%;padding:5px}#hint{display:none}footer button{min-width:65px;font-size:15px}#move{width:90px;height:90px}footer{bottom:max(4%,env(safe-area-inset-bottom))}h1{font-size:54px}}
</style>
<canvas id="world"></canvas><div class="scene">
<header><div class="brand"><small>LIFE / 01</small><span dir="${dir}">${say('march.title')}</span></div><select id="clubs" aria-label="${say('march.club')}"></select><button id="pause" aria-label="${say('stand.pause')}" hidden>Ⅱ</button><button id="leave" aria-label="${say('back')}">×</button></header>
<div id="mission" dir="${dir}" hidden><small id="meter"></small><span id="objective"></span><div class="bar"><i id="progress"></i></div><div id="risk" hidden><i></i></div></div>
<div id="warning" dir="${dir}" role="status"></div>
<div id="start" dir="${dir}" role="status"><small id="act">${say('march.when')}</small><h1 id="title">${say('march.title')}</h1><p id="copy">${say('march.copy')}</p><button id="go" disabled class="primary">${say('march.go')}</button><button id="again" hidden>${say('march.restart')}</button><button id="back">${say('back')}</button></div>
<footer hidden id="controls"><div id="move" aria-label="${say('march.move')}"><b></b></div><button id="sprint"><small id="hold" dir="${dir}">${say('march.hold.key')}</small>${say('march.sprint')}<div class="bar" id="energy"><i></i></div></button><button id="flare"><small id="fireKey">F</small><span dir="${dir}">${say('march.flare')}</span></button></footer>
<div id="hint" dir="${dir}">${say('march.keys')}</div></div>
<style>
#risk{height:6px;border-radius:4px;overflow:hidden;background:#1a202b}#risk i{display:block;height:100%;background:#ff7052}
#leave{width:44px;font-size:23px;padding:0}
#clubs[hidden]+#pause{margin-left:auto}
#start{padding:10px 0}
#start p{background:linear-gradient(90deg,#090e1ac9,transparent);padding:6px 6px 6px 0}
#start[dir=rtl] p{background:linear-gradient(-90deg,#090e1ac9,transparent);padding:6px 6px 6px 0}
#go:disabled{opacity:.5}
#warning{font-size:clamp(12px,1.3vw,16px)}
#hint{pointer-events:none}
@media(pointer:coarse){#hint{display:none}}
@media(max-height:500px){#start{top:14%}#start p{font-size:13px;margin:6px 0}#start button{padding:8px 12px;font-size:13px}#warning{top:21%}#controls button{min-width:76px}#controls{gap:5px}}
@media(max-width:500px){header{gap:4px}.brand{font-size:16px}#pause,#leave{width:40px}#mission{top:70px}#warning{top:135px}#start{top:20%}#clubs{max-width:35vw}footer button{padding:10px 7px}}
</style>`
