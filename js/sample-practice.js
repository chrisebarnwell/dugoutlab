/* DugoutLab: the real 60-minute practice from /practice-example, as a plan you can run.
   Practice in a Pinch opens it with practice.html?p=tonight. The home page shows the same plan.
   These five activities are added to the lookup only (DRILL_INDEX), never to DRILLS, so the
   generator keeps picking from the same library as before. Text comes from /practice-example and /games. */
(function () {
  var D = [
    { id: 'rp-dodgeball', name: 'Dodgeball Warmup', slotLabel: 'Warmup', category: 'warmup', duration: 10, minPlayers: 6, equipment: '4 to 6 soft balls, cones',
      setup: 'Soft balls, cones for a center line, two teams. Standard rules. Hits below the shoulders only.',
      execution: 'Get hit and you sit. Catch one and the thrower sits. Play until one team is out, then reset and go again. Get them sweating before you start coaching.',
      cue: '"Move your feet, find a ball."',
      why: 'In our experience, the kids who show up tight and quiet have a harder time focusing later. Dodgeball loosens them up.',
      watchFor: 'Kids who are out early standing around. Reset fast.',
      progressions: 'Add a ball every minute.', regression: 'Nobody sits: when you are hit, switch teams.' },
    { id: 'rp-backup-catch', name: 'Back-Up Catch', slotLabel: 'Throwing', category: 'throwing', duration: 10, minPlayers: 4, equipment: 'Balls, gloves, cones',
      setup: 'Pair up. Start 15 feet apart. Set a max-distance cone line for the age, so it stays catch and not a long-throw contest.',
      execution: 'Every clean exchange, take a step back. Miss it, stay. Drop it, step in. Last partners standing win. Repeat 2 or 3 times.',
      cue: '"Clean catch, then step back."',
      why: 'Every throw counts now, and they are competing.',
      watchFor: 'Throws getting wild because pairs are too far apart. Bring the cone line in.',
      progressions: 'Only a two-handed catch counts as clean.', regression: 'Start closer and use a softer ball.' },
    { id: 'rp-two-two-relay', name: '2-2 Relay Race', slotLabel: 'Relay throws', category: 'fielding', duration: 15, minPlayers: 6, equipment: 'Balls, gloves, a phone timer',
      setup: 'Split into pairs at home plate or the foul line. Coach rolls or hits a ball to the outfield.',
      execution: 'The first pair sprints out together. One goes to the ball, one stops as the cutoff. The cutoff lines up, arms up. The outfielder hits the cutoff, who listens for the call and relays it. Time them. Switch jobs each round.',
      cue: '"Hit the cutoff."',
      why: 'At 8 and 9 the ball tends to die in the outfield, and hitting a cutoff fixes a lot of that. Making it a race kept them locked in.',
      watchFor: 'The cutoff not lining up between the ball and the base.',
      progressions: 'Call the base late, so the cutoff has to listen.', regression: 'Start with the ball already on the grass.' },
    { id: 'rp-tennis-ball-fly', name: 'Tennis Ball Fly Game', slotLabel: 'Fielding', category: 'fielding', duration: 15, minPlayers: 6, equipment: 'Tennis balls, a tennis racket',
      setup: 'Two teams, no gloves. Coach hits tennis balls into the field with a racket.',
      execution: 'Every ball that drops is a run for the other team. One catch is three outs: inning over, teams flip. Fewest runs given up wins.',
      cue: '"Soft hands, two hands."',
      why: 'Bare hands give fast feedback: stiff hands and the ball pops out, soft two-handed catches stick. And one catch ends the inning, so every kid goes after the ball.',
      watchFor: 'Two kids going for the same ball. Have them call it.',
      progressions: 'Hit them higher, or side to side.', regression: 'Toss underhand instead of hitting.' },
    { id: 'rp-hat-tag', name: 'Hat Tag', slotLabel: 'Closer', category: 'warmup', duration: 10, minPlayers: 4, equipment: 'Hats, cones to mark the area',
      setup: 'Tuck hats into belts, like a flag. Mark a play area.',
      execution: 'Free-for-all. Grab other hats, protect yours. Last one with a hat wins. Two rounds.',
      cue: '"Protect yours, go get theirs."',
      why: 'We like closing on a laugh. The kids leave the field smiling, and that is the feeling we want them taking home.',
      watchFor: 'Pushing. Grab hats, not kids.',
      progressions: 'Shrink the area.', regression: 'Lose your hat, count to ten, and jump back in.' }
  ];
  D.forEach(function (d) { d.sport = 'both'; d.ageMin = 7; d.ageMax = 12; if (typeof DRILL_INDEX !== 'undefined') DRILL_INDEX[d.id] = d; });
  /* Who goes where, for the kids and helpers option (js/crew.js) */
  if (window.Crew) { var H = Crew.HOW; H['rp-dodgeball'] = 'G2'; H['rp-backup-catch'] = 'P'; H['rp-two-two-relay'] = 'L12'; H['rp-tennis-ball-fly'] = 'G2'; H['rp-hat-tag'] = 'A'; }
  window.DL_SAMPLE = {
    title: '60 minutes, ages 8-9',
    code: '60.b.a79~arr:10:rp-dodgeball~fix:10:rp-backup-catch~sta:15:rp-two-two-relay~ssg:15:rp-tennis-ball-fly~clo:10:rp-hat-tag',
    ids: D.map(function (d) { return d.id; })
  };
})();
