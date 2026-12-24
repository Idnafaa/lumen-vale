'use strict';
/* Lumen Vale painter: the world, its people and creatures, the
   HUD, minimap, full map, title and endings — every pixel drawn
   from code, no images or fonts fetched from anywhere. */
LV.render = (function makeRenderer() {
  const TAU = Math.PI * 2;

  /* Rounded-rectangle path, the panel shape used everywhere. */
  function rounded(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function card(c, x, y, w, h, alpha) {
    c.fillStyle = 'rgba(18,34,26,' + (alpha || 0.82) + ')';
    rounded(c, x, y, w, h, 12);
    c.fill();
    c.strokeStyle = 'rgba(255,215,94,0.55)';
    c.lineWidth = 2;
    c.stroke();
  }
  function label(c, str, x, y, size, colour, align, weight) {
    c.font = (weight || 'bold') + ' ' + size + 'px Georgia, serif';
    c.textAlign = align || 'left';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.fillText(str, x + 2, y + 2);
    c.fillStyle = colour || '#fff8e6';
    c.fillText(str, x, y);
  }
  function groundShadow(c, x, y, rx) {
    c.fillStyle = 'rgba(20,40,25,0.30)';
    c.beginPath();
    c.ellipse(x, y, rx, rx * 0.34, 0, 0, TAU);
    c.fill();
  }

  /* ---- people and mounts --------------------------------------- */
  function figure(c, x, y, look) {
    const bob = look.moving
      ? Math.abs(Math.sin(look.walk)) * 4
      : Math.sin(look.walk * 0.4) * 1.2;
    groundShadow(c, x, y + 4, 17);
    c.save();
    c.translate(x, y - bob);
    if (look.flip) c.scale(-1, 1);
    // cloak with a lighter centre stripe
    c.fillStyle = look.hue;
    c.beginPath();
    c.moveTo(-13, 2);
    c.quadraticCurveTo(-15, -26, 0, -30);
    c.quadraticCurveTo(15, -26, 13, 2);
    c.quadraticCurveTo(0, 7, -13, 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.09)';
    c.fillRect(-3, -28, 6, 30);
    // belt and satchel
    c.fillStyle = '#5e4020';
    c.fillRect(-12, -10, 24, 5);
    c.fillStyle = '#c89548';
    c.fillRect(6, -9, 9, 10);
    // head, hat brim and crown
    c.fillStyle = look.skin || '#f2c49b';
    c.beginPath();
    c.arc(0, -38, 10.5, 0, TAU);
    c.fill();
    c.fillStyle = look.hat;
    c.beginPath();
    c.arc(0, -41, 11.5, Math.PI * 0.95, Math.PI * 2.05);
    c.fill();
    c.beginPath();
    c.ellipse(0, -42, 15, 4.6, 0, 0, TAU);
    c.fill();
    if (look.hood) {
      c.beginPath();
      c.moveTo(-2, -52);
      c.lineTo(10, -44);
      c.lineTo(-6, -42);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#26303a';
    c.beginPath();
    c.arc(3.4, -37, 1.7, 0, TAU);
    c.arc(-3.4, -37, 1.7, 0, TAU);
    c.fill();
    c.restore();
    if (look.name) {
      c.font = 'bold 15px Georgia, serif';
      c.textAlign = 'center';
      const plateW = c.measureText(look.name).width + 16;
      c.fillStyle = 'rgba(18,34,26,0.72)';
      rounded(c, x - plateW / 2, y - 82, plateW, 22, 8);
      c.fill();
      label(c, look.name, x, y - 70, 15, '#fff3cf', 'center');
    }
  }

  function heroFigure(c, hero, t) {
    if (hero.invuln > 0 && Math.floor(t * 14) % 2 === 0) c.globalAlpha = 0.45;
    figure(c, hero.x, hero.y, {
      hue: '#1e7a6e', hat: '#0f4a44', hood: true,
      moving: hero.moving, walk: hero.walk, flip: Math.cos(hero.face) < 0,
    });
    c.globalAlpha = 1;
    // sword rests at the side, sweeps through an arc mid-swing
    const bladeAngle = hero.swing > 0
      ? hero.face + (0.55 - hero.swing / 0.22) * 2.2
      : hero.face + 0.9;
    const handX = hero.x + Math.cos(hero.face) * 14;
    const handY = hero.y - 20 + Math.sin(hero.face) * 6;
    c.strokeStyle = '#e8f2f8';
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(handX, handY);
    c.lineTo(handX + Math.cos(bladeAngle) * 34, handY + Math.sin(bladeAngle) * 34);
    c.stroke();
    c.strokeStyle = '#8a5a22';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(handX - Math.cos(bladeAngle) * 7, handY - Math.sin(bladeAngle) * 7);
    c.lineTo(handX, handY);
    c.stroke();
    if (hero.swing > 0) {
      c.strokeStyle = 'rgba(255,240,170,0.75)';
      c.lineWidth = 9;
      c.beginPath();
      c.arc(hero.x, hero.y - 18, 46, hero.face - 1.1, hero.face + 1.1);
      c.stroke();
    }
    // bow slung across the back
    c.strokeStyle = '#7a4a22';
    c.lineWidth = 3.4;
    c.beginPath();
    c.arc(hero.x - Math.cos(hero.face) * 12, hero.y - 26, 15, hero.face + 2.2, hero.face + 4.1);
    c.stroke();
  }

  function horseFigure(c, horse, t) {
    groundShadow(c, horse.x, horse.y + 8, 34);
    c.save();
    c.translate(horse.x, horse.y);
    if (horse.flip) c.scale(-1, 1);
    const tailSway = horse.moving ? Math.sin(t * 13) * 7 : 0;
    c.strokeStyle = '#6e4526';
    c.lineWidth = 7;
    c.lineCap = 'round';
    for (const [legX, phase] of [[-20, 0], [-12, 3.1], [16, 3.1], [24, 0]]) {
      c.beginPath();
      c.moveTo(legX, -14);
      c.lineTo(legX + Math.sin(t * 13 + phase) * (horse.moving ? 9 : 0), 8);
      c.stroke();
    }
    c.fillStyle = '#9a6438';
    c.beginPath();
    c.ellipse(0, -26, 36, 17, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(34, -42, 17, 10, -0.65, 0, TAU);   // neck and head
    c.fill();
    c.fillStyle = '#7c4e2a';
    c.beginPath();
    c.ellipse(47, -34, 9, 6.5, -0.4, 0, TAU);
    c.fill();
    c.fillStyle = '#4e3016';                      // mane and tail
    c.beginPath();
    c.ellipse(24, -48, 16, 6, -0.7, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-34, -34);
    c.quadraticCurveTo(-50, -18 + tailSway * 0.4, -44, 4);
    c.quadraticCurveTo(-36, -14, -30, -26);
    c.closePath();
    c.fill();
    c.fillStyle = '#26303a';
    c.beginPath();
    c.arc(40, -46, 2.4, 0, TAU);
    c.fill();
    c.fillStyle = '#b5502e';                      // saddle blanket
    rounded(c, -16, -46, 32, 15, 5);
    c.fill();
    c.fillStyle = '#6e4526';
    rounded(c, -10, -50, 20, 9, 4);
    c.fill();
    c.restore();
  }

  function boatFigure(c, boat, t) {
    groundShadow(c, boat.x, boat.y + 12, 40);
    c.save();
    c.translate(boat.x, boat.y + Math.sin(t * 2.2) * 2.5);
    if (boat.flip) c.scale(-1, 1);
    c.fillStyle = '#8a5a30';                      // hull
    c.beginPath();
    c.moveTo(-46, -6);
    c.lineTo(46, -6);
    c.lineTo(30, 16);
    c.lineTo(-30, 16);
    c.closePath();
    c.fill();
    c.fillStyle = '#a87340';
    c.fillRect(-46, -11, 92, 8);
    c.strokeStyle = '#6e4526';                    // mast
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(0, -66);
    c.stroke();
    c.fillStyle = '#fff6e0';                      // sail, warmly tinted
    c.beginPath();
    c.moveTo(2, -64);
    c.lineTo(38, -14);
    c.lineTo(2, -14);
    c.closePath();
    c.fill();
    c.fillStyle = '#e07840';
    c.beginPath();
    c.moveTo(2, -64);
    c.lineTo(38, -14);
    c.lineTo(2, -14);
    c.closePath();
    c.globalAlpha = 0.25;
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = '#ffd75e';                      // lantern at the masthead
    c.beginPath();
    c.arc(0, -70, 5, 0, TAU);
    c.fill();
    c.restore();
  }

  /* ---- creatures ------------------------------------------------ */
  function enemyFigure(c, foe, t) {
    const bob = Math.abs(Math.sin(t * 6 + foe.seed)) * (foe.type === 'slime' ? 7 : 3);
    groundShadow(c, foe.x, foe.y + 4, foe.r + 4);
    c.save();
    c.translate(foe.x, foe.y - bob);
    if (foe.flip) c.scale(-1, 1);
    if (foe.flash > 0) c.globalAlpha = 0.55;

    if (foe.type === 'slime') {
      c.fillStyle = '#58c86e';
      c.beginPath();
      c.ellipse(0, -14, 21, 17 + Math.sin(t * 6 + foe.seed) * 3, 0, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.beginPath();
      c.ellipse(-7, -24, 7, 4.5, -0.5, 0, TAU);
      c.fill();
      c.fillStyle = '#173a22';
      c.beginPath();
      c.arc(6, -16, 2.6, 0, TAU);
      c.arc(-6, -16, 2.6, 0, TAU);
      c.fill();
      c.strokeStyle = '#173a22';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, -8, 5, 0.15, Math.PI - 0.15);
      c.stroke();
    } else if (foe.type === 'wolf') {
      c.fillStyle = '#5a6472';
      c.beginPath();
      c.ellipse(0, -18, 27, 13, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(26, -26, 13, 9, -0.3, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(18, -36);
      c.lineTo(23, -46);
      c.lineTo(27, -35);
      c.closePath();
      c.fill();
      c.strokeStyle = '#5a6472';
      c.lineWidth = 6;
      c.lineCap = 'round';
      for (const legX of [-16, 14]) {
        c.beginPath();
        c.moveTo(legX, -10);
        c.lineTo(legX, 4);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-26, -24);
      c.quadraticCurveTo(-40, -30, -42, -14);
      c.stroke();
      c.fillStyle = '#ffd75e';
      c.beginPath();
      c.arc(30, -28, 2.6, 0, TAU);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(34, -20);
      c.lineTo(37, -13);
      c.lineTo(40, -20);
      c.closePath();
      c.fill();
    } else if (foe.type === 'crab') {
      c.fillStyle = '#e05840';
      c.beginPath();
      c.ellipse(0, -12, 22, 13, 0, 0, TAU);
      c.fill();
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(side * 26, -22, 10, 0, TAU);
        c.fill();
        c.fillStyle = '#b83a28';
        c.beginPath();
        c.arc(side * 29, -25, 5.5, 0, TAU);
        c.fill();
        c.fillStyle = '#e05840';
        c.strokeStyle = '#c04832';
        c.lineWidth = 4;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(side * 16, -6);
          c.lineTo(side * (26 + i * 4), 4);
          c.stroke();
        }
      }
      c.fillStyle = '#26303a';
      c.beginPath();
      c.arc(6, -26, 3, 0, TAU);
      c.arc(-6, -26, 3, 0, TAU);
      c.fill();
    } else {
      // Skeletons and the Guardian share a bony frame; the boss is
      // scaled up, crowned, and carries the big blade.
      const scale = foe.type === 'guardian' ? 1.85 : 1;
      c.scale(scale, scale);
      c.fillStyle = foe.type === 'guardian' ? '#3a3f52' : '#e8e2d0';
      c.beginPath();
      c.moveTo(-13, 2);
      c.quadraticCurveTo(-14, -28, 0, -30);
      c.quadraticCurveTo(14, -28, 13, 2);
      c.quadraticCurveTo(0, 6, -13, 2);
      c.fill();
      c.strokeStyle = foe.type === 'guardian' ? '#8a92b8' : '#b8b09a';
      c.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(0, -20 + i * 7, 9 - i, 0.2, Math.PI - 0.2);
        c.stroke();
      }
      c.fillStyle = '#f2ecd8';
      c.beginPath();
      c.arc(0, -40, 11, 0, TAU);
      c.fill();
      c.fillStyle = '#1c2030';
      c.beginPath();
      c.arc(4, -40, 3.2, 0, TAU);
      c.arc(-4, -40, 3.2, 0, TAU);
      c.fill();
      c.fillStyle = foe.type === 'guardian' ? '#ff5a3a' : '#ffd75e';
      c.beginPath();
      c.arc(4, -40, 1.5, 0, TAU);
      c.arc(-4, -40, 1.5, 0, TAU);
      c.fill();
      if (foe.type === 'guardian') {
        c.fillStyle = '#ffd75e';
        c.beginPath();
        c.moveTo(-11, -48);
        c.lineTo(-11, -60);
        c.lineTo(-4, -52);
        c.lineTo(0, -63);
        c.lineTo(4, -52);
        c.lineTo(11, -60);
        c.lineTo(11, -48);
        c.closePath();
        c.fill();
        c.strokeStyle = '#c8d4e8';
        c.lineWidth = 5;
        c.lineCap = 'round';
        const swingAngle = foe.swing > 0 ? -2.2 + (1 - foe.swing / 0.4) * 2.6 : 0.7;
        c.beginPath();
        c.moveTo(14, -22);
        c.lineTo(14 + Math.cos(swingAngle) * 44, -22 + Math.sin(swingAngle) * 44);
        c.stroke();
      }
    }
    c.restore();

    if (foe.hp < foe.maxHp && foe.type !== 'guardian') {
      c.fillStyle = 'rgba(0,0,0,0.5)';
      rounded(c, foe.x - 24, foe.y - foe.r - 34, 48, 8, 4);
      c.fill();
      c.fillStyle = '#e05840';
      rounded(c, foe.x - 22, foe.y - foe.r - 32, 44 * Math.max(0, foe.hp / foe.maxHp), 4, 2);
      c.fill();
    }
  }

  /* ---- landmarks and structures --------------------------------- */
  function houseFigure(c, house) {
    groundShadow(c, house.x, house.y + house.h / 2, house.w * 0.58);
    c.fillStyle = house.wall;
    rounded(c, house.x - house.w / 2, house.y - house.h / 2, house.w, house.h, 6);
    c.fill();
    c.strokeStyle = 'rgba(120,85,45,0.6)';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = house.roof;
    c.beginPath();
    c.moveTo(house.x - house.w / 2 - 14, house.y - house.h / 2 + 8);
    c.lineTo(house.x, house.y - house.h / 2 - 46);
    c.lineTo(house.x + house.w / 2 + 14, house.y - house.h / 2 + 8);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.22)';   // sunlit roof slope
    c.beginPath();
    c.moveTo(house.x, house.y - house.h / 2 - 46);
    c.lineTo(house.x + house.w / 2 + 14, house.y - house.h / 2 + 8);
    c.lineTo(house.x, house.y - house.h / 2 + 8);
    c.closePath();
    c.fill();
    c.fillStyle = '#6e4526';                  // door + knob
    rounded(c, house.x - 13, house.y + house.h / 2 - 42, 26, 42, 8);
    c.fill();
    c.fillStyle = '#ffd75e';
    c.beginPath();
    c.arc(house.x + 7, house.y + house.h / 2 - 20, 3, 0, TAU);
    c.fill();
    for (const side of [-1, 1]) {             // lit windows
      const winX = house.x + side * house.w * 0.3;
      c.fillStyle = '#ffe9a8';
      rounded(c, winX - 11, house.y - 12, 22, 22, 4);
      c.fill();
      c.strokeStyle = '#8a6a3e';
      c.lineWidth = 2.4;
      c.stroke();
      c.beginPath();
      c.moveTo(winX, house.y - 12);
      c.lineTo(winX, house.y + 10);
      c.stroke();
    }
  }

  function lighthouseFigure(c, x, y, t, lit) {
    groundShadow(c, x, y + 10, 56);
    for (let i = 0; i < 5; i++) {             // red-and-white bands
      c.fillStyle = i % 2 ? '#e05840' : '#fff6e8';
      const bandW = 62 - i * 6;
      c.fillRect(x - bandW / 2, y - 30 - i * 44, bandW, 44);
    }
    c.fillStyle = '#33404e';
    rounded(c, x - 26, y - 286, 52, 36, 6);
    c.fill();
    c.fillStyle = lit ? '#ffe98a' : '#9db4c2';
    rounded(c, x - 17, y - 279, 34, 22, 4);
    c.fill();
    c.fillStyle = '#b83a28';
    c.beginPath();
    c.moveTo(x - 34, y - 286);
    c.lineTo(x, y - 326);
    c.lineTo(x + 34, y - 286);
    c.closePath();
    c.fill();
    if (lit) {
      const sweep = t * 0.7;
      const glow = c.createRadialGradient(x, y - 268, 0, x, y - 268, 340);
      glow.addColorStop(0, 'rgba(255,233,138,0.5)');
      glow.addColorStop(1, 'rgba(255,233,138,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(x, y - 268, 340, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,240,170,0.20)';  // rotating beam
      c.beginPath();
      c.moveTo(x, y - 268);
      c.lineTo(x + Math.cos(sweep - 0.16) * 520, y - 268 + Math.sin(sweep - 0.16) * 520);
      c.lineTo(x + Math.cos(sweep + 0.16) * 520, y - 268 + Math.sin(sweep + 0.16) * 520);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#5e4020';
    rounded(c, x - 12, y - 42, 24, 42, 8);
    c.fill();
  }

  function windmillFigure(c, x, y, t) {
    groundShadow(c, x, y + 10, 52);
    c.fillStyle = '#f2e2c4';
    c.beginPath();
    c.moveTo(x - 40, y + 6);
    c.lineTo(x - 24, y - 150);
    c.lineTo(x + 24, y - 150);
    c.lineTo(x + 40, y + 6);
    c.closePath();
    c.fill();
    c.fillStyle = '#8a5a2e';
    c.beginPath();
    c.moveTo(x - 32, y - 148);
    c.lineTo(x, y - 196);
    c.lineTo(x + 32, y - 148);
    c.closePath();
    c.fill();
    c.fillStyle = '#6e4526';
    rounded(c, x - 12, y - 40, 24, 46, 8);
    c.fill();
    c.fillStyle = '#ffe9a8';
    rounded(c, x - 10, y - 110, 20, 20, 4);
    c.fill();
    c.save();                                  // turning sails
    c.translate(x, y - 162);
    c.rotate(t * 0.55);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillStyle = '#fff6e0';
      rounded(c, -7, -118, 26, 104, 8);
      c.fill();
      c.strokeStyle = '#b89a5e';
      c.lineWidth = 2.4;
      c.stroke();
    }
    c.restore();
    c.fillStyle = '#6e4526';
    c.beginPath();
    c.arc(x, y - 162, 10, 0, TAU);
    c.fill();
  }

  function templeFigure(c, x, y, t, lit) {
    groundShadow(c, x, y + 66, 150);
    c.fillStyle = '#cfc4ae';
    rounded(c, x - 150, y + 34, 300, 34, 8);
    c.fill();
    c.fillStyle = '#e2d8c2';
    rounded(c, x - 128, y + 6, 256, 32, 8);
    c.fill();
    for (let i = -3; i <= 3; i++) {            // colonnade
      c.fillStyle = '#f2ecd8';
      rounded(c, x + i * 38 - 10, y - 108, 20, 118, 5);
      c.fill();
      c.fillStyle = '#d8cdb2';
      c.fillRect(x + i * 38 - 13, y - 116, 26, 10);
    }
    c.fillStyle = '#8a6a3e';                   // pediment
    c.beginPath();
    c.moveTo(x - 152, y - 112);
    c.lineTo(x, y - 186);
    c.lineTo(x + 152, y - 112);
    c.closePath();
    c.fill();
    c.fillStyle = lit ? '#ffd75e' : '#b8a888'; // dawn sun disc
    c.beginPath();
    c.arc(x, y - 140, 24, 0, TAU);
    c.fill();
    c.strokeStyle = lit ? '#ffb13a' : '#9a8a6a';
    c.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const ray = (i / 8) * TAU + (lit ? t * 0.3 : 0);
      c.beginPath();
      c.moveTo(x + Math.cos(ray) * 30, y - 140 + Math.sin(ray) * 30);
      c.lineTo(x + Math.cos(ray) * 42, y - 140 + Math.sin(ray) * 42);
      c.stroke();
    }
    c.fillStyle = 'rgba(30,34,52,0.85)';       // dark doorway
    rounded(c, x - 30, y - 84, 60, 92, 24);
    c.fill();
  }

  function beaconFigure(c, beacon, t, lit) {
    groundShadow(c, beacon.x, beacon.y + 8, 30);
    c.fillStyle = '#8a7a5e';
    rounded(c, beacon.x - 17, beacon.y - 52, 34, 56, 6);
    c.fill();
    c.fillStyle = '#6e5e44';
    rounded(c, beacon.x - 23, beacon.y - 64, 46, 14, 5);
    c.fill();
    if (lit) {
      const flicker = 1 + Math.sin(t * 9 + beacon.x) * 0.14;
      const glow = c.createRadialGradient(beacon.x, beacon.y - 86, 0, beacon.x, beacon.y - 86, 150);
      glow.addColorStop(0, 'rgba(255,190,70,0.55)');
      glow.addColorStop(1, 'rgba(255,190,70,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(beacon.x, beacon.y - 86, 150, 0, TAU);
      c.fill();
      c.fillStyle = '#ff9a3a';
      c.beginPath();
      c.ellipse(beacon.x, beacon.y - 84, 15 * flicker, 26 * flicker, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#ffd75e';
      c.beginPath();
      c.ellipse(beacon.x, beacon.y - 78, 8 * flicker, 15 * flicker, 0, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(255,215,94,0.35)';  // pillar of light
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(beacon.x, beacon.y - 100);
      c.lineTo(beacon.x, beacon.y - 420);
      c.stroke();
    } else {
      c.fillStyle = '#4e4232';                  // cold ash bowl
      c.beginPath();
      c.ellipse(beacon.x, beacon.y - 66, 13, 7, 0, 0, TAU);
      c.fill();
      label(c, '✦', beacon.x, beacon.y - 104 + Math.sin(t * 3 + beacon.x) * 5, 26, '#ffe98a', 'center');
    }
  }

  function treeFigure(c, tree, t) {
    groundShadow(c, tree.x, tree.y + 6, 26 * tree.s);
    c.fillStyle = '#6e4526';
    c.fillRect(tree.x - 4 * tree.s, tree.y - 22 * tree.s, 8 * tree.s, 26 * tree.s);
    const sway = Math.sin(t * 1.4 + tree.x * 0.01) * 2;
    if (tree.pine) {
      c.fillStyle = tree.tone < 0.5 ? '#2e6e46' : '#357a4e';
      for (let i = 0; i < 3; i++) {
        const width = (44 - i * 11) * tree.s;
        const baseY = tree.y - 18 * tree.s - i * 26 * tree.s;
        c.beginPath();
        c.moveTo(tree.x - width / 2 + sway * i * 0.4, baseY);
        c.lineTo(tree.x + sway * (i + 1) * 0.4, baseY - 40 * tree.s);
        c.lineTo(tree.x + width / 2 + sway * i * 0.4, baseY);
        c.closePath();
        c.fill();
      }
    } else {
      const greens = ['#4a9e4e', '#58b058', '#6ab84e', '#8ab84a'];
      c.fillStyle = greens[Math.floor(tree.tone * 4) % 4];
      for (const [dx, dy, r] of [[0, -52, 30], [-22, -36, 21], [22, -36, 21], [0, -34, 24]]) {
        c.beginPath();
        c.arc(tree.x + dx * tree.s + sway, tree.y + dy * tree.s, r * tree.s, 0, TAU);
        c.fill();
      }
      c.fillStyle = 'rgba(255,255,220,0.28)';
      c.beginPath();
      c.arc(tree.x - 10 * tree.s + sway, tree.y - 58 * tree.s, 13 * tree.s, 0, TAU);
      c.fill();
      if (tree.tone > 0.8) {                    // fruiting trees
        c.fillStyle = '#e05840';
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.arc(
            tree.x + Math.sin(i * 2.4 + tree.x) * 24 * tree.s,
            tree.y - 44 * tree.s + Math.cos(i * 1.9) * 14 * tree.s,
            3.4, 0, TAU,
          );
          c.fill();
        }
      }
    }
  }

  /* ---- the living world ----------------------------------------- */
  function drawWorld(c, G, vw, vh) {
    const cam = G.cam;
    const t = G.time;
    c.save();
    c.translate(-cam.x, -cam.y);
    const terrainScale = LV.terrainScale;
    c.drawImage(
      LV.terrain,
      cam.x * terrainScale, cam.y * terrainScale, vw * terrainScale, vh * terrainScale,
      cam.x, cam.y, vw, vh,
    );

    // Surf arcs drifting along the coast.
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const x = cam.x + ((i * 173 + t * 26) % (vw + 160)) - 80;
      c.beginPath();
      c.arc(x, LV.SEA_Y + 90 + (i % 4) * 52, 26, 0.2, Math.PI - 0.2);
      c.stroke();
    }

    const onScreen = (x, y, margin) =>
      x > cam.x - margin && x < cam.x + vw + margin &&
      y > cam.y - margin && y < cam.y + vh + margin;

    for (const flower of LV.flowers) {
      if (!onScreen(flower.x, flower.y, 20)) continue;
      c.fillStyle = flower.c;
      c.beginPath();
      c.arc(flower.x, flower.y, 3.2, 0, TAU);
      c.fill();
    }
    c.strokeStyle = 'rgba(46,110,58,0.55)';
    c.lineWidth = 2;
    for (const tuft of LV.grassTufts) {
      if (!onScreen(tuft.x, tuft.y, 20)) continue;
      c.beginPath();
      c.moveTo(tuft.x, tuft.y);
      c.lineTo(tuft.x - 3, tuft.y - 9 * tuft.s);
      c.moveTo(tuft.x + 3, tuft.y);
      c.lineTo(tuft.x + 6, tuft.y - 8 * tuft.s);
      c.stroke();
    }

    // Golden dotted quest route from hero to objective.
    if (G.objective && G.mode === 'play') {
      const hero = G.player;
      const target = G.objective;
      c.strokeStyle = 'rgba(255,215,94,0.9)';
      c.lineWidth = 5;
      c.setLineDash([2, 17]);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(hero.x, hero.y - 6);
      c.quadraticCurveTo(
        (hero.x + target.x) / 2, (hero.y + target.y) / 2 - 60,
        target.x, target.y,
      );
      c.stroke();
      c.setLineDash([]);
      const pulse = 1 + Math.sin(t * 4) * 0.16;
      c.strokeStyle = '#ffd75e';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(target.x, target.y, 30 * pulse, 0, TAU);
      c.stroke();
      label(c, '▼', target.x, target.y - 74 + Math.sin(t * 4) * 7, 34, '#ffd75e', 'center');
    }

    // Everything standing in the world, depth-sorted by base line.
    const drawables = [];
    const add = (y, draw) => drawables.push({ y, draw });

    for (const tree of LV.trees) {
      if (onScreen(tree.x, tree.y, 90)) add(tree.y, () => treeFigure(c, tree, t));
    }
    for (const rock of LV.rocks) {
      if (!onScreen(rock.x, rock.y, 70)) continue;
      add(rock.y, () => {
        groundShadow(c, rock.x, rock.y + 4, 20 * rock.s);
        c.fillStyle = rock.tone < 0.5 ? '#98a4ae' : '#aeb8c0';
        c.beginPath();
        c.ellipse(rock.x, rock.y - 8 * rock.s, 19 * rock.s, 13 * rock.s, 0, 0, TAU);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.beginPath();
        c.ellipse(rock.x - 6 * rock.s, rock.y - 14 * rock.s, 8 * rock.s, 4.5 * rock.s, -0.4, 0, TAU);
        c.fill();
      });
    }
    for (const house of LV.HOUSES) {
      if (onScreen(house.x, house.y, 220)) {
        add(house.y + house.h / 2, () => houseFigure(c, house));
      }
    }
    if (onScreen(3050, 1980, 420)) add(2010, () => lighthouseFigure(c, 3050, 1980, t, G.lit.lighthouse));
    if (onScreen(760, 620, 340)) add(650, () => windmillFigure(c, 760, 620, t));
    if (onScreen(2900, 520, 420)) add(600, () => templeFigure(c, 2900, 520, t, G.lit.temple));
    for (const beacon of LV.BEACONS) {
      if (onScreen(beacon.x, beacon.y, 200)) {
        add(beacon.y, () => beaconFigure(c, beacon, t, G.lit[beacon.id]));
      }
    }
    if (onScreen(2350, 1150, 380)) {
      add(1180, () => {                          // Sunken Ruins columns
        const heights = [120, 74, 132, 52, 110, 88];
        heights.forEach((height, i) => {
          const x = 2220 + i * 52;
          c.fillStyle = '#cfc4ae';
          rounded(c, x, 1150 - height, 30, height, 5);
          c.fill();
          c.fillStyle = '#b8ab90';
          c.fillRect(x - 4, 1150 - height - 10, 38, 12);
        });
        c.fillStyle = '#a89a7e';
        rounded(c, 2280, 1176, 90, 26, 8);
        c.fill();
      });
    }
    for (const bush of G.berries) {
      if (bush.taken || !onScreen(bush.x, bush.y, 80)) continue;
      add(bush.y, () => {
        groundShadow(c, bush.x, bush.y + 5, 24);
        c.fillStyle = '#357a4e';
        for (const [dx, dy, r] of [[0, -20, 22], [-17, -10, 15], [17, -10, 15]]) {
          c.beginPath();
          c.arc(bush.x + dx, bush.y + dy, r, 0, TAU);
          c.fill();
        }
        c.fillStyle = '#ffd75e';                 // glowing sunberries
        for (let i = 0; i < 7; i++) {
          const angle = (i / 7) * TAU + t * 0.6;
          c.beginPath();
          c.arc(bush.x + Math.cos(angle) * 16, bush.y - 18 + Math.sin(angle) * 11, 4.6, 0, TAU);
          c.fill();
        }
        label(c, '✦', bush.x, bush.y - 58 + Math.sin(t * 3 + bush.x) * 4, 20, '#ffe98a', 'center');
      });
    }
    if (onScreen(LV.ISLAND.x, LV.ISLAND.y, 200)) {
      add(LV.ISLAND.y, () => {                   // Tideglass chest
        groundShadow(c, LV.ISLAND.x, LV.ISLAND.y + 8, 34);
        c.fillStyle = G.chestOpened ? '#8a6a3e' : '#a8732e';
        rounded(c, LV.ISLAND.x - 30, LV.ISLAND.y - 26, 60, 36, 7);
        c.fill();
        c.fillStyle = '#ffd75e';
        rounded(c, LV.ISLAND.x - 8, LV.ISLAND.y - 16, 16, 18, 4);
        c.fill();
        if (!G.chestOpened) {
          label(c, '✦', LV.ISLAND.x, LV.ISLAND.y - 52 + Math.sin(t * 3) * 4, 24, '#ffe98a', 'center');
        }
      });
    }
    for (const npc of G.npcs) {
      if (!onScreen(npc.x, npc.y, 120)) continue;
      add(npc.y, () => {
        figure(c, npc.x, npc.y, {
          hue: npc.hue, hat: npc.hat, moving: false,
          walk: t * 2 + npc.x, name: npc.name,
        });
        const isTarget = G.objective &&
          Math.hypot(G.objective.x - npc.x, G.objective.y - npc.y) < 4;
        if (isTarget) {
          label(c, '!', npc.x, npc.y - 108 + Math.sin(t * 4) * 4, 34, '#ffd75e', 'center');
        }
      });
    }
    if (!G.player.riding) add(G.horse.y, () => horseFigure(c, G.horse, t));
    if (!G.player.boating) add(G.boat.y, () => boatFigure(c, G.boat, t));
    for (const foe of G.enemies) {
      if (foe.hp > 0 && onScreen(foe.x, foe.y, 160)) {
        add(foe.y, () => enemyFigure(c, foe, t));
      }
    }
    for (const drop of G.drops) {
      if (!onScreen(drop.x, drop.y, 60)) continue;
      add(drop.y, () => {
        const bob = Math.sin(t * 5 + drop.x) * 3;
        if (drop.kind === 'coin') {
          c.fillStyle = '#ffd75e';
          c.beginPath();
          c.arc(drop.x, drop.y - 8 + bob, 8, 0, TAU);
          c.fill();
          c.strokeStyle = '#c8952e';
          c.lineWidth = 2.4;
          c.stroke();
          label(c, 'c', drop.x, drop.y - 8 + bob, 11, '#8a6a14', 'center');
        } else {
          c.fillStyle = '#e0586e';
          c.beginPath();
          c.moveTo(drop.x, drop.y + 2 + bob);
          c.bezierCurveTo(drop.x - 13, drop.y - 8 + bob, drop.x - 6, drop.y - 20 + bob, drop.x, drop.y - 12 + bob);
          c.bezierCurveTo(drop.x + 6, drop.y - 20 + bob, drop.x + 13, drop.y - 8 + bob, drop.x, drop.y + 2 + bob);
          c.fill();
        }
      });
    }
    const hero = G.player;
    add(hero.y + 1, () => {
      const facingLeft = Math.cos(hero.face) < 0;
      if (hero.boating) {
        boatFigure(c, { x: hero.x, y: hero.y + 6, flip: facingLeft }, t);
        figure(c, hero.x, hero.y - 16, {
          hue: '#1e7a6e', hat: '#0f4a44', hood: true,
          moving: false, walk: 0, flip: facingLeft,
        });
      } else if (hero.riding) {
        horseFigure(c, { x: hero.x, y: hero.y + 8, flip: facingLeft, moving: hero.moving }, t);
        figure(c, hero.x, hero.y - 38, {
          hue: '#1e7a6e', hat: '#0f4a44', hood: true,
          moving: false, walk: hero.walk, flip: facingLeft,
        });
      } else {
        heroFigure(c, hero, t);
      }
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    c.strokeStyle = '#f2e2c4';                   // arrows in flight
    c.lineWidth = 3.4;
    c.lineCap = 'round';
    for (const arrow of G.arrows) {
      c.beginPath();
      c.moveTo(arrow.x - arrow.vx * 0.045, arrow.y - arrow.vy * 0.045);
      c.lineTo(arrow.x, arrow.y);
      c.stroke();
      c.fillStyle = '#e05840';
      c.beginPath();
      c.arc(arrow.x, arrow.y, 3.6, 0, TAU);
      c.fill();
    }
    for (const mote of G.particles) {
      c.globalAlpha = Math.max(0, mote.life / mote.max);
      c.fillStyle = mote.col;
      c.beginPath();
      c.arc(mote.x, mote.y, mote.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    for (const floater of G.floaters) {
      label(c, floater.s, floater.x, floater.y, floater.size || 19, floater.col, 'center');
    }

    // Cloud shadows drifting over the valley floor.
    c.fillStyle = 'rgba(255,255,255,0.09)';
    for (let i = 0; i < 7; i++) {
      const cloudX = cam.x + ((i * 431 + t * 17) % (vw + 420)) - 210;
      const cloudY = cam.y + 60 + ((i * 137) % Math.max(200, vh - 160));
      for (const [dx, dy, r] of [[0, 0, 54], [-44, 10, 38], [46, 8, 42]]) {
        c.beginPath();
        c.ellipse(cloudX + dx, cloudY + dy, r * 1.5, r * 0.52, 0, 0, TAU);
        c.fill();
      }
    }
    c.restore();

    // Day-cycle tint, stars after dark, and a soft vignette.
    const daylight = G.daylight;                 // 1 noon .. 0 night
    if (daylight < 0.98) {
      c.fillStyle = 'rgba(24,32,72,' + (1 - daylight) * 0.42 + ')';
      c.fillRect(0, 0, vw, vh);
      if (daylight < 0.55) {
        c.fillStyle = 'rgba(255,255,255,' + (0.55 - daylight) + ')';
        for (let i = 0; i < 70; i++) {
          c.fillRect((i * 197) % vw, (i * 89) % (vh * 0.6), 2.4, 2.4);
        }
      }
    }
    const vignette = c.createRadialGradient(vw / 2, vh / 2, vh * 0.52, vw / 2, vh / 2, vh * 0.98);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(10,24,18,0.34)');
    c.fillStyle = vignette;
    c.fillRect(0, 0, vw, vh);
  }

  /* ---- HUD -------------------------------------------------------- */
  function minimap(c, G, x, y, w, h) {
    card(c, x - 6, y - 6, w + 12, h + 12, 0.85);
    c.save();
    rounded(c, x, y, w, h, 8);
    c.clip();
    c.drawImage(LV.terrain, x, y, w, h);
    const scaleX = w / LV.W;
    const scaleY = h / LV.H;
    for (const place of LV.PLACES) {
      c.fillStyle = '#fff3cf';
      c.beginPath();
      c.arc(x + place.x * scaleX, y + place.y * scaleY, 3.4, 0, TAU);
      c.fill();
    }
    for (const beacon of LV.BEACONS) {
      c.fillStyle = G.lit[beacon.id] ? '#ffd75e' : '#8a92a2';
      c.beginPath();
      c.arc(x + beacon.x * scaleX, y + beacon.y * scaleY, 5, 0, TAU);
      c.fill();
    }
    if (G.objective) {
      c.strokeStyle = '#ffd75e';
      c.lineWidth = 2.4;
      c.setLineDash([3, 4]);
      c.beginPath();
      c.moveTo(x + G.player.x * scaleX, y + G.player.y * scaleY);
      c.lineTo(x + G.objective.x * scaleX, y + G.objective.y * scaleY);
      c.stroke();
      c.setLineDash([]);
      label(c, '▼', x + G.objective.x * scaleX, y + G.objective.y * scaleY - 9, 15, '#ffd75e', 'center');
    }
    c.save();
    c.translate(x + G.player.x * scaleX, y + G.player.y * scaleY);
    c.rotate(G.player.face);
    c.fillStyle = '#1ee0c8';
    c.strokeStyle = '#0b3a34';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(9, 0);
    c.lineTo(-6, -5.5);
    c.lineTo(-6, 5.5);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
    c.restore();
    label(c, 'LUMEN VALE · M', x + w / 2, y + h + 22, 13, '#cfe6d2', 'center');
  }

  function bar(c, x, y, w, h, fraction, colour) {
    c.fillStyle = 'rgba(0,0,0,0.55)';
    rounded(c, x, y, w, h, h / 2);
    c.fill();
    c.fillStyle = colour;
    rounded(c, x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, fraction)), h - 4, (h - 4) / 2);
    c.fill();
  }

  function drawHUD(c, G, vw, vh) {
    const hero = G.player;

    // Vitals: name, level, health, stamina, experience.
    card(c, 16, 14, 300, 96);
    label(c, 'Wren of Emberbrook', 30, 36, 19, '#fff3cf');
    label(c, 'Lv ' + hero.level, 302, 36, 19, '#ffd75e', 'right');
    bar(c, 30, 50, 272, 17, hero.hp / hero.maxHp,
      hero.hp / hero.maxHp > 0.3 ? '#58c86e' : '#e05840');
    label(c, '♥ ' + Math.ceil(hero.hp) + ' / ' + hero.maxHp, 166, 59, 14, '#ffffff', 'center');
    bar(c, 30, 72, 170, 11, hero.stamina / 100, '#ffd75e');
    bar(c, 208, 72, 94, 11, hero.xp / hero.xpNext, '#6ec8e8');
    label(c, 'XP', 255, 96, 12, '#bfe4f4', 'center');

    // Purse: coins, potions, beacons lit so far.
    card(c, 16, 118, 300, 40);
    label(c, '● ' + hero.coins + ' coins', 30, 138, 18, '#ffd75e');
    label(c, '⚗ ' + hero.potions + ' (F)', 196, 138, 18, '#ffb8c8', 'center');
    const litCount = LV.BEACONS.filter((beacon) => G.lit[beacon.id]).length;
    label(c, '✦ ' + litCount + '/3', 302, 138, 18, '#ffe98a', 'right');

    // Quest banner across the top.
    card(c, vw / 2 - 330, 14, 660, 74);
    label(c, G.questTitle, vw / 2, 36, 17, '#ffd75e', 'center');
    label(c, G.questText, vw / 2, 64, 21, '#fff8e6', 'center');

    // Compass strip that turns with the hero.
    card(c, vw / 2 - 210, 96, 420, 30, 0.62);
    const compassPoints = [
      ['N', -Math.PI / 2], ['NE', -Math.PI / 4], ['E', 0], ['SE', Math.PI / 4],
      ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4],
    ];
    for (const [name, angle] of compassPoints) {
      let offset = angle - hero.face;
      while (offset > Math.PI) offset -= TAU;
      while (offset < -Math.PI) offset += TAU;
      if (Math.abs(offset) < 1.25) {
        label(c, name, vw / 2 + offset * 160, 111, name.length > 1 ? 14 : 17,
          name === 'N' ? '#ffd75e' : '#e8f2e2', 'center');
      }
    }
    c.fillStyle = '#ffd75e';
    c.beginPath();
    c.moveTo(vw / 2, 124);
    c.lineTo(vw / 2 - 6, 134);
    c.lineTo(vw / 2 + 6, 134);
    c.closePath();
    c.fill();

    minimap(c, G, vw - 252, 20, 232, 168);

    // Boss health bar while the Guardian is awake.
    const boss = G.enemies.find((foe) => foe.type === 'guardian' && foe.hp > 0 && foe.aggro);
    if (boss) {
      card(c, vw / 2 - 300, vh - 92, 600, 58);
      label(c, '☠  THE ASH GUARDIAN  ☠', vw / 2, vh - 72, 19, '#ffb8a8', 'center');
      bar(c, vw / 2 - 282, vh - 58, 564, 15, boss.hp / boss.maxHp, '#e05840');
    }

    // Contextual interact prompt.
    if (G.prompt && !G.dialog) {
      c.font = 'bold 20px Georgia, serif';
      const promptW = c.measureText(G.prompt).width + 44;
      card(c, vw / 2 - promptW / 2, vh - 78, promptW, 44);
      label(c, G.prompt, vw / 2, vh - 56, 20, '#fff3cf', 'center');
    }

    // Villager dialog box with wrapped text.
    if (G.dialog) {
      card(c, vw / 2 - 430, vh - 176, 860, 142, 0.94);
      label(c, G.dialog.name + ' — ' + G.dialog.role, vw / 2 - 398, vh - 146, 20, '#ffd75e');
      c.font = '21px Georgia, serif';
      let line = '';
      let lineY = vh - 112;
      for (const word of G.dialog.text.split(' ')) {
        if (c.measureText(line + word).width > 790) {
          label(c, line, vw / 2 - 398, lineY, 21, '#fff8e6', 'left', 'normal');
          line = '';
          lineY += 30;
        }
        line += word + ' ';
      }
      if (line) label(c, line, vw / 2 - 398, lineY, 21, '#fff8e6', 'left', 'normal');
      label(c, 'E / click ▸', vw / 2 + 398, vh - 52, 16, '#cfe6d2', 'right');
    }

    // Toast announcements under the compass.
    if (G.toast && G.toastT > 0) {
      c.globalAlpha = Math.min(1, G.toastT);
      c.font = 'bold 24px Georgia, serif';
      const toastW = c.measureText(G.toast).width + 56;
      card(c, vw / 2 - toastW / 2, 142, toastW, 50);
      label(c, G.toast, vw / 2, 167, 24, '#ffe98a', 'center');
      c.globalAlpha = 1;
    }

    if (G.paused) {
      c.fillStyle = 'rgba(10,24,18,0.62)';
      c.fillRect(0, 0, vw, vh);
      label(c, 'Paused', vw / 2, vh / 2 - 30, 54, '#fff3cf', 'center');
      label(c, 'P to resume · M map · WASD move · Space sword · click bow · E interact',
        vw / 2, vh / 2 + 26, 20, '#cfe6d2', 'center', 'normal');
    }
  }

  /* ---- full map --------------------------------------------------- */
  function drawMap(c, G, vw, vh) {
    c.fillStyle = 'rgba(12,26,20,0.88)';
    c.fillRect(0, 0, vw, vh);
    const mapW = 980;
    const mapH = 620;
    const x = (vw - mapW) / 2;
    const y = 44;
    card(c, x - 14, y - 14, mapW + 28, mapH + 66, 0.96);
    c.save();
    rounded(c, x, y, mapW, mapH, 10);
    c.clip();
    c.drawImage(LV.terrain, x, y, mapW, mapH);
    const scaleX = mapW / LV.W;
    const scaleY = mapH / LV.H;
    if (G.objective) {                          // golden quest route
      c.strokeStyle = '#c8952e';
      c.lineWidth = 4;
      c.setLineDash([2, 12]);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x + G.player.x * scaleX, y + G.player.y * scaleY);
      c.quadraticCurveTo(
        x + ((G.player.x + G.objective.x) / 2) * scaleX,
        y + ((G.player.y + G.objective.y) / 2 - 120) * scaleY,
        x + G.objective.x * scaleX, y + G.objective.y * scaleY,
      );
      c.stroke();
      c.setLineDash([]);
    }
    c.restore();

    // Label offsets keep crowded names from colliding.
    const labelOffsets = {
      village: [0, -24], stable: [86, 16], harbor: [-8, -26],
      lighthouse: [-30, -26], island: [10, -26], temple: [-16, -26],
      windmill: [6, -26],
    };
    for (const place of LV.PLACES) {
      const px = x + place.x * scaleX;
      const py = y + place.y * scaleY;
      const [offX, offY] = labelOffsets[place.id] || [0, -20];
      c.fillStyle = '#fff3cf';
      c.strokeStyle = '#5e4020';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(px, py, 7, 0, TAU);
      c.fill();
      c.stroke();
      label(c, place.icon + ' ' + place.name, px + offX, py + offY, 17, '#fff8e6', 'center');
    }
    for (const beacon of LV.BEACONS) {
      const px = x + beacon.x * scaleX;
      const py = y + beacon.y * scaleY;
      label(c, G.lit[beacon.id] ? '✦' : '☆', px + 24, py + 14, 24,
        G.lit[beacon.id] ? '#ffd75e' : '#e8f2e2', 'center');
    }
    if (G.objective) {
      label(c, '▼ QUEST', x + G.objective.x * scaleX, y + G.objective.y * scaleY + 30,
        19, '#ffd75e', 'center');
    }
    const heroX = x + G.player.x * scaleX;
    const heroY = y + G.player.y * scaleY;
    c.save();
    c.translate(heroX, heroY);
    c.rotate(G.player.face);
    c.fillStyle = '#1ee0c8';
    c.strokeStyle = '#0b3a34';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(15, 0);
    c.lineTo(-10, -9);
    c.lineTo(-10, 9);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
    label(c, 'YOU', heroX + 26, heroY + 22, 15, '#1ee0c8', 'center');
    label(c, 'Map of Lumen Vale — M or Esc to close', vw / 2, y + mapH + 34, 21, '#fff3cf', 'center');
  }

  /* ---- title and endings ------------------------------------------ */
  function drawTitle(c, G, vw, vh) {
    c.drawImage(LV.terrain, 260, 300, 1900, 1370, 0, 0, vw, vh);
    c.fillStyle = 'rgba(14,34,26,0.46)';
    c.fillRect(0, 0, vw, vh);
    card(c, vw / 2 - 470, 58, 940, 196, 0.88);
    label(c, '✦  LUMEN VALE  ✦', vw / 2, 128, 76, '#ffe98a', 'center');
    label(c, 'An open-world adventure — light the three beacons, wake the valley',
      vw / 2, 188, 24, '#fff8e6', 'center', 'normal');
    label(c, 'Cross Emberbrook Vale on foot, on horseback, or by boat. Meet its people,',
      vw / 2, 222, 19, '#cfe6d2', 'center', 'normal');
    label(c, 'follow the golden route, and face the Ash Guardian at the Temple of the Third Dawn.',
      vw / 2, 248, 19, '#cfe6d2', 'center', 'normal');

    card(c, vw / 2 - 470, 282, 940, 252, 0.86);
    const controlRows = [
      ['WASD / arrows', 'walk the valley        Shift — sprint (stamina)'],
      ['Space / J', 'sword swing             Mouse aim + click — bow'],
      ['E', 'talk · ride horse · sail boat · light beacon · open chest'],
      ['M', 'full map with route     F — drink potion     B — buy at Sana'],
      ['P', 'pause                   The valley runs from dawn to dusk'],
    ];
    controlRows.forEach(([keys, what], i) => {
      label(c, keys, vw / 2 - 420, 322 + i * 42, 21, '#ffd75e');
      label(c, what, vw / 2 - 150, 322 + i * 42, 20, '#fff8e6', 'left', 'normal');
    });

    const pulse = 1 + Math.sin(G.time * 3.4) * 0.03;
    c.save();
    c.translate(vw / 2, 606);
    c.scale(pulse, pulse);
    c.fillStyle = '#1e7a6e';
    rounded(c, -230, -36, 460, 72, 16);
    c.fill();
    c.strokeStyle = '#ffd75e';
    c.lineWidth = 3;
    c.stroke();
    label(c, '▶  Begin the adventure  (Enter)', 0, 2, 27, '#ffffff', 'center');
    c.restore();
    label(c, 'Original game · plays fully offline · sound on for the valley theme (N mutes)',
      vw / 2, 678, 16, '#cfe6d2', 'center', 'normal');
  }

  function drawEnd(c, G, vw, vh) {
    drawWorld(c, G, vw, vh);
    c.fillStyle = G.won ? 'rgba(60,44,8,0.55)' : 'rgba(40,10,14,0.62)';
    c.fillRect(0, 0, vw, vh);
    card(c, vw / 2 - 430, 130, 860, 430, 0.94);
    if (G.won) {
      label(c, '☀  THE THIRD DAWN  ☀', vw / 2, 196, 52, '#ffe98a', 'center');
      label(c, 'All three beacons burn and the Ash Guardian is ash again.',
        vw / 2, 252, 23, '#fff8e6', 'center', 'normal');
      label(c, 'Emberbrook wakes under a golden sky — thanks to Wren.',
        vw / 2, 288, 23, '#fff8e6', 'center', 'normal');
    } else {
      label(c, 'The valley dims…', vw / 2, 196, 52, '#ffb8a8', 'center');
      label(c, 'Wren falls, but Emberbrook remembers its own.',
        vw / 2, 252, 23, '#fff8e6', 'center', 'normal');
      label(c, 'You wake at the village plaza, a few coins lighter.',
        vw / 2, 288, 23, '#fff8e6', 'center', 'normal');
    }
    const minutes = Math.floor(G.playTime / 60);
    const seconds = Math.floor(G.playTime % 60);
    const litTotal = LV.BEACONS.filter((beacon) => G.lit[beacon.id]).length;
    const statLines = [
      'Time in the valley   ' + minutes + ':' + String(seconds).padStart(2, '0'),
      'Level ' + G.player.level + '   ·   ' + G.player.coins + ' coins   ·   ' +
        G.kills + ' foes bested',
      'Beacons lit   ' + litTotal + ' / 3' +
        (G.chestOpened ? '   ·   Tideglass treasure found ◆' : ''),
    ];
    statLines.forEach((line, i) => {
      label(c, line, vw / 2, 352 + i * 42, 24, '#cfe6d2', 'center');
    });
    c.fillStyle = '#1e7a6e';
    rounded(c, vw / 2 - 260, 486, 520, 58, 14);
    c.fill();
    c.strokeStyle = '#ffd75e';
    c.lineWidth = 3;
    c.stroke();
    label(c, G.won ? '▶  Keep exploring  (Enter)' : '▶  Wake up and try again  (Enter)',
      vw / 2, 516, 25, '#ffffff', 'center');
  }

  return { drawWorld, drawHUD, drawMap, drawTitle, drawEnd, person: figure };
})();
