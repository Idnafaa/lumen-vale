'use strict';
/* Lumen Vale — game director.
   Input, the four-chapter quest, combat, horse and boat travel,
   and the dawn-to-dusk day cycle. Elder Mara sends Wren gathering
   sunberries; slimes stir; three beacons must burn before the
   Ash Guardian can be faced at the Temple of the Third Dawn. */
(function runVale() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const VW = 1280;
  const VH = 720;
  LV.paintTerrain();

  const FOE_KINDS = {
    slime:    { hp: 34,  dmg: 7,  speed: 74,  r: 20, xp: 16,  coins: [2, 6],    aggro: 300 },
    wolf:     { hp: 52,  dmg: 11, speed: 128, r: 24, xp: 24,  coins: [3, 8],    aggro: 340 },
    crab:     { hp: 44,  dmg: 9,  speed: 86,  r: 22, xp: 20,  coins: [4, 10],   aggro: 300 },
    skeleton: { hp: 78,  dmg: 14, speed: 96,  r: 22, xp: 38,  coins: [6, 14],   aggro: 360 },
    guardian: { hp: 460, dmg: 20, speed: 104, r: 40, xp: 220, coins: [80, 120], aggro: 460 },
  };
  const FOE_SPAWNS = [
    ['slime', 1150, 900], ['slime', 1900, 950], ['slime', 1000, 1650],
    ['slime', 2100, 1500], ['slime', 700, 900], ['slime', 2500, 1400],
    ['wolf', 420, 1150], ['wolf', 560, 1480], ['wolf', 330, 900], ['wolf', 900, 480],
    ['crab', 2400, 2140], ['crab', 2750, 2160], ['crab', 1750, 2160], ['crab', 3200, 2140],
    ['skeleton', 2350, 1030], ['skeleton', 2260, 1240], ['skeleton', 2460, 1240],
    ['skeleton', 2680, 760], ['skeleton', 1750, 520],
    ['guardian', 2900, 660],
  ];
  const VILLAGER_LINES = {
    mara: [
      'Wren, thank the dawn you came. The three beacons have gone dark and the valley forgets its mornings.',
      'First, gather 5 sunberries for the village stores — Pip marked the glowing bushes. Follow the golden route.',
    ],
    pip: [
      'Sunberries glow gold, you cannot miss them! Meadow and wood edge, mostly.',
      'Slimes have been bouncing closer to the village lately. Mind your shins.',
    ],
    sana: [
      'Potions, rope, dried plums — Sana has it all. A potion is 10 coins, press B and it is yours.',
      'Drink one with F when the road gets rough, love.',
    ],
    bram: [
      'That is Comet, fastest hooves in the vale. Press E by her and ride — Shift to gallop.',
      'She will wait wherever you leave her. Horses are loyal like that.',
    ],
    cove: [
      'Gullspire has watched this coast for a hundred years, and I have watched Gullspire for forty.',
      'Light her beacon, Wren, and every boat from here to Saltwind will find its way home.',
    ],
    nils: [
      'My skiff is tied at the pier, south of here. Press E to sail her — she loves the open water.',
      'Tideglass Isle hides a chest, they say. Mind the crabs on the beach.',
    ],
    yuna: [
      'I mapped this whole valley on foot. Press M and the map is yours — route, landmarks, all of it.',
      'The ruins columns sing when the wind is right. Or that is the skeletons. Hard to say.',
    ],
  };

  /* Whole game state in one object the renderer reads. */
  const G = {
    mode: 'title',
    time: 0,
    playTime: 0,
    paused: false,
    mapOpen: false,
    cam: { x: 860, y: 940 },
    keys: {},
    mouse: { x: VW / 2, y: VH / 2, down: false },
    player: null,
    npcs: [],
    enemies: [],
    arrows: [],
    drops: [],
    particles: [],
    floaters: [],
    berries: [],
    horse: { x: 1850, y: 1460, flip: false, moving: false },
    boat: { x: 2050, y: 2330, flip: false },
    lit: { windmill: false, lighthouse: false, temple: false },
    quest: 0,
    questTitle: '',
    questText: '',
    objective: null,
    dialog: null,
    dialogQueue: [],
    prompt: '',
    toast: '',
    toastT: 0,
    kills: 0,
    chestOpened: false,
    won: false,
    daylight: 1,
    dayT: 0.32,
    slimesDown: 0,
    berriesGot: 0,
    shot: null,
  };

  function freshHero() {
    return {
      x: 1500, y: 1380, face: -Math.PI / 2, walk: 0, moving: false,
      hp: 100, maxHp: 100, stamina: 100,
      level: 1, xp: 0, xpNext: 60,
      coins: 24, potions: 2,
      swing: 0, swingCd: 0, bowCd: 0, invuln: 0,
      riding: false, boating: false,
    };
  }

  function resetWorld() {
    G.player = freshHero();
    G.npcs = LV.NPCS.map((npc) => ({ ...npc }));
    G.enemies = FOE_SPAWNS.map(([type, x, y], index) => {
      const kind = FOE_KINDS[type];
      return {
        type, x, y, homeX: x, homeY: y,
        hp: kind.hp, maxHp: kind.hp, dmg: kind.dmg,
        speed: kind.speed, r: kind.r, xp: kind.xp,
        coins: kind.coins, aggroR: kind.aggro,
        seed: index * 1.7, flip: false, flash: 0,
        atkCd: 0, swing: 0, aggro: false, wander: index,
      };
    });
    G.berries = LV.BERRIES.map((bush) => ({ ...bush, taken: false }));
    G.arrows = [];
    G.drops = [];
    G.particles = [];
    G.floaters = [];
    G.horse = { x: 1850, y: 1460, flip: false, moving: false };
    G.boat = { x: 2050, y: 2330, flip: false };
    G.lit = { windmill: false, lighthouse: false, temple: false };
    G.quest = 0;
    G.kills = 0;
    G.slimesDown = 0;
    G.berriesGot = 0;
    G.chestOpened = false;
    G.won = false;
    G.playTime = 0;
    G.dayT = 0.32;
    G.dialog = null;
    G.dialogQueue = [];
    G.mapOpen = false;
    G.paused = false;
    setQuest();
  }

  /* ---- quest chapters -------------------------------------------- */
  function nearestOf(list, from) {
    return list.slice().sort((a, b) => LV.dist(from, a) - LV.dist(from, b))[0];
  }

  function setQuest() {
    const hero = G.player;
    const villager = (id) => G.npcs.find((npc) => npc.id === id);
    switch (G.quest) {
      case 0: {
        const mara = villager('mara');
        G.questTitle = '✦ CHAPTER I — THE DARKENED VALE';
        G.questText = 'Speak with Elder Mara in Emberbrook Village';
        G.objective = { x: mara.x, y: mara.y };
        break;
      }
      case 1: {
        G.questTitle = '✦ CHAPTER I — SUNBERRIES FOR THE STORES';
        G.questText = 'Gather sunberries from glowing bushes  (' + G.berriesGot + ' / 5)';
        const bush = nearestOf(G.berries.filter((b) => !b.taken), hero);
        const mara = villager('mara');
        G.objective = bush ? { x: bush.x, y: bush.y } : { x: mara.x, y: mara.y };
        break;
      }
      case 2: {
        G.questTitle = '✦ CHAPTER II — SLIMES AT THE GATE';
        G.questText = 'Best 4 slimes troubling the village roads  (' +
          Math.min(4, G.slimesDown) + ' / 4)';
        const slime = nearestOf(
          G.enemies.filter((foe) => foe.type === 'slime' && foe.hp > 0), hero);
        G.objective = slime ? { x: slime.x, y: slime.y } : null;
        break;
      }
      case 3: {
        const litTotal = LV.BEACONS.filter((beacon) => G.lit[beacon.id]).length;
        G.questTitle = '✦ CHAPTER III — LIGHT THE THREE BEACONS';
        G.questText = 'Ride, sail and climb: light every beacon  (' + litTotal + ' / 3)';
        const beacon = nearestOf(LV.BEACONS.filter((b) => !G.lit[b.id]), hero);
        G.objective = beacon ? { x: beacon.x, y: beacon.y } : null;
        break;
      }
      case 4: {
        G.questTitle = '✦ CHAPTER IV — THE ASH GUARDIAN';
        G.questText = 'Face the Ash Guardian at the Temple of the Third Dawn';
        const boss = G.enemies.find((foe) => foe.type === 'guardian');
        G.objective = boss && boss.hp > 0 ? { x: boss.x, y: boss.y } : null;
        break;
      }
      default: {
        G.questTitle = '☀ THE VALLEY WAKES';
        G.questText = 'Free roam — every road in Lumen Vale is yours';
        G.objective = null;
      }
    }
  }

  function toast(message) {
    G.toast = message;
    G.toastT = 3.2;
  }
  function sparks(x, y, colour, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = (speed || 130) * (0.3 + Math.random());
      G.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 50,
        r: 2.5 + Math.random() * 3.5,
        col: colour, life: 0.7, max: 0.7,
      });
    }
  }
  function floatText(x, y, str, colour, size) {
    G.floaters.push({ x, y, s: str, col: colour || '#fff3cf', size: size || 19, life: 1.1 });
  }
  function moveQuest(toChapter, message) {
    G.quest = toChapter;
    setQuest();
    if (message) toast(message);
    LV.audio.quest();
    sparks(G.player.x, G.player.y - 30, '#ffd75e', 26);
  }
  function talkTo(npc) {
    const lines = (VILLAGER_LINES[npc.id] || ['Safe roads, Wren.']).slice();
    G.dialogQueue = lines.map((text) => ({ name: npc.name, role: npc.role, text }));
    G.dialog = G.dialogQueue.shift();
    LV.audio.talk();
    if (npc.id === 'mara' && G.quest === 0) {
      moveQuest(1, 'Quest: gather 5 sunberries ✦');
    }
  }

  /* ---- combat and progression ------------------------------------- */
  function awardXp(amount) {
    const hero = G.player;
    hero.xp += amount;
    floatText(hero.x, hero.y - 66, '+' + amount + ' XP', '#6ec8e8', 17);
    while (hero.xp >= hero.xpNext) {
      hero.xp -= hero.xpNext;
      hero.level++;
      hero.xpNext = Math.round(hero.xpNext * 1.55);
      hero.maxHp += 18;
      hero.hp = Math.min(hero.maxHp, hero.hp + 40);
      toast('Level ' + hero.level + '! Stronger sword, hardier heart ✦');
      LV.audio.level();
      sparks(hero.x, hero.y - 30, '#6ec8e8', 30);
    }
  }

  function hitEnemy(foe, damage, fromX, fromY) {
    if (foe.hp <= 0) return;
    foe.hp -= damage;
    foe.flash = 0.14;
    foe.aggro = true;
    if (foe.type !== 'guardian') {              // knockback, boss stands firm
      const angle = Math.atan2(foe.y - fromY, foe.x - fromX);
      foe.x += Math.cos(angle) * 16;
      foe.y += Math.sin(angle) * 16;
    }
    floatText(foe.x, foe.y - foe.r - 26, '-' + damage, '#ffe98a', 20);
    sparks(foe.x, foe.y - 18, foe.type === 'slime' ? '#58c86e' : '#e8e2d0', 8, 100);
    LV.audio.hit();
    if (foe.hp <= 0) slayEnemy(foe);
  }

  function slayEnemy(foe) {
    G.kills++;
    sparks(foe.x, foe.y - 18, '#ffd75e', 22, 160);
    const coinTotal = foe.coins[0] +
      Math.floor(Math.random() * (foe.coins[1] - foe.coins[0] + 1));
    const coinPiles = Math.max(1, Math.round(coinTotal / 4));
    for (let i = 0; i < coinPiles; i++) {
      G.drops.push({
        kind: 'coin',
        x: foe.x + (Math.random() - 0.5) * 44,
        y: foe.y + (Math.random() - 0.5) * 30,
        value: Math.ceil(coinTotal / coinPiles),
      });
    }
    if (Math.random() < 0.3) {
      G.drops.push({ kind: 'heart', x: foe.x, y: foe.y + 8, value: 22 });
    }
    awardXp(foe.xp);

    if (foe.type === 'slime' && G.quest === 2) {
      G.slimesDown++;
      setQuest();
      if (G.slimesDown >= 4) {
        if (LV.BEACONS.every((beacon) => G.lit[beacon.id])) {
          moveQuest(4, 'Beacons already burn — face the Ash Guardian ☠');
        } else {
          moveQuest(3, 'The roads are clear — light the three beacons ✦');
        }
        G.player.potions++;
        toast('Mara sends a potion. Light the three beacons ✦');
      }
    }
    if (foe.type === 'guardian') {
      G.won = true;
      G.mode = 'end';
      G.quest = 5;
      setQuest();
      LV.audio.beacon();
    }
  }

  function woundHero(damage) {
    const hero = G.player;
    if (hero.invuln > 0 || G.mode !== 'play') return;
    hero.hp -= damage;
    hero.invuln = 0.65;
    floatText(hero.x, hero.y - 70, '-' + damage, '#ff9a8a', 21);
    sparks(hero.x, hero.y - 26, '#e05840', 10, 110);
    LV.audio.hurt();
    if (hero.hp <= 0) {
      hero.hp = 0;
      G.mode = 'end';
      G.won = false;
    }
  }

  function swingSword() {
    const hero = G.player;
    if (hero.swingCd > 0 || hero.riding || hero.boating) return;
    hero.swing = 0.22;
    hero.swingCd = 0.38;
    LV.audio.swing();
    const damage = 16 + hero.level * 4;
    for (const foe of G.enemies) {
      if (foe.hp <= 0) continue;
      const reach = LV.dist(hero, foe);
      let angleDiff = Math.atan2(foe.y - hero.y, foe.x - hero.x) - hero.face;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      if (reach < 86 + foe.r && Math.abs(angleDiff) < 1.25) {
        hitEnemy(foe, damage, hero.x, hero.y);
      }
    }
  }

  function looseArrow() {
    const hero = G.player;
    if (hero.bowCd > 0 || hero.boating) return;
    hero.bowCd = 0.42;
    const aimX = G.cam.x + G.mouse.x;
    const aimY = G.cam.y + G.mouse.y;
    const angle = Math.atan2(aimY - (hero.y - 24), aimX - hero.x);
    hero.face = angle;
    G.arrows.push({
      x: hero.x + Math.cos(angle) * 22,
      y: hero.y - 24 + Math.sin(angle) * 22,
      vx: Math.cos(angle) * 640,
      vy: Math.sin(angle) * 640,
      life: 0.85,
      dmg: 12 + hero.level * 3,
    });
    LV.audio.shoot();
  }

  /* ---- interaction -------------------------------------------------- */
  function lightBeacon(beacon) {
    G.lit[beacon.id] = true;
    LV.audio.beacon();
    sparks(beacon.x, beacon.y - 90, '#ffb13a', 44, 200);
    awardXp(60);
    const litTotal = LV.BEACONS.filter((b) => G.lit[b.id]).length;
    if (litTotal >= 3 && G.quest === 3) {
      moveQuest(4, 'All three beacons burn — face the Ash Guardian ☠');
    } else {
      toast(beacon.name + ' lit  (' + litTotal + ' / 3) ✦');
      setQuest();
    }
  }

  function currentAction() {
    const hero = G.player;
    if (hero.riding) {
      return {
        label: 'E — dismount Comet',
        act() {
          hero.riding = false;
          G.horse.x = hero.x + 30;
          G.horse.y = hero.y + 10;
          toast('Comet will wait here ♞');
        },
      };
    }
    if (hero.boating) {
      return {
        label: 'E — step ashore',
        act() {
          const landings = [[0, -70], [0, 70], [-70, 0], [70, 0], [-50, -50], [50, -50]];
          for (const [dx, dy] of landings) {
            if (!LV.blocked(hero.x + dx, hero.y + dy, false)) {
              G.boat.x = hero.x;
              G.boat.y = hero.y;
              hero.x += dx;
              hero.y += dy;
              hero.boating = false;
              LV.audio.splash();
              return;
            }
          }
          toast('No shore within reach — sail closer ⚓');
        },
      };
    }
    for (const npc of G.npcs) {
      if (LV.dist(hero, npc) < 84) {
        return { label: 'E — talk to ' + npc.name, act: () => talkTo(npc) };
      }
    }
    for (const beacon of LV.BEACONS) {
      if (!G.lit[beacon.id] && LV.dist(hero, beacon) < 96) {
        return {
          label: 'E — light the ' + beacon.name + ' ✦',
          act: () => lightBeacon(beacon),
        };
      }
    }
    if (LV.dist(hero, G.horse) < 92) {
      return {
        label: 'E — ride Comet ♞ (Shift gallops)',
        act() {
          hero.riding = true;
          toast('Riding Comet — the valley is yours ♞');
          LV.audio.gallop();
        },
      };
    }
    if (LV.dist(hero, G.boat) < 110) {
      return {
        label: 'E — sail the skiff ⚓',
        act() {
          hero.boating = true;
          hero.x = G.boat.x;
          hero.y = G.boat.y;
          LV.audio.splash();
          toast('Sailing — Tideglass Isle lies south-east ◆');
        },
      };
    }
    const nearChest = !G.chestOpened &&
      Math.hypot(hero.x - LV.ISLAND.x, hero.y - LV.ISLAND.y) < 96;
    if (nearChest) {
      return {
        label: 'E — open the Tideglass chest ◆',
        act() {
          G.chestOpened = true;
          hero.coins += 90;
          hero.potions += 2;
          toast('Tideglass treasure: +90 coins, +2 potions ◆');
          LV.audio.coin();
          sparks(LV.ISLAND.x, LV.ISLAND.y - 30, '#ffd75e', 34, 170);
          awardXp(50);
        },
      };
    }
    return null;
  }

  /* ---- per-frame update --------------------------------------------- */
  function slideActor(actor, dx, dy, inBoat) {
    if (!LV.blocked(actor.x + dx, actor.y, inBoat)) actor.x += dx;
    if (!LV.blocked(actor.x, actor.y + dy, inBoat)) actor.y += dy;
  }

  function tickHero(dt) {
    const hero = G.player;
    if (G.dialog) {
      hero.moving = false;
      return;
    }
    let dx = 0;
    let dy = 0;
    if (G.keys.a || G.keys.arrowleft) dx -= 1;
    if (G.keys.d || G.keys.arrowright) dx += 1;
    if (G.keys.w || G.keys.arrowup) dy -= 1;
    if (G.keys.s || G.keys.arrowdown) dy += 1;

    const sprinting = Boolean(G.keys.shift) && hero.stamina > 1;
    const baseSpeed = hero.boating ? 250 : hero.riding ? 335 : 218;
    const speed = baseSpeed * (sprinting ? 1.55 : 1);
    hero.moving = Boolean(dx || dy);

    if (hero.moving) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
      hero.face = Math.atan2(dy, dx);
      slideActor(hero, dx * speed * dt, dy * speed * dt, hero.boating);
      hero.walk += dt * (sprinting ? 15 : 10.5);
      if (sprinting) hero.stamina = Math.max(0, hero.stamina - dt * 30);
      const hoofBeat = Math.floor(G.time * 3.2) !== Math.floor((G.time - dt) * 3.2);
      if (hero.riding && hoofBeat) LV.audio.gallop();
      if (hero.boating && Math.random() < dt * 8) {
        G.particles.push({
          x: hero.x - dx * 34, y: hero.y + 12,
          vx: -dx * 30, vy: 12, r: 3.5,
          col: 'rgba(255,255,255,0.8)', life: 0.6, max: 0.6,
        });
      }
    } else {
      hero.stamina = Math.min(100, hero.stamina + dt * 22);
    }
    if (!sprinting) hero.stamina = Math.min(100, hero.stamina + dt * 9);

    if (hero.riding) {
      G.horse.x = hero.x;
      G.horse.y = hero.y;
      G.horse.moving = hero.moving;
      G.horse.flip = Math.cos(hero.face) < 0;
    }
    if (hero.boating) {
      G.boat.x = hero.x;
      G.boat.y = hero.y;
      G.boat.flip = Math.cos(hero.face) < 0;
    }
    // Gentle recovery keeps exploration kind between fights.
    if (hero.hp > 0 && hero.hp < hero.maxHp) {
      hero.hp = Math.min(hero.maxHp, hero.hp + dt * 0.55);
    }
  }

  function tickPickups(dt) {
    const hero = G.player;
    for (const bush of G.berries) {
      if (bush.taken || LV.dist(hero, bush) >= 46) continue;
      bush.taken = true;
      LV.audio.pickup();
      sparks(bush.x, bush.y - 24, '#ffd75e', 14, 110);
      if (G.quest === 1) {
        G.berriesGot++;
        floatText(bush.x, bush.y - 62, 'Sunberry ' + G.berriesGot + ' / 5', '#ffe98a', 20);
        if (G.berriesGot >= 5) {
          moveQuest(2, 'Stores full — but slimes trouble the roads!');
        } else {
          setQuest();
        }
      } else {
        hero.hp = Math.min(hero.maxHp, hero.hp + 16);
        floatText(bush.x, bush.y - 62, '+16 ♥', '#ffb8c8', 19);
      }
    }
    for (const drop of G.drops) {
      const distance = LV.dist(hero, drop);
      if (distance < 120) {                       // drops drift to the hero
        drop.x += (hero.x - drop.x) * dt * 6;
        drop.y += (hero.y - drop.y) * dt * 6;
      }
      if (distance < 34 && !drop.got) {
        drop.got = true;
        if (drop.kind === 'coin') {
          hero.coins += drop.value;
          LV.audio.coin();
          floatText(hero.x, hero.y - 62, '+' + drop.value + 'c', '#ffd75e', 17);
        } else {
          hero.hp = Math.min(hero.maxHp, hero.hp + drop.value);
          LV.audio.pickup();
          floatText(hero.x, hero.y - 62, '+' + drop.value + ' ♥', '#ffb8c8', 18);
        }
      }
    }
    G.drops = G.drops.filter((drop) => !drop.got);
  }

  function tickArrows(dt) {
    for (const arrow of G.arrows) {
      arrow.x += arrow.vx * dt;
      arrow.y += arrow.vy * dt;
      arrow.life -= dt;
      for (const foe of G.enemies) {
        const struck = foe.hp > 0 &&
          Math.hypot(arrow.x - foe.x, arrow.y - (foe.y - 18)) < foe.r + 8;
        if (struck) {
          hitEnemy(foe, arrow.dmg, arrow.x - arrow.vx * 0.1, arrow.y - arrow.vy * 0.1);
          arrow.life = 0;
          break;
        }
      }
    }
    G.arrows = G.arrows.filter((arrow) => arrow.life > 0);
  }

  function tickEnemies(dt) {
    const hero = G.player;
    for (const foe of G.enemies) {
      if (foe.hp <= 0) continue;
      foe.flash = Math.max(0, foe.flash - dt);
      foe.atkCd = Math.max(0, foe.atkCd - dt);
      foe.swing = Math.max(0, foe.swing - dt);

      const heroDistance = LV.dist(hero, foe);
      const homeDistance = Math.hypot(foe.x - foe.homeX, foe.y - foe.homeY);
      foe.aggro = heroDistance < foe.aggroR && !hero.boating && homeDistance < 720;

      let moveX = 0;
      let moveY = 0;
      if (foe.aggro && heroDistance > foe.r + 30) {
        moveX = (hero.x - foe.x) / heroDistance;
        moveY = (hero.y - foe.y) / heroDistance;
      } else if (!foe.aggro) {
        foe.wander += dt * 0.5;
        moveX = Math.sin(foe.wander + foe.seed) * 0.35;
        moveY = Math.cos(foe.wander * 0.8 + foe.seed) * 0.35;
        if (homeDistance > 190) {
          moveX = (foe.homeX - foe.x) / homeDistance;
          moveY = (foe.homeY - foe.y) / homeDistance;
        }
      }
      const speed = foe.speed * (foe.aggro ? 1 : 0.42);
      slideActor(foe, moveX * speed * dt, moveY * speed * dt, false);
      if (moveX < -0.05) foe.flip = true;
      else if (moveX > 0.05) foe.flip = false;

      const inReach = foe.aggro && heroDistance < foe.r + 42 && foe.atkCd <= 0;
      if (inReach && !hero.riding) {
        foe.atkCd = foe.type === 'guardian' ? 1.15 : 0.95;
        foe.swing = 0.4;
        woundHero(foe.dmg);
      } else if (inReach && hero.riding) {
        foe.atkCd = 1.0;
        woundHero(Math.ceil(foe.dmg * 0.6));
      }

      // The Guardian's shockwave slam at mid range.
      const slamRange = foe.type === 'guardian' && foe.aggro &&
        heroDistance > 130 && heroDistance < 300 && foe.atkCd <= 0;
      if (slamRange) {
        foe.atkCd = 2.4;
        foe.swing = 0.4;
        sparks(foe.x, foe.y, '#ff9a3a', 30, 240);
        LV.audio.hit();
        if (heroDistance < 240) woundHero(13);
        toast('The Guardian slams the temple stones!');
      }
    }
  }

  function update(dt) {
    G.time += dt;
    if (G.toastT > 0) G.toastT -= dt;
    if (G.mode !== 'play' || G.paused || G.mapOpen) return;
    G.playTime += dt;
    const hero = G.player;

    // A full dawn-to-dusk cycle in about six minutes.
    G.dayT = (G.dayT + dt / 360) % 1;
    G.daylight = LV.clamp(Math.sin(G.dayT * Math.PI * 2) * 0.85 + 0.55, 0.12, 1);
    const biome = hero.y > 1950 ? 'coast'
      : hero.x < 850 ? 'forest'
      : hero.x > 2400 && hero.y < 1000 ? 'temple'
      : 'meadow';
    LV.audio.setBiome(biome);

    tickHero(dt);
    hero.swing = Math.max(0, hero.swing - dt);
    hero.swingCd = Math.max(0, hero.swingCd - dt);
    hero.bowCd = Math.max(0, hero.bowCd - dt);
    hero.invuln = Math.max(0, hero.invuln - dt);
    if (G.mouse.down && !G.dialog) looseArrow();

    tickPickups(dt);
    tickArrows(dt);
    tickEnemies(dt);

    for (const mote of G.particles) {
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.vy += 190 * dt;
      mote.life -= dt;
    }
    G.particles = G.particles.filter((mote) => mote.life > 0);
    for (const floater of G.floaters) {
      floater.y -= dt * 42;
      floater.life -= dt;
    }
    G.floaters = G.floaters.filter((floater) => floater.life > 0);

    if (G.quest === 2 || G.quest === 4) setQuest();   // marker tracks movers
    const action = G.dialog ? null : currentAction();
    G.prompt = action ? action.label : '';
    G._interact = action;

    // Camera eases after the hero, clamped to the valley.
    const targetX = LV.clamp(hero.x - VW / 2, 0, LV.W - VW);
    const targetY = LV.clamp(hero.y - VH / 2, 0, LV.H - VH);
    G.cam.x += (targetX - G.cam.x) * Math.min(1, dt * 5.5);
    G.cam.y += (targetY - G.cam.y) * Math.min(1, dt * 5.5);
  }

  /* ---- starting, dying, waking --------------------------------------- */
  function beginAdventure() {
    LV.audio.start();
    if (G.mode === 'title') {
      resetWorld();
      G.mode = 'play';
      toast('Emberbrook Village — Elder Mara waits north ✦');
    } else if (G.mode === 'end' && G.won) {
      G.mode = 'play';
      toast('Free roam — the valley is yours ☀');
    } else if (G.mode === 'end') {
      // Death is a setback, not a restart: progress is kept, the
      // plaza wakes Wren twelve coins lighter.
      const keptQuest = G.quest;
      const keptLit = { ...G.lit };
      const keptBerries = G.berriesGot;
      const keptXp = G.player.xp;
      const keptLevel = G.player.level;
      resetWorld();
      G.quest = keptQuest;
      G.lit = keptLit;
      G.berriesGot = keptBerries;
      G.player.level = keptLevel;
      G.player.xp = keptXp;
      G.player.maxHp = 100 + (keptLevel - 1) * 18;
      G.player.hp = G.player.maxHp;
      G.player.coins = Math.max(0, G.player.coins - 12);
      if (keptQuest >= 3) G.berries.forEach((bush) => { bush.taken = true; });
      setQuest();
      G.mode = 'play';
      toast('You wake at the plaza, 12 coins lighter. Onward, Wren.');
    }
  }

  function drinkPotion() {
    const hero = G.player;
    if (hero.potions > 0 && hero.hp < hero.maxHp) {
      hero.potions--;
      hero.hp = Math.min(hero.maxHp, hero.hp + 55);
      floatText(hero.x, hero.y - 70, '+55 ♥', '#ffb8c8', 22);
      LV.audio.pickup();
      sparks(hero.x, hero.y - 26, '#ffb8c8', 16, 100);
    } else {
      toast(hero.potions ? 'Already hale and hearty ♥' : 'No potions — Sana sells them (B)');
    }
  }

  function buyPotion() {
    const hero = G.player;
    const sana = G.npcs.find((npc) => npc.id === 'sana');
    if (LV.dist(hero, sana) >= 130) return;
    if (hero.coins >= 10) {
      hero.coins -= 10;
      hero.potions++;
      toast('Bought a potion ⚗ (' + hero.potions + ')');
      LV.audio.coin();
    } else {
      toast('A potion costs 10 coins — best a few slimes first');
    }
  }

  function advanceDialog() {
    G.dialog = G.dialogQueue.shift() || null;
    LV.audio.talk();
  }

  /* ---- input ---------------------------------------------------------- */
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    G.keys[key] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (key === 'enter' && G.mode !== 'play') beginAdventure();
    if (G.mode !== 'play') return;
    if (key === 'p') G.paused = !G.paused;
    if (key === 'm') G.mapOpen = !G.mapOpen;
    if (key === 'escape') {
      G.mapOpen = false;
      G.paused = false;
    }
    if (key === 'n') toast(LV.audio.toggleMute() ? 'Sound off' : 'Sound on');
    if (G.paused || G.mapOpen) return;
    if (key === 'e') {
      if (G.dialog) advanceDialog();
      else if (G._interact) G._interact.act();
    }
    if ((key === ' ' || key === 'j') && !G.dialog) swingSword();
    if (key === 'f') drinkPotion();
    if (key === 'b') buyPotion();
  });
  window.addEventListener('keyup', (event) => {
    G.keys[event.key.toLowerCase()] = false;
  });

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VW,
      y: ((event.clientY - rect.top) / rect.height) * VH,
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    G.mouse = { ...pointerPosition(event), down: G.mouse.down };
  });
  canvas.addEventListener('mousedown', (event) => {
    G.mouse = { ...pointerPosition(event), down: true };
    LV.audio.start();
    if (G.mode !== 'play') {
      beginAdventure();
      return;
    }
    if (G.dialog) {
      G.dialog = G.dialogQueue.shift() || null;
      return;
    }
    if (!G.mapOpen && !G.paused) looseArrow();
  });
  window.addEventListener('mouseup', () => {
    G.mouse.down = false;
  });

  /* ---- screenshot staging and the test handle ------------------------- */
  function stageShot(name) {
    resetWorld();
    G.mode = 'play';
    G.shot = name;
    const hero = G.player;
    const centreCamera = () => {
      G.cam.x = LV.clamp(hero.x - VW / 2, 0, LV.W - VW);
      G.cam.y = LV.clamp(hero.y - VH / 2, 0, LV.H - VH);
    };

    if (name === 'village') {
      G.quest = 1;
      G.berriesGot = 2;
      setQuest();
      hero.x = 1500;
      hero.y = 1360;
      hero.face = -0.5;
      hero.level = 2;
      hero.coins = 47;
      hero.potions = 3;
      centreCamera();
      const slimes = G.enemies.filter((foe) => foe.type === 'slime');
      slimes[0].x = 1760;
      slimes[0].y = 1240;
      slimes[1].x = 1240;
      slimes[1].y = 1220;
      G.dayT = 0.30;
    } else if (name === 'ride') {
      G.quest = 3;
      G.lit.windmill = true;
      setQuest();
      hero.x = 2520;
      hero.y = 2050;
      hero.face = 0.25;
      hero.riding = true;
      hero.moving = true;
      hero.level = 4;
      hero.coins = 96;
      hero.potions = 3;
      hero.maxHp = 136;
      hero.hp = 118;
      G.horse.x = hero.x;
      G.horse.y = hero.y;
      G.horse.moving = true;
      G.cam.x = 2080;
      G.cam.y = 1780;
      const crab = G.enemies.find((foe) => foe.type === 'crab');
      crab.x = 2760;
      crab.y = 2160;
      G.dayT = 0.38;
    } else if (name === 'map') {
      G.quest = 3;
      G.lit.windmill = true;
      setQuest();
      hero.x = 2050;
      hero.y = 2000;
      hero.face = 0.4;
      hero.level = 4;
      hero.coins = 96;
      G.mapOpen = true;
      G.dayT = 0.34;
    } else if (name === 'boss') {
      G.quest = 4;
      G.lit = { windmill: true, lighthouse: true, temple: true };
      setQuest();
      hero.x = 2760;
      hero.y = 830;
      hero.face = -0.85;
      hero.level = 6;
      hero.coins = 164;
      hero.potions = 4;
      hero.maxHp = 172;
      hero.hp = 141;
      hero.swing = 0.14;
      const boss = G.enemies.find((foe) => foe.type === 'guardian');
      boss.x = 2900;
      boss.y = 700;
      boss.hp = 318;
      boss.aggro = true;
      boss.swing = 0.3;
      const skeleton = G.enemies.find((foe) => foe.type === 'skeleton');
      skeleton.x = 2610;
      skeleton.y = 880;
      skeleton.hp = 40;
      G.cam.x = 2180;
      G.cam.y = 270;
      G.dayT = 0.44;
      sparks(2900, 560, '#ffb13a', 18, 130);
    }
    G.daylight = LV.clamp(Math.sin(G.dayT * Math.PI * 2) * 0.85 + 0.55, 0.12, 1);
    G.toastT = 0;
  }

  const params = new URLSearchParams(location.search);
  resetWorld();
  if (params.get('shot')) stageShot(params.get('shot'));

  let previousFrame = performance.now();
  function frameLoop(now) {
    const dt = Math.min(0.05, (now - previousFrame) / 1000);
    previousFrame = now;
    if (!G.shot) update(dt);
    else G.time += dt;

    if (G.mode === 'title') {
      LV.render.drawTitle(ctx, G, VW, VH);
    } else if (G.mode === 'end') {
      LV.render.drawEnd(ctx, G, VW, VH);
      LV.render.drawHUD(ctx, G, VW, VH);
    } else {
      LV.render.drawWorld(ctx, G, VW, VH);
      LV.render.drawHUD(ctx, G, VW, VH);
      if (G.mapOpen) LV.render.drawMap(ctx, G, VW, VH);
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  /* Handle for automated playthrough checks. */
  window.__vale = {
    G,
    start: beginAdventure,
    stageShot,
    setQuest,
    lightBeacon,
    say: talkTo,
    teleport(x, y) {
      G.player.x = x;
      G.player.y = y;
    },
    state() {
      const hero = G.player;
      return {
        mode: G.mode,
        quest: G.quest,
        x: Math.round(hero.x),
        y: Math.round(hero.y),
        hp: Math.round(hero.hp),
        level: hero.level,
        coins: hero.coins,
        potions: hero.potions,
        riding: hero.riding,
        boating: hero.boating,
        kills: G.kills,
        lit: { ...G.lit },
        berries: G.berriesGot,
        slimes: G.slimesDown,
        enemiesAlive: G.enemies.filter((foe) => foe.hp > 0).length,
        objective: G.objective,
        questText: G.questText,
        dialog: Boolean(G.dialog),
        prompt: G.prompt,
        chest: G.chestOpened,
        won: G.won,
      };
    },
  };
})();
