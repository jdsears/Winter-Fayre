// The site's stylesheet, served as one file (/styles/site.<hash>.css)
// so the page's Content-Security-Policy needs no inline styles beyond the
// small block that carries the colours (server/render/layout.js).
//
// The phone comes first: every control at least 44px, body text at least
// 16px, one column of tiles on a phone, nothing wider than the screen,
// and the safe areas kept clear. The games' full-screen stage and its
// panels are here too, with the penalty shootout's section.

import { SECTION_CSS as SHOOTOUT_CSS } from '../../client/shootout/section.js'

const BASE_CSS = `*{box-sizing:border-box}[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:var(--primary-deep);color:#fff;font-family:var(--body);font-size:17px;line-height:1.6;overflow-x:hidden;-webkit-font-smoothing:antialiased}
.page{position:relative;overflow-x:clip;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
.page>main{flex:1}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.wrap{max-width:1040px;margin:0 auto;padding:0 max(22px,env(safe-area-inset-right)) 0 max(22px,env(safe-area-inset-left))}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
.band{--fg:#fff;--mut:var(--on-primary-muted);--acc:var(--accent);--rule:#ffffff33;background:var(--primary);color:var(--fg);padding:44px 0;position:relative}
.band.deep{background:var(--primary-deep)}
.band.white{--fg:var(--ink);--mut:var(--on-light-muted);--acc:var(--primary);--rule:var(--rule-light);background:#fff}
.band.stripes{background-image:repeating-linear-gradient(100deg,#ffffff08 0 90px,transparent 90px 180px)}
.band a{color:var(--acc)}
h1,h2,h3{font-family:var(--display);font-weight:800;text-transform:uppercase;line-height:.95;margin:0;text-wrap:balance;letter-spacing:.005em;overflow-wrap:normal}
h2{font-size:clamp(38px,9vw,64px);margin-bottom:14px}
h1 em,h2 em{font-style:normal;color:var(--accent)}
.white h1 em,.white h2 em{color:var(--primary);background:linear-gradient(transparent 62%,var(--accent) 62% 92%,transparent 92%);padding:0 .08em}
p{margin:0 0 14px;max-width:60ch}
.lede{font-size:19px;color:var(--mut)}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-family:var(--display);font-weight:700;letter-spacing:.18em;text-transform:uppercase;font-size:16px;color:var(--acc);margin-bottom:12px}
.eyebrow::before{content:"";width:28px;height:3px;background:var(--accent)}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 26px;border-radius:999px;font-weight:700;text-decoration:none;font-size:17px;font-family:var(--body);cursor:pointer}
.btn.y{background:var(--accent);color:var(--ink)!important;box-shadow:0 8px 24px #0003;border:0}
.btn.o{border:2px solid #ffffff80;color:#fff!important;background:transparent}
.btn.o.dark{border-color:var(--primary);color:var(--primary)!important}
.mail{display:inline-flex;align-items:center;min-height:44px;max-width:100%;overflow-wrap:anywhere;font-weight:700}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
.hint{color:var(--mut);font-size:16px;margin:10px auto 0}
.hint.left{text-align:left;margin:12px 0 0}
.bar{position:sticky;top:0;z-index:6;background:var(--bar);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:3px solid var(--accent);padding-top:env(safe-area-inset-top)}
.bar .wrap{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:58px;padding-top:6px;padding-bottom:6px}
.bar .home{display:inline-flex;align-items:center;min-height:44px;color:#fff;text-decoration:none}
.bn{font-family:var(--display);font-weight:800;letter-spacing:.05em;text-transform:uppercase;font-size:20px;line-height:1}
.bn b{color:var(--accent);font-weight:800}
.bar-play{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:var(--accent);color:var(--ink);text-decoration:none;font-family:var(--display);font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:16px;line-height:1;white-space:nowrap;box-shadow:0 4px 14px #0003}
.hero{position:relative;padding:30px 0 0;background:linear-gradient(175deg,var(--primary-light) 0%,var(--primary) 46%,var(--primary-deep) 100%);overflow:hidden}
.hero .wrap{position:relative;z-index:1}
.wm{font-family:var(--display);font-weight:700;letter-spacing:.16em;font-size:17px;color:var(--ice);text-transform:uppercase}
.host{display:flex;align-items:center;gap:14px}
.host span{min-width:0}
.crest{display:block;flex:none;height:auto;border-radius:14%;box-shadow:0 8px 22px #0006}
.hero h1{font-size:clamp(46px,13.5vw,104px);line-height:.9;margin:10px 0 14px}
.hero p{font-size:19px;color:var(--on-primary-soft);max-width:44ch;margin-bottom:0}
.snow{display:block;width:100%;height:84px;margin-top:6px}
.snow .sfi{stroke:var(--ice)}.snow .sfg{stroke:var(--accent)}.snow .sfw{stroke:#fff}.snow .sg{fill:var(--accent)}.snow .sw{fill:#fff}
.arcade{padding-top:38px}
footer{background:var(--primary-deep);color:var(--on-primary-muted);padding:28px 0 calc(36px + env(safe-area-inset-bottom));font-size:16px;border-top:6px solid var(--accent)}
footer p{margin-bottom:6px}
footer b{color:#fff;font-family:var(--display);font-size:22px;letter-spacing:.04em;text-transform:uppercase}
footer a{color:var(--accent)}
footer .fl{display:flex;flex-wrap:wrap;gap:0 22px}
.empty{min-height:60vh;display:grid;place-items:center;text-align:center;padding:40px 0}
.empty p{margin-left:auto;margin-right:auto}
.empty .cta{justify-content:center}
.art{font-size:clamp(38px,9vw,64px);margin:4px 0 14px;overflow-wrap:break-word}
.report{padding-top:36px}
.report .wrap{max-width:780px}
.report .art{color:var(--ink)}
.prose{margin-top:18px}
.prose h2{font-size:clamp(28px,7vw,40px);margin:28px 0 10px;color:var(--ink)}
.prose p,.prose li{color:var(--ink);max-width:65ch}
.prose ul{padding-left:1.3em;margin:0 0 14px}
.prose li{margin-bottom:6px}
.updated{color:var(--mut);font-size:16px}
.nums h1{color:var(--ink)}
.nums h2{font-size:clamp(26px,6vw,36px);margin:30px 0 10px;color:var(--ink)}
.nums p{color:var(--ink)}
.numgrid{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px}
.num{background:var(--tint);border:1px solid var(--rule-light);border-radius:16px;padding:16px 18px;color:var(--ink);font-size:17px;line-height:1.5}
.num .nl{display:block;font-family:var(--display);font-weight:800;font-size:20px;letter-spacing:.06em;text-transform:uppercase;color:var(--primary);margin-bottom:4px}
.num b{font-family:var(--display);font-weight:800;font-size:34px;line-height:1;margin-right:4px}
.fbw{font-size:20px}
.fbc{font-family:var(--display);font-weight:800;font-size:34px;letter-spacing:.08em;background:var(--accent);color:var(--ink);padding:2px 10px;border-radius:8px}
.tw{overflow-x:auto;-webkit-overflow-scrolling:touch}
.nums table{border-collapse:collapse;width:100%;max-width:640px;color:var(--ink);font-size:17px}
.nums th,.nums td{text-align:left;padding:9px 12px 9px 0;border-bottom:1px solid var(--rule-light);vertical-align:middle}
.nums thead th{font-size:16px;color:var(--on-light-muted)}
.nums tbody th{font-weight:700}
.nums td.meter{width:38%}
.nums meter{width:100%;height:12px}
.nums .btn{margin-top:26px}
.nums h3{font-size:26px;margin:22px 0 6px;color:var(--primary)}
.nums form{margin:0}
.nums .btn.off{margin:0;min-height:44px;padding:0 16px;font-size:16px;background:#fff}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`

// The Sports Fund Appeal on the arcade page (render/appeal.js): the PSA's
// own plum and gold, a part of the story to a card, one column on a
// phone and two from 900. Every line is 16 pixels or more. The story's
// picture (.st-stage) opens the page: a winter's night with the five
// things drawn in gold, which the page's script fills with the 3D where
// a phone can draw it (client/story), marking the page's lead .s3d. Then
// the picture is pinned to the top of the screen and the heading and the
// cards scroll by beneath it, in one column.
const APPEAL_CSS = `.story{position:relative;background:linear-gradient(178deg,#2f1a2c 0%,#5c3351 22%,#4b2a43 68%,#241524 100%);color:#fff;padding:44px 0 40px;overflow:hidden}
.story .wrap{position:relative;z-index:1}
.st-eye{display:flex;align-items:center;justify-content:center;gap:14px;margin:0;font-family:var(--display);font-weight:700;letter-spacing:.3em;font-size:16px;text-transform:uppercase;color:var(--accent);text-align:center}
.st-eye::before,.st-eye::after{content:"";flex:none;height:2px;width:30px;background:var(--accent);opacity:.85}
.story h2{font-size:clamp(38px,10.6vw,80px);text-align:center;margin:14px 0 14px}
.story h2 em{display:block}
.st-lede{font-size:19px;line-height:1.5;color:#ffffffe0;text-align:center;max-width:34ch;margin:0 auto}
.beats{list-style:none;margin:30px auto 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:18px;max-width:560px}
.beat{min-width:0;background:#1b0d1ab3;border:1px solid #ffffff2b;border-radius:22px;padding:22px 20px 18px;box-shadow:0 14px 40px #0004}
.beat-i{display:block;color:var(--accent)}
.beat>.beat-i{margin-bottom:10px}
.beat h3{font-size:32px;margin:0 0 10px}
.beat p{font-size:18px;line-height:1.5;color:#ffffffe6;margin:0 0 10px}
.beat-k{font-family:var(--display);font-weight:800;font-size:28px!important;line-height:1.05!important;text-transform:uppercase;color:var(--accent)!important;margin:14px 0 4px!important}
.fund{list-style:none;margin:14px 0 12px;padding:0;display:grid;gap:16px}
.fund li{display:grid;grid-template-columns:56px minmax(0,1fr);gap:14px;align-items:start}
.fund-t{display:block;min-width:0}
.fund-t b{display:block;font-family:var(--display);font-weight:800;font-size:23px;line-height:1.1;text-transform:uppercase;letter-spacing:.01em}
.fund-t .am{font-size:38px;line-height:.95;color:var(--accent);margin-bottom:2px}
.fund-t span{display:block;font-size:17px;line-height:1.45;color:#ffffffd9;margin-top:4px}
.st-small{font-size:16px!important;color:#ffffffcc!important}
.give .btn{display:flex;width:100%;min-height:58px;font-size:20px;margin:14px 0 8px}
.st-to{font-family:var(--display);font-weight:700;font-size:18px!important;letter-spacing:.02em;text-align:center;color:#fff!important;overflow-wrap:anywhere}
.st-ch{margin-top:14px!important;padding-top:12px;border-top:1px solid #ffffff2b}
.st-next{text-align:center;margin:28px 0 0}
.arcade h2{font-size:clamp(34px,9vw,60px);margin:0 0 18px}
.skip{position:absolute;left:12px;top:-80px;z-index:20;display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:var(--accent);color:var(--ink);font-weight:700;text-decoration:none}
.skip:focus{top:12px}
.gs-appeal{margin:14px 0 0;padding-top:12px;border-top:1px solid #ffffff2b;font-size:16px;line-height:1.45;color:#ffffffd9;text-align:center}
.gs-appeal a{display:flex;align-items:center;justify-content:center;min-height:44px;width:max-content;max-width:100%;margin:0 auto;padding:0 12px;color:var(--accent);font-weight:700}
.appeal-line{margin:18px 0 0;font-size:16px;line-height:1.5;color:var(--on-primary-soft)}
.appeal-line a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-weight:700}
.lead{position:relative}
.st-stage{position:relative;display:flex;align-items:center;justify-content:center;height:44vh;height:44svh;min-height:230px;max-height:440px;overflow:hidden;background:linear-gradient(#0b1322 0%,#1a2a47 50%,#33305c 82%,#4d2f5c 100%)}
.st-stage .snow{position:absolute;left:0;right:0;bottom:0;width:100%;height:84px;margin:0;pointer-events:none}
.st-still{display:flex;align-items:center;justify-content:center;gap:clamp(6px,2.6vw,26px);padding:0 12px 46px;color:var(--accent)}
.st-still .beat-i{flex:none;width:clamp(44px,13vw,88px);height:auto}
.s3d .st-stage{position:sticky;top:0;z-index:3;box-shadow:0 16px 28px #0c1626e6}
.st-stage.on::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(#0c162600,#0c1626d9);pointer-events:none}
.st-canvas{position:absolute;left:0;top:0;display:block;width:100%;height:100%;opacity:0;transition:opacity .7s ease}
.st-stage.on .st-canvas{opacity:1}
.st-cap{position:absolute;z-index:1;left:max(14px,env(safe-area-inset-left));right:max(14px,env(safe-area-inset-right));bottom:12px;margin:0;max-width:none;display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;font-family:var(--display);font-weight:800;text-transform:uppercase;font-size:26px;line-height:1.05;color:#fff;text-shadow:0 2px 10px #000c}
.st-cap[hidden]{display:none}
.st-cap .k{flex-basis:100%;font-weight:700;font-size:16px;line-height:1.3;letter-spacing:.18em;color:var(--accent)}
.st-cap .am{color:var(--accent)}
.st-cap .k:empty,.st-cap .am:empty{display:none}
.hero .hero-two{margin:0 0 10px}
.hero-two b{font-family:var(--display);font-weight:800;text-transform:uppercase;font-size:1.3em;line-height:1;letter-spacing:.02em;color:var(--accent);margin-right:4px}
.hero .hero-cue{display:flex;align-items:center;gap:12px;margin:18px 0 0;font-weight:700;color:#fff}
.hero-cue::after{content:"";flex:none;width:11px;height:11px;margin-top:-6px;border-right:3px solid var(--accent);border-bottom:3px solid var(--accent);transform:rotate(45deg);animation:cue 1.6s ease-in-out infinite}
@keyframes cue{50%{transform:translateY(6px) rotate(45deg)}}
@media (prefers-reduced-motion:reduce){.hero-cue::after{animation:none}.st-canvas{transition:none}}
@media (max-height:480px){.st-stage{height:130px;min-height:0}.s3d .st-stage{position:relative}}
@media (min-width:900px){.beats{max-width:1040px;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}.st-lede{font-size:21px}
.s3d .beats{max-width:560px;grid-template-columns:minmax(0,1fr)}
.st-stage{max-width:1040px;margin:12px auto 0;border-radius:22px}
.s3d .st-stage{top:12px}
.st-cap{font-size:32px;left:22px;right:22px;bottom:18px}}`

// The arcade's tiles: one column on a phone, two from 560 and three from 900.
const TILES_CSS = `.gts{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
@media (min-width:560px){.gts{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:900px){.gts{grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}}
.gt a{display:flex;flex-direction:column;height:100%;border-radius:22px;overflow:hidden;background:#fff;color:var(--ink);text-decoration:none;box-shadow:0 14px 34px var(--deep-shadow);transition:transform .15s ease}
.gt a:hover,.gt a:focus-visible{transform:translateY(-4px)}
.gt svg{display:block;width:100%;height:auto;aspect-ratio:16/9;background:var(--primary-deep)}
.gt .gtx{font-family:var(--display);font-weight:800;font-size:44px}
.gt-b{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:16px 18px 18px;flex:1}
.gt-t{font-family:var(--display);font-weight:800;font-size:34px;line-height:1;text-transform:uppercase}
.gt-p{color:var(--on-light-muted)}
.gt-w{font-weight:700;color:var(--primary);margin-bottom:10px}
.gt-w+.gt-f{margin-top:-6px}
.gt-f{color:#8a5a00}
.gt .btn{margin-top:auto;align-self:stretch}
@media (prefers-reduced-motion:reduce){.gt a{transition:none}.gt a:hover,.gt a:focus-visible{transform:none}}`

// The games' full-screen stage (client/games/stage.js), its finish panel
// and the leaderboard in it.
const STAGE_CSS = `.gs-open{overflow:hidden}
.gs{position:fixed;inset:0;z-index:2147483000;height:100%;height:100dvh;overflow:hidden;background:var(--primary-deep);color:#fff;font-size:16px;line-height:1.4;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.gs{touch-action:none;-webkit-touch-callout:none}
.gs-end,.hh-pick{touch-action:pan-y}
.gs-open body{overflow:hidden;overscroll-behavior:none}
.gs [hidden]{display:none!important}
.gs p,.gs h2{margin:0;max-width:none}
.gs-pitch{position:absolute;inset:0;outline:none;touch-action:none;cursor:pointer}
.gs-pitch:focus-visible{box-shadow:inset 0 0 0 4px var(--accent)}
.gs-pitch canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.gs-fx{pointer-events:none}
.gs-top{position:absolute;left:0;right:0;top:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 10px max(12px,env(safe-area-inset-left));background:linear-gradient(#0008,#0000);pointer-events:none}
.gs-hud{display:flex;gap:14px;font-size:16px;white-space:nowrap}
.gs-hud b{font-family:var(--display);font-weight:800;font-size:30px;line-height:1;color:var(--accent);margin-right:2px}
.gs-btns{display:flex;gap:6px;margin-left:auto;pointer-events:auto}
.gs-b{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:0 10px;border-radius:999px;border:2px solid #ffffff73;background:#0e172999;color:#fff;font:700 16px/1 var(--body);text-decoration:none;cursor:pointer;touch-action:manipulation}
.gs-on{padding:2px 7px;border-radius:999px;background:#ffffff26;font-size:16px}
.gs-b[aria-checked=true] .gs-on{background:var(--accent);color:var(--ink)}
.gs :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.gs-note{position:absolute;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 100px);transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:6px 14px;border-radius:999px;background:#0e1729cc;border:2px solid var(--ice);font:700 18px/1.2 var(--body);white-space:nowrap;pointer-events:none}
.gs-arrow{position:relative;display:block;height:14px;width:26px}
.gs-arrow.n2{width:40px}.gs-arrow.n3{width:54px}
.gs-arrow::before{content:"";position:absolute;left:0;right:6px;top:5px;height:4px;border-radius:2px;background:var(--accent)}
.gs-arrow::after{content:"";position:absolute;right:0;top:0;border-left:11px solid var(--accent);border-top:7px solid transparent;border-bottom:7px solid transparent}
.gs-arrow.l{transform:scaleX(-1)}
@media (min-width:560px){.gs-note{top:calc(max(10px,env(safe-area-inset-top)) + 56px)}}
@media (max-height:520px){.gs-note{top:calc(max(10px,env(safe-area-inset-top)) + 54px);left:auto;right:max(12px,env(safe-area-inset-right));transform:none}}
.gs-big{position:absolute;left:0;right:0;top:84px;text-align:center;font-family:var(--display);font-weight:800;font-size:120px;line-height:1;color:#fff;text-shadow:0 5px 0 var(--ink),0 8px 24px #0006;pointer-events:none}
.gs-big.pop{animation:gs-pop .22s ease-out}
@keyframes gs-pop{0%{transform:scale(1.28);color:var(--accent)}100%{transform:scale(1)}}
.gs-prompt{position:absolute;left:0;right:0;top:62%;padding:0 12px;text-align:center;font-family:var(--display);font-weight:800;font-size:34px;line-height:1.05;letter-spacing:.04em;text-transform:uppercase;text-shadow:0 3px 0 var(--ink),0 6px 18px #0008;pointer-events:none;animation:gs-beat 1.4s ease-in-out infinite}
@keyframes gs-beat{50%{opacity:.55}}
.gs-banner{position:absolute;left:0;right:0;top:36%;text-align:center;font-family:var(--display);font-weight:800;font-size:110px;line-height:1;color:var(--accent);text-shadow:0 6px 0 var(--ink),0 10px 30px #0008;pointer-events:none}
.gs-banner.in{animation:gs-in .9s cubic-bezier(.2,1.4,.4,1) both}
@keyframes gs-in{0%{transform:scale(.4) rotate(-6deg);opacity:0}25%{opacity:1}80%{transform:scale(1) rotate(-3deg);opacity:1}100%{transform:scale(1.1) rotate(-3deg);opacity:0}}
.gs-end{position:absolute;left:50%;bottom:max(20px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(420px,calc(100% - 24px));padding:20px 18px 18px;border-radius:22px;background:#0e1729e6;border:2px solid var(--accent);box-shadow:0 18px 50px #0008;text-align:center;display:flex;flex-direction:column;gap:12px;animation:gs-up .28s ease-out both}
@keyframes gs-up{0%{transform:translate(-50%,24px);opacity:0}}
.gs-end-t{font-family:var(--display);font-weight:800;font-size:44px;line-height:1;text-transform:uppercase;color:var(--accent)}
.gs-end-l{font-size:18px}
.gs-end .btn{justify-content:center;text-align:center;min-height:50px}
.gs-end>.btn{font-size:20px}
.gs-more{display:flex;gap:10px}
.gs-more .btn{flex:1;padding-left:10px;padding-right:10px}
.gs-extra:empty{display:none}
.gs-prize{display:flex;flex-direction:column;gap:2px;margin:0;padding:10px 14px;border-radius:14px;background:#ffffff1a;font-size:16px;line-height:1.35}
.gs-prize.won{background:var(--accent);color:var(--ink);font-size:18px;font-weight:700;box-shadow:0 0 0 3px #fff,0 8px 24px #0006}
.gs-prize.won b{font-family:var(--display);font-weight:800;font-size:28px;line-height:1.05;text-transform:uppercase}
.gs-prize .t{font-weight:400;font-size:16px}
.gs-prize.had{background:#ffffff1a;font-size:16px}
.gs-prize.had b{font-family:var(--display);font-weight:800;font-size:22px;line-height:1.1;text-transform:uppercase}
.gs-given{align-self:center;min-height:44px;margin-top:8px;padding:0 18px;border-radius:999px;border:2px solid var(--ink);background:transparent;color:var(--ink);font:700 16px var(--body);cursor:pointer}
.gs-fb{margin:0 0 10px;padding:10px 14px;border-radius:14px;border:2px solid var(--accent);font-size:16px;line-height:1.4;text-align:center}
.gs-fb.mine,.gs-fb.won{background:var(--accent);color:var(--ink);font-weight:700;font-size:18px}
.mine{margin:0 0 16px}
.mine-fb{margin:0 0 16px}
.gs-end{max-height:calc(100dvh - 76px);overflow-y:auto;overscroll-behavior:contain}
.gs-extra{display:flex;flex-direction:column;gap:10px}
.gs-lbf{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px}
.gs-lbf label{font-weight:700}
.gs-lbf input{width:92px;min-height:50px;margin-left:6px;border-radius:12px;border:2px solid var(--accent);background:#fff;color:var(--ink);font:800 28px/1 var(--display);letter-spacing:.14em;text-align:center;text-transform:uppercase;-webkit-user-select:text;user-select:text}
.gs-lbf .btn{flex:1 1 180px;padding:0 14px;min-height:50px;border:0;font-family:var(--body);cursor:pointer}
.gs-lbf .btn[disabled]{opacity:.6}
.gs-lbs{flex-basis:100%;min-height:0;margin:0;font-size:16px}
.gs-lbs:empty{display:none}
.gs-lbw{display:flex;flex-direction:column;gap:6px}
.gs-lbw p{margin:0;max-width:none}
.gs-lbh{font-family:var(--display);font-weight:800;font-size:22px;letter-spacing:.04em;text-transform:uppercase;color:var(--accent)}
.gs-lbn{font-size:16px}
.gs-lb{list-style:none;margin:0;padding:0;columns:2;column-gap:18px;text-align:left;font-size:17px}
.gs-lb li{display:flex;gap:8px;align-items:baseline;padding:2px 6px;border-radius:6px;break-inside:avoid}
.gs-lb .n{width:1.6em;text-align:right;color:#ffffffa6}
.gs-lb .i{font-family:var(--display);font-weight:800;font-size:20px;letter-spacing:.1em}
.gs-lb .s{margin-left:auto;font-weight:700}
.gs-lb li.me{background:var(--accent);color:var(--ink)}
.gs-lb li.me .n{color:var(--ink)}
.gs-lbm{min-height:44px;padding:0 14px;border:0;background:none;color:#fff;font:700 16px/1 var(--body);text-decoration:underline;cursor:pointer}
.gs[data-reduced] .gs-prompt,.gs[data-reduced] .gs-banner.in,.gs[data-reduced] .gs-end{animation:none}
@media (max-height:520px){.gs-big{font-size:70px;top:60px}.gs-banner{font-size:70px}}`

// Head to head (client/headtohead/play.js), played with the phone held
// sideways.
const HEADS_CSS = `.hh .hh-pitch{cursor:default}
.hh-view{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.hh-top{align-items:flex-start;flex-wrap:nowrap;background:none;padding-top:max(6px,env(safe-area-inset-top))}
.hh-score{display:flex;align-items:center;gap:8px;margin:0 auto 0 0;padding:4px 12px;border-radius:999px;background:#0e1729d9;border:2px solid var(--accent);font:700 16px/1 var(--body);white-space:nowrap;pointer-events:none}
.hh-score b{font-family:var(--display);font-weight:800;font-size:30px;line-height:1;color:#fff;min-width:.6em;text-align:center}
.hh-score .hh-clock{color:var(--accent);min-width:1.5em;padding:0 8px;border-left:2px solid #ffffff40;border-right:2px solid #ffffff40}
.hh-pows{display:flex;gap:8px;margin:0 auto;pointer-events:auto}
.hh-pow{width:52px;height:52px;padding:0;border-radius:50%;border:3px solid var(--accent);background:#0e1729e6;cursor:pointer;touch-action:none;box-shadow:0 4px 14px #0006}
.hh-pow canvas{display:block;width:44px;height:44px;margin:auto}
.hh-pow[disabled]{border-color:#ffffff33;opacity:.35;box-shadow:none}
.hh-pow:active{transform:scale(.92)}
.hh-top .hh-score{margin:0}
@media (max-width:899px){.hh-top .gs-on{display:none}.hh-top .gs-b{padding:0 9px}.hh-top .gs-b[role=switch][aria-checked=true]{background:var(--accent);border-color:var(--accent);color:var(--ink)}.hh-top .gs-b[role=switch][aria-checked=false]{text-decoration:line-through;opacity:.75}}
@media (max-width:699px){.hh-score span{display:none}}
.hh-banner{top:22%;font-size:96px}
.hh-banner.sm{top:19%;font-size:44px}
.hh-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.hh-flash.on{animation:hh-flash .5s ease-out}
@keyframes hh-flash{0%{opacity:.75}100%{opacity:0}}
.gs[data-reduced] .hh-flash.on{animation:none}
.hh-prompt{top:44%}
.hh-pad{position:absolute;bottom:max(12px,env(safe-area-inset-bottom));display:flex;gap:12px;touch-action:none}
.hh-pad-l{left:max(14px,env(safe-area-inset-left))}
.hh-pad-r{right:max(14px,env(safe-area-inset-right))}
.hh-key{width:76px;height:76px;border-radius:50%;border:3px solid #ffffffb3;background:#0e172999;color:#fff;font:800 18px/1 var(--display);letter-spacing:.04em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer}
.hh-key.ar{font-size:26px}
.hh-pad-r{gap:10px;align-items:flex-end}
.hh-pad-r .hh-key{width:64px;height:64px;font-size:17px}
.hh-pad-r .hh-key[data-in=jump]{position:relative;width:88px;height:88px;font-size:22px;border-width:4px}
.hh-pad-r .hh-key[data-in=jump]::after{content:"";position:absolute;inset:-16px -14px -12px -6px;border-radius:50%}
.hh-key.on{background:var(--accent);border-color:var(--accent);color:var(--ink);transform:scale(.94)}
.hh.ended .hh-pad{display:none}
.hh-end{bottom:auto;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 24px));max-height:calc(100dvh - 16px);padding:14px 16px;gap:8px;animation:none}
.hh-end .gs-end-t{font-size:36px}
.hh-pick{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,calc(100% - 24px));max-height:calc(100dvh - 16px);overflow-y:auto;padding:14px 16px 16px;border-radius:22px;background:#0e1729f2;border:2px solid var(--accent);box-shadow:0 18px 50px #0008;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;z-index:2}
.hh-pick .gs-end-t{font-size:32px}
.hh-faces{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;width:100%}
.hh-face{aspect-ratio:1;min-width:44px;min-height:44px;padding:0;border-radius:16px;border:3px solid #ffffff40;background:#ffffff14;cursor:pointer;touch-action:manipulation}
.hh-face canvas{display:block;width:100%;height:100%}
.hh-face[aria-pressed=true]{border-color:var(--accent);background:var(--accent)}
.hh-pick .btn{min-width:200px}
@media (max-width:620px){.hh-faces{grid-template-columns:repeat(4,minmax(0,1fr))}}
.hh-turn{position:absolute;inset:0;z-index:3;display:none;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;text-align:center;background:var(--primary-deep)}
.hh-turn p{font-family:var(--display);font-weight:800;font-size:34px;line-height:1.05;text-transform:uppercase}
.hh-phone{width:64px;height:112px;border:5px solid #fff;border-radius:14px;animation:hh-turn 2.4s ease-in-out infinite}
@keyframes hh-turn{0%,25%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
.gs[data-reduced] .hh-phone{animation:none;transform:rotate(-90deg)}
@media (orientation:portrait){.hh-turn{display:flex}.hh-pad,.hh-top,.hh-prompt,.hh-banner{display:none}}
@media (min-width:900px) and (min-height:560px){.hh-key{width:64px;height:64px}.hh-pad-r .hh-key[data-in=jump]{width:76px;height:76px}}`

// A game's own page, with the flat version of the game where the 3D
// will not run.
const GAME_CSS = `.ku{margin:10px 0 0}
.band.game{padding-top:30px}
.band.game h2{margin-bottom:8px}
.band.game .lede{margin-bottom:8px}
.ku-stage{position:relative;width:min(100%,420px,calc(54vh * .75));width:min(100%,420px,calc(54svh * .75))}
.ku-stage .btn{position:absolute;left:50%;top:79%;transform:translate(-50%,-50%);white-space:nowrap;border:0}
.ku-pitch{display:block;width:100%;height:auto;aspect-ratio:3/4;border-radius:18px;border:3px solid var(--accent);touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;cursor:pointer}
.ku-count{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 12px;max-width:none;color:var(--on-primary-soft)}
.ku-count b{font-family:var(--display);font-weight:800;font-size:34px;line-height:1;color:var(--accent);font-variant-numeric:tabular-nums;margin-right:6px}
.ku-said{margin:8px 0 12px;max-width:none;color:#fff;font-weight:700}
.ku .btn{border:0}`

// The stall's TV screen (server/render/tv.js). Stacked on a phone; on a
// television the code is on the left and one leaderboard at a time is on
// the right, sized by the screen so it reads from across a hall: at 1920
// by 1080 the code is about 500 pixels square and a leaderboard row's
// letters are 45 pixels high. The appeal (.tvx) is a card in the PSA's
// plum and gold: stacked on a phone with its Donate button, and on a
// television the whole screen in its turn, with a code to scan.
// The football's line on the keepy-uppies board (.tvf) is never cut
// short: where its words are too long for one line (a winner with wide
// letters or a score in the hundreds) they go on to a second, evenly,
// and the board still fits with its ten rows.
// The screen is exactly the television's height and never taller
// (.js .tv is not let grow with what is in it, as other pages' main part
// is), so the snow at its foot and the appeal's turn are always where
// they belong. A leaderboard's rows are sized so that all ten fit under
// a line of what its scores count that has run on to a second line, as
// four of the seven do at 1920 wide: their letters are 44 pixels there.
// Where the television draws 3D (.tvx.s3, set by client/story/screen.js)
// the appeal's story is behind its words: the picture shows clear on
// the left, between the headline at the top and one of the two lists at
// the foot, and is darkened under the words and behind the code.
const TV_CSS = `.tv{position:relative;min-height:100vh;min-height:100dvh;display:grid;grid-template-columns:minmax(0,1fr);gap:28px;align-content:start;padding:28px max(22px,env(safe-area-inset-right)) 112px max(22px,env(safe-area-inset-left));background:linear-gradient(175deg,var(--primary-light) 0%,var(--primary) 40%,var(--primary-deep) 100%);overflow:hidden}
.tv .snow{position:absolute;left:0;right:0;bottom:0;height:84px;margin:0;pointer-events:none}
.tv p{margin:0;max-width:none}
.tvq{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;min-width:0}
.tvq .host{text-align:left;line-height:1.3}
.tvh{font-family:var(--display);font-weight:800;text-transform:uppercase;line-height:.9;font-size:clamp(56px,17vw,96px)}
.tvh em{font-style:normal;color:var(--accent)}
.tvcode{width:min(100%,420px);padding:14px;border-radius:26px;background:#fff;box-shadow:0 18px 50px #0006}
.tvcode svg{display:block;width:100%;height:auto}
.tva{font-family:var(--display);font-weight:700;font-size:clamp(20px,5.4vw,30px);line-height:1.15;letter-spacing:.02em;overflow-wrap:anywhere;color:var(--on-primary-soft)}
.tvr{display:flex;flex-direction:column;gap:14px;min-width:0}
.tvd{font-family:var(--display);font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-size:18px;line-height:1.3;color:var(--ice)}
.tvd b{color:#fff;font-weight:700}
.tvbs{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
.tvb{min-width:0;background:#0e1729cc;border:2px solid #ffffff2e;border-radius:22px;padding:18px 18px 14px}
.tvb h2{font-size:clamp(38px,10vw,56px);margin:0 0 2px;color:var(--accent)}
.tvc{color:var(--on-primary-muted);font-size:17px;padding-bottom:10px}
.tvc b{color:var(--ice);font-weight:700}
.tvf{margin:0 0 10px;padding:8px 12px;border-radius:12px;border:2px solid var(--accent);color:#fff;font-family:var(--display);font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:20px;line-height:1.2}
.tvf.won{background:var(--accent);color:var(--ink)}
.tvl{list-style:none;margin:0;padding:0}
.tvl li{display:flex;align-items:baseline;gap:14px;padding:5px 8px;border-radius:10px;font-family:var(--display);font-weight:800;font-size:30px;line-height:1.15}
.tvl li:nth-child(odd){background:#ffffff0f}
.tvl .n{width:1.5em;text-align:right;color:var(--ice)}
.tvl li:nth-child(-n+3) .n{color:var(--accent)}
.tvl .i{letter-spacing:.14em}
.tvl .s{margin-left:auto;font-variant-numeric:tabular-nums}
.tve{font-size:19px;color:var(--on-primary-soft)}
.tvp{display:none}
.tvx{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:20px;padding:22px 18px 20px;border-radius:22px;border:2px solid #ffffff2e;background:linear-gradient(170deg,#2f1a2c 0%,#5c3351 38%,#4b2a43 74%,#2a1728 100%);color:#fff}
.tvx-w{display:grid;gap:12px;min-width:0}
.tvx-eye{display:flex;align-items:center;gap:14px;font-family:var(--display);font-weight:700;letter-spacing:.22em;text-transform:uppercase;font-size:17px;line-height:1.2;color:var(--accent)}
.tvx-eye .crest{flex:none;width:72px;height:auto}
.tvx h2{font-size:clamp(34px,9.6vw,56px);line-height:.95;margin:0;text-wrap:balance}
.tvx h2 em{display:block;font-style:normal;color:var(--accent)}
.tvx-g{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0}
.tvx-t{font-family:var(--display);font-weight:700;letter-spacing:.18em;text-transform:uppercase;font-size:16px;line-height:1.3;color:var(--accent);padding:6px 0 8px}
.tvx-l{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.tvx-l li{display:flex;align-items:center;gap:12px;min-width:0;font-family:var(--display);font-weight:800;text-transform:uppercase;letter-spacing:.01em;font-size:22px;line-height:1.1}
.tvx-l .beat-i{flex:none;width:40px;height:40px;color:var(--accent)}
.tvx-ch{font-size:16px;line-height:1.4;color:#ffffffcc;padding-top:4px}
.tvx-q{display:grid;gap:12px;justify-items:center;text-align:center;min-width:0}
.tvx-s,.tvx .tvcode{display:none}
.tvx-s em{font-style:normal;color:var(--accent)}
.tvx-b{display:flex;width:100%;min-height:58px;font-size:20px}
.tvx-a{font-family:var(--display);font-weight:700;font-size:18px;line-height:1.2;letter-spacing:.02em;overflow-wrap:anywhere}
.tvx-c{display:none}
@media (min-width:1000px) and (orientation:landscape){
.tv{grid-template-columns:38fr 62fr;gap:4vw;align-items:center;align-content:center;padding:3.4vh 4vw 9.4vh}
.tv .snow{height:7.6vh}
.js .tv{flex:none;height:100vh;height:100dvh;min-height:0}
.tvq{gap:1.6vh}
.tvq .wm{font-size:min(1.6vw,2.9vh);gap:1.2vw}
.tvq .crest{width:min(15vh,8.6vw)}
.tvh{font-size:min(5.2vw,9.6vh);white-space:nowrap}
.tvcode{width:min(100%,50vh,30vw);padding:1.6vh;border-radius:3vh}
.tva{font-size:min(2.1vw,3.8vh)}
.tvr{gap:1.6vh}
.tvd{font-size:min(1.5vw,2.7vh)}
.tvbs{grid-template-columns:repeat(2,minmax(0,1fr));gap:2vh 1.4vw}
.tvb{padding:2.2vh 2vw 1.8vh;border-radius:3vh}
.tvb h2{font-size:min(3vw,5.4vh)}
.tvc{font-size:min(1.2vw,2.2vh);padding-bottom:1vh}
.tvl li{font-size:min(1.7vw,3vh);padding:.2vh .8vw;gap:1vw}
.tve{font-size:min(1.4vw,2.6vh)}
.js .tvbs{grid-template-columns:minmax(0,1fr)}
.js .tvb{display:none}
.js .tvb.on{display:block;animation:tv-in .6s ease both}
.js .tvb h2{font-size:min(5vw,9vh)}
.js .tvc{font-size:min(1.7vw,3vh);padding-bottom:1.2vh}
.tvf{font-size:min(1.25vw,2.3vh);padding:.6vh 1vw;border-radius:1.4vh;margin-bottom:1vh}
.js .tvf{font-size:min(1.8vw,3.2vh);padding:.8vh 1.2vw;margin-bottom:1.2vh;text-wrap:balance}
.js .tvl li{font-size:min(2.334vw,4.15vh);padding:.28vh 1vw;gap:1.4vw}
.js .tvb.fb .tvl li{font-size:min(2.3vw,4.05vh);padding:.2vh 1vw}
.js .tve{font-size:min(2.1vw,3.8vh)}
.js .tvp{display:flex;justify-content:center;gap:1vw}
.tvp i{width:1.1vw;height:1.1vw;border-radius:50%;background:#ffffff40}
.tvp i.on{background:var(--accent)}
.tvx{grid-column:1/-1;grid-template-columns:58fr 42fr;gap:4vw;align-items:center;padding:4vh 3vw;border-radius:3vh}
.tvx-w{gap:1.5vh}
.tvx-eye{font-size:min(1.9vw,3.4vh);gap:1.3vw}
.tvx-eye .crest{width:min(12vh,6.8vw)}
.tvx h2{font-size:min(5.4vw,9.8vh);line-height:.92}
.tvx-g{grid-template-columns:repeat(2,minmax(0,1fr));gap:2vw;align-items:start;padding-top:1vh}
.tvx-t{font-size:min(1.45vw,2.6vh);padding:0 0 1.2vh}
.tvx-l{gap:1.3vh}
.tvx-l li{font-size:min(1.85vw,3.35vh);gap:.9vw}
.tvx-l .beat-i{width:min(3.4vw,6.1vh);height:min(3.4vw,6.1vh)}
.tvx-ch{font-size:min(1.2vw,2.2vh);padding-top:1.2vh}
.tvx-q{gap:1.6vh}
.tvx-s{display:block;font-family:var(--display);font-weight:800;text-transform:uppercase;line-height:.9;font-size:min(5.2vw,9.6vh);white-space:nowrap}
.tvx .tvcode{display:block}
.tvx-b{display:none}
.tvx-a{font-size:min(1.9vw,3.4vh)}
.js .tvx{position:absolute;inset:0;grid-column:auto;z-index:2;display:none;border:0;border-radius:0;padding:4.4vh 4vw 11vh}
.js .tvx.on{display:grid;animation:tv-fade .7s ease both}
.js .tvx.s3{align-items:stretch;background:#241524}
.js .tvx.s3 .tvx-c{display:block;position:absolute;inset:0;width:100%;height:100%}
.js .tvx.s3::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,#241524eb 0%,#241524d9 23%,#24152494 30%,#24152400 43%,#24152400 54%,#241524b8 70%,#241524f0 100%),linear-gradient(270deg,#241524eb 0%,#241524d1 26%,#24152400 50%)}
.js .tvx.s3 .tvx-w,.js .tvx.s3 .tvx-q{position:relative;z-index:2;text-shadow:0 .1vh .4vh #1a0e19cc,0 .3vh 2vh #1a0e19}
.js .tvx.s3 .tvx-w{display:flex;flex-direction:column}
.js .tvx.s3 .tvx-eye .crest{width:min(10vh,5.6vw)}
.js .tvx.s3 h2{font-size:min(3.5vw,6.3vh)}
.js .tvx.s3 .tvx-g{display:block;margin-top:auto;padding:0}
.js .tvx.s3 [data-tv-list]{display:none}
.js .tvx.s3 [data-tv-list].now{display:block;animation:tv-in .6s ease both}
.js .tvx.s3 .tvx-t{font-size:min(1.9vw,3.4vh)}
.js .tvx.s3 .tvx-l li{font-size:min(2.6vw,4.7vh);gap:1.1vw}
.js .tvx.s3 .tvx-l .beat-i{width:min(4.2vw,7.5vh);height:min(4.2vw,7.5vh)}
.js .tvx.s3 .tvx-l.two{grid-template-columns:repeat(2,auto);justify-content:start;column-gap:2.4vw}
.js .tvx.s3 .tvx-l.two li{font-size:min(2.1vw,3.8vh);gap:.9vw}
.js .tvx.s3 .tvx-l.two .beat-i{width:min(3.4vw,6.1vh);height:min(3.4vw,6.1vh)}
.js .tvx.s3 .tvx-q{align-self:center}
.tv .snow{z-index:3}
}
@keyframes tv-in{from{opacity:0;transform:translateY(1.2vh)}}
@keyframes tv-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.js .tvb.on,.js .tvx.on{animation:none}}`

export const SITE_CSS = [BASE_CSS, APPEAL_CSS, TILES_CSS, STAGE_CSS, HEADS_CSS, GAME_CSS, SHOOTOUT_CSS, TV_CSS].join('\n')
