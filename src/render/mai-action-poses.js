import { KNOCKDOWN_FRAMES } from '../combat/fighter.js';
import { weaponMotion } from './weapon-motion.js';
import { applyKickBalance } from './fighter-motion.js';

export const maiPosePaths = [
  '/assets/characters/mai/wind-action-poses.png',
  '/assets/characters/mai/wind-low-poses.png',
  '/assets/characters/mai/wind-walk-poses.png',
  '/assets/characters/mai/wind-kick-poses.png',
  '/assets/characters/mai/wind-punch-poses.png',
];

const standingKicks = {
  side: [[250, 490], [680, 490], [1207, 490]],
  rise: [[365, 997], [680, 997], [1250, 997]],
};
const kickHands = [
  [[365, 140], [764, 143], [1303, 141]],
  [[365, 776], [769, 635], [1308, 655]],
];

function drawStandingKick(ctx, image, fighter, name, drawWeapon) {
  const attack = fighter.attack;
  const air = name === 'maiAirSide' || name === 'maiAirDrop';
  const pulse = fighter.activePulse;
  const style = air ? 'side' : pulse?.kickStyle ?? attack?.kickStyle;
  const anchors = standingKicks[style];
  if (!image || !anchors || (!air && name !== 'kick' && !pulse?.kickStyle)) return false;
  const { elapsed, startup, active, recovery } = attack;
  if (attack.maiPreviousPose && elapsed < Math.min(2, startup)) return false;
  const age = elapsed - startup - active;
  if (!pulse && age >= recovery * .7) return false;
  const column = pulse ? 1 : elapsed < startup ? 0 : age < 0 ? 1 : 2;
  const rising = style === 'rise';
  // Pass through the bent-knee pose before returning from the high kick to guard.
  const retracting = rising && column === 2 && age < recovery * .3;
  const row = Number(rising && !retracting);
  const [x, y] = retracting ? standingKicks.side[2] : anchors[column];
  const scale = (fighter.sprite.displaySize ?? 128) * .86 / 467;
  ctx.save();
  if (air && !fighter.onGround) {
    ctx.translate(0, -20);
    if (name === 'maiAirDrop' && column === 1) {
      ctx.translate(0, -64);
      ctx.rotate(.36);
      ctx.translate(0, 64);
      ctx.scale(.8, 1);
    }
  }
  ctx.drawImage(image, column * 512, row * 512, 512, 512,
    (column * 512 - x) * scale, (row * 512 - y) * scale, 512 * scale, 512 * scale);
  const [handX, handY] = kickHands[row][column];
  drawWeapon([(handX - x) * scale, (handY - y) * scale]);
  ctx.restore();
  return true;
}

// Crop edges, ground pivot and forward hand in image pixels.
const poses = {
  guard: [40, 0, 252, 318, 151, 309, 206, 92],
  runA: [320, 8, 564, 315, 444, 301, 536, 113],
  runB: [605, 18, 866, 319, 748, 309, 838, 125],
  jump: [945, 0, 1141, 242, 1046, 284, 1110, 94],
  low: [48, 403, 238, 647, 143, 638, 211, 507],
  lowStep: [345, 405, 582, 648, 458, 637, 523, 510],
  block: [640, 327, 858, 648, 744, 636, 794, 397],
  dash: [899, 404, 1176, 648, 1048, 630, 1004, 494],
  palm: [19, 659, 273, 978, 132, 960, 249, 739],
  punch: [321, 659, 579, 975, 428, 957, 550, 753],
  kick: [593, 649, 888, 978, 708, 961, 731, 740],
  sweep: [887, 725, 1199, 976, 1001, 941, 1054, 826],
  hit: [15, 998, 250, 1308, 143, 1289, 222, 1076],
  down: [275, 1197, 609, 1305, 440, 1284],
  windup: [609, 996, 876, 1312, 738, 1294, 799, 1136],
  cast: [893, 1010, 1199, 1308, 1027, 1286, 1173, 1102],
};

const lowPoses = {
  lowPalm: [70, 101, 470, 469, 247, 452, 413, 265],
  lowPunch: [592, 100, 1007, 469, 775, 452, 968, 263],
  lowBlock: [1115, 83, 1423, 473, 1272, 457, 1382, 220],
  fall: [27, 682, 575, 972, 281, 952],
  gather: [580, 530, 941, 972, 782, 956, 873, 738],
  slash: [1010, 566, 1496, 973, 1287, 956, 1461, 681],
};

// Heel contact, weight transfer, passing and push-off, repeated for the other leg.
const walkPoses = [
  [0, 0, 443, 443, 244, 424, 200, 265],
  [443, 0, 887, 443, 687, 425, 663, 270],
  [887, 0, 1330, 443, 1131, 425, 1127, 269],
  [1330, 0, 1774, 443, 1578, 423, 1621, 256],
  [0, 443, 443, 887, 243, 867, 297, 692],
  [443, 443, 887, 887, 686, 868, 741, 695],
  [887, 443, 1330, 887, 1131, 868, 1174, 694],
  [1330, 443, 1774, 887, 1576, 867, 1641, 686],
];
const walkCycleDistance = 96;

// Both hands share a planted stance. Each row has its own preparation and extension.
const punchPoses = {
  guard: [0, 0, 623, 630, 321, 594, 411, 177],
  palm: [623, 0, 1247, 630, 904, 594, 1158, 162],
  windup: [0, 630, 623, 1261, 318, 1224, 280, 885],
  punch: [623, 630, 1247, 1261, 900, 1224, 1166, 794],
};

const strikes = {
  light_punch: ['guard', 'palm', 'guard'],
  heavy_punch: ['windup', 'punch', 'guard'],
  kick: ['guard', 'kick', 'guard'],
  risingKick: ['low', 'kick', 'guard'],
  lowKick: ['low', 'sweep', 'low'],
  sweep: ['lowStep', 'sweep', 'low'],
  maiAirSide: ['jump', 'kick', 'jump'],
  maiAirDrop: ['jump', 'kick', 'jump'],
  skill_1: ['windup', 'slash', 'guard'],
  skill_2: ['windup', 'cast', 'guard'],
  ultimate: ['windup', 'slash', 'guard'],
  maiCrosswind: ['dash', 'kick', 'guard'],
  maiFinisher: ['low', 'kick', 'guard'],
  maiLowPalm: ['low', 'lowPalm', 'low'],
  maiLowPunch: ['low', 'lowPunch', 'low'],
};

function maiPunchMotion(attack) {
  if (attack?.kickStyle || attack?.lowStance || attack?.mainWeapon || attack?.pickupWeapon
    || (attack?.id !== 'light' && attack?.id !== 'heavy')
    || (attack.animation && !['light_punch', 'heavy_punch'].includes(attack.animation))) return null;
  const rear = attack.limbSide === 'right';
  const age = attack.elapsed - attack.startup;
  const load = Math.min(1, attack.elapsed / Math.max(1, attack.startup - 1));
  const release = Math.max(0, 1 - (age - attack.active) / Math.max(1, attack.recovery * .55));
  const drive = age < 0 ? -Math.sin(load * Math.PI / 2) * .46 : Math.min(1, release);
  return {
    rear,
    // The hip moves less than the shoulder, with a stronger turn on the rear-hand strike.
    shear: drive * (rear ? .105 : .052),
    width: 1 - Math.abs(drive) * (rear ? .055 : .025),
  };
}

export function maiPoseName(fighter, name, time, stride, transition = {}) {
  const attack = fighter.attack;
  if (name === 'ko') return time < 75 ? 'hit' : time < 170 ? 'fall' : 'down';
  if (name === 'knockdown') {
    const age = (fighter.knockdownFrames ?? KNOCKDOWN_FRAMES) - fighter.knockdown;
    return age < 4 ? 'hit' : age < 10 ? 'fall' : fighter.knockdown > 8 ? 'down'
      : fighter.knockdown > 4 ? 'low' : 'lowStep';
  }
  if (name === 'hit') return 'hit';
  if (attack?.pickupWeapon === 'blaster') {
    const { amount } = weaponMotion(attack);
    return amount >= .72 ? 'cast' : amount >= .25 ? 'windup' : 'guard';
  }
  if (attack) {
    const normal = name === 'light_punch' || name === 'heavy_punch';
    const armed = normal && (attack.mainWeapon === 'blade' || attack.pickupWeapon);
    const poseSet = attack.kickStyle === 'rise' ? 'risingKick'
      : attack.kickStyle === 'low' ? 'lowKick' : armed ? (attack.projectile ? 'skill_2' : 'skill_1') : name;
    const [windup, strike, recovery] = strikes[poseSet] ?? strikes[{
      light: 'light_punch', heavy: 'heavy_punch', kick: 'kick',
    }[attack.id]] ?? strikes.skill_1;
    const age = attack.elapsed - attack.startup;
    const punchMotion = maiPunchMotion(attack);
    const rearPunch = punchMotion?.rear;
    const airborne = !fighter.onGround && !attack.pickupWeapon && !attack.mainWeapon;
    if (age < 0 || (attack.pulses && !fighter.activePulse && fighter.attackActive)) {
      if (attack.maiPreviousPose && attack.elapsed < Math.min(2, attack.startup)) return attack.maiPreviousPose;
      return airborne ? 'jump' : rearPunch ? 'windup' : windup;
    }
    if (fighter.attackActive) return punchMotion ? (rearPunch ? 'punch' : 'palm') : strike;
    if (punchMotion && !airborne && age < attack.active + 3) return rearPunch ? 'punch' : 'palm';
    if (punchMotion && age < attack.active + Math.ceil(attack.recovery / 3)) {
      return airborne ? 'jump' : rearPunch ? 'windup' : 'block';
    }
    if (airborne) return 'jump';
    if (attack.id === 'ultimate' && age < attack.active + 7) return 'lowStep';
    return recovery;
  }
  if (transition.landing > 0 && ['idle', 'run', 'crouch'].includes(name)) return 'lowStep';
  if (transition.turn > 0 && ['idle', 'run'].includes(name)) return 'block';
  if (name === 'run') return Math.floor(stride / 17) % 2 ? 'runA' : 'runB';
  if (name === 'crouchWalk') return Math.floor(stride / 10) % 2 ? 'lowStep' : 'low';
  if (name === 'block') return fighter.crouching ? 'lowBlock' : 'block';
  if (name === 'jump') {
    if (fighter.freeFlying) return transition.flightStart > 35 ? 'lowStep'
      : fighter.flightVelocityY > 95 ? 'lowStep' : 'jump';
    if (fighter.runJump?.frames < 3) return 'runA';
    return fighter.vy > 75 ? 'lowStep' : 'jump';
  }
  if (name === 'roll') return fighter.dash.elapsed < fighter.dash.frames * .84 ? 'jump' : 'low';
  if (name === 'dash') return fighter.dash.elapsed === 0 || fighter.dash.elapsed >= fighter.dash.frames * .72
    ? 'lowStep' : 'dash';
  if (name === 'crouch') return 'low';
  return name === 'charge' ? 'gather' : 'guard';
}

export function drawMaiPose(ctx, images, fighter, name, time, animationTime, stride, drawWeapon, transition) {
  if (drawStandingKick(ctx, images[3], fighter, name, drawWeapon)) return true;
  const pose = maiPoseName(fighter, name, time, stride, transition);
  const base = poses[pose];
  const attack = fighter.attack;
  const motion = maiPunchMotion(attack);
  const linked = attack?.maiPreviousPose && attack.elapsed < Math.min(2, attack.startup);
  const punching = images[4] && fighter.onGround && punchPoses[pose]
    && ((motion && ['light_punch', 'heavy_punch'].includes(name))
      || (linked && pose === attack.maiPreviousPose));
  const walking = name === 'run' && (pose === 'runA' || pose === 'runB') && images[2];
  const image = punching ? images[4] : walking || images[base ? 0 : 1];
  const walkFrame = Math.floor(Math.abs(stride) / walkCycleDistance * walkPoses.length) % walkPoses.length;
  const frame = punching ? punchPoses[pose] : walking ? walkPoses[walkFrame] : base ?? lowPoses[pose];
  if (!image || !frame) return false;
  const [left, top, right, bottom, anchorX, anchorY, handX, handY] = frame;
  const scale = (fighter.sprite.displaySize ?? 128) * .86 / (punching ? 576 : walking ? 404 : base ? 298 : 407);
  const width = right - left;
  const height = bottom - top;
  const bob = !punching && (pose === 'guard' || pose === 'gather') ? Math.sin(animationTime / 145) * .012 : 0;
  ctx.save();
  if (!punching && motion && ['palm', 'punch', 'windup', 'block'].includes(pose)) {
    const shear = linked ? (pose === 'punch' ? .105 : .052) : motion.shear;
    ctx.transform(motion.width, 0, -shear, 1, 0, 0);
  }
  if (name === 'jump' && transition?.flightLean) {
    ctx.translate(0, -49);
    ctx.rotate(transition.flightLean);
    ctx.translate(0, 49);
  }
  if (pose === 'sweep' && fighter.attack?.kickStyle === 'low') ctx.scale(.8, 1);
  if (pose === 'kick') applyKickBalance(ctx, fighter.attack);
  if (pose === 'cast' && fighter.attack?.pickupWeapon === 'blaster') {
    const { angle } = weaponMotion(fighter.attack);
    const recoil = (-.10 - angle) / .26;
    ctx.transform(1, 0, .06 * recoil, 1, 0, 0);
  }
  if (name === 'roll' && pose === 'jump') {
    ctx.translate(0, -31);
    ctx.rotate(Math.PI * 2 * fighter.dash.elapsed / (fighter.dash.frames * .84));
    ctx.translate(0, 46);
  }
  ctx.scale(1 - bob * .4, 1 + bob);
  const drawBody = () => ctx.drawImage(image, left, top, width, height,
    (left - anchorX) * scale, (top - anchorY) * scale, width * scale, height * scale);
  drawBody();
  if (handX && !['hit', 'knockdown', 'ko'].includes(name)) {
    drawWeapon([(handX - anchorX) * scale, (handY - anchorY) * scale], drawBody);
  }
  ctx.restore();
  return true;
}
