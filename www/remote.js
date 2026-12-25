/* The remote: the phone as big buttons and a Talk button for the TV, Alexa's words, and the link between phone and TV.
   window.Remote.media('next')      what the voice remote asked for
   window.Remote.fromNative({...})  messages from the app around the page
   window.Remote.match(words)       speech to command
   Only commands on the list below ever leave this file, and none of them can erase anything. */
(function (root) {
  'use strict';
  /* ---------- 1. Words: turns ordinary speech into one command ---------- */
  var LABEL = { ok: 'Yes', play: 'Play', pause: 'Pause', resume: 'Carry on', next: 'Next exercise', previous: 'Go back one', again: 'Again', timer: 'Start the timer', count: 'Count out loud', stop: 'Stop', home: 'Main screen',
    start_day: 'Start the day', easier: 'Make it easier', harder: 'Make it harder', 'lead:on': 'Lead me through', 'lead:off': 'I will lead myself', 'voice:on': 'Voice on', 'voice:off': 'Voice off',
    'feeling:good': 'Feeling good', 'feeling:tired': 'A little tired', 'feeling:hip': 'Easy on the hip', 'feeling:shoulder': 'Easy on the shoulder', 'feeling:feet': 'Easy on the feet', 'feeling:back': 'Easy on the back',
    'choose:today': 'Today\'s workout', 'choose:strength': 'Strength', 'choose:movement': 'Stretch and move', 'choose:gentle': 'Short and gentle', 'choose:long': 'A longer one', 'choose:yoga': 'Yoga', 'choose:pilates': 'Pilates',
    'choose:floor': 'Up off the floor', 'choose:pushups': 'Push-ups', 'choose:hands': 'Strong hands', 'choose:hips': 'Hips', 'choose:shoulders': 'Shoulders', 'choose:feet': 'Feet' };
  function label(name, arg) { return LABEL[arg ? name + ':' + arg : name] || LABEL[name] || ''; }

  /* what a speech engine tends to write when it did not quite catch her */
  var MISHEARD = [
    [/\b(pie ?lat+[aeiy]+s?|pilot(e|ie)?s|pal+at+e?s|pilate|pirates|pulleys? at ease|polities|pie lots|plates|pilots)\b/g, 'pilates'], [/\b(yogurt|yoda|yogi|yo ga|yogo|yoger|yolga|yogurts)\b/g, 'yoga'],
    [/\b(start|set|begin|run|art) (the |a |my )?(time|times|tire|tires|tired|timber|dimer|diner|tamer|tiger|primer|time or|timers|dinner|type)\b/g, 'start the timer'], [/\b(pause|paws|stop|hold) (the |a )?(time|tire|timber|dimer|tamer|tiger)\b/g, 'pause the timer'],
    [/^(neck|necks|nest|nexus|neckst|nex|text|net|necklace)( one| exercise| 1| please)?$/g, 'next'], [/\b(neck|nest|nex|necks|text) (one|exercise|move)\b/g, 'next one'], [/^(paws|pas|pose|poss|pauls|pours|pores|cause|pods|pause it|puzz|pies)$/g, 'pause'], [/\bpaws\b/g, 'pause'],
    [/\b(account|come|came|cow|town|counts|counted|couch|cout) (for|with) me\b/g, 'count for me'], [/\bcount 4 me\b/g, 'count for me'], [/\bcounter me\b/g, 'count for me'], [/\bcount (it )?allowed\b/g, 'count aloud'],
    [/\b(tyred|tire|tied|tide|retired|tiredd|tire red|entire)( today| tonight| tonite)?$/g, 'tired'], [/\b(hit|hep|hipp|heap|hips?) (hurts?|hurting|aches?|is sore|is sour|is aching)\b/g, 'hip hurts'], [/\bsoldiers?\b/g, 'shoulder'], [/\bshoulders? (is )?(sour|soar)\b/g, 'shoulder sore'],
    [/\b(feat|feed|fees|fee) (hurt|ache|are|is)/g, 'feet $2'], [/\bachy|achey|aiky|eighty\b/g, 'achy'], [/\bake?s\b/g, 'aches'], [/\b(a gain|again and|agen|again again)\b/g, 'again'], [/\b(push ?ups?|press ups?|pushup|bush ups?|push up|pushed ups?)\b/g, 'pushups'],
    [/\bre ?zoom|resumed?|presume|rezoom\b/g, 'resume'], [/^(whole|old|hole) on\b/g, 'hold on'], [/^(weight|wade|wheat|way)( a | one |$)/g, 'wait$2'], [/\b(east|easy|ease) ear\b/g, 'easier'], [/\bstart (the|my) (date|dave|tay|they|dee)\b/g, 'start the day'], [/\bstrength(s|en)?\b/g, 'strength'], [/\bstretch his\b/g, 'stretches'],
    [/^(skip|skit|script|skipped|ship) (it|this|this one|that)$/g, 'skip it'], [/\bgo (bag|bat|black|bath)\b/g, 'go back'], [/\b(tummy|tell me|remind) again\b/g, 'again']
  ];
  function clean(t) {
    t = ' ' + String(t || '').toLowerCase().replace(/[\u2018\u2019\u0027]/g, '').replace(/[-_]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
    t = t.replace(/ (um+|uh+|er+|hmm+|please|alexa|lucy|honey|sweetie|dear|well|just|like|you know|kind of|kinda|sort of|a little bit|a little|a bit|really|very|so|now|then|actually|can you|could you|would you|will you|i want to|i wanna|i would like to|id like to|id like|i would like|lets|let us|let me|i think|maybe|gonna|going to|the tv|on the tv) (?=)/g, ' ');
    t = t.replace(/ (um+|uh+|please|just|like|really|so|now|lets|well) /g, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/^(hey |hi |oh |ok |okay |alright |all right |yeah |yes |and )+(?=\S)/, '');
    for (var i = 0; i < MISHEARD.length; i++) t = t.replace(MISHEARD[i][0], MISHEARD[i][1]);
    return t.replace(/\s+/g, ' ').trim();
  }
  var PAIN = '(hurt|hurts|hurting|ache|aches|aching|achy|sore|pain|pains|painful|stiff|tight|tender|throbbing|throbs|swollen|bothering|bothers|bad|killing|acting up|acts up|burning|cramp|cramping|cramps|twinge|flaring|not good|not great|no good|giving me|weak|tweaked|pulled)';
  var RPAIN = new RegExp('\\b' + PAIN + '\\b'), NOPAIN = /\b(no (pain|aches?)|nothing (hurts|aches|is sore)|(doesnt|dont|does not|do not|didnt|isnt|is not|arent|not|stopped|no longer) (feel )?(hurt|hurting|ache|aching|achy|sore|bad|stiff|bother|bothering)|feels? (better|fine|good|ok|okay|great)( today)?$|(is|are) (better|fine|good|ok|okay|great)( today)?$)/;
  var PARTS = [['hip', /\b(hip|hips|hippy|groin)\b/], ['shoulder', /\b(shoulder|shoulders|rotator cuff|rotator|collarbone)\b/], ['feet', /\b(foot|feet|heel|heels|toe|toes|ankle|ankles|arch|arches|bunion|plantar)\b/], ['back', /\b(back|spine|lower back|sciatica)\b/]];
  var OTHER = /\b(knee|knees|neck|wrist|wrists|elbow|elbows|hand|hands|finger|fingers|thumb|leg|legs|thigh|calf|calves|arm|arms|head|tummy|stomach|belly|ribs?)\b/;
  var CARE = /\b(chest|heart) (\w+ )?(hurts?|pain|pains|tight|tightness|hurting|pounding|racing)|\b(pain|tightness|pressure) in my chest|cant breathe|cannot breathe|hard to breathe|cant catch my breath|\b(dizzy|faint|fainting|light ?headed|passing out|pass out)\b|\bi (fell|have fallen|ve fallen)\b|\bive fallen\b|cant get up$|cannot get up$|\bcall (911|nine one one|an ambulance|for help)\b|^help( me)?$|\bi need help\b/;

  function rules(t, st) {
    var work = !st || st.screen === 'workout', busy = !!(st && (st.playing || (st.timer && st.timer.running))), has = function (r) { return r.test(t); }, i;
    var opts = (st && st.choices) || [], offered = function (n, a) { return opts.some(function (c) { return c.command === n && String(c.arg || '') === (a || ''); }); };
    function c(name, arg, sure) { return { name: name, arg: arg || '', sure: sure || 1 }; }
    if (!t) return null;
    if (has(CARE)) return { care: true, name: 'pause', arg: '', sure: 1 };
    if (has(/\b(911)\b/)) return { care: true, name: 'pause', arg: '', sure: 1 };
    if (has(/\b(reset|erase|delete|clear|wipe) (all|everything|my|the|it)\b|\b(progress|garden) (reset|erase|delete)\b/)) return { hint: 'I never erase anything. Your garden is safe.' };
    if (has(/^(no|nope|nah|no no|no thanks|no thank you|never ?mind|forget it|cancel|cancel that|not that|not that one|wrong|thats wrong|that is wrong|go away|nothing)$/)) return { no: true };
    if (has(/\b(volume|turn (it|that|this|her)? ?(up|down)|louder|too loud|too quiet|turn up|turn down|quieter)\b/)) return { hint: 'Use the volume buttons on the TV remote for that.' };

    /* a body part and an ache */
    if (has(NOPAIN) && !has(/\b(good|fine|better|ok|okay) (one|exercise|thing)\b/) && (has(/\b(hurt|hurts|hurting|ache|aches|achy|aching|pain|sore|stiff|bad|bother)/) || PARTS.some(function (p) { return p[1].test(t); }))) return c('feeling', 'good');
    if (has(RPAIN)) {
      for (i = 0; i < PARTS.length; i++) if (PARTS[i][1].test(t) && !(PARTS[i][0] === 'back' && /\b(go|get|come|im|i am) back\b/.test(t) && !/my back/.test(t))) return c('feeling', PARTS[i][0]);
      if (has(OTHER)) return { hint: 'I can go easy on a hip, a shoulder, your feet or your back. Or say "easier".' };
      if (has(/\b(this|that|it) (hurts|is hurting|aches)\b|^(ow|ouch)\b|^(hurts|that hurts)/)) return c('easier');
    }
    if (has(/^(ow+|ouch|ooh ouch)$/)) return c('pause');
    if (has(/\b(something|somewhere) (aches|hurts|is sore)|\bim (achy|sore|hurting)$|\bi (ache|hurt)( all over)?$/)) { for (i = 0; i < opts.length; i++) if (/ache/i.test(opts[i].label)) return { name: opts[i].command, arg: opts[i].arg || '', sure: 1, say: opts[i].label }; return { hint: 'Where does it ache? Say hip, shoulder, feet or back.' }; }
    if (has(/\b(not|isnt|arent|never) (that )?(feeling |feel )?(tired|sleepy|exhausted)\b/)) return c('feeling', 'good');
    if (has(/\b(tired|exhausted|worn out|wiped( out)?|pooped|sleepy|beat|drained|no energy|low energy|(not|have) much energy|run down|dragging|fatigued|(long|rough|hard|bad|tough) day|didnt sleep|not much sleep|dead on my feet|weary|low today|been on my feet)\b/)) return c('feeling', 'tired');

    /* naming a workout */
    var ask = has(/\b(do|doing|choose|pick|give me|start|some|try|switch to|change to|workout|work out|session|class|exercises?|routine|practice|day|today|work on|working on|my|play|begin|have|feel like|time for|stretch|stretches|stretching|train)\b/), alone = t.split(' ').length <= 2;
    if (has(/\byoga\b/)) return c('choose', 'yoga'); if (has(/\bpilates\b/)) return c('choose', 'pilates');
    if (has(/\bpushups\b/) && !has(/next|again|skip|too|cant|back/)) return c('choose', 'pushups');
    if (has(/\b((up )?off (of )?the floor|getting up|get up (off|from)|floor (workout|work|exercises?|practice)|up from the floor|off the ground)\b/) || (alone && has(/^(the )?floor( one)?$/))) return c('choose', 'floor');
    if (has(/\b(too|so) (hard|difficult|heavy|much|tough)\b|\b(easier|less hard|simpler|lighter)\b|\bcant do (it|this|that|them|these)\b|\bi cant$|\bits hard\b|\bthats hard\b|\bhard for me\b|\bmake it (easy|gentle|lighter)\b|\beasy version\b/)) return c('easier');
    if (has(/\b(too|so) (easy|light|simple)\b|\bharder\b|^(this|that|it|its|thats) (is |was )?easy$|\bmore (challenging|difficult|weight)\b|\bheavier\b|\bchallenge me\b|\bmake it (hard|tough)\b/)) return c('harder');
    if (has(/\b(short|gentle|quick|easy|light) (and gentle|and easy|one|workout|session|day|today|exercises?)\b|\bgentle\b|\btake it easy\b|\bsomething (easy|gentle|light|short|quick)\b|\bnot (too )?long\b|\bdont have (much|a lot of|long) ?(time)?\b|\bonly have (a |an |the )?\w+( few)? (minutes?|mins?)\b|^short( one)?$/)) return c('choose', 'gentle');
    if (has(/\b(long|longer|big|full) (one|workout|session)\b|\blots of time\b|\bmore time today\b|\bsomething longer\b|^longer$/)) return c('choose', 'long');
    if (has(/\b(grip|strong hands|stronger hands|hand (strength|exercises?|workout|work))\b/) || (has(/\bhands\b/) && (ask || alone) && !has(/pushups/))) return c('choose', 'hands');
    if (has(/\bhips?\b/) && offered('feeling', 'hip')) return c('feeling', 'hip');
    if (has(/\bshoulders?\b/) && offered('feeling', 'shoulder')) return c('feeling', 'shoulder');
    if (has(/\b(feet|foot)\b/) && offered('feeling', 'feet')) return c('feeling', 'feet');
    if (has(/^(my |the |its my |lower )?back$/) && offered('feeling', 'back')) return c('feeling', 'back');
    if (has(/\bhips?\b/) && (ask || alone)) return c('choose', 'hips'); if (has(/\bshoulders?\b/) && (ask || alone)) return c('choose', 'shoulders'); if (has(/\b(feet|foot)\b/) && (ask || alone)) return c('choose', 'feet');
    if (has(/\b(strength|weights|get strong|get stronger|lifting|lift weights|build muscle|muscles)\b/)) return c('choose', 'strength');
    if (has(/\b(stretch|stretches|stretching|mobility|loosen up|limber up|stretch and move)\b/)) return c('choose', 'movement');
    if (has(/\b(you (pick|choose|decide)|surprise me|whatever you (have|want|think)|todays (pick|one)|what do you have for me|what(s| is) (for )?today|what should i do today)\b/)) return c('choose', 'today');
    if (has(/\btodays (workout|exercises?)\b|\b(start|begin|open) (the|my|our) (day|workout|exercises|morning|session)\b|\bstart (the )?day\b|\bstart working out\b|\b(ready|time) to (work out|workout|exercise|start)\b|\bget started\b|\bwork ?out time\b|^(good morning|morning|exercise|exercises|workout|work out)$/)) return c('start_day');

    /* her voice */
    if (has(/\b(stop|quit|no|no more|without|turn off|mute|less) (talking|the talking|the voice|voice|the sound|sound|her)\b|\b(voice|sound|talking) off\b|\bturn (the |that |her |your )?(voice|sound|talking)? ?off\b|^(quiet|be quiet|hush|shush|shh+|silence|mute|mute it|shut up|quiet down)$/)) return c('voice', 'off');
    if (has(/\b(voice|sound|talking) (back )?on\b|\bturn (the |your |her )?(voice|sound) (back )?on\b|\bunmute\b|\bturn on (the |your |her )?(voice|sound)\b|\btalk to me\b|\bstart talking\b/)) return c('voice', 'on');
    if (has(/\bcant hear\b|\bcannot hear\b|\bhard to hear\b/)) return { name: 'voice', arg: 'on', sure: 1, note: 'If it is still too quiet, use the volume buttons on the TV remote.' };
    if (has(/\b(stop|dont|quit) leading\b|\b(ill|i will|i can|i) (do it|lead|go|do them|do this) (by )?(myself|on my own|alone)\b|\bmy own (pace|speed)\b|\bon my own\b|\bleave it to me\b/)) return c('lead', 'off');
    if (has(/\b(lead|guide|coach) me\b|\b(walk|take|talk|run) me through\b|\byou lead\b|\bdo (it|them|this) with me\b|\bgo through (it|them) with me\b|\bkeep it going (for me|by itself)\b|\b(all )?by itself\b|\bhands free\b|^lead( on)?$/)) return c('lead', 'on');

    /* moving about */
    if (has(/\b(dont|do not|not) (skip|go|move|leave|change)\b|\bnot (done|finished|ready)( yet)?\b|^not yet\b/)) return c('pause');
    if (has(/\b(go|take me|back to|return to|to|show me) (to )?(the )?(home|main|menu|main screen|main menu|front page|beginning screen)\b|^(home|menu|main screen|main menu|home screen|exit|quit|leave|close|the menu)$|\b(done|finished|enough|stop|stopping|finish|quit|all) (for|with) (today|tonight|the day|the night)\b|\bthats enough\b|\bim (done|finished) (exercising|working out)\b|\bquit the workout\b|\bcall it a (day|night)\b/)) return c('home');
    if (has(/\bnext (week|time|year|month|day|door|to)\b/)) return null;
    if (has(/\b(how|what) (much|many|long|time)\b|\btime is it\b/)) return { hint: st && st.timer && st.timer.running ? 'The big number is the seconds you have left.' : 'The screen shows how many to do.' };
    if (has(/\b(next|skip|move on|moving on|move along|another one|a different one|different one|different exercise|go forward|move (forward|ahead)|whats after|what comes after|go ahead to the|on to the|onto the)\b/)) return c('next');
    if (has(/\bdont (want to|wanna|like|feel like)( to)? (do |doing )?(this|that|it)\b/)) return c('next');
    if (has(/\b(again|repeat|replay|one more time|once more|say that|what (was|did|were)|what did she|didnt (hear|catch|get|understand)|missed (that|it)|come again|start over|from the (start|beginning|top)|start this over|run that by me|what do i do|what am i doing|i dont (get|understand)|do over|say what)\b|^(what|huh|pardon|pardon me|sorry|excuse me|what now)$/)) return c('again');
    if (has(/\b(go|going|step|take me|jump|move) back( one)?\b|\bback one\b|\bprevious\b|\b(the )?(last|one before|other) (one|exercise|move)\b|\bthe one before\b|\bback up\b|^back$|\bbefore that\b/)) return c('previous');
    if (has(/\b(stop|pause|quit|dont|no|enough|hold) (the )?(count|counting|timer|clock|time)\b/)) return c('pause');
    if (has(/\bcount\b|\bcounting\b/)) return c('count');
    if (has(/\b(dont|do not|never) stop\b|\b(keep|carry|go|continue) (it )?(going|on|it)\b|\b(resume|unpause|continue|un pause|proceed)\b|\bim back\b|\bi am back\b|\bpick (it )?up where\b|\bwhere (we|i) (were|was|left)\b|\bstart (it )?back up\b|\bkeep (it )?(playing|moving)\b/)) return c('resume');
    if (has(/\btimer\b|\btim(e|ing) me\b|\b(start|begin|run|set) (the )?(clock|time|countdown|stopwatch)\b|\bstopwatch\b|\bcountdown\b|\bclock\b/)) return c('timer');
    if (has(/\b(pause|wait|hold (on|it|up|still|please)|hang on|freeze|whoa|one (second|sec|minute|moment|min)|a (second|sec|minute|moment|min)|just a (second|sec|minute|moment)|(1|a) sec|take a (break|breather|rest|drink|minute|breath)|breather|need a (rest|break|drink|minute|breath)|catch my breath|be right back|brb|time ?out|(some|get|drink of) water|get the (phone|door)|slow down|too fast|rest|break|phone is ringing|someone(s| is) at the door|1 (minute|second|moment))\b/)) return c('pause');
    if (has(/\bstop everything\b|\bstop (it )?(all|completely)\b|\bturn (it|everything) off\b|\bstop altogether\b/)) return c('stop');
    if (has(/\bstop\b|\bhalt\b|\bcut it out\b/)) return c('pause');
    if (work && has(/^(one|two|three|four|five|six|seven|eight|nine|ten)$|\bdid (one|another)\b/)) return c('count');
    if (has(/\b(done|finished|did it|did them|complete|completed|all set|got it|got that)\b/)) return work && busy ? c('next') : c('ok');
    if (has(/\b(show me|play|how do (i|you) do|how does (it|this|that) (go|work)|how do i|demonstrate|watch|see it|show it|let me see|whats (this|that) one|explain)\b/)) return c('play');
    if (has(/^(im |i am |i feel |feeling |im feeling |i am feeling |doing |im doing |i feel pretty |feeling pretty |im pretty |pretty |all )?(good|great|fine|wonderful|fantastic|excellent|strong|better|ok|okay|alright|not bad|terrific|amazing|lovely)( today| tonight| thanks| thank you| this morning)*$/)) {
      if (offered('feeling', 'good') || (st && st.screen === 'hello') || /\b(im|i feel|i am|feeling|doing)\b/.test(t)) return c('feeling', 'good');
      return /^(ok|okay|alright|good|great|fine)$/.test(t) ? c('ok') : null;
    }
    if (has(/^(yes|yep|yeah|yup|sure|sure thing|ok|okay|alright|all right|go|go ahead|go on|go for it|start|start it|begin|ready|im ready|i am ready|(im |i am )?good to go|here we go|here i go|do it|that one|this one|right|correct|uh huh|mhm|select|enter|press ok|lets go|lets do it|do this one|absolutely|of course|sounds good|start the exercise|start exercise|you bet|get going|were ready|fire away)$/)) return c('ok');
    return null;
  }

  function far(a, b) {      // letters that differ
    var m = a.length, n = b.length, p = [], i, j, q; if (Math.abs(m - n) > 2) return 9; for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) { q = [i]; for (j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[n];
  }
  var KEYWORDS = ['next', 'pause', 'again', 'timer', 'count', 'yoga', 'pilates', 'pushups', 'shoulder', 'shoulders', 'stretch', 'strength', 'gentle', 'easier', 'harder', 'tired', 'previous', 'repeat', 'resume', 'continue', 'home', 'skip', 'exhausted', 'menu'];
  var COMMON = /^(that|this|then|than|text|time|come|some|have|here|there|they|them|with|what|when|where|were|want|went|will|well|good|great|move|more|most|make|made|take|like|love|look|long|last|left|right|right|down|over|only|other|about|could|would|should|think|thing|three|house|horse|hope|hole|hose|rome|nice|need|your|from|just|know|tell|call|ball|tall|tries|tried|name|game|same|sure|must|much|such|keep|deep|sleep|soup|menu|many|money|mind|mine|line|time|times|true|court|could|county|country|counter|pound|round|sound|found|mouth|south|please|place|because|cause|clause|gentleman|water|coffee|dinner|phone|money|dog|dogs|walk|week|work|works|home|none|gone|done|bone|some|come|dome|comb)$/;

  /* match("okay next one", state) or match(["first guess", "second guess"], state)
     gives { name, arg, sure, label } or { hint } or { no } or null. sure below 0.9 means: ask her first. */
  function match(said, st) {
    var alts = Array.isArray(said) ? said : [said], best = null, i, t, r, words, k, fixed;
    for (i = 0; i < alts.length && i < 5; i++) {
      t = clean(alts[i]); r = rules(t, st); if (!r) continue;
      words = t.split(' ').length; if (r.name && !r.care && words > 9) r.sure = .6;              // a long sentence is probably not for us: ask
      if (r.name && i > 0) r.sure = Math.min(r.sure, i === 1 ? .92 : .8);
      r.heard = String(alts[i]); if (!best || (r.sure || .9) > (best.sure || .9) + .15) best = r; if (best.sure >= .9 || best.no || best.care) break;
    }
    if (!best) {
      t = clean(alts[0]); words = t.split(' '); fixed = false;
      if (words.length <= 6) for (i = 0; i < words.length; i++) if (words[i].length >= 4 && !COMMON.test(words[i])) for (k = 0; k < KEYWORDS.length; k++) if (KEYWORDS[k].length >= 4 && far(words[i], KEYWORDS[k]) <= (KEYWORDS[k].length > 6 ? 2 : 1)) { words[i] = KEYWORDS[k]; fixed = true; break; }
      if (fixed) { r = rules(clean(words.join(' ')), st); if (r && r.name) { r.sure = .7; r.heard = String(alts[0]); best = r; } }
    }
    if (best && best.name) best.label = best.say || label(best.name, best.arg);
    return best;
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { match: match, label: label }; return; }

  /* ---------- 2. Small tools ---------- */
  var d = document, html = d.documentElement, NAMES = ['ok', 'play', 'pause', 'resume', 'next', 'previous', 'again', 'timer', 'count', 'stop', 'home', 'start_day', 'feeling', 'choose', 'lead', 'easier', 'harder', 'voice'];
  var native = root.MomNative || null, info = {}; try { if (native) info = JSON.parse(native.info()) || {}; } catch (e) { native = null; }
  var webOnly = html.classList.contains('remote-only');            // the page the TV hands to a phone's camera
  function isTV() { return native ? info.role === 'tv' : html.classList.contains('tv'); }
  function post(o) { if (native) try { native.post(JSON.stringify(o)); } catch (e) { /* the app is closing */ } }
  function el(tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function put(e, text) { text = text === undefined || text === null ? '' : String(text); if (e.textContent !== text) e.textContent = text; }
  function hex(n) { var a = new Uint8Array(n), s = ''; root.crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += ('0' + a[i].toString(16)).slice(-2); return s; }
  function load() { try { return JSON.parse(localStorage.getItem('mlgs-remote') || '{}') || {}; } catch (e) { return {}; } }
  function store(o) { try { localStorage.setItem('mlgs-remote', JSON.stringify(o)); } catch (e) { /* asks again next time */ } }

  /* The proof that a phone was paired: HMAC-SHA256 of the TV's one-time number. The key itself is never sent again. */
  function sha256(bytes) {
    var K = sha256.K, H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], i, j, n = bytes.length, m = bytes.concat([128]);
    if (!K) { K = sha256.K = []; for (i = 2; K.length < 64; i++) { for (j = 2; j * j <= i && i % j; j++); if (j * j > i) K.push((Math.pow(i, 1 / 3) % 1) * 4294967296 | 0); } }
    while (m.length % 64 !== 56) m.push(0); for (i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (n * 8 >>> (8 * i)) & 255);
    function r(x, k) { return x >>> k | x << (32 - k); }
    for (i = 0; i < m.length; i += 64) {
      var w = [], a = H.slice(), t1, t2;
      for (j = 0; j < 64; j++) {
        w[j] = j < 16 ? m[i + 4 * j] << 24 | m[i + 4 * j + 1] << 16 | m[i + 4 * j + 2] << 8 | m[i + 4 * j + 3] : (r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ w[j - 2] >>> 10) + w[j - 7] + (r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ w[j - 15] >>> 3) + w[j - 16] | 0;
        t1 = a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + (a[4] & a[5] ^ ~a[4] & a[6]) + K[j] + w[j] | 0; t2 = (r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + (a[0] & a[1] ^ a[0] & a[2] ^ a[1] & a[2]) | 0;
        a = [t1 + t2 | 0, a[0], a[1], a[2], a[3] + t1 | 0, a[4], a[5], a[6]];
      }
      for (j = 0; j < 8; j++) H[j] = H[j] + a[j] | 0;
    }
    var out = []; H.forEach(function (x) { out.push(x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255); }); return out;
  }
  function hmac(keyHex, text) {
    var k = [], i, o = [], p = [], t = []; for (i = 0; i < keyHex.length; i += 2) k.push(parseInt(keyHex.substr(i, 2), 16)); while (k.length < 64) k.push(0);
    for (i = 0; i < 64; i++) { p.push(k[i] ^ 54); o.push(k[i] ^ 92); } for (i = 0; i < text.length; i++) t.push(text.charCodeAt(i) & 255);
    return sha256(o.concat(sha256(p.concat(t)))).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }

  /* The square code for a phone's camera: one fixed size (version 5, 37 by 37, up to 106 letters), drawn as one shape. */
  function square(text) {
    var N = 37, g = [], f = [], i, j, k, x, y, bits = [], data = [], E = [], L = [];
    for (i = 0; i < N; i++) { g.push([]); f.push([]); for (j = 0; j < N; j++) { g[i].push(0); f[i].push(0); } }
    function set(r, c, v) { if (r >= 0 && c >= 0 && r < N && c < N) { g[r][c] = v ? 1 : 0; f[r][c] = 1; } }
    [[3, 3], [3, N - 4], [N - 4, 3]].forEach(function (p) { for (i = -4; i < 5; i++) for (j = -4; j < 5; j++) { k = Math.max(Math.abs(i), Math.abs(j)); set(p[0] + i, p[1] + j, k !== 2 && k !== 4); } });
    for (i = -2; i < 3; i++) for (j = -2; j < 3; j++) set(30 + i, 30 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
    for (i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    function add(v, n) { while (n--) bits.push(v >> n & 1); }
    add(4, 4); add(text.length, 8); for (i = 0; i < text.length; i++) add(text.charCodeAt(i) & 255, 8); add(0, Math.min(4, 864 - bits.length)); while (bits.length % 8) bits.push(0);
    for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (i = 0; data.length < 108; i++) data.push(i % 2 ? 17 : 236);
    for (i = 0, x = 1; i < 255; i++) { E[i] = x; L[x] = i; x <<= 1; if (x > 255) x ^= 285; }
    function mul(a, b) { return a && b ? E[(L[a] + L[b]) % 255] : 0; }
    var gen = [1], rest = data.concat(); for (i = 0; i < 26; i++) { var q = gen.concat([0]); for (j = 0; j < gen.length; j++) q[j + 1] ^= mul(gen[j], E[i]); gen = q; rest.push(0); }
    for (i = 0; i < 108; i++) { k = rest[i]; if (k) for (j = 0; j < gen.length; j++) rest[i + j] ^= mul(gen[j], k); }
    var all = data.concat(rest.slice(108)), at = 0, up = true, fmt = 1 << 3, z = fmt << 10; for (i = 14; i >= 10; i--) if (z >> i & 1) z ^= 1335 << (i - 10); fmt = (fmt << 10 | z) ^ 21522;      // level L, pattern 0
    for (i = 0; i < 15; i++) { k = fmt >> i & 1; set(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, k); set(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, k); } set(N - 8, 8, 1);
    for (x = N - 1; x > 0; x -= 2) { if (x === 6) x = 5; for (i = 0; i < N; i++) { y = up ? N - 1 - i : i; for (j = 0; j < 2; j++) if (!f[y][x - j]) { k = at < 1072 ? all[at >> 3] >> (7 - at % 8) & 1 : 0; at++; g[y][x - j] = k ^ ((y + x - j) % 2 === 0 ? 1 : 0); } } up = !up; }
    var path = ''; for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (g[y][x]) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
    return '<svg viewBox="0 0 45 45" shape-rendering="crispEdges" role="img" aria-label="Code for the phone camera"><rect width="45" height="45" fill="#fff"/><path d="' + path + '" fill="#4a2530"/></svg>';
  }

  /* ---------- 3. The TV: does what the phone and Alexa ask, and tells the phone what is on the screen ---------- */
  function app() { return root.App && typeof root.App.command === 'function' ? root.App : null; }
  function state() {
    var a = app(), s = null; try { s = a && a.state ? a.state() : root.TV && root.TV.state ? root.TV.state() : null; } catch (e) { s = null; }
    s = s || {}; return s.screen ? s : { screen: (location.hash || '#home').slice(1), title: s.title || '', step: 0, steps: 0, dose: s.sub || '', primary: { label: 'OK' }, playing: !!s.playing, timer: null, choices: [], lead: false };
  }
  function one(name, arg) {
    var a = app(); try { if (a) return !!(arg ? a.command(name, arg) : a.command(name)); return !!(root.TV && root.TV.command && root.TV.command(name)); } catch (e) { return false; }
  }
  /* The one place where anything happens on this device. */
  function run(name, arg) {
    if (NAMES.indexOf(name) < 0) return false; arg = arg || '';
    if (one(name, arg)) return true;
    if (name === 'resume') return one('play') || one('ok');
    if (name === 'pause') return one('stop');
    if (name === 'next' && state().screen !== 'workout') return one('ok');
    return false;
  }
  /* Alexa: she says "play" both to begin and to carry on, so play means the natural next thing. */
  var lastMedia = '', lastMediaAt = 0;
  function media(what) {
    var t = Date.now(), s = state(), next = /^(next|finish)/i.test((s.primary && s.primary.label) || ''); if (what === lastMedia && t - lastMediaAt < 400) return false; lastMedia = what; lastMediaAt = t;
    if (what === 'play') return s.playing ? false : one('resume') || (next ? one('play') : one('ok')) || one('ok') || one('play');
    if (what === 'pause' || what === 'stop') return s.playing || (s.timer && s.timer.running) ? run('pause') : false;
    if (what === 'next' || what === 'forward') return run('next');
    if (what === 'previous') return run('previous');
    if (what === 'rewind' || what === 'restart') return run('again');
    return false;
  }

  var tv = { up: false, sent: null, sentAt: 0, due: 0, seen: {}, ask: null, list: [], watch: 0, send: null };
  function tvStart(send) {
    tv.send = send; if (tv.up) return; tv.up = true;
    root.addEventListener('appstate', function () { tvPush(); settle(); }); root.addEventListener('hashchange', function () { setTimeout(tvPush, 30); setTimeout(showAsk, 60); });
    setInterval(function () { tvPush(); settle(); }, 1000);
  }
  function plain(s) {
    var t = s.timer; return { id: s.id || '', screen: s.screen || '', title: s.title || '', step: s.step || 0, steps: s.steps || 0, dose: s.dose || '', primary: { label: (s.primary && s.primary.label) || 'OK' }, playing: !!s.playing,
      count: s.count > 0 ? Math.round(s.count) : 0, timer: t ? { left: Math.max(0, Math.round((+t.left || 0) * 10) / 10), running: !!t.running } : null, choices: (s.choices || []).slice(0, 24).map(function (c) { return { label: String(c.label), command: String(c.command), arg: c.arg ? String(c.arg) : '' }; }), lead: !!s.lead };
  }
  function tvPush(force) {
    if (!tv.send) return; if (tv.due && force !== true) return;
    var s = plain(state()), was = tv.sent, now = Date.now(), same = false;
    if (was && force !== true) {                                   // the phone counts down by itself: only real changes are sent
      var a = JSON.stringify(s, skip), b = JSON.stringify(was, skip), left = was.timer && was.timer.running ? was.timer.left - (now - tv.sentAt) / 1000 : was.timer ? was.timer.left : 0;
      same = a === b && !s.timer === !was.timer && (!s.timer || (s.timer.running === was.timer.running && Math.abs(s.timer.left - left) < 1.6));
    }
    if (same) return; tv.sent = s; tv.sentAt = now; tv.send({ t: 'state', s: s }); tv.due = setTimeout(function () { tv.due = 0; tvPush(); }, 90);
  }
  function skip(k, v) { return k === 'timer' ? undefined : v; }
  function fromPhone(m, patience) {
    var last = tv.seen[m.from] || 0; if (!(m.i > last) || (m.at && Date.now() - m.at > (patience || 3000))) return;      // a repeat, or so late that the phone has already given up on it
    tv.seen[m.from] = m.i; var ok = run(m.name, m.arg);
    if (m.heard) toast(m.heard, ok ? label(m.name, m.arg) : '');
    tv.send({ t: 'ack', i: m.i, ok: ok, to: m.from }); tvPush(true); setTimeout(tvPush, 250); setTimeout(tvPush, 900);
  }
  var toastEl = null, toastT = 0;
  function toast(said, did) {
    if (!toastEl) { toastEl = el('div', 'rt-toast'); toastEl.setAttribute('aria-hidden', 'true'); toastEl.appendChild(el('b')); toastEl.appendChild(el('span')); d.body.appendChild(toastEl); }
    put(toastEl.firstChild, '\u201c' + said + '\u201d'); put(toastEl.lastChild, did); toastEl.lastChild.hidden = !did; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3500);
  }

  /* A question over the TV picture. OK answers it. It reads the remote by itself while it is open, so nothing behind it moves,
     wherever the page behind puts its own focus. */
  var sheet = null;
  function openSheet(build, onNo, guard) {
    closeSheet(); var box = el('div', 'rt-sheet'), card = el('div', 'rt-card'), was = d.activeElement, opened = Date.now();
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.appendChild(card); build(card); d.body.appendChild(box);
    var bs = Array.prototype.slice.call(card.querySelectorAll('button')), at = Math.max(0, bs.indexOf(card.querySelector('[data-first]'))), behind = [d.getElementById('app'), d.getElementById('modal')].filter(Boolean);
    function mark(i) { at = i; bs.forEach(function (b, k) { b.classList.toggle('sel', k === at); }); if (bs[at]) bs[at].focus({ preventScroll: true }); }
    behind.forEach(function (e) { e.inert = true; }); mark(at);
    function keys(e) {
      var k = e.key; if (!/^(Arrow|Enter$|GoBack|Escape|BrowserBack|Backspace)/.test(k)) return; e.preventDefault(); e.stopImmediatePropagation();
      if (k === 'ArrowRight' || k === 'ArrowDown') mark((at + 1) % bs.length); else if (k === 'ArrowLeft' || k === 'ArrowUp') mark((at + bs.length - 1) % bs.length);
      else if (k === 'Enter') { if (Date.now() - opened >= (guard || 0) && !e.repeat && bs[at]) bs[at].click(); }      // a press meant for the screen behind does not count as yes
      else onNo();
    }
    root.addEventListener('keydown', keys, true);
    sheet = { close: function () { root.removeEventListener('keydown', keys, true); behind.forEach(function (e) { e.inert = false; }); box.remove(); if (was && d.contains(was)) was.focus({ preventScroll: true }); } };
  }
  function closeSheet() { if (sheet) { var s = sheet; sheet = null; s.close(); } }

  function showAsk() {
    var a = tv.ask; if (!a || a.open) return; if (/^(workout|hello)$/.test(state().screen)) return;      // never over a workout: it waits for the main screen
    a.open = true; a.t = setTimeout(function () { answer(false); }, 60000);
    openSheet(function (c) {
      c.appendChild(el('p', 'rt-eyebrow', a.name)); c.appendChild(el('h2', '', 'Let this phone be a remote?')); c.appendChild(el('p', 'rt-code', a.code)); c.appendChild(el('p', '', 'The phone shows the same number.'));
      var row = el('div', 'rt-row'), y = el('button', 'btn primary big', 'Yes'), n = el('button', 'btn big', 'No, thank you'); y.type = n.type = 'button';
      y.onclick = function () { answer(true); }; n.onclick = function () { answer(false); }; (tv.list.length ? n : y).setAttribute('data-first', ''); row.appendChild(y); row.appendChild(n); c.appendChild(row);
    }, function () { answer(false); }, 1200);
  }
  function answer(yes) { var a = tv.ask; if (!a) return; clearTimeout(a.t); tv.ask = null; closeSheet(); tv.send({ t: 'pairok', id: a.id, yes: yes }); if (yes) toast(a.name, 'This phone is a remote now'); }
  function showCode(url) {
    openSheet(function (c) {
      c.appendChild(el('h2', '', 'Use a phone without the app'));
      if (url) { var q = el('div', 'rt-qr'); q.innerHTML = square(url); q.setAttribute('data-url', url); c.appendChild(q); c.appendChild(el('p', '', 'Point the phone\'s camera at the square and tap the link. The phone has to be on the home Wi-Fi. It gives the big buttons. Talking needs the app on the phone.')); }
      else c.appendChild(el('p', '', 'The TV is not on the home Wi-Fi right now.'));
      var row = el('div', 'rt-row'), b = el('button', 'btn primary big', 'Done'); b.type = 'button'; b.onclick = function () { tv.send({ t: 'qrend' }); closeSheet(); }; row.appendChild(b); c.appendChild(row);
    }, function () { tv.send({ t: 'qrend' }); closeSheet(); }, 500);
  }
  function fromServer(m) {
    if (m.t === 'awake') { post({ t: 'up' }); tv.sent = null; tvPush(true); }
    else if (m.t === 'cmd') fromPhone(m);
    else if (m.t === 'sync') onSync(m);
    else if (m.t === 'pair') { if (tv.ask) { clearTimeout(tv.ask.t); if (tv.ask.open) closeSheet(); } tv.ask = { id: m.id, name: m.name, code: m.code, open: false }; showAsk(); }
    else if (m.t === 'pairgone') { if (tv.ask && tv.ask.id === m.id) { clearTimeout(tv.ask.t); if (tv.ask.open) closeSheet(); tv.ask = null; } }
    else if (m.t === 'phones') { tv.list = m.list || []; settings(); }
    else if (m.t === 'qr') showCode(m.url);
    else if (m.t === 'qrdone') { closeSheet(); toast('Phone', 'This phone is a remote now'); }
  }
  /* In Settings on the TV: which phones are remotes, and the square code. */
  function settings() {
    var m = d.getElementById('modal'), s = m && !m.hidden && m.querySelector('.sheet'), h = s && s.querySelector('h2'); if (!h || h.textContent !== 'Settings' || !native || !isTV()) return;
    var g = s.querySelector('.rt-set'); if (!g) { g = el('div', 'grp rt-set'); var after = s.querySelector('.grp'); after.parentNode.insertBefore(g, after.nextSibling); }
    var key = JSON.stringify(tv.list); if (g.getAttribute('data-k') === key) return; var had = g.contains(d.activeElement); g.setAttribute('data-k', key); g.textContent = '';
    g.appendChild(el('h3', '', 'Phone remote')); g.appendChild(el('p', 'hint', 'On the phone, open Mom and Lucy and tap Be the remote. Then press OK here once.'));
    var row = el('div', 'row'), b = el('button', 'btn', 'A phone without the app'); b.type = 'button'; b.onclick = function () { post({ t: 'qr' }); }; row.appendChild(b);
    tv.list.forEach(function (p) { var f = el('button', 'btn', 'Remove ' + p.name); f.type = 'button'; f.onclick = function () { post({ t: 'forget', id: p.id }); }; row.appendChild(f); }); g.appendChild(row); if (had) b.focus();
  }

  /* ---------- 4. The phone's end of the link ---------- */
  var me = null, link = { at: 'off', offset: 0, waiting: null, i: 0, tv: '', heardAt: 0, tries: 0, patience: 3000 }, pipe = null, beat = 0, retry = 0;
  function meNow() { me = load(); if (!me.id) { me.id = hex(8); me.tvs = {}; store(me); } me.tvs = me.tvs || {}; return me; }
  var nativePipe = {
    open: function () { post({ t: 'find' }); if (me.last) { this.busy = Date.now(); post({ t: 'open', host: me.last.host, port: me.last.port }); this.to = me.last; } },
    found: function (m) { if (link.at === 'on' || link.at === 'pair' || (this.busy && Date.now() - this.busy < 3500 && this.to && this.to.host === m.host && this.to.port === m.port)) return; this.busy = Date.now(); this.to = { host: m.host, port: m.port }; post({ t: 'open', host: m.host, port: m.port }); },
    send: function (o) { post({ t: 'tx', d: JSON.stringify(o) }); }, close: function () { this.busy = 0; post({ t: 'unfind' }); post({ t: 'close' }); }
  };
  var webPipe = {
    open: function () {
      var w, mine = this; this.shut(); try { w = this.w = new WebSocket('ws://' + location.host + '/link'); } catch (e) { return; }
      w.onopen = function () { if (mine.w === w) up(); }; w.onclose = function () { if (mine.w === w) { mine.w = null; down(); } }; w.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } if (mine.w === w) fromTv(m); };
    }, shut: function () { var w = this.w; this.w = null; if (w) try { w.close(); } catch (e) { /* closed */ } },
    send: function (o) { if (this.w && this.w.readyState === 1) this.w.send(JSON.stringify(o)); }, close: function () { this.shut(); }
  };
  function up() { pipe.send({ t: 'hello' }); link.heardAt = Date.now(); }
  function down() { if (!panel || link.at === 'off') return; miss(); if (link.at === 'on') go('lost'); else if (link.at === 'pair') go('looking'); again(); }
  function again() { clearTimeout(retry); if (!panel || d.hidden) return; link.tries += 1; retry = setTimeout(function () { if (panel && !d.hidden && link.at !== 'on') pipe.open(); }, Math.min(4000, 500 * link.tries)); }
  function auth() { var k = me.tvs[link.tv]; if (k) pipe.send({ t: 'auth', id: me.id, mac: hmac(k.key, link.nonce + '|' + me.id) }); else askPair(); }
  function askPair() { link.code = String(10 + parseInt(hex(2), 16) % 90); go('pair'); pipe.send({ t: 'pair', id: me.id, name: info.name || 'Phone', code: link.code }); }
  function fromTv(m) {
    link.heardAt = Date.now();
    if (m.now) link.offset = m.now - Date.now();
    if (m.t === 'hi') { link.tv = m.tv; link.nonce = m.nonce; if (webOnly && me.scan) { me.id = me.scan.id; me.tvs[m.tv] = { key: me.scan.key }; delete me.scan; store(me); } auth(); }
    else if (m.t === 'no') { delete me.tvs[link.tv]; if (webOnly) me.id = hex(8); store(me); askPair(); }
    else if (m.t === 'paired') { me.tvs[link.tv] = { key: m.key }; store(me); buzz([30, 60, 30]); }
    else if (m.t === 'ok') { link.tries = 0; clearTimeout(retry); if (native) { me.last = nativePipe.to || me.last; store(me); post({ t: 'unfind' }); } go('on'); if (canSync()) { sync.got = {}; sync.rounds = 0; summary(''); } }
    else if (m.t === 'sync') onSync(m);
    else if (m.t === 'declined') go('declined'); else if (m.t === 'busy') go('busy'); else if (m.t === 'nopage') { go('looking'); again(); }
    else if (m.t === 'state') { link.s = m.s; link.sAt = Date.now() - (m.age || 0); if (link.at === 'on') paint(); }
    else if (m.t === 'ack') { if (link.waiting && link.waiting.i === m.i) { var w = link.waiting; clearTimeout(w.t); link.waiting = null; panel.root.classList.remove('sending'); w.done(m.ok); } }
  }
  function miss() { if (link.waiting) { var w = link.waiting; clearTimeout(w.t); link.waiting = null; if (panel) panel.root.classList.remove('sending'); w.done(null); } }
  var LASTONE = 'Use the big button to finish it, or Home to stop here.';
  function last() { return !!link.s && link.s.screen === 'workout' && link.s.step > 0 && link.s.step >= link.s.steps; }
  /* Sent once, never again by itself: a command that got lost is told to her, not done later by surprise. */
  function send(name, arg, heard, done) {
    if (link.at !== 'on') { say('sorry', 'Finding the TV', 'One moment.'); return; } miss();
    link.i = Math.max(Date.now(), link.i + 1); var w = link.waiting = { i: link.i, done: done || function (ok) { if (ok === null) say('sorry', 'The TV did not hear that', 'Please press it again.'); else if (!ok && name === 'next' && last()) say('note', 'This is the last one', LASTONE, null, 6000); } };
    w.t = setTimeout(function () { if (link.waiting === w) miss(); }, link.patience); panel.root.classList.add('sending');
    pipe.send({ t: 'cmd', i: w.i, at: Date.now() + link.offset, name: name, arg: arg || '', heard: heard || '' });
  }

  /* ---------- 5. The phone's screen ---------- */
  var panel = null, MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  var CTL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="3"/><circle cx="12" cy="8" r="2"/><path d="M10.5 14h3M10.5 17h3"/></svg>';
  var SPRIG = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M32 60V26"/><path d="M32 44c-10 0-16-6-18-14 10 0 16 5 18 14z" fill="currentColor"/><path d="M32 36c9 0 15-5 17-13-9 0-15 5-17 13z" fill="currentColor"/><circle cx="32" cy="15" r="9" fill="currentColor"/></svg>';
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no buzz */ } }
  function btn(cls, text, fn, gap) { var b = el('button', cls, text), last = 0; b.type = 'button'; b.addEventListener('click', function () { var t = Date.now(); if (t - last < (gap || 450) || b.getAttribute('aria-disabled') === 'true') return; last = t; buzz(18); fn(); }); return b; }

  function openRemote() {
    if (panel) return; meNow(); if (!pipe) return;
    var p = panel = {}, r = p.root = el('section', 'rc'); r.setAttribute('aria-label', 'Remote for the TV');
    var top = el('header', 'rc-top'); p.dot = el('i', 'rc-dot'); p.where = el('span', 'rc-where'); top.appendChild(p.dot); top.appendChild(p.where); if (!webOnly) top.appendChild(btn('rc-x', 'Close', closeRemote)); r.appendChild(top);
    p.now = el('div', 'rc-now'); p.pic = el('div', 'rc-pic'); p.img = el('img'); p.img.alt = ''; p.img.onerror = function () { p.img.hidden = true; }; p.sprig = el('div', 'rc-sprig'); p.sprig.innerHTML = SPRIG; p.time = el('div', 'rc-time'); p.timeN = el('b'); p.timeL = el('span', '', 'seconds'); p.time.appendChild(p.timeN); p.time.appendChild(p.timeL);
    p.pic.appendChild(p.sprig); p.pic.appendChild(p.img); p.pic.appendChild(p.time); p.title = el('h1', 'rc-title'); p.sub = el('p', 'rc-sub'); p.picks = el('div', 'rc-picks'); p.words = el('div', 'rc-words');
    p.now.appendChild(p.pic); p.now.appendChild(p.title); p.now.appendChild(p.sub); p.now.appendChild(p.picks); r.appendChild(p.now);
    p.say = el('div', 'rc-say'); p.say.hidden = true; p.say.setAttribute('aria-live', 'polite'); r.appendChild(p.say);
    p.pad = el('div', 'rc-pad'); p.main = btn('rc-main', 'OK', function () { quiet(); send('ok'); }, 700);
    p.pause = btn('rc-b', 'Pause', function () { quiet(); send(p.pause.getAttribute('data-c')); }); p.next = btn('rc-b', 'Next', function () { quiet(); send('next'); }, 900);
    p.talk = el('button', 'rc-talk'); p.talk.type = 'button'; p.talk.innerHTML = MIC + '<span>Talk</span>'; p.again = btn('rc-s', 'Again', function () { quiet(); send('again'); }); p.home = btn('rc-s', 'Home', function () { quiet(); send('home'); });
    [p.main, p.pause, p.next, p.talk, p.again, p.home].forEach(function (b) { p.pad.appendChild(b); }); p.nomic = el('p', 'rc-nomic', webOnly ? 'Talking needs the app on this phone. The buttons do everything.' : 'Talking is not available here. The buttons do everything.'); p.pad.appendChild(p.nomic); r.appendChild(p.pad);
    talkButton(p.talk); ears.off = !ears.has(); r.classList.toggle('mute', ears.off);
    d.body.appendChild(r); html.classList.add('remoting'); link.s = null; link.tries = 0; go('looking'); pipe.open(); clearInterval(beat); beat = setInterval(tick, 250); wake(true); p.main.focus({ preventScroll: true });
  }
  function closeRemote() {
    if (!panel) return; ears.stop(); clearInterval(beat); clearTimeout(retry); if (link.waiting) { clearTimeout(link.waiting.t); link.waiting = null; } link.at = 'off'; pipe.close(); panel.root.remove(); panel = null; html.classList.remove('remoting'); wake(false);
    var c = d.querySelector('.rc-cover'); if (c) c.focus({ preventScroll: true });
  }
  var pinged = 0;
  function tick() {
    if (!panel) return; var t = Date.now(); if (!pipe.quiet && t - pinged > 4000 && (link.at === 'on' || link.at === 'pair')) { pinged = t; pipe.send({ t: 'ping' }); }
    if (!pipe.quiet && link.at === 'on' && t - link.heardAt > 9500) { pipe.close(); down(); return; }
    if (link.at === 'on' && link.s && link.s.timer) clock(); if (sync.owed.tv) settle();
  }
  function clock() {
    var t = link.s.timer, k = link.s.count; if (!t && k) { panel.time.hidden = false; panel.time.classList.add('run'); put(panel.timeN, k); put(panel.timeL, 'counted'); return; } put(panel.timeL, 'seconds');
    var n = t ? Math.max(0, Math.ceil(t.left - (t.running ? (Date.now() - link.sAt) / 1000 : 0))) : 0, on = !!t && (t.running || n > 0); panel.time.hidden = !on; if (on) { put(panel.timeN, n); panel.time.classList.toggle('run', t.running); }
  }
  /* which of the phone's screens: looking, pair, on, lost, declined, busy */
  function go(at) {
    link.at = at; if (!panel) return; var p = panel; p.root.setAttribute('data-at', at); p.dot.className = 'rc-dot' + (at === 'on' ? ' ok' : '');
    put(p.where, at === 'on' ? 'On the TV' : at === 'lost' ? 'Finding the TV again' : 'Remote'); p.root.classList.toggle('off', at !== 'on');
    if (at === 'on') { quiet(); if (link.s) paint(); return; }
    if (at === 'lost') { say('wait', 'Finding the TV again', 'Your workout on the TV keeps going.'); return; }
    p.picks.textContent = ''; p.picks.removeAttribute('data-k'); p.pic.hidden = false; p.img.hidden = true; p.time.hidden = true; put(p.title, ''); put(p.sub, '');
    if (at === 'looking') say('wait', 'Looking for the TV', 'Open Mom and Lucy on the TV. The phone and the TV both need the home Wi-Fi.');
    if (at === 'pair') say('code', link.code, 'The TV shows the same number. Press OK on the TV remote, just this once.');
    if (at === 'declined') say('ask', 'The TV said no', 'Try once more?', [['Try again', function () { pipe.close(); go('looking'); pipe.open(); }]]);
    if (at === 'busy') say('ask', 'The TV is busy', 'Another phone is asking. Wait a moment.', [['Try again', function () { pipe.close(); go('looking'); pipe.open(); }]]);
  }
  var byName = null;
  function picture(s) { if (s.screen !== 'workout') return ''; var M = root.Program && root.Program.MOVES; if (s.id && /^[a-z0-9_]+$/.test(s.id)) return s.id; if (!M) return ''; if (!byName) { byName = {}; Object.keys(M).forEach(function (k) { if (!byName[M[k].name]) byName[M[k].name] = k; }); } return byName[s.title] || ''; }
  /* She stays in the middle when the wide still is cut to the phone's shape. */
  function aim() {
    var p = panel, c = root.Cues && link.s && root.Cues[face(link.s)], b = c && c.b, w = p.pic.clientWidth, h = p.pic.clientHeight, iw = h * 16 / 9; if (!b || !w || !h || iw <= w + 1) { p.img.style.objectPosition = ''; return; }
    p.img.style.objectPosition = Math.max(0, Math.min(100, ((b[0] + b[2]) / 2 * iw - w / 2) / (iw - w) * 100)).toFixed(1) + '% 50%';
  }
  function face(s) { return picture(s) || 'mob_hip_circles'; }      // off the exercises: her and Lucy, not a drawing
  function off(b, no) { b.setAttribute('aria-disabled', no ? 'true' : 'false'); }
  function paint() {
    var p = panel, s = link.s, id, work, picks, k; if (!p || !s) return; id = face(s); work = s.screen === 'workout';
    put(p.title, s.title || (work ? 'Exercise' : 'Mom and Lucy')); put(p.sub, [s.steps ? 'Move ' + s.step + ' of ' + s.steps : '', s.dose || ''].filter(Boolean).join(' \u00b7 '));
    var src = id ? 'media/' + id + '.jpg' : ''; if (src && p.img.getAttribute('src') !== src) { p.img.hidden = false; p.img.src = src; } if (!src) { p.img.hidden = true; p.img.removeAttribute('src'); }
    put(p.main, s.primary.label); p.main.classList.toggle('long', s.primary.label.length > 16);
    var going = s.playing || (s.timer && s.timer.running), res = /^(resume|carry on|continue)/i.test(s.primary.label); p.pause.setAttribute('data-c', going ? 'pause' : res ? 'resume' : 'play'); put(p.pause, going ? 'Pause' : res && work ? 'Resume' : 'Play'); off(p.pause, !work); off(p.next, !work); off(p.again, !work); off(p.home, s.screen === 'home' && !(s.choices || []).some(function (c) { return c.command === 'choose' && c.arg; }));
    picks = work ? [] : (s.choices || []).filter(function (c) { return c.label !== s.primary.label && NAMES.indexOf(c.command) >= 0; }); k = JSON.stringify(picks);
    p.root.classList.toggle('picking', picks.length > 0); p.pic.hidden = picks.length > 2;
    if (p.picks.getAttribute('data-k') !== k) { p.picks.setAttribute('data-k', k); p.from = 0; picksPage(picks); } aim(); clock();
  }
  function picksPage(all) {
    var p = panel, many = all.length > 6, n = many ? 5 : 6, list = all.slice(p.from, p.from + n); p.picks.textContent = '';
    p.picks.setAttribute('data-n', list.length + (many ? 1 : 0)); list.forEach(function (c) { p.picks.appendChild(btn('rc-p', c.label, function () { quiet(); send(c.command, c.arg); })); });
    if (many) p.picks.appendChild(btn('rc-p more', 'More', function () { p.from = p.from + n >= all.length ? 0 : p.from + n; picksPage(all); }));
  }
  /* The big words. Everything heard shows here in large type. */
  var sayT = 0, asking = null;
  function say(kind, big, small, buttons, stay) {
    if (!panel) return; var s = panel.say; clearTimeout(sayT); asking = null; s.className = 'rc-say ' + kind; s.textContent = ''; s.appendChild(el('p', 'rc-big' + (String(big).length > 26 ? ' long' : ''), big)); if (small) s.appendChild(el('p', 'rc-small', small));
    if (buttons) { var r = el('div', 'rc-ask'); buttons.forEach(function (b, i) { r.appendChild(btn(i ? 'rc-no' : 'rc-yes', b[0], b[1])); }); s.appendChild(r); }
    s.hidden = false; panel.root.classList.add('saying'); panel.root.classList.toggle('asking', !!buttons); if (/^(did|sorry|note)$/.test(kind)) sayT = setTimeout(quiet, stay || 2600);
  }
  function quiet() { clearTimeout(sayT); asking = null; if (!panel) return; if (link.at !== 'on') return; panel.say.hidden = true; panel.root.classList.remove('saying', 'asking'); }

  /* ---------- 6. Talk ---------- */
  var SR = root.SpeechRecognition || root.webkitSpeechRecognition, ears = {
    on: false, off: false, r: null,
    has: function () { return native ? !!info.speech : !!SR && root.isSecureContext !== false; },
    start: function () {
      if (this.on || this.off || link.at !== 'on') return; this.on = true; panel.root.classList.add('listening'); put(panel.talk.lastChild, 'Listening'); say('hear', 'Listening', 'Say next, pause, or count for me.');
      clearTimeout(this.t); this.t = setTimeout(function () { ears.done(); }, 12000);
      if (native) { post({ t: 'listen' }); return; }
      var r, last = null, me2 = this; try { r = this.r = new SR(); r.lang = 'en-US'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false; } catch (e) { this.end(); return heard('trouble'); }
      r.onresult = function (e) { var x = e.results[e.results.length - 1], a = [], i; for (i = 0; i < x.length; i++) a.push(x[i].transcript); last = a; if (x.isFinal) { me2.end(); heard('final', a); } else heard('partial', a); };
      r.onerror = function (e) { if (me2.r !== r) return; me2.end(); heard(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'blocked' : e.error === 'network' ? 'offline' : e.error === 'aborted' ? 'end' : 'nothing'); };
      r.onend = function () { if (me2.r !== r) return; me2.end(); if (last) heard('final', last); else heard('nothing'); };
      try { r.start(); } catch (e) { this.end(); heard('trouble'); }
    },
    done: function () { if (!this.on) return; if (native) post({ t: 'done' }); else if (this.r) try { this.r.stop(); } catch (e) { /* ended */ } },
    stop: function () { if (!this.on) return; if (native) post({ t: 'hush' }); else if (this.r) { var r = this.r; this.r = null; try { r.abort(); } catch (e) { /* ended */ } } this.end(); },
    end: function () { this.on = false; this.r = null; clearTimeout(this.t); if (panel) { panel.root.classList.remove('listening'); put(panel.talk.lastChild, 'Talk'); } }
  };
  /* Press and hold, or tap and speak. The microphone is off at every other moment. */
  function talkButton(b) {
    var at = 0, wasOn = false;
    b.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); wasOn = ears.on; at = Date.now(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (!wasOn) { buzz(18); question = asking; ears.start(); } });
    b.addEventListener('pointerup', function () { if (!at) return; if (wasOn || Date.now() - at > 600) ears.done(); at = 0; });
    b.addEventListener('pointercancel', function () { if (at) { at = 0; ears.stop(); quiet(); } });
    b.addEventListener('click', function (e) { if (e.detail === 0) { if (ears.on) ears.done(); else { question = asking; ears.start(); } } }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  var question = null;
  function heard(kind, alts) {
    if (!panel) return;
    if (kind === 'partial') { if (ears.on || !native) say('hear', '\u201c' + alts[0] + '\u201d', ''); return; }
    if (kind === 'start') return; if (kind === 'end') { quiet(); return; }
    if (kind === 'ready') { say('note', 'The microphone is ready', 'Press Talk and say it.', null, 6000); return; }
    if (kind === 'blocked') { say('note', 'The microphone is off for this app', 'The buttons do everything too.', null, 6000); if (!native) { ears.off = true; panel.root.classList.add('mute'); } return; }
    if (kind === 'offline') { say('note', 'Talking needs the internet right now', 'The buttons still work.', null, 6000); return; }
    if (kind === 'none') { ears.off = true; panel.root.classList.add('mute'); quiet(); return; }
    if (kind === 'trouble') { say('note', 'Talking is not working right now', 'The buttons do everything too.', null, 6000); return; }
    if (kind !== 'final' || !alts || !alts[0]) { say('sorry', 'I did not hear anything', 'Press Talk and try once more.', null, 4500); return; }
    understand(alts);
  }
  function understand(alts) {
    var s = link.s, m = match(alts, s), words = String((m && m.heard) || alts[0]), said = '\u201c' + (words.length > 52 ? words.slice(0, 50).replace(/\s+\S*$/, '') + ' \u2026' : words) + '\u201d', q = question; question = null;
    if (q && m && m.no) { quiet(); return; } if (q && m && m.name === 'ok') { q(); return; }
    if (!m) { say('sorry', said, 'I am not sure what to do with that. Try next, pause, or count for me.', null, 6000); return; }
    if (m.no) { say('did', said, 'All right.'); return; }
    if (m.hint) { say('note', said, m.hint, null, 7000); return; }
    function act() { send(m.name, m.arg, m.heard, function (ok) {
      if (ok === null) say('sorry', said, 'The TV did not hear that. Please try again.', null, 5000);
      else if (m.care) say('care', 'Sit down and rest', 'If your chest hurts, you cannot breathe, or you cannot get up, call 911 now.', [['I am all right', function () { quiet(); }]]);
      else say('did', said, ok ? m.note || m.label : m.name === 'next' && last() ? 'This is the last one. ' + LASTONE : 'Nothing to do for that on this screen.', null, m.note || !ok ? 6000 : 2600); }); }
    if (m.care) { act(); return; }
    var inside = s && s.screen === 'workout'; if (inside && m.name === 'start_day') { m.name = 'ok'; m.label = s.primary.label; }
    if (inside && m.name === 'feeling' && m.arg !== 'good') {      // an ache or a tired spell in the middle: hold still, and leave the choice to her. Her levels stay as they are
      send('pause', '', m.heard, function (ok) { if (ok === null) say('sorry', said, 'The TV did not hear that. Please try again.', null, 5000); else say('ask', 'Take it easy', said, [['A gentler one', function () { quiet(); send('easier'); }], ['Leave this one out', function () { quiet(); send('next'); }], ['I am all right', quiet]]); }); return;
    }
    var change = inside && m.name === 'choose';
    if (m.sure < .9 || change) { say('ask', change ? 'Change to ' + m.label + '?' : 'Did you mean ' + m.label + '?', said, [['Yes', act], [change ? 'No, keep going' : 'No', quiet]]); asking = act; return; }
    act();
  }

  /* ---------- 7. Her progress, the same on the paired phone and the TV. Only in the app; the web page has its shared record for this ----------
     Both show each other a small summary when they connect and after every save. When they differ the phone asks for the TV's save, joins the two
     (store.js has the rules) and hands the result back. Nobody's save is changed while a workout is open: it waits for the finish or the main screen. */
  var ST = root.Store, WHO = 'mom', PART = 8000, sync = { on: false, peers: {}, owed: {}, held: null, got: {}, rounds: 0, soon: 0, n: 0 };
  function calm() { return !/^(hello|workout|checkin)$/.test(state().screen); }
  function canSync() { return !!(native && ST && ST.merge && root.Program); }
  function tellOther(to, o) { o.t = 'sync'; o.who = WHO; if (isTV()) { o.to = to; post(o); } else if (link.at === 'on') pipe.send(o); }
  function summary(to) { var s = ST.mine(root.Program), t = ST.savedAt(s); tellOther(to, { k: 'sum', n: s.total, last: s.lastT, age: t ? Math.max(0, Date.now() - t) : 1e13, h: ST.mark(s) }); }
  function handOver(to, s, age, base) {
    var text = JSON.stringify(s), n = Math.ceil(text.length / PART), id = ++sync.n, i; if (n > 64) return;
    for (i = 0; i < n; i++) tellOther(to, { k: 'part', id: id, i: i, n: n, age: age, base: base || '', d: text.substr(i * PART, PART) });
  }
  function whole(m) {                // the pieces of one save, put back together
    var g = sync.got[m.from || 'tv']; if (!(m.n > 0 && m.n <= 64 && m.i >= 0 && m.i < m.n) || typeof m.d !== 'string' || m.d.length > PART) return null;
    if (!g || g.id !== m.id || g.n !== m.n) g = sync.got[m.from || 'tv'] = { id: m.id, n: m.n, p: [], c: 0 }; if (g.p[m.i] === undefined) { g.p[m.i] = m.d; g.c += 1; }
    if (g.c < g.n) return null; delete sync.got[m.from || 'tv']; try { return JSON.parse(g.p.join('')); } catch (e) { return null; }
  }
  function ages(age) { return Date.now() - Math.max(0, +age || 0); }
  function onSync(m) {
    if (!canSync() || m.who !== WHO) return; var P = root.Program, tvSide = isTV(), from = tvSide ? m.from : '', own, all, s;
    if (tvSide) sync.peers[from] = 1;
    if (m.k === 'sum' && tvSide) { if (calm()) summary(from); else sync.owed[from] = 1; }
    else if (m.k === 'sum') { own = ST.mine(P); if (m.h === ST.mark(own)) { sync.rounds = 0; return; } if (!calm()) { sync.owed.tv = 1; return; } if (++sync.rounds <= 4) tellOther('', { k: 'want' }); }      // two versions that never agree stop after a few tries
    else if (m.k === 'want' && tvSide) { if (!calm()) { sync.owed[from] = 1; return; } own = ST.mine(P); handOver(from, own, Math.max(0, Date.now() - ST.savedAt(own)), ST.mark(own)); }
    else if (m.k === 'part') {
      s = whole(m); if (!s) return;
      if (tvSide) { sync.held = { s: s, when: ages(m.age), base: m.base, from: from }; settle(); return; }
      if (!calm()) { sync.owed.tv = 1; return; } own = ST.mine(P); var theirs = P.sanitize(s), a = ST.savedAt(own), b = ages(m.age), when = Math.max(a, b); all = ST.merge(P, own, theirs, a >= b);
      if (ST.mark(all) !== ST.mark(own) && !ST.replace(P, all, when)) return;
      if (ST.mark(all) !== ST.mark(theirs)) handOver('', all, Math.max(0, Date.now() - when), ST.mark(theirs));
    }
  }
  /* Whatever had to wait for the end of a workout. A joined save made from an older one is thrown away and made again, so the workout just finished is in it. */
  function settle() {
    if (!sync.on || !calm()) return; var h = sync.held, k;
    if (h) { sync.held = null; if (ST.mark(ST.mine(root.Program)) === h.base) ST.replace(root.Program, h.s, h.when); for (k in sync.peers) sync.owed[k] = 1; }
    for (k in sync.owed) { delete sync.owed[k]; summary(k); }
  }
  function saved() { sync.rounds = 0; clearTimeout(sync.soon); sync.soon = setTimeout(function () { if (isTV()) for (var k in sync.peers) sync.owed[k] = 1; else if (link.at === 'on') sync.owed.tv = 1; settle(); }, 400); }
  if (canSync()) { sync.on = true; ST.onSave(saved); }

  /* ---------- 8. The shared notebook of the private web page: a second way to link, for his own two screens ---------- */
  function notebook(db) {
    var P = 'remote/phone', T = 'remote/tv', out = {}, q = Promise.resolve();
    function write(path, o) { var c = JSON.parse(JSON.stringify(o)); q = q.then(function () { return db.doc(path).set(c); }).catch(function () { /* the buttons will say so */ }); }
    if (isTV()) {
      var first = true, hello = ''; tvStart(function (m) { if (m.t === 'state') { out.s = m.s; out.since = Date.now(); } else if (m.t === 'ack') out.ack = { i: m.i, ok: m.ok }; else return; if (hello) { out.now = Date.now(); write(T, out); } });
      db.doc(P).onSnapshot(function (n) { if (n.metadata && n.metadata.fromCache) return; var m = n.exists ? n.data() : null, old = first; first = false; if (!m) return;
        if (m.hello && m.hello !== hello && (!old || Date.now() - m.when < 60000)) { hello = out.hello = m.hello; out.s = plain(state()); out.since = out.now = Date.now(); write(T, out); }
        if (!old && m.cmd && m.hello === hello) fromPhone({ from: 'book', i: m.cmd.i, at: m.cmd.at, name: m.cmd.name, arg: m.cmd.arg, heard: m.cmd.heard }, 7000); }, function () { /* no link */ });
    } else {
      var mine = '', stop = null; link.patience = 7000;
      pipe = { quiet: true, open: function () { var on = false; if (stop) stop(); mine = hex(6); stop = db.doc(T).onSnapshot(function (n) { var m = n.exists ? n.data() : null; if (!m || m.hello !== mine) return; if (!on) { on = true; fromTv({ t: 'ok' }); } fromTv({ t: 'state', s: m.s, now: m.now, age: m.now - m.since }); if (m.ack) fromTv({ t: 'ack', i: m.ack.i, ok: m.ack.ok }); }, function () { stop = null; });
        write(P, { hello: mine, when: Date.now() }); }, send: function (o) { if (o.t === 'cmd') write(P, { hello: mine, when: Date.now(), cmd: { i: o.i, at: o.at, name: o.name, arg: o.arg, heard: o.heard } }); }, close: function () { if (stop) stop(); stop = null; } };
      cover();
    }
  }

  /* ---------- 9. Where it appears ---------- */
  function cover() {
    if (!pipe || webOnly || isTV()) return; var box = d.getElementById('open'); if (!box || box.querySelector('.rc-cover')) return;
    var b = el('button', 'btn rc-cover'); b.type = 'button'; b.innerHTML = CTL + '<span>Be the remote</span>'; b.addEventListener('click', openRemote); box.appendChild(b);
  }
  var lock = null;
  function wake(on) { try { if (!navigator.wakeLock) return; if (on && !d.hidden) navigator.wakeLock.request('screen').then(function (l) { if (panel) lock = l; else l.release(); }, function () { /* stays as it was */ }); else if (lock) { lock.release(); lock = null; } } catch (e) { /* fine */ } }
  root.addEventListener('resize', function () { if (panel && link.s && link.at === 'on') aim(); });
  d.addEventListener('visibilitychange', function () {
    if (!panel) return; if (d.hidden) { ears.stop(); clearTimeout(retry); miss(); if (link.at === 'on') go('lost'); pipe.close(); } else { wake(true); link.tries = 0; if (link.at !== 'on') { if (link.at === 'pair') go('looking'); pipe.open(); } }
  });
  root.addEventListener('keydown', function (e) { if (panel && /^(GoBack|Escape|BrowserBack)$/.test(e.key) && !webOnly) { e.preventDefault(); e.stopImmediatePropagation(); closeRemote(); } }, true);
  if (root.TV && root.TV.back) { var oldBack = root.TV.back; root.TV.back = function () { if (sheet) { root.dispatchEvent(new KeyboardEvent('keydown', { key: 'GoBack' })); return true; } if (panel) { closeRemote(); return true; } return oldBack(); }; }

  root.Remote = {
    media: media, match: match, label: label, run: run, open: openRemote, close: closeRemote,
    fromNative: function (m) {
      if (!m || !m.t) return; if (isTV()) { fromServer(m); return; }
      if (m.t === 'found') { if (panel) nativePipe.found(m); } else if (m.t === 'up') up(); else if (m.t === 'down') down(); else if (m.t === 'rx') { if (panel) fromTv(m.d); }
      else if (m.t === 'speech') { if (m.kind !== 'partial' && m.kind !== 'start') ears.end(); heard(m.kind, m.alts); }
      else if (m.t === 'awake' && panel) { pipe.close(); link.tries = 0; miss(); if (link.at === 'on') go('lost'); else if (link.at === 'pair') go('looking'); pipe.open(); }      // the app came back to the front
    }
  };
  if (native && isTV()) { tvStart(post); post({ t: 'up' }); tvPush(true); }
  else if (native) pipe = nativePipe;
  else if (webOnly) {
    pipe = webPipe; meNow(); var k = /^#k=([0-9a-f]{8})\.([0-9a-f]{32})$/.exec(location.hash); if (k) { me.scan = { id: k[1], key: k[2] }; store(me); try { history.replaceState(null, '', '/'); } catch (e) { location.hash = ''; } } openRemote();
  } else if (root.sharedHost && typeof root.sharedHost.use === 'function') Promise.resolve().then(function () { return root.sharedHost.use('db'); }).then(function (db) { if (db) notebook(db); }).catch(function () { /* no link here */ });
  var A = d.getElementById('app'), M = d.getElementById('modal'); if (root.MutationObserver) { if (A) new MutationObserver(cover).observe(A, { childList: true }); if (M) new MutationObserver(settings).observe(M, { childList: true }); } cover();
})(typeof window !== 'undefined' ? window : this);
