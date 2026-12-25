/* Mom and Lucy Get Strong: moves and training engine. Pure data and logic, no DOM. Needs coach.js loaded first. */
(function (root) {
  'use strict';
  var Coach = root.Coach || (typeof require === 'function' ? require('./coach.js') : null);
  var STEP = { reps: 1, time: 5 };
  var TRACKS = ['squat', 'push', 'floor', 'pull', 'core', 'grip'];
  var TRACK_NAMES = { floor: 'Floor to standing', squat: 'Squat', push: 'Push-up', grip: 'Grip', pull: 'Pull', core: 'Core and balance' };
  var MOVES = {}, LADDER = { floor: [], squat: [], push: [], grip: [], pull: [], core: [] }, MOB = { hips: [], shoulders: [], spine: [], feet: [] };

  /* side: 1 = one whole side, then the other. alt: 1 = her words say to switch every rep, so it is never "each side":
     the dose counts both sides together, always even, and grows by one a side (step 2). */
  // m(ladder, id, name, type, start, max, equip, desc, cue, opts)
  function m(ladder, id, name, type, start, max, equip, desc, cue, o) {
    o = o || {};
    var mv = { id: id, name: name, ladder: ladder, type: type, start: start, max: max, equip: equip || 'none', desc: desc, cue: cue,
      perSide: !!o.side, alt: !!o.alt, step: o.alt ? 2 : STEP[type], sets: o.sets || 2, maxSets: o.maxSets || 3, loadable: !!o.load, bar: !!o.bar, win: o.win || null,
      flags: { footLoad: !!o.foot, floor: !!o.floor, shoulder: !!o.shoulder, hip: !!o.hip, back: !!o.back } };
    MOVES[id] = mv;
    if (LADDER[ladder]) { mv.rung = LADDER[ladder].length + 1; LADDER[ladder].push(id); }
    return mv;
  }
  function mob(area, id, name, type, dose, equip, desc, cue, o) {
    o = o || {};
    var mv = { id: id, name: name, ladder: 'mobility', area: area, rung: 0, type: type, start: dose, max: dose + (type === 'time' ? 20 : o.alt ? 8 : 4), equip: equip || 'none',
      desc: desc, cue: cue, perSide: !!o.side, alt: !!o.alt, step: o.alt ? 2 : STEP[type], sets: 1, maxSets: 1, loadable: false, bar: false, win: null, gentle: !!o.gentle,
      flags: { footLoad: !!o.foot, floor: !!o.floor, shoulder: !!o.shoulder, hip: !!o.hip, back: !!o.back } };
    MOVES[id] = mv; MOB[area].push(id); return mv;
  }

  /* ---- Floor to standing ---- */
  m('floor', 'floor_chair_kneel', 'Chair kneel-downs', 'reps', 3, 6, 'chair, mat', 'Hold the chair. Step one foot back and lower that knee to the mat. Press through the front foot and stand back up.', 'Tall chest, and let the chair take only as much weight as you need.', { side: 1, floor: 1 });
  m('floor', 'floor_chair_sit', 'Down to the floor with the chair', 'reps', 2, 5, 'chair, mat', 'Use the chair to lower yourself all the way down until you are sitting on the mat. Then use it to come back up to standing.', 'Go one knee at a time. There is no rush on the way down.', { floor: 1 });
  m('floor', 'floor_block_hands', 'Up from the floor, hands on blocks', 'reps', 2, 5, 'mat, 2 blocks', 'Sit on the mat with a block beside each hip. Press into the blocks, come to one knee, and stand.', 'Bring one foot forward and push the floor away.', { floor: 1 });
  m('floor', 'floor_two_hands', 'Up from the floor, two hands', 'reps', 2, 5, 'mat', 'Sit on the mat. Use both hands on the floor to come up to one knee, then stand. Come back down the same way.', 'Get your front foot flat before you stand.', { floor: 1 });
  m('floor', 'floor_one_hand', 'Up from the floor, one hand', 'reps', 4, 10, 'mat', 'Sit on the mat. Use only one hand on the floor to get up to standing. Switch hands each time.', 'Lean forward over your front foot, then rise.', { alt: 1, floor: 1 });
  m('floor', 'floor_nohands_kneel', 'Kneel to stand, no hands', 'reps', 3, 6, 'mat', 'Start on one knee with the other foot flat in front. Stand up without using your hands, then lower back down slowly.', 'Drive through the whole front foot.', { side: 1, floor: 1, hip: 1 });
  m('floor', 'floor_nohands', 'Floor to standing, no hands', 'reps', 2, 5, 'mat', 'Sit on the mat. Get all the way up to standing without putting a hand on the floor or on your legs.', 'Rock forward, find one knee, then stand tall.', { floor: 1, win: 'floorNoHands' });
  m('floor', 'floor_cross', 'Cross-legged sit to stand, light touch', 'reps', 2, 5, 'mat', 'Lower to a cross-legged seat and stand back up, touching the floor with just your fingertips.', 'Lean your chest forward as you rise.', { floor: 1, hip: 1 });
  m('floor', 'floor_getup_half', 'Half get-up with a weight', 'reps', 2, 5, 'mat, dumbbell', 'Lie on your back holding a weight straight up in one hand. Roll up to your elbow, then your hand, and sit tall. Reverse it slowly.', 'Eyes on the weight the whole time.', { side: 1, floor: 1, load: 1, shoulder: 1, back: 1 });
  m('floor', 'floor_getup', 'Full get-up with a weight', 'reps', 1, 4, 'mat, dumbbell', 'From lying down with a weight held up in one hand, get all the way to standing. Then return to the floor under control.', 'Every stage is its own pose. Pause at each one.', { side: 1, floor: 1, load: 1, shoulder: 1, back: 1 });
  m('floor', 'floor_cross_nohands', 'Cross-legged sit to stand, no hands', 'reps', 1, 5, 'mat', 'Lower to a cross-legged seat on the mat and stand back up with no hands at all.', 'Press the outer edges of your feet down and rise.', { floor: 1, hip: 1 });

  /* ---- Squat ---- */
  m('squat', 'squat_sts', 'Sit to stand', 'reps', 6, 12, 'chair', 'Sit near the front of the chair with feet flat. Lean forward a little and stand all the way up. Sit back down with control.', 'Reach your arms forward and push the floor away.');
  m('squat', 'squat_sts_slow', 'Slow sit to stand', 'reps', 5, 10, 'chair', 'Stand up from the chair, then take three full seconds to lower yourself back to the seat.', 'Count three on the way down. No plopping.');
  m('squat', 'squat_touch', 'Chair touch squat', 'reps', 5, 10, 'chair', 'Stand in front of the chair. Sit back until you lightly touch the seat, then stand straight back up without resting.', 'Hips go back first, as if closing a drawer.');
  m('squat', 'squat_body', 'Squat', 'reps', 6, 12, 'none', 'Feet a little wider than your hips. Sit down and back as low as feels good, then stand tall.', 'Knees follow your toes. Whole foot stays down.');
  m('squat', 'squat_pause', 'Pause squat', 'reps', 5, 10, 'none', 'Squat down and hold the bottom for two seconds before standing back up.', 'Stay tall through your chest during the pause.', { hip: 1 });
  m('squat', 'squat_goblet', 'Goblet squat', 'reps', 6, 12, 'dumbbell', 'Hold one weight at your chest with both hands. Squat down between your knees and stand back up.', 'Keep the weight close and elbows tucked.', { load: 1, back: 1 });
  m('squat', 'squat_split_chair', 'Split squat, hand on the chair', 'reps', 4, 8, 'chair', 'Stand side-on to the chair with one foot forward and one back. Lower your back knee toward the floor and rise.', 'Go straight down and up, like a lift.', { side: 1, foot: 1, hip: 1 });
  m('squat', 'squat_split', 'Split squat', 'reps', 5, 10, 'none', 'One foot forward and one back, no support. Lower the back knee toward the floor and press back up.', 'Most of your weight is on the front foot.', { side: 1, foot: 1, hip: 1 });
  m('squat', 'squat_stepback', 'Step-back lunge', 'reps', 5, 10, 'none', 'From standing, step one foot back and lower into a lunge. Push off and return to standing.', 'Step back softly and keep your chest lifted.', { side: 1, foot: 1, hip: 1 });
  m('squat', 'squat_goblet_slow', 'Slow goblet squat', 'reps', 6, 10, 'dumbbell', 'Hold a weight at your chest. Take three seconds down, pause for one, then stand.', 'Slow is what makes this one strong.', { load: 1, back: 1 });
  m('squat', 'squat_split_load', 'Weighted split squat', 'reps', 5, 10, 'dumbbells', 'Hold a weight in each hand at your sides and do your split squat.', 'Shoulders stay stacked over your hips.', { side: 1, foot: 1, hip: 1, load: 1 });
  m('squat', 'squat_single', 'One-leg sit to stand', 'reps', 2, 6, 'chair', 'Sit on the chair with one foot lifted. Stand up on the other leg alone, then lower back down slowly.', 'Lean forward and keep your knee steady.', { side: 1, foot: 1, hip: 1 });

  /* ---- Push-up ---- */
  m('push', 'push_wall', 'Wall push-up', 'reps', 6, 12, 'wall', 'Hands on the wall at chest height, feet a step back. Bend your elbows to bring your chest to the wall, then press away.', 'Body moves as one straight line.', { shoulder: 1 });
  m('push', 'push_wall_low', 'Wall push-up, feet further back', 'reps', 6, 12, 'wall', 'The same wall push-up with your feet two steps back, so you lean in more.', 'Elbows point back at an angle, not straight out.', { shoulder: 1 });
  m('push', 'push_counter', 'Counter push-up', 'reps', 5, 12, 'counter or dresser', 'Hands on a sturdy counter or dresser edge. Lower your chest to the edge and push back up.', 'Squeeze your seat so your hips do not sag.', { shoulder: 1 });
  m('push', 'push_chair', 'Chair push-up', 'reps', 4, 10, 'chair against a wall', 'Push the chair against a wall. Hands on the seat, feet back. Lower your chest to the seat and press up.', 'Make sure the chair cannot slide before you start.', { shoulder: 1 });
  m('push', 'push_knee_slow', 'Slow lower from the knees', 'reps', 3, 6, 'mat', 'Start at the top of a knee push-up. Take four seconds to lower your chest to the mat. Get back up any way you like.', 'The slow way down is the whole exercise.', { shoulder: 1, floor: 1 });
  m('push', 'push_knee', 'Knee push-up', 'reps', 3, 10, 'mat', 'Hands under your shoulders, knees on the mat. Lower your chest to the floor and push all the way up.', 'Straight line from knees to head.', { shoulder: 1, floor: 1, win: 'kneePushup' });
  m('push', 'push_knee_pause', 'Pause knee push-up', 'reps', 4, 10, 'mat', 'Knee push-up with a one second pause just above the floor.', 'Stay tight in the pause. Keep breathing.', { shoulder: 1, floor: 1 });
  m('push', 'push_slow', 'Slow lower from the toes', 'reps', 2, 5, 'mat', 'Start at the top of a full push-up on your toes. Take four seconds to lower to the mat, then reset from your knees.', 'Brace your middle before you start down.', { shoulder: 1, floor: 1 });
  m('push', 'push_full', 'Push-up', 'reps', 1, 8, 'mat', 'A full push-up on your toes. Chest to the floor, then press all the way up.', 'One strong line, head to heels.', { shoulder: 1, floor: 1, win: 'pushup' });
  m('push', 'push_full_pause', 'Pause push-up', 'reps', 3, 8, 'mat', 'A full push-up with a one second pause at the bottom.', 'Own the bottom, then push.', { shoulder: 1, floor: 1 });
  m('push', 'push_feet_up', 'Feet-raised push-up', 'reps', 3, 8, 'mat, chair', 'Feet on the chair seat, hands on the mat. Lower your chest to the floor and press up.', 'Chair against the wall so it stays put.', { shoulder: 1, floor: 1 });

  /* ---- Grip ---- */
  m('grip', 'grip_towel', 'Towel squeeze', 'time', 10, 20, 'small towel', 'Roll up a small towel. Squeeze it as hard as you can in one hand and hold.', 'Squeeze with every finger, pinky too.', { side: 1 });
  m('grip', 'grip_wring', 'Towel wring', 'reps', 6, 12, 'small towel', 'Hold a towel in both hands and wring it out, twisting as far as you can one way and then the other.', 'Slow, strong twists. Elbows stay by your sides.');
  m('grip', 'grip_hold', 'Weight hold', 'time', 20, 45, 'dumbbells', 'Stand tall holding a weight in each hand at your sides. Just hold them.', 'Shoulders down and back. Crush the handles.', { load: 1 });
  m('grip', 'grip_carry', 'Carry across the room', 'time', 30, 60, 'dumbbells', 'Hold a weight in each hand and walk slowly back and forth across your space.', 'Walk tall, like you own the place.', { load: 1 });
  m('grip', 'grip_suitcase', 'One-side carry', 'time', 20, 45, 'dumbbell', 'Carry a weight in one hand only and walk back and forth without leaning.', 'Stay level. Do not let the weight tip you.', { side: 1, load: 1 });
  m('grip', 'grip_pinch', 'Block pinch', 'time', 15, 30, 'yoga block', 'Pinch a yoga block between your fingers and thumb with a straight arm and hold it at your side.', 'Fingers flat, thumb pressing hard.', { side: 1 });
  m('grip', 'grip_bar_feet', 'Bar hold, feet on the floor', 'time', 10, 30, 'pull-up bar', 'Hold the bar and bend your knees to hang some of your weight from your hands, with your feet still on the floor.', 'Shoulders pulled down away from your ears.', { bar: 1, shoulder: 1 });
  m('grip', 'grip_bar_toes', 'Bar hold, toes touching', 'time', 10, 30, 'pull-up bar', 'Hang from the bar with only your toes lightly touching the floor.', 'Long arms, strong hands.', { bar: 1, shoulder: 1 });
  m('grip', 'grip_hang', 'Dead hang', 'time', 5, 20, 'pull-up bar', 'Hang from the bar with your feet off the floor.', 'Squeeze the bar and breathe.', { bar: 1, shoulder: 1 });
  m('grip', 'grip_hang_long', 'Long dead hang', 'time', 20, 45, 'pull-up bar', 'A full hang with your feet off the floor, held for as long as the timer says.', 'Relax your face. Let your hands do the work.', { bar: 1, shoulder: 1, win: 'hang30' });
  m('grip', 'grip_hang_shrug', 'Hanging shrugs', 'reps', 4, 10, 'pull-up bar', 'From a full hang, pull your shoulders down away from your ears and let them rise again, arms straight.', 'Small, strong movement. No swinging.', { bar: 1, shoulder: 1 });

  /* ---- Pull ---- */
  m('pull', 'pull_apart', 'Band pull-apart', 'reps', 8, 15, 'band', 'Hold a band in front of your chest with straight arms. Pull your hands apart until the band touches your chest.', 'Squeeze your shoulder blades together.', { load: 1 });
  m('pull', 'pull_row_seated', 'Seated band row', 'reps', 8, 15, 'band, chair', 'Sit tall with the band looped around your feet. Pull the ends to your ribs and return slowly.', 'Elbows brush your sides.', { load: 1 });
  m('pull', 'pull_row_bent', 'Bent-over row', 'reps', 8, 12, 'dumbbells', 'Hinge forward with a flat back, a weight in each hand. Pull the weights to your ribs and lower slowly.', 'Back stays long and still.', { load: 1, back: 1 });
  m('pull', 'pull_row_one', 'One-arm row', 'reps', 6, 12, 'dumbbell, chair', 'One hand on the chair seat, the other holding a weight. Pull the weight to your hip and lower it.', 'Lead with your elbow.', { side: 1, load: 1 });
  m('pull', 'pull_down_band', 'Band pull-down', 'reps', 8, 12, 'band', 'Hold the band overhead, hands wide. Pull it apart and down behind your head to your shoulders, then reach back up.', 'Chest proud, ribs down.', { load: 1, shoulder: 1 });
  m('pull', 'pull_row_slow', 'Slow one-arm row', 'reps', 6, 10, 'dumbbell, chair', 'One-arm row with a two second squeeze at the top and three seconds down.', 'Hold the squeeze like you mean it.', { side: 1, load: 1 });
  m('pull', 'pull_shrug_feet', 'Bar shrugs, feet down', 'reps', 5, 10, 'pull-up bar', 'Hold the bar with your feet on the floor and knees bent. Pull your shoulders down and back, then release.', 'Arms stay straight.', { bar: 1, shoulder: 1 });
  m('pull', 'pull_assist_feet', 'Foot-assisted pull-up', 'reps', 3, 8, 'pull-up bar, chair', 'Feet on the chair under the bar. Pull your chin up to the bar, using your legs only as much as you need.', 'Pull your elbows down to your pockets.', { bar: 1, shoulder: 1 });
  m('pull', 'pull_slow_lower', 'Slow lower from the top', 'reps', 1, 5, 'pull-up bar, chair', 'Step up so your chin is over the bar. Take your feet off and lower yourself as slowly as you can.', 'Fight for every inch on the way down.', { bar: 1, shoulder: 1 });
  m('pull', 'pull_band_assist', 'Band-assisted pull-up', 'reps', 2, 6, 'pull-up bar, band', 'Loop a band over the bar and put a foot or knee in it. Pull your chin over the bar and lower with control.', 'Start each rep from a strong hang.', { bar: 1, shoulder: 1 });
  m('pull', 'pull_full', 'Pull-up', 'reps', 1, 6, 'pull-up bar', 'From a full hang, pull your chin over the bar. Lower all the way down.', 'Chest up to the bar.', { bar: 1, shoulder: 1, win: 'pullup' });

  /* ---- Core and balance ---- */
  m('core', 'core_march', 'Seated march', 'reps', 8, 16, 'chair', 'Sit tall at the front of the chair without leaning back. Lift one knee, lower it, then the other.', 'Stay tall. Do not rock side to side.');
  m('core', 'core_deadbug_arms', 'Dead bug, arms only', 'reps', 6, 12, 'mat', 'Lie on your back with knees bent up over your hips. Reach one arm back overhead, then the other, keeping your back heavy on the mat.', 'Low back stays pressed down.', { floor: 1 });
  m('core', 'core_deadbug', 'Dead bug', 'reps', 10, 20, 'mat', 'On your back, arms up and knees over hips. Lower one arm and the opposite leg toward the floor, then switch.', 'Move slowly. Ribs stay down.', { alt: 1, floor: 1 });
  m('core', 'core_bird', 'Bird dog', 'reps', 10, 20, 'mat', 'On hands and knees, reach one arm forward and the opposite leg back. Hold for a breath and switch.', 'Imagine a cup of tea on your low back.', { alt: 1, floor: 1 });
  m('core', 'core_balance', 'One-leg stand by the chair', 'time', 10, 30, 'chair', 'Stand beside the chair and lift one foot. Use a fingertip on the chair only if you need it.', 'Stand tall through the top of your head.', { side: 1, foot: 1 });
  m('core', 'core_plank_knee', 'Knee plank', 'time', 10, 30, 'mat', 'Forearms and knees on the mat, body in one straight line from knees to head. Hold.', 'Tuck your tail and breathe.', { floor: 1, shoulder: 1 });
  m('core', 'core_side_knee', 'Side plank from the knees', 'time', 10, 25, 'mat', 'Lie on your side, propped on your forearm with knees bent. Lift your hips and hold.', 'Push the floor away with your forearm.', { side: 1, floor: 1, shoulder: 1 });
  m('core', 'core_plank', 'Plank', 'time', 10, 40, 'mat', 'Forearms and toes on the mat, body in one long line. Hold.', 'Squeeze everything, and keep breathing.', { floor: 1, shoulder: 1 });
  m('core', 'core_balance_reach', 'One-leg reach', 'reps', 4, 8, 'chair nearby', 'Stand on one leg. Hinge forward and reach both hands toward the chair seat, then stand back up tall.', 'Hips stay level as you tip.', { side: 1, foot: 1 });
  m('core', 'core_hollow', 'Hollow hold', 'time', 10, 30, 'mat', 'Lie on your back. Press your low back down, lift your shoulders and legs a little off the floor and hold.', 'If your back lifts, bend your knees.', { floor: 1 });
  m('core', 'core_side', 'Side plank', 'time', 10, 30, 'mat', 'On your side with legs straight, propped on your forearm. Lift your hips into one straight line and hold.', 'Hips high and stacked.', { side: 1, floor: 1, shoulder: 1 });

  /* ---- Mobility ---- */
  mob('hips', 'mob_hip_circles', 'Hip circles', 'reps', 6, 'chair', 'Hold the chair. Lift one knee and draw a big slow circle with it, out to the side and around.', 'Big, smooth circles.', { side: 1, gentle: 1 });
  mob('hips', 'mob_fig4', 'Seated figure four', 'time', 20, 'chair', 'Sit tall and rest one ankle on the opposite knee. Lean your chest forward until you feel the back of your hip.', 'Long back, soft breath.', { side: 1, gentle: 1 });
  mob('hips', 'mob_bridge', 'Bridge', 'reps', 8, 'mat', 'Lie on your back with knees bent. Press through your heels and lift your hips, then lower slowly.', 'Squeeze your seat at the top.', { floor: 1, gentle: 1 });
  mob('hips', 'mob_hipflexor', 'Kneeling hip stretch', 'time', 20, 'mat, chair', 'Kneel on one knee beside the chair with the other foot forward. Tuck your tail and ease your hips forward.', 'You should feel the front of the back hip.', { side: 1, floor: 1, hip: 1 });
  mob('hips', 'mob_9090', 'Hip switches', 'reps', 6, 'mat', 'Sit with knees bent and feet wide. Drop both knees to one side, then sweep them over to the other.', 'Sit as tall as you can.', { floor: 1, hip: 1 });
  mob('hips', 'mob_squat_hold', 'Supported deep squat', 'time', 15, 'chair', 'Hold the chair and sink into the deepest squat that feels good. Rest there and breathe.', 'Heels down, chest lifted.', { hip: 1 });
  mob('shoulders', 'mob_arm_circles', 'Arm circles', 'reps', 8, 'none', 'Stand tall. Draw big slow circles with both arms, forward and then backward.', 'Reach long through your fingertips.', { gentle: 1 });
  mob('shoulders', 'mob_reach', 'Reach up and breathe', 'reps', 6, 'none', 'Breathe in as you sweep your arms out and up overhead. Breathe out as they float back down.', 'Only as high as feels good.', { gentle: 1 });
  mob('shoulders', 'mob_wall_slide', 'Wall slides', 'reps', 8, 'wall', 'Back against the wall, arms in a goalpost shape. Slide your hands up overhead and back down.', 'Keep your ribs from flaring.', { gentle: 1 });
  mob('shoulders', 'mob_doorway', 'Doorway chest stretch', 'time', 20, 'doorway', 'Forearm on the door frame, elbow at shoulder height. Step through gently until your chest opens.', 'Ease in. No forcing.', { side: 1, shoulder: 1 });
  mob('shoulders', 'mob_thread', 'Thread the needle', 'reps', 5, 'mat', 'On hands and knees, slide one arm under your body and let that shoulder rest down. Then reach it up to the ceiling.', 'Follow your hand with your eyes.', { side: 1, floor: 1, shoulder: 1 });
  mob('spine', 'mob_catcow', 'Cat and cow', 'reps', 8, 'mat', 'On hands and knees, round your back up to the ceiling, then let it gently dip as you lift your chest.', 'Move with your breath.', { floor: 1, gentle: 1 });
  mob('spine', 'mob_twist', 'Seated twist', 'time', 15, 'chair', 'Sit tall. Turn to one side, holding the chair back, and breathe into the twist.', 'Grow taller, then turn.', { side: 1, gentle: 1 });
  mob('spine', 'mob_sidebend', 'Side bend', 'reps', 12, 'none', 'Stand with feet apart. Reach one arm up and over as you lean to the side, then switch.', 'Reach up before you reach over.', { alt: 1, gentle: 1 });
  mob('spine', 'mob_child', 'Child\'s pose', 'time', 30, 'mat', 'Kneel, sit back toward your heels and fold forward with your arms long in front of you.', 'Let your forehead rest.', { floor: 1, gentle: 1 });
  mob('spine', 'mob_openbook', 'Open book', 'reps', 6, 'mat', 'Lie on your side with knees bent and arms together in front. Open the top arm across to the other side like a book.', 'Knees stay stacked.', { side: 1, floor: 1 });
  mob('feet', 'mob_ankle', 'Ankle circles', 'reps', 8, 'chair', 'Sit and lift one foot. Draw slow circles with your toes, both directions.', 'Make the circle as big as you can.', { side: 1, gentle: 1 });
  mob('feet', 'mob_toes', 'Toe spreads', 'reps', 10, 'chair', 'Sit with bare feet flat. Spread your toes wide, then relax them.', 'Try to move each toe.', { gentle: 1 });
  mob('feet', 'mob_foot_roll', 'Foot roll', 'time', 30, 'chair, ball or bottle', 'Sit and roll the bottom of one foot slowly over a ball or a water bottle.', 'Gentle pressure only.', { side: 1, gentle: 1 });
  mob('feet', 'mob_calf_wall', 'Calf stretch at the wall', 'time', 20, 'wall', 'Hands on the wall, one foot back with the heel down. Lean in until you feel your calf.', 'Back heel stays heavy.', { side: 1 });
  mob('feet', 'mob_heel_raise', 'Heel raises', 'reps', 8, 'chair', 'Hold the chair. Rise up onto the balls of your feet, pause, and lower slowly.', 'Up for one, down for three.', { foot: 1 });

  var ACHE_AREA = Coach.ACHE_AREA;
  var ACHE_FLAG = { hip: 'hip', shoulder: 'shoulder', feet: 'footLoad', back: 'back' };
  var WINS = {
    floorNoHands: 'Up from the floor with no hands', kneePushup: 'First knee push-up', pushup: 'First full push-up',
    hang30: 'A 30 second hang', pullup: 'First pull-up', s10: '10 sessions', s25: '25 sessions', s50: '50 sessions', s100: '100 sessions'
  };
  var FLOWERS = ['daisy', 'tulip', 'rose', 'peony', 'sunflower', 'cosmos', 'poppy'];
  var DAY = 86400000, VER = 3;      // 3: the four alternating moves count both sides together, Hollow hold is out

  function newState() {
    var s = { v: VER, rev: 0, total: 0, lad: {}, ptr: 0, mobi: 0, nextKind: 'strength', lastT: 0, sessions: [], flowers: [], wins: {}, plan: [0, 0, 0, 0, 0, 0, 0], hasBar: false, preview: false, layout: 'auto' };
    TRACKS.forEach(function (t) { var mv = MOVES[LADDER[t][0]]; s.lad[t] = { rung: 0, dose: mv.start, sets: mv.sets, extra: 0, easy: 0 }; });
    return s;
  }
  /* Ladder order before version 2, so saved steps are found again by name, not by number. */
  var OLD_LADDER = {
    floor: ['floor_chair_kneel', 'floor_chair_sit', 'floor_block_hands', 'floor_two_hands', 'floor_one_hand', 'floor_nohands_kneel', 'floor_nohands', 'floor_cross', 'floor_getup_half', 'floor_getup', 'floor_cross_nohands'],
    pull: ['pull_apart', 'pull_row_seated', 'pull_row_bent', 'pull_row_one', 'pull_down_band', 'pull_row_slow', 'pull_shrug_feet', 'pull_assist_feet', 'pull_slow_lower', 'pull_band_assist', 'pull_full']
  };
  var OLD_GONE = { floor_cross: 'floor_nohands', floor_cross_nohands: 'floor_getup' };       // steps taken off the ladder: the nearest one below
  var KINDS = ['strength', 'movement', 'yoga', 'pilates', 'focus', 'gentle'], KEEP_W = ['gentle', 'long', 'floor', 'pushups', 'hands', 'hips', 'shoulders', 'feet'];
  function num(x, lo, hi, d) { x = Number(x); return isFinite(x) ? Math.min(hi, Math.max(lo, Math.floor(x))) : d; }
  /* Rebuild a state object from untrusted saved data. */
  function sanitize(raw) {
    var s = newState(); if (!raw || typeof raw !== 'object') return s;
    s.rev = num(raw.rev, 0, 1e9, 0); s.total = num(raw.total, 0, 1e6, 0); s.ptr = num(raw.ptr, 0, 5, 0); s.mobi = num(raw.mobi, 0, 1e6, 0);
    s.nextKind = raw.nextKind === 'movement' ? 'movement' : 'strength'; s.lastT = num(raw.lastT, 0, 1e14, 0);
    s.hasBar = !!raw.hasBar; s.preview = !!raw.preview; s.layout = ['auto', 'tv', 'phone'].indexOf(raw.layout) >= 0 ? raw.layout : 'auto';
    TRACKS.forEach(function (t) {
      var r = raw.lad && raw.lad[t]; if (!r) return;
      var was = raw.v >= 2 ? null : OLD_LADDER[t] && OLD_LADDER[t][num(r.rung, 0, 10, 0)], gone = was && OLD_GONE[was];
      if (gone) { var g = LADDER[t].indexOf(gone); s.lad[t] = { rung: g, dose: MOVES[gone].start, sets: MOVES[gone].sets, extra: 0, easy: 0 }; return; }
      var rung = was ? LADDER[t].indexOf(was) : num(r.rung, 0, LADDER[t].length - 1, 0), mv = MOVES[LADDER[t][rung]], dose = num(r.dose, 0, 999, 0);
      if (mv.alt) { if (!(raw.v >= 3) && dose <= mv.max / 2) dose *= 2; dose = 2 * Math.ceil(dose / 2); }      // older saves counted one side
      s.lad[t] = { rung: rung, dose: num(dose || mv.start, rung ? mv.start : 1, 999, mv.start), sets: num(r.sets, 1, 9, mv.sets), extra: num(r.extra, 0, 9999, 0), easy: num(r.easy, 0, 9, 0) }; if (r.since) s.lad[t].since = num(r.since, 0, 1e14, 0); if (r.bk) { s.lad[t].bk = num(r.bk, 0, 1e14, 0); s.lad[t].bn = num(r.bn, 0, 3, 0); }
      if (mv.off) settle(s.lad[t], t, below(t, rung));           // she stood on a step that is out now
    });
    if (Array.isArray(raw.sessions)) s.sessions = raw.sessions.slice(-400).map(function (x) { var r = { t: num(x && x.t, 0, 1e14, 0), kind: x && KINDS.indexOf(x.kind) >= 0 ? x.kind : 'strength', mins: num(x && x.mins, 0, 240, 0), n: num(x && x.n, 0, 40, 0), feel: ['easy', 'good', 'hard'].indexOf(x && x.feel) >= 0 ? x.feel : 'good' }; if (x && KEEP_W.indexOf(x.w) >= 0) r.w = x.w; if (x && KEYS.indexOf(x.id) > 0) r.id = x.id;
      if (x && x.tr) { r.tr = {}; TRACKS.forEach(function (t) { if (x.tr[t]) r.tr[t] = num(x.tr[t], 1, 9, 1); }); r.ez = Array.isArray(x.ez) ? x.ez.filter(function (t) { return TRACKS.indexOf(t) >= 0; }) : []; r.a = ACHE_FLAG[x.a] ? x.a : 'none'; r.e = x.e === 'low' ? 'low' : 'ok'; }
      return r; });
    if (raw.seen && typeof raw.seen === 'object') { s.seen = {}; Object.keys(raw.seen).forEach(function (k) { if (MOVES[k]) s.seen[k] = num(raw.seen[k], 0, 1e6, 0); }); }
    if (raw.t0) s.t0 = num(raw.t0, 0, 1e14, 0); else if (s.sessions.length && s.sessions[0].t) s.t0 = s.sessions[0].t;
    if (Array.isArray(raw.flowers)) s.flowers = raw.flowers.slice(-2000).map(function (f) { return { t: num(f && f.t, 0, 1e14, 0), k: num(f && f.k, 0, FLOWERS.length - 1, 0), s: num(f && f.s, 0, 99999, 0) }; });
    if (raw.wins && typeof raw.wins === 'object') Object.keys(WINS).forEach(function (k) { if (raw.wins[k]) s.wins[k] = num(raw.wins[k], 1, 1e14, 1); });
    if (Array.isArray(raw.plan)) s.plan = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return raw.plan[i] ? 1 : 0; });
    return s;
  }

  /* A move is open unless it is switched off, or waiting for its new recording (Cues[id].ok2). */
  function isOpen(id) { return !MOVES[id].off && (Coach.WAIT.indexOf(id) < 0 || !!(root.Cues && root.Cues[id] && root.Cues[id].ok2 === true)); }
  function maxRung(s, t) {            // highest rung she can use (bar moves need the bar up, and a gate needs one of its moves open)
    var L = LADDER[t], i, top = L.length - 1, g = Coach.GATE[t];
    if (g && !g.some(isOpen)) top = Math.min.apply(null, g.map(function (id) { return L.indexOf(id); })) - 1;
    if (!s.hasBar) for (i = 0; i <= top; i++) if (MOVES[L[i]].bar) { top = i - 1; break; }
    while (top > 0 && !isOpen(L[top])) top--;
    return Math.max(0, top);
  }
  /* The nearest open step under a ladder position. */
  function below(t, r) { r -= 1; while (r > 0 && !isOpen(LADDER[t][r])) r--; return Math.max(0, r); }
  /* Weeks to stay on a step before the next one opens. A closed step in between still adds half of its weeks. */
  function stayWeeks(t, from, to) { var w = Coach.PACE_WEEKS[t], n = w[from], i; for (i = from + 1; i < to; i++) n += w[i] / 2; return n; }
  /* Her step is closed: stand on an open one at its full dose, and count the weeks she already did, so no time is lost. */
  function settle(l, t, at) {
    var mv = MOVES[LADDER[t][at]], i; for (i = at; l.since && i < l.rung; i++) l.since = Math.max(1, l.since - Coach.PACE_WEEKS[t][i] * 7 * DAY);
    l.rung = at; l.dose = mv.max; l.sets = mv.maxSets; l.extra = 0; l.easy = 0;
  }
  function reach(s, t) { var r = Math.min(s.lad[t].rung, maxRung(s, t)); while (r > 0 && !isOpen(LADDER[t][r])) r--; return r; }   // the rung she really trains today
  function curMove(s, t) { return MOVES[LADDER[t][reach(s, t)]]; }
  function maxMoves(s) { return Math.min(13, 7 + Math.floor(s.total / 6)); }
  var TIME_N = { 10: 5, 15: 7, 20: 9, 30: 13 };
  function timeOptions(s) {
    var mm = maxMoves(s), out = [];
    [10, 15, 20, 30].forEach(function (T) { out.push({ mins: T, open: TIME_N[T] <= mm || T <= 15 }); });
    return out;
  }
  function defaultTime(s) { var o = timeOptions(s).filter(function (x) { return x.open; }); return o[o.length - 1].mins; }
  var LONGER = { 10: 15, 15: 20, 20: 30, 30: 40 };
  function movesFor(s, T, long) {
    if (long) return TIME_N[T] || 13;
    var mm = maxMoves(s), n = Math.min(TIME_N[T] || 7, mm);
    if (T === defaultTime(s)) n = Math.max(n, Math.min(mm, T === 30 ? 13 : TIME_N[{ 10: 15, 15: 20, 20: 30 }[T]] - 1)); // grows by one move every six sessions
    return Math.max(4, n);
  }
  function estSeconds(it) {
    var mv = MOVES[it.id], sides = mv.perSide ? 2 : 1;
    var work = mv.type === 'reps' ? it.dose * sides * 5 : it.dose * sides;
    return it.sets * (work + (mv.ladder === 'mobility' ? 15 : 45));
  }
  function item(id, dose, sets, o) { var it = { id: id, dose: dose, sets: sets, fb: 'good', track: (o && o.track) || null, note: (o && o.note) || '', extra: (o && o.extra) || 0, held: !!(o && o.held) }; return it; }
  function mobDose(s, mv) { return Math.min(mv.max, mv.start + Math.min(4, Math.floor(s.total / 12)) * mv.step); }
  function mid(mv) { return mv.alt ? 2 * Math.round((mv.start + mv.max) / 4) : Math.round((mv.start + mv.max) / 2); }      // a comfortable middle dose, even when she takes turns
  function pickMob(s, area, k, ache, used, warm) {
    var pool = MOB[area].filter(function (id) { var mv = MOVES[id]; return !used[id] && isOpen(id) && (!ache || ache === 'none' || !mv.flags[ACHE_FLAG[ache]]) && (ache !== 'feet' || !mv.flags.footLoad) && (!warm || !mv.flags.floor); });
    if (!pool.length) return null;
    var id = longest(s, pool); used[id] = 1; return id;
  }
  function longest(s, pool) { var seen = s.seen || {}; return pool.reduce(function (a, b) { return (seen[b] || 0) < (seen[a] || 0) ? b : a; }); }   // the one she has gone longest without
  function extraNote(mv, extra) {
    if (!extra) return '';
    var lv = Coach.LEVELS[mv.loadable ? 'load' : mv.type]; return 'Level +' + extra + ': ' + lv[(extra - 1) % lv.length];
  }

  var HELLO_BACK = 'Good to see you. Today starts a little gentler, then we pick up right where you were.';
  /* After more than two weeks away: true, so today is eased. After more than four, every ladder also steps back 1, 2 or 3 rungs, once. */
  function stepBack(s, now) {
    var gap = s.lastT ? (now - s.lastT) / DAY : 0, want = gap > 90 ? 3 : gap > 56 ? 2 : gap > 28 ? 1 : 0;
    if (want) TRACKS.forEach(function (t) {
      var q = s.lad[t], did = q.bk === s.lastT ? q.bn || 0 : 0, nr, mv; if (did >= want) return;
      nr = Math.max(0, reach(s, t) - (want - did)); while (nr > 0 && !isOpen(LADDER[t][nr])) nr--; mv = MOVES[LADDER[t][nr]];
      s.lad[t] = { rung: nr, dose: mv.start, sets: mv.sets, extra: 0, easy: 0, since: now - 14 * DAY, bk: s.lastT, bn: want };
    });
    return gap > 14;
  }

  /* Build today's session. opts: {energy:'low|ok|great', ache:'none|hip|shoulder|feet|back', mins, kind, long, now}. The screens call today() and workout() below. */
  function buildSession(s, opts) {
    opts = opts || {};
    var now = opts.now || Date.now(), ache = opts.ache || 'none', energy = opts.energy || 'ok';
    var kind = opts.kind || s.nextKind, T = opts.mins || defaultTime(s);
    var ok = timeOptions(s).filter(function (o) { return o.mins === T && o.open; }).length; if (!ok) T = defaultTime(s);
    if (opts.long) T = LONGER[defaultTime(s)]; else if (kind === 'movement') T = Math.min(T, 20);
    var n = movesFor(s, T, opts.long), back = stepBack(s, now);
    if (energy === 'low') n = Math.max(4, n - 1);
    var warmN = kind === 'movement' ? 3 : (n >= 12 ? 4 : n >= 9 ? 3 : 2), coolN = kind === 'movement' ? 2 : (n >= 13 ? 3 : n >= 11 ? 2 : 1);
    if (kind === 'movement' && n >= 10) { warmN = 4; coolN = 3; }
    var strN = Math.max(2, Math.min(TRACKS.length, n - warmN - coolN));
    if (kind === 'movement') strN = 0;
    var ease = opts.ease || Coach.recentEase(s, now);
    var items = [], used = {}, areas = ['hips', 'shoulders', 'spine', 'feet'], a0 = s.mobi % 4, i;
    // warm-up
    var soft = !!Coach.SOFT[ache], warmAreas = []; if (ache !== 'none' && !soft) warmAreas.push(ACHE_AREA[ache]);      // a hip, feet or back that ached lately is left alone in the warm-up
    for (i = 0; warmAreas.length < warmN; i++) { var ar = areas[(a0 + i) % 4]; if ((warmAreas.indexOf(ar) < 0 || i > 6) && !(soft && ar === ACHE_AREA[ache])) warmAreas.push(ar); }
    warmAreas.forEach(function (ar, k) {
      var id = pickMob(s, ar, k, ache, used, true) || pickMob(s, 'spine', k, ache, used, true); if (!id) return;
      var mv = MOVES[id]; items.push(item(id, mobDose(s, mv), 1, { note: (ache !== 'none' && ar === ACHE_AREA[ache]) ? 'A little extra care for today.' : '' }));
    });
    // strength, rotating through the ladders
    var picks = [], tries = 0, p = s.ptr;
    while (picks.length < strN && tries < TRACKS.length) {
      var t = TRACKS[p % TRACKS.length]; p++; tries++;
      var l = s.lad[t], mv = curMove(s, t), dose = l.dose, sets = l.sets, note = '', held = false, top = reach(s, t), capped = l.rung > top;
      if (capped) { dose = mv.max; sets = mv.maxSets; }
      if (ease.rest[t] || ease.hold[t]) { sets = Math.max(1, sets - 1); held = true; note = ease.rest[t] ? Coach.EASE.say.lighter.replace('{when}', ease.when) : Coach.EASE.say.easedSet; }
      var flag = ache !== 'none' && mv.flags[ACHE_FLAG[ache]];
      if (flag) {                                  // find a kinder rung on the same ladder
        var alt = null, r;
        for (r = top - 1; r >= 0; r--) { var c = MOVES[LADDER[t][r]]; if (isOpen(c.id) && !c.flags[ACHE_FLAG[ache]]) { alt = c; break; } }
        if (!alt) continue;                        // nothing kind on this ladder today, move along
        mv = alt; dose = mid(alt); sets = Math.max(1, alt.sets - 1); note = 'Swapped to go easy on your ' + (ache === 'feet' ? 'feet' : ache) + ' today.'; held = true;
      }
      if (back && !held) { dose = Math.max(mv.start, dose - 2 * mv.step); sets = Math.max(1, sets - 1); note = 'Eased back a touch for today.'; held = true; }
      if (energy === 'low' && !held) { sets = Math.max(1, sets - 1); note = 'One set lighter since energy is low.'; }
      if (kind === 'movement' && !held) { sets = Math.max(1, Math.min(sets, 2)); }
      if (soft && !flag && (t === 'squat' || t === 'floor')) sets = Math.max(1, sets - 1);        // legs one set lighter while a joint settles
      var ex = (!held && !flag) ? l.extra : 0;
      picks.push(item(mv.id, Math.max(held ? mv.start : Math.min(mv.start, l.dose), Math.min(dose, mv.max)), sets, { track: t, note: note || extraNote(mv, ex), extra: ex, held: held }));
    }
    if (kind === 'movement') { var bal = ache === 'none' || ache === 'shoulder' || ache === 'back'; if (bal) items.push(item('core_balance', Math.min(30, 10 + 5 * Math.floor(s.total / 12)), 1, { held: true })); }
    for (i = 0; i < 40 && items.length + picks.length + coolN < (opts.long ? 16 : 13) && Coach.honestMins(api, items.concat(picks)) + coolN < T - 2; i++) { var fid = pickMob(s, areas[(a0 + i) % 4], i, ache, used); if (fid) items.push(item(fid, mobDose(s, MOVES[fid]), 1)); }
    items = items.concat(picks);
    // cool-down
    for (i = 0; i < coolN; i++) {
      var ca = ['spine', 'hips', 'shoulders', 'feet'][(a0 + i + 1) % 4], cid = null, pool = MOB[ca].concat(MOB.spine).filter(function (id) { var x = MOVES[id]; return x.gentle && !used[id] && isOpen(id) && (ache === 'none' || !x.flags[ACHE_FLAG[ache]]); });
      if (pool.length) { cid = longest(s, pool); used[cid] = 1; items.push(item(cid, mobDose(s, MOVES[cid]), 1, { note: 'Slow down and breathe.' })); }
    }
    if (ease.setsOff) picks.forEach(function (it) { it.sets = Math.max(1, it.sets - 1); });
    items = Coach.kindFirst(api, Coach.arrange(api, items), ache);
    for (i = 0; i < 24 && Coach.honestMins(api, items) > T + 2; i++) {          // too long: take a set off the biggest one, then drop the last strength move
      var big = picks.filter(function (it) { return it.sets > 1 && items.indexOf(it) >= 0; }).sort(function (a, b) { return b.sets - a.sets || Coach.honestMins(api, [b]) - Coach.honestMins(api, [a]); })[0];
      if (big) big.sets -= 1; else { var inn = picks.filter(function (it) { return items.indexOf(it) >= 0; }); if (inn.length <= 2) break; items.splice(items.indexOf(inn[inn.length - 1]), 1); p = TRACKS.indexOf(inn[inn.length - 1].track); }
    }
    return { kind: kind, mins: Coach.honestMins(api, items), why: '', askedMins: T, ache: ache, energy: energy, items: items, back: !!back, ptrAfter: p % TRACKS.length,
      message: back ? HELLO_BACK : '' };
  }

  /* Change the move in a session slot: dir -1 easier, +1 harder. Updates the ladder so it sticks. */
  function shift(s, it, dir, now) {
    var mv = MOVES[it.id], t = mv.ladder;
    if (!LADDER[t]) {                                         // mobility: just nudge the dose
      it.dose = Math.max(mv.step * (mv.type === 'time' ? 2 : 3), it.dose + dir * mv.step * 2); return it;
    }
    var idx = LADDER[t].indexOf(it.id), ni = idx + dir, top = maxRung(s, t), low = mv.type === 'time' ? 5 : mv.step;
    while (ni > 0 && ni <= top && !isOpen(LADDER[t][ni])) ni += dir;
    if (it.held) {                                             // a swap for today only: change today, never her saved level
      if (dir > 0) { it.dose = Math.min(mv.max, it.dose + mv.step); return it; }
      it.dose = Math.max(low, it.dose - mv.step); it.sets = Math.max(1, it.sets - 1); return it;
    }
    if (dir < 0) it.eased = true;
    if (ni < 0) { it.dose = Math.max(low, it.dose - mv.step); it.sets = Math.max(1, it.sets - 1); s.lad[t].dose = it.dose; s.lad[t].sets = it.sets; it.held = true; return it; }
    if (ni > top) { s.lad[t].extra += 1; it.extra = s.lad[t].extra; it.note = extraNote(mv, it.extra); return it; }
    var nm = MOVES[LADDER[t][ni]];
    s.lad[t] = { rung: ni, dose: dir > 0 ? nm.start : mid(nm), sets: nm.sets, extra: 0, easy: 0 }; if (dir > 0) s.lad[t].since = now || Date.now();
    it.id = nm.id; it.dose = s.lad[t].dose; it.sets = nm.sets; it.track = t; it.note = dir > 0 ? 'Stepped up. Nice.' : 'Stepped down a rung. Smart.'; it.extra = 0; it.held = false; it.shifted = true;
    return it;
  }
  /* Kinder-on-the-feet swap for a foot-loading move. */
  function footSwap(s, it) {
    var mv = MOVES[it.id], t = mv.ladder, r;
    if (!mv.flags.footLoad) return it;
    if (LADDER[t]) for (r = LADDER[t].indexOf(it.id) - 1; r >= 0; r--) { var c = MOVES[LADDER[t][r]]; if (isOpen(c.id) && !c.flags.footLoad) { it.id = c.id; it.dose = mid(c); it.sets = Math.max(1, c.sets - 1); it.held = true; it.note = 'Swapped to go easy on your feet.'; return it; } }
    it.id = 'mob_ankle'; it.dose = MOVES.mob_ankle.start; it.sets = 1; it.held = true; it.note = 'Swapped to go easy on your feet.'; return it;
  }

  function advance(s, t, fb, now) {
    var l = s.lad[t], top = maxRung(s, t), at = reach(s, t), mv = MOVES[LADDER[t][at]], st = mv.step, up = at + 1;
    if (l.rung > top) return;                                  // the bar is down for now, or a recording is missing: keep her place
    if (l.rung !== at) settle(l, t, at);
    while (up < top && !isOpen(LADDER[t][up])) up++;
    if (fb === 'hard') { l.easy = 0; if (l.dose > mv.start) l.dose -= st; else if (l.sets > 1) { l.sets -= 1; } return; }
    l.easy = fb === 'easy' ? l.easy + 1 : 0;
    l.dose += st * (fb === 'easy' || l.rung < 3 ? 2 : 1); if (l.rung < 3 && l.dose > mv.max && l.dose < mv.max + 2 * st && l.dose - 2 * st < mv.max) l.dose = mv.max;
    var jump = l.easy >= 2 && l.dose >= (mv.start + mv.max) / 2;
    if (l.dose > mv.max || jump) {
      if (l.sets < mv.maxSets && !jump && l.rung > 2) { l.sets += 1; l.dose = Math.max(mv.start, Math.round((mv.start + mv.max) / 2 / st) * st - st); }
      else if (l.rung < top && now - (l.since || s.t0 || now) < stayWeeks(t, l.rung, up) * 7 * DAY) { l.dose = mv.max; l.easy = 0; }   // ready, but let the joints catch up
      else if (l.rung < top) { l.since = now; var nm = MOVES[LADDER[t][up]]; l.rung = up; l.dose = nm.start; l.sets = nm.sets; l.extra = 0; l.easy = 0; }
      else { l.extra += 1; l.dose = mv.start + st; l.sets = mv.sets; l.easy = 0; }   // top of what she can reach: keep climbing by load and tempo
    }
  }

  /* Record a finished session. done = { full: [indexes], part: [indexes] }, the honest record:
       full = every set, every rep or second, and both sides really finished. part = some of it. In neither = skipped or only looked at.
       An index in both counts as part. A plain array is read as full. Left out = all fully done (preview and tests).
     Only full raises a level or gives a win. Returns { wins, flower, leveled }, or null (and changes nothing) when nothing was done. */
  function complete(s, sess, feel, now, done) {
    now = now || Date.now(); var wins = [], leveled = [], all = sess.items.map(function (x, i) { return i; });
    var part = done && !Array.isArray(done) && done.part || [], full = (!done ? all : Array.isArray(done) ? done : done.full || []).filter(function (i) { return part.indexOf(i) < 0; });
    var kept = sess.items.filter(function (it, i) { it.part = part.indexOf(i) >= 0; return it.part || full.indexOf(i) >= 0; });
    if (!kept.length) return null;
    var climb = Coach.weeklyRate(s, now, 1) > Coach.HOLD_AT;      // twice a week or less lately: hold every level where it is
    kept.forEach(function (it) {
      var mv = MOVES[it.id], t = mv.ladder; if (!LADDER[t]) return;
      var fb = it.fb || 'good', was = s.lad[t].rung;
      if (fb !== 'hard' && !it.part) {
        var w = mv.win;
        if (w === 'hang30' && it.dose < 30) w = null;
        if (w && !s.wins[w]) { s.wins[w] = now; wins.push(w); }
      }
      if (it.shifted && fb === 'good') return;            // she just changed rungs: start counting next time
      if (it.held || it.part || sess.energy === 'low') return;   // swapped, eased, half done or a tired day: hold her level
      if (!climb && fb !== 'hard') return;
      advance(s, t, fb, now); if (s.lad[t].rung > was) leveled.push(t);
    });
    s.total += 1; s.ptr = sess.ptrAfter; s.mobi += 1; s.lastT = now; s.nextKind = sess.kind === 'strength' ? 'movement' : 'strength';
    var mins = kept.length < sess.items.length || part.length ? Math.max(1, Math.round(kept.reduce(function (a, it) { return a + Coach.honestSecs(api, [it]) * (it.part ? .5 : 1); }, 0) / 60)) : sess.mins;
    var rec = { t: now, kind: sess.kind, mins: Math.min(mins, sess.mins), n: kept.length, feel: feel || 'good' }; if (sess.w) rec.w = sess.w;
    rec.id = KEYS.indexOf(sess.key) > 0 ? sess.key : keyOf(sess);
    rec.tr = {}; rec.ez = []; rec.a = sess.told === false ? 'none' : sess.ache || 'none'; rec.e = sess.energy === 'low' ? 'low' : 'ok'; s.seen = s.seen || {}; s.t0 = s.t0 || now;
    kept.forEach(function (it) { var g = it.track; if (g) { rec.tr[g] = it.sets; if (it.eased) rec.ez.push(g); } else s.seen[it.id] = s.total; });
    s.sessions.push(rec);
    if (s.sessions.length > 400) s.sessions = s.sessions.slice(-400);
    var flower = { t: now, k: (s.total * 3 + (sess.kind === 'movement' ? 1 : 0)) % FLOWERS.length, s: (s.total * 7919) % 99991 };
    s.flowers.push(flower);
    [10, 25, 50, 100].forEach(function (k) { if (s.total >= k && !s.wins['s' + k]) { s.wins['s' + k] = now; wins.push('s' + k); } });
    s.rev += 1;
    return { wins: wins, flower: flower, leveled: leveled };
  }

  /* ---------- what the screens call: today, a chosen workout, the tiles, the week ---------- */
  var KEYS = ['today', 'strength', 'movement', 'yoga', 'pilates', 'gentle', 'long', 'floor', 'pushups', 'hands', 'hips', 'shoulders', 'feet'];
  var ABOUT = {
    today: ["Today's pick", 'What the plan has ready for you', ''],
    strength: ['Strength', 'Legs, arms, grip and getting up off the floor', 'squat_sts'],
    movement: ['Stretch and move', 'Loosen up and find your balance', 'mob_sidebend'],
    yoga: ['Yoga', Coach.FLOWS.yoga.sub, 'yoga_warrior2'],
    pilates: ['Pilates', Coach.FLOWS.pilates.sub, 'pil_hundred'],
    gentle: ['Short and gentle', 'Ten soft minutes for a tired day', 'mob_child'],
    long: ['A longer one', 'For a day with time to spare', 'mob_reach'],
    floor: [Coach.FOCUS.floor.name, Coach.FOCUS.floor.sub, 'floor_two_hands'],
    pushups: [Coach.FOCUS.pushups.name, Coach.FOCUS.pushups.sub, 'push_knee'],
    hands: [Coach.FOCUS.hands.name, Coach.FOCUS.hands.sub, 'grip_wring'],
    hips: [Coach.FOCUS.hips.name, Coach.FOCUS.hips.sub, 'mob_hip_circles'],
    shoulders: [Coach.FOCUS.shoulders.name, Coach.FOCUS.shoulders.sub, 'mob_wall_slide'],
    feet: [Coach.FOCUS.feet.name, Coach.FOCUS.feet.sub, 'mob_foot_roll']
  };
  function keyOf(x) { return KEYS.indexOf(x.id) > 0 ? x.id : KEYS.indexOf(x.w) > 0 ? x.w : KEYS.indexOf(x.kind) > 0 ? x.kind : 'strength'; }   // old records have no id
  function lastDone(s, key, o) {
    if (key === 'today') key = planKey(s, (o && o.now) || Date.now());
    for (var i = s.sessions.length - 1; i >= 0; i--) if (keyOf(s.sessions[i]) === key) return s.sessions[i].t;
    return 0;
  }
  function weekStart(t) { var d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()).getTime(); }   // Sunday, local midnight
  /* The weekly goal grows only as she meets it: 4 weeks at 3, 6 at 4, 8 at 5, 10 at 6, then every day. */
  var GOAL_STEPS = { 3: 4, 4: 6, 5: 8, 6: 10 };
  function weekGoal(s, o) {
    var ws = weekStart((o && o.now) || Date.now()), by = {}, goal = 3, hits = 0;
    s.sessions.forEach(function (x) { var w = weekStart(x.t); by[w] = (by[w] || 0) + 1; });
    Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).forEach(function (w) {
      if (w < ws && by[w] >= goal) { hits += 1; if (GOAL_STEPS[goal] && hits >= GOAL_STEPS[goal]) { goal += 1; hits = 0; } }
    });
    return { goal: goal, count: by[ws] || 0, met: (by[ws] || 0) >= goal };
  }
  function planKey(s, now) { return Coach.dayPlan(s, weekGoal(s, { now: now }).goal, now).kind; }
  /* The one builder behind every workout. */
  var TIRED_SKIP = ['yoga_warrior2', 'yoga_down_dog', 'pil_leg_stretch', 'pil_swim'];
  function make(s, key, o, picked) {
    o = o || {}; var now = o.now || Date.now(), say = Coach.EASE.say, ease = Coach.recentEase(s, now), back = stepBack(s, now), told = ACHE_FLAG[o.ache] ? o.ache : '', ache = told || ease.ache || 'none', low = o.energy === 'low', x, kind = key;
    if (key === 'long') kind = ease.noStrength ? 'movement' : 'strength';
    var opt = { now: now, energy: low ? 'low' : 'ok', ache: ache, back: back, ease: ease, kind: kind, mins: o.mins || (low && key !== 'long' ? 10 : 0), long: key === 'long' };
    function build(a) { opt.ache = a; return Coach.FOCUS[key] ? Coach.buildFocus(api, s, key, opt) : Coach.FLOWS[key] || key === 'gentle' ? Coach.buildFlow(api, s, key, opt) : buildSession(s, opt); }
    function same(a, b) { function g(y) { return y.items.map(function (it) { return it.id + it.dose + 'x' + it.sets; }).join(); } return g(a) === g(b); }
    var plain = ache === 'none' ? null : build('none'), soft = told && Coach.SOFT[told], kinder; x = plain ? soft ? Coach.soften(api, s, plain, key, told, opt) : build(ache) : build('none');
    kinder = !!plain && !same(plain, x);                     // did the ache really change anything
    x.key = key; x.name = ABOUT[key][0]; x.w = Coach.FOCUS[key] || key === 'gentle' || key === 'long' ? key : ''; x.told = !!told; x.back = back; x.message = back ? HELLO_BACK : '';
    var worked = x.items.filter(function (it) { return it.track && !back && ease.rest[it.track]; }).length, eased = x.items.filter(function (it) { return it.track && ease.hold[it.track]; }).length;
    x.why = soft ? Coach.softWhy(key, kind, told) : told && kinder && !back ? say.shoulder : back ? '' : !picked && ease.gentle ? ease.why : worked ? say.lighter.replace('{when}', ease.when) : ease.setsOff && x.items.some(function (it) { return it.track; }) ? say.big
      : !told && ease.ache && kinder ? say.ache.replace('{ache}', ease.ache) : !picked && ease.noStrength ? say.rest.replace('{when}', ease.when) : eased ? say.eased : '';
    if (low && !told && !back && (key === 'yoga' || key === 'pilates' || key === 'gentle')) {      // a tired day is shorter on the mat too: the hardest poses rest with her
      var softer = x.items.filter(function (it) { return TIRED_SKIP.indexOf(it.id) < 0; });
      if (softer.length < x.items.length) { x.items = softer; x.mins = Coach.honestMins(api, softer); x.why = 'A little shorter today: the harder poses are resting too.'; }
    }
    if (told === 'shoulder' && x.items.length > 1 && x.items[0].id === 'mob_arm_circles') { var first = x.items[0]; x.items[0] = x.items[1]; x.items[1] = first; }      // a sore shoulder never goes first
    return x;
  }
  function today(s, o) { o = o || {}; var now = o.now || Date.now(); return make(s, planKey(s, now), o, false); }
  function workout(s, key, o) { return key === 'today' || KEYS.indexOf(key) < 0 ? today(s, o) : make(s, key, o, true); }
  function still(x) { var a = x.kind === 'strength' && x.items.filter(function (it) { return it.track; })[0]; return a && x.key !== 'long' ? a.id : ABOUT[x.key][2]; }   // a real move from the session, so two strength days do not look alike
  function workouts(s, o) {
    o = o || {};
    return KEYS.map(function (k) {
      var x = workout(s, k, { now: o.now });
      return { key: k, name: ABOUT[k][0], sub: k === 'today' ? x.name : ABOUT[k][1], mins: x.mins, last: lastDone(s, x.key), still: k === 'today' ? still(x) : ABOUT[k][2] };
    });
  }
  /* Sunday to Saturday. The past is what she did, today is today(), the days ahead play the plan forward on a copy, as if she follows it. */
  function week(s, o) {
    var now = (o && o.now) || Date.now(), ws = new Date(weekStart(now)), dow = new Date(now).getDay(), out = [], c = null, i;
    function mid(i) { return new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i).getTime(); }
    function fill(d, x) { d.rest = false; d.kind = x.kind; d.key = x.key; d.name = x.name; d.mins = x.mins; d.still = still(x); }
    for (i = 0; i < 7; i++) {
      var from = mid(i), to = mid(i + 1), d = { day: i, date: from, today: i === dow, past: i < dow, done: false, rest: true, optional: false, kind: '', key: '', name: 'Rest', mins: 0, still: '' }, x, plan, t;
      var did = s.sessions.filter(function (r) { return r.t >= from && r.t < to; });
      if (did.length) {
        var main = did.slice().sort(function (a, b) { return b.mins - a.mins; })[0], k = keyOf(main);
        d.done = true; d.rest = false; d.kind = main.kind; d.key = k; d.name = ABOUT[k][0]; d.mins = did.reduce(function (a, r) { return a + r.mins; }, 0); d.still = ABOUT[k][2];
      } else if (i >= dow) {
        if (!c) c = sanitize({ v: VER, total: s.total, ptr: s.ptr, mobi: s.mobi, lastT: s.lastT, t0: s.t0, hasBar: s.hasBar, lad: s.lad, seen: s.seen, sessions: s.sessions });
        t = i === dow ? now : clock(s, now, mid(i)); plan = Coach.dayPlan(c, weekGoal(c, { now: t }).goal, t);
        if (i === dow || !plan.rest) { x = today(c, { now: t }); fill(d, x); }
        if (i === dow) d.optional = plan.rest;
        if (!plan.rest) complete(c, x, 'good', t);
      }
      out.push(d);
    }
    return out;
  }
  /* The time of day she usually starts, on another date: the later of now and her last session. */
  function clock(s, now, day) { var a = new Date(now), b = new Date(s.lastT || now), h = Math.max(a.getHours() * 60 + a.getMinutes(), b.getHours() * 60 + b.getMinutes()); return new Date(day).setHours(0, h, 0, 0); }

  function doseText(it) {
    var mv = MOVES[it.id], side = mv.perSide ? ' each side' : mv.alt ? ', taking turns' : '';
    var one = mv.type === 'reps' ? it.dose + (it.dose === 1 ? ' rep' : ' reps') : it.dose + ' seconds';
    return (it.sets > 1 ? it.sets + ' sets of ' : '') + one + side;
  }
  function tempoText(it) {
    var mv = MOVES[it.id];
    if (mv.ladder === 'mobility') return 'Slow and easy. No rest needed.';
    if (mv.type === 'time') return it.sets > 1 ? 'Rest about 30 seconds between holds.' : 'One steady hold.';
    return (it.sets > 1 ? 'Rest about 30 seconds between sets. ' : '') + (mv.tap ? 'No rush. Press OK when the set is done.' : mv.pace > 4 ? 'Slow and steady, about ' + mv.pace + ' seconds each.' : 'Smooth reps, about two seconds each way.');
  }
  function tooLightText(it) {
    var mv = MOVES[it.id], what = /band/.test(mv.equip) ? 'resistance bands' : 'weights';
    return 'Hi honey, good news: my ' + what + ' are getting too light for ' + mv.name.toLowerCase() + '. Could you get me the next size up? Love, Mom';
  }
  function ladderView(s) {
    return TRACKS.map(function (t) {
      var l = s.lad[t], at = reach(s, t), mv = curMove(s, t), ahead = LADDER[t].slice(at + 1), next = ahead.filter(isOpen)[0] || ahead[0];
      return { track: t, name: TRACK_NAMES[t], rung: at + 1, of: LADDER[t].length, move: mv.name,
        dose: doseText({ id: mv.id, dose: Math.min(l.dose, mv.max), sets: l.sets }), extra: l.extra,
        next: next ? MOVES[next].name + (MOVES[next].bar && !s.hasBar ? ' (needs the pull-up bar)' : '') : 'Top of the ladder. Now it grows by weight and tempo.' };
    });
  }
  function score(s) {            // progress in small steps: a rung is worth 100, a set is worth one full run of doses
    return TRACKS.reduce(function (a, t) {
      var l = s.lad[t], mv = MOVES[LADDER[t][l.rung]], st = mv.step, span = Math.round((mv.max - mv.start) / st) + 1;
      return a + (l.rung + l.extra) * 100 + (l.sets - 1) * span + Math.round((Math.min(l.dose, mv.max + st) - mv.start) / st);
    }, 0);
  }
  /* Preview only: run n simulated sessions, gapDays apart. */
  function simulate(s, n, gapDays, rnd) {
    var t = s.lastT || Date.now(); rnd = rnd || Math.random;
    for (var i = 0; i < n; i++) {
      t += (gapDays || 2) * DAY; var sess = today(s, { now: t });
      sess.items.forEach(function (it) { var r = rnd(); it.fb = r < .22 ? 'easy' : r < .92 ? 'good' : 'hard'; });
      complete(s, sess, 'good', t);
    }
    s.preview = true; return s;
  }

  var api = { MOVES: MOVES, LADDER: LADDER, MOB: MOB, TRACKS: TRACKS, TRACK_NAMES: TRACK_NAMES, WINS: WINS, FLOWERS: FLOWERS,
    today: today, workout: workout, workouts: workouts, lastDone: lastDone, week: week, weekGoal: weekGoal, KEYS: KEYS, isOpen: isOpen, reach: reach, extraNote: extraNote,
    newState: newState, sanitize: sanitize, buildSession: buildSession, complete: complete, shift: shift, footSwap: footSwap, timeOptions: timeOptions, defaultTime: defaultTime,
    maxMoves: maxMoves, mobDose: mobDose, mid: mid, maxRung: maxRung, curMove: curMove, doseText: doseText, tempoText: tempoText, tooLightText: tooLightText, ladderView: ladderView, estSeconds: estSeconds, score: score, simulate: simulate };
  Coach.install(api);
  root.Program = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
