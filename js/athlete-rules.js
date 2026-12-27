/* DugoutLab Athlete Plan: training content and decision rules.
   Layer 1 (what we teach and the rules we follow) and Layer 4 (the plan engine).
   Pure functions, no DOM, no network. athlete.html only renders what this returns.

   Every rule carries an id, a plain-language "why" the athlete or parent sees, and a source key
   from SOURCES. Change a rule here and every athlete's next plan follows it.

   No rule goes in here without good evidence behind it, or a plain label saying it is our call (Dec 2026 evidence sweep).
   Kept on purpose:
   - No throwing or pitching work. Ever. Pitching is logged as reported workload only. (Site choice.) The one line about it: do not pitch or throw hard with arm pain.
   - An adult watches every loaded set. No barbell: this is a home plan. (Site choice.)
   - Growth spurt reported: jumps, landings and sprints stay at a steady dose, dumbbells stay at the same weight, the depth drop waits. (Thin evidence, our call.)
   - Growth spurt reported, age 10 and up: 20-yard sprints two days a week, building toward 16. (Dose from a meta-analysis in boys. The build is our call.)
   - Reported discomfort changes only the moves that load the sore area. Knee or heel stops jumping. We never diagnose and never clear anyone to play. (Thin evidence, our call.)
   Age sets where an athlete starts. Practice opens the harder moves (see levelOf). */
window.DL_RULES = (function () {
  'use strict';

  /* ---------- sources ---------- */
  var SOURCES = {
    ltad: 'Sport for Life, Long-Term Development framework (Balyi et al.). Stage names only. A coaching consensus model, not tested science. Its "windows of trainability" are contested (Ford et al., 2011, J Sports Sci), so ages are guides, not gates.',
    nsca2009: 'Faigenbaum et al. (2009). Youth Resistance Training: Updated Position Statement Paper from the NSCA. J Strength Cond Res. Light loads, correct technique, gradual progression, qualified supervision. Strength 1 to 3 sets of 6 to 15, power 1 to 3 sets of 3 to 6. About 1 minute of rest is enough for most children.',
    lloyd2014: 'Lloyd et al. (2014). Position Statement on Youth Resistance Training: the 2014 International Consensus. Br J Sports Med. Resistance training is safe and effective for youth when appropriately prescribed and supervised.',
    lloyd2016ltad: 'Lloyd et al. (2016). NSCA Position Statement on Long-Term Athletic Development. J Strength Cond Res. Readiness over age. Movement competency through childhood.',
    lloyd2016phv: 'Lloyd, Radnor, De Ste Croix, Cronin and Oliver (2016). Changes in sprint and jump performances after traditional, plyometric, and combined resistance training in male youth pre- and post-peak height velocity. J Strength Cond Res 30(5):1239-1247. 80 boys, 6 weeks. Jump training and combined strength and jump training both worked, before and after the growth spurt.',
    aap2020: 'Stricker, Faigenbaum, McCambridge and the AAP Council on Sports Medicine and Fitness (2020). Resistance Training for Children and Adolescents. Pediatrics 145(6). Start with little or no load, learn the technique, then add weight in 5 to 10 percent steps, well supervised. No apparent harm to growth or growth plates. About 1 minute of rest for beginners.',
    bergeron2015: 'Bergeron et al. (2015). International Olympic Committee consensus statement on youth athletic development. Br J Sports Med. Names Osgood-Schlatter and Sever as growth-related problems and says growth may predispose some athletes to injury.',
    myer2009: 'Myer et al. (2009). Youth versus adult weightlifting injuries presenting to US emergency rooms. J Strength Cond Res. At ages 8 to 13, about 77 percent were accidents, most often a dropped weight or a pinch.',
    parry2024: 'Parry et al. (2024). Growth, maturation and injury in youth athletes, a review of 30 studies. Br J Sports Med. Growth-related injuries were most common around the growth spurt. Mostly boys in soccer academies, and the studies were generally low quality.',
    johnson2023: 'Johnson et al. (2023). Can we reduce injury risk during the adolescent growth spurt? Ann Hum Biol. 77 boys in one soccer academy, no comparison group. High-risk players got lighter impact plus landing, balance and strength work, and were hurt less.',
    moran2017: 'Moran et al. (2017). Resistance training and maturity in boys, a meta-analysis of 19 studies. J Sports Sci. Strength gains during the growth spurt were as large as after it.',
    moranSprint2017: 'Moran, Sandercock, Rumpf and Parry (2017). Variation in responses to sprint training in male youth athletes, a meta-analysis of 14 studies. Int J Sports Med 38(1):1-11. Boys got faster during the growth spurt (5 studies) and after it (7 studies). Before it there was no clear gain (2 studies). Suggested dose: twice a week, up to 16 sprints of about 20 meters, more than 90 seconds between them. Boys only, mostly soccer. Study quality was generally low.',
    moranSprint2018: 'Moran et al. (2018). Maturation-related adaptations in running speed in response to sprint training in youth soccer players. J Sci Med Sport 21(5):538-542. 42 boys, 16 sprints of 20 meters once a week. Boys before the growth spurt got faster. The 7 who trained during it did not beat their comparison group.',
    yang2014: 'Yang et al. (2014). Risk-prone pitching activities and injuries in youth baseball, findings from a national sample. Am J Sports Med. A survey of 754 pitchers ages 9 to 18. Often pitching with arm pain went with 7.5 times the odds of injury, often pitching with a tired arm with 7.9 times. A link from a survey, not proof of cause.',
    faig2014: 'Faigenbaum et al. (2014). Integrative neuromuscular training in 7-year-old children. J Athl Train 49(2). 40 second graders did squat jumps, 90-degree jumps and balance work twice a week for 8 weeks with trained instructors. No injuries reported.',
    drouzas2020: 'Drouzas et al. (2020). J Hum Kinet. 68 boys, average age about 10, did one-leg or two-leg jump training for 10 weeks and got faster and jumped farther. No injuries stated. The authors still advise young athletes to avoid depth jumps.',
    steib2017: 'Steib et al. (2017). Neuromuscular training dose in youth athletes, a meta-analysis of 16 trials. Front Physiol. Leg injuries were about 50 percent lower with 2 sessions a week and 60 percent lower with 3. Once a week was not a clear benefit. Sessions of 10 to 15 minutes worked about as well as longer ones. Mostly ages 12 to 18.',
    rossler2018: 'Rossler et al. (2018). 11+ Kids warm-up, a randomized trial of 3,895 soccer players about 7 to 13. Sports Med. A warm-up of about 18 minutes cut injuries by 48 percent. 96 percent were boys.',
    aap2024: 'Brenner, Watson and the AAP Council on Sports Medicine and Fitness (2024). Overuse Injuries, Overtraining, and Burnout in Young Athletes. Pediatrics 153(2). Expert advice: at least 1 day off a week from organized sports, and 2 to 3 months off from each sport a year.',
    mossman2022: 'Mossman et al. (2022). Autonomy support in sport and exercise, a meta-analysis of 131 samples. Athletes who get choice and input are more motivated. These are links, not proof of cause.',
    webster2018: 'Webster and Hewett (2018). Meta-analysis of meta-analyses of ACL injury reduction training programs. J Orthop Res. Programs like this cut ACL injury rates by roughly half, mostly studied in teenage girls playing soccer, basketball and handball. Not tested in baseball or softball.',
    mandelbaum2005: 'Mandelbaum et al. (2005). Effectiveness of a neuromuscular and proprioceptive training program (PEP) in preventing ACL injuries in female athletes. Am J Sports Med.',
    vanhooren2016: 'Van Hooren and Bosch (2016). Influence of Muscle Slack on High-Intensity Sport Performance: A Review. Strength Cond J 38(5):75-87. A theory review: force has to be ready before contact (pre-tension). An idea about timing, not a tested training plan for kids.',
    szymanski2007: 'Szymanski et al. (2007). Effect of Twelve Weeks of Medicine Ball Training on High School Baseball Players. J Strength Cond Res. 49 players ages 14 to 18 used 11, then 9, then 6.6 lb balls (5, 4 and 3 kg) for 12 weeks and gained more rotational power than the comparison group.',
    wulf2016: 'Wulf and Lewthwaite (2016). Optimizing performance through intrinsic motivation and attention for learning: the OPTIMAL theory. Psychon Bull Rev. A theory that cues pointing outside the body, plus choice, help learning. Later reviews that corrected for unpublished studies (McKay 2022, 2024) found small to no average benefit.',
    aspen2019: 'Aspen Institute Project Play and Utah State University (2019). National survey of youth-sports parents. "Not fun anymore" was the most common reason given for a child quitting a sport.',
    alphafit: 'Ruiz et al. (2011). Field-based fitness assessment in young people: the ALPHA health-related fitness test battery for children and adolescents. Br J Sports Med 45:518-524. The standing broad jump is a valid, reliable field test of lower-body muscular fitness in youth.',
    fitnessgram: 'The Cooper Institute. FITNESSGRAM Test Administration Manual. Youth push-up and trunk tests. Our 30-second push-up count is an adapted version, not the official test.',
    ours: 'DugoutLab call. Our own judgment for parent-led and volunteer-led training. Not a research finding, and yours to change.'
  };

  /* ---------- stages (names from LTAD, content ours) ---------- */
  var STAGES = {
    fun: { key: 'fun', name: 'FUNdamentals', ages: '6 to 9', focus: 'Fall in love with movement', color: '#7A9480',
      goal: 'Build body control through play. Movement variety and fun first, with a little strength work. The win is a kid who loves to move and can handle their own bodyweight.' },
    learn: { key: 'learn', name: 'Learn to Train', ages: '10 to 12', focus: 'Explore and build skills', color: '#5C7A62',
      goal: 'A great stretch for learning how to move. Build strength, soft landings and clean movement. Many girls hit their growth spurt at 10 to 12, many boys at 12 to 14.' },
    train: { key: 'train', name: 'Train to Train', ages: '13 to 15', focus: 'Through the growth spurt', color: '#C89B46',
      goal: 'Strength and power take off here. Sore knees and heels get more common around the growth spurt. Form leads. Add load as form holds, with an adult watching.' },
    compete: { key: 'compete', name: 'Train to Compete', ages: '16 to 18', focus: 'Build the real engine', color: '#3E5A43',
      goal: 'Time to build real strength and power. Barbell and heavy work belong with a qualified coach in the room, so this home plan does not include them. With a coach, the research supports more.' }
  };
  var STAGE_ORDER = ['fun', 'learn', 'train', 'compete'];
  function stageOf(age) { age = +age || 10; return age <= 9 ? 'fun' : age <= 12 ? 'learn' : age <= 15 ? 'train' : 'compete'; }
  function stageAtLeast(s, min) { return STAGE_ORDER.indexOf(s) >= STAGE_ORDER.indexOf(min); }

  /* ---------- wizard vocab ---------- */
  var GEAR = [
    { id: 'rope', label: 'Jump rope' },
    { id: 'box', label: 'Box, step or sturdy bench' },
    { id: 'medball', label: 'Medicine ball' },
    { id: 'waterbag', label: 'Water bag (aqua bag)' },
    { id: 'bands', label: 'Resistance bands' },
    { id: 'cones', label: 'Cones or markers' },
    { id: 'bar', label: 'Pull-up bar' },
    { id: 'db', label: 'Light dumbbells', load: 1 }
  ];
  var OPTIONS = {
    sport: [['baseball', 'Baseball'], ['softball', 'Softball']],
    position: [['everywhere', 'Everywhere (still trying spots)'], ['infield', 'Infield'], ['outfield', 'Outfield'], ['catcher', 'Catcher'], ['pitcher', 'Pitcher']],
    exp: [['new', 'New to training'], ['some', 'Some (a few months)'], ['exp', 'A year or more']],
    season: [['off', 'Off-season'], ['pre', 'Pre-season'], ['in', 'In-season'], ['tourney', 'Tournament-heavy']],
    goal: [['move', 'Move better'], ['strong', 'Get stronger'], ['fast', 'Get faster'], ['healthy', 'Stay healthy all season'], ['habit', 'Build the habit']],
    spurt: [['no', 'Not yet'], ['yes', 'In one now'], ['unsure', 'Not sure']],
    days: [[2, '2 days'], [3, '3 days'], [4, '4 days']],
    minutes: [[10, '10 min'], [20, '20 min'], [30, '30 min']],
    discomfort: [['none', 'Nothing'], ['knee', 'Knee or heel'], ['arm', 'Arm or shoulder'], ['back', 'Back'], ['other', 'Something else']],
    who: [['parent', 'A parent runs it'], ['coach', 'A coach runs it'], ['athlete', 'The athlete runs it, a parent checks in']],
    feel: [['easy', 'Easy'], ['ok', 'Just right'], ['hard', 'Hard']]
  };
  function label(group, v) { var o = OPTIONS[group] || []; for (var i = 0; i < o.length; i++) if (String(o[i][0]) === String(v)) return o[i][1]; return String(v == null ? '' : v); }

  /* ---------- doses ---------- */
  /* Strength sets x reps by stage and tier (0 start, 1, 2). Inside NSCA 1 to 3 sets of 6 to 15. */
  var STRENGTH = { fun: [[1, 10], [2, 10], [2, 12]], learn: [[2, 8], [2, 10], [3, 10]], train: [[2, 8], [3, 8], [3, 10]], compete: [[3, 8], [3, 10], [4, 8]] };
  /* Power sets x reps by stage. NSCA 1 to 3 sets of 3 to 6. */
  var POWER = { fun: [1, 5], learn: [2, 5], train: [2, 5], compete: [3, 5] };
  var DEFAULTS = { tierFor: { new: 0, some: 1, exp: 1 }, maxTier: 2 };

  /* Week wave inside a 4-week block: learn it, add a little, then hold the top. An easy week is a choice at check-in, never forced:
     no youth study shows a scheduled easy week helps. */
  var WEEKS = [
    { n: 1, name: 'Learn it', note: 'Easy end of every range. Two reps left in the tank.' },
    { n: 2, name: 'Add a little', note: 'One more rep per set, or a touch more control.' },
    { n: 3, name: 'Best week', note: 'Top of the range. Best quality reps.' },
    { n: 4, name: 'Own it', note: 'Same work as last week, done better. Worn down? Pick an easy week at the next check-in.' }
  ];
  var EASY_WEEK = { n: 0, name: 'Easy week', note: 'Fewer sets, because you asked for it. Move well and feel fresh.' };
  function wave(sets, reps, weekNo, isPower) {
    weekNo = weekNo || 1;
    if (weekNo === 1) return [sets, isPower ? reps : Math.max(5, reps - 2)];
    if (weekNo === 3) return [sets, isPower ? reps : reps + 2];
    if (weekNo === 4) return [Math.max(1, sets - 1), reps]; /* the easy week */
    return [sets, reps];
  }
  function doseText(sr, each) { return sr[0] + ' x ' + sr[1] + (each ? ' each' : ''); }

  /* ---------- rules (id, why, source) ---------- */
  var RULES = {
    stage: { src: ['ltad', 'ours'], why: function (s) { return 'Age sets where you start: ' + STAGES[s].name + ' (' + STAGES[s].ages + '). Experience opens the harder moves, so a younger kid who trains is not held back by a birthday. The starting points are our call.'; } },
    bodyweight: { src: ['aap2020', 'lloyd2014'], why: 'Learn the move first. Start with no load or a light one, and add weight when form holds. That is expert guidance at every age. It is not a rule that kids must wait for weights.' },
    dbUnlock: { src: ['aap2020', 'myer2009', 'ours'], why: function (spurt) { return 'Light dumbbells are in, with an adult watching every loaded set. ' + (spurt ? 'During the growth spurt, keep the weight where it is and add clean reps instead. That part is our call. ' : 'Pick a weight they can lift for 10 to 15 clean reps, then go up 5 to 10 percent when that gets easy. ') + 'Clear floor, shoes on: in emergency room data for ages 8 to 13, most weight-training injuries were accidents like a dropped weight.'; } },
    dbLocked: { src: ['ours'], why: 'Dumbbells wait for now. Under 13, an adult has to run the sessions. They also rest while an arm, a back or an unnamed spot is sore. Our caution, not a research finding.' },
    spurt: { src: ['parry2024', 'johnson2023', 'moran2017', 'ours'], why: 'Growth spurt reported. Sore knees and heels are more common in this window. Landings and jumps stay in at a steady dose, and only the hardest drop jump waits. Dumbbells stay at the same weight. If knees or heels get sore, report it and the jumping stops. Holding steady is our call: it has barely been tested. Reported by you, not a diagnosis.' },
    sprint: { src: ['moranSprint2017', 'moranSprint2018', 'ours'], why: function (x) {
      return 'Growth spurt sprints: ' + x.now + ' x 20 yards, ' + (x.days === 1 ? 'one day' : x.days + ' days') + ' a week, 90 seconds or more between. ' +
        (x.now < x.cap ? 'The plan adds 2 after a good week, up to ' + x.cap + ' in the time you picked. ' : 'That is the most that fits the time you picked. ') +
        (x.cap < 16 ? 'The research goes up to 16, which takes 30 minutes a day on 3 or more days. ' : '') +
        (x.days === 1 ? 'The research used two days. Pick a third day or 20 minutes to get there. ' : 'Put a day between sprint days. ') +
        (x.noJumpBlock ? 'With two days a week, the sprints take the place of the jump block. ' : '') +
        'In boys, sprint training during the growth spurt made them faster across 5 studies. One small study by the same group saw no gain in this window with one day a week, and girls were not tested. Starting at 4 and adding 2 is our call.'; } },
    spurtUnsure: { src: ['parry2024'], why: 'Not sure about a growth spurt? Watch for a fast height jump, a new shoe size, or sore knees or heels. If you see those, answer "In one now" at the next check-in. Nothing changes until you do.' },
    warm: { src: ['rossler2018', 'steib2017', 'webster2018'], why: 'Every session opens with landing, balance and side-to-side work, for boys and girls. Full versions of 10 to 20 minutes, two or three times a week, cut injuries by about half in trials. Ours is shorter, so do not expect the whole effect. Got time? Run it twice.' },
    move: { src: ['lloyd2016phv', 'faig2014', 'drouzas2020'], why: 'The Power block is jumping, landing and quick feet: land, stick, bounce. Jump training has helped kids sprint and jump better before, during and after the growth spurt, and mixing it with strength is a good default.' },
    waterbag: { src: ['vanhooren2016', 'ours'], why: 'Water bag work is in because you have one. The water shifts, so the body has to brace. That idea is plausible and not yet tested in kids. Set the weight by body weight, bag and water together: about 3 to 6 percent for anything fast, up to 10 percent for squats and carries. For a 60 lb kid that is 2 to 4 lb, up to 6. Go up when 15 clean reps are easy. The percentages are our starting point, not research.' },
    medball: { src: ['szymanski2007', 'ours'], why: 'Rotational medicine-ball throws are in because you have a ball. High school players in one 12-week study trained with 6.6 to 11 lb. For younger kids start around 2 to 5 lb. The ball should still fly fast.' },
    dose: { src: ['nsca2009'], why: 'Sets and reps sit inside the NSCA youth ranges: strength 1 to 3 sets of 6 to 15, power 1 to 3 sets of 3 to 6.' },
    season: { src: ['steib2017', 'aap2024'], why: 'In season: keep going, short and easy to fit in. Two short sessions a week is a good target, since that is where trials saw fewer leg injuries. You choose the number, nothing is capped. Keep at least one full day off a week from organized sports.' },
    heavy: { src: ['aap2024', 'ours'], why: 'Five or more games and practices this week. Nothing is cut for you. If they look worn out, skip a session or pick an easy week. Keep at least one full day off a week.' },
    knee: { src: ['ours'], why: 'Knee or heel discomfort reported. No hopping, jumping or sprinting this week. The Power block becomes balance, step-downs and mobility, and squats and lunges hold at the easiest dose. The rest of the plan carries on. When it clears, come back in steps: landings, small hops, then full jumps. If it lasts two weeks, have a professional look.' },
    arm: { src: ['yang2014', 'ours'], why: 'Arm or shoulder discomfort reported. Do not pitch or throw hard with arm pain. In a survey of 754 pitchers ages 9 to 18, the ones who often pitched with arm pain had 7.5 times the odds of injury. In this plan, overhead moves, hangs, throws and dumbbells come out. Push-ups and rows stay at the easiest dose, only if they do not hurt. The rest of the plan carries on. This plan has no throwing work by design. If it lasts two weeks, have a professional look.' },
    back: { src: ['ours'], why: 'Back discomfort reported. Twisting, throws, carries and weights come out. Planks, dead bugs and bird dogs stay at the easiest dose, only if they do not hurt. The rest of the plan carries on. If it lasts two weeks, have a professional look.' },
    other: { src: ['ours'], why: 'Something else reported. We cannot tell which moves load it, so everything holds at the easiest dose and dumbbells wait until it clears. If it is a knee, heel, arm, shoulder or back, pick that instead and only those moves change. We do not diagnose; if it lasts, have a professional look.' },
    progress: { src: ['aap2020', 'nsca2009', 'ours'], why: 'A good week moves the dose up: nearly every session done, two or more felt easy, none felt hard. Going up as it gets easy is the guidance. The exact trigger is ours.' },
    sprintUp: { src: ['ours'], why: 'Two more sprints on each sprint day.' },
    sprintOff: { src: ['moranSprint2017', 'ours'], why: 'Growth spurt sprints come out, since the growth spurt is no longer reported.' },
    hold: { src: ['ours'], why: 'Two sessions felt hard, so the dose stays put this week.' },
    easy: { src: ['ours'], why: 'Easy week, because you asked for one: fewer sets, same moves. Good after a run of games, poor sleep or a cold. Nobody has shown kids need one on a schedule.' },
    play: { src: ['aspen2019', 'mossman2022'], why: 'Play is in the plan on purpose. Losing interest is the top reason parents give when a kid quits a sport, and kids who get a say tend to be more motivated.' },
    noThrow: { src: ['ours'], why: 'No throwing or pitching work lives in this plan. Throwing volume has to be managed by someone who can see the athlete and the real game schedule.' },
    tests: { src: ['alphafit', 'fitnessgram', 'ours'], why: 'Test day opens every 4-week block: six quick tests, about 10 minutes. Each kid beats only their own last number. Small changes are mostly noise with a phone stopwatch, so look for a trend. No norms, no rankings, no comparing kids.' },
    rotate: { src: ['ours'], why: 'Moves rotate every 4-week block and differ between sessions. Each move stays put for a block, long enough to beat last week, then a new variation keeps it fresh.' },
    cues: { src: ['wulf2016'], why: 'Cues point at a target or a result (quiet feet, push the floor away) because they are short and easy to picture. That is our style. The learning benefit is small at best.' }
  };
  function why(id, arg) { var r = RULES[id]; return { rule: id, text: typeof r.why === 'function' ? r.why(arg) : r.why, sources: r.src.slice() }; }

  /* ---------- move library ----------
     Every move: id (also the demo file name: assets/moves/<id>.mp4), slot, name, cue (points outside the body),
     and options: min (the age stage that starts with it; practice opens it earlier, see levelOf), gear needed, dose type, and safety tags.
       jump: impact or landing work          (out when knee or heel discomfort is reported)
       overhead: arms overhead or throwing   (out when arm or shoulder discomfort is reported)
       back: spinal load or rotation         (out when back discomfort is reported)
       run: running at speed                (out when knee or heel discomfort is reported)
       load: external weight                 (only when loadOK: an adult runs it under 13, and no sore arm, back or unnamed spot)
       peak: the hardest landing we use      (out during a reported growth spurt)
     Dose types: str (strength sets x reps), pow (power sets x reps), hop (10 contacts), hold (seconds),
       trip (carries), or a fixed string. each: per side.
     Moves rotate every 4-week block and differ between sessions A, B and C, so the plan stays fresh while a
     move holds steady long enough to beat last week's number. */
  var LIB = [];
  function L(slot, id, name, cue, o) { o = o || {}; o.slot = slot; o.id = id; o.name = name; o.cue = cue; LIB.push(o); }

  /* ---------- library: high school and college style training, scaled by stage ----------
     Standard strength-and-conditioning names (NSCA, PEP, Lloyd and Oliver). min = the stage that starts with it from day one.
     Younger kids open it with practice (levelOf). max = oldest stage that sees it (entry-level moves drop out as athletes age).
     Gear, growth-spurt and discomfort checks decide the rest. No barbell. */

  /* A. PREP */
  L('prep', 'prep-skip', 'A-skip + lunge + swings', 'Tall and loose.', { dose: '3 min' });
  L('prep', 'prep-world', 'World\'s greatest + march', 'Long reach, tall hips.', { dose: '3 min' });
  L('prep', 'prep-inch', 'Inchworm + shuffle', 'Hands out, feet in.', { dose: '3 min' });
  L('prep', 'prep-gate', 'Open-close gate + carioca', 'Knee leads, hips stay square.', { dose: '3 min' });
  L('land', 'land-ko', 'Hop to stick', 'Land silent. Knees over toes.', { dose: '2 x 5', jump: 1, max: 'learn' });
  L('land', 'land-drop', 'Drop squat', 'Drop fast. Freeze.', { dose: '2 x 5' });
  L('land', 'land-snap', 'Snap-down', 'Snap down. Freeze.', { dose: '2 x 5' });
  L('land', 'land-1', 'Single-leg snap-down', 'Freeze on one leg.', { dose: '2 x 4 each', min: 'train' });
  L('bal', 'bal-eyes', 'Single-leg stance', 'Lock onto one spot.', { dose: '30 sec each', max: 'fun' });
  L('bal', 'bal-reach', 'Y-balance reach', 'Reach long, stay tall.', { dose: '2 x 3 each' });
  L('bal', 'bal-closed', 'SL stance, eyes closed', 'Tall through the crown.', { dose: '20 sec each', min: 'learn' });
  L('bal', 'bal-rdl', 'Single-leg RDL hold', 'Hips square to the floor.', { dose: '2 x 15 sec each', min: 'learn' });
  L('lat', 'lat-shuffle', 'Lateral shuffle', 'Low hips. Never click the heels.', { dose: '2 x 10 yd each way' });
  L('lat', 'lat-carioca', 'Carioca', 'Hips turn, shoulders square.', { dose: '2 x 10 yd each way' });
  L('lat', 'lat-xover', 'Crossover run', 'Rip the hips through.', { dose: '2 x 10 yd each way', min: 'learn', run: 1 });

  /* B. POWER: elastic */
  L('hop', 'pogo', 'Pogo jumps', 'Stiff ankles. Short contacts.', { dose: 'hop', jump: 1, max: 'learn' });
  L('hop', 'hurdle-hop', 'Mini-hurdle hops', 'Off the ground fast.', { dose: 'hop', jump: 1, gear: 'cones', min: 'learn' });
  L('hop', 'pogo-1', 'Single-leg pogo', 'Ball of the foot.', { dose: '2 x 6 each', jump: 1, min: 'learn' });
  L('hop', 'broad-cont', 'Triple broad jump', 'Bounce out of each landing. Stick the third.', { dose: '2 x 3', jump: 1, min: 'train' });
  L('hop', 'rope', 'Jump rope, double-leg', 'Quiet, quick.', { dose: '2 x 30 sec', jump: 1, gear: 'rope' });
  L('hop-s', 'pogo-low', 'Low-amplitude pogo', 'Small and quick.', { dose: '2 x 6', jump: 1 });
  L('hop-s', 'ankle-bounce', 'Ankle hops', 'Heels never touch.', { dose: '2 x 8', jump: 1 });
  /* B. POWER: jump and land */
  L('stick', 'sqj-stick', 'Vertical jump to stick', 'Jump tall. Land silent.', { dose: 'pow', jump: 1 });
  L('stick', 'step-stick', 'Box drop to stick', 'Land and own it for two.', { dose: 'pow', jump: 1, gear: 'box' });
  L('stick', 'broad-stick', 'Broad jump to stick', 'Jump out. Stick it.', { dose: 'pow', jump: 1, min: 'learn' });
  L('stick', 'turn-stick', '90-degree jump to stick', 'Land facing the new wall.', { dose: 'pow', jump: 1, min: 'learn' });
  L('stick', 'seated-box', 'Seated box jump', 'Explode from the seat.', { dose: 'pow', jump: 1, gear: 'box', min: 'learn' });
  L('stick', 'hop-stick-1', 'Single-leg hop to stick', 'Stick it for two.', { dose: '2 x 4 each', jump: 1, min: 'train' });
  L('stick', 'split-jump', 'Split-squat jump', 'Switch in the air. Land soft.', { dose: '2 x 4 each', jump: 1, min: 'train' });
  L('stick', 'depth-drop', 'Depth drop, low box', 'Absorb it. No sound.', { dose: '2 x 4', jump: 1, gear: 'box', min: 'train', ageOnly: 1, peak: 1 });
  L('stick-s', 'stepdown', 'Eccentric step-down', 'Three seconds down.', { dose: '2 x 5 each' });
  L('stick-s', 'drop-freeze', 'Snap-down, no jump', 'Snap down. Freeze.', { dose: '2 x 5' });
  /* B. POWER: lateral (fielding range) */
  L('lat2', 'skater', 'Skater bound to stick', 'Push the ground sideways.', { dose: '2 x 4 each', jump: 1 });
  L('lat2', 'line-stick', 'Lateral hop to stick', 'Land on the outside foot.', { dose: '2 x 4 each', jump: 1, max: 'learn' });
  L('lat2', 'cross-stick', 'Crossover step to stick', 'Turn the hips, push off the back foot.', { dose: '2 x 4 each' });
  L('lat2', 'cone-reach', 'Bound + cone reach', 'Touch it, stay balanced.', { dose: '2 x 4 each', jump: 1, gear: 'cones', min: 'learn' });
  L('lat2', 'skater-cont', 'Triple skater bound', 'Three in a row. Stick the last one.', { dose: '2 x 3 each', jump: 1, min: 'train' });
  L('lat-s', 'skater-step', 'Skater step, no hop', 'Load the outside hip.', { dose: '2 x 4 each' });
  L('lat-s', 'lat-lunge-bal', 'Lateral lunge to balance', 'Push back and freeze.', { dose: '2 x 4 each' });
  /* B. POWER: rotational and reactive */
  L('react', 'wb-stride', 'Water bag stride + stick', 'Stride, plant, freeze. Let the water settle.', { dose: '2 x 5 each', gear: 'waterbag', back: 1 });
  L('react', 'wb-shuffle', 'Water bag shuffle-stop', 'Stop the water, not just your feet.', { dose: '2 x 4 each', gear: 'waterbag', back: 1 });
  L('react', 'wb-lunge', 'Water bag reverse lunge', 'Keep the water quiet.', { dose: '2 x 5 each', gear: 'waterbag', back: 1 });
  L('react', 'mb-rot', 'Med ball scoop toss', 'Throw it through the wall.', { dose: '2 x 6 each', gear: 'medball', overhead: 1, back: 1 });
  L('react', 'mb-shot', 'Med ball shot put', 'Back hip drives it.', { dose: '2 x 5 each', gear: 'medball', overhead: 1, back: 1, min: 'learn' });
  L('react', 'mb-slam', 'Med ball overhead slam', 'Through the floor.', { dose: '2 x 6', gear: 'medball', overhead: 1, back: 1, min: 'learn' });
  L('react', 'mb-step', 'Step-behind scoop toss', 'Step, turn, launch.', { dose: '2 x 5 each', gear: 'medball', overhead: 1, back: 1, min: 'train' });
  L('react', 'band-rot', 'Band rotation', 'Belt buckle to the wall.', { dose: '2 x 8 each', gear: 'bands', back: 1 });
  L('react', 'shadow', 'Dry swings to stick', 'Front foot lands and freezes.', { dose: '2 x 6', back: 1, overhead: 1 });
  L('react', 'drop-ball', 'Ball-drop reaction start', 'First step before the second bounce.', { dose: '2 x 5', run: 1 });
  L('react', 'mirror', 'Partner mirror shuffle', 'Read, react, stop.', { dose: '3 x 15 sec' });
  /* B. POWER: baseball speed (30-minute sessions) */
  L('speed', 'fall-start', 'Falling start, 10 yd', 'Lean. Fall. Go.', { dose: '4 reps', jump: 1 });
  L('speed', 'wall-march', 'Wall drill: A-march', 'Punch the knee up.', { dose: '2 x 8 each' });
  L('speed', 'split-acc', 'Split-stance start, 10 yd', 'Push, do not reach.', { dose: '4 reps', jump: 1, min: 'learn' });
  L('speed', 'xover-start', 'Crossover start, 10 yd', 'From a lead. Turn the hips, rip the arm.', { dose: '4 reps', jump: 1 });
  L('speed', 'dropstep-start', 'Drop-step start, 10 yd', 'Open the hip, sprint the angle.', { dose: '4 reps', jump: 1 });
  L('speed', 'pro-agility', '5-10-5 pro agility', 'Low on the cut.', { dose: '3 reps', jump: 1, gear: 'cones', min: 'learn' });
  L('speed', 'home-first', 'Home-to-first finish', 'Run through the bag.', { dose: '3 reps', jump: 1 });
  /* B. SPRINT: only in a reported growth spurt, age 10 and up. The count comes from sprintPlan. */
  L('sprint', 'sprint20', '20-yard sprint', 'Fast as you can, every one.', { dose: 'sprint', run: 1, spurtOnly: 1 });
  /* knee or heel reported: no impact */
  L('nj', 'bal2', 'Single-leg RDL reach', 'Reach long, stay tall.', { dose: '2 x 5 each' });
  L('nj', 'stepdown-nj', 'Eccentric step-down', 'Three seconds down.', { dose: '2 x 5 each' });
  L('nj', 'mob', 'Hip and ankle mobility', 'Slow and smooth.', { dose: '2 rounds' });
  L('nj', 'lunge-slow', 'Tempo walking lunge', 'Tall chest.', { dose: '2 x 6 each' });

  /* C. STRENGTH */
  L('squat', 'squat', 'Tempo squat, 3 sec down', 'Own the bottom.', { dose: 'str', max: 'learn' });
  L('squat', 'split', 'Split squat', 'Back knee to the floor.', { dose: 'str', each: 1 });
  L('squat', 'rfess', 'Bulgarian split squat', 'Front heel heavy.', { dose: 'str', each: 1, gear: 'box', min: 'learn' });
  L('squat', 'stepup', 'Step-up', 'Drive through the box.', { dose: 'str', each: 1, gear: 'box' });
  L('squat', 'lat-stepup', 'Lateral step-up', 'Drive through the top foot.', { dose: 'str', each: 1, gear: 'box', min: 'learn' });
  L('squat', 'lat-lunge', 'Lateral lunge', 'Sit into the hip.', { dose: 'str', each: 1 });
  L('squat', 'rev-lunge', 'Reverse lunge', 'Drive the front foot.', { dose: 'str', each: 1 });
  L('squat', 'cossack', 'Cossack squat', 'Heel stays down.', { dose: 'str', each: 1, min: 'train' });
  L('squat', 'skater-sq', 'Skater squat', 'Back knee kisses the pad.', { dose: 'str', each: 1, min: 'train' });
  L('squat', 'wb-squat', 'Water bag front squat', 'Keep the water still.', { dose: 'str', gear: 'waterbag', back: 1 });
  L('squat', 'goblet', 'Goblet squat, light DB', 'Push the floor away.', { dose: 'str', gear: 'db', load: 1 });
  L('push', 'pushup', 'Push-up', 'Rigid plank.', { dose: 'str', max: 'learn' });
  L('push', 'pushup-fe', 'Feet-elevated push-up', 'Rigid plank.', { dose: 'str', gear: 'box', min: 'learn' });
  L('push', 'hr-pushup', 'Hand-release push-up', 'Explode off the floor.', { dose: 'str' });
  L('push', 'slow-pushup', 'Tempo push-up', 'Three seconds down.', { dose: 'str' });
  L('push', 'tap-pushup', 'Push-up + shoulder tap', 'Hips do not move.', { dose: 'str', back: 1 });
  L('push', 'pike-pushup', 'Pike push-up', 'Head between the hands.', { dose: 'str', overhead: 1, min: 'train' });
  L('push', 'plyo-pushup', 'Plyo push-up', 'Hands leave the floor.', { dose: '2 x 5', overhead: 1, min: 'train' });
  L('push', 'band-press', 'Band chest press', 'Punch it out.', { dose: 'str', gear: 'bands' });
  L('push', 'db-press', 'Half-kneel DB press', 'Ribs down, press up.', { dose: 'str', each: 1, gear: 'db', load: 1, overhead: 1 });
  L('pull', 'tablerow', 'Table inverted row', 'Chest to the edge.', { dose: 'str' });
  L('pull', 'invrow', 'Inverted row', 'Chest to the bar.', { dose: 'str', gear: 'bar' });
  L('pull', 'invrow-fe', 'Feet-up inverted row', 'Chest to the bar.', { dose: 'str', gear: 'bar', min: 'train' });
  L('pull', 'chin', 'Chin-up or slow negative', 'Chest to the bar.', { dose: '2 x 3-5', gear: 'bar', overhead: 1, min: 'train' });
  L('pull', 'bandrow', 'Band row', 'Elbows to the back pockets.', { dose: 'str', gear: 'bands' });
  L('pull', 'pullapart', 'Band pull-apart', 'Stretch it across the room.', { dose: 'str', gear: 'bands' });
  L('pull', 'superman-pull', 'Prone W raise', 'Elbows to the back pockets.', { dose: 'str', max: 'learn' });
  L('pull', 'ytw', 'Prone Y-T-W', 'Thumbs up.', { dose: '2 x 5 each letter', overhead: 1 });
  L('pull', 'hang', 'Dead hang', 'Crush the bar.', { dose: 'hold', gear: 'bar', overhead: 1 });
  L('pull', 'db-row', 'One-arm DB row, light', 'Pull to the pocket.', { dose: 'str', each: 1, gear: 'db', load: 1 });
  L('hinge', 'airplane', 'Single-leg hip airplane', 'Heel to the back wall.', { dose: '2 x 6 each' });
  L('hinge', 'bridge', 'Glute bridge', 'Drive through the heels.', { dose: 'str', max: 'learn' });
  L('hinge', 'sl-bridge', 'Single-leg glute bridge', 'Hips level.', { dose: 'str', each: 1, min: 'learn' });
  L('hinge', 'sl-thrust', 'Single-leg hip thrust', 'Shoulders on the bench. Lock out the hip.', { dose: 'str', each: 1, gear: 'box', min: 'learn' });
  L('hinge', 'rdl-reach', 'Single-leg RDL', 'Reach long, back leg to the wall.', { dose: '2 x 6 each' });
  L('hinge', 'walkout', 'Bridge hamstring walkout', 'Small heel steps.', { dose: '2 x 5' });
  L('hinge', 'bandgm', 'Band good morning', 'Hips to the back wall.', { dose: 'str', gear: 'bands', back: 1 });
  L('hinge', 'nordic', 'Nordic lower, assisted', 'Partner holds the feet. Fall as slow as you can.', { dose: '2 x 3', min: 'train' });
  L('hinge', 'db-rdl', 'DB Romanian deadlift', 'Slide it down the thighs.', { dose: 'str', gear: 'db', load: 1, back: 1 });
  L('core', 'plank', 'Front plank', 'Squeeze everything.', { dose: 'hold', max: 'learn' });
  L('core', 'sideplank', 'Side plank', 'Hips high.', { dose: 'hold', each: 1 });
  L('core', 'sp-reach', 'Side plank reach-through', 'Hips stay stacked.', { dose: '2 x 6 each', back: 1, min: 'learn' });
  L('core', 'deadbug', 'Dead bug', 'Low back glued down.', { dose: '2 x 8 each' });
  L('core', 'birddog', 'Bird dog', 'Hips stay flat.', { dose: '2 x 6 each', max: 'learn' });
  L('core', 'pallof', 'Pallof press', 'Do not let it turn you.', { dose: '2 x 8 each', gear: 'bands', back: 1 });
  L('core', 'bearhold', 'Bear plank hold', 'Knees one inch up.', { dose: 'hold', max: 'learn' });
  L('core', 'hollow', 'Hollow hold', 'Low back down.', { dose: 'hold', min: 'learn', back: 1 });
  L('core', 'bodysaw', 'Plank body saw', 'Rock from the shoulders.', { dose: '2 x 8', back: 1, min: 'train' });
  L('core', 'copen', 'Copenhagen plank', 'Squeeze the bench.', { dose: '2 x 15 sec each', gear: 'box', min: 'train', back: 1 });
  L('core', 'taps', 'Plank shoulder taps', 'Hips still.', { dose: '2 x 8 each', back: 1 });
  L('carry', 'bearhug', 'Bear-hug carry', 'Tall and tight.', { dose: 'trip', back: 1 });
  L('carry', 'jugs', 'Farmer carry', 'Tall. No lean.', { dose: 'trip', back: 1 });
  L('carry', 'wb-carry', 'Water bag bear-hug carry', 'Keep the water quiet.', { dose: 'trip', gear: 'waterbag', back: 1 });
  L('carry', 'suitcase', 'Suitcase carry, one DB', 'Do not lean.', { dose: 'trip', gear: 'db', load: 1, back: 1 });
  L('carry', 'bear-crawl', 'Bear crawl, 10 yd', 'Back flat.', { dose: '2 trips', max: 'learn' });

  /* D. COMPETE: race the clock, or cross-train (multi-sport is part of the plan) */
  L('play', 'play-sport', 'Cross-train: any sport', 'Athlete picks.', { dose: 'rest of session' });
  L('play', 'play-relay', 'Sprint ladder vs. clock', 'Faster than last time.', { dose: '3 x 20 yd, full rest', jump: 1, dash: 1 });
  L('play', 'home-trial', 'Home-to-first time trial', 'Run through the bag.', { dose: '3 reps, full rest', jump: 1, dash: 1 });
  L('mobil', 'mob-hip', 'Hip mobility', 'Slow and smooth.', { dose: '1 round' });
  L('mobil', 'mob-couch', 'Couch stretch + 90/90', 'Long exhale.', { dose: '1 round' });
  L('mobil', 'mob-ankle', 'Ankle + hip circuit', 'Knee past the toes, heel down.', { dose: '1 round' });
  L('rope-easy', 'rope-easy', 'Easy jump rope', 'Quiet, quick.', { dose: '3 x 30 sec', gear: 'rope', jump: 1 });

  var LIB_BY = {}; LIB.forEach(function (m) { LIB_BY[m.id] = m; });
  var DEMO_PRIORITY = {};

  function has(g, id) { return g.indexOf(id) >= 0; }
  /* Practice opens moves, not birthdays. A move marked min 'learn' needs level 2, 'train' needs level 3.
     New to training = 1, a few months = 2, a year or more = 3, plus one for every 4-week block finished here.
     Older athletes keep the moves their stage starts with. Technique before difficulty is expert consensus
     (Lloyd et al. 2014, AAP 2020); the exact steps are our call.
     ageOnly: the depth drop stays at 13 and up. The researchers who trained the youngest jumpers advise against it. */
  var NEED = { learn: 2, train: 3, compete: 3 };
  function levelOf(p, st) { return Math.min(3, ({ new: 1, some: 2, exp: 3 }[p.exp] || 1) + Math.max(0, ((st && st.blockNo) || 1) - 1)); }
  function okMove(m, g, f, stage) {
    if (m.min && !stageAtLeast(stage, m.min) && (m.ageOnly || !(f.level >= NEED[m.min]))) return false;
    if (m.max && STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf(m.max)) return false;
    if (m.gear && !has(g, m.gear)) return false;
    if (m.spurtOnly && !f.sprints) return false;
    if (m.dash && f.sprints) return false; /* sprint games wait, so the two sprint days are the sprint dose */
    if (m.load && !f.loadOK) return false;
    if ((m.jump || m.run) && f.noJump) return false;
    if (m.peak && f.spurt) return false;
    if (m.load && f.noJump && m.slot === 'squat') return false;
    if (m.overhead && f.noOverhead) return false;
    if (m.back && f.noBack) return false;
    return true;
  }
  /* rot = block number + session index: A, B and C differ, and each new block shifts every slot to a new variation. */
  function pick(slot, g, f, stage, rot, avoid) {
    var c = LIB.filter(function (m) { return m.slot === slot && okMove(m, g, f, stage) && (!avoid || avoid.indexOf(m.id) < 0); });
    if (!c.length) return null;
    /* gear you own gets a turn first: owned-gear moves sort ahead of bodyweight ones */
    c.sort(function (a, b) { return (b.gear ? 1 : 0) - (a.gear ? 1 : 0); });
    return c[((rot % c.length) + c.length) % c.length];
  }
  /* A sore spot holds only the moves that load it at the easiest dose. The rest of the plan carries on. */
  var SORE = { knee: ['squat'], arm: ['push', 'pull'], back: ['core', 'hinge', 'carry'] };
  function doseFor(m, stage, f, wk, tier) {
    var d = m.dose;
    if (SORE[f.sore] && has(SORE[f.sore], m.slot)) tier = 0;
    if (d === 'str') {
      var sr = STRENGTH[stage][Math.min(tier, DEFAULTS.maxTier)], w = wave(sr[0], sr[1], wk);
      if (m.each) w[1] = Math.max(5, Math.floor((w[1] - 2) / 2) * 2);
      return doseText(w, m.each);
    }
    if (d === 'pow') { var p = POWER[stage]; return doseText(wave(p[0], p[1], wk, true)); }
    if (d === 'hop') { var hp = POWER[stage]; return doseText(wave(hp[0], 10, wk, true)); }
    if (d === 'hold') {
      var base = { fun: 15, learn: 20, train: 25, compete: 30 }[stage] + 5 * Math.min(tier, DEFAULTS.maxTier) + (wk === 3 ? 5 : 0);
      return (wk === 4 ? 1 : 2) + ' x ' + base + ' sec' + (m.each ? ' each' : '');
    }
    if (d === 'sprint') return (f.sprints || SPRINT.start) + ' x 20 yd';
    if (d === 'trip') return wk === 4 ? '2 trips' : '2-3 trips';
    return d;
  }
  function item(m, stage, f, wk, tier) { return { id: m.id, name: m.name, dose: doseFor(m, stage, f, wk, tier), cue: m.cue, demo: 'assets/moves/' + m.id + '.mp4' }; }
  function fill(slots, g, f, stage, wk, tier, rot) {
    var out = [], used = [];
    slots.forEach(function (s, k) {
      var m = null;
      for (var i = 0; i < s.length && !m; i++) m = pick(s[i], g, f, stage, rot + k, used);
      if (m) { used.push(m.id); out.push(item(m, stage, f, wk, tier)); }
    });
    return out;
  }

  function warmBlock(stage, g, f, wk, tier, rot) {
    return fill([['prep'], ['land'], ['bal'], ['lat']], g, f, stage, wk, tier, rot);
  }
  function moveBlock(stage, g, f, wk, tier, rot, long) {
    if (f.noJump) return fill([['nj'], ['nj'], ['nj'], ['react']], g, f, stage, wk, tier, rot);
    var sl = [['hop'], ['stick'], ['lat2'], ['react']]; /* same in a growth spurt: the dose holds steady */
    if (long) sl.push(['speed']);
    return fill(sl, g, f, stage, wk, tier, rot);
  }
  function strengthBlock(stage, g, f, wk, tier, rot, short) {
    return fill(short ? [['squat'], ['push'], ['pull'], ['core']] : [['squat'], ['push'], ['pull'], ['hinge'], ['core'], ['carry']], g, f, stage, wk, tier, rot);
  }
  function playBlock(stage, g, f, wk, tier, rot) {
    return fill([['play'], ['rope-easy'], ['mobil']], g, f, stage, wk, tier, rot);
  }

  /* ---------- test day (opens every 4-week block) ----------
     Six quick tests, about 10 minutes. Each kid compares only to their own last number. No norms, no rankings. */
  var TESTS = [
    { id: 'broad', name: 'Standing broad jump', unit: 'in', better: 'up', how: 'Toes behind a line. Jump forward as far as you can and stick the landing. Measure from the line to the back of the closest heel. Best of 3.', cue: 'Jump out, land like a statue.', jump: 1, src: ['alphafit'] },
    { id: 'pogo20', name: 'Pogo hops in 20 seconds', unit: 'hops', better: 'up', how: 'Two feet, small fast bounces in place. Partner counts every landing for 20 seconds. One try.', cue: 'Bounce like the floor is hot.', jump: 1, src: ['vanhooren2016', 'ours'] },
    { id: 'sprint10', name: '10-yard sprint', unit: 'sec', better: 'down', dec: 2, how: 'Partner starts a phone stopwatch on your first move and stops it when your chest crosses 10 yards. Best of 3, same timer each time. No partner? Skip it.', cue: 'Fastest first step wins.', jump: 1, src: ['ours'] },
    { id: 'push30', name: 'Push-ups in 30 seconds', unit: 'reps', better: 'up', how: 'Good reps only: body like a plank, chest down to a fist on the floor. Knees are fine for 6 to 9. Count in 30 seconds.', cue: 'Push the floor away.', overhead: 1, src: ['fitnessgram'] },
    { id: 'plank', name: 'Plank hold', unit: 'sec', better: 'up', cap: 120, how: 'Elbows under shoulders, body straight. Stop when the hips sag or lift. Cap at 2 minutes.', cue: 'Still as a table.', back: 1, src: ['ours'] },
    { id: 'balance', name: 'Single-leg balance', unit: 'sec', better: 'up', cap: 60, how: 'Hands on hips, one foot up. Count until the foot touches down or the hands come off. Do both legs and enter the shorter time. 10 and up: eyes closed. 6 to 9: eyes open. Cap at 60.', cue: 'Grow tall through the top of your head.', src: ['ours'] }
  ];
  function testsFor(p) {
    var f = flagsFor(p), stage = f.stage;
    return TESTS.map(function (t) {
      var skip = null;
      if (t.jump && f.noJump) skip = 'Skipped: knee or heel discomfort reported.';
      var o = {}; for (var k in t) o[k] = t[k]; o.skip = skip;
      if ((t.overhead && f.noOverhead) || (t.back && f.noBack)) o.how = 'Only if it does not hurt at all. Any pain, stop and skip it. ' + t.how; o.demo = 'assets/moves/test-' + t.id + '.mp4'; return o;
    });
  }

  /* ---------- flags from the profile ---------- */
  /* Sprint dose in a reported growth spurt. Research (Moran 2017, boys): twice a week, up to 16 x about 20 m, more than 90 s rest.
     Ours: start at 4, add 2 after a good week, and fit it to the minutes picked. One sprint with its rest is about 1.6 minutes.
     Every week keeps strength work, so two-day plans stop where a short strength block still fits. Two days of 10 minutes only fit one sprint day.
     Starts at age 10, the youngest average age in the studies. Knee or heel soreness takes sprints out. */
  var SPRINT = { start: 4, add: 2, max: 16, each: 1.6, minAge: 10 };
  function sprintCap(days, minutes) { return minutes <= 10 ? 4 : minutes <= 20 ? (days === 2 ? 6 : 10) : days === 2 ? 12 : SPRINT.max; }
  function sprintPlan(p, st) {
    st = st || {}; var days = +p.days || 3, minutes = +p.minutes || 20;
    if (p.spurt !== 'yes' || (+p.age || 0) < SPRINT.minAge || p.discomfort === 'knee') return null;
    var cap = sprintCap(days, minutes), step = p.discomfort === 'other' ? 0 : Math.max(0, st.sprintStep || 0);
    var full = Math.min(cap, SPRINT.start + SPRINT.add * step);
    return { now: st.easy ? Math.max(2, Math.floor(full / 2)) : full, full: full, cap: cap, days: minutes <= 10 && days === 2 ? 1 : 2, noJumpBlock: days === 2 };
  }
  function flagsFor(p, st) {
    var stage = stageOf(p.age), d = p.discomfort || 'none';
    var spurt = p.spurt === 'yes';
    return {
      stage: stage, spurt: spurt, level: levelOf(p, st),
      noJump: d === 'knee', noOverhead: d === 'arm', noBack: d === 'back',
      sore: d, hold: d === 'other',
      loadOK: adultOn(p, stage) && (d === 'none' || d === 'knee')
    };
  }
  /* Weights need an adult there. From 13 the plan trusts the family to do that; under 13 a parent or coach has to run it. */
  function adultOn(p, stage) { return stageAtLeast(stage, 'train') || p.who === 'parent' || p.who === 'coach'; }
  function gearAllowed(p, id) {
    var g = null; for (var i = 0; i < GEAR.length; i++) if (GEAR[i].id === id) g = GEAR[i];
    if (!g || !g.load) return true;
    return adultOn(p, stageOf(p.age));
  }

  /* ---------- the plan ---------- */
  /* profile p: { nickname, age, sport, positions[], exp, season, goal, spurt, workload:{practices,games,otherSport,throws}, days, minutes, gear[], discomfort, who }
     state st: { tier, weekNo (1-4), blockNo, version, easy (true when an easy week was asked for) } */
  function buildPlan(p, st) {
    st = st || {};
    var f = flagsFor(p, st), stage = f.stage, g = (p.gear || []).filter(function (id) { return gearAllowed(p, id); });
    var weekNo = st.weekNo || 1, wk = st.easy ? 4 : Math.min(weekNo, 3), tier = f.hold ? 0 : Math.min(st.tier == null ? DEFAULTS.tierFor[p.exp] || 0 : st.tier, DEFAULTS.maxTier);
    var W = [], days = +p.days || 3, minutes = +p.minutes || 20, sp = sprintPlan(p, st);
    f.sprints = sp ? sp.now : 0;
    var wl = p.workload || {}, heavy = ((+wl.games || 0) + (+wl.practices || 0)) >= 5;
    var inSeason = p.season === 'in' || p.season === 'tourney';

    W.push(why('stage', stage));
    if (heavy) W.push(why('heavy')); else if (inSeason) W.push(why('season'));
    if (f.spurt) { W.push(why('spurt')); if (sp) W.push(why('sprint', sp)); } else if (p.spurt === 'unsure') W.push(why('spurtUnsure'));
    if (f.noJump) W.push(why('knee'));
    if (f.noOverhead) W.push(why('arm'));
    if (f.noBack) W.push(why('back'));
    if ((p.discomfort || 'none') === 'other') W.push(why('other'));
    W.push(why('warm'));
    W.push(why('move'));
    if (has(g, 'waterbag') && !f.noBack) W.push(why('waterbag'));
    else if (has(g, 'medball') && !f.noOverhead && !f.noBack) W.push(why('medball'));
    W.push(why('bodyweight'));
    if ((p.gear || []).indexOf('db') >= 0) W.push(why(f.loadOK ? 'dbUnlock' : 'dbLocked', f.spurt));
    W.push(why('dose'));
    if (st.easy) W.push(why('easy'));
    W.push(why('play'));
    W.push(why('rotate'));
    W.push(why('tests'));
    W.push(why('noThrow'));

    /* session templates by minutes: which blocks, in order */
    var T;
    if (minutes <= 10) T = [['A', 'Power', ['warm', 'move']], ['B', 'Strength', ['warm', 'strength']]];
    else if (minutes <= 20) T = [['A', 'Power + Strength', ['warm', 'move', 'strength']], ['B', 'Power + Compete', ['warm', 'move', 'play']], ['C', 'Strength + Compete', ['warm', 'strength', 'play']]];
    else T = [['A', 'Power + Strength + Compete', ['warm', 'move', 'strength', 'play']], ['B', 'Power + Compete', ['warm', 'move', 'play']], ['C', 'Strength + Compete', ['warm', 'strength', 'play']]];
    if (stage === 'fun') T = T.map(function (t) { var b = t[2].slice(); if (b.indexOf('play') < 0) b.push('play'); return [t[0], t[1].indexOf('Compete') < 0 ? t[1] + ' + Compete' : t[1], b]; });
    var order = days === 2 ? [0, 1] : days === 3 ? [0, 1, T.length > 2 ? 2 : 0] : [0, 1, T.length > 2 ? 2 : 0, T.length > 2 ? 0 : 1];
    if (sp) {
      /* Two sprint days with another day between them when there is one. Strength fills what the sprints leave. */
      var left = minutes - (minutes <= 10 ? 3 : minutes <= 20 ? 4 : 5) - Math.ceil(sp.now * SPRINT.each);
      var S = left >= 5 ? ['S', 'Sprint + Strength', ['warm', 'sprint', 'strength']] : ['S', 'Sprint', ['warm', 'sprint']];
      T = T.concat([S]); var si = T.length - 1;
      order = days === 2 ? (minutes <= 10 ? [si, 1] : [si, si]) : days === 3 ? [si, minutes <= 10 ? 1 : 0, si] : [si, minutes <= 10 ? 1 : 0, si, minutes <= 10 ? 0 : 2];
    }
    var BLOCK_NAMES = { warm: 'Prep', sprint: 'Sprint', move: 'Power', strength: 'Strength', play: 'Compete' };
    var BLOCK_COLORS = { warm: '#6E8F74', sprint: '#C89B46', move: '#C89B46', strength: '#3E5A43', play: '#7A9480' };

    var sessions = order.map(function (ti, i) {
      var t = T[ti], isSprint = t[0] === 'S', short = minutes <= 10 || isSprint, blocks = [];
      var warmMin = minutes <= 10 ? 3 : minutes <= 20 ? 4 : 5, rest = minutes - warmMin, others = t[2].length - 1, each = Math.max(3, Math.round(rest / Math.max(1, others)));
      var sprintMin = isSprint ? Math.min(rest, Math.ceil(sp.now * SPRINT.each)) : 0;
      t[2].forEach(function (b) {
        var rot = ((st.blockNo || 1) - 1) + i;
        var items = b === 'warm' ? warmBlock(stage, g, f, wk, tier, rot) : b === 'sprint' ? fill([['sprint']], g, f, stage, wk, tier, 0) : b === 'move' ? moveBlock(stage, g, f, wk, tier, rot, minutes >= 30 && !sp) : b === 'strength' ? strengthBlock(stage, g, f, wk, tier, rot, short) : playBlock(stage, g, f, wk, tier, rot);
        blocks.push({ key: b, name: String.fromCharCode(65 + blocks.length) + '. ' + BLOCK_NAMES[b], color: BLOCK_COLORS[b], minutes: b === 'warm' ? warmMin : b === 'sprint' ? sprintMin : isSprint ? rest - sprintMin : each, items: items });
      });
      return { idx: i, tag: String(i + 1), name: t[1], minutes: minutes, blocks: blocks };
    });

    return {
      version: st.version || 1, stage: STAGES[stage], tier: tier, weekNo: weekNo, week: st.easy ? EASY_WEEK : WEEKS[weekNo - 1], easy: !!st.easy, blockNo: st.blockNo || 1,
      days: days, minutes: minutes, spurt: f.spurt, sprint: sp, hold: p.discomfort || 'none', gear: g, loadOK: f.loadOK,
      sessions: sessions, why: W, cues: why('cues')
    };
  }

  /* ---------- weekly review ---------- */
  /* week: { planned, done, feels:{easy,ok,hard} }  checkin: { spurt, discomfort, season, games, practices, otherSport, pitched } */
  function reviewWeek(p, st, week, c) {
    var np = JSON.parse(JSON.stringify(p)), ns = JSON.parse(JSON.stringify(st || {})), changes = [], flags = [];
    np.workload = np.workload || {}; week = week || { planned: 0, done: 0, feels: { easy: 0, ok: 0, hard: 0 } }; c = c || {};
    ns.tier = ns.tier == null ? (DEFAULTS.tierFor[p.exp] || 0) : ns.tier;
    ns.easyStreak = ns.easyStreak || 0; ns.holdWeeks = ns.holdWeeks || 0; ns.weekNo = ns.weekNo || 1; ns.blockNo = ns.blockNo || 1; ns.version = ns.version || 1;
    function add(id, text) { var w = why(id); if (text) w.text = text; changes.push(w); }

    /* carry forward, then apply what changed */
    if (c.season && c.season !== p.season) { np.season = c.season; add('season', 'Season changed to ' + label('season', c.season) + '. ' + (c.season === 'in' || c.season === 'tourney' ? RULES.season.why : 'Your days and minutes stay where you set them.')); }
    if (c.spurt && c.spurt !== p.spurt) { np.spurt = c.spurt; if (c.spurt === 'yes') add('spurt'); else add('spurt', 'Growth spurt no longer reported. Dumbbell weight can go up again as it gets easy.'); }
    if (c.discomfort !== undefined && c.discomfort !== null) {
      if (c.discomfort !== (p.discomfort || 'none')) {
        np.discomfort = c.discomfort; ns.holdWeeks = c.discomfort === 'none' ? 0 : 1;
        if (c.discomfort === 'none') add('hold', 'Discomfort cleared. The moves we held back return at the normal dose. Knee or heel? Come back in steps: landings, small hops, then full jumps.'); else add(c.discomfort);
      } else if (c.discomfort !== 'none') {
        ns.holdWeeks += 1;
        if (ns.holdWeeks >= 2) flags.push('Two weeks of the same ' + label('discomfort', c.discomfort).toLowerCase() + ' discomfort. Have a professional look before continuing that part of the plan. We do not diagnose.');
      }
    }
    if (c.games != null) np.workload.games = +c.games || 0;
    if (c.practices != null) np.workload.practices = +c.practices || 0;
    if (c.otherSport != null) np.workload.otherSport = !!c.otherSport;
    var heavy = (np.workload.games + np.workload.practices) >= 5;
    if (heavy && !((p.workload.games || 0) + (p.workload.practices || 0) >= 5)) add('heavy');
    if (c.pitched || c.discomfort === 'arm') flags.push('Pitching and arm fatigue are logged as reported, nothing more. This plan has no throwing work by design. Pitch counts and rest days live in the Pitch Tracker.');

    /* completion and feel */
    var rate = week.planned ? week.done / week.planned : 0, hold = np.discomfort === 'other', easy = !!c.easyWeek;
    if (week.planned && rate >= 0.8 && week.feels.hard === 0 && week.feels.easy >= 2) {
      ns.easyStreak += 1;
      if (ns.tier < DEFAULTS.maxTier && !hold) { ns.tier += 1; ns.easyStreak = 0; add('progress'); }
      else if (ns.tier >= DEFAULTS.maxTier && !hold) flags.push(np.spurt === 'yes' ? 'Top of the dose range here. Next step: a harder version of the move. Keep dumbbell weight where it is during the growth spurt.' : 'Top of the dose range here. Next step: a harder version of the move or, if you use dumbbells, 5 to 10 percent more weight. An adult watches.');
    } else ns.easyStreak = 0;
    if (week.planned >= 2 && rate < 0.5) {
      flags.push('Fewer than half the sessions happened. Nothing was cut. If the plan is too big for real life, go down a day or 10 minutes under Plan, Edit answers.');
    }
    if (week.feels.hard >= 2) { ns.easyStreak = 0; add('hold'); }
    ns.easy = easy; if (easy) add('easy');

    /* growth spurt sprints: two more after a good week, never past what fits. Knee or heel, or the end of the spurt, starts the count over. */
    var was = sprintPlan(p, st), can = sprintPlan(np, ns);
    if (!can) { ns.sprintStep = 0; if (was && np.spurt !== 'yes') add('sprintOff'); }
    else if (!was) { ns.sprintStep = 0; changes.push(why('sprint', sprintPlan(np, ns))); }
    else if (!easy && np.discomfort !== 'other' && week.planned && rate >= 0.8 && week.feels.hard < 2 && can.full < can.cap) {
      ns.sprintStep = (ns.sprintStep || 0) + 1; add('sprintUp', 'Sprints go from ' + can.full + ' to ' + sprintPlan(np, ns).full + ' on each sprint day. Good week, so two more. The build is our call.');
    }

    /* the 4-week wave */
    if (ns.weekNo >= 4) { ns.weekNo = 1; ns.blockNo += 1; flags.push('New block. Week 1 again: learn it, easy end of every range.'); }
    else ns.weekNo += 1;
    ns.version += 1;
    ns.lastCheckin = c.date || null;

    var summary = {
      planned: week.planned, done: week.done, rate: Math.round(rate * 100), feels: week.feels,
      games: np.workload.games, practices: np.workload.practices, otherSport: !!np.workload.otherSport,
      line: (week.done + ' of ' + week.planned + ' sessions done. ') +
        (week.feels.hard ? week.feels.hard + ' felt hard. ' : '') + (week.feels.easy ? week.feels.easy + ' felt easy. ' : '') +
        (np.workload.games || np.workload.practices ? np.workload.games + (np.workload.games === 1 ? ' game and ' : ' games and ') + np.workload.practices + (np.workload.practices === 1 ? ' practice reported. ' : ' practices reported. ') : '') +
        (changes.length ? changes.length + (changes.length === 1 ? ' change' : ' changes') + ' for next week.' : 'No changes for next week.')
    };
    return { profile: np, state: ns, changes: changes, flags: flags, summary: summary };
  }

  /* Count a week of logged entries. entries: [{date, kind:'session', data:{feel, done:true}}] within [since, until] */
  function summarizeEntries(entries, since, until, planned) {
    var done = 0, feels = { easy: 0, ok: 0, hard: 0 };
    (entries || []).forEach(function (e) {
      if (e.kind !== 'session' || !e.data || !e.data.done) return;
      if (since && e.date < since) return; if (until && e.date > until) return;
      done += 1; if (feels[e.data.feel] != null) feels[e.data.feel] += 1;
    });
    return { planned: planned || 0, done: done, feels: feels };
  }

  /* Rest between sets, short on purpose so a session stays short. Children recover from short hard
     efforts faster than adults (Ratel, Duche and Williams 2006). About 1 minute between strength sets
     is enough for most children (Faigenbaum et al. 2009, NSCA). Jumps and sprints get enough rest to
     stay fast and land clean; low-impact versions barely need any. Exact seconds are DugoutLab rounding.
     block: warm|move|strength|play (plan keys) or prep|power|strength|compete (library keys). */
  var SLOT_OF = {}; LIB.forEach(function (m) { SLOT_OF[m.id] = m.slot; });
  function restFor(id, block, stage) {
    var sl = SLOT_OF[id] || '', teen = stage === 'train' || stage === 'compete';
    if (block === 'warm' || block === 'prep' || sl === 'mobil' || (sl === 'play' && !/relay|trial/.test(id))) return 0;
    if (sl === 'sprint') return 90; /* more than 90 s between sprints: Moran et al. 2017 */
    if (sl === 'speed' || /relay|trial/.test(id)) return teen ? 60 : 45;
    if (sl === 'hop-s' || sl === 'stick-s' || sl === 'lat-s' || sl === 'nj' || sl === 'rope-easy') return 20;
    if (block === 'move' || block === 'power') return teen ? 45 : 30;
    if (sl === 'core' || sl === 'carry') return 30;
    return 60;
  }

  return { LIB: LIB, TESTS: TESTS, restFor: restFor, testsFor: testsFor, SOURCES: SOURCES, STAGES: STAGES, GEAR: GEAR, OPTIONS: OPTIONS, RULES: RULES, WEEKS: WEEKS, levelOf: levelOf, sprintPlan: sprintPlan, DEFAULTS: DEFAULTS,
    stageOf: stageOf, gearAllowed: gearAllowed, label: label, buildPlan: buildPlan, reviewWeek: reviewWeek, summarizeEntries: summarizeEntries, why: why };
})();
