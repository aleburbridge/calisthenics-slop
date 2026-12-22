import type { Progression } from './types';

// Keys follow the original photo sets. The squat program has since changed step numbers.
const exerciseCaptions: Partial<Record<string, string[]>> = {
  pushup_01: [
    'Stand with your feet together and both palms flat on the wall at shoulder width.',
    'Keep your body straight as you bend your elbows. Bring your forehead gently to the wall, then press back.',
  ],
  pushup_02: [
    'With feet together, lean onto a sturdy raised surface. Keep your arms straight and hands shoulder-width apart.',
    'Lower your chest to the edge, keeping your body in line. Press back up.',
  ],
  pushup_03: [
    'Kneel with your feet together and palms flat. Form a straight line from your knees to your shoulders.',
    'Pivot at the knees as you lower your chest to a fist’s height above the floor. Press back up.',
  ],
  pushup_04: [
    'Start in a high plank with a basketball directly under your hips.',
    'Lower your body as one unit until your hips brush the ball. Push back up.',
  ],
  pushup_05: [
    'Set up in a high plank with a tennis ball or baseball under your chest.',
    'Lower until your chest lightly touches the ball. Pause, then press back up.',
  ],
  pushup_06: [
    'Bring your hands together under your chest so the tips of your index fingers meet.',
    'Lower your chest to the backs of your hands, then press up to straight arms.',
  ],
  pushup_07: [
    'Support yourself on one straight arm and rest the other palm on a basketball.',
    'Bend both elbows until your chest touches the raised hand. Press back up. Switch sides between sets.',
  ],
  pushup_08: [
    'Place one palm under your breastbone and the other hand behind your back. Position a basketball under your hips.',
    'Bend your supporting arm until your hips touch the ball, then press back up. Work both sides.',
  ],
  pushup_09: [
    'Keep one palm under your chest and reach the other hand out to the side onto a basketball.',
    'Let the ball roll outward as you lower your chest to a fist’s height above the floor. Press back up and repeat on both sides.',
  ],
  pushup_10: [
    'Balance on one hand directly under your chest. Keep your hips in line with your spine and your free hand behind your back.',
    'Lower slowly until your chin is about a fist’s height above the floor. Push back up. Switch arms between sets.',
  ],

  squat_02: [
    'Hinge forward and place both hands on a low, sturdy bench. Let your hands take some of your weight.',
    'Bend your hips and knees until your thighs meet your calves. Use the bench for support as you stand.',
  ],
  squat_03: [
    'Hold a sturdy support above thigh height with both arms reaching forward and slightly down.',
    'Lower slowly into a deep squat, keeping your back straight. Use your hands for support as you rise.',
  ],
  squat_04: [
    'Stand with your feet shoulder-width apart, toes turned out slightly and arms crossed at your chest.',
    'Bend your hips and knees until your knees form right angles. Stand back up.',
  ],
  squat_05: [
    'Stand tall with your feet shoulder-width apart or slightly wider. Cross your arms over your chest.',
    'Lower under control until the backs of your thighs meet your calves. Keep your heels down as you stand.',
  ],
  squat_06: [
    'Bring your heels together, turn your toes slightly out and reach both arms forward.',
    'Sink into a full squat. Draw your shins forward to keep your balance, then rise with your heels down.',
  ],
  squat_08: [
    'Balance on one foot. Extend your arms and lift the other foot forward to about thigh height.',
    'Squat halfway on the standing leg, keeping your back flat and heel down. Stand and repeat on both sides.',
  ],
  squat_09: [
    'Stand on one leg with a basketball beside your planted foot. Extend your free leg forward.',
    'Squat fully, then press down on the ball with one hand to help start the ascent. Work both legs.',
  ],
  squat_10: [
    'Balance on one leg and hold the other as straight as you can in front of you.',
    'Reach forward as you lower until your supporting thigh meets your calf. Stand without assistance. Work both legs.',
  ],

  pullup_01: [
    'Face a sturdy upright support with your toes 3–6 inches from its base. Grip it at chest height.',
    'Lean back with your body straight until your arms extend and your upper back stretches. Pull yourself upright again.',
  ],
  pullup_02: [
    'Grip a sturdy horizontal support from below. Keep your body straight, with your weight on your hands and heels.',
    'Pull your chest toward the support without bending your knees or letting your hips sag. Lower slowly.',
  ],
  pullup_03: [
    'Hang from the bar with your heels on a raised support. Keep your shoulders engaged and your legs straight.',
    'Pull your chin above the bar, pressing through your heels for assistance. Lower under control.',
  ],
  pullup_04: [
    'Start halfway up with your elbows bent about 90 degrees and upper arms level with the floor.',
    'Pull your chin above the bar. Let your elbows move forward naturally, then lower to the halfway position.',
  ],
  pullup_05: [
    'Hang with your hands about shoulder-width apart. Keep a slight bend in your elbows.',
    'Pull until your chin clears the bar, then lower slowly to the starting position.',
  ],
  pullup_06: [
    'Hang with your hands close together, no more than four inches apart.',
    'Keep your legs still as you pull your chin above the bar. Lower under control.',
  ],
  pullup_07: [
    'Grip the bar with one hand and wrap your other hand around that wrist. Try an underhand or neutral grip.',
    'Pull smoothly until your chin clears the bar. Lower slowly and switch sides between sets.',
  ],
  pullup_08: [
    'Hold the bar with one hand. Start with your elbow bent 90 degrees and your upper arm horizontal.',
    'Pull until your chin clears the bar, then return to the right-angle bend. Switch arms between sets.',
  ],
  pullup_09: [
    'Grip the bar with one hand. With the other, hold a towel looped over the bar at about eye level.',
    'Use the towel to start the pull. Release it halfway up and finish with your chin above the bar. Lower under control and work both sides.',
  ],
  pullup_10: [
    'Hang from one hand with a slight bend in your elbow. Keep your free hand behind your back.',
    'Pull your chin over the bar without swinging. Lower slowly and switch arms between sets.',
  ],

  legraise_01: [
    'Sit on the edge of a bench, grip it beside your hips and lean back slightly. Extend both legs with your feet off the floor.',
    'Draw your knees toward your chest as you sit up. Finish exhaling at the top, then extend your legs again.',
  ],
  legraise_02: [
    'Lie on your back with your knees bent 90 degrees and your heels just off the floor.',
    'Exhale and lift your knees over your hips. Keep the same bend in your knees as you raise and lower your legs.',
  ],
  legraise_03: [
    'Lie on your back and lift your heels off the floor. Bend your knees about 45 degrees from straight.',
    'Raise your thighs to vertical, then lower slowly. Hold the same knee angle throughout.',
  ],
  legraise_04: [
    'Lie on your back. Raise your bent knees over your hips, then straighten your legs toward the ceiling.',
    'Lower both legs together, keeping your knees straight.',
    'Stop an inch or two above the floor. Bend your knees to start the next raise.',
  ],
  legraise_05: [
    'Lie on your back with straight legs and your heels just off the floor. Press your palms down to steady your torso.',
    'Lift your feet directly over your hips. Keep your legs straight as you lower them back to a hover.',
  ],
  legraise_06: [
    'Hang straight from the bar with your shoulders engaged and your legs together.',
    'Bring your knees to hip height, bending them to 90 degrees. Lower without swinging.',
  ],
  legraise_07: [
    'Hang from the bar and bend your knees about 45 degrees from straight.',
    'Lift from your hips until your thighs are level with the floor. Keep the bend in your knees as you lower.',
  ],
  legraise_08: [
    'From a hang, raise your bent knees to hip height. Straighten your legs out in front of you.',
    'Slowly lower your legs together, keeping both knees straight.',
    'Finish in a straight hang. Let any swing settle before the next raise.',
  ],
  legraise_09: [
    'Hang from the bar. Raise your straight legs to about 45 degrees from vertical and pause.',
    'Lift your legs until they are parallel to the floor, then lower only to the 45-degree position.',
  ],
  legraise_10: [
    'Hang with your legs straight and together. Keep your shoulders and abdomen engaged.',
    'Exhale fully as you raise your straight legs to hip height. Lower slowly without swinging.',
  ],

  bridge_01: [
    'Lie on your back with knees bent and feet flat, about shoulder-width apart. Rest your hands on your abdomen.',
    'Lift your hips until your shoulders, hips and knees line up. Pause, then lower to the floor.',
  ],
  bridge_02: [
    'Sit upright with your legs straight in front of you and palms beside your hips. Point your fingers toward your feet.',
    'Press through your hands and heels until your shoulders, hips and ankles line up. Lower to sitting.',
  ],
  bridge_03: [
    'Rest your shoulders on a stable knee-high bench. Plant your feet on the floor and place your palms beside your head on the bench.',
    'Press into the bench to lift your shoulders and arch your back. Keep a bend in your elbows, then lower.',
  ],
  bridge_04: [
    'From a bridge, bend your elbows until the crown of your head just brushes the floor. Keep your weight on your hands and feet.',
    'Press through your palms to lift back into a full arch. Pause before lowering again.',
  ],
  bridge_05: [
    'Rest your lower back on a basketball. Plant your hands beside your head and your feet about shoulder-width apart.',
    'Push through your hands and feet until your back arches clear of the ball. Lower slowly onto it.',
  ],
  bridge_06: [
    'Lie on your back with knees bent and feet flat. Place your palms beside your head, fingers pointing toward your feet.',
    'Press up into a full arch with your head between your arms and your gaze behind you. Lower under control.',
  ],
  bridge_07: [
    'Stand with your back to a wall. Reach overhead and bend back until you can see the wall and place your palms on it.',
    'Walk your hands down the wall one at a time, bending your knees as you go.',
    'Set both palms flat on the floor to finish in a full bridge.',
  ],
  bridge_08: [
    'Start in a bridge near the wall. Place one palm on the wall and press into it as you bring the other hand up.',
    'Walk your hands up the wall until you are almost upright.',
    'Push gently away from the wall to finish standing on your own.',
  ],
  bridge_09: [
    'Stand with your hands on your hips. Move your hips forward as you begin to arch back.',
    'When you can see the floor, reach both hands back over your shoulders.',
    'Extend your arms and plant your palms on the floor. Finish in a full bridge.',
  ],
  bridge_10: [
    'Bend back from standing into a full bridge with both palms on the floor.',
    'Shift your weight toward your feet. Press through your palms and fingertips until your hands lift clear.',
    'Bring your hips back over your feet as you straighten up. Finish with your arms at your sides.',
  ],

  hspu_01: [
    'Set your hands and head in a triangle near the wall. Tuck one knee near the elbow on that side and extend the other leg back.',
    'Lift your legs to the wall, then slowly straighten them. Hold with your body aligned and your hands pressing down.',
  ],
  hspu_02: [
    'Squat with your palms flat. Lean forward and brace your knees against the outsides of your elbows.',
    'Shift your weight onto your hands until both feet lift. Tuck your legs in and hold your balance.',
  ],
  hspu_03: [
    'Plant your palms shoulder-width apart, 6–10 inches from the wall. Bend one knee and extend the other leg back.',
    'Kick up gently until your heels meet the wall. Straighten your legs and hold with your arms straight.',
  ],
  hspu_04: [
    'Start in a wall handstand with straight arms, feet together and heels against the wall.',
    'Bend your elbows until your head is halfway to the floor. Press back to straight arms.',
  ],
  hspu_05: [
    'Hold a handstand with your heels resting lightly against the wall and your hands shoulder-width apart.',
    'Lower under control until the top of your head brushes the floor. Press back up, keeping your heels in contact with the wall.',
  ],
  hspu_06: [
    'Balance against the wall with your hands close enough for your index fingers to touch.',
    'Bend both elbows until your head lightly touches the floor. Press back to straight arms.',
  ],
  hspu_07: [
    'In a wall handstand, place one palm on a basketball. Share your weight evenly between both hands.',
    'Bend both elbows until your head just touches the floor. Push back up and switch sides between sets.',
  ],
  hspu_08: [
    'With your heels on the wall, shift onto one straight arm. Reach your free arm to the side for balance.',
    'Bend the supporting arm to lower your head halfway to the floor. Press back up. Work both sides.',
  ],
  hspu_09: [
    'In a wall handstand, slide one hand forward until that arm is straight, keeping your fingertips on the floor.',
    'Bend the supporting arm until your head brushes the floor. Pause, then press back up. Work both sides.',
  ],
  hspu_10: [
    'Balance on one hand with a slight arch in your back and both heels against the wall. Extend your free arm to the side.',
    'Lower until your head just touches the floor. Press back up, using a small upward leg kick if needed. Switch arms between sets.',
  ],

  squat_wall_half: [
    'Stand beside a wall with one palm resting on it. Balance on one foot and extend your other leg forward.',
    'Bend your standing knee and lower halfway, keeping your lifted foot off the floor. The chair shows the target depth. Stand up and switch legs between sets.',
  ],
  squat_wall_full: [
    'Stand beside a wall and use one palm for balance. Extend your free leg forward and lower until your thigh meets your calf. Reach your other arm forward, then press through your planted foot to stand. Switch legs between sets.',
  ],
  dead_bug: [
    'Lie on your back with both arms reaching up. Bend your hips and knees to 90 degrees and press your lower back into the mat.',
    'Slowly reach one arm overhead and extend the opposite leg. Stop just above the floor, keeping your other arm up and knee bent.',
    'Return to the starting position, then reach with the other arm and leg. Alternate sides without lifting your lower back.',
  ],
  posterior_tilt_plank: [
    'Aim for the position on the right. Rest on your forearms and toes with your elbows under your shoulders. Squeeze your glutes and tuck your tailbone to flatten the arch shown on the left. Hold that tilt as you breathe.',
  ],
};

// The two wall squats have no asset key in either the guest or cloud program.
const customPhotoSets: Partial<Record<string, string>> = {
  'Half Wall-Supported One-Leg Squats': 'squat_wall_half',
  'Wall-Supported Full One-Leg Squats': 'squat_wall_full',
  'Dead Bugs': 'dead_bug',
  'Posterior Tilt Plank': 'posterior_tilt_plank',
};

export function exercisePhotos({ name, image_asset_name }: Pick<Progression, 'name' | 'image_asset_name'>) {
  const asset = customPhotoSets[name] ?? image_asset_name;
  if (!asset) return;
  return exerciseCaptions[asset]?.map((caption, index) => ({
    caption,
    file: `${asset}-${index + 1}.jpg`,
  }));
}
