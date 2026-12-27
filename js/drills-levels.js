/* DugoutLab: drills in three levels (beginner, intermediate, advanced). Added to the one library, DRILLS in js/drills-data.js.

   Every group runs the SAME drill at the same time and does its own version, so a coach can split the team
   without setting up three things. Distances, ball and rules are tokens that js/drill-kit.js fills in for the age.

   band   first and last age group: 0 T-ball, 1 5-6, 2 7-8, 3 9-10, 4 11-12, 5 13-14, 6 high school
   how    who goes where (js/crew.js): P pairs, T3 threes, F5 an adult feeds up to 5, G2 two teams, X10 fill the spots, A all, L8 a couple at a time
   up     what changes from 13 up      tiny  what changes in T-ball and 5-6
   dg     the field picture (js/drill-kit.js, picture)

   HOUSE RULES. Throwing and pitching drills are games and targets. No words here about how to move the arm, on purpose.
   Coach-designed, not lab-tested. "Why" is a plain coaching reason. Nothing is called field tested. */
(function () {
  var BAT = 'One bat out at a time, and a helmet on the hitter. Nobody else holds a bat until it is their turn.';
  var MASK = 'Anyone catching pitches wears a catcher\'s helmet, mask and throat guard.';
  var SOFT = 'Soft balls only.';
  /* Pictures used more than once */
  var PAIRS = { f: 'open', p: [['A', 60, 60], ['B', 250, 60], ['A', 60, 110], ['B', 250, 110], ['A', 60, 160], ['B', 250, 160]] };
  function pairs(o) { var g = { f: 'open', p: PAIRS.p.slice() }; for (var k in o) g[k] = o[k]; return g; }
  var ROWS = [60, 110, 160];

  var L = [

  /* ══ FIELDING ═══════════════════════════════════════════════════ */
  { id: 'lv-stop-that-ball', name: 'Stop That Ball', cat: 'fielding', band: [0, 1], min: 8, n: 2, how: 'P', slot: 'acquisition',
    goal: 'Get in front of a rolling ball and stop it with two hands.',
    eq: 'One soft ball for every two kids', setup: 'Pair up, {near} apart. Gloves off.',
    run: ['One kid rolls the ball. The other stops it with two hands.', 'Hold it up and yell "Got it!" Then roll it back.', 'After 10 rolls, everybody finds a new partner.'],
    win: 'Count stops in a row as a pair. Try to beat your number.',
    lv: { b: 'Sit down with legs open, {near-} apart. Roll it slowly.', i: 'Stand up. Roll it right at your partner.', a: 'Glove on. Roll it one big step to the side.' },
    cue: 'Get your belly button behind the ball.', miss: 'Reaching out with one hand from the side.', fix: 'Ask for the next stop with both feet behind the ball.',
    safe: 'Soft balls. Rolls only, no throws.', why: 'Every kid touches a ball every few seconds, and nobody stands in a line.',
    dg: pairs({ b: ROWS.map(function (y) { return [76, y, 234, y]; }) }) },

  { id: 'lv-guard-the-goal', name: 'Guard the Goal', cat: 'fielding', band: [0, 3], min: 8, n: 2, how: 'P', slot: 'variable',
    goal: 'Move your feet to the ball instead of reaching for it.',
    eq: 'One soft ball and two cones for every pair', setup: 'Two cones make a goal behind the goalie. The roller stands {near} away.',
    run: ['The roller tries to roll the ball through the goal.', 'The goalie moves, stops it and rolls it back.', 'Five rolls, then trade jobs.'],
    win: 'One point for every stop. First to 10.',
    lv: { b: 'Goal 4 feet wide. Slow rolls. Bare hands are fine.', i: 'Goal 6 feet wide. Roll to either side.', a: 'Goal 10 feet wide, faster rolls. After the stop, throw it back and hit the roller\'s glove.' },
    cue: 'Beat the ball to the spot.', miss: 'Feet stay still and the arm reaches.', fix: 'Make the goal one step wider. Now a reach cannot get there.',
    safe: 'Soft balls. The roller keeps it on the ground.', why: 'The goal tells the kid right away if it worked. You do not have to.',
    dg: { f: 'open', p: [['R', 60, 105], ['G', 236, 105]], k: [[268, 60], [268, 150]], b: [[74, 102, 220, 72], [74, 108, 220, 138]], m: [[236, 90, 236, 68], [236, 120, 236, 142]] } },

  { id: 'lv-clean-the-yard', name: 'Clean the Yard', cat: 'fielding', band: [0, 2], min: 6, n: 6, how: 'G2', slot: 'variable',
    goal: 'Bend, grab, go. Again and again.',
    eq: '15 or more soft balls and 6 cones', setup: 'A row of cones splits the grass into two yards. Spread the balls out, half in each yard.',
    run: ['On "Go!" everyone picks up one ball and rolls it into the other yard.', 'Keep going, one ball at a time.', 'Yell "Freeze!" after 60 seconds and count.'],
    win: 'Fewest balls in your yard wins. Play best of five.',
    lv: { b: 'Pick up balls that have stopped.', i: 'Stop a ball that is still rolling, then send it back.', a: 'Stop a rolling ball, then roll it between two cones.' },
    cue: 'Bend down, find a new one.', miss: 'Kids throw it instead of rolling it.', fix: 'A thrown ball comes back to your yard.',
    safe: 'Soft balls. Roll only.', why: 'No turns and no lines. A shy kid gets as many balls as a loud one.',
    dg: { f: 'open', k: [[160, 34], [160, 70], [160, 106], [160, 142], [160, 178]], p: [['A', 50, 60], ['A', 84, 120], ['A', 44, 164], ['B', 270, 60], ['B', 236, 120], ['B', 276, 164]], b: [[98, 118, 210, 84], [222, 124, 112, 158], [64, 60, 206, 48]] } },

  { id: 'lv-toss-clap-catch', name: 'Toss, Clap, Catch', cat: 'fielding', band: [0, 1], min: 5, n: 1, how: 'A', slot: 'acquisition',
    goal: 'Watch the ball all the way into two hands.',
    eq: 'A soft ball, beanbag or rolled-up sock for every kid', setup: 'Spread out. Everyone needs room to spin with arms out.',
    run: ['Toss it up and catch it with two hands.', 'Now clap once before you catch it.', 'Find a partner {near-} away and toss it back and forth.'],
    win: 'How many catches in a row? Beat your own number.',
    lv: { b: 'Let it bounce once, then catch it. A beanbag is easiest.', i: 'Catch it before it hits the ground.', a: 'Clap twice before the catch, or catch it in your glove.' },
    cue: 'Watch it land in your hands.', miss: 'Eyes shut or head turned away.', fix: 'Trade the ball for a beanbag or a rolled sock until they stop flinching.',
    safe: SOFT, why: 'A kid who trusts the ball will go after it. This is how the trust starts.',
    dg: { f: 'open', p: [['', 70, 130], ['', 160, 130], ['', 250, 130], ['', 115, 180], ['', 205, 180]], b: [[62, 116, 78, 116, 46], [152, 116, 168, 116, 46], [242, 116, 258, 116, 46]] } },

  { id: 'lv-ground-ball-triangle', name: 'Ground Ball Triangle', cat: 'fielding', band: [2, 6], min: 10, n: 3, how: 'T3', slot: 'variable',
    goal: 'Field it and make the throw, every single time.',
    eq: '3 {balls} and one base for every three players', setup: 'Threes: a roller, a fielder and a first baseman. Roll from {roll}. The base is {throw} from the fielder.',
    run: ['The roller sends a ground ball.', 'The fielder gets it and throws to the base.', 'The base sends the ball back to the roller. After 6 balls, everyone moves up one job.'],
    win: 'A clean pickup and a catch on the base is an out. How many outs in a row can your three get?',
    lv: { b: 'Roll it slowly, right at them, from {roll-}. A bounce to the base is fine.', i: 'Mix it up: right at them, one step left, one step right.', a: 'Make them run three steps for it. The roller counts to four out loud and the throw has to beat it.' },
    cue: 'Field it, find the glove, throw.', miss: 'Throwing before they really have the ball.', fix: 'The first baseman holds up one or two fingers. The fielder says the number before the throw.',
    safe: 'All the triangles throw the same direction, 15 feet apart.', why: 'In a line of ten, a kid gets one ground ball every few minutes. In a three, it is every few seconds.',
    dg: { f: 'open', p: [['R', 60, 168], ['F', 120, 52], ['1B', 268, 104]], b: [[66, 156, 114, 68], [136, 56, 252, 98], [256, 114, 78, 168, -14]] },
    up: { eq: '6 {balls}, a fungo bat and bases', setup: 'Infielders at third, short and second, a first baseman, and a hitter at home. Two or three deep at each spot.',
      run: ['Hit a ground ball at game speed. Call nothing.', 'The fielder throws across. The next hitter is already swinging.', 'Rotate spots after 10 balls each.'],
      win: 'Outs in 10 balls. Put the number on the fence and beat it next week.',
      lv: { b: 'Routine two-hoppers. Fielders play in, so the throw is short.', i: 'Full depth, any direction. Fielders read it off the bat.', a: 'Start a watch at contact and stop it at the catch. Beat your own team\'s average time from home to first.' },
      cue: 'Win the first step.', miss: 'Good hands, slow feet. The runner would be safe.', fix: 'Time it and say the number. The clock argues better than you do.',
      safe: 'One ball at a time to each side of the infield. A screen in front of the first baseman if two groups go at once.',
      dg: { f: 'inf', c: [[160, 168]], p: [['3B', 84, 92], ['SS', 116, 58], ['2B', 206, 58], ['1B', 246, 94]], b: [[154, 154, 122, 74], [130, 60, 232, 90]] } } },

  { id: 'lv-left-right-come-get-it', name: 'Left, Right, Come Get It', cat: 'fielding', band: [2, 6], min: 8, n: 3, how: 'T3', slot: 'variable',
    goal: 'Get a quick first step to a ball that is not hit at you.',
    eq: '6 {balls}, 3 cones and a bucket for every three players', setup: 'Three cones around the fielder: four steps left, four steps right, four steps in. Roll from {roll}.',
    run: ['The roller sends the ball toward one of the cones.', 'The fielder gets there first and drops the ball in the bucket catcher\'s glove.', 'Six balls, then trade jobs.'],
    win: 'One point for every ball that never passes a cone.',
    lv: { b: 'Point to the cone first, then roll it.', i: 'No pointing. The fielder has to read it.', a: 'Roll the second ball to a different cone as soon as the first one is picked up.' },
    cue: 'Go now. Slow down when you get there.', miss: 'Flat feet, then a dive or a stab.', fix: 'Have them take one small hop as the ball leaves the roller\'s hand. It wakes up the feet.',
    safe: 'Check the ground for holes and loose bats before you start.', why: 'Most ground balls in a game are not hit right at anybody.',
    dg: { f: 'open', p: [['F', 160, 72]], c: [[160, 180]], k: [[70, 72], [250, 72], [160, 116]], b: [[150, 168, 82, 88], [170, 168, 238, 88]], m: [[146, 70, 88, 70], [174, 70, 232, 70], [160, 86, 160, 102]] },
    up: { setup: 'One middle infielder at a time at game depth. Hitter {roll} away with a fungo. A target at first base.',
      run: ['Hit it to the glove side, the backhand side, or slow in front.', 'Field it and finish with a throw to first.', 'Four balls, then the next infielder is on.'],
      lv: { b: 'Hit five in a row to the same side, so they can feel the angle.', i: 'Mixed sides. Read it off the bat.', a: 'Start two steps deeper. After the catch, call a base out loud. That is where the throw goes.' },
      cue: 'Take the angle that gets you an out.', miss: 'Drifting to the ball and fielding it moving away from first.', fix: 'Ask where they would have caught it with a better first step. Let them answer, then hit the same ball again.',
      dg: { f: 'inf', c: [[160, 168]], p: [['SS', 122, 60], ['1B', 246, 94]], k: [[84, 76], [150, 46], [130, 96]], b: [[154, 154, 92, 84], [166, 154, 134, 104]], m: [[110, 64, 94, 72], [132, 54, 144, 48], [124, 74, 128, 86]] } } },

  { id: 'lv-short-hop-partners', name: 'Short Hop Partners', cat: 'fielding', band: [3, 6], min: 6, n: 2, how: 'P', slot: 'acquisition',
    goal: 'Pick a tough hop without turning your head.',
    eq: 'One tennis ball and one {ball} for every pair', setup: 'Pairs, {near-} apart, gloves on.',
    run: ['Bounce the ball so it lands just in front of your partner\'s glove.', 'Pick it, show it, bounce one back.', 'Ten straight on, ten to the glove side, ten to the backhand.'],
    win: 'First pair to 10 clean picks in a row.',
    lv: { b: 'Tennis ball, on both knees, straight on.', i: 'Game ball, standing up. Your partner tells you the side.', a: 'No telling. Any side, harder and shorter hops.' },
    cue: 'Meet it out front.', miss: 'Pulling the glove back or looking away.', fix: 'Go back to the tennis ball until the eyes stay open. No shame in it.',
    safe: 'Bounce it at the glove, never at the body.', why: 'Bad hops cause fear. A few safe ones every week take the fear out.',
    dg: pairs({ b: ROWS.map(function (y) { return [76, y - 6, 212, y + 12]; }).concat(ROWS.map(function (y) { return [212, y + 12, 236, y + 2]; })) }),
    up: { lv: { b: 'Tennis ball, on both knees, straight on.', i: 'Game ball, standing. Your partner tells you the side.', a: 'One foot on a base. Pick the hop, hold the base, then get rid of it like there is a second out to get.' } } },

  { id: 'lv-charge-it', name: 'Charge It', cat: 'fielding', band: [3, 6], min: 8, n: 3, how: 'T3', slot: 'variable',
    goal: 'Go get the slow roller instead of waiting for it.',
    eq: '5 {balls}, one cone and one base for every three players', setup: 'A fielder at infield depth, a roller in front, a first baseman {throw} away. Put a cone halfway between roller and fielder.',
    run: ['Roll a slow one that will die in the grass.', 'The fielder has to pick it up before it reaches the cone, then throw to the base.', 'Five balls, then trade jobs.'],
    win: 'An out only counts if you beat the ball to the cone.',
    lv: { b: 'The ball sits still. Run in, two hands, throw.', i: 'Slow roll, two hands, throw from where you picked it up.', a: 'A runner leaves home when the ball does. Beat the runner.' },
    cue: 'Go get it. It is not coming to you.', miss: 'Running hard, then waiting at the end for one more hop.', fix: 'Move the cone closer to the roller.',
    safe: 'Runners wear helmets and stay on the outside of the baseline.', why: 'The slow one is an easy out or an easy hit. The only difference is who went and got it.',
    dg: { f: 'inf', c: [[160, 164]], p: [['3B', 84, 92], ['1B', 246, 94]], k: [[122, 122]], b: [[150, 154, 118, 134]], m: [[94, 100, 112, 124]], n: [[126, 108, 'pick it up here']] },
    up: { lv: { b: 'The ball sits still. Run through it, two hands, throw.', i: 'Rolled or tapped off a bat. Two hands if it is moving.', a: 'Live bunts and choppers with a runner. Bare hand only if the ball has stopped or nearly stopped.' } } },

  { id: 'lv-beat-the-runner', name: 'Beat the Runner', cat: 'fielding', band: [2, 6], min: 10, n: 6, how: 'X12', slot: 'variable',
    goal: 'Feel how fast a real out has to be.',
    eq: 'Bases, helmets and a bucket of {balls}', setup: 'Four or five fielders in the infield. Runners at home with helmets on. The coach stands beside home.',
    run: ['The coach {rolls} a ground ball and the runner goes at the same time.', 'Get the out at first. The runner runs all the way through the base.', 'Every runner goes twice, then switch sides.'],
    win: 'Out is a point for the defense. Safe is a point for the runners.',
    lv: { b: 'Runners start two steps behind home, and the ball goes right at a fielder.', i: 'Runners start at home. Any fielder can get the ball.', a: 'Send the ball between two fielders. They have to sort it out and still get the out.' },
    cue: 'Quick feet, good throw.', miss: 'Fielders watch the runner.', fix: 'The first baseman yells "Here!" every time. Listen for the voice.',
    safe: 'Helmets on runners. Use a double base at first if you have one, with the runner on the outside half.', why: 'Kids speed up on their own once a real runner is coming.',
    dg: { f: 'inf', c: [[124, 176]], r: [[182, 196]], p: [['3B', 84, 92], ['SS', 116, 58], ['2B', 206, 58], ['1B', 246, 94]], b: [[122, 162, 118, 76], [130, 60, 232, 90]], m: [[194, 188, 258, 126]] },
    up: { win: 'First side to 7. Losers rake.', lv: { b: 'Routine ground balls at full depth.', i: 'Any ground ball, including the slow one.', a: 'Mix in a bunt. Hitters may call it, and corners have to be ready.' }, cue: 'Know the runner before the pitch.' } },

  { id: 'lv-first-step-back', name: 'First Step Back', cat: 'fielding', band: [2, 6], min: 8, n: 2, how: 'F6', slot: 'variable',
    goal: 'Turn and run to a ball over your head.',
    eq: 'Tennis balls, 6 {balls} and a bucket', setup: 'One player at a time faces the coach, {near-} away. Open grass behind them. Two or three more spread out deep to bring balls back.',
    run: ['Point left or right. The player turns and runs that way.', 'Throw it over that shoulder.', 'Catch it, bring it in, and the next one is already going.'],
    win: 'Three catches in a row and your group picks the next game.',
    lv: { b: 'Tennis ball, tossed short and high. Two bare hands.', i: 'A {ball} over the shoulder you pointed to.', a: 'No pointing. Read it and go.' },
    cue: 'Run first, then reach.', miss: 'Backing up with both feet, chest to the ball.', fix: 'Start them sideways for a few, so the first step is already a run.',
    safe: 'One ball in the air at a time. Backing up is how kids fall, so stop it when you see it.', why: 'The ball over the head is the one that scares them, so give them easy ones first.',
    dg: { f: 'open', c: [[160, 182]], p: [['F', 160, 134], ['', 66, 34], ['', 254, 34]], b: [[170, 170, 222, 66, 34]], m: [[172, 126, 214, 78]] },
    up: { setup: 'Outfielders two or three deep in left, center and right. A hitter with a fungo about {relay} away.', run: ['Hit a fly ball to one spot. Call nothing.', 'Catch it, then hit a cutoff player with the throw.', 'Next spot is already up. Keep it moving.'],
      lv: { b: 'Fly balls a few steps back, always the same shoulder.', i: 'Any shoulder, and some that make them come in.', a: 'Straight over the head, and into the gap with a second outfielder calling for it.' }, miss: 'Drifting under it and catching it on the move.', fix: 'Ask them to beat the ball to the spot and wait there.',
      safe: 'Hitters take turns. Call the fielder\'s name before you hit.',
      dg: { f: 'dia', c: [[136, 188]], p: [['LF', 78, 62], ['CF', 160, 38], ['RF', 242, 62], ['CO', 160, 92]], b: [[142, 176, 174, 20, 20]], m: [[164, 26, 170, 14]] } } },

  { id: 'lv-mine', name: 'Mine!', cat: 'fielding', band: [2, 6], min: 8, n: 3, how: 'F8', slot: 'variable',
    goal: 'One loud call, one catch, nobody hurt.',
    eq: 'Tennis balls or {balls}', setup: 'Two players stand {near} apart. The coach stands in front, between them.',
    run: ['Toss a fly ball between them.', 'One yells "Mine! Mine!" and catches it.', 'The other yells "Take it!" and runs behind to back up. Next pair.'],
    win: 'A catch with no call is worth zero.',
    lv: { b: 'Tennis balls. The coach says a name before the toss.', i: 'No names. The two of them decide.', a: 'Add a third player running in from behind. Whoever is coming in gets the ball.' },
    cue: 'Loud and early.', miss: 'They both stop and look at each other.', fix: 'Make a rule: the one coming in takes it from the one going back.',
    safe: 'Collisions are the danger here. If two call it, everybody stops.', why: 'The ball that drops between two kids is never about catching. It is about talking.',
    dg: { f: 'open', c: [[160, 182]], p: [['A', 90, 76], ['B', 230, 76]], b: [[160, 168, 160, 62, 28]], m: [[104, 72, 142, 62], [228, 62, 176, 34]] },
    up: { setup: 'Shortstop, second baseman and center fielder at their real spots. A hitter with a fungo.', run: ['Hit it into the space between all three.', 'One call, one catch. The other two go to a base or back it up.', 'Four balls, then the next three.'],
      lv: { b: 'High and close to the outfielder, so the call is easy.', i: 'Right in the middle. The center fielder can call off anyone.', a: 'Add teammates yelling from the dugout and a runner tagging at third.' }, cue: 'Say it twice, say it loud.', miss: 'A late call while both are at full speed.', fix: 'The call has to come before the ball reaches the top.',
      dg: { f: 'dia', c: [[136, 188]], p: [['SS', 132, 108], ['2B', 188, 108], ['CF', 160, 34]], b: [[142, 176, 160, 78, 26]], m: [[138, 98, 152, 84], [182, 98, 168, 84], [160, 48, 160, 66]] } } },

  { id: 'lv-feed-and-turn', name: 'Feed and Turn', cat: 'fielding', band: [3, 6], min: 8, n: 4, how: 'T4', slot: 'variable',
    goal: 'Give your partner a ball they can handle at second base.',
    eq: '5 {balls} and one base for every four players', setup: 'A base with a middle infielder on each side of it. A roller {roll-} in front. A fourth player is first base, {throw} away.',
    run: ['Roll it to one infielder.', 'They feed the ball to the partner crossing the base.', 'Touch the base, then throw to first. Five balls, then rotate.'],
    win: 'Two outs is one double play. How many can your four turn in five tries?',
    lv: { b: 'No throw to first. Just feed it and touch the base.', i: 'Feed it, touch the base, throw to first.', a: 'The roller picks the side and does not tell. Quick feed from wherever you caught it.' },
    cue: 'Chest high, right over the base.', miss: 'The partner cannot see the ball coming.', fix: 'Take the ball out and show it before you let it go.',
    safe: 'No runner sliding into second in this drill.', why: 'Young teams lose the first out by rushing the second. Get one, then think about two.',
    dg: { f: 'inf', c: [[160, 150]], p: [['SS', 106, 56], ['2B', 214, 56], ['1B', 246, 98]], b: [[152, 138, 112, 72], [120, 50, 150, 36], [172, 40, 234, 84]], m: [[204, 48, 176, 36]] },
    up: { lv: { b: 'Rolled ball, both infielders know the side. Feed, touch, throw.', i: 'Fungo at game speed. Start from real double play depth.', a: 'Turn it on a clock. The ball reaches first before your team\'s average runner would.' }, miss: 'A fast feed that pulls the partner off the base.', fix: 'Slow the feed down one notch and count the outs again. It usually goes up.',
      safe: 'If you add a runner, have them peel off before the base. No contact.' } },

  { id: 'lv-stretch-and-scoop', name: 'Stretch and Scoop', cat: 'fielding', band: [2, 6], min: 8, n: 3, how: 'T3', slot: 'acquisition',
    goal: 'Save bad throws at first base.',
    eq: '6 {balls} and a base for every three players', setup: 'A first baseman and two throwers, {throw} away.',
    run: ['Start off the base. Run to it when a thrower picks up a ball.', 'Catch it with a foot on the edge of the base.', 'Throwers take turns. Eight throws, then rotate.'],
    win: 'One point for a catch on the base. One point for leaving the base to stop a wild one.',
    lv: { b: 'Easy throws from {throw-}, chest high.', i: 'Throwers aim high, low, left and right.', a: 'Mix in bounces and wild ones. Decide: stretch, or come off and get it.' },
    cue: 'Catch first, base second.', miss: 'Stretching out before the ball is thrown.', fix: 'Stand tall until the ball is in the air. Then go to it.',
    safe: 'Foot on the edge of the base, never across the top, so a runner cannot step on it.', why: 'A first baseman who saves two bad throws makes the whole infield brave.',
    dg: { f: 'open', p: [['T', 60, 60], ['T', 60, 150], ['1B', 242, 104]], b: [[76, 62, 226, 98], [76, 148, 226, 112]], m: [[270, 60, 252, 90]], k: [[272, 112]], n: [[272, 136, 'base']] },
    up: { lv: { b: 'Throws from {throw-}, chest high, then low.', i: 'Throwers miss on purpose, all four sides.', a: 'Short hops off a full-speed throw, then come off the base for a swipe tag up the line.' } } },

  { id: 'lv-block-or-charge', name: 'Block It or Charge It', cat: 'fielding', band: [3, 6], min: 8, n: 2, how: 'F6', slot: 'variable',
    goal: 'Know when an outfielder keeps the ball in front, and when to go for the out.',
    eq: '6 {balls}, 2 cones and a cutoff player', setup: 'Outfielders in two short lines. The coach is {roll+} away. A cutoff player stands beside the coach.',
    run: ['Call "Nobody on!" or "Tying run!" and send a ground ball.', 'Nobody on: get in front and keep it in front. Tying run: run through it.', 'Hit the cutoff player with the throw.'],
    win: 'One point for the right choice, one for a good throw.',
    lv: { b: 'Only "Nobody on." Drop to a knee behind the ball and keep it in front.', i: 'Call it before you roll.', a: 'Call it after the ball is on its way.' },
    cue: 'Nothing gets past you.', miss: 'Running up fast and letting it skip under the glove.', fix: 'Slow down the last three steps.',
    safe: 'Two lines, one ball at a time.', why: 'In the infield a miss is a single. In the outfield it is a home run.',
    dg: { f: 'dia', c: [[160, 116]], p: [['LF', 104, 44], ['RF', 216, 44], ['CO', 192, 116]], b: [[154, 104, 110, 58], [112, 56, 180, 108, -8]], m: [[104, 30, 106, 56]] },
    up: { lv: { b: 'Hard ground balls straight on. Get in front, nothing by you.', i: 'Call the situation before you hit it.', a: 'Live runner on second. Read the runner and choose: home, cutoff or second base.' } } },

  { id: 'lv-catch-and-tag', name: 'Catch and Tag', cat: 'fielding', band: [2, 6], min: 6, n: 3, how: 'T3', slot: 'acquisition',
    goal: 'Put the glove down where the runner has to go.',
    eq: 'One {ball} and one base for every three players', setup: 'A tagger beside the base, a thrower {throw} away, a runner 15 feet from the base.',
    run: ['Throw to the base.', 'Catch it and put the glove down at the front edge of the base.', 'Show the ball to the umpire. Five throws, then rotate.'],
    win: 'Ball held up after the tag is an out. A dropped ball is safe.',
    lv: { b: 'No runner. Catch, glove down, show it.', i: 'The runner walks in and touches the base with a toe.', a: 'Throws come in short or wide, and the runner jogs in from either side.' },
    cue: 'Glove down, ball in, show it.', miss: 'Chasing the runner with the glove.', fix: 'Leave the glove at the front edge. The runner will come to it.',
    safe: 'The runner jogs and stops at the base. No sliding here. Give the runner a path until you have the ball.', why: 'Good throws get wasted by late tags. This one is quick to learn.',
    dg: { f: 'open', p: [['T', 44, 60], ['TG', 226, 88]], r: [[290, 168]], b: [[58, 64, 210, 86]], m: [[280, 158, 246, 118]], k: [[236, 116]], n: [[196, 128, 'base']] },
    up: { lv: { b: 'No runner. Catch, tag, show it. Fast.', i: 'Runner comes at a jog. Tagger starts away from the base and has to get there.', a: 'Throws from the catcher at full distance, some in the dirt. Runner picks a side.' } } },

  /* ══ THROWING: games and targets only ════════════════════════════ */
  { id: 'lv-knock-it-down', name: 'Knock It Down', cat: 'throwing', band: [0, 3], min: 8, n: 4, how: 'G2', slot: 'variable',
    goal: 'Throw at something fun to hit.',
    eq: '6 empty plastic bottles or cones, 2 buckets to stand them on, one soft ball each', setup: 'Stand the bottles up in a row. Both teams line up {throw} away, shoulder to shoulder.',
    run: ['On "Throw!" everyone throws.', 'On "Get \'em!" everyone runs to grab a ball and set the bottles back up.', 'Back to the line and go again.'],
    win: 'Count bottles down in five rounds. Then beat it as one big team.',
    lv: { b: 'Move up to {throw-}. Any bottle counts.', i: 'Throw from {throw}. Any bottle counts.', a: 'Back up to {throw+}. Point to your bottle before you throw.' },
    cue: 'Look at the one you want.', miss: 'Throwing hard at nothing.', fix: 'Move them closer until they hit one every few throws.',
    safe: 'Nobody crosses the line until you say "Get \'em!" ' + SOFT, why: 'A falling bottle is better feedback than anything a coach can say.',
    dg: { f: 'open', p: [['', 50, 40], ['', 50, 76], ['', 50, 112], ['', 50, 148], ['', 50, 184]], u: [[260, 50], [260, 86], [260, 122], [260, 158]], b: [[66, 42, 244, 52], [66, 112, 244, 118], [66, 182, 244, 160]] } },

  { id: 'lv-fill-the-bucket', name: 'Fill the Bucket', cat: 'throwing', band: [0, 2], min: 8, n: 3, how: 'T3', slot: 'acquisition',
    goal: 'Lots of throws at a big target.',
    eq: 'A bucket or laundry basket and 3 soft balls for every three kids', setup: 'Tip the bucket on its side so it faces the kids. Throw from {throw-}.',
    run: ['Everyone in the group throws once.', 'Run and get the misses.', 'Balls in the bucket stay there. Empty it when it is full.'],
    win: 'First group with 10 in the bucket.',
    lv: { b: 'Stand close. Rolling it in counts.', i: 'It can bounce, but it has to go in.', a: 'Take two giant steps back. No bounces.' },
    cue: 'Throw it in the door.', miss: 'All three throw at the same time and nobody sees whose went in.', fix: 'Let them throw in order and cheer each one.',
    safe: SOFT + ' Everyone throws, then everyone runs.', why: 'It is hard to throw at a tiny glove that might drop it. A bucket never does.',
    dg: { f: 'open', p: [['', 60, 60], ['', 60, 105], ['', 60, 150]], u: [[256, 105]], b: [[76, 62, 238, 98], [76, 105, 238, 105], [76, 148, 238, 112]] } },

  { id: 'lv-catch-to-21', name: 'Catch to 21', cat: 'throwing', band: [2, 6], min: 8, n: 2, how: 'P', slot: 'warmup',
    goal: 'Make every warm-up throw mean something.',
    eq: 'One {ball} for every pair', setup: 'Pairs, {throw} apart, all in two long lines.',
    run: ['Play catch.', 'The catcher scores the throw: 2 if it is chest high, 1 if you can reach it, 0 if you have to chase it.', 'First pair to 21 wins. New partners, go again.'],
    win: 'Both partners add to one score, so you want each other to be good.',
    lv: { b: 'Move in to {throw-} and use a soft ball. Any catch is worth 1.', i: 'Score it 2, 1 or 0.', a: 'The catcher shows a glove to one side. Only that spot is worth 2, and a drop takes 2 away.' },
    cue: 'Hit the glove.', miss: 'The catcher stands still and reaches.', fix: 'You only get the points if your feet moved to the ball.',
    safe: 'Everyone throws the same direction, 10 feet between pairs. Nobody walks between the lines.', why: 'Plain catch gets sleepy after two minutes. A score keeps them awake.',
    dg: pairs({ b: ROWS.map(function (y) { return [76, y - 4, 234, y - 4]; }) }) },

  { id: 'lv-around-the-square', name: 'Around the Square', cat: 'throwing', band: [2, 6], min: 8, n: 4, how: 'X8', slot: 'variable',
    goal: 'Catch, find the next glove, throw.',
    eq: '4 bases or cones and 2 {balls}', setup: 'A square, {throw} on each side. One or two players at every corner.',
    run: ['Throw the ball around the square.', 'After you throw, run to the corner you threw to.', 'Yell "Switch!" and it goes the other way.'],
    win: 'How many corners in 60 seconds without a drop?',
    lv: { b: 'Make the square smaller, {throw-} a side. Nobody runs.', i: 'Throw it and follow your throw.', a: 'The coach yells a corner while the ball is in the air. That is where it goes next.' },
    cue: 'Find the next glove early.', miss: 'Turning and throwing without looking.', fix: 'The next corner yells "Here!" and shows a glove. No voice, no throw.',
    safe: 'After you throw, run around the outside of the square, not through it.', why: 'It is four throws in a row with a decision in each one.',
    dg: { f: 'open', p: [['', 80, 40], ['', 240, 40], ['', 240, 170], ['', 80, 170]], b: [[96, 40, 224, 40], [240, 56, 240, 154], [224, 170, 96, 170], [80, 154, 80, 56]], m: [[92, 24, 224, 24]] },
    up: { setup: 'Players at all four bases, two deep.', lv: { b: 'Around the horn, one ball, no running.', i: 'Add a tag at every base before the throw.', a: 'Two balls at once, opposite corners. Slow is smooth.' }, win: 'Clock three clean trips. Beat your own best.' } },

  { id: 'lv-relay-lines', name: 'Relay Lines', cat: 'throwing', band: [2, 6], min: 8, n: 6, how: 'G2', slot: 'variable',
    goal: 'Move the ball a long way, fast, with good throws.',
    eq: 'One {ball} for each line', setup: 'Teams of three or four in a line, {throw} between players.',
    run: ['On "Go!" the ball goes down the line and back.', 'Everyone has to catch it and throw it. A drop is fine, just pick it up and keep going.', 'Rotate spots after every race.'],
    win: 'First ball back wins. Best of five.',
    lv: { b: 'A shorter line, {throw-} between players.', i: 'Down and back once.', a: 'Down and back twice, and the end player starts with the ball on the ground.' },
    cue: 'Hands up, big target.', miss: 'The middle player catches it facing the wrong way.', fix: 'Have the middle stand sideways, so the next player is already in view.',
    safe: 'Lines at least 15 feet apart.', why: 'It is a cutoff throw with a race wrapped around it.',
    dg: { f: 'open', p: [['', 40, 70], ['', 120, 70], ['', 200, 70], ['', 280, 70], ['', 40, 150], ['', 120, 150], ['', 200, 150], ['', 280, 150]], b: [[54, 64, 106, 64], [134, 64, 186, 64], [214, 64, 266, 64], [54, 144, 106, 144], [134, 144, 186, 144], [214, 144, 266, 144]] },
    up: { setup: 'Two lines from the fence to home: an outfielder, a cutoff and a catcher. About {relay} end to end.', run: ['The ball starts at the fence. On "Go!" run and get it.', 'Hit the cutoff. The cutoff turns and throws home.', 'Everyone moves up one spot.'],
      lv: { b: 'The ball starts still, and the cutoff stands on a cone.', i: 'No cone. The cutoff finds the line alone.', a: 'Roll the ball to the fence and send a runner from second.' }, win: 'Both lines race the same runner or the same clock.',
      dg: { f: 'dia', p: [['LF', 82, 40], ['CO', 118, 112], ['RF', 238, 40], ['CO', 202, 112], ['C', 160, 180]], b: [[86, 54, 112, 98], [124, 124, 150, 168], [234, 54, 208, 98], [196, 124, 170, 168]] } } },

  { id: 'lv-thirty-second-catch', name: 'Thirty-Second Catch', cat: 'throwing', band: [3, 6], min: 5, n: 2, how: 'P', slot: 'variable',
    goal: 'Get rid of the ball quickly and still hit the glove.',
    eq: 'One {ball} for every pair and a watch', setup: 'Pairs, {throw-} apart.',
    run: ['Count catches for 30 seconds.', 'Rest 30 seconds and tell your partner one thing that would help.', 'Go three rounds.'],
    win: 'Beat your own pair\'s number. A drop takes one away.',
    lv: { b: 'No clock. Count catches in a row.', i: 'Thirty seconds, count them all.', a: 'A drop sends you back to zero.' },
    cue: 'Quick, not wild.', miss: 'Rushing until the throws go everywhere.', fix: 'Slow the first five down. The count usually ends up higher.',
    safe: 'This is about quick, not hard. Keep the short distance.', why: 'They work out for themselves that a good throw is the fast way.',
    dg: pairs({ b: ROWS.map(function (y) { return [76, y - 7, 234, y - 7]; }).concat(ROWS.map(function (y) { return [234, y + 7, 76, y + 7]; })) }) },

  { id: 'lv-pick-a-color', name: 'Pick a Color', cat: 'throwing', band: [1, 6], min: 8, n: 3, how: 'F6', slot: 'variable',
    goal: 'Pick it up, look, then decide where it goes.',
    eq: '6 {balls} and 3 targets in different colors, like cones, buckets or bases', setup: 'Three targets in a row, {throw} away. Balls on the ground in front of the first player.',
    run: ['Pick up a ball.', 'The coach yells a color.', 'Throw to that color. Next player is up as soon as the ball leaves.'],
    win: 'Right color is 1 point. Hitting it is 2.',
    lv: { b: 'Say the color before they pick it up.', i: 'Say the color as they pick it up.', a: 'Roll the ball to them, then change the color once: "Red! No, blue!"' },
    cue: 'See it, then throw it.', miss: 'Throwing at the first thing they see.', fix: 'Make them say the color back to you before they throw.',
    safe: 'Nobody stands behind the targets.', why: 'Games are full of good throws to the wrong base. This works on the choice.',
    dg: { f: 'open', p: [['', 56, 105], ['', 26, 140]], u: [[262, 44], [262, 105], [262, 166]], b: [[72, 100, 246, 48], [72, 105, 246, 105], [72, 110, 246, 162]], n: [[290, 48, 'red'], [292, 109, 'blue'], [292, 170, 'gold']] },
    up: { eq: '6 {balls} and bases', setup: 'Fielder at short or third. Teammates at first, second and home as the targets.', run: ['Roll or hit a ground ball.', 'Call the base while the fielder is picking it up.', 'Throw there. Next fielder.'],
      lv: { b: 'Call the base before the ball is hit.', i: 'Call it at the pickup.', a: 'Do not call it. Send a runner, and let the fielder see where the out is.' }, win: 'Right base is 1 point. A throw your teammate can tag from is 2.',
      dg: { f: 'inf', c: [[124, 176]], p: [['SS', 112, 60], ['2B', 170, 46], ['1B', 246, 94], ['C', 176, 178]], b: [[122, 162, 114, 78], [126, 56, 156, 48], [126, 64, 232, 92], [120, 72, 168, 166]] } } },

  { id: 'lv-throwing-golf', name: 'Throwing Golf', cat: 'throwing', band: [1, 5], min: 10, n: 2, how: 'T3', slot: 'small-sided',
    goal: 'Fewest throws to get around the course.',
    eq: '5 buckets or bases and one {ball} for every player', setup: 'Spread five targets around the outfield. Groups of two or three start at different holes.',
    run: ['Throw toward the target.', 'Walk to your ball and throw again from there.', 'Count throws until you hit it. Move to the next hole.'],
    win: 'Lowest total after five holes.',
    lv: { b: 'Rolling up and touching the target counts.', i: 'It has to hit the target.', a: 'It has to hit the target without rolling, and you call your spot before every throw.' },
    cue: 'Pick your landing spot.', miss: 'One giant heave every time.', fix: 'Make the holes shorter. A good hole takes two or three throws.',
    safe: 'Throw only when the group ahead has walked away.', why: 'It is target practice that kids ask to play again.',
    dg: { f: 'open', u: [[50, 50], [160, 34], [272, 60], [244, 168], [80, 164]], p: [['', 100, 104]], b: [[88, 98, 60, 62], [62, 44, 146, 32, -8], [176, 34, 258, 54, -8], [270, 78, 250, 150], [228, 172, 98, 168, 8]] } }
  ];
  /* ── Join the one library ──────────────────────────────────────── */
  var B = DrillKit.BANDS;
  L.forEach(function (d) {
    d.category = d.cat; d.ageMin = B[d.band[0]].lo; d.ageMax = B[d.band[1]].hi; d.sport = d.sport || 'both';
    d.skillLevels = ['first-year', 'developing', 'experienced']; d.duration = d.min; d.minPlayers = d.n; d.equipment = d.eq;
    d.practiceSlot = d.slot; d.principle = d.pr || 'coach-application';
    if (d.up && d.up.eq) d.up.equipment = d.up.eq;
    if (d.tiny && d.tiny.eq) d.tiny.equipment = d.tiny.eq;
    d.execution = d.run.join(' '); d.regression = d.lv.b; d.progressions = d.lv.a; d.watchFor = d.miss + ' ' + d.fix;
    DRILLS.push(d); DRILL_INDEX[d.id] = d;
    if (window.Crew) Crew.HOW[d.id] = d.how;
  });
  CAT_LABELS.catching = 'Catching'; CAT_LABELS.team = 'Team play';
})();
