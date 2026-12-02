function strikeColumn(attack) {
  const { elapsed, startup, active, recovery } = attack;
  if (elapsed < startup) return Math.floor(4 * elapsed / startup);
  if (elapsed < startup + active) return 4 + Math.floor(2 * (elapsed - startup) / active);
  return 6 + Math.min(1, Math.floor(2 * (elapsed - startup - active) / Math.max(1, recovery)));
}

export function drawHungGroundFrame(ctx, image, fighter, name, ground, filter) {
  const attack = fighter.attack;
  if (!image || !fighter.onGround || fighter.awakeningLevel || fighter.evolving
      || fighter.weapon || fighter.weaponUses || attack?.pickupWeapon) return false;

  let row;
  let column;
  if (name === 'run' && !attack) {
    row = 0;
    const stride = ((fighter.walkDistance % 102) + 102) % 102;
    column = Math.floor(8 * stride / 102);
  } else if (name === 'light_punch' && attack?.id === 'light' && !attack.hungKick) {
    row = attack.limbSide === 'right' ? 2 : 1;
    column = strikeColumn(attack);
  } else if (name === 'kick' && attack?.id === 'kick' && !attack.hungKick && !attack.lowStance) {
    row = 3;
    column = strikeColumn(attack);
  } else {
    return false;
  }

  const x = Math.floor(column * image.width / 8);
  const y = Math.floor(row * image.height / 4);
  const width = Math.floor((column + 1) * image.width / 8) - x;
  const height = Math.floor((row + 1) * image.height / 4) - y;
  const size = fighter.height / (height * .9);
  ctx.save();
  ctx.translate(fighter.x, ground + fighter.y);
  ctx.scale((attack?.facing ?? fighter.facing) < 0 ? -1 : 1, 1);
  ctx.imageSmoothingEnabled = true;
  if (fighter.invulnerable) ctx.globalAlpha = .78;
  if (filter) ctx.filter = filter;
  ctx.drawImage(image, x, y, width, height, -width * .52 * size, -height * .95 * size, width * size, height * size);
  ctx.restore();
  return true;
}
