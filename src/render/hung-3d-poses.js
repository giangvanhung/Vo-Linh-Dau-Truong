export const hung3dPaths = Object.fromEntries(
  ['move', 'strikes', 'skills', 'fall'].map(kind => [kind, '/assets/characters/hung/hung-3d-' + kind + '.png']),
);

// Each cell has its own hip and contact baseline. Airborne cells use a virtual floor.
const anchors = {
  move: [[151,310],[154,309],[157,309],[157,310],[151,306],[159,301],[164,306],[155,306],
    [140,302],[156,288],[157,301],[162,285],[149,303],[145,303],[139,302],[156,296]],
  strikes: [[151,306],[152,305],[144,305],[156,305],[149,303],[127,302],[124,303],[140,302],
    [145,303],[127,302],[127,303],[143,303],[156,300],[147,289],[114,284],[156,298]],
  skills: [[151,313],[155,313],[139,313],[164,313],[151,314],[151,314],[139,314],[156,314],
    [150,294],[140,291],[140,296],[156,294],[149,304],[149,303],[151,303],[157,304]],
  fall: [[151,313],[173,313],[184,313],[190,313],[160,296],[151,286],[154,293],[163,296],
    [162,233],[158,233],[152,231],[152,231],[165,269],[151,269],[157,273],[158,273]],
};

function poseFor(fighter, name, landing, stateTime) {
  const attack = fighter.attack;
  if (name === 'knockdown' || name === 'ko') {
    const remaining = fighter.knockdown;
    const age = Math.max(0, fighter.knockdownFrames - remaining);
    if (name === 'ko') return ['fall', Math.min(11, 1 + Math.floor(stateTime / 34))];
    if (age < 22) return ['fall', Math.min(11, 1 + Math.floor(age / 2))];
    return ['fall', remaining <= 16 ? 12 + Math.floor((16 - remaining) / 4) : 11];
  }
  if (name === 'hit') return ['fall', stateTime < 65 ? 1 : 2];
  if (name === 'block') return ['move', 12];
  if (name === 'charge') return ['skills', 12 + Math.min(2, Math.floor(stateTime / 95))];
  if (name === 'roll') return ['move', stateTime < 48 ? 4 : stateTime < 142 ? 15 : 6];
  if (name === 'dash') return ['move', 4 + Math.min(2, Math.floor(3 * fighter.dash.elapsed / fighter.dash.frames))];
  if (name === 'crouch') return ['move', 13];
  if (name === 'crouchWalk') return ['move', 13 + (Math.floor(fighter.walkDistance / 14) % 2)];
  if (attack) {
    const skill = ['closeSkill', 'rangedSkill', 'ultimate'].indexOf(attack.id);
    const phase = attack.elapsed < attack.startup
      ? Number(attack.elapsed >= attack.startup / 2)
      : attack.elapsed < attack.startup + attack.active
        ? 2 : 3;
    if (skill >= 0) return ['skills', skill * 4 + phase];
    const kick = attack.id === 'kick' || attack.kickStyle || (attack.hungKick && attack.hungKick !== 'airJ');
    const row = !kick ? 0 : attack.hungKick === 'launch' || attack.kickStyle === 'rise' ? 2 : fighter.onGround ? 1 : 3;
    return ['strikes', row * 4 + phase];
  }
  if (name === 'jump') return ['move', stateTime < 45 ? 8 : fighter.vy < 0 ? 9 : 10];
  if (landing) return ['move', 11];
  if (name === 'run') return ['move', Math.floor(fighter.walkDistance / 13) % 4];
  return ['move', 7];
}

export function drawHung3dPose(ctx, images, fighter, name, ground, landing, filter, stateTime) {
  if (!['hit', 'knockdown', 'ko'].includes(name)
      && (fighter.awakeningLevel || fighter.weapon || fighter.weaponUses || fighter.attack?.pickupWeapon)) return false;
  const [kind, pose] = poseFor(fighter, name, landing, stateTime);
  const image = images[kind];
  if (!image) return false;
  const column = pose % 4;
  const row = Math.floor(pose / 4);
  const x = Math.floor(column * image.width / 4);
  const y = Math.floor(row * image.height / 4);
  const width = Math.floor((column + 1) * image.width / 4) - x;
  const height = Math.floor((row + 1) * image.height / 4) - y;
  const [pivotX, pivotY] = anchors[kind][pose];
  const scale = fighter.height / 285;

  ctx.save();
  ctx.translate(fighter.x, ground + fighter.y);
  ctx.scale((fighter.attack?.facing ?? fighter.dash?.facing ?? fighter.facing) < 0 ? -1 : 1, 1);
  ctx.imageSmoothingEnabled = true;
  if (fighter.invulnerable) ctx.globalAlpha = .78;
  if (filter) ctx.filter = filter;
  ctx.drawImage(image, x, y, width, height, -pivotX * scale, -pivotY * scale, width * scale, height * scale);
  ctx.restore();
  return true;
}
