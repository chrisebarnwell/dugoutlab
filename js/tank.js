/* DugoutLab Tidal Tank training: the moves, the suggested fill for each tank, and the plug-in for the Athlete Plan.
   One switch ("I have Tidal Tanks") runs all of it. Off, nothing here shows anywhere in Train.

   Where a typed weight lives: localStorage dl_tank, on this phone. It is never put in the athlete profile,
   so it never reaches the account or the server. It is used for one thing: to work out a starting fill.

   What is research and what is ours:
   - Research: start with a load a child can do for 10 to 15 good reps, 1 or 2 sets, then add 5 to 10 percent (nsca2009).
     Children gained at least as much from 13 to 15 reps as from 6 to 8 heavier ones (faigenbaum1999).
   - Ours: every percent of body weight below. No study sets one for water tanks. The reps have the last word, not the percent.
   - There is no age cap and no pound cap. The only ceiling is what the maker says each tank holds. */
window.DL_TANK = (function () {
  'use strict';
  var R = window.DL_RULES, KEY = 'dl_tank';

  /* ---------- the three tanks ----------
     One fill each, so nobody drains a tank in the middle of a workout.
     cap: pounds the maker lists. Where its own pages disagree, the lower number.
     full: pounds of water that would fill the shape, only used to draw the water line. */
  var TANKS = {
    cyl: { id: 'cyl', name: 'Cylinder', job: 'Strength', use: 'Squat, hinge, press, carry', pct: [10, 15, 20, 25], check: 'tt-front-squat',
      sizes: { classic: { label: 'Classic, 30 in long', cap: 49, full: 54 }, slim: { label: 'Slim, 26 in long', cap: 25, full: 27 } } },
    big: { id: 'big', name: 'Big ball', job: 'Turns and hitting', use: 'Turn, stride, stop', pct: [6, 8, 10, 12], check: 'tt-standing-turn',
      sizes: { sphere: { label: 'Sphere, 16 in', cap: 55, full: 77 }, mini: { label: 'Sphere Mini, 12 in', cap: 30, full: 33 } } },
    small: { id: 'small', name: 'Small ball', job: 'Control at arm\'s length', use: 'Press out, hold, pass', pct: [3, 4, 5, 6], check: 'tt-press-out',
      sizes: { hydro: { label: 'Hydro Ball, 8 in', cap: 10, full: 10 } } }
  };
  var ORDER = ['cyl', 'big', 'small'];
  var LEVELS = ['Start', 'Build', 'Strong', 'Advanced'];
  var STAGES = ['fun', 'learn', 'train', 'compete'], AGES = { fun: '6 to 9', learn: '10 to 12', train: '13 to 15', compete: '16 and up' };
  var CATS = [['hit', 'Hitting'], ['turn', 'Turn'], ['legs', 'Legs'], ['hinge', 'Hinge'], ['upper', 'Push and pull'], ['carry', 'Carry'], ['brace', 'Brace'], ['move', 'Move and stop']];

  if (R) {
    R.SOURCES.faigenbaum1999 = 'Faigenbaum et al. (1999). The effects of different resistance training protocols on muscular strength and endurance development in children. Pediatrics. 43 children ages 5 to 12, 8 weeks: one set of 13 to 15 reps at a moderate load built strength at least as well as 6 to 8 heavier reps.';
    R.SOURCES.behm2015 = 'Behm et al. (2015). Effects of strength training using unstable surfaces across the lifespan: a systematic review and meta-analysis. Sports Med 45(11):1645-1669. No studies in children. In teens, little extra benefit over the same training on stable ground.';
    R.SOURCES.kobak2018 = 'Kobak et al. (2018). The effects of medicine ball training on bat swing velocity in prepubescent softball players. Int J Exerc Sci 11(4):75-83. 27 girls, 4 and 6 lb balls, 8 weeks: bat speed rose in both groups, with no clear extra gain from the ball work.';
    R.GEAR.forEach(function (g) { if (g.id === 'waterbag') g.label = 'Tidal Tanks (water-filled trainers)'; });
  }

  /* ---------- moves ----------
     id, name, tanks it works with (first owned one is used), type, youngest stage that sees it, dose, per side, cue,
     set up, do it, watch for and fix, easier, harder, options.
     Ages say where we introduce a move. They are ours, and "All ages" in the library shows everything.
     Nothing here leaves the hands: no throws, no slams, and nobody sits, kneels or leans on a tank. */
  var LIB = [];
  function M(id, name, tanks, cat, min, dose, each, cue, setup, act, watch, easier, harder, o) {
    var m = o || {}; m.id = 'tt-' + id; m.name = name; m.tanks = tanks.split(' '); m.cat = cat; m.min = min; m.dose = dose; m.each = each;
    m.cue = cue; m.how = [setup, act, watch]; m.easier = easier; m.harder = harder; m.tank = 1; LIB.push(m);
  }

  /* Hitting, ages 6 to 9: own the positions */
  M('stance-hold', 'Batting stance hold', 'big cyl', 'hit', 'fun', 'hold', 0, 'Quiet water.', 'Batting stance. Hug the tank to the chest.', 'Hold the stance until the water stops, then keep it still for the whole count.', 'Weight drifting to the toes. Fix: feel the whole foot on the ground.', 'Hold for 10 seconds.', 'Close the eyes for the last 5 seconds.');
  M('load-hold', 'Load and hold', 'big cyl', 'hit', 'fun', 'fast', 1, 'Sit into the back hip.', 'Batting stance. Hug the tank to the chest.', 'Shift into the back hip like the pitcher just started. Freeze for 2 seconds. Come back to the middle.', 'Swaying past the back foot. Fix: keep the back knee inside the back foot.', 'Load without the tank first.', 'Lift the front foot during the freeze.');
  M('stride-stick', 'Stride and stick', 'big cyl', 'hit', 'fun', 'fast', 1, 'Land it. Let the water settle.', 'Batting stance. Hug the tank to the chest.', 'Load, take your normal stride, land, and freeze until the water settles.', 'Chest falling toward the pitcher. Fix: head stays over the middle of the feet.', 'Shorten the stride.', 'Stride to a line and land on it every time.');
  M('hug-turn', 'Turn to the finish', 'big cyl', 'hit', 'fun', 'fast', 1, 'Belt buckle to the pitcher.', 'Feet where they land after your stride. Hug the tank to the chest.', 'Turn hard until the belt buckle faces the pitcher. Stop, and hold the finish for 2 seconds.', 'Arms swinging the tank around the body. Fix: glue it to the chest so the hips do the work.', 'Turn at half speed.', 'Turn on a partner\'s clap.');
  M('tank-tee', 'Tank turns, then tee swings', 'big cyl', 'hit', 'fun', '3 x 3, then 3 swings', 0, 'Same turn, now with the bat.', 'Tee and ball ready. Tank next to the box.', 'Do 3 turns to the finish with the tank. Set it down, pick up the bat, and hit 3 balls off the tee.', 'Rushing from tank to bat. Fix: take one full breath in between.', 'Dry swings in place of the tee.', 'Pick a target for each swing: pull side, middle, other way.');
  M('stride-turn', 'Stride, then turn', 'big cyl', 'hit', 'fun', 'fast', 1, 'Land first. Then turn.', 'Batting stance. Hug the tank to the chest.', 'Stride and land. Let the front foot finish landing, then turn to the finish and hold.', 'Turning before the foot is down. Fix: say "land, turn" out loud.', 'Pause a full second between the two.', 'Make it one smooth move with no pause.');
  /* Hitting, ages 10 to 12: timing and adjusting (the first and high-low start at 6) */
  M('walk-turn', 'Walk-through turn', 'big', 'hit', 'fun', 'fast', 1, 'Walk into it. Finish tall.', 'Stand one step behind your normal spot. Hug the ball to the chest.', 'Back foot steps behind the front foot, front foot strides, then turn to the finish and stick it.', 'Speeding up out of control. Fix: slow the walk, keep the turn fast.', 'Take the steps without the turn.', 'Go straight into a bat and tee after each set.');
  M('pause-turn', 'Wait, then turn', 'big cyl', 'hit', 'learn', 'fast', 1, 'Stay loaded. Then go.', 'Batting stance with a partner in front. Hug the tank to the chest.', 'Load and stride. Hold there until your partner says "now", then turn. The partner changes the wait every time.', 'Leaking forward while waiting. Fix: keep the tank over the back knee until the call.', 'Use the same wait every time.', 'The partner sometimes never says it. Hold for 3 seconds.');
  M('yes-no', 'Yes or no turn', 'big cyl', 'hit', 'learn', 'fast', 1, 'Every pitch is yes until it is no.', 'Batting stance with a partner in front. Hug the tank to the chest.', 'Start the load and stride. Partner calls "yes" or "no" as the foot lands. Yes: turn to the finish. No: stop and let the water settle.', 'Waiting to hear the call before moving. Fix: always start the stride.', 'The partner calls earlier.', 'Swap words for a ball held high (no) or at the belt (yes).');
  M('half-stop', 'Check-swing stop', 'big', 'hit', 'learn', 'fast', 1, 'Stop the water.', 'Feet where they land after your stride. Hug the ball to the chest.', 'Start the turn hard and stop halfway. Hold until the water settles.', 'Drifting past the stop. Fix: push the front foot into the ground.', 'Turn slower into the stop.', 'Stop, hold one second, then finish the turn.');
  M('high-low', 'High pitch, low pitch', 'big', 'hit', 'fun', 'fast', 1, 'Change the hips, not the hands.', 'Batting stance. Hug the ball to the chest.', 'Turn for a pitch at the letters. Next rep, bend at the hips a little more and turn for one at the knees.', 'Reaching down with the arms. Fix: tip from the hips and keep the back flat.', 'Do all the high ones first.', 'A partner calls the height as you stride.');
  M('in-out', 'Inside, middle, away', 'big', 'hit', 'learn', 'fast', 1, 'Finish where the ball is going.', 'Batting stance. Pick three spots: pull side, middle, other way.', 'Turn all the way for inside. Stop at the middle for a pitch down the middle. Stop short, chest to the other way, for away.', 'Same finish every time. Fix: point the belt buckle at the spot and freeze.', 'Do the middle only.', 'A partner calls the spot as you stride.');
  M('front-press', 'Small ball to contact', 'small', 'hit', 'learn', 'fast', 1, 'Short path. Out in front.', 'Batting stance. Hold the ball in both hands at the back shoulder.', 'Turn and move the ball straight to where you would hit a pitch down the middle. Freeze there for 2 seconds.', 'Looping the ball around. Fix: keep it close to the chest until the turn starts.', 'Move slowly.', 'Finish at an inside, middle, then away contact spot.', { overhead: 1 });
  M('back-leg-hold', 'Back-leg balance load', 'big cyl', 'hit', 'learn', '2 x 3 each', 1, 'Tall on the back leg.', 'Batting stance. Hug the tank to the chest.', 'Lift the front knee and balance on the back leg for 3 seconds. Then stride and stick.', 'Back knee caving in. Fix: press the floor away with the whole foot.', 'Keep the front toe on the ground.', 'Turn to the finish after the stride.');
  /* Hitting, ages 13 to 15: speed and a firm front side */
  M('front-brace', 'Front-leg brace turn', 'big', 'hit', 'train', 'fast', 1, 'Turn against a firm front leg.', 'Feet where they land after your stride, front knee slightly bent. Hug the ball to the chest.', 'Turn as fast as you can. The front leg straightens and stops you. Hold the finish.', 'Front knee sliding toward the pitcher. Fix: push the front foot down and back.', 'Slow the turn and feel the leg straighten.', 'Start from the full stride.');
  M('step-back', 'Rock back and go', 'big', 'hit', 'train', 'fast', 1, 'Back, then through.', 'Batting stance. Hug the ball to the chest.', 'Tap the front foot back toward the back foot, stride out, and turn to the finish with no pause.', 'Falling off the line. Fix: stride straight at the pitcher.', 'Pause after the stride.', 'Match it to a partner\'s fake pitch.');
  M('offset-turn', 'Shoulder-loaded turn', 'cyl', 'hit', 'train', 'fast', 1, 'Turn as one piece.', 'Cylinder across the upper back, hands holding it. Batting stance.', 'Stride, land, and turn to the finish. Stop before the water pulls you past it.', 'Low back arching. Fix: ribs down, shorter turn.', 'Skip the stride.', 'Hold the finish on the front leg only.');
  M('triple-turn', 'Three turns, no rest', 'big', 'hit', 'train', '2 x 3 each', 1, 'Reload fast.', 'Feet where they land after your stride. Hug the ball to the chest.', 'Turn, come right back to the load, and turn again. Three in a row, then stick the last one.', 'Each turn getting shorter. Fix: stop the set when the finish changes.', 'Two in a row.', 'Add the stride each time.');
  M('heavy-light', 'Big ball, small ball, bat', 'big', 'hit', 'train', '3 x 3 of each', 0, 'Same turn. Faster each time.', 'Big ball, small ball and bat lined up next to the box.', 'Do 3 turns with the big ball, 3 with the small ball held at the chest, then 3 full-speed swings.', 'Swings slowing down. Fix: rest a full minute between rounds.', 'Two rounds.', 'Hit off a tee or front toss for the swings.', { needs: 'small' });
  M('two-strike', 'Two-strike turn', 'big cyl', 'hit', 'train', 'fast', 1, 'Wide and short.', 'Widen your stance. Hug the tank to the chest.', 'No stride. Lift the front heel, put it down, and turn to the finish.', 'Losing the back hip. Fix: feel weight in the back leg before the heel drops.', 'Pause with the heel down.', 'A partner calls yes or no as the heel drops.');
  /* Hitting, 16 and up: full speed, both ways */
  M('low-high', 'Low-to-high turn', 'big', 'hit', 'compete', 'fast', 1, 'Drive it up through the middle.', 'Batting stance, ball in both hands beside the back hip.', 'Stride and turn, bringing the ball from the back hip up to the front shoulder. Hold on to it and stop.', 'Pulling with the arms. Fix: the hips start it and the ball follows.', 'Keep the ball at chest height.', 'Add the walk-through steps.');
  M('fast-stop', 'Full-speed turn and stop', 'big', 'hit', 'compete', '4 x 3 each', 1, 'Fast in. Dead stop.', 'Batting stance. Hug the ball to the chest.', 'Full stride and turn at top speed. Stop the ball dead at the finish.', 'Spinning past the finish. Fix: pour a little out and get the speed back.', 'Start from the landed position.', 'Alternate with a full swing every rep.');
  M('move-turn', 'Shuffle into the turn', 'big', 'hit', 'compete', 'fast', 1, 'Carry the speed into the turn.', 'Three steps behind your normal spot. Hug the ball to the chest.', 'Two quick shuffles toward the pitcher, plant, and turn to the finish. Stick it.', 'Jumping off the front foot. Fix: smaller second shuffle.', 'One shuffle.', 'A partner calls the pitch height on the plant.');

  /* Turn */
  M('standing-turn', 'Standing turn', 'big cyl', 'turn', 'fun', 'str', 1, 'Turn and stop.', 'Feet shoulder width, knees soft. Hug the tank to the chest.', 'Turn the hips and chest to one side, let the back heel lift, stop, and come back to the middle.', 'Only the arms moving. Fix: belt buckle turns with the tank.', 'Smaller turn.', 'Hold each stop for 2 seconds.');
  M('kneel-turn', 'Half-kneeling turn', 'big', 'turn', 'fun', 'side', 1, 'Tall. Turn over the front leg.', 'One knee down, one foot forward. Hug the ball to the chest.', 'Turn toward the front leg, stop, and come back.', 'Tipping sideways. Fix: squeeze the back glute and grow tall.', 'Hold on without turning.', 'Hold the ball a few inches off the chest.');
  M('tall-kneel-turn', 'Tall-kneeling turn', 'big', 'turn', 'fun', 'side', 1, 'Hips stay under you.', 'Both knees down on something soft. Hug the ball to the chest.', 'Turn the chest to one side, stop the water, and return.', 'Sitting back on the heels. Fix: push the hips forward.', 'Shorter turn.', 'Pause 2 seconds each side.');
  M('chop', 'Chop, high to low', 'big', 'turn', 'learn', 'fast', 1, 'Top shoulder to far knee.', 'Feet wide. Ball in both hands above one shoulder.', 'Turn and bring the ball down to the outside of the other knee. Stop it there and hold on.', 'Rounding the back. Fix: bend the knees and hips to get low.', 'Start at chest height.', 'Speed up the way down and keep the dead stop.', { overhead: 1 });
  M('lift', 'Lift, low to high', 'big', 'turn', 'learn', 'fast', 1, 'Legs start it.', 'Feet wide. Ball in both hands outside one knee.', 'Stand and turn, bringing the ball up above the other shoulder. Stop it.', 'Lifting with the arms. Fix: push the floor away first.', 'Finish at chest height.', 'Add a pivot of the back foot.', { overhead: 1 });
  M('scoop', 'Scoop turn, hold on', 'big', 'turn', 'learn', 'fast', 1, 'Hip to hip.', 'Stand sideways to a wall. Ball in both hands at the back hip.', 'Turn like you would toss it into the wall, and stop the ball at the front hip. It never leaves your hands.', 'Letting the ball pull you around. Fix: firm front leg.', 'Half speed.', 'Add a step before the turn.');
  M('lunge-turn', 'Lunge and turn', 'big', 'turn', 'learn', 'side', 1, 'Land, then turn.', 'Stand tall. Hug the ball to the chest.', 'Step into a lunge, land, turn the chest over the front leg, come back to the middle, and stand up.', 'Front knee falling in. Fix: knee points over the middle toes.', 'Lunge first, turn from standing.', 'Walk forward with each rep.');
  M('figure-eight', 'Figure 8', 'big small', 'turn', 'fun', '2 x 20 sec', 0, 'Smooth. Never let it jerk.', 'Feet wide. Ball in both hands in front.', 'Draw a slow sideways 8 in front of the body, turning the hips to each side.', 'Shoulders shrugging. Fix: elbows bent, ball closer.', 'Make the 8 smaller.', 'Change direction when a partner calls it.');
  M('squat-turn', 'Squat to turn', 'big', 'turn', 'train', 'fast', 1, 'Up and around.', 'Feet shoulder width. Hug the ball to the chest.', 'Squat, stand up fast, and turn to one side as you come up. Stop it.', 'Heels lifting at the bottom. Fix: shallower squat.', 'Stand up, then turn.', 'No pause between sides.');
  M('stop-short', 'Turn and stop short', 'big', 'turn', 'train', 'fast', 1, 'Fast. Then nothing.', 'Feet shoulder width. Ball a few inches off the chest.', 'Turn hard and stop at a spot a partner picked: quarter, half or full turn.', 'Water carrying you past it. Fix: brace before the stop.', 'Hug the ball.', 'The partner calls the spot after you start.');
  M('lateral-turn', 'Side lunge and turn', 'big', 'turn', 'train', 'side', 1, 'Sit into the hip, then turn.', 'Stand tall. Hug the ball to the chest.', 'Step wide into a side lunge, turn the chest toward that leg, and push back up.', 'Heel coming up. Fix: shorter step.', 'Lunge without the turn.', 'Go side to side without stopping in the middle.');

  /* Legs */
  M('front-squat', 'Front squat', 'cyl big', 'legs', 'fun', 'str', 0, 'Keep the water level.', 'Feet shoulder width. Tank held against the chest, elbows under it.', 'Sit down between the feet, then stand up tall.', 'Chest dropping. Fix: elbows up and look straight ahead.', 'Sit to a bench.', 'Take 3 seconds on the way down.');
  M('hug-squat', 'Bear-hug squat', 'big cyl', 'legs', 'fun', 'str', 0, 'Squeeze it.', 'Wrap both arms around the tank at the chest.', 'Squat, pause for one second at the bottom, and stand.', 'Leaning back at the top. Fix: finish with ribs down.', 'Shallower squat.', 'Pause for 3 seconds.');
  M('reverse-lunge', 'Reverse lunge', 'cyl big', 'legs', 'fun', 'side', 1, 'Step back. Water stays quiet.', 'Hug the tank to the chest.', 'Step back, lower the back knee toward the floor, and push back to standing.', 'Wobbling. Fix: step back and slightly out, like train tracks.', 'Touch a wall with one hand and use no tank.', 'Lift the knee at the top and hold 2 seconds.');
  M('split-squat', 'Split squat', 'cyl big', 'legs', 'fun', 'side', 1, 'Straight down. Straight up.', 'Long split stance, feet stay put. Tank at the chest.', 'Lower the back knee to just off the floor and drive up.', 'Front heel lifting. Fix: longer stance.', 'Go halfway down.', 'Hold the bottom for 3 seconds.');
  M('lateral-lunge', 'Lateral lunge', 'cyl big', 'legs', 'fun', 'side', 1, 'Sit into one hip.', 'Stand tall, tank at the chest.', 'Step wide, sit into that hip with the other leg straight, and push back.', 'Knee caving in. Fix: knee over the middle toes.', 'Smaller step.', 'Finish on one leg and hold 2 seconds.');
  M('step-up', 'Step-up', 'cyl big', 'legs', 'fun', 'side', 1, 'Drive through the top foot.', 'Sturdy box or step, knee height or lower. Tank at the chest.', 'Step up, stand tall on top, and lower down slowly.', 'Pushing off the bottom foot. Fix: lift those toes before you go.', 'Lower step.', 'Three seconds down.', { gear: 'box' });
  M('one-shoulder-squat', 'One-shoulder squat', 'cyl', 'legs', 'learn', 'side', 1, 'Do not let it tip you.', 'Cylinder on one shoulder, both hands holding it.', 'Squat and stand without leaning to either side.', 'Hips shifting. Fix: even weight in both feet.', 'Hold it at the chest.', 'Reverse lunge with the same hold.');
  M('walking-lunge', 'Walking lunge', 'cyl big', 'legs', 'learn', '2 x 6 each', 1, 'Long, quiet steps.', 'Tank at the chest, 10 yards of space.', 'Lunge forward and step right into the next one.', 'Rushing. Fix: pause until the water settles.', 'Stop between steps.', 'Cylinder across the upper back.');
  M('back-squat', 'Shoulder squat', 'cyl', 'legs', 'train', 'str', 0, 'Big chest. Level water.', 'Cylinder across the upper back, hands holding it.', 'Squat to a depth you control and stand up.', 'Tipping forward. Fix: elbows down, chest up.', 'Front squat.', 'Drive up fast, lower slowly.');
  M('zercher', 'Zercher squat', 'cyl', 'legs', 'train', 'str', 0, 'Elbows in tight.', 'Cylinder in the bend of both elbows, held close.', 'Squat between the knees and stand tall.', 'Upper back rounding. Fix: pull the elbows to the ribs.', 'Squat to a bench.', 'Two-second pause at the bottom.');
  M('bulgarian', 'Bulgarian split squat', 'cyl big', 'legs', 'train', 'side', 1, 'Front leg does the work.', 'Back foot on a bench or step. Tank at the chest.', 'Lower straight down and drive up through the front foot.', 'Bouncing off the back foot. Fix: slow the way down.', 'Split squat on the floor.', 'Three seconds down.', { gear: 'box' });

  /* Hinge */
  M('deadlift', 'Deadlift', 'cyl', 'hinge', 'fun', 'str', 0, 'Push the floor away.', 'Cylinder on the floor against the shins. Hips back, flat back, hands on the handles.', 'Stand up tall with the tank close to the legs. Set it down the same way.', 'Back rounding. Fix: chest up before you lift.', 'Start with it on a step.', 'Take 3 seconds to set it down.');
  M('glute-bridge', 'Loaded glute bridge', 'cyl', 'hinge', 'fun', 'str', 0, 'Drive through the heels.', 'On your back, knees bent. Cylinder across the hips, hands holding it.', 'Lift the hips until the body is straight. Squeeze for one second and lower.', 'Arching the low back. Fix: ribs down.', 'No tank.', 'Hold the top for 3 seconds.');
  M('rdl', 'Romanian deadlift', 'cyl', 'hinge', 'fun', 'str', 0, 'Hips to the back wall.', 'Stand tall with the cylinder at the thighs.', 'Push the hips back and slide the tank down the thighs to the knees. Stand up.', 'Squatting it. Fix: shins stay straight up and down.', 'Hug it at the chest and hinge.', 'Three seconds down.');
  M('sl-rdl', 'Single-leg RDL', 'cyl small', 'hinge', 'learn', 'side', 1, 'Back leg long.', 'Stand on one leg with a soft knee. Tank held in both hands.', 'Hinge until the body and back leg make one line. Come back up.', 'Hip opening to the side. Fix: back toes point at the floor.', 'Keep the back toe on the ground.', 'Hold the bottom for 2 seconds.');
  M('swing', 'Two-hand swing, hold on', 'cyl', 'hinge', 'learn', '2 x 10', 0, 'Hips snap. Arms are ropes.', 'Feet wider than the shoulders. Two hands on one handle, tank in front.', 'Hike it back between the legs, snap the hips, and let it float to belt height. Keep both hands on it the whole time.', 'Squatting and lifting with the arms. Fix: practice the Romanian deadlift first.', 'Romanian deadlift.', 'Chest height.');
  M('good-morning', 'Good morning', 'cyl', 'hinge', 'train', 'str', 0, 'Bow with a flat back.', 'Cylinder across the upper back, hands holding it.', 'Push the hips back until you feel the hamstrings, then stand.', 'Going too low. Fix: stop as soon as the back wants to round.', 'Hug the tank at the chest.', 'Split stance.');
  M('clean', 'Clean to catch', 'cyl', 'hinge', 'train', '3 x 5', 0, 'Jump it up. Catch it soft.', 'Cylinder at the thighs, hands on the handles.', 'Hinge, stand up fast, and pull the tank close. Catch it at the chest in a quarter squat.', 'Curling it with the arms. Fix: legs first, elbows late.', 'Deadlift, then front squat.', 'Go straight into a front squat.');

  /* Push and pull */
  M('press-out', 'Press-out', 'small big', 'upper', 'fun', 'str', 0, 'Out, stop, back.', 'Tall stance. Ball in both hands at the chest.', 'Press it straight out, hold for 2 seconds until the water settles, and bring it back.', 'Ribs popping up. Fix: breathe out as you press.', 'Press halfway.', 'Do it in a half-kneeling or split stance.');
  M('row', 'Bent-over row', 'cyl', 'upper', 'fun', 'str', 0, 'Elbows to the back pockets.', 'Hinge with a flat back. Hands on the handles, tank under the chest.', 'Pull it to the ribs, pause, and lower with control.', 'Standing up as you pull. Fix: head and hips stay put.', 'Rest the forehead near a bench for a guide.', 'Hold the top for 2 seconds.');
  M('floor-press', 'Floor press', 'cyl', 'upper', 'learn', 'str', 0, 'Press straight up.', 'On your back, knees bent, a partner hands you the cylinder above the chest.', 'Lower until the elbows touch the floor, then press up.', 'Tank rolling toward the face. Fix: wrists over elbows, partner stays at your head.', 'Push-ups.', 'One leg straight out.');
  M('press', 'Overhead press', 'cyl', 'upper', 'learn', 'str', 0, 'Head through at the top.', 'Tall stance. Cylinder at the collarbones.', 'Press it overhead, stop the water, and lower with control.', 'Leaning back. Fix: squeeze the glutes, less water.', 'Half-kneeling.', 'Hold the top for 3 seconds.', { overhead: 1 });
  M('push-press', 'Push press', 'cyl', 'upper', 'train', '3 x 5', 0, 'Legs drive it, arms finish.', 'Cylinder at the collarbones, feet under the hips.', 'Dip a few inches, drive up, and press overhead. Stop the water before you lower. It stays in your hands.', 'Knees going forward in the dip. Fix: dip straight down.', 'Overhead press.', 'Catch it in a small split stance.', { overhead: 1 });

  /* Carry */
  M('hug-carry', 'Bear-hug carry', 'cyl big', 'carry', 'fun', 'trip', 0, 'Tall. Quiet water.', 'Hug the tank to the chest. Mark 20 yards.', 'Walk down and back without letting it slosh.', 'Leaning back. Fix: hold it higher and tighter.', '10 yards.', 'Walk heel to toe on a line.');
  M('suitcase', 'Suitcase carry', 'cyl', 'carry', 'fun', '2 trips each', 1, 'No lean.', 'Cylinder in one hand at the side. Mark 20 yards.', 'Walk tall down, switch hands, and walk back.', 'Tipping toward the tank. Fix: lift the crown of the head.', '10 yards.', 'Stop on one leg every 5 steps.');
  M('front-carry', 'Front-rack carry', 'cyl', 'carry', 'learn', 'trip', 0, 'Elbows up.', 'Cylinder at the collarbones, elbows forward.', 'Walk 20 yards and back with steady steps.', 'Upper back rounding. Fix: elbows higher.', 'Bear-hug carry.', 'Add a front squat every 5 steps.');
  M('shoulder-carry', 'Shoulder carry', 'cyl', 'carry', 'learn', '2 trips each', 1, 'Even shoulders.', 'Cylinder on one shoulder, both hands on it.', 'Walk 20 yards, switch shoulders, and walk back.', 'Hip kicking out. Fix: shorter steps.', 'Bear-hug carry.', 'Walk backward for the last 5 yards.');
  M('back-carry', 'Backward hug walk', 'big cyl', 'carry', 'fun', 'trip', 0, 'Push the ground forward.', 'Clear the path behind you. Hug the tank to the chest.', 'Walk backward 10 yards, stop until the water settles, and walk forward.', 'Looking down. Fix: eyes up, partner behind you.', 'Slow steps.', 'Quicker steps, same quiet water.');
  M('overhead-carry', 'Overhead carry', 'cyl', 'carry', 'train', 'trip', 0, 'Biceps by the ears.', 'Press the cylinder overhead and lock it in.', 'Walk 15 yards and back. Lower it the moment it drifts.', 'Arching the back. Fix: ribs down, less water.', 'Front-rack carry.', 'Walk on a line.', { overhead: 1 });

  /* Brace */
  M('press-hold', 'Press-out hold', 'small big', 'brace', 'fun', 'hold', 0, 'Freeze it.', 'Tall stance. Press the ball straight out from the chest.', 'Hold it still while a partner lightly taps it from the side.', 'Shoulders creeping up. Fix: bend the elbows a little.', 'No taps.', 'Stand on one leg.');
  M('dead-bug', 'Dead bug with the ball', 'small', 'brace', 'fun', '2 x 6 each', 1, 'Low back stays on the floor.', 'On your back, knees over hips, ball held straight up in both hands.', 'Reach one heel out, then bring it back. Keep the ball still over the chest.', 'Back arching. Fix: shorter reach.', 'Tap the heel down close.', 'Move the ball back over the forehead as the leg reaches.');
  M('half-kneel-hold', 'Half-kneeling hold', 'big cyl', 'brace', 'fun', 'hold', 1, 'Stay tall.', 'One knee down, one foot forward. Hug the tank to the chest.', 'Hold still. Let the water stop, then keep it stopped.', 'Leaning forward. Fix: squeeze the back glute.', 'Wider stance.', 'Lift the front foot for the last 3 seconds.');
  M('sl-pass', 'Single-leg ball pass', 'small', 'brace', 'fun', '2 x 6 each', 1, 'Move the ball, not the body.', 'Stand on one leg, ball in one hand.', 'Pass the ball from hand to hand in front of you without the foot moving.', 'Standing knee locked. Fix: soft knee.', 'Toe of the free foot on the ground.', 'Pass it around the waist.');
  M('around', 'Around-the-body pass', 'small', 'brace', 'fun', '2 x 6 each', 1, 'Hips do not move.', 'Feet shoulder width, ball in one hand.', 'Pass it around the waist in a full circle. Six circles one way, six the other.', 'Hips swaying. Fix: squeeze the glutes.', 'Slower circles.', 'Feet together.');
  M('split-press', 'Split-stance press-out', 'small', 'brace', 'learn', 'side', 1, 'Do not let it turn you.', 'Stand in a split stance. Ball at the chest.', 'Press it out over the front leg, hold for 2 seconds, and bring it back.', 'Turning toward the ball. Fix: belt buckle stays forward.', 'Feet side by side.', 'Hold the bottom of a split squat.');
  M('plank-pull', 'Plank drag', 'small', 'brace', 'learn', '2 x 5 each', 1, 'Hips stay flat.', 'Push-up position, feet wide. Ball on the floor beside one hand.', 'Reach under with the far hand and drag it to the other side. Switch. Never lean on the ball.', 'Hips rocking. Fix: wider feet.', 'Hands on a bench.', 'Feet closer together.');
  M('overhead-hold', 'Half-kneeling overhead hold', 'cyl', 'brace', 'train', 'hold', 1, 'Stack it.', 'One knee down. Press the cylinder overhead.', 'Hold until the water stops, then hold for the count.', 'Low back arching. Fix: ribs down.', 'Hold it at the collarbones.', 'Stand up without letting it move.', { overhead: 1 });

  /* Move and stop */
  M('shuffle-stop', 'Shuffle and stop', 'big cyl', 'move', 'fun', 'fast', 1, 'Stop the water, not just the feet.', 'Fielding stance. Hug the tank to the chest.', 'Shuffle three steps, stop hard, and hold until the water settles.', 'Standing up to stop. Fix: stay low, outside foot out wide.', 'One shuffle.', 'A partner points left or right.');
  M('march', 'A-march', 'cyl big', 'move', 'fun', '2 x 10 yd', 0, 'Knee up, toe up.', 'Hug the tank to the chest.', 'March 10 yards with a tall body and a short pause at the top of each step.', 'Leaning back. Fix: hips under the shoulders.', 'March in place.', 'Hold each knee up for 2 seconds.');
  M('drop-freeze', 'Drop squat and freeze', 'big cyl', 'move', 'fun', 'fast', 0, 'Drop. Freeze.', 'Stand tall. Hug the tank to the chest.', 'Drop fast into a half squat and freeze until the water settles.', 'Knees caving in. Fix: push the floor apart.', 'Drop to a quarter squat.', 'Land in a split stance.');
  M('ready-step', 'Ready step and freeze', 'big', 'move', 'fun', 'fast', 0, 'Be on the ground when the ball is hit.', 'Fielding stance, partner in front. Hug the ball to the chest.', 'As the partner fakes a swing, take your small prep step and land balanced. Freeze.', 'Landing after the swing. Fix: start with the partner\'s hands.', 'Go on a clap.', 'Take a first step left or right on the call.');
  M('side-stick', 'Side step and stick', 'big cyl', 'move', 'fun', 'fast', 1, 'Land on the outside foot.', 'Stand on one leg. Hug the tank to the chest.', 'Step wide to the side, land on one foot, and hold for 2 seconds.', 'Falling past the foot. Fix: smaller step.', 'Tap the other toe down.', 'Reach the free leg back while you hold.');
  M('cross-stick', 'Crossover and stick', 'big', 'move', 'fun', 'fast', 1, 'Turn the hips and go.', 'Fielding stance or a lead off first. Hug the ball to the chest.', 'Turn the hips, cross over, take one more step, and stick the landing.', 'Stepping back first. Fix: push off the far foot.', 'Walk through it.', 'Go on a partner\'s point.');
  M('drop-step', 'Drop step and stick', 'big', 'move', 'fun', 'fast', 1, 'Open the hip.', 'Outfield stance. Hug the ball to the chest.', 'Drop one foot back at an angle, take two steps, and stop until the water settles.', 'Stepping straight back. Fix: point the toe where you are going.', 'Just the drop step.', 'A partner points over one shoulder.');
  M('load-sprint', 'March, set it down, sprint', 'cyl big', 'move', 'learn', '3 reps', 0, 'Heavy, then fast.', 'Mark 10 yards. Hug the tank to the chest.', 'March in place for 10 seconds, set the tank down with control, then sprint 10 yards.', 'Dropping the tank. Fix: hinge to set it down.', 'Jog the 10 yards.', 'Sprint from a crossover start.', { jump: 1 });
  M('bound-stick', 'Lateral bound and stick', 'big', 'move', 'train', '2 x 4 each', 1, 'Push far. Land quiet.', 'Stand on one leg. Hug the ball to the chest.', 'Push sideways to the other foot and stick it for 2 seconds.', 'Knee diving in on landing. Fix: shorter bound.', 'Side step and stick.', 'Two bounds, stick the second.', { jump: 1 });
  M('jump-stick', 'Squat jump and stick', 'big', 'move', 'train', '3 x 4', 0, 'Land quiet.', 'Feet under the hips. Hug the ball to the chest.', 'Small dip, jump, and land in the same spot. Freeze until the water settles.', 'Loud landing. Fix: jump lower.', 'Drop squat and freeze.', 'Quarter turn in the air.', { jump: 1 });

  var BY = {}; LIB.forEach(function (m) {
    BY[m.id] = m;
    /* pages that show a fault and a fix on their own lines get them that way */
    var w = m.how[2].split(/\.? Fix: /);
    if (window.DL_WATCH) window.DL_WATCH[m.id] = [w[0], w[1].charAt(0).toUpperCase() + w[1].slice(1)];
    if (window.DL_HOWTO) window.DL_HOWTO[m.id] = window.DL_WATCH ? m.how.slice(0, 2) : m.how;
  });

  /* ---------- doses ----------
     str: 1 or 2 sets of 10 to 15 to start (nsca2009), 3 sets for teens. fast: NSCA power range, 1 to 3 sets of 3 to 6.
     Seconds and trips are ours. */
  var DOSE = {
    str: { fun: [2, '10-15'], learn: [2, '10-15'], train: [3, '10-15'], compete: [3, '10-15'] },
    side: { fun: [2, '8'], learn: [2, '10'], train: [3, '10'], compete: [3, '10'] },
    fast: { fun: [2, '4'], learn: [2, '5'], train: [3, '5'], compete: [3, '6'] },
    hold: { fun: [2, '15 sec'], learn: [2, '20 sec'], train: [2, '25 sec'], compete: [3, '30 sec'] },
    trip: { fun: [2], learn: [2], train: [3], compete: [3] }
  };
  function dose(m, stage, less) {
    var d = DOSE[m.dose]; if (!d) return m.dose;
    var v = d[stage] || d.learn, sets = Math.max(1, v[0] - (less ? 1 : 0));
    if (m.dose === 'trip') return sets + (sets === 1 ? ' trip' : ' trips');
    return sets + ' x ' + v[1] + (m.each ? ' each' : '');
  }
  function stageOf(age) { age = +age || 10; return age <= 9 ? 'fun' : age <= 12 ? 'learn' : age <= 15 ? 'train' : 'compete'; }
  function fits(m, stage) { return STAGES.indexOf(m.min) <= STAGES.indexOf(stage); }

  /* ---------- fill weights ---------- */
  function half(x) { return Math.round(x * 2) / 2; }
  /* A typed weight. Only pounds in a range a player 6 to 18 could be. Anything else gives null and the page asks again. */
  function readWeight(v) {
    var s = String(v == null ? '' : v).trim().replace(',', '.').replace(/\s*(lbs?|pounds?)\.?$/i, '');
    if (!/^\d{1,3}(\.\d+)?$/.test(s)) return null;
    var n = parseFloat(s); return n >= 30 && n <= 350 ? n : null;
  }
  function cap(t, size) { var s = TANKS[t].sizes; return (s[size] || s[Object.keys(s)[0]]).cap; }
  function suggest(lb, t, level, size) {
    if (!lb) return null;
    return Math.max(1, Math.min(cap(t, size), half(lb * TANKS[t].pct[Math.max(0, Math.min(3, level))] / 100)));
  }
  /* 5 to 10 percent, to the half pound. On a very light tank half a pound is the smallest step worth measuring. */
  function up(fill, t, size) { return Math.min(cap(t, size), Math.max(fill + 0.5, Math.floor(fill * 1.1 * 2 + 1e-9) / 2)); }
  function down(fill) { return Math.max(1, Math.min(fill - 0.5, Math.ceil(fill * 0.9 * 2 - 1e-9) / 2)); }
  /* Which level a fill has reached for this player: 0 to 3, or -1 under the first one */
  function levelOf(fill, lb, t, size) { var l = -1; for (var i = 0; i < 4; i++) if (fill >= suggest(lb, t, i, size)) l = i; return l; }
  /* Water is 8.34 lb a gallon: a cup is about half a pound */
  function water(lb) {
    var cups = Math.round(lb / 0.5213), q = Math.round(lb / 2.085 * 4) / 4, w = Math.floor(q), f = { 0: '', 0.25: ' 1/4', 0.5: ' 1/2', 0.75: ' 3/4' }[q - w];
    return cups <= 6 ? 'about ' + cups + (cups === 1 ? ' cup' : ' cups') + ' of water' : 'about ' + (w + f).trim() + (q === 1 ? ' quart' : ' quarts') + ' of water';
  }
  function lbs(n) { return (Math.round(n * 10) / 10) + ' lb'; }

  /* ---------- store: this phone only ---------- */
  function load() { try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') { j.players = j.players || {}; return j; } } catch (e) {} return { players: {} }; }
  function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function isOn() { return load().on === true; }
  function setOn(v) { var s = load(); s.on = !!v; if (v && !s.own) s.own = { cyl: 'classic', big: 'sphere', small: 'hydro' }; store(s); return s; }
  /* Does this athlete's plan get tanks? The switch on this phone wins. Before anyone has touched it, the saved gear decides. */
  function planHas(p) { var s = load(); return s.on === true || (s.on !== false && !!p && (p.gear || []).indexOf('waterbag') >= 0); }
  function own() { var s = load(); return s.own || (s.on === true ? { cyl: 'classic', big: 'sphere', small: 'hydro' } : { cyl: 'classic' }); }
  function pickTank(m, o) { if (m.needs && !o[m.needs]) return null; for (var i = 0; i < m.tanks.length; i++) if (o[m.tanks[i]]) return m.tanks[i]; return null; }
  function player(id) { return load().players[id] || null; }
  /* The fill this player uses now: the one they worked up to, or the suggested start */
  function fillOf(pl, t, o) {
    if (!pl) return null; o = o || own(); if (!o[t]) return null;
    if (pl.fill && pl.fill[t]) return Math.min(pl.fill[t], cap(t, o[t]));
    return suggest(pl.lb, t, pl.level || 0, o[t]);
  }
  function fillText(id, moveId) {
    var m = BY[moveId]; if (!m) return ''; var o = own(), t = pickTank(m, o) || m.tanks[0], f = fillOf(player(id), t, o);
    return TANKS[t].name + (f ? ', ' + lbs(f) : ', fill not set');
  }

  /* ---------- a workout from the library ---------- */
  function pool(cats, stage, o, f) {
    f = f || {};
    return LIB.filter(function (m) {
      return cats.indexOf(m.cat) >= 0 && fits(m, stage) && pickTank(m, o) && !(m.gear && f.gear && f.gear.indexOf(m.gear) < 0) &&
        !(m.jump && (f.noJump || f.spurt)) && !(f.noOverhead && (m.overhead || pickTank(m, o) === 'small')) && !(f.skip && f.skip.indexOf(m.id) >= 0);
    }).sort(function (a, b) { return STAGES.indexOf(b.min) - STAGES.indexOf(a.min); }); /* the moves made for this age come first */
  }
  function build(slots, stage, o, rot, f) {
    var used = [];
    slots.forEach(function (cats, k) {
      var c = pool(cats, stage, o, f).filter(function (m) { return used.indexOf(m) < 0; });
      if (c.length) used.push(c[(((rot + (k ? Math.floor(k / 2) : 0)) % c.length) + c.length) % c.length]);
    });
    return used;
  }
  var FOCUS = {
    hit: ['Hitting', [['hit'], ['turn'], ['hit'], ['legs'], ['hit'], ['brace']]],
    full: ['Whole body', [['move'], ['hit'], ['legs'], ['upper'], ['hinge'], ['carry']]],
    strong: ['Strength', [['legs'], ['upper'], ['hinge'], ['turn'], ['legs'], ['carry']]]
  };

  /* ---------- plug into the Athlete Plan ----------
     Wraps buildPlan, so js/athlete-rules.js does not change. With tanks: a Tidal Tank block in every session,
     in the place of the rotation, squat and carry moves it covers, inside the same minutes. Without: the plan has no water work at all. */
  if (R && R.buildPlan && !R.buildPlan.tank) {
    var base = R.buildPlan, slotOf = {}; R.LIB.forEach(function (m) { slotOf[m.id] = m.slot; });
    R.buildPlan = function (p, st) {
      var gear = (p.gear || []).filter(function (g) { return g !== 'waterbag'; }), q = {}, k;
      for (k in p) q[k] = p[k]; q.gear = gear;
      var plan = base(q, st), sore = p.discomfort || 'none';
      if (!planHas(p) || sore === 'back') return plan;
      var o = own(), stage = plan.stage.key, wk = plan.weekNo, mins = plan.minutes;
      if (!Object.keys(o).some(function (t) { return o[t]; })) return plan;
      var f = { gear: gear, spurt: plan.spurt, noJump: sore === 'knee', noOverhead: sore === 'arm' };
      plan.sessions.forEach(function (s, i) {
        var rot = plan.blockNo - 1 + i, third = [['turn'], ['carry'], ['brace']][rot % 3], slots = [['hit'], rot % 2 ? ['hinge', 'legs'] : ['legs'], third];
        if (mins <= 10) slots = slots.slice(0, 2); if (mins >= 30) slots.push(rot % 2 ? ['move'] : ['upper']);
        var items = build(slots, stage, o, rot, f).map(function (m) {
          var t = pickTank(m, o);
          return { id: m.id, name: m.name, dose: dose(m, stage, wk === 4 || sore !== 'none'), cue: m.cue, demo: '', tank: t, tankName: TANKS[t].name };
        });
        if (!items.length) return;
        s.blocks.forEach(function (b) { b.items = b.items.filter(function (it) { var sl = slotOf[it.id]; return sl !== 'react' && sl !== 'squat' && sl !== 'carry'; }); });
        var tm = mins <= 10 ? 3 : mins <= 20 ? 5 : 8, others = s.blocks.filter(function (b) { return b.key !== 'warm'; }), left = tm;
        others.forEach(function (b, n) { var cut = Math.min(b.minutes - 2, Math.ceil(left / (others.length - n))); if (cut > 0) { b.minutes -= cut; left -= cut; } });
        var at = s.blocks.length; s.blocks.forEach(function (b, n) { if (b.key === 'play' && n < at) at = n; });
        s.blocks.splice(at, 0, { key: 'tank', name: '', color: '#173D32', minutes: tm - left, items: items });
        s.blocks.forEach(function (b, n) { b.name = String.fromCharCode(65 + n) + '. ' + (b.key === 'tank' ? 'Tidal Tank' : b.name.replace(/^[A-Z]\. /, '')); });
      });
      plan.gear = gear.concat('waterbag'); plan.tank = true;
      plan.why = plan.why.filter(function (w) { return w.rule !== 'bodyweight'; });
      plan.why.splice(1, 0, { rule: 'tank', text: 'Tidal Tank work is in every session because you have them. Each session has a hitting move and a strength move. Start with a fill the player can do for 10 to 15 good reps, and add 5 to 10 percent when 15 is easy. An adult watches.', sources: ['nsca2009', 'faigenbaum1999', 'ours'] });
      return plan;
    };
    R.buildPlan.tank = true;
    var baseRest = R.restFor;
    R.restFor = function (id, block, stage) {
      var m = BY[id]; if (!m) return baseRest(id, block, stage);
      var teen = stage === 'train' || stage === 'compete';
      return /^(brace|carry)$/.test(m.cat) ? 30 : /^(hit|turn|move)$/.test(m.cat) ? (teen ? 45 : 30) : (teen ? 60 : 45);
    };
  }

  /* ---------- plug into Team Circuit ----------
     Same idea as the plan: with tanks, tank moves take the place of the regular moves at the stations they cover. Without, no water at all.
     Each tank lives at one station, so three tanks fill at most three stations. The landing station is always a regular one.
     A station's move has to fit every age in the group. */
  var STATION = { rotate: [['hit', 'turn'], ['big', 'cyl', 'small']], legs: [['legs'], ['cyl', 'big']], trunk: [['brace'], ['small', 'big', 'cyl']], carry: [['carry'], ['cyl', 'big']],
    pull: [['hinge'], ['cyl']], lateral: [['move'], ['big', 'cyl']], push: [['upper'], ['cyl']] };
  var FIRST = ['rotate', 'legs', 'trunk', 'pull', 'carry', 'lateral', 'push'];
  var SOLO = { 'tt-tank-tee': 1, 'tt-heavy-light': 1, 'tt-load-sprint': 1 }; /* need a bat, a tee, both balls or a lane of their own */
  /* The shared fill. One tank, kids of different sizes: it is set for the smallest player, so every pair can finish the set. Our call.
     The station and its printed card never say who it was set for. */
  function groupFill(t, o) { var g = load().group || {}; return suggest(g.lb, t, g.level || 0, o[t]); }
  function groupText(t, o) {
    var f = groupFill(t, o), n = TANKS[t].name;
    return f ? n + ', ' + lbs(f) + ', ' + water(f) + '. One fill for the group.' : n + '. Fill it so everyone can do 10 to 15 good reps.';
  }
  if (R && R.buildCircuit && !R.buildCircuit.tank) {
    var baseC = R.buildCircuit;
    R.buildCircuit = function (q) {
      q = q || {}; var k, plain = {}; for (k in q) plain[k] = q[k];
      plain.gear = (q.gear || []).filter(function (g) { return g !== 'waterbag'; });
      var o = own(), have = ORDER.filter(function (t) { return o[t]; });
      if (!isOn() || !have.length) return baseC(plain);
      var wet = {}; for (k in plain) wet[k] = plain[k]; wet.gear = plain.gear.concat('waterbag');
      var c = baseC(wet), stages = STAGES.filter(function (s) { return (q.stages || []).indexOf(s) >= 0; }); if (!stages.length) stages = ['learn'];
      var mix = +q.mix || 0, used = {}, ids = {};
      /* three stations: no turn station by default. Hitters get one on every other mix, in the push spot */
      if (!c.stations.some(function (s) { return s.key === 'rotate'; }) && (mix % 2 === 0 || !(o.cyl || o.big))) c.stations.forEach(function (s) { if (s.key === 'push') s.key = 'rotate'; });
      function options(cats, t) { return LIB.filter(function (m) { return cats.indexOf(m.cat) >= 0 && m.tanks.indexOf(t) >= 0 && fits(m, stages[0]) && !m.jump && !SOLO[m.id] && !ids[m.id] && !(m.gear && plain.gear.indexOf(m.gear) < 0); }).sort(function (a, b) { return STAGES.indexOf(b.min) - STAGES.indexOf(a.min); }); }
      function put(s, m, t) {
        used[t] = 1; ids[m.id] = 1;
        var ds = stages.map(function (st) { var d = dose(m, st); if (c.rounds >= 2) d = d.replace(/^\d+ x /, '1 x ').replace(/^\d+ trips?/, '1 trip'); return { stage: st, ages: AGES[st], dose: d }; });
        var same = ds.every(function (d) { return d.dose === ds[0].dose; });
        s.id = m.id; s.name = m.name; s.cue = m.cue; s.each = !!m.each; s.gear = 'waterbag'; s.gearLabel = TANKS[t].name; s.tank = t; s.alt = null; s.demo = '';
        s.doses = same ? [{ stage: 'all', ages: 'Everyone', dose: ds[0].dose }] : ds;
        s.bag = groupText(t, o); s.harder = m.harder;
        if (m.cat === 'hit') { s.label = 'Hitting turn'; s.short = 'Hit'; } else if (s.key === 'rotate') { s.label = 'Rotate and react'; s.short = 'Rotate'; }
      }
      FIRST.forEach(function (key) {
        var s = c.stations.filter(function (x) { return x.key === key; })[0]; if (!s) return;
        var map = STATION[key], cats = key === 'rotate' ? [map[0][mix % 2], map[0][(mix + 1) % 2]] : map[0];
        for (var i = 0; i < map[1].length; i++) {
          var t = map[1][i]; if (!o[t] || used[t]) continue;
          for (var j = 0; j < cats.length; j++) {
            var l = options([cats[j]], t);
            if (l.length) { put(s, l[Math.floor(key === 'rotate' ? mix / 2 + 2 : mix) % l.length], t); return; }
          }
        }
      });
      /* a station the regular builder gave a plain water bag, with no tank left for it: take the regular circuit's move for that spot */
      if (c.stations.some(function (s) { return s.gear === 'waterbag' && !s.tank; })) {
        var dry = baseC(plain).stations, taken = c.stations.map(function (s) { return s.id; });
        c.stations = c.stations.map(function (s) {
          if (s.gear !== 'waterbag' || s.tank) return s;
          var d = dry.filter(function (x) { return x.key === s.key; })[0] || dry.filter(function (x) { return taken.indexOf(x.id) < 0; })[0]; if (!d) return s;
          taken.push(d.id); d.n = s.n; d.coach = s.coach; return d;
        });
      }
      if (!c.stations.some(function (s) { return s.tank; })) return baseC(plain);
      if (!c.stations.some(function (s) { return s.coach; })) c.stations[0].coach = true;
      c.tank = true;
      c.why = c.why.filter(function (w) { return w.rule !== 'bodyweight' && w.rule !== 'teamNoLoad'; });
      c.why.splice(1, 0, { rule: 'teamTank', text: 'Tidal Tank stations are in because you have them, and they take the place of the regular move at that station. Each tank gets one fill for the whole group, set for the smallest player, because nobody can pour between turns. That is our call. The guide is a load each player can lift for 10 to 15 good reps. Bigger players do the harder version. Add 5 to 10 percent when 15 is easy for everyone.', sources: ['nsca2009', 'ours'] });
      return c;
    };
    R.buildCircuit.tank = true;
  }

  /* ---------- the regular move that stands in for a tank move when the box is off ---------- */
  var STAND = { hit: ['react'], turn: ['react'], legs: ['squat'], hinge: ['hinge'], upper: ['push'], carry: ['carry'], brace: ['core'], move: ['lat2', 'lat'] };
  function regular(id, taken) {
    var m = BY[id]; if (!m || !R) return null;
    function look(slots) { return R.LIB.filter(function (x) { return slots.indexOf(x.slot) >= 0 && !x.gear && !x.load && !x.min && taken.indexOf(x.id) < 0; }); }
    var free = look(STAND[m.cat]);
    if (!free.length) free = look(/^(hit|turn|move)$/.test(m.cat) ? ['lat2', 'stick', 'speed', 'hop'] : ['core', 'squat', 'push', 'pull', 'hinge']);
    if (!free.length) return null;
    return free[LIB.indexOf(m) % free.length].id;
  }

  /* ---------- the switch, the same one on every Train page ---------- */
  function paint() { var on = isOn(); Array.prototype.forEach.call(document.querySelectorAll('[data-tank-only]'), function (e) { e.hidden = !on; }); Array.prototype.forEach.call(document.querySelectorAll('input[data-tank-switch]'), function (e) { e.checked = on; }); }
  function wire(fn) {
    paint();
    Array.prototype.forEach.call(document.querySelectorAll('input[data-tank-switch]'), function (e) { e.addEventListener('change', function () { setOn(e.checked); paint(); if (fn) fn(e.checked); }); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { paint(); if (fn) fn(isOn()); } });
  }

  return { TANKS: TANKS, ORDER: ORDER, LEVELS: LEVELS, CATS: CATS, STAGES: STAGES, AGES: AGES, LIB: LIB, BY: BY, FOCUS: FOCUS, dose: dose, stageOf: stageOf, fits: fits,
    readWeight: readWeight, suggest: suggest, up: up, down: down, levelOf: levelOf, water: water, lbs: lbs, cap: cap,
    load: load, store: store, isOn: isOn, setOn: setOn, planHas: planHas, own: own, pickTank: pickTank, player: player, fillOf: fillOf, fillText: fillText, groupFill: groupFill, regular: regular, build: build, wire: wire };
})();
