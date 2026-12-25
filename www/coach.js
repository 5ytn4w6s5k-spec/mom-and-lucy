/* Yoga, Pilates, focus workouts, the week, and easing off. Data first, then small helpers. No DOM.
   Loads before program.js, which calls install() itself. */
(function (root) {
  'use strict';

  /* ---------- 1. New moves. pace = seconds one rep really takes (or one breath cycle). Alternating moves are not "each side".
     off: 1 = kept here but never put in a session (deep rounding of the back, until we know her bones are strong). ---------- */
  var FLOW_MOVES = [
    { id: 'yoga_down_dog', style: 'yoga', area: 'spine', name: 'Downward dog', type: 'time', start: 15, max: 40, equip: 'mat', foot: 1, shoulder: 1, floor: 1,
      desc: 'From hands and knees, tuck your toes and lift your hips up and back with your knees bent. Breathe there, then lower your knees.', cue: 'A long back matters more than straight legs.' },
    { id: 'yoga_cobra', style: 'yoga', area: 'spine', name: 'Low cobra', type: 'reps', start: 4, max: 8, pace: 7, equip: 'mat', back: 1, floor: 1,
      desc: 'Lie face down with your hands under your shoulders. Breathe in and lift your chest a little, then breathe out and lower.', cue: 'Let your back do the lifting and keep your hands light.' },
    { id: 'yoga_warrior2', style: 'yoga', area: 'hips', name: 'Warrior two', type: 'time', start: 15, max: 40, equip: 'mat', side: 1, foot: 1, hip: 1, shoulder: 1,
      desc: 'Step your feet wide, turn one foot out and bend that knee over your ankle. Reach both arms long and look past your front hand.', cue: 'Front knee points the same way as your toes.' },
    { id: 'yoga_tree', style: 'yoga', area: 'hips', name: 'Tree, hand on the chair', type: 'time', start: 10, max: 30, equip: 'chair', side: 1, foot: 1, hip: 1,
      desc: 'Stand beside the chair with one hand on its back. Rest your other foot on the inside of your standing calf and breathe.', cue: 'Foot on the calf or the ankle, never on the knee.' },
    { id: 'yoga_fold', style: 'yoga', area: 'spine', name: 'Forward fold, hands on blocks', type: 'time', start: 15, max: 35, equip: 'mat, 2 blocks', back: 1,
      desc: 'Tip forward from your hips with soft knees until your hands rest on the two blocks. Breathe, then come up slowly with your hands on your thighs.', cue: 'Bend your knees as much as you like and keep your back long.' },
    { id: 'yoga_lunge_reach', style: 'yoga', area: 'hips', name: 'Low lunge and reach', type: 'reps', start: 3, max: 6, pace: 8, equip: 'mat', side: 1, hip: 1, shoulder: 1, floor: 1,
      desc: 'Kneel with one foot forward and both hands on your front thigh. Breathe in and reach both arms up, then breathe out and bring them down.', cue: 'Tuck your tail before you reach.' },
    { id: 'yoga_seated_fold', style: 'yoga', area: 'spine', name: 'Seated forward fold', type: 'time', start: 20, max: 45, equip: 'mat', back: 1, floor: 1,
      desc: 'Sit with your legs long and your knees soft. Tip forward from your hips and rest your hands on your shins.', cue: 'Reach your chest forward and keep your back long.' },
    { id: 'yoga_rest', style: 'yoga', area: 'spine', name: 'Rest', type: 'time', start: 45, max: 120, equip: 'mat', floor: 1, gentle: 1,
      desc: 'Lie on your back and let your arms and legs go heavy. Close your eyes and breathe slowly.', cue: 'When you are ready, roll to one side and push up with your hands.' },

    { id: 'pil_hundred', style: 'pilates', area: 'spine', name: 'The hundred, head down', type: 'time', start: 20, max: 60, equip: 'mat', floor: 1,
      desc: 'Lie on your back with your knees over your hips and your head resting down. Pump your long arms in small beats while you breathe.', cue: 'If your back lifts off the mat, put your feet down.' },
    { id: 'pil_halfroll', off: 1, style: 'pilates', area: 'spine', name: 'Half roll back', type: 'reps', start: 4, max: 8, pace: 7, equip: 'mat', back: 1, floor: 1,
      desc: 'Sit tall with your knees bent and hold the backs of your thighs. Lean halfway back with a soft round low back, then float up tall.', cue: 'Go only as far as you can come back smoothly.' },
    { id: 'pil_leg_stretch', style: 'pilates', area: 'hips', name: 'Single leg stretch', type: 'reps', start: 8, max: 16, pace: 3, equip: 'mat', hip: 1, back: 1, floor: 1,
      desc: 'Lie on your back with your head down and one knee drawn in. Reach the other leg long and low, then switch.', cue: 'Lift the long leg higher if your back starts to arch.' },
    { id: 'pil_side_leg', style: 'pilates', area: 'hips', name: 'Side leg lift', type: 'reps', start: 6, max: 14, pace: 4, equip: 'mat', side: 1, hip: 1, shoulder: 1, floor: 1,
      desc: 'Lie on your side with your head on your arm and your legs long. Lift the top leg a little above your hip, then lower it slowly.', cue: 'Toes point forward, not up.' },
    { id: 'pil_swim', style: 'pilates', area: 'spine', name: 'Slow swimming', type: 'reps', start: 6, max: 14, pace: 4, equip: 'mat', shoulder: 1, back: 1, floor: 1,
      desc: 'Lie face down with your arms and legs long. Lift one arm and the opposite leg a few inches, then switch.', cue: 'Look down at the mat so your neck stays long.' },
    { id: 'pil_spine', off: 1, style: 'pilates', area: 'spine', name: 'Spine stretch', type: 'reps', start: 3, max: 6, pace: 8, equip: 'mat', back: 1, floor: 1,
      desc: 'Sit tall with your legs long, your knees soft and your arms in front. Breathe out and reach forward a little, then stack back up tall.', cue: 'Small and slow, never a pull.' },
    { id: 'pil_leg_circles', style: 'pilates', area: 'hips', name: 'Leg circles', type: 'reps', start: 5, max: 10, pace: 4, equip: 'mat', side: 1, hip: 1, floor: 1,
      desc: 'Lie on your back with one foot flat and the other leg reaching up. Draw small circles with the raised leg, changing direction halfway.', cue: 'Keep the circles small, with a soft bend in the knee.' }
  ];

  /* ---------- 2. Yoga and Pilates. [id, dose, sets]. One trip to the floor, and the quietest move last. ---------- */
  var FLOWS = {
    yoga: { name: 'Yoga flow', sub: 'Slow, stretchy and calm', lengths: {
      10: [['mob_reach', 6], ['mob_sidebend', 12], ['yoga_warrior2', 15], ['yoga_tree', 10], ['mob_catcow', 8], ['yoga_down_dog', 15], ['yoga_cobra', 4], ['mob_child', 40], ['yoga_rest', 90]],
      15: [['mob_reach', 6], ['mob_sidebend', 12], ['yoga_warrior2', 25], ['yoga_tree', 20], ['yoga_fold', 25], ['mob_catcow', 10], ['mob_thread', 5], ['yoga_down_dog', 20], ['yoga_lunge_reach', 4], ['yoga_cobra', 5], ['mob_child', 45], ['yoga_rest', 90]],
      20: [['mob_reach', 8], ['mob_sidebend', 16], ['yoga_warrior2', 30], ['yoga_tree', 25], ['yoga_fold', 30], ['mob_catcow', 10], ['mob_thread', 6], ['yoga_down_dog', 30], ['yoga_lunge_reach', 5], ['yoga_cobra', 6], ['mob_child', 45], ['yoga_seated_fold', 40], ['mob_openbook', 6], ['yoga_rest', 120]]
    } },
    pilates: { name: 'Pilates', sub: 'Slow, strong and steady through the middle', lengths: {
      10: [['mob_reach', 6], ['mob_catcow', 8], ['mob_bridge', 10], ['pil_hundred', 25], ['pil_leg_circles', 6], ['pil_leg_stretch', 8], ['pil_side_leg', 8], ['pil_swim', 8], ['mob_child', 45]],
      15: [['mob_reach', 6], ['mob_sidebend', 12], ['mob_catcow', 8], ['mob_bridge', 12], ['pil_hundred', 30], ['core_deadbug_arms', 8], ['pil_leg_circles', 8], ['pil_leg_stretch', 12], ['pil_side_leg', 10], ['pil_swim', 10], ['mob_openbook', 5], ['mob_child', 50]],
      20: [['mob_reach', 8], ['mob_sidebend', 16], ['mob_catcow', 10], ['core_bird', 12], ['pil_halfroll', 6], ['mob_bridge', 12, 2], ['pil_hundred', 45], ['pil_leg_circles', 8], ['pil_leg_stretch', 14], ['pil_side_leg', 12], ['pil_swim', 12], ['mob_child', 45], ['pil_spine', 5], ['yoga_rest', 90]]
    } }
  };
  var FLOW_OPENS = { 10: 0, 15: 6, 20: 16 };       // how many of that kind she has finished before the longer one becomes the default

  /* ---------- 3. Focus workouts. '@push' means her own current step on that ladder. The 4th and 5th are another move and its dose, for when the first id is already in the list. ---------- */
  var FOCUS = {
    floor: { name: 'Up off the floor', sub: 'Legs, hips and getting up easily', items: [['mob_reach', 6], ['mob_hip_circles', 6], ['@squat', 0, 2], ['@floor', 0, 2], ['mob_9090', 6], ['mob_bridge', 10, 2], ['core_bird', 10, 1, 'core_deadbug_arms', 5], ['mob_child', 30]] },
    pushups: { name: 'Push-ups', sub: 'Chest, arms and a strong middle', items: [['mob_arm_circles', 8], ['mob_wall_slide', 8], ['@push', 0, 3], ['@pull', 0, 2], ['@core', 0, 2], ['mob_doorway', 20], ['mob_catcow', 8], ['mob_child', 30]] },
    hands: { name: 'Strong hands', sub: 'Grip for jars, bags and one day the bar', items: [['mob_reach', 6], ['mob_wall_slide', 8], ['@grip', 0, 3], ['@pull', 0, 2], ['grip_wring', 8, 2, 'grip_towel'], ['grip_pinch', 15, 2, 'grip_towel'], ['mob_doorway', 20], ['mob_twist', 15]] },
    hips: { name: 'Happy hips', sub: 'Loosen up after a day on your feet', items: [['mob_hip_circles', 6], ['mob_sidebend', 10], ['mob_fig4', 25], ['mob_hipflexor', 20], ['mob_9090', 6], ['mob_bridge', 8, 2], ['mob_openbook', 5], ['mob_child', 40]] },
    shoulders: { name: 'Easy shoulders', sub: 'Open, loose and light', items: [['mob_reach', 6], ['mob_arm_circles', 8], ['mob_wall_slide', 8], ['pull_apart', 8, 2], ['mob_doorway', 20], ['mob_catcow', 8], ['mob_thread', 4], ['mob_openbook', 5], ['mob_child', 30]] },
    feet: { name: 'Happy feet', sub: 'Mostly sitting down, for tired feet', items: [['mob_foot_roll', 30], ['mob_toes', 10], ['mob_ankle', 8], ['mob_calf_wall', 20], ['mob_heel_raise', 8, 2], ['core_balance', 10, 1], ['mob_fig4', 25], ['mob_twist', 15]] }
  };

  /* ---------- 4. The week, Sunday to Saturday. Two versions take turns, so a small goal still gets everything. '' = rest. ---------- */
  var WEEK = {
    3: [['', 'strength', '', 'yoga', '', 'strength', ''], ['', 'strength', '', 'pilates', '', 'strength', '']],
    4: [['yoga', 'strength', '', 'pilates', '', 'strength', ''], ['movement', 'strength', '', 'yoga', '', 'strength', '']],
    5: [['yoga', 'strength', 'movement', '', 'strength', 'pilates', ''], ['yoga', 'strength', 'movement', '', 'strength', 'pilates', '']],
    6: [['yoga', 'strength', 'movement', 'strength', 'pilates', 'strength', ''], ['yoga', 'strength', 'pilates', 'strength', 'movement', 'strength', '']],
    7: [['yoga', 'strength', 'pilates', 'strength', 'movement', 'strength', 'gentle'], ['pilates', 'strength', 'yoga', 'strength', 'movement', 'strength', 'gentle']]
  };                                               // gentle = the 10 minute yoga flow, or Happy feet if her feet ached this week

  /* ---------- 5. Easing off by itself, from the last 3 days. ---------- */
  var EASE = {
    restHours: 44,        // a ladder she trained rests this long (Monday evening to Wednesday afternoon is fine)
    lookHours: 72,        // how far back it looks
    acheHours: 72,        // an ache she tapped is remembered this long
    points: { strength: 3, focus: 2, pilates: 2, movement: 1, yoga: 1, gentle: 0 },
    easyAt: 8,            // this many points in 3 days (strength, pilates, strength): today is short and gentle
    bigMins: 80,          // more minutes than this in 3 days: one set fewer
    hugeMins: 110,        // more than this: short and gentle
    shortMins: 10,
    say: {
      rest: 'You worked hard {when}, so today is the easy kind.',
      lighter: 'You worked these {when}, so this is one set lighter.',
      easedSet: 'One set lighter, no hurry.',
      row: 'What a run of days. Today is short and soft.',
      big: 'A full few days, so today is one set lighter.',
      ache: 'Still going easy on your {ache} today.',
      eased: 'Staying right here today. No hurry.',
      twice: 'You have already moved today. This one is just to loosen up.',
      shoulder: 'Easy on your shoulder today: the moves that lean on it are swapped or left out.'
    }
  };

  /* What each ache swaps to, by where she is. First one that is kind and not already in the list wins; if none fits, the move is dropped. */
  var KIND = {
    hip: { up: ['mob_wall_slide', 'mob_arm_circles', 'mob_twist', 'mob_toes'], floor: ['mob_catcow', 'mob_openbook', 'yoga_cobra', 'core_deadbug_arms', 'pil_swim'] },
    shoulder: { up: ['mob_twist', 'mob_fig4', 'mob_ankle', 'mob_toes'], floor: ['mob_bridge', 'mob_9090', 'pil_leg_circles', 'pil_leg_stretch', 'yoga_seated_fold'] },
    feet: { up: ['mob_fig4', 'mob_twist', 'mob_ankle', 'mob_wall_slide'], floor: ['mob_bridge', 'mob_openbook', 'pil_side_leg', 'mob_catcow'] },
    back: { up: ['mob_wall_slide', 'mob_hip_circles', 'mob_ankle', 'mob_arm_circles'], floor: ['mob_bridge', 'mob_openbook', 'pil_side_leg', 'pil_leg_circles', 'mob_child'] }
  };
  var ACHE_FLAG = { hip: 'hip', shoulder: 'shoulder', feet: 'footLoad', back: 'back' }, ACHE_AREA = { hip: 'hips', shoulder: 'shoulders', feet: 'feet', back: 'spine' };

  /* ---------- 5b. The day she says her hip, feet or back ache: a softer workout, not a swap here and there. (Shoulder days keep the swaps above.)
     Never first: a move for the sore joint. Never: kneeling down, or getting up off the floor as an exercise. The mat only in Yoga and Pilates, one trip.
     Legs: one easy set of sit to stand. The time that frees goes to hands, arms and slow breathing.
     up = kind stretches off the mat. ladder = the steps that are kind, easiest first (a ladder that is not named rests today). yoga, pilates = what is left of those two, in order. ---------- */
  var SOFT = {
    hip: {
      up: ['mob_wall_slide', 'mob_arm_circles', 'mob_twist', 'mob_sidebend', 'mob_doorway', 'mob_toes', 'mob_ankle', 'mob_foot_roll', 'mob_calf_wall'],
      ladder: { squat: ['squat_sts'], push: ['push_wall', 'push_wall_low', 'push_counter'], pull: ['pull_apart', 'pull_row_seated', 'pull_down_band'], grip: ['grip_towel', 'grip_wring', 'grip_hold', 'grip_pinch'] },
      yoga: ['mob_reach', 'mob_sidebend', 'mob_arm_circles', 'mob_twist', 'mob_catcow', 'mob_thread', 'yoga_cobra', 'yoga_rest'],
      pilates: ['mob_reach', 'mob_wall_slide', 'mob_sidebend', 'mob_catcow', 'pil_hundred', 'core_deadbug_arms', 'yoga_cobra', 'mob_thread', 'yoga_rest'] },
    feet: {
      up: ['mob_twist', 'mob_arm_circles', 'mob_fig4', 'mob_wall_slide', 'mob_sidebend', 'mob_doorway', 'mob_toes', 'mob_ankle'],
      ladder: { squat: ['squat_sts'], push: ['push_wall', 'push_wall_low'], pull: ['pull_apart', 'pull_down_band'], grip: ['grip_towel', 'grip_wring', 'grip_pinch'], core: ['core_march'] },
      yoga: ['mob_reach', 'mob_twist', 'mob_fig4', 'mob_catcow', 'mob_thread', 'yoga_cobra', 'yoga_seated_fold', 'mob_openbook', 'yoga_rest'],
      pilates: ['mob_reach', 'mob_twist', 'mob_catcow', 'pil_hundred', 'core_deadbug_arms', 'pil_leg_circles', 'pil_leg_stretch', 'pil_side_leg', 'pil_swim', 'mob_openbook', 'yoga_rest'] },
    back: {
      up: ['mob_wall_slide', 'mob_arm_circles', 'mob_hip_circles', 'mob_doorway', 'mob_fig4', 'mob_ankle', 'mob_toes', 'mob_foot_roll', 'mob_calf_wall'],
      ladder: { squat: ['squat_sts'], push: ['push_wall', 'push_wall_low', 'push_counter'], pull: ['pull_apart', 'pull_row_seated', 'pull_down_band'], grip: ['grip_towel', 'grip_wring', 'grip_pinch'] },
      yoga: ['mob_reach', 'mob_arm_circles', 'yoga_warrior2', 'yoga_tree', 'mob_wall_slide', 'mob_fig4', 'mob_bridge', 'core_deadbug_arms', 'yoga_rest'],
      pilates: ['mob_reach', 'mob_wall_slide', 'mob_arm_circles', 'mob_bridge', 'core_deadbug_arms', 'pil_leg_circles', 'pil_side_leg', 'yoga_rest'] }
  };
  /* What each workout leans on when it goes soft: ladders it always has, and whether hands and arms or stretches fill the freed time first. */
  var SOFT_LIKE = {
    strength: { have: ['squat', 'push', 'pull', 'grip'], arms: 1 }, floor: { have: ['squat', 'push', 'grip'], arms: 1 }, pushups: { have: ['push', 'pull', 'grip'], arms: 1 }, hands: { have: ['grip', 'pull'], arms: 1 },
    movement: { have: [] }, gentle: { have: [] }, hips: { have: [] }, shoulders: { have: [] }, feet: { have: [] }
  };
  var HANDY = [['grip_wring', 'grip'], ['grip_towel', 'grip'], ['pull_apart', 'pull'], ['push_wall', 'push']];     // hands, then arms, for the freed time. Never counted as a step
  /* One kind sentence on what changed. Under 100 letters. */
  var SOFT_SAY = {
    strength: 'Easy on your {ache} today: one set for your legs, no floor work, and more for your hands.',
    movement: 'Easy on your {ache} today: soft stretches off the mat, a little for your hands, and slow breathing.',
    floor: 'Getting up off the floor can wait until your {ache} {feel} better, so today is mostly arms and hands.',
    pushups: 'Easy on your {ache} today: push-ups stay standing up, with nothing down on the floor.',
    hands: 'Easy on your {ache} today: never more than two sets, and slow breathing to finish.',
    shoulders: 'Easy on your {ache} today: all of this is up off the mat, with slow breathing at the end.',
    hips: { hip: 'Your hip gets to rest today, so this loosens up everything around it.' },
    feet: { feet: 'Easy on your feet today: soft and slow, with no heel raises and no balancing.' },
    yoga: { hip: 'Easy on your hip today: no lunges or one-leg poses, just soft stretches and slow breathing.', feet: 'Easy on your feet today: hardly any standing, just soft stretches and slow breathing.', back: 'Easy on your back today: no deep bends and no arching, just easy poses and slow breathing.' },
    pilates: { hip: 'Easy on your hip today: your hip rests while your middle and arms do the work.', feet: 'Easy on your feet today: almost everything is down on the mat, off your feet.', back: 'Easy on your back today: no rounding and no arching, just small, slow moves.' }
  };

  /* ---------- 6. Corrections to moves already in program.js ---------- */
  var FLAG_FIX = {
    footLoad: ['mob_hip_circles', 'grip_carry', 'grip_suitcase', 'pull_row_seated', 'pull_slow_lower', 'push_slow', 'push_full', 'push_full_pause', 'push_feet_up', 'core_plank', 'core_side', 'floor_nohands_kneel', 'floor_nohands', 'floor_cross', 'floor_cross_nohands', 'floor_getup'],
    shoulder: ['core_deadbug_arms', 'core_deadbug', 'core_bird', 'mob_openbook', 'mob_child'],
    hip: ['floor_getup_half', 'floor_getup', 'core_balance_reach', 'squat_single'],
    back: ['core_hollow', 'mob_9090']
  };
  var WORD_FIX = {
    pull_down_band: { desc: 'Hold the band overhead, hands wide. Pull it apart and down in front of you to your collarbones, then reach back up.' },
    mob_squat_hold: { equip: 'door frame', desc: 'Hold a door frame with both hands and sink into the deepest squat that feels good. Rest there and breathe.' },
    pull_slow_lower: { desc: 'Stand on the chair with your chin over the bar and take your weight in your hands. Lower slowly, then step back onto the chair.', cue: 'Always step down. Never drop.' },
    pull_band_assist: { desc: 'Loop a band over the bar and rest one knee in it. Pull your chin up toward the bar, then lower with control.', cue: 'Hold the door frame while you step in and out of the band.' },
    pull_row_seated: { desc: 'Sit tall with the band wrapped once around the middle of both feet. Pull the ends to your ribs and return slowly.' },
    floor_chair_kneel: { desc: 'Put the chair back against a wall and hold the seat. Step one foot back, lower that knee to the mat, then press up through the front foot.' },
    floor_chair_sit: { desc: 'Put the chair back against a wall. Hold the seat to lower yourself until you are sitting on the mat, then use it to come back up.' },
    grip_towel: { desc: 'Roll up a small towel. Squeeze it firmly in one hand and hold while you keep breathing.' },
    mob_foot_roll: { cue: 'Gentle pressure, and go around any sore spot.' }
  };
  /* One short line of care, on screen but never spoken. Under 60 letters. Left out where her spoken words already say it, or where there is nothing to say. */
  var WALL = 'Put the chair against a wall.', KNEE = 'Fold a towel under your knee.', KNEES = 'Fold a towel under your knees.', BAR = 'Tug the bar first. Step down, never drop.', BREATHE = 'Keep breathing.', HIGH = 'Only as high as feels good.', FAR = 'Only as far as feels good.', NEAR = 'Keep a hand near the chair.';
  var SAFE = {
    floor_chair_kneel: KNEE, floor_chair_sit: KNEE, floor_block_hands: KNEE, floor_two_hands: KNEE, floor_one_hand: KNEE, floor_nohands_kneel: 'Fold a towel under your knee. Chair close by.', floor_nohands: 'Keep the chair close in case you want it.', floor_getup_half: 'Start with a light weight. Keep breathing.', floor_getup: 'Start with a light weight. Keep breathing.',
    squat_sts: WALL, squat_sts_slow: 'Put the chair against a wall. Keep breathing.', squat_touch: WALL, squat_body: BREATHE, squat_pause: BREATHE, squat_goblet: BREATHE, squat_goblet_slow: BREATHE, squat_split_chair: WALL, squat_split: NEAR, squat_stepback: NEAR, squat_split_load: 'Set the weights down if you wobble.', squat_single: WALL,
    push_wall: 'No socks, so your feet stay put.', push_wall_low: 'No socks, so your feet stay put.', push_counter: 'Pick one that cannot tip or slide.', push_chair: BREATHE, push_knee_slow: 'Keep breathing. Fold a towel under your knees.', push_knee: KNEES, push_knee_pause: KNEES, push_slow: BREATHE, push_full: 'Lower your knees any time you like.', push_full_pause: BREATHE, push_feet_up: 'Step down one foot at a time.',
    grip_wring: 'Only as hard as feels good.', grip_hold: BREATHE, grip_carry: 'Clear your path first, Lucy too. Keep breathing.', grip_suitcase: 'Clear your path first, Lucy too. Keep breathing.', grip_pinch: BREATHE,
    grip_bar_feet: 'Tug the bar first. Stand up before you let go.', grip_bar_toes: BAR, grip_hang: BAR, grip_hang_long: BAR, grip_hang_shrug: BAR, pull_shrug_feet: 'Tug the bar first. Stand up before you let go.', pull_assist_feet: BAR, pull_slow_lower: 'Tug the bar first.', pull_band_assist: BAR, pull_full: BAR,
    pull_apart: 'Check the band for little tears first.', pull_row_seated: WALL, pull_row_bent: 'Keep your knees soft.', pull_row_one: WALL, pull_down_band: HIGH, pull_row_slow: 'Put the chair against a wall. Keep breathing.',
    core_march: WALL, core_deadbug_arms: FAR, core_deadbug: FAR, core_bird: KNEES, core_balance: WALL, core_plank_knee: KNEES, core_side_knee: BREATHE, core_plank: 'Lower your knees any time you like.', core_balance_reach: NEAR, core_side: BREATHE,
    mob_hip_circles: WALL, mob_fig4: WALL, mob_hipflexor: 'Chair against a wall. Fold a towel under your knee.', mob_squat_hold: 'Come up slowly, whenever you like.', mob_arm_circles: HIGH, mob_wall_slide: HIGH, mob_thread: KNEES, mob_catcow: KNEES, mob_twist: WALL, mob_sidebend: FAR, mob_child: KNEES, mob_openbook: FAR,
    mob_ankle: 'As big as feels good. Put the chair against a wall.', mob_toes: WALL, mob_foot_roll: WALL, mob_calf_wall: 'Ease in slowly, no bouncing.', mob_heel_raise: WALL,
    yoga_down_dog: 'Come down to your knees any time.', yoga_warrior2: 'Take a shorter step any time.', yoga_tree: WALL, yoga_lunge_reach: 'Fold a towel under your knee. Reach as high as feels good.', pil_hundred: ''
  };
  /* seconds one rep really takes, for the spoken count and the minutes shown (everything else: 4) */
  var REP_SECS = {
    floor_chair_kneel: 8, floor_chair_sit: 24, floor_block_hands: 22, floor_two_hands: 20, floor_one_hand: 20, floor_nohands_kneel: 8, floor_nohands: 18, floor_cross: 16, floor_cross_nohands: 16, floor_getup_half: 20, floor_getup: 40,
    squat_sts_slow: 7, squat_pause: 6, squat_goblet_slow: 7, push_knee_slow: 9, push_slow: 10, push_knee_pause: 5, push_full_pause: 5, pull_row_slow: 7, pull_slow_lower: 12, core_bird: 5, core_deadbug: 5, core_balance_reach: 6,
    mob_hip_circles: 5, mob_9090: 5, mob_arm_circles: 5, mob_reach: 7, mob_wall_slide: 5, mob_thread: 7, mob_catcow: 7, mob_openbook: 7, mob_sidebend: 5, mob_toes: 3, mob_ankle: 4, mob_bridge: 5
  };
  /* Fewest weeks on each step before the next one opens, so joints and tendons keep up with muscle. First number = step 1 to 2.
     Staggered on purpose: across the six ladders something new opens about every week or two for 18 months, never six at once. */
  var PACE_WEEKS = {
    squat: [2, 3, 4, 5, 6, 7, 7, 8, 8, 10, 10],
    push: [3, 4, 4, 6, 7, 7, 9, 9, 10, 12],
    floor: [2, 4, 5, 5, 7, 9, 12, 14],
    pull: [4, 4, 5, 8, 8, 9, 8, 9, 9, 10],
    core: [3, 3, 6, 6, 7, 8, 8, 10, 10, 12],
    grip: [1, 4, 5, 5, 7, 8, 9, 9, 9, 11]
  };
  /* Off the ladder: rising from cross-legged presses the outer edge of both feet into the floor and twists the knees. Not for a bad foot. */
  var OFF_LADDER = ['floor_cross', 'floor_cross_nohands'];
  /* New order for the last pull steps: help from a band comes before lowering her whole weight alone. */
  var PULL_ORDER = ['pull_assist_feet', 'pull_band_assist', 'pull_slow_lower', 'pull_full'];
  /* Out of every session, though still on the ladder: it loads a rounded back. Not until we know her bones are strong. */
  var OUT = ['core_hollow'];
  /* These stay out of every session until Cues[id].ok2 === true. pull_slow_lower is out: it starts from standing on a dining chair. */
  var WAIT = ['pull_down_band', 'mob_squat_hold', 'pull_slow_lower', 'pull_band_assist'];
  /* A ladder may step over a waiting move, except here: the way to a full pull-up goes through the band. */
  var GATE = { pull: ['pull_band_assist'] };
  /* Alexander's rule: her levels rise only while she comes more often than this many times a week; otherwise they hold. */
  var HOLD_AT = 2;
  /* big jumps: ask once, "Ready to try the next step?", with "Not yet" always fine */
  var BIG_STEPS = ['push_knee_slow', 'push_slow', 'push_feet_up', 'floor_one_hand', 'floor_nohands_kneel', 'floor_getup', 'squat_split', 'squat_single', 'core_plank', 'grip_bar_toes', 'grip_hang', 'pull_assist_feet', 'pull_slow_lower', 'pull_full'];
  /* past the top step: these take turns, so the note is always something she can really do. Nothing piles up without end. */
  var LEVELS = {
    reps: ['Add a two second pause at the hardest part.', 'Take three seconds on the way down.', 'Do one extra set today if you feel good.'],
    time: ['Add five seconds to each hold.', 'Breathe in for four and out for six the whole way through.', 'Do one extra round today if you feel good.'],
    load: ['Go up one size in weight and take it steady.', 'Take three seconds on the way down.', 'Do one extra set today if you feel good.']
  };

  /* ================= helpers ================= */
  var HOUR = 3600000, DAY = 86400000;
  function dayNo(t) { var d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 60000) / DAY); }

  /* Add the new moves and the corrections to Program. program.js calls this at its end; a second call does nothing. */
  function install(P) {
    if (P.coached) return; P.coached = true;
    FLOW_MOVES.forEach(function (x) {
      P.MOVES[x.id] = { id: x.id, name: x.name, ladder: 'mobility', style: x.style, area: x.area, rung: 0, type: x.type, start: x.start, max: x.max, pace: x.pace || 0, equip: x.equip, desc: x.desc, cue: x.cue,
        perSide: !!x.side, alt: false, step: x.type === 'time' ? 5 : 1, sets: 1, maxSets: 1, loadable: false, bar: false, win: null, gentle: !!x.gentle, off: !!x.off, flags: { footLoad: !!x.foot, floor: !!x.floor, shoulder: !!x.shoulder, hip: !!x.hip, back: !!x.back } };
    });
    Object.keys(FLAG_FIX).forEach(function (f) { FLAG_FIX[f].forEach(function (id) { P.MOVES[id].flags[f] = true; }); });
    Object.keys(WORD_FIX).forEach(function (id) { Object.keys(WORD_FIX[id]).forEach(function (k) { P.MOVES[id][k] = WORD_FIX[id][k]; }); });
    Object.keys(REP_SECS).forEach(function (id) { P.MOVES[id].pace = REP_SECS[id]; });
    P.LADDER.floor.forEach(function (id) { P.MOVES[id].tap = true; });          // getting down and up: she says when the set is done, never a clock
    Object.keys(P.MOVES).forEach(function (id) { var mv = P.MOVES[id]; mv.pace = repSecs(mv); mv.tap = !!mv.tap; mv.off = !!mv.off || OUT.indexOf(id) >= 0; mv.safe = SAFE[id] || ''; });
    OFF_LADDER.forEach(function (id) { var L = P.LADDER.floor, i = L.indexOf(id); if (i >= 0) L.splice(i, 1); P.MOVES[id].off = true; });
    var pl = P.LADDER.pull, at = pl.length - PULL_ORDER.length; PULL_ORDER.forEach(function (id, i) { pl[at + i] = id; });
    P.TRACKS.forEach(function (t) { P.LADDER[t].forEach(function (id, i) { P.MOVES[id].rung = i + 1; }); });
  }
  function repSecs(mv) { return mv.type === 'time' ? 1 : mv.pace || 4; }
  /* Honest minutes: the demo, getting set, the work, changing sides, the rests we tell her to take, and getting down or up. */
  function honestSecs(P, items) {
    var s = 0, low = false;
    items.forEach(function (it) {
      var mv = P.MOVES[it.id], sides = mv.perSide ? 2 : 1, fl = mv.flags.floor && mv.ladder !== 'floor';
      s += 22 + it.sets * (it.dose * repSecs(mv) * sides + (sides - 1) * 4) + (it.sets - 1) * 30 + (fl !== low ? 12 : 0); low = fl;
    });
    return s;
  }
  function honestMins(P, items) { return Math.max(5, Math.round(honestSecs(P, items) / 60)); }

  /* What the last 3 days ask of today. s.sessions records need: t, kind, mins, tr {ladder: sets}, a (the ache she tapped that day), e (energy), ez [ladders eased]. */
  function recentEase(s, now) {
    var o = { rest: {}, hold: {}, ache: '', gentle: false, noStrength: false, setsOff: 0, capMins: 0, why: '', when: 'yesterday' }, today = dayNo(now), days = {}, mins = 0, low = 0, pts = 0;
    var rec = (s.sessions || []).filter(function (x) { return x.t <= now && now - x.t < EASE.lookHours * HOUR; });
    rec.forEach(function (x) {
      days[today - dayNo(x.t)] = 1; mins += x.mins || 0; pts += EASE.points[x.kind] || 0; if (x.e === 'low') low += 1;
      if (x.a && x.a !== 'none' && now - x.t < EASE.acheHours * HOUR) o.ache = x.a;
      (x.ez || []).forEach(function (t) { o.hold[t] = 1; });
      if (now - x.t < EASE.restHours * HOUR) Object.keys(x.tr || {}).forEach(function (t) { o.rest[t] = 1; });
      if ((x.kind === 'strength' || Object.keys(x.tr || {}).length > 1) && now - x.t < EASE.restHours * HOUR) { o.noStrength = true; o.when = ['earlier today', 'yesterday'][today - dayNo(x.t)] || 'the other day'; }   // Push-ups or Strong hands count as strength too
    });
    if (Object.keys(o.hold).length) o.why = EASE.say.eased;
    if (o.ache) o.why = EASE.say.ache.replace('{ache}', o.ache);
    if (o.noStrength) o.why = EASE.say.rest.replace('{when}', o.when);
    if (mins > EASE.bigMins || low >= 2) { o.setsOff = 1; o.why = EASE.say.big; }
    if (pts >= EASE.easyAt || mins > EASE.hugeMins) { o.gentle = true; o.noStrength = true; o.capMins = EASE.shortMins; o.why = EASE.say.row; }
    if (days[0]) { o.gentle = true; o.noStrength = true; o.capMins = EASE.shortMins; o.why = EASE.say.twice; }
    return o;
  }

  /* Which kind today, and whether the plan has a rest day. Follows the week's pattern, slides a missed day forward, and never puts strength on top of strength. */
  function dayPlan(s, goal, now) {
    var all = s.sessions || [], d = new Date(now), dow = d.getDay(), today = dayNo(now), first = today - dow, wk = Math.floor((first + 4) / 7), pat = WEEK[Math.max(3, Math.min(7, goal))][((wk % 2) + 2) % 2], ease = recentEase(s, now);
    if (!all.length) return { kind: 'strength', rest: false, ease: ease };              // the very first one
    if (ease.gentle) return { kind: 'gentle', rest: !pat[dow], ease: ease };
    var began = dayNo(all[0].t), left = pat.filter(function (k, i) { return k && first + i >= began; }), after = pat.slice(dow + 1).filter(Boolean), moved = {};   // days before she ever started are not owed
    all.forEach(function (x) {
      var k = dayNo(x.t), i, soft = x.kind !== 'strength'; moved[today - k] = 1; if (k < first || k >= today) return;
      if (x.kind === 'focus' && Object.keys(x.tr || {}).length > 1) { i = left.indexOf('strength'); soft = false; } else i = left.indexOf(x.kind);
      for (var j = 0; soft && i < 0 && j < left.length; j++) if (left[j] !== 'strength') i = j;       // any soft day she chose covers a soft day in the plan
      if (i >= 0) left.splice(i, 1);
    });
    function ok(k) { return k && left.indexOf(k) >= 0 && !(k === 'strength' && ease.noStrength); }
    function strong(list) { return list.filter(function (k) { return k === 'strength'; }).length; }
    var rest = !pat[dow] && (left.length <= after.length || (moved[1] && moved[2])), kind = '';   // a rest day gives way to a missed one, but not after two days on
    if (ok(pat[dow]) && pat[dow] === 'strength') kind = 'strength';
    else if (!rest && ok('strength') && strong(left) > strong(after)) kind = 'strength'; // a missed strength day slides to today
    else if (ok(pat[dow])) kind = pat[dow];
    for (var i = 0; !kind && i < left.length; i++) if (left[i] !== 'strength' && ok(left[i])) kind = left[i];
    return { kind: kind || 'movement', rest: rest, ease: ease };                        // an extra on a rest day is always a soft one, so it never takes tomorrow's strength
  }
  function kindToday(s, goal, now) { return dayPlan(s, goal, now).kind; }
  /* Sessions a week lately: the last 14 days, or since her first session if that is shorter (at least 7). extra = one more, being finished now. */
  function weeklyRate(s, now, extra) {
    var all = s.sessions || [], today = dayNo(now), began = all.length ? dayNo(all[0].t) : today, span = Math.min(14, Math.max(7, today - began + 1));
    return (all.filter(function (x) { return x.t <= now && today - dayNo(x.t) < span; }).length + (extra || 0)) * 7 / span;
  }

  /* Her own step on a ladder, or a kinder one on an achy day. null = nothing kind there today. */
  function trackItem(P, s, t, sets, ache, o) {
    var L = P.LADDER[t], l = s.lad[t], r = P.reach(s, t), mv = P.MOVES[L[r]], f = ACHE_FLAG[ache], held = false, note = P.extraNote(mv, l.extra), dose = r < l.rung ? mv.max : l.dose, ease = o.ease;
    if (f && mv.flags[f]) {
      for (r = r - 1; r >= 0 && (P.MOVES[L[r]].flags[f] || !P.isOpen(L[r])); r--) {} if (r < 0) return null;
      mv = P.MOVES[L[r]]; return { id: mv.id, dose: P.mid(mv), sets: Math.max(1, sets - 1), fb: 'good', track: t, note: 'Swapped to go easy on your ' + ache + ' today.', extra: 0, held: true };
    }
    if (o.back) { dose -= 2 * mv.step; sets -= 1; held = true; note = 'Eased back a touch for today.'; }
    else if (ease && (ease.rest[t] || ease.hold[t])) { sets -= 1; held = true; note = ease.rest[t] ? EASE.say.lighter.replace('{when}', ease.when) : EASE.say.easedSet; }
    else if (ease && ease.setsOff) sets -= 1;
    if (SOFT[ache] && (t === 'squat' || t === 'floor')) sets -= 1;        // a hip, feet or back that ached in the last days: legs one set lighter
    return { id: mv.id, dose: Math.max(mv.start, Math.min(dose, mv.max)), sets: Math.max(1, sets), fb: 'good', track: t, note: note, extra: held ? 0 : l.extra, held: held };
  }
  /* Turn a flow or focus list into a session the player and complete() already understand. */
  function fromList(P, s, list, o) {
    var used = {}, items = [], ache = o.ache && o.ache !== 'none' ? o.ache : '', f = ACHE_FLAG[ache], grow = o.back ? 0 : Math.floor((o.doneBefore || 0) / 4), ids = list.map(function (x) { return x[0]; });
    list = list.filter(function (x) { return x[0].charAt(0) === '@' || P.isOpen(x[0]); });
    list.forEach(function (x, n) {
      var id = x[0], sets = x[2] || 1, it, mv;
      if (o.energy === 'low') sets = Math.max(1, sets - 1);
      if (id.charAt(0) === '@') { it = trackItem(P, s, id.slice(1), sets, ache, o); if (it && !used[it.id]) { used[it.id] = 1; items.push(it); } return; }
      var dose = x[1]; if (used[id] && x[3]) { id = x[3]; dose = x[4] || dose; } if (used[id]) return;
      mv = P.MOVES[id];
      if (f && mv.flags[f]) {
        id = KIND[ache][mv.flags.floor ? 'floor' : 'up'].filter(function (k) { return !used[k] && ids.indexOf(k) < 0 && !P.MOVES[k].flags[f] && P.isOpen(k); })[0]; if (!id) return;
        mv = P.MOVES[id]; used[id] = 1; items.push({ id: id, dose: mv.start, sets: 1, fb: 'good', track: null, note: 'Swapped to go easy on your ' + ache + ' today.', extra: 0, held: true }); return;
      }
      used[id] = 1;
      items.push({ id: id, dose: Math.min(mv.max, dose + (o.energy === 'low' ? 0 : grow * mv.step)), sets: sets, fb: 'good', track: null, note: n === list.length - 1 ? LAST : '', extra: 0, held: true });
    });
    return { kind: o.kind, w: o.w || '', mins: honestMins(P, items), askedMins: o.mins || 0, ache: ache || 'none', energy: o.energy || 'ok', items: items, back: !!o.back, ptrAfter: s.ptr, message: '' };
  }
  var LAST = 'Slow down and breathe.';
  function ache0(a) { return a && a !== 'none' ? a : ''; }
  /* Is this move for the joint that aches? */
  function isSore(mv, ache) { return !!mv.flags[ACHE_FLAG[ache]] || mv.area === ACHE_AREA[ache] || mv.ladder === 'floor' || mv.ladder === 'squat'; }
  /* On a hip, feet or back day she never opens with a move for the sore joint: the first kind stretch off the mat goes to the front. */
  function kindFirst(P, items, ache) {
    if (!SOFT[ache] || !items.length || !isSore(P.MOVES[items[0].id], ache)) return items;
    for (var i = 1; i < items.length; i++) { var mv = P.MOVES[items[i].id]; if (mv.ladder === 'mobility' && !mv.flags.floor && !isSore(mv, ache)) return [items[i]].concat(items.slice(0, i), items.slice(i + 1)); }
    return items;
  }
  function softWhy(key, kind, ache) {
    var say = SOFT_SAY[key === 'long' ? kind : key] || SOFT_SAY.movement; if (typeof say === 'object') say = say[ache] || SOFT_SAY.movement;
    return say.replace('{ache}', ache).replace('{feel}', ache === 'feet' ? 'feel' : 'feels');
  }
  /* The softer workout for a hip, feet or back day. base = what she would have had with nothing aching: what is kind in it stays, the rest makes room. */
  function soften(P, s, base, key, ache, o) {
    var A = SOFT[ache], flow = base.kind === 'yoga' || base.kind === 'pilates', like = SOFT_LIKE[key === 'long' ? base.kind : key], low = o.energy === 'low', had = {}, items = [], swap = 'Swapped to go easy on your ' + ache + ' today.', x = {};
    base.items.forEach(function (it) { had[it.id] = it; });
    function has(id) { return items.some(function (it) { return it.id === id; }); }
    function put(id, dose, sets, p) { if (has(id) || !P.isOpen(id)) return null; p = p || {}; var it = { id: id, dose: dose, sets: sets, fb: 'good', track: p.track || null, note: p.note || '', extra: 0, held: true }; items.push(it); return it; }
    function stretch(id) { return put(id, had[id] ? had[id].dose : flow ? P.MOVES[id].start : P.mobDose(s, P.MOVES[id]), 1); }
    function secs() { return honestSecs(P, items); }
    function ladder(t) {                              // her own step if it is kind today, or the hardest kind one below it
      var ok = A.ladder[t], L = P.LADDER[t], r = P.reach(s, t), own = base.items.filter(function (it) { return it.track === t; })[0], id, it; if (!ok) return;
      if (t === 'squat') { put('squat_sts', P.MOVES.squat_sts.start, 1, { track: t, note: 'Just one easy set today.' }); return; }
      if (ok.indexOf(L[r]) >= 0) { it = own || trackItem(P, s, t, low ? 1 : s.lad[t].sets, '', o); if (it && !has(it.id)) { it.sets = Math.min(2, it.sets); items.push(it); } return; }
      id = ok.filter(function (k) { return L.indexOf(k) < r && P.isOpen(k); }).pop(); if (id) put(id, P.mid(P.MOVES[id]), low || o.back ? 1 : 2, { track: t, note: swap });
    }
    if (flow) {
      var list = A[base.kind], goal = Math.min(base.mins, 16) * 60, inn = {}, left = 0, end = list[list.length - 1];
      list.forEach(function (id) { if (had[id] || id === end) { inn[id] = 1; left += honestSecs(P, [{ id: id, dose: id === end ? 60 : had[id].dose, sets: 1 }]); } });
      list.forEach(function (id) { if (!inn[id]) { var c = honestSecs(P, [{ id: id, dose: P.MOVES[id].start, sets: 1 }]); if (left + c / 2 < goal || Object.keys(inn).length < 6) { inn[id] = 1; left += c; } } });
      var mat = false; list.forEach(function (id) {
        if (!inn[id]) return; var it = id === end ? put(id, had[id] ? had[id].dose : 60, 1, { note: LAST }) : stretch(id);
        if (it && !mat && P.MOVES[id].flags.floor) { mat = true; it.note = 'Use the chair to get down and up.'; }
      });
    } else {
      var target = Math.min(base.mins, key === 'long' ? 26 : 20) * 60, warm = [], body = [], rest = [], sore = [], hands = 0, i;
      like.have.concat(base.items.map(function (it) { return it.track; })).filter(function (t, n, all) { return t && all.indexOf(t) === n; }).sort(function (a, b) { return (b === 'squat') - (a === 'squat'); }).forEach(ladder);
      base.items.forEach(function (it) {               // the rest of the usual workout, where it is kind
        var id = it.id, mv = P.MOVES[id], hand = Object.keys(A.ladder).some(function (t) { return t !== 'squat' && A.ladder[t].indexOf(id) >= 0; });
        if (it.track || id === 'mob_reach') return;
        if (A.up.indexOf(id) >= 0 || (key === 'feet' && !mv.flags[ACHE_FLAG[ache]] && (id === 'mob_foot_roll' || id === 'mob_heel_raise'))) stretch(id); else if (hand) put(id, it.dose, Math.min(2, it.sets));
      });
      var more = A.up.filter(function (id) { return !has(id); }).sort(function (a, b) { return ((s.seen || {})[a] || 0) - ((s.seen || {})[b] || 0) || A.up.indexOf(a) - A.up.indexOf(b); });       // longest unseen first
      var arms = HANDY.filter(function (h) { return A.ladder[h[1]].indexOf(h[0]) >= 0 && !(h[0] === 'push_wall' && (!like.arms || P.reach(s, 'push') > 1)); }), breath = 100;
      for (i = 0; i < 24 && items.length < 13 && (more.length || arms.length); i++) {       // fill the freed time
        var id = arms.length && (hands < 1 || !more.length || i % 3 === 2) ? arms.shift() : more.shift(), was = items.length;
        if (typeof id === 'string') { stretch(id); } else { var mv = P.MOVES[id[0]], far = P.reach(s, id[1]) > P.LADDER[id[1]].indexOf(id[0]); if (put(id[0], far ? mv.max : mv.start, like.arms && !low && !o.back ? 2 : 1, { note: 'A little extra for your ' + (id[1] === 'grip' ? 'hands' : 'arms') + '.' })) hands++; }
        if (items.length > was && was > 4 && hands > 1 - (typeof id === 'string') && secs() + breath > target + 30) { items.pop(); break; }
      }
      function isStretch(it) { return P.MOVES[it.id].ladder === 'mobility'; }
      function over() { return secs() + breath > target + 60; }                 // a short day stays short: spare stretches go first, then second sets, hands last
      function trim(keep) { for (var k = items.length - 1; k >= 0 && over() && items.filter(isStretch).length > keep; k--) if (isStretch(items[k])) items.splice(k, 1); }
      trim(2); while (over()) { var big = items.filter(function (it) { return it.sets > 1; }).sort(function (a, b) { return (P.MOVES[a.id].ladder === 'grip') - (P.MOVES[b.id].ladder === 'grip') || honestSecs(P, [b]) - honestSecs(P, [a]); })[0]; if (!big) break; big.sets -= 1; } trim(1);
      function opens(it) { return P.MOVES[it.id].area === 'shoulders' || (it.id === 'mob_twist' && ache !== 'back'); }          // something for the shoulders, or a seated twist, always comes first
      if (!items.some(opens)) stretch((s.seen || {}).mob_wall_slide > (s.seen || {}).mob_arm_circles ? 'mob_arm_circles' : 'mob_wall_slide');
      items.forEach(function (it) { var m = P.MOVES[it.id]; (m.ladder !== 'mobility' ? body : isSore(m, ache) ? sore : rest).push(it); });
      for (i = 0; !opens(rest[i]); i++) {} rest.unshift(rest.splice(i, 1)[0]); warm = rest.splice(0, Math.max(1, Math.min(2, rest.length - 1)));
      items = like.arms ? warm.concat(body, sore, rest) : blend(warm, body, sore.concat(rest));
      put('mob_reach', Math.min(P.MOVES.mob_reach.max, P.mobDose(s, P.MOVES.mob_reach) + 2), 1, { note: LAST });
    }
    Object.keys(base).forEach(function (k) { x[k] = base[k]; }); x.items = items; x.mins = honestMins(P, items); x.ache = ache; x.energy = o.energy || 'ok'; x.ptrAfter = s.ptr;      // the ladders she skips today are next in line
    return x;
  }
  /* A stretching day: a kind opener, then a little for the hands between the stretches. */
  function blend(warm, hands, rest) { var out = warm.concat(rest), at = 2; hands.forEach(function (it) { out.splice(Math.min(out.length, at), 0, it); at += 3; }); return out; }
  function doneCount(s, kind) { return (s.sessions || []).filter(function (x) { return x.kind === kind; }).length; }
  function buildFlow(P, s, kind, o) {
    o = o || {}; var soft = kind === 'gentle', x;
    if (soft) {                                        // the short, soft day: 10 minutes of yoga, or feet if they ache
      x = o.ache === 'feet' ? fromList(P, s, FOCUS.feet.items, { kind: 'gentle', w: 'gentle', ache: 'feet', energy: 'low', mins: 10 }) : fromList(P, s, FLOWS.yoga.lengths[10], { kind: 'gentle', w: 'gentle', ache: o.ache, energy: 'low', mins: 10 });
      return x;
    }
    var n = doneCount(s, kind), T = FLOWS[kind].lengths[o.mins] ? o.mins : n >= FLOW_OPENS[20] ? 20 : n >= FLOW_OPENS[15] ? 15 : 10; if (o.energy === 'low' || o.back) T = 10;
    var more = Math.max(0, n - FLOW_OPENS[T]);          // holds and reps grow a little every fourth time, as long as the flow still fits its name
    do { x = fromList(P, s, FLOWS[kind].lengths[T], { kind: kind, mins: T, ache: o.ache, energy: o.energy, back: o.back, doneBefore: more }); more -= 4; } while (x.mins > T + 2 && more >= 0);
    return x;
  }
  function buildFocus(P, s, key, o) {
    o = o || {}; var x = fromList(P, s, FOCUS[key].items, { kind: 'focus', w: key, ache: o.ache, energy: o.energy, back: o.back, ease: o.ease, doneBefore: (s.sessions || []).filter(function (r) { return r.w === key; }).length });
    x.items = kindFirst(P, arrange(P, x.items), ache0(o.ache)); x.mins = honestMins(P, x.items);
    x.items.forEach(function (it, i) { if (it.note === LAST) it.note = ''; if (i === x.items.length - 1 && !it.note) it.note = LAST; });
    return x;
  }

  /* One trip to the floor: standing and chair moves first, then the getting-up ladder, then everything on the mat, gentlest last. */
  function arrange(P, items) {
    var mat = items.some(function (it) { var mv = P.MOVES[it.id]; return mv.ladder === 'mobility' && mv.flags.floor; });
    function block(it, i) {
      var mv = P.MOVES[it.id], mob = mv.ladder === 'mobility', fl = mv.flags.floor;
      if (mob && !fl) return i < items.length / 2 ? 0 : mat ? 2.5 : 7; // loosen up standing; a later one closes the standing part, or the session
      if (!mob && mv.ladder !== 'floor' && !fl) return 2;              // standing strength
      if (mv.ladder === 'floor') return 3;                            // down and up, while she is fresh
      if (!mob) return 4;                                             // strength on the mat
      return mv.gentle ? 6 : 5;                                       // then stretch, then rest
    }
    return items.map(function (it, i) { return { it: it, b: block(it, i), i: i }; }).sort(function (a, b) { return a.b - b.b || a.i - b.i; }).map(function (x) { return x.it; });
  }

  var api = { FLOW_MOVES: FLOW_MOVES, FLOWS: FLOWS, FLOW_OPENS: FLOW_OPENS, FOCUS: FOCUS, WEEK: WEEK, EASE: EASE, KIND: KIND, FLAG_FIX: FLAG_FIX, WORD_FIX: WORD_FIX, REP_SECS: REP_SECS, PACE_WEEKS: PACE_WEEKS, OFF_LADDER: OFF_LADDER, PULL_ORDER: PULL_ORDER, BIG_STEPS: BIG_STEPS, LEVELS: LEVELS, WAIT: WAIT, OUT: OUT, GATE: GATE, SOFT: SOFT, SOFT_SAY: SOFT_SAY, SAFE: SAFE, ACHE_AREA: ACHE_AREA, HOLD_AT: HOLD_AT,
    install: install, repSecs: repSecs, honestSecs: honestSecs, honestMins: honestMins, dayNo: dayNo, recentEase: recentEase, dayPlan: dayPlan, kindToday: kindToday, weeklyRate: weeklyRate, buildFlow: buildFlow, buildFocus: buildFocus, arrange: arrange, kindFirst: kindFirst, isSore: isSore, soften: soften, softWhy: softWhy };
  root.Coach = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
