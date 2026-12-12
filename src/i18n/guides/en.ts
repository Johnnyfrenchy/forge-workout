import type { Guide, GuideId } from './index'

// Exercise guides EN: [muscles, how, key points, mistakes].
export const enGuides: Record<GuideId, Guide> = {
  // ── Chest ──────────────────────────────────────────────────────────────────
  bb_bench: ['Chest, triceps, front delts', 'Lie down with eyes under the bar, feet planted. Lower the bar under control to the lower chest, then press up and slightly back.', 'Shoulder blades squeezed and down, slight arch, wrists stacked over elbows.', 'Bouncing off the chest, lifting the hips, elbows flared to 90°.'],
  chest_press_m: ['Chest, triceps, front delts', 'Set the seat so the handles are at mid-chest. Press until arms are almost straight, return slowly.', 'Back and shoulder blades against the pad, elbows about 45° from the torso.', 'Locking the elbows, letting the stack slam, shrugging.'],
  db_bench: ['Chest, triceps, front delts', 'Lie on the bench, dumbbells over the shoulders. Lower with a slight flare until the chest stretches, then press while bringing the dumbbells together.', 'Shoulder blades squeezed, forearms vertical, full range.', 'Going so deep you lose the shoulders, clashing the dumbbells at the top.'],
  incl_db: ['Upper chest, front delts, triceps', 'Bench at 30-45°. Lower the dumbbells to the upper chest, then press above the eyes.', 'Moderate incline, shoulder blades squeezed, elbows slightly under the wrists.', 'Bench too steep (turns into a shoulder press), back coming off the pad.'],
  dip: ['Lower chest, triceps, front delts', 'On parallel bars, arms straight. Lower with the torso leaning forward until shoulders reach elbow height, then push up.', 'Lean forward to hit the chest, shoulders down, controlled descent.', 'Going too deep if the shoulders pull, dropping, shrugging.'],
  cable_fly: ['Chest', 'Pulleys at shoulder height, one step forward. Bring the hands together in front of the chest in an arc, elbows slightly bent, then open slowly.', 'Fixed elbow angle, squeeze the chest at the end.', 'Bending the arms (turns into a press), stretching too far back.'],
  pec_deck: ['Chest', 'Seated, back on the pad, forearms or hands on the handles. Bring them together, hold 1 s, open under control.', 'Handles at chest height, shoulder blades pinned to the pad.', 'Shoulders rolling forward, letting the weight snap back at the end of the set.'],

  // ── Back ───────────────────────────────────────────────────────────────────
  pullup: ['Lats, biceps, rhomboids', 'Hang with a wide grip, weight on a belt. Pull the chest to the bar by driving the elbows down, then lower to straight arms.', 'Start by pulling the shoulders down, chin over the bar, braced core.', 'Swinging, half reps, craning the neck to get the chin over.'],
  bb_row: ['Lats, rhomboids, traps, lower back', 'Torso bent 30-45°, flat back, bar at arm\'s length. Pull to the navel while squeezing the shoulder blades, lower slowly.', 'Neutral, still back, soft knees, elbows close.', 'Standing up to cheat, rounding the back, pulling with the arms only.'],
  tbar_row: ['Lats, rhomboids, traps', 'Bent over the bar, chest on the pad if the machine has one. Pull the handles to the belly, squeeze, release slowly.', 'Flat back, shoulders away from the ears, short pause at the top.', 'Rounding the back, jerking with the legs.'],
  lat_pull: ['Lats, biceps, rhomboids', 'Seated, thighs locked in, grip a bit wider than shoulders. Pull the bar to the upper chest, then let it up to straight arms.', 'Chest up, slight lean back, think of pulling with the elbows.', 'Pulling behind the neck, swinging back, letting the bar fly up.'],
  cable_row: ['Lats, rhomboids, biceps', 'Seated, feet braced, back straight. Pull the handle to the belly squeezing the shoulder blades, then extend letting the shoulders reach forward a little.', 'Torso nearly still, elbows close, chest high.', 'Rocking the torso, rounding the back, shrugging.'],
  face_pull: ['Rear delts, mid traps, rotator cuff', 'High pulley, rope. Pull toward the face, spreading the hands and raising the elbows, finish with fists by the ears.', 'Elbows high, external rotation at the end, light weight.', 'Too heavy, leaning back to pull with the body.'],
  pullover: ['Lats, teres major', 'High pulley, arms nearly straight. Sweep the bar or rope down to the thighs in an arc, return slowly.', 'Elbows slightly bent and fixed, slight forward lean, braced core.', 'Bending the arms (turns into triceps work), arching the lower back.'],

  // ── Shoulders ──────────────────────────────────────────────────────────────
  ohp: ['Front and side delts, triceps', 'Standing, bar on the upper chest. Press straight up moving the head back, then bring the head through at the top.', 'Glutes and abs tight, forearms vertical, bar over mid-foot.', 'Arching the lower back, pressing the bar forward, using leg drive.'],
  db_ohp: ['Front and side delts, triceps', 'Seated, upright back pad, dumbbells at ear height. Press overhead without clashing, lower under control.', 'Back against the pad, elbows slightly in front of the torso.', 'Arching hard, short range, slamming into lockout.'],
  lat_raise: ['Side delts', 'Standing, dumbbells at your sides. Raise the arms out to shoulder height, elbows soft, lower slowly.', 'Lead with the elbows, slight forward lean, light weight.', 'Shrugging, swinging the body, going above horizontal.'],
  cable_lat: ['Side delts', 'Low pulley, handle in the opposite hand. Raise the arm out to horizontal, lower slowly.', 'Constant tension, shoulder down, elbow slightly bent.', 'Pulling with the traps, twisting the torso.'],
  rear_delt: ['Rear delts, rhomboids', 'Torso bent almost horizontal, dumbbells under the chest. Spread the arms out to the sides, elbows soft, lower under control.', 'Think spread, not pull; thumbs slightly down.', 'Squeezing the shoulder blades hard (turns into a row), standing up.'],

  // ── Triceps ────────────────────────────────────────────────────────────────
  close_bench: ['Triceps, chest, front delts', 'Like a bench press with hands shoulder-width apart. Lower to the lower chest, elbows tucked, then press.', 'Elbows tucked, straight wrists, control at the bottom.', 'Grip too narrow (wrists), elbows flaring.'],
  skull: ['Triceps', 'Lying down, bar above the forehead, arms tilted slightly back. Bend the elbows to bring the bar to the forehead or behind the head, then extend.', 'Elbows fixed and in, only the forearms move.', 'Elbows flaring, turning it into a press, lowering too fast.'],
  tri_push: ['Triceps', 'High pulley, elbows pinned to your sides. Push the bar or rope down to straight arms, return to 90°.', 'Elbows still, slight forward lean, spread the rope at the bottom.', 'Elbows drifting forward, using body weight, shoulders rising.'],
  overhead_ext: ['Triceps (long head)', 'One dumbbell held with both hands overhead. Lower behind the head by bending the elbows, then extend.', 'Elbows pointing up, brace so you don\'t arch.', 'Elbows flaring, arching the back, short range.'],

  // ── Biceps ─────────────────────────────────────────────────────────────────
  bb_curl: ['Biceps, brachialis', 'Standing, underhand grip, arms straight. Curl the bar toward the shoulders, lower slowly.', 'Elbows pinned, neutral wrists, full descent.', 'Swinging the torso, elbows drifting forward, half reps.'],
  incl_curl: ['Biceps (long head)', 'Seated on a 45-60° incline, arms hanging. Curl underhand without moving the elbows forward, lower to a full stretch.', 'Arms vertical throughout, head and back on the pad.', 'Shoulders rolling forward, weight so heavy the range shrinks.'],
  hammer: ['Brachialis, brachioradialis, biceps', 'Standing, dumbbells in a neutral grip (thumbs up). Curl to the shoulders, lower under control.', 'Elbows fixed, wrists straight, alternating or together.', 'Swinging, rotating the wrists, raising the elbows.'],
  cable_curl: ['Biceps', 'Low pulley, bar or rope. Curl all the way up, squeeze, lower slowly.', 'Constant tension, elbows pinned, still torso.', 'Leaning back, letting the cable yank the arms down.'],

  // ── Quads ──────────────────────────────────────────────────────────────────
  bb_squat: ['Quads, glutes, adductors, lower back', 'Bar on the traps, feet shoulder-width. Sit down with knees tracking over the toes to parallel or below, then stand up.', 'Breathe in and brace before descending, weight mid-foot, neutral back.', 'Knees caving, heels lifting, back rounding at the bottom.'],
  front_sq: ['Quads, glutes, upper back', 'Bar on the front of the shoulders, elbows high. Descend with an upright torso, then drive up keeping the elbows high.', 'Elbows high, vertical torso, knees forward.', 'Elbows dropping, torso tipping forward, heels lifting.'],
  hack_sq: ['Quads, glutes', 'Back against the pad, feet mid-platform. Lower as deep as you can under control, push through the whole foot.', 'Back and hips pinned, knees in line with the toes.', 'Hips peeling off at the bottom, locking the knees, half reps.'],
  leg_press: ['Quads, glutes', 'Feet shoulder-width on the platform. Lower to about 90° at the knees, then press without locking out.', 'Lower back on the pad, knees in line with the toes.', 'Going so deep the pelvis tucks, locking the knees, pushing on your hands.'],
  lunge: ['Quads, glutes', 'Dumbbells in hand, long step forward, lower until the back knee nearly touches, push off the front leg and keep walking.', 'Upright torso, front knee over the foot, long enough step.', 'Step too short, knee caving, crashing onto the front leg.'],
  leg_ext: ['Quads', 'Seated, pad on the lower shins. Straighten the legs, hold 1 s at the top, lower slowly.', 'Knee aligned with the machine axis, back set, hands on the handles.', 'Using momentum, letting the weight drop, lifting the hips.'],

  // ── Hamstrings ─────────────────────────────────────────────────────────────
  rdl: ['Hamstrings, glutes, lower back', 'Standing, bar in hand, knees slightly bent. Push the hips back sliding the bar down the thighs to a stretch, then drive the hips forward.', 'Flat back, bar against the legs, knees almost fixed.', 'Rounding the back, bending the knees too much (squat), bar drifting away.'],
  sl_rdl: ['Hamstrings, glutes, hip stabilisers', 'On one leg, dumbbell in the opposite hand. Hinge forward as the free leg extends behind, then come back.', 'Hips square, flat back, soft standing knee.', 'Hips opening up, rounded back, rushing.'],
  leg_curl: ['Hamstrings', 'Lying face down, pad above the heels. Curl the legs toward the glutes, lower slowly.', 'Hips pressed into the bench, controlled lowering.', 'Lifting the hips, jerking.'],
  seat_curl: ['Hamstrings', 'Seated, thighs locked, pad under the calves. Pull the heels under the seat, return under control.', 'Lean slightly forward for a better stretch, thighs locked.', 'Letting it fly back, short range.'],

  // ── Glutes ─────────────────────────────────────────────────────────────────
  hip_thrust: ['Glutes, hamstrings', 'Upper back on a bench, bar over the hips. Drive the hips up until the torso is level, squeeze 1 s, lower.', 'Chin tucked, shins vertical at the top, pelvis tucked.', 'Arching the lower back instead of extending the hips, pushing through the toes.'],
  bulg_sq: ['Glutes, quads', 'Rear foot on a bench, dumbbells in hand. Drop straight down until the front thigh is parallel, drive up through the front heel.', 'Lean slightly forward for more glutes, stable front knee.', 'Front foot too close to the bench, knee caving, losing balance.'],
  cable_kick: ['Glute max', 'Ankle strapped to the low pulley, hands on the machine. Push the leg back by extending the hip, return slowly.', 'Still pelvis, braced core, short controlled movement.', 'Arching to go higher, rotating the pelvis.'],
  abd_mach: ['Glute medius', 'Seated, pads on the outside of the knees. Push the legs apart, hold 1 s, return slowly.', 'Back set or slight forward lean, controlled.', 'Letting the stack slam, using momentum.'],

  // ── Calves ─────────────────────────────────────────────────────────────────
  stand_calf: ['Calves (gastrocnemius)', 'Standing, balls of the feet on a step, legs straight. Rise onto the toes, hold 1 s, lower the heels for a stretch.', 'Full range, pause at top and bottom.', 'Bouncing, bending the knees, half reps.'],
  seat_calf: ['Calves (soleus)', 'Seated, knees at 90° under the pad. Raise the heels as high as possible, lower slowly to a stretch.', 'Pause at the bottom, push through the big toe.', 'Bouncing, rushing, short range.'],

  // ── Core ───────────────────────────────────────────────────────────────────
  plank: ['Deep core, rectus abdominis, shoulders', 'On forearms and toes. Keep the body in line from head to heels and breathe calmly.', 'Glutes and abs tight, elbows under shoulders, eyes on the floor.', 'Hips too high, lower back sagging, holding your breath.'],
  hang_leg: ['Lower abs, hip flexors', 'Hanging from the bar, raise the legs or knees in front of you by curling the pelvis, lower without swinging.', 'Curl the pelvis up, active shoulders, slow lowering.', 'Swinging, lifting the legs without curling the pelvis.'],
  ab_wheel: ['Abs, lats', 'Kneeling, hands on the wheel. Roll forward with a flat back as far as you can, then pull back by contracting the abs.', 'Pelvis tucked, arms straight, build range gradually.', 'Lower back sagging, going too far too soon.'],
  cable_crunch: ['Rectus abdominis', 'Kneeling facing the high pulley, rope behind the head. Curl the torso toward the floor bringing ribs to pelvis, return slowly.', 'Hips fixed, move the spine segment by segment.', 'Pulling with the arms, sitting back on the heels, moving the hips.'],
  dead_bug: ['Deep core', 'On your back, arms to the ceiling, knees at 90°. Extend one arm and the opposite leg toward the floor, return, alternate.', 'Lower back pressed down, exhale as you extend, slow.', 'Back lifting off, rushing.'],
  pallof: ['Obliques, deep core', 'Side-on to the pulley, handle at the chest. Press the arms out without letting the torso rotate, hold 1-2 s, return.', 'Hips and shoulders square, glutes tight.', 'Letting the torso twist, leaning toward the pulley.'],
  side_plank: ['Obliques, glute medius', 'On your side, on the forearm and the edge of the foot. Lift the hips to align the body and hold.', 'Elbow under shoulder, hips high, straight body.', 'Hips sagging, torso tipping forward.'],
  russian_t: ['Obliques, rectus abdominis', 'Seated, torso leaning back, feet down or up. Rotate the torso side to side bringing the hands toward the floor.', 'Straight back, rotate the torso (not just the arms).', 'Rounded back, arms-only movement, rushing.'],
  bird_dog: ['Lower back, glutes, deep core', 'On all fours. Extend one arm forward and the opposite leg back, hold 1-2 s, return, alternate.', 'Flat back, still pelvis, eyes on the floor.', 'Arching, lifting the leg too high, rotating the pelvis.'],

  // ── Home: chest ────────────────────────────────────────────────────────────
  h_knee_pushup: ['Chest, triceps, front delts', 'On hands and knees. Lower the chest toward the floor, then push to straight arms.', 'Body straight from knees to head, elbows at 45°.', 'Hips up, elbows at 90°, half reps.'],
  h_incline_pushup: ["Chest, triceps, front delts", "Hands on a table or countertop, body braced. Lower the chest to the edge, then push to straight arms.", "The higher the surface, the easier. Elbows at 45°.", "Sagging hips, unstable support."],
  h_band_pushup: ["Chest, triceps, front delts", "Band across the back, ends under the hands. Do a regular push-up against the resistance.", "The band resists most at the top: lock out without rushing.", "Band slipping under the hands, arched back."],
  h_band_pullup: ["Lats, biceps, traps", "Band looped on the bar, one knee or the feet in it. Pull until the chin clears the bar, lower to straight arms.", "Thinner band = harder. Shoulders down before pulling.", "Bouncing off the band at the bottom, half reps."],
  h_inv_row_bent: ["Lats, rhomboids, biceps", "Under a sturdy table, knees bent and feet on the floor. Pull the chest to the edge, lower to straight arms.", "Feet closer = easier. Body braced from shoulders to knees.", "Dropping hips, wobbly table."],
  h_elev_pike: ["Delts, triceps, traps", "Feet on a chair, hips high, hands on the floor. Lower the head between the hands, then push.", "The more the hips are over the shoulders, the closer to a handstand push-up.", "Flaring elbows, head hitting the floor."],
  h_box_pistol: ["Quads, glutes", "On one leg, the other straight in front. Lower under control until you sit on the chair, stand up without momentum.", "Lower chair = harder. Knee in line with the foot.", "Dropping onto the chair, swinging the torso."],
  h_glute_bridge: ["Glutes, hamstrings", "Lying on your back, feet flat. Lift the hips to a straight knees-hips-shoulders line, squeeze 1 s.", "Drive through the heels, ribs down.", "Arching the lower back instead of squeezing the glutes."],
  h_sl_thrust: ["Glutes, hamstrings", "Shoulders on the couch, one foot on the floor, other leg raised. Lift the hips to horizontal, lower under control.", "Keep the hips level, pause 1 s at the top.", "Hips rotating, lower back arching."],
  h_pushup: ['Chest, triceps, front delts', 'Hands slightly wider than shoulders, body braced. Lower the chest close to the floor, then push.', 'Plank body, elbows at 45°, chest nearly touching.', 'Hips sagging, head jutting forward, elbows flared.'],
  h_decl_pushup: ['Upper chest, front delts, triceps', 'Feet raised on a chair or bench. Lower the chest toward the floor, then push.', 'Strong brace, hands under shoulders.', 'Lower back sagging, short range.'],
  h_archer: ['Chest, triceps, front delts', 'Hands very wide. Lower toward one hand keeping the other arm straight, push up, alternate.', 'Straight arm is just support, braced body. Reps counted per side.', 'Twisting the torso, support arm bending.'],
  h_db_floor: ['Chest, triceps', 'Lying on the floor, dumbbells over the shoulders. Lower until the elbows touch the floor, then press.', 'Elbows at 45°, one-second pause on the floor.', 'Bouncing off the elbows, flaring to 90°.'],
  h_db_fly: ['Chest', 'Lying on the bench, dumbbells over the chest. Open the arms in an arc, elbows soft, to a stretch, then bring them back.', 'Fixed elbow angle, light weight.', 'Going too deep, bending the arms into a press.'],
  h_band_fly: ['Chest', 'Band anchored behind you at shoulder height. Bring the hands together in front of the chest in an arc, return slowly.', 'Elbows slightly bent, still torso.', 'Bending the arms, letting the band pull you back.'],

  // ── Home: back ─────────────────────────────────────────────────────────────
  h_neg_pullup: ['Lats, biceps', 'Get to the top of the bar (jump or chair), chin over. Lower as slowly as possible to straight arms.', '3-5 s descent, shoulders active all the way down.', 'Dropping, relaxing the shoulders at the bottom.'],
  h_inv_row: ['Lats, rhomboids, biceps', 'Lie under a sturdy table, hands on the edge. Pull the chest to the table with a straight body, lower.', 'Braced body, squeeze the shoulder blades at the top.', 'Hips sagging, wobbly table.'],
  h_chinup: ['Lats, biceps', 'Hang with an underhand grip, hands shoulder-width. Pull until the chin is over the bar, lower to straight arms.', 'Shoulders down to start, braced, full range.', 'Swinging, half reps.'],
  h_db_row: ['Lats, rhomboids', 'Hand and knee on a support, dumbbell in the other hand. Row the dumbbell to the hip, lower to a stretch.', 'Flat back, elbow close, pull toward the hip.', 'Twisting the torso, pulling with the biceps.'],
  h_band_pull: ['Lats, biceps', 'Band anchored high. Pull the hands to the upper chest driving the elbows down, return slowly.', 'Chest up, shoulders down.', 'Pulling with the arms only, letting go abruptly.'],
  h_band_row: ['Lats, rhomboids', 'Seated legs straight, band around the feet. Row to the belly squeezing the shoulder blades, return slowly.', 'Straight back, elbows close.', 'Leaning back, rounding the back.'],
  h_db_pullover: ['Lats, chest', 'Lying on the bench, one dumbbell in both hands over the chest. Lower behind the head with arms nearly straight, bring it back.', 'Elbows slightly bent and fixed, ribs down.', 'Arching, bending the arms, going too deep.'],
  h_band_apart: ['Rear delts, rhomboids', 'Arms straight in front, band in hand. Spread the arms until the band touches the chest, return slowly.', 'Shoulders down, arms straight, squeeze the shoulder blades.', 'Shrugging, bending the elbows.'],
  h_superman: ['Lower back, glutes', 'Lying face down, arms forward. Lift arms, chest and legs, hold 1-2 s, lower.', 'Eyes on the floor, controlled.', 'Throwing the head back, jerking.'],

  // ── Home: shoulders ────────────────────────────────────────────────────────
  h_pike_pushup: ['Front delts, triceps', 'In an inverted V, hips high. Lower the head toward the floor in front of the hands, then push.', 'Hips high, head travels in front of the hands.', 'Hips dropping (turns into a push-up), elbows flared.'],
  h_db_ohp_stand: ['Front and side delts, triceps', 'Standing, dumbbells at shoulder height. Press overhead, lower under control.', 'Glutes and abs tight, no arch.', 'Arching, using leg drive.'],
  h_band_ohp: ['Delts, triceps', 'Standing on the band, handles at the shoulders. Press overhead, lower slowly.', 'Braced, wrists over elbows.', 'Arching, letting go abruptly.'],
  h_band_lat: ['Side delts', 'Standing on the band, hands at your sides. Raise the arms out to horizontal, lower slowly.', 'Elbows slightly bent, shoulders down.', 'Shrugging, swinging.'],
  h_band_face: ['Rear delts, rotator cuff', 'Band anchored at face height. Pull toward the face spreading the hands, elbows high.', 'External rotation at the end, controlled return.', 'Elbows low, leaning back.'],

  // ── Home: triceps ──────────────────────────────────────────────────────────
  h_diamond: ['Triceps, chest', 'Push-up with hands close under the chest, thumbs and index fingers forming a diamond. Lower, then push.', 'Elbows along the body, braced body.', 'Elbows flared, hips sagging.'],
  h_bench_dip: ['Triceps, front delts', 'Hands on the edge of a bench behind you, legs in front. Lower by bending the elbows to 90°, push up.', 'Back close to the bench, shoulders down.', 'Going too deep, shoulders rolling forward.'],
  h_band_push: ['Triceps', 'Band anchored high. Elbows pinned, push down to straight arms, return slowly.', 'Elbows still.', 'Elbows drifting forward, leaning on the band.'],
  h_db_kick: ['Triceps', 'Torso bent, upper arm against the body, elbow at 90°. Extend the forearm back, return.', 'Upper arm fixed parallel to the floor, pause at extension.', 'Swinging the arm, elbow dropping.'],

  // ── Home: biceps ───────────────────────────────────────────────────────────
  h_db_curl: ['Biceps', 'Standing, dumbbells underhand. Curl to the shoulders, lower slowly.', 'Elbows fixed, full descent.', 'Swinging, elbows drifting forward.'],
  h_band_curl: ['Biceps', 'Standing on the band, palms forward. Bend the elbows, lower slowly.', 'Elbows pinned, controlled return.', 'Letting go abruptly, leaning back.'],
  h_conc_curl: ['Biceps', 'Seated, elbow against the inner thigh. Curl the dumbbell to the shoulder, lower to a straight arm.', 'Upper arm still, pause at the top.', 'Moving the torso, half reps.'],

  // ── Home: quads ────────────────────────────────────────────────────────────
  h_goblet: ['Quads, glutes', 'Dumbbell held against the chest. Sit down between the knees with an upright torso, then stand.', 'Elbows inside the knees at the bottom, heels down.', 'Rounded back, knees caving.'],
  h_kb_goblet: ['Quads, glutes', 'Kettlebell held by the horns against the chest. Squat as deep as you can with an upright torso, stand.', 'Heels down, knees over the toes.', 'Torso tipping, heels lifting.'],
  h_bw_split: ['Quads, glutes', 'Split stance, feet apart front to back. Drop straight down until the back knee nearly touches, come up.', 'Upright torso, weight on the front leg.', 'Front knee caving, stance too short.'],
  h_step_up: ['Quads, glutes', 'One foot on a stable step or chair. Step up by pushing through the top leg, lower under control.', 'Drive through the top heel, no push from the bottom leg.', 'Jumping off the bottom leg, unstable support.'],
  h_bw_bulgarian: ['Quads, glutes', 'Rear foot on a chair or sofa. Lower until the front thigh is parallel, come up.', 'Stable front knee, controlled descent.', 'Front foot too close, losing balance.'],
  h_tempo_squat: ['Quads, glutes', 'Bodyweight squat: lower over 3-4 s, pause at the bottom, stand up.', 'Steady slow tempo, heels down, arms forward.', 'Speeding up, half reps.'],

  // ── Home: hamstrings ───────────────────────────────────────────────────────
  h_db_rdl: ['Hamstrings, glutes', 'Dumbbells in front of the thighs, soft knees. Push the hips back sliding the dumbbells down the legs, stand up.', 'Flat back, dumbbells close to the legs.', 'Rounding the back, bending the knees too much.'],
  h_band_rdl: ['Hamstrings, glutes', 'Standing on the band, hands in front of the thighs. Hinge by pushing the hips back, stand up squeezing the glutes.', 'Flat back, move from the hips.', 'Rounded back, pulling with the arms.'],
  h_kb_swing: ['Glutes, hamstrings, lower back', 'Kettlebell between the legs, hips back. Snap the hips forward to send the bell to chest height, let it swing back down.', "It's a hip drive, not a squat or an arm raise; brace at the top.", 'Lifting with the arms, rounded back, leaning back at the top.'],
  h_sl_rdl_bw: ['Hamstrings, glutes, balance', 'On one leg, hinge forward as the other leg extends behind, come back.', 'Hips square, flat back.', 'Hips opening up, rounded back.'],
  h_nordic: ['Hamstrings', 'Kneeling, ankles anchored. Lower the torso toward the floor as slowly as possible, catch yourself with the hands, push back up.', 'Straight line from knees to head, slowest possible descent.', 'Breaking at the hips, dropping.'],
  h_slider_curl: ['Hamstrings, glutes', 'On your back, heels on towels or sliders, hips up. Slide the legs out straight, then pull the heels back.', 'Hips high throughout.', 'Hips dropping, rushing.'],

  // ── Home: glutes ───────────────────────────────────────────────────────────
  h_db_thrust: ['Glutes, hamstrings', 'Upper back on a sofa or bench, dumbbell on the hips. Drive the hips up, squeeze 1 s, lower.', 'Chin tucked, shins vertical at the top.', 'Arching instead of extending the hips.'],
  h_sl_bridge: ['Glutes, hamstrings', 'On your back, one foot down, the other leg up. Drive the hips up through the heel, lower.', 'Level pelvis, squeeze at the top.', 'Pelvis tilting, pushing through the toes.'],
  h_band_walk: ['Glute medius', 'Band around the knees or ankles, half squat. Step sideways without losing tension.', 'Knees pushed out, stable torso.', 'Feet coming together, standing up.'],

  // ── Home: calves ───────────────────────────────────────────────────────────
  h_sl_calf: ['Calves', 'On one leg, ball of the foot on a step, hand on the wall. Rise onto the toes, lower the heel.', 'Full range, pause at the top.', 'Bouncing, bending the knee.'],
  h_db_calf: ['Calves', 'Dumbbells in hand, balls of the feet on a step. Rise onto the toes, hold, lower slowly.', 'Pause at top and bottom.', 'Bouncing, half reps.'],

  // ── Home: core ─────────────────────────────────────────────────────────────
  h_hollow: ['Rectus abdominis, deep core', 'On your back, arms overhead, legs straight. Lift shoulders and legs while pressing the lower back down, hold.', 'Lower back glued to the floor; bend the knees if needed.', 'Back arching, holding your breath.'],
  h_lying_leg: ['Lower abs, hip flexors', 'On your back, hands under the glutes. Raise straight legs to vertical, lower slowly without touching the floor.', 'Lower back pressed down, slow lowering.', 'Back arching, using momentum.'],
}
