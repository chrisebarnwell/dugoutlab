/* DugoutLab Athlete Plan: training content and decision rules.
   Layer 1 (what we teach and the rules we follow) and Layer 4 (the plan engine).
   Pure functions, no DOM, no network. athlete.html only renders what this returns.

   Every rule carries an id, a plain-language "why" the athlete or parent sees, and a source key
   from SOURCES. Change a rule here and every athlete's next plan follows it.

   Safety rules baked in (do not remove):
   - No throwing or pitching work. Ever. Pitching is logged as reported workload only.
   - Bodyweight first. Light dumbbells unlock at 13+ when no growth spurt is reported. No barbell.
   - Growth spurt reported: jumping volume comes down, box jumps become step-downs, mobility goes up.
   - Reported discomfort holds the plan. We never diagnose and never clear anyone to play. */
window.DL_RULES = (function () {
  'use strict';

  /* ---------- sources ---------- */
  var SOURCES = {
    ltad: 'Sport for Life, Long-Term Development framework (Balyi et al.). Stage names only. A coaching consensus model, not tested science. Its "windows of trainability" are contested (Ford et al., 2011, J Sports Sci), so ages are guides, not gates.',
    nsca2009: 'Faigenbaum et al. (2009). Youth Resistance Training: Updated Position Statement Paper from the NSCA. J Strength Cond Res. Light loads, correct technique, gradual progression, qualified supervision. Strength 1 to 3 sets of 6 to 15, power 1 to 3 sets of 3 to 6.',
    lloyd2014: 'Lloyd et al. (2014). Position Statement on Youth Resistance Training: the 2014 International Consensus. Br J Sports Med. Resistance training is safe and effective for youth when appropriately prescribed and supervised.',
    lloyd2016ltad: 'Lloyd et al. (2016). NSCA Position Statement on Long-Term Athletic Development. J Strength Cond Res. Readiness over age. Movement competency through childhood.',
    lloyd2016phv: 'Lloyd, Radnor, De Ste Croix, Cronin and Oliver (2016). Changes in sprint and jump performances after traditional, plyometric, and combined resistance training in male youth pre- and post-peak height velocity. J Strength Cond Res 30(5):1239-1247. Plyometrics gave the biggest gains before the growth spurt; combined training after it.',
    bergeron2015: 'Bergeron et al. (2015). International Olympic Committee consensus statement on youth athletic development. Br J Sports Med. Overuse complaints at the knee and heel rise around peak height velocity.',
    webster2018: 'Webster and Hewett (2018). Meta-analysis of meta-analyses of ACL injury reduction training programs. J Orthop Res. Neuromuscular warm-ups cut ACL injury rates by roughly half, mostly studied in soccer, basketball and handball.',
    mandelbaum2005: 'Mandelbaum et al. (2005). Effectiveness of a neuromuscular and proprioceptive training program (PEP) in preventing ACL injuries in female athletes. Am J Sports Med.',
    aap2016: 'Brenner and the AAP Council on Sports Medicine and Fitness (2016). Sports Specialization and Intensive Training in Young Athletes. Pediatrics. Rest days, workload limits and multi-sport play.',
    vanhooren2016: 'Van Hooren and Bosch (2016). Influence of Muscle Slack on High-Intensity Sport Performance: A Review. Strength Cond J 38(5):75-87. Force has to be ready before contact (pre-tension). Reactive landings and unstable loads train that timing.',
    szymanski2007: 'Szymanski et al. (2007). Effect of Twelve Weeks of Medicine Ball Training on High School Baseball Players. J Strength Cond Res. Rotational medicine-ball work in high school hitters.',
    wulf2016: 'Wulf and Lewthwaite (2016). Optimizing performance through intrinsic motivation and attention for learning: the OPTIMAL theory. Psychon Bull Rev. Cues that point outside the body, plus choice, help learning.',
    aspen2019: 'Aspen Institute Project Play and Utah State University (2019). National survey of youth-sports parents. "Not fun anymore" was the most common reason given for a child quitting a sport.',
    alphafit: 'Ruiz et al. (2011). Field-based fitness assessment in young people: the ALPHA health-related fitness test battery for children and adolescents. Br J Sports Med 45:518-524. The standing broad jump is a valid, reliable field test of lower-body muscular fitness in youth.',
    fitnessgram: 'The Cooper Institute. FITNESSGRAM Test Administration Manual. Youth push-up and trunk tests. Our 30-second push-up count is an adapted version, not the official test.',
    ratel2006: 'Ratel, Duche and Williams (2006). Muscle Fatigue during High-Intensity Exercise in Children. Sports Med 36(12):1031-1065. Children resist fatigue better than adults across repeated short, hard efforts and recover faster between them.',
    ours: 'DugoutLab rule. Our conservative call for parent-led and volunteer-led training. Not a research finding.'
  };

  /* ---------- stages (names from LTAD, content ours) ---------- */
  var STAGES = {
    fun: { key: 'fun', name: 'FUNdamentals', ages: '6 to 9', focus: 'Fall in love with movement', color: '#7A9480',
      goal: 'Build body control through play. Movement variety, not training load. The win is a kid who loves to move and can handle their own bodyweight.' },
    learn: { key: 'learn', name: 'Learn to Train', ages: '10 to 12', focus: 'Explore and build skills', color: '#5C7A62',
      goal: 'A productive stretch for learning how to move: no growth spurt yet and years of practice ahead. Master bodyweight strength, soft landings and clean movement now.' },
    train: { key: 'train', name: 'Train to Train', ages: '13 to 15', focus: 'Through the growth spurt', color: '#C8892A',
      goal: 'Strength and power take off here, and so does injury risk around the growth spurt. Form leads. Light load only when ready, and only with an adult watching.' },
    compete: { key: 'compete', name: 'Train to Compete', ages: '16 to 18', focus: 'Build the real engine', color: '#3E5A43',
      goal: 'After the growth spurt the body is ready for progressive strength and power. Barbell work belongs with a qualified coach in the room, so this plan stays bodyweight-first on purpose.' }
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
    { id: 'db', label: 'Light dumbbells', minStage: 'train', lockNote: 'Dumbbells unlock at 13 and up, with no growth spurt reported. Bodyweight first.' }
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

  /* Week wave inside a 4-week block: learn it, add a little, best week, deload. */
  var WEEKS = [
    { n: 1, name: 'Learn it', note: 'Easy end of every range. Two reps left in the tank.' },
    { n: 2, name: 'Add a little', note: 'One more rep per set, or a touch more control.' },
    { n: 3, name: 'Best week', note: 'Top of the range. Best quality reps. The hardest week.' },
    { n: 4, name: 'Deload', note: 'Fewer sets. Move well, recover, feel fresh.' }
  ];
  function wave(sets, reps, weekNo, isPower) {
    weekNo = weekNo || 1;
    if (weekNo === 1) return [sets, isPower ? reps : Math.max(5, reps - 2)];
    if (weekNo === 3) return [sets, isPower ? reps : reps + 2];
    if (weekNo === 4) return [Math.max(1, sets - 1), reps];
    return [sets, reps];
  }
  function doseText(sr, each) { return sr[0] + ' x ' + sr[1] + (each ? ' each' : ''); }

  /* ---------- rules (id, why, source) ---------- */
  var RULES = {
    stage: { src: ['ltad', 'ours'], why: function (s) { return 'Age sets the starting stage: ' + STAGES[s].name + ' (' + STAGES[s].ages + '). Ages are guides, not gates. Girls often reach the next stage a year or two earlier, so train the athlete in front of you.'; } },
    bodyweight: { src: ['nsca2009', 'lloyd2014', 'ours'], why: 'Bodyweight first. The research allows supervised light loads at every age; our default for home and volunteer-led training is to master bodyweight patterns before adding any weight.' },
    dbUnlock: { src: ['nsca2009', 'ours'], why: 'Light dumbbells are in because the athlete is 13 or older with no growth spurt reported. Form leads. An adult watches every loaded set.' },
    dbLocked: { src: ['ours'], why: 'Dumbbells stay out of this plan. They unlock at 13 and up with no growth spurt reported.' },
    spurt: { src: ['bergeron2015', 'ours'], why: 'Growth spurt reported. Overuse complaints at the knee and heel rise in this window, so jumping volume comes down, box jumps become step-downs, and mobility goes up. Reported by you, not a diagnosis.' },
    spurtUnsure: { src: ['bergeron2015'], why: 'Not sure about a growth spurt? Watch for a fast height jump, a new shoe size, new clumsiness, or sore knees or heels. If you see those, answer "In one now" at the next check-in.' },
    warm: { src: ['webster2018', 'mandelbaum2005'], why: 'Every session opens with a short neuromuscular warm-up: soft landings, single-leg balance, light hops. Programs like this cut ACL injury rates by roughly half in meta-analyses.' },
    move: { src: ['vanhooren2016', 'lloyd2016phv'], why: 'The Power block trains timing, not just force: land, stick, bounce. Force has to be ready before contact. Before the growth spurt, this kind of work produced the biggest sprint and jump gains in one controlled study.' },
    waterbag: { src: ['vanhooren2016', 'ours'], why: 'Water bag work is in because you have one. The shifting load forces the body to brace before it moves. Promising and plausible, not yet tested in youth. Keep it light, half full, and low rep.' },
    medball: { src: ['szymanski2007'], why: 'Light rotational medicine-ball throws are in because you have a ball. Studied in high school hitters.' },
    dose: { src: ['nsca2009'], why: 'Sets and reps sit inside the NSCA youth ranges: strength 1 to 3 sets of 6 to 15, power 1 to 3 sets of 3 to 6.' },
    season: { src: ['aap2016', 'ours'], why: 'In-season or tournament-heavy: the plan caps at 2 short sessions a week so games and practices stay the priority and rest days survive.' },
    heavy: { src: ['aap2016', 'ours'], why: 'Five or more games and practices this week counts as a heavy week. The plan drops to 2 short sessions until it eases.' },
    knee: { src: ['bergeron2015', 'ours'], why: 'Knee or heel discomfort reported. No hopping or jumping this week. The Move block becomes balance, step-downs and mobility. If it lasts two weeks, have a professional look.' },
    arm: { src: ['ours'], why: 'Arm or shoulder discomfort reported. This plan has no throwing work by design and now skips overhead and throwing moves too. Pitch counts and rest days live in the Pitch Tracker.' },
    back: { src: ['ours'], why: 'Back discomfort reported. Rotational throws and loaded carries come out. Core work goes to dead bugs and bird dogs. If it lasts two weeks, have a professional look.' },
    other: { src: ['ours'], why: 'Something else reported. The plan holds at the easiest dose until it clears. We do not diagnose; if it lasts, have a professional look.' },
    progress: { src: ['nsca2009', 'ours'], why: '2-for-2 rule: two weeks in a row with every session done and nothing rated hard moves the dose up one notch.' },
    smaller: { src: ['ours'], why: 'Fewer than half the sessions happened. Smaller is fine. Showing up is the skill, so the plan shrinks to fit the week.' },
    hold: { src: ['nsca2009'], why: 'Two sessions felt hard. The dose holds. Progression is gradual on purpose.' },
    deload: { src: ['nsca2009', 'ours'], why: 'Week 4 is a deload: fewer sets, same moves. Then a new block starts.' },
    play: { src: ['aspen2019', 'wulf2016'], why: 'Play is in the plan on purpose. Not fun anymore is the top reason kids quit, and choosing the game is part of learning.' },
    noThrow: { src: ['ours'], why: 'No throwing or pitching work lives in this plan. Throwing volume has to be managed by someone who can see the athlete and the real game schedule.' },
    tests: { src: ['alphafit', 'fitnessgram', 'ours'], why: 'Test day opens every 4-week block: six quick tests, about 10 minutes. Each kid beats only their own last number. No norms, no rankings, no comparing kids.' },
    rotate: { src: ['ours'], why: 'Moves rotate every 4-week block and differ between sessions. Each move stays put for a block, long enough to beat last week, then a new variation keeps it fresh.' },
    watch: { src: ['mandelbaum2005', 'ours'], why: 'Each move lists one common fault and one fix. These are standard coaching points, summarized by DugoutLab, not findings from one study. Knees caving in on a landing is the fault ACL prevention warm-ups train against, so the landing station gets the adult.' },
    teamDose: { src: ['nsca2009', 'ours'], why: 'Team mode runs every station at the starting dose for each age band: the easy end of every range, one set per visit. One coach cannot judge every kid at once, so nobody starts heavy. Form slips, the set is over.' },
    teamWatch: { src: ['nsca2009', 'ours'], why: 'The adult stands at the landing station. Jumping and landing is where technique matters most, so it gets the eyes. Every other station is one a pair can run alone.' },
    teamNoLoad: { src: ['nsca2009', 'ours'], why: 'No dumbbells in team mode at any age. A loaded set needs an adult watching it, and a circuit cannot promise that at every station.' },
    teamPairs: { src: ['ratel2006', 'ours'], why: 'Athletes work in pairs: one works, one counts and rests. Children recover quickly from short efforts, so the built-in rest keeps reps clean without long breaks. The pairing is our call.' },
    teamAlt: { src: ['bergeron2015', 'ours'], why: 'Every jump station lists a no-jump option. Use it for any kid with a sore knee or heel, or one who is growing fast. Reported by the kid or parent, never a diagnosis.' },
    teamGear: { src: ['ours'], why: 'Each piece of gear lives at one station, so nobody waits on equipment.' },
    teamBag: { src: ['vanhooren2016', 'ours'], why: 'Water bag station: the shifting load makes the body brace before it moves. Promising and plausible, not yet tested in youth. Ages 6 to 12: 10 lb of water or less, about 1.25 gallons. Older: start at 10 lb and add water only when every rep stays quiet. The numbers are our call, not research.' },
    teamCompete: { src: ['aspen2019', 'ours'], why: 'The session ends with a team race against the clock. The team beats its own time. No kid is ranked against another kid.' },
    cues: { src: ['wulf2016'], why: 'Cues point outside the body (quiet feet, push the floor away) instead of at body parts.' }
  };
  function why(id, arg) { var r = RULES[id]; return { rule: id, text: typeof r.why === 'function' ? r.why(arg) : r.why, sources: r.src.slice() }; }

  /* ---------- move library ----------
     Every move: id (also the demo file name: assets/moves/<id>.mp4), slot, name, cue (points outside the body),
     and options: min stage, gear needed, dose type, and safety tags.
       jump: impact or landing work          (out when knee or heel discomfort is reported)
       overhead: arms overhead or throwing   (out when arm or shoulder discomfort is reported)
       back: spinal load or rotation         (out when back discomfort is reported)
       load: external weight                 (only when loadOK: 13+, no growth spurt, nothing sore)
       spurtOK: jump move gentle enough for a reported growth spurt
     Dose types: str (strength sets x reps), pow (power sets x reps), hop (10 contacts), hold (seconds),
       trip (carries), or a fixed string. each: per side.
     Moves rotate every 4-week block and differ between sessions A, B and C, so the plan stays fresh while a
     move holds steady long enough to beat last week's number. */
  var LIB = [];
  function L(slot, id, name, cue, o) { o = o || {}; o.slot = slot; o.id = id; o.name = name; o.cue = cue; LIB.push(o); }

  /* ---------- library: high school and college style training, scaled by stage ----------
     Standard strength-and-conditioning names (NSCA, PEP, Lloyd and Oliver). min = youngest stage that sees it,
     max = oldest stage that sees it (entry-level moves drop out as athletes age). Gear, growth-spurt and discomfort
     gates still decide the rest. Bodyweight first; light dumbbells only 13+ with no spurt; no barbell. */

  /* A. PREP */
  L('prep', 'prep-skip', 'A-skip + lunge + swings', 'Tall and loose.', { dose: '3 min' });
  L('prep', 'prep-world', 'World\'s greatest + march', 'Long reach, tall hips.', { dose: '3 min' });
  L('prep', 'prep-inch', 'Inchworm + shuffle', 'Hands out, feet in.', { dose: '3 min' });
  L('prep', 'prep-gate', 'Open-close gate + carioca', 'Knee leads, hips stay square.', { dose: '3 min' });
  L('land', 'land-ko', 'Hop to stick', 'Land silent. Knees over toes.', { dose: '2 x 5', jump: 1, spurtOK: 1, max: 'learn' });
  L('land', 'land-drop', 'Drop squat', 'Drop fast. Freeze.', { dose: '2 x 5' });
  L('land', 'land-snap', 'Snap-down', 'Snap down. Freeze.', { dose: '2 x 5' });
  L('land', 'land-1', 'Single-leg snap-down', 'Freeze on one leg.', { dose: '2 x 4 each', min: 'train' });
  L('bal', 'bal-eyes', 'Single-leg stance', 'Lock onto one spot.', { dose: '30 sec each', max: 'fun' });
  L('bal', 'bal-reach', 'Y-balance reach', 'Reach long, stay tall.', { dose: '2 x 3 each' });
  L('bal', 'bal-closed', 'SL stance, eyes closed', 'Tall through the crown.', { dose: '20 sec each', min: 'learn' });
  L('bal', 'bal-rdl', 'Single-leg RDL hold', 'Hips square to the floor.', { dose: '2 x 15 sec each', min: 'learn' });
  L('lat', 'lat-shuffle', 'Lateral shuffle', 'Low hips. Never click the heels.', { dose: '2 x 10 yd each way' });
  L('lat', 'lat-carioca', 'Carioca', 'Hips turn, shoulders square.', { dose: '2 x 10 yd each way' });
  L('lat', 'lat-xover', 'Crossover run', 'Rip the hips through.', { dose: '2 x 10 yd each way', min: 'learn' });

  /* B. POWER: elastic */
  L('hop', 'pogo', 'Pogo jumps', 'Stiff ankles. Short contacts.', { dose: 'hop', jump: 1, max: 'learn' });
  L('hop', 'hurdle-hop', 'Mini-hurdle hops', 'Off the ground fast.', { dose: 'hop', jump: 1, gear: 'cones', min: 'learn' });
  L('hop', 'pogo-1', 'Single-leg pogo', 'Ball of the foot.', { dose: '2 x 6 each', jump: 1, min: 'learn' });
  L('hop', 'broad-cont', 'Triple broad jump', 'Bounce out of each landing. Stick the third.', { dose: '2 x 3', jump: 1, min: 'train' });
  L('hop', 'rope', 'Jump rope, double-leg', 'Quiet, quick.', { dose: '2 x 30 sec', jump: 1, gear: 'rope', spurtOK: 1 });
  L('hop-s', 'pogo-low', 'Low-amplitude pogo', 'Small and quick.', { dose: '2 x 6', jump: 1, spurtOK: 1 });
  L('hop-s', 'ankle-bounce', 'Ankle hops', 'Heels never touch.', { dose: '2 x 8', jump: 1, spurtOK: 1 });
  /* B. POWER: jump and land */
  L('stick', 'sqj-stick', 'Vertical jump to stick', 'Jump tall. Land silent.', { dose: 'pow', jump: 1 });
  L('stick', 'step-stick', 'Box drop to stick', 'Land and own it for two.', { dose: 'pow', jump: 1, gear: 'box' });
  L('stick', 'broad-stick', 'Broad jump to stick', 'Jump out. Stick it.', { dose: 'pow', jump: 1, min: 'learn' });
  L('stick', 'turn-stick', '90-degree jump to stick', 'Land facing the new wall.', { dose: 'pow', jump: 1, min: 'learn' });
  L('stick', 'seated-box', 'Seated box jump', 'Explode from the seat.', { dose: 'pow', jump: 1, gear: 'box', min: 'learn' });
  L('stick', 'hop-stick-1', 'Single-leg hop to stick', 'Stick it for two.', { dose: '2 x 4 each', jump: 1, min: 'train' });
  L('stick', 'split-jump', 'Split-squat jump', 'Switch in the air. Land soft.', { dose: '2 x 4 each', jump: 1, min: 'train' });
  L('stick', 'depth-drop', 'Depth drop, low box', 'Absorb it. No sound.', { dose: '2 x 4', jump: 1, gear: 'box', min: 'train' });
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
  L('react', 'mb-rot', 'Med ball scoop toss', 'Throw it through the wall.', { dose: '2 x 6 each', gear: 'medball', back: 1 });
  L('react', 'mb-shot', 'Med ball shot put', 'Back hip drives it.', { dose: '2 x 5 each', gear: 'medball', back: 1, min: 'learn' });
  L('react', 'mb-slam', 'Med ball overhead slam', 'Through the floor.', { dose: '2 x 6', gear: 'medball', overhead: 1, back: 1, min: 'learn' });
  L('react', 'mb-step', 'Step-behind scoop toss', 'Step, turn, launch.', { dose: '2 x 5 each', gear: 'medball', back: 1, min: 'train' });
  L('react', 'band-rot', 'Band rotation', 'Belt buckle to the wall.', { dose: '2 x 8 each', gear: 'bands', back: 1 });
  L('react', 'shadow', 'Dry swings to stick', 'Front foot lands and freezes.', { dose: '2 x 6', back: 1, overhead: 1 });
  L('react', 'drop-ball', 'Ball-drop reaction start', 'First step before the second bounce.', { dose: '2 x 5' });
  L('react', 'mirror', 'Partner mirror shuffle', 'Read, react, stop.', { dose: '3 x 15 sec' });
  /* B. POWER: baseball speed (30-minute sessions) */
  L('speed', 'fall-start', 'Falling start, 10 yd', 'Lean. Fall. Go.', { dose: '4 reps', jump: 1 });
  L('speed', 'wall-march', 'Wall drill: A-march', 'Punch the knee up.', { dose: '2 x 8 each' });
  L('speed', 'split-acc', 'Split-stance start, 10 yd', 'Push, do not reach.', { dose: '4 reps', jump: 1, min: 'learn' });
  L('speed', 'xover-start', 'Crossover start, 10 yd', 'From a lead. Turn the hips, rip the arm.', { dose: '4 reps', jump: 1 });
  L('speed', 'dropstep-start', 'Drop-step start, 10 yd', 'Open the hip, sprint the angle.', { dose: '4 reps', jump: 1 });
  L('speed', 'pro-agility', '5-10-5 pro agility', 'Low on the cut.', { dose: '3 reps', jump: 1, gear: 'cones', min: 'learn' });
  L('speed', 'home-first', 'Home-to-first finish', 'Run through the bag.', { dose: '3 reps', jump: 1 });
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
  L('core', 'plank', 'Front plank', 'Squeeze everything.', { dose: 'hold', back: 1, max: 'learn' });
  L('core', 'sideplank', 'Side plank', 'Hips high.', { dose: 'hold', each: 1, back: 1 });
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
  L('play', 'play-relay', 'Sprint ladder vs. clock', 'Faster than last time.', { dose: '3 x 20 yd, full rest', jump: 1 });
  L('play', 'home-trial', 'Home-to-first time trial', 'Run through the bag.', { dose: '3 reps, full rest', jump: 1 });
  L('mobil', 'mob-hip', 'Hip mobility', 'Slow and smooth.', { dose: '1 round' });
  L('mobil', 'mob-couch', 'Couch stretch + 90/90', 'Long exhale.', { dose: '1 round' });
  L('mobil', 'mob-ankle', 'Ankle + hip circuit', 'Knee past the toes, heel down.', { dose: '1 round' });
  L('rope-easy', 'rope-easy', 'Easy jump rope', 'Quiet, quick.', { dose: '3 x 30 sec', gear: 'rope', jump: 1, spurtOK: 1 });

  var LIB_BY = {}; LIB.forEach(function (m) { LIB_BY[m.id] = m; });
  var DEMO_PRIORITY = {};

  function has(g, id) { return g.indexOf(id) >= 0; }
  function okMove(m, g, f, stage) {
    if (m.min && !stageAtLeast(stage, m.min)) return false;
    if (m.max && STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf(m.max)) return false;
    if (m.gear && !has(g, m.gear)) return false;
    if (m.load && !f.loadOK) return false;
    if (m.jump && f.noJump) return false;
    if (m.jump && f.spurt && !m.spurtOK && /^(hop|stick|lat2|speed|land|lat|play)$/.test(m.slot)) return false;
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
  function doseFor(m, stage, f, wk, tier) {
    var d = m.dose;
    if (d === 'str') {
      var sr = STRENGTH[stage][Math.min(tier, DEFAULTS.maxTier)], w = wave(sr[0], sr[1], wk);
      if (m.each) w[1] = Math.max(5, Math.floor((w[1] - 2) / 2) * 2);
      return doseText(w, m.each);
    }
    if (d === 'pow') { var p = POWER[stage], s = f.spurt ? Math.max(1, p[0] - 1) : p[0]; return doseText(wave(s, p[1], wk, true)); }
    if (d === 'hop') { var hp = POWER[stage]; return doseText(wave(f.spurt ? Math.max(1, hp[0] - 1) : hp[0], f.spurt ? 6 : 10, wk, true)); }
    if (d === 'hold') {
      var base = { fun: 15, learn: 20, train: 25, compete: 30 }[stage] + 5 * Math.min(tier, DEFAULTS.maxTier) + (wk === 3 ? 5 : 0);
      return (wk === 4 ? 1 : 2) + ' x ' + base + ' sec' + (m.each ? ' each' : '');
    }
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
    var sl = f.spurt ? [['hop-s', 'hop'], ['stick-s'], ['lat-s'], ['react']] : [['hop'], ['stick'], ['lat2'], ['react']];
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
    { id: 'pogo20', name: 'Pogo hops in 20 seconds', unit: 'hops', better: 'up', how: 'Two feet, small fast bounces in place. Partner counts every landing for 20 seconds. One try.', cue: 'Bounce like the floor is hot.', jump: 1, spurtOK: 1, src: ['vanhooren2016', 'ours'] },
    { id: 'sprint10', name: '10-yard sprint', unit: 'sec', better: 'down', dec: 2, how: 'Partner starts a phone stopwatch on your first move and stops it when your chest crosses 10 yards. Best of 2. No partner? Skip it.', cue: 'Fastest first step wins.', jump: 1, min: 'learn', src: ['ours'] },
    { id: 'push30', name: 'Push-ups in 30 seconds', unit: 'reps', better: 'up', how: 'Good reps only: body like a plank, chest down to a fist on the floor. Knees are fine for 6 to 9. Count in 30 seconds.', cue: 'Push the floor away.', overhead: 1, src: ['fitnessgram'] },
    { id: 'plank', name: 'Plank hold', unit: 'sec', better: 'up', cap: 120, how: 'Elbows under shoulders, body straight. Stop when the hips sag or lift. Cap at 2 minutes.', cue: 'Still as a table.', back: 1, src: ['ours'] },
    { id: 'balance', name: 'Single-leg balance', unit: 'sec', better: 'up', cap: 60, how: 'Hands on hips, one foot up. Count until the foot touches down or the hands come off. Do both legs and enter the shorter time. 10 and up: eyes closed. 6 to 9: eyes open. Cap at 60.', cue: 'Grow tall through the top of your head.', src: ['ours'] }
  ];
  function testsFor(p) {
    var f = flagsFor(p), stage = f.stage;
    return TESTS.map(function (t) {
      var skip = null;
      if (t.min && !stageAtLeast(stage, t.min)) skip = 'Starts at age 10.';
      else if (t.jump && f.noJump) skip = 'Skipped: knee or heel discomfort reported.';
      else if (t.jump && f.spurt && !t.spurtOK) skip = 'Skipped during a reported growth spurt. Back next block.';
      else if (t.overhead && f.noOverhead) skip = 'Skipped: arm or shoulder discomfort reported.';
      else if (t.back && f.noBack) skip = 'Skipped: back discomfort reported.';
      var o = {}; for (var k in t) o[k] = t[k]; o.skip = skip; o.demo = 'assets/moves/test-' + t.id + '.mp4'; return o;
    });
  }

  /* ---------- flags from the profile ---------- */
  function flagsFor(p) {
    var stage = stageOf(p.age), d = p.discomfort || 'none';
    var spurt = p.spurt === 'yes';
    return {
      stage: stage, spurt: spurt,
      noJump: d === 'knee', noOverhead: d === 'arm', noBack: d === 'back',
      holdTier: d !== 'none',
      loadOK: stageAtLeast(stage, 'train') && !spurt && d === 'none'
    };
  }
  function gearAllowed(p, id) {
    var g = null; for (var i = 0; i < GEAR.length; i++) if (GEAR[i].id === id) g = GEAR[i];
    if (!g || !g.minStage) return true;
    var f = flagsFor(p); return stageAtLeast(f.stage, g.minStage) && !f.spurt;
  }

  /* ---------- the plan ---------- */
  /* profile p: { nickname, age, sport, positions[], exp, season, goal, spurt, workload:{practices,games,otherSport,throws}, days, minutes, gear[], discomfort, who }
     state st: { tier, weekNo (1-4), blockNo, version } */
  function buildPlan(p, st) {
    st = st || {};
    var f = flagsFor(p), stage = f.stage, g = (p.gear || []).filter(function (id) { return gearAllowed(p, id); });
    var wk = st.weekNo || 1, tier = f.holdTier ? 0 : Math.min(st.tier == null ? DEFAULTS.tierFor[p.exp] || 0 : st.tier, DEFAULTS.maxTier);
    var W = [], days = +p.days || 3, minutes = +p.minutes || 20;
    var wl = p.workload || {}, heavy = ((+wl.games || 0) + (+wl.practices || 0)) >= 5;
    var inSeason = p.season === 'in' || p.season === 'tourney';

    W.push(why('stage', stage));
    if (inSeason) { days = Math.min(days, 2); minutes = Math.min(minutes, 20); W.push(why('season')); }
    else if (heavy) { days = Math.min(days, 2); minutes = Math.min(minutes, 20); W.push(why('heavy')); }
    if (f.spurt) W.push(why('spurt')); else if (p.spurt === 'unsure') W.push(why('spurtUnsure'));
    if (f.noJump) W.push(why('knee'));
    if (f.noOverhead) W.push(why('arm'));
    if (f.noBack) W.push(why('back'));
    if ((p.discomfort || 'none') === 'other') W.push(why('other'));
    W.push(why('warm'));
    W.push(why('move'));
    if (has(g, 'waterbag') && !f.noBack) W.push(why('waterbag'));
    else if (has(g, 'medball') && !f.noOverhead && !f.noBack) W.push(why('medball'));
    W.push(why('bodyweight'));
    if ((p.gear || []).indexOf('db') >= 0) W.push(why(f.loadOK ? 'dbUnlock' : 'dbLocked'));
    W.push(why('dose'));
    if (wk === 4) W.push(why('deload'));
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
    var BLOCK_NAMES = { warm: 'Prep', move: 'Power', strength: 'Strength', play: 'Compete' };
    var BLOCK_COLORS = { warm: '#6E8F74', move: '#C8862E', strength: '#3E5A43', play: '#7A9480' };

    var sessions = order.map(function (ti, i) {
      var t = T[ti], short = minutes <= 10, blocks = [];
      var warmMin = minutes <= 10 ? 3 : minutes <= 20 ? 4 : 5, rest = minutes - warmMin, others = t[2].length - 1, each = Math.max(3, Math.round(rest / Math.max(1, others)));
      t[2].forEach(function (b) {
        var rot = ((st.blockNo || 1) - 1) + i;
        var items = b === 'warm' ? warmBlock(stage, g, f, wk, tier, rot) : b === 'move' ? moveBlock(stage, g, f, wk, tier, rot, minutes >= 30) : b === 'strength' ? strengthBlock(stage, g, f, wk, tier, rot, short) : playBlock(stage, g, f, wk, tier, rot);
        blocks.push({ key: b, name: String.fromCharCode(65 + blocks.length) + '. ' + BLOCK_NAMES[b], color: BLOCK_COLORS[b], minutes: b === 'warm' ? warmMin : each, items: items });
      });
      return { idx: i, tag: String(i + 1), name: t[1], minutes: minutes, blocks: blocks };
    });

    return {
      version: st.version || 1, stage: STAGES[stage], tier: tier, weekNo: wk, week: WEEKS[wk - 1], blockNo: st.blockNo || 1,
      days: days, minutes: minutes, spurt: f.spurt, hold: p.discomfort || 'none', gear: g, loadOK: f.loadOK,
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
    if (c.season && c.season !== p.season) { np.season = c.season; add('season', 'Season changed to ' + label('season', c.season) + '. ' + (c.season === 'in' || c.season === 'tourney' ? RULES.season.why : 'Full days and minutes are back.')); }
    if (c.spurt && c.spurt !== p.spurt) { np.spurt = c.spurt; if (c.spurt === 'yes') add('spurt'); else add('spurt', 'Growth spurt no longer reported. Jumping volume comes back one step at a time.'); }
    if (c.discomfort !== undefined && c.discomfort !== null) {
      if (c.discomfort !== (p.discomfort || 'none')) {
        np.discomfort = c.discomfort; ns.holdWeeks = c.discomfort === 'none' ? 0 : 1;
        if (c.discomfort === 'none') add('hold', 'Discomfort cleared. The plan comes back to the normal dose.'); else add(c.discomfort);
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
    var rate = week.planned ? week.done / week.planned : 0, hold = np.discomfort && np.discomfort !== 'none', spurt = np.spurt === 'yes';
    if (week.planned && rate >= 0.8 && week.feels.hard === 0 && week.feels.easy >= 2) {
      ns.easyStreak += 1;
      if (ns.easyStreak >= 2 && ns.tier < DEFAULTS.maxTier && !hold && !spurt) { ns.tier += 1; ns.easyStreak = 0; add('progress'); }
      else if (ns.easyStreak >= 2 && ns.tier >= DEFAULTS.maxTier) { flags.push('Top of the dose range for this stage. The next step up is a harder variation of each move, with an adult watching, not more weight.'); }
      else if (ns.easyStreak === 1) flags.push('One more week like this and the dose steps up (2-for-2 rule).');
    } else ns.easyStreak = 0;
    if (week.planned >= 2 && rate < 0.5) {
      if (np.days > 2) np.days -= 1; else if (np.minutes > 10) np.minutes = np.minutes >= 30 ? 20 : 10;
      add('smaller');
    }
    if (week.feels.hard >= 2) { ns.easyStreak = 0; add('hold'); }

    /* the 4-week wave */
    if (ns.weekNo >= 4) { ns.weekNo = 1; ns.blockNo += 1; flags.push('New block. Week 1 again: learn it, easy end of every range.'); }
    else { ns.weekNo += 1; if (ns.weekNo === 4) add('deload'); }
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

  /* ---------- team mode: one coach, a group, a station circuit ----------
     Same move library and the same gates as the single-athlete plan, arranged as stations.
     Group rules (DugoutLab calls, source "ours" unless a source is named on the rule):
     - starting dose only (tier 0, week 1), one set per visit, at most 3 sets in a session (2 when ages 6 to 9 are in the group)
     - no external load at any age (no dumbbell moves), no throwing work
     - a move must pass the stage gates for every age band in the group
     - each piece of gear is used at one station
     - every jump station carries a no-jump option; the adult stands at the landing station
     o: { players, stages:[stage keys], minutes:30|45|60, stations:0(auto)|3..8, adults:1..3, gear:[ids], mix:int } */
  var TEAM_SLOTS = [
    { key: 'jump', short: 'Jump', label: 'Jump and land', slots: ['stick'], alt: 'stick-s', watch: 2 },
    { key: 'legs', short: 'Legs', label: 'Legs', slots: ['squat'] },
    { key: 'trunk', short: 'Trunk', label: 'Trunk', slots: ['core'] },
    { key: 'push', short: 'Push', label: 'Push', slots: ['push'] },
    { key: 'rotate', short: 'Rotate', label: 'Rotate and react', slots: ['react'], watch: 1, gearFirst: 1 },
    { key: 'pull', short: 'Pull', label: 'Pull and hinge', slots: ['pull', 'hinge'] },
    { key: 'lateral', short: 'Lateral', label: 'Side to side', slots: ['lat2'], alt: 'lat-s', watch: 1, twoAdults: 1 },
    { key: 'carry', short: 'Carry', label: 'Carry', slots: ['carry'] }
  ];
  /* floor order: neighbors never train the same thing back to back */
  var TEAM_ORDER = ['jump', 'push', 'legs', 'trunk', 'rotate', 'pull', 'lateral', 'carry'];
  var TEAM_SKIP = { tablerow: 1, nordic: 1 };
  var TEAM_COMPETE = [
    { id: 'tc-relay', name: 'Sprint relay vs. the clock', dose: '3 runs, full rest', cue: 'Beat the team time.', how: 'Two even lines. 20 yards out and back, tag the next runner. Time the whole team, then run it again.', jump: 1 },
    { id: 'tc-mirror', name: 'Partner mirror shuffle', dose: '3 x 15 sec each', cue: 'Read, react, stop.', how: 'Pairs face each other between two cones 5 yards apart. One leads, one mirrors. Switch every round.' },
    { id: 'tc-pogo', name: 'Pogo count, 20 seconds', dose: '2 tries', cue: 'Bounce like the floor is hot.', how: 'Partner counts every landing for 20 seconds. Add up the team total, then beat it.', jump: 1 }
  ];
  function teamFlags(stage) { return { stage: stage, spurt: false, noJump: false, noOverhead: false, noBack: false, holdTier: false, loadOK: false }; }
  function teamCandidates(slot, stages, g, usedIds, usedGear, youngestOnly) {
    var st = youngestOnly ? [stages[0]] : stages;
    return LIB.filter(function (m) {
      if (m.slot !== slot || TEAM_SKIP[m.id] || m.load || usedIds.indexOf(m.id) >= 0) return false;
      if (m.gear && (!has(g, m.gear) || usedGear[m.gear])) return false;
      return st.every(function (s) { return okMove(m, g, teamFlags(s), s); });
    });
  }
  function teamPick(slots, stages, g, rot, usedIds, usedGear, gearFirst) {
    for (var i = 0; i < slots.length; i++) {
      var c = teamCandidates(slots[i], stages, g, usedIds, usedGear, false);
      if (!c.length) c = teamCandidates(slots[i], stages, g, usedIds, usedGear, true);
      if (!c.length) continue;
      var owned = c.filter(function (m) { return m.gear; });
      if (owned.length && (gearFirst || rot % 2 === 0)) c = owned;
      return c[((rot % c.length) + c.length) % c.length];
    }
    return null;
  }
  /* one visit to a station: one set when the circuit runs twice or more, the full starting dose on a single lap */
  function teamVisit(dose, rounds) {
    var m = /^(\d+)(?:-\d+)? x (.+)$/.exec(dose);
    if (m) return (rounds >= 2 ? 1 : +m[1]) + ' x ' + m[2];
    if (/trips?$/.test(dose)) return rounds >= 2 ? '1 trip' : '2 trips';
    return dose;
  }
  function teamDoses(m, stages, rounds) {
    /* Two laps means two sets for everyone. The 6 to 9 table starts at one set of 8; two sets of 8 would be more work than the
       10 to 12 band gets (two of 6). So on two laps the younger band uses the 10 to 12 reps: two sets of 6, the floor of the NSCA range. */
    var out = stages.map(function (s) {
      var as = (m.dose === 'str' && rounds >= 2 && s === 'fun') ? 'learn' : s;
      return { stage: s, ages: STAGES[s].ages, dose: teamVisit(doseFor(m, as, teamFlags(as), 1, 0), rounds) };
    });
    var same = out.every(function (d) { return d.dose === out[0].dose; });
    return same ? [{ stage: 'all', ages: 'Everyone', dose: out[0].dose }] : out;
  }
  function buildCircuit(o) {
    o = o || {};
    var stages = STAGE_ORDER.filter(function (s) { return (o.stages || []).indexOf(s) >= 0; });
    if (!stages.length) stages = ['learn'];
    var players = Math.max(2, Math.min(30, +o.players || 8)), minutes = +o.minutes === 30 ? 30 : +o.minutes === 60 ? 60 : 45;
    var adults = Math.max(1, Math.min(3, +o.adults || 1)), mix = +o.mix || 0;
    var teen = stages.every(function (s) { return stageAtLeast(s, 'train'); });
    var g = (o.gear || []).filter(function (id) { return id !== 'db' && GEAR.some(function (x) { return x.id === id; }); });
    var hasFun = stages.indexOf('fun') >= 0;

    /* how many stations: pairs first, never more than 6 on auto */
    var want = +o.stations || 0, N = want ? Math.max(3, Math.min(8, want)) : Math.max(3, Math.min(6, Math.ceil(players / 2)));
    var pool = TEAM_SLOTS.filter(function (t) { return !(t.twoAdults && adults < 2); });
    /* own a water bag, med ball or bands? the rotate station moves up so the gear gets used; it covers the trunk work it displaces */
    if (g.some(function (id) { return id === 'waterbag' || id === 'medball' || id === 'bands'; })) {
      var GEAR_FIRST = ['jump', 'legs', 'push', 'rotate', 'trunk', 'pull', 'lateral', 'carry'];
      pool.sort(function (x, y) { return GEAR_FIRST.indexOf(x.key) - GEAR_FIRST.indexOf(y.key); });
    }
    N = Math.min(N, pool.length);

    /* pick a move for each station in priority order, then lay them out in floor order */
    var usedIds = [], usedGear = {}, picked = [];
    pool.forEach(function (t, k) {
      if (picked.length >= N) return;
      var m = teamPick(t.slots, stages, g, mix + k, usedIds, usedGear, t.gearFirst);
      if (!m) return;
      usedIds.push(m.id); if (m.gear) usedGear[m.gear] = 1;
      picked.push({ t: t, m: m });
    });
    picked.sort(function (a, b) { return TEAM_ORDER.indexOf(a.t.key) - TEAM_ORDER.indexOf(b.t.key); });
    N = picked.length;

    /* the clock */
    var prep = minutes <= 30 ? 5 : minutes <= 45 ? 6 : 8, compete = minutes <= 30 ? 5 : minutes <= 45 ? 8 : 10;
    var cool = minutes <= 30 ? 2 : 3, water = minutes <= 30 ? 1 : 2, circ = minutes - prep - compete - cool - water;
    var maxRounds = hasFun ? 2 : 3, rounds = 1, slotSec = 0, moveSec = 30;
    for (var r = maxRounds; r >= 1; r--) {
      var sec = Math.floor(circ * 60 / (N * r) / 15) * 15;
      if (sec >= 120 || r === 1) { rounds = r; slotSec = Math.max(90, Math.min(240, sec)); break; }
    }
    var circuitMin = Math.round(N * rounds * slotSec / 60);
    compete += Math.max(0, circ - circuitMin);

    /* who watches what */
    var watch = picked.filter(function (p) { return p.t.watch || p.m.jump; })
      .sort(function (a, b) { return (b.t.watch || 0) - (a.t.watch || 0); }).slice(0, adults).map(function (p) { return p.m.id; });

    var young = stages.some(function (s) { return !stageAtLeast(s, 'train'); }), older = stages.some(function (s) { return stageAtLeast(s, 'train'); });
    var bagNote = young ? 'Ages 6 to 12: 10 lb of water or less, about 1.25 gallons.' + (older ? ' Older: start at 10 lb.' : '') + ' Half full, low rep.'
      : 'Start at 10 lb of water. Add more only when every rep stays quiet.';
    var gearLabel = {}; GEAR.forEach(function (x) { gearLabel[x.id] = x.label; });
    var stations = picked.map(function (p, i) {
      var m = p.m, alt = null;
      if (m.jump) {
        var a = teamPick([p.t.alt || 'stick-s'], stages, g, mix + i, usedIds, usedGear, false);
        if (a) alt = { id: a.id, name: a.name, dose: teamVisit(doseFor(a, stages[0], teamFlags(stages[0]), 1, 0), rounds), cue: a.cue };
      }
      return { n: i + 1, key: p.t.key, label: p.t.label, short: p.t.short, id: m.id, name: m.name, cue: m.cue, each: !!m.each,
        gear: m.gear || null, gearLabel: m.gear ? gearLabel[m.gear] : 'No gear', coach: watch.indexOf(m.id) >= 0,
        doses: teamDoses(m, stages, rounds), alt: alt, bag: m.gear === 'waterbag' ? bagNote : null, demo: 'assets/moves/' + m.id + '.mp4' };
    });

    /* together blocks */
    var none = [], noGear = {};
    var prepItems = [['prep'], ['land'], ['bal'], ['lat']].map(function (sl, k) {
      var m = teamPick(sl, stages, [], mix + k, none, noGear, false);
      return m ? { id: m.id, name: m.name, dose: m.dose, cue: m.cue } : null;
    }).filter(Boolean);
    var comp = TEAM_COMPETE[((mix % TEAM_COMPETE.length) + TEAM_COMPETE.length) % TEAM_COMPETE.length];
    var mob = teamPick(['mobil'], stages, [], mix, none, noGear, false);

    /* groups: pairs are the unit; a group is the kids who share a station */
    var groups = Math.min(N, Math.max(1, Math.floor(players / 2))), lo = Math.floor(players / groups), hi = Math.ceil(players / groups);

    var W = [why('teamDose'), why('teamWatch'), why('watch'), why('teamPairs'), why('teamAlt'), why('warm'), why('move'), why('bodyweight')];
    if (stations.some(function (s) { return s.bag; })) W.push(why('teamBag'));
    else if (stations.some(function (s) { return s.gear === 'medball'; })) W.push(why('medball'));
    if (teen || (o.gear || []).indexOf('db') >= 0) W.push(why('teamNoLoad'));
    if (g.length) W.push(why('teamGear'));
    W.push(why('dose')); W.push(why('teamCompete')); W.push(why('noThrow'));

    var ages = STAGES[stages[0]].ages.split(' to ')[0] + ' to ' + STAGES[stages[stages.length - 1]].ages.split(' to ')[1];
    return {
      players: players, minutes: minutes, adults: adults, mix: mix, stages: stages.map(function (s) { return STAGES[s]; }), ages: ages,
      stationCount: N, rounds: rounds, slotSec: slotSec, workSec: slotSec - moveSec, moveSec: moveSec,
      groups: groups, groupSize: [lo, hi], setsTotal: rounds,
      blocks: [
        { key: 'prep', name: 'Prep', minutes: prep, together: true, items: prepItems },
        { key: 'circuit', name: 'Stations', minutes: circuitMin, together: false },
        { key: 'water', name: 'Water', minutes: water, together: true },
        { key: 'compete', name: 'Compete', minutes: compete, together: true, items: [comp] },
        { key: 'cool', name: 'Cool down', minutes: cool, together: true, items: mob ? [{ id: mob.id, name: mob.name, dose: mob.dose, cue: mob.cue }] : [] }
      ],
      stations: stations, gear: g, why: W, cues: why('cues')
    };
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
    if (sl === 'speed' || /relay|trial/.test(id)) return teen ? 60 : 45;
    if (sl === 'hop-s' || sl === 'stick-s' || sl === 'lat-s' || sl === 'nj' || sl === 'rope-easy') return 20;
    if (block === 'move' || block === 'power') return teen ? 45 : 30;
    if (sl === 'core' || sl === 'carry') return 30;
    return teen ? 60 : 45;
  }

  return { LIB: LIB, TESTS: TESTS, restFor: restFor, testsFor: testsFor, SOURCES: SOURCES, STAGES: STAGES, GEAR: GEAR, OPTIONS: OPTIONS, RULES: RULES, WEEKS: WEEKS, DEFAULTS: DEFAULTS,
    buildCircuit: buildCircuit, stageOf: stageOf, gearAllowed: gearAllowed, label: label, buildPlan: buildPlan, reviewWeek: reviewWeek, summarizeEntries: summarizeEntries, why: why };
})();
