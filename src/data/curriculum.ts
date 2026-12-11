import type { BlockItem, Mission, StickerBadge, ToyFriend, ToyFriendId, WorldDef } from '../types';

export const TOY_FRIENDS: Record<ToyFriendId, ToyFriend> = {
  chicky: {
    id: 'chicky',
    name: 'Chicky',
    emoji: '🐥',
    role: 'Light & Music DJ',
    color: '#e59500',
    softBg: '#fff6db',
    gif: './toys/chicky.gif',
    pose: './toys/poses/chicky-pose-1.png',
    celebration: './toys/celebrations/chicky-correct.svg',
    cheer: 'Chirp-hooray, Ilse! That sequence sparkled!',
  },
  enid: {
    id: 'enid',
    name: 'Enid',
    emoji: '🐱',
    role: 'Precision Track Pilot',
    color: '#d94867',
    softBg: '#ffe9ef',
    gif: './toys/enid.gif',
    pose: './toys/poses/enid-pose-1.png',
    celebration: './toys/celebrations/enid-correct.svg',
    cheer: 'Purr-fect driving and neat angles, Ilse!',
  },
  octy: {
    id: 'octy',
    name: 'Octy',
    emoji: '🐙',
    role: 'Super Senses Scientist',
    color: '#7c68d8',
    softBg: '#f3f0ff',
    gif: './toys/octy.gif',
    pose: './toys/poses/octy-pose-1.png',
    celebration: './toys/celebrations/octy-correct.svg',
    cheer: 'Eight tentacles up! Your robot sensors are super smart!',
  },
  lamby: {
    id: 'lamby',
    name: 'Lamby',
    emoji: '🐑',
    role: 'Kind Rescue Ranger',
    color: '#1f9d78',
    softBg: '#e6faf3',
    gif: './toys/lamby.gif',
    pose: './toys/poses/lamby-pose-1.png',
    celebration: './toys/celebrations/lamby-correct.svg',
    cheer: 'Baa-rilliant rescue, Ilse! Everyone is safe and cosy!',
  },
};

export const FRIEND_LIST: ToyFriend[] = [
  TOY_FRIENDS.chicky,
  TOY_FRIENDS.enid,
  TOY_FRIENDS.octy,
  TOY_FRIENDS.lamby,
];

export const WORLDS: WorldDef[] = [
  {
    id: 1,
    title: "Chicky's Light & Music Disco",
    subtitle: 'Mix glowing LED colours, compose tunes & dance on beat',
    icon: '🎵',
    host: 'chicky',
    badgeColor: '#ffd36e',
    conceptTag: 'Sequencing & Timing',
  },
  {
    id: 2,
    title: "Enid's Precision Pilot Track",
    subtitle: 'Master turns, right-angle shapes, loops & toy slaloms',
    icon: '🏁',
    host: 'enid',
    badgeColor: '#ffb3c4',
    conceptTag: 'Loops & Spatial Maths',
  },
  {
    id: 3,
    title: "Octy's Super Senses Lab",
    subtitle: 'Use ultrasonic eyes & light sensors to make smart choices',
    icon: '👀',
    host: 'octy',
    badgeColor: '#d4c9ff',
    conceptTag: 'Sensors & If Decisions',
  },
  {
    id: 4,
    title: "Lamby's Smart Rescue Rangers",
    subtitle: 'Spot black tape lava & rescue toy friends autonomously',
    icon: '🛟',
    host: 'lamby',
    badgeColor: '#a9dfc5',
    conceptTag: 'Autonomous Robotics',
  },
  {
    id: 5,
    title: "All-Friends Inventor Showcase",
    subtitle: 'Magic Force-Hand tricks, parades & grand robot shows',
    icon: '🌟',
    host: 'octy',
    badgeColor: '#fbcfe8',
    conceptTag: 'Creative Mastery',
  },
];

let uidCounter = 100;
export function makeBlockId(prefix = 'blk'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneBlocks(items: BlockItem[]): BlockItem[] {
  return items.map((b) => ({
    ...b,
    id: makeBlockId('b'),
    children: b.children ? cloneBlocks(b.children) : undefined,
  }));
}

export const MISSIONS: Mission[] = [
  // ================= WORLD 1: CHICKY'S LIGHT & MUSIC DISCO =================
  {
    id: 'w1-m1',
    worldId: 1,
    order: 1,
    title: "Chicky's Split-Colour Eyes",
    host: 'chicky',
    starsReward: 10,
    story:
      'Hi Ilse! Did you know your mBot has TWO separate rainbow lights on top—a Left light and a Right light? Can you make each side glow a different colour and play a happy chirp for me?',
    goalText: 'Light up Left LED and Right LED with two different colours, plus a sound!',
    floorTip:
      'Put real Chicky next to your mBot on the table and watch both top LEDs light up two different colours at once!',
    hint: 'Add two Light blocks: set one to "Left Light" and one to "Right Light" with different colours, then add a Sound block!',
    arenaSetup: {
      toyProps: [{ id: 'chicky', x: 275, y: 160 }],
      startX: 140,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'left', colorHex: '#f46b87', colorName: 'Rose Pink' },
    ],
    evaluate: (s) => {
      if (!s.leftRightSplitUsed || s.ledColorsUsed.size < 2) {
        return {
          passed: false,
          feedback:
            'Almost! Try setting the Left light to one colour and the Right light to a DIFFERENT colour.',
        };
      }
      if (s.notesPlayed === 0 && s.sfxPlayed.size === 0) {
        return {
          passed: false,
          feedback: 'Lovely lights! Now add a Musical Note or Sound Effect block at the end for Chicky.',
        };
      }
      return {
        passed: true,
        feedback: 'Chicky flaps with joy! Two different glowing eyes and a cheerful sound!',
      };
    },
  },
  {
    id: 'w1-m2',
    worldId: 1,
    order: 2,
    title: 'Clubhouse Rescue Siren',
    host: 'chicky',
    starsReward: 12,
    story:
      'Wee-oo wee-oo! Lamby dropped her knitting yarn! Let’s turn mBot into an emergency rescue car that flashes two colours with a Wait block and plays the Rescue Siren.',
    goalText: 'Use at least 2 Light colours, a Wait (or Repeat) block, and the Rescue Siren sound.',
    floorTip:
      'Cup your hands slightly over mBot or dim the lamp so your rescue siren lights shine across the ceiling!',
    hint: 'Try: Light (Fire Red) → Wait 0.5s → Light (Sky Cyan) → Sound Effect (Rescue Siren)!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 110, y: 90 },
        { id: 'lamby', x: 300, y: 160 },
      ],
      startX: 130,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
      { id: 's2', kind: 'wait', seconds: 0.5 },
    ],
    evaluate: (s) => {
      if (s.ledColorsUsed.size < 2) {
        return {
          passed: false,
          feedback: 'Add a second Light block with a different colour so the siren flashes!',
        };
      }
      if (!s.sfxPlayed.has('siren') && s.notesPlayed < 2) {
        return {
          passed: false,
          feedback: 'Add the "Rescue Siren" Sound Effect block (or 2 musical notes) to sound the alarm!',
        };
      }
      return {
        passed: true,
        feedback: 'Wee-oo! Best rescue siren in the Clubhouse, Commander Ilse!',
      };
    },
  },
  {
    id: 'w1-m3',
    worldId: 1,
    order: 3,
    title: "Chicky's 4-Note Melody",
    host: 'chicky',
    starsReward: 12,
    story:
      'Octy loves ukulele tunes and I love buzzer songs! Can you compose your very own song with at least 4 Musical Note blocks?',
    goalText: 'Play at least 4 Musical Note blocks to compose an original tune.',
    floorTip:
      'Tap different notes (Do, Re, Mi, Sol, High Do!) to invent Ilse’s official Clubhouse theme tune!',
    hint: 'Add 4 "Play Note" blocks from the Pink Sound drawer and pick your favourite notes!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 250, y: 120 },
        { id: 'octy', x: 250, y: 210 },
      ],
      startX: 140,
      startY: 165,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'note', noteName: 'C4', beats: 0.5 },
      { id: 's2', kind: 'note', noteName: 'E4', beats: 0.5 },
    ],
    evaluate: (s) => {
      if (s.notesPlayed < 4) {
        return {
          passed: false,
          feedback: `You played ${s.notesPlayed} note${s.notesPlayed === 1 ? '' : 's'} — add ${4 - s.notesPlayed} more Note blocks to finish your 4-note song!`,
        };
      }
      return {
        passed: true,
        feedback: 'Bravo Maestro Ilse! Chicky and Octy are humming along to your melody!',
      };
    },
  },
  {
    id: 'w1-m4',
    worldId: 1,
    order: 4,
    title: 'The Grand Disco Spin',
    host: 'chicky',
    starsReward: 15,
    story:
      'Time for the finale of World 1! All four friends want a Robot Dance Party: light up, drive forward or backward, do a Spin dance, and play music!',
    goalText: 'Combine Lights + Drive + Turn/Spin + Sound in one routine!',
    floorTip:
      'Clear a little space on the floor, put Chicky, Enid, Octy, and Lamby in a circle around mBot, and run your dance on the real robot!',
    hint: 'Make sure your program includes at least one Light block, one Drive block, one Turn/Spin block, and one Sound/Note block.',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 100, y: 80 },
        { id: 'enid', x: 300, y: 80 },
        { id: 'octy', x: 100, y: 240 },
        { id: 'lamby', x: 300, y: 240 },
      ],
      startX: 200,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'both', colorHex: '#7c68d8', colorName: 'Royal Purple' },
      { id: 's2', kind: 'turn', turnDir: 'spin', speed: 'normal', seconds: 1.5 },
    ],
    evaluate: (s) => {
      const hasLight = s.ledColorsUsed.size >= 1;
      const hasMove = s.distanceTravelledCm >= 8;
      const hasTurn = s.totalTurnDegrees >= 60;
      const hasSound = s.notesPlayed >= 1 || s.sfxPlayed.size >= 1;
      if (!hasLight || !hasMove || !hasTurn || !hasSound) {
        return {
          passed: false,
          feedback:
            'To make a full Disco Dance, include all 4 ingredients: a Light, a Forward/Back Drive, a Turn/Spin, and a Sound!',
        };
      }
      return {
        passed: true,
        feedback: 'WHAT A SHOW! All four Clubhouse friends give Ilse 10 out of 10!',
      };
    },
  },

  // ================= WORLD 2: ENID'S PRECISION PILOT TRACK =================
  {
    id: 'w2-m1',
    worldId: 2,
    order: 1,
    title: 'Boomerang Parcel for Enid',
    host: 'enid',
    starsReward: 12,
    story:
      'Meow, Ilse! I’m waiting across the mat for a special parcel. Can you drive mBot forward to reach me, play a victory chime, and reverse all the way back to base?',
    goalText: 'Drive forward, play a sound for Enid, and reverse back home (travel at least 45 cm total).',
    floorTip:
      'Sit real Enid about 35 cm ahead of mBot on the floor. Measure with a ruler first like a real engineer!',
    hint: 'Use Drive Forward (1.5s) → Sound Effect (Victory) → Drive Backward (1.5s)!',
    arenaSetup: {
      toyProps: [{ id: 'enid', x: 280, y: 160 }],
      startX: 95,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
    ],
    evaluate: (s) => {
      const hasBack = s.allFlattenedBlocks.some((b) => b.kind === 'move' && b.moveDir === 'backward');
      const hasSound = s.notesPlayed > 0 || s.sfxPlayed.size > 0;
      if (!hasBack || s.distanceTravelledCm < 45) {
        return {
          passed: false,
          feedback: 'Make sure mBot drives forward out to Enid AND drives backward to return home!',
        };
      }
      if (!hasSound) {
        return {
          passed: false,
          feedback: 'Don’t forget to play a chime or note when delivering the parcel to Enid!',
        };
      }
      return {
        passed: true,
        feedback: 'Purr-fect delivery and reverse parking, Pilot Ilse!',
      };
    },
  },
  {
    id: 'w2-m2',
    worldId: 2,
    order: 2,
    title: "Enid's Magic Square Loop",
    host: 'enid',
    starsReward: 15,
    story:
      'In Year 3 Maths, a square has 4 equal sides and 4 right-angle corners! Instead of dragging 8 blocks, smart coders use a Repeat 4 loop. Can you drive a square around me?',
    goalText: 'Use a Repeat (4 times) loop containing Drive Forward and Turn (90°) to draw a square!',
    floorTip:
      'Put Enid in the middle of the living room rug and adjust Turn seconds (usually ~0.7s–1.0s depending on carpet vs. hard floor) until real mBot makes crisp 90° corners!',
    hint: 'Inside the orange Repeat 4 block, place: Drive Forward (1s) and Turn Right (1s)!',
    arenaSetup: {
      toyProps: [{ id: 'enid', x: 200, y: 165 }],
      startX: 145,
      startY: 110,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'repeat',
        repeatCount: 4,
        children: [
          { id: 's2', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1 },
        ],
      },
    ],
    evaluate: (s) => {
      if (s.maxRepeatCount < 4) {
        return {
          passed: false,
          feedback: 'Use an orange "Repeat 4 times" loop so your code stays neat and clever!',
        };
      }
      if (s.distanceTravelledCm < 60 || s.totalTurnDegrees < 270) {
        return {
          passed: false,
          feedback:
            'Put BOTH a Drive Forward block AND a Turn Right/Left block inside the Repeat 4 loop!',
        };
      }
      return {
        passed: true,
        feedback: 'Four equal sides and four right-angle turns — Enid loves your geometry square!',
      };
    },
  },
  {
    id: 'w2-m3',
    worldId: 2,
    order: 3,
    title: 'Chicky & Enid Slalom Course',
    host: 'enid',
    starsReward: 15,
    story:
      'Ready for a real driver’s test? Chicky and I have set up a zig-zag slalom! Steer BOTH Left and Right as you drive across the arena.',
    goalText: 'Use at least one Left Turn, one Right Turn, and travel at least 55 cm.',
    floorTip:
      'Place real Chicky and real Enid 60 cm apart on the floor and try weaving an S-curve right between them!',
    hint: 'Combine Drive Forward → Turn Left → Drive Forward → Turn Right → Drive Forward!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 185, y: 165 },
        { id: 'enid', x: 285, y: 155 },
      ],
      startX: 80,
      startY: 215,
      startAngleDeg: -25,
    },
    starterBlocks: [
      { id: 's1', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1 },
      { id: 's2', kind: 'turn', turnDir: 'right', speed: 'normal', seconds: 0.5 },
    ],
    evaluate: (s) => {
      const hasLeft = s.allFlattenedBlocks.some((b) => b.kind === 'turn' && b.turnDir === 'left');
      const hasRight = s.allFlattenedBlocks.some((b) => b.kind === 'turn' && b.turnDir === 'right');
      if (!hasLeft || !hasRight || s.distanceTravelledCm < 50) {
        return {
          passed: false,
          feedback: 'A slalom zig-zags both ways! Include both a Turn Left and a Turn Right plus Forward drives.',
        };
      }
      return {
        passed: true,
        feedback: 'Zoom! Smooth zig-zag slalom driving — here is your Pilot Badge, Ilse!',
      };
    },
  },

  // ================= WORLD 3: OCTY'S SUPER SENSES LAB =================
  {
    id: 'w3-m1',
    worldId: 3,
    order: 1,
    title: 'Gentle Boop for Lamby',
    host: 'octy',
    starsReward: 15,
    story:
      'Splashy greetings, Ilse! Your mBot’s big round "eyes" on the front are actually bat-like Ultrasonic sonar! Let’s drive forward and automatically STOP gently when Lamby is within 20 cm — no bumping!',
    goalText: 'Use "Drive Until Friend Near" so mBot stops gently in front of Lamby, then say hello with lights or sound!',
    floorTip:
      'Put real Lamby on the floor in front of mBot—even if you move Lamby closer or further away, mBot will stop right in front of her!',
    hint: 'Use the teal "Drive Until Friend Near (< 20 cm)" block from Smart Sensors, followed by a Light or Happy Chirp!',
    arenaSetup: {
      toyProps: [{ id: 'lamby', x: 295, y: 160 }],
      startX: 90,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'driveUntil',
        condition: 'obstacleNear',
        distanceThresholdCm: 20,
        speed: 'normal',
      },
    ],
    evaluate: (s) => {
      if (!s.usedSensorCondition.has('obstacleNear') || !s.stoppedNearToy) {
        return {
          passed: false,
          feedback:
            'Use "Drive Until Friend Near" and make sure Lamby is ahead of mBot so its ultrasonic eyes spot her!',
        };
      }
      if (s.ledColorsUsed.size === 0 && s.notesPlayed === 0 && s.sfxPlayed.size === 0) {
        return {
          passed: false,
          feedback: 'mBot stopped right on time! Add a friendly Light or Sound after stopping to greet Lamby.',
        };
      }
      return {
        passed: true,
        feedback: 'Gentle as a feather! Lamby says thank you for not bumping her fuzzy nose!',
      };
    },
  },
  {
    id: 'w3-m2',
    worldId: 3,
    order: 2,
    title: "Octy's Cosy Night-Light",
    host: 'octy',
    starsReward: 15,
    story:
      'On top of your mBot board hides a tiny Light Sensor! Toggle the Arena to "🌙 Night Room" (or cover real mBot’s board gently with your hand) and teach mBot: IF the room is dark, glow warm lights and play a lullaby!',
    goalText: 'Switch the room to Dark (or cover mBot’s light sensor) and use "If Room is Dark" to turn on LEDs + sound.',
    floorTip:
      'On your real mBot, cup your hand over the top white board to make shadows—watch mBot sense the darkness!',
    hint: 'Put a Light block and a Cosy Lullaby sound block INSIDE an "If Room is Dark" sensor block, and make sure the 🌙 Night toggle in the arena is switched on!',
    arenaSetup: {
      roomDark: true,
      toyProps: [
        { id: 'octy', x: 265, y: 135 },
        { id: 'lamby', x: 265, y: 205 },
      ],
      startX: 150,
      startY: 165,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'ifSensor',
        condition: 'darkRoom',
        children: [
          { id: 's2', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
        ],
      },
    ],
    evaluate: (s) => {
      if (!s.usedSensorCondition.has('darkRoom')) {
        return {
          passed: false,
          feedback: 'Use the teal "If Room is Dark" block from the Smart Sensors drawer!',
        };
      }
      if (s.ledColorsUsed.size === 0 || (s.notesPlayed === 0 && s.sfxPlayed.size === 0)) {
        return {
          passed: false,
          feedback:
            'Make sure the room is dark (🌙 Night Mode ON) and put BOTH a Light block and a Sound/Note block inside "If Room is Dark"!',
        };
      }
      return {
        passed: true,
        feedback: 'Twinkle twinkle! Octy and Lamby love their automatic night-light lantern!',
      };
    },
  },
  {
    id: 'w3-m3',
    worldId: 3,
    order: 3,
    title: 'Watchdog mBot Alert!',
    host: 'octy',
    starsReward: 15,
    story:
      'Someone is sneaking near the Clubhouse cookie jar! Drag Enid close in front of mBot (within 22 cm) and program mBot: IF a friend is near, flash Fire Red, bark, and back up!',
    goalText: 'Use "If Friend Near" to trigger a Light, a Guard Bark (or sound), and a Backward move.',
    floorTip:
      'Run this inside a Repeat 6 loop on your real mBot and sneak your hand in front of its eyes to see it jump back and bark!',
    hint: 'Drag Enid right in front of mBot’s green sensor cone in the Arena, or add a Drive Until block first, then inside "If Friend Near" put: Light + Guard Bark + Drive Backward!',
    arenaSetup: {
      toyProps: [{ id: 'enid', x: 185, y: 160 }],
      startX: 125,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'ifSensor',
        condition: 'obstacleNear',
        distanceThresholdCm: 25,
        children: [
          { id: 's2', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
        ],
      },
    ],
    evaluate: (s) => {
      if (!s.usedSensorCondition.has('obstacleNear')) {
        return {
          passed: false,
          feedback: 'Use the "If Friend Near" sensor block!',
        };
      }
      const hasSound = s.sfxPlayed.size > 0 || s.notesPlayed > 0;
      if (s.ledColorsUsed.size === 0 || !hasSound || s.distanceTravelledCm < 8) {
        return {
          passed: false,
          feedback:
            'Make sure Enid is close in front of mBot’s eyes, and inside "If Friend Near" add: Light + Bark Sound + Drive Backward!',
        };
      }
      return {
        passed: true,
        feedback: 'Woof-beep! Nobody is stealing Clubhouse biscuits on Watchdog mBot’s watch!',
      };
    },
  },

  // ================= WORLD 4: LAMBY'S SMART RESCUE RANGERS =================
  {
    id: 'w4-m1',
    worldId: 4,
    order: 1,
    title: 'Black-Tape Cliff Brake!',
    host: 'lamby',
    starsReward: 15,
    story:
      'Careful, Ilse! See the black stripe ahead? Underneath mBot’s front wheel are two tiny Line-Follower eyes that spot dark lines. Drive until mBot touches the black line, STOP immediately, and back away from the cliff!',
    goalText: 'Use "Drive Until Black Line" to brake at the black stripe, then reverse to safety!',
    floorTip:
      'Stick a strip of black electrical tape (or the figure-8 paper track that came in your mBot box!) on the floor and watch mBot brake right on the line!',
    hint: 'Use "Drive Until Black Line" → Sound Effect → Drive Backward (1s)!',
    arenaSetup: {
      showBlackTrack: 'lineEdge',
      toyProps: [{ id: 'lamby', x: 350, y: 160 }],
      startX: 110,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'driveUntil',
        condition: 'onBlackLine',
        speed: 'normal',
      },
    ],
    evaluate: (s) => {
      const hasBack = s.allFlattenedBlocks.some((b) => b.kind === 'move' && b.moveDir === 'backward');
      if (!s.usedSensorCondition.has('onBlackLine') || !s.stoppedOnBlackLine) {
        return {
          passed: false,
          feedback: 'Use "Drive Until Black Line" so mBot detects the black stripe with its floor sensors!',
        };
      }
      if (!hasBack) {
        return {
          passed: false,
          feedback: 'Phew, mBot stopped on the line! Now add a Drive Backward block to reverse to safe ground.',
        };
      }
      return {
        passed: true,
        feedback: 'Safe and sound! Lamby cheers for your super-fast emergency cliff brakes!',
      };
    },
  },
  {
    id: 'w4-m2',
    worldId: 4,
    order: 2,
    title: 'Search & Rescue Octy!',
    host: 'lamby',
    starsReward: 18,
    story:
      'Octy is stranded somewhere off to the side—mBot isn’t pointing at him yet! Turn to face Octy (or use a Repeat scan loop), drive until your ultrasonic sensor spots Octy, and play a Victory Fanfare!',
    goalText: 'Turn to scan, use a sensor block to spot Octy, and celebrate with a Victory sound!',
    floorTip:
      'Hide real Octy off to the left or right on the carpet so mBot has to turn, scan, and drive up to rescue him!',
    hint: 'Turn Right (0.6s) to aim toward Octy in the bottom-right, then "Drive Until Friend Near (< 20 cm)" → Victory Fanfare!',
    arenaSetup: {
      toyProps: [{ id: 'octy', x: 295, y: 245 }],
      startX: 105,
      startY: 115,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'turn', turnDir: 'right', speed: 'normal', seconds: 0.5 },
      {
        id: 's2',
        kind: 'driveUntil',
        condition: 'obstacleNear',
        distanceThresholdCm: 20,
        speed: 'normal',
      },
    ],
    evaluate: (s) => {
      if (!s.usedSensorCondition.has('obstacleNear') || !s.stoppedNearToy) {
        return {
          passed: false,
          feedback:
            'Adjust your Turn angle so mBot’s green sensor beam points right at Octy, then Drive Until Friend Near!',
        };
      }
      if (s.sfxPlayed.size === 0 && s.notesPlayed === 0) {
        return {
          passed: false,
          feedback: 'You found Octy! Add a Victory Fanfare or happy tune to celebrate the rescue!',
        };
      }
      return {
        passed: true,
        feedback: 'RESCUE COMPLETE! Octy waves all eight arms for Commander Ilse!',
      };
    },
  },
  {
    id: 'w4-m3',
    worldId: 4,
    order: 3,
    title: 'Midnight Ranger Patrol',
    host: 'lamby',
    starsReward: 20,
    story:
      'Our biggest rescue test! In the dark night room, switch on headlights if it’s dark, patrol twice to the black border, turn around each time, and chirp "All Clear!"',
    goalText: 'Use a Repeat loop + at least one Smart Sensor block (Dark Room or Black Line) + Lights + Turn!',
    floorTip:
      'Turn off the bedroom overhead light so mBot’s glowing LEDs light up the real floor track like tiny car headlights!',
    hint: 'Start with "If Room is Dark → Light Snow White", then Repeat 2 times: Drive Until Black Line → Drive Backward (0.5s) → Turn Right (1s) → Happy Chirp!',
    arenaSetup: {
      roomDark: true,
      showBlackTrack: 'ovalTrack',
      toyProps: [
        { id: 'lamby', x: 200, y: 160 },
        { id: 'chicky', x: 60, y: 60 },
      ],
      startX: 140,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'ifSensor',
        condition: 'darkRoom',
        children: [
          { id: 's2', kind: 'led', ledSide: 'both', colorHex: '#f8fafc', colorName: 'Snow White' },
        ],
      },
      {
        id: 's3',
        kind: 'repeat',
        repeatCount: 2,
        children: [
          { id: 's4', kind: 'driveUntil', condition: 'onBlackLine', speed: 'normal' },
          { id: 's5', kind: 'move', moveDir: 'backward', speed: 'normal', seconds: 0.5 },
        ],
      },
    ],
    evaluate: (s) => {
      if (s.maxRepeatCount < 2 || s.usedSensorCondition.size === 0) {
        return {
          passed: false,
          feedback: 'Combine a Repeat loop with at least one Smart Sensor block!',
        };
      }
      if (s.ledColorsUsed.size === 0 || s.totalTurnDegrees < 45) {
        return {
          passed: false,
          feedback: 'Don’t forget headlights (Light block) and a Turn block inside your patrol loop!',
        };
      }
      return {
        passed: true,
        feedback: 'Official Rescue Ranger Captain Ilse! That was real autonomous robotics!',
      };
    },
  },

  // ================= WORLD 5: ALL-FRIENDS INVENTOR SHOWCASE =================
  {
    id: 'w5-m1',
    worldId: 5,
    order: 1,
    title: 'Magic Force-Hand Trick',
    host: 'octy',
    starsReward: 20,
    story:
      'Want to amaze Mum and Dad? Put an "If Friend Near" check inside a Repeat 6 loop! Whenever you hold your hand close to mBot’s eyes, mBot backs away glowing purple like you have Jedi Force powers!',
    goalText: 'Put an "If Friend Near" block INSIDE a Repeat (4+ times) loop with Lights & Motion!',
    floorTip:
      'Connect real mBot via Bluetooth, click Run on Real mBot, and wave your palm 15 cm in front of its ultrasonic eyes—it moves without you touching it!',
    hint: 'Repeat 6 times → inside put "If Friend Near (< 22 cm)" → inside that put Light (Royal Purple) + Robot Boop + Drive Backward (0.5s), plus a Wait 0.5s!',
    arenaSetup: {
      toyProps: [{ id: 'octy', x: 185, y: 160 }],
      startX: 125,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'repeat',
        repeatCount: 5,
        children: [
          {
            id: 's2',
            kind: 'ifSensor',
            condition: 'obstacleNear',
            distanceThresholdCm: 25,
            children: [
              { id: 's3', kind: 'led', ledSide: 'both', colorHex: '#7c68d8', colorName: 'Royal Purple' },
              { id: 's4', kind: 'move', moveDir: 'backward', speed: 'normal', seconds: 0.5 },
            ],
          },
          { id: 's5', kind: 'wait', seconds: 0.5 },
        ],
      },
    ],
    evaluate: (s) => {
      if (s.maxRepeatCount < 4 || !s.usedSensorCondition.has('obstacleNear')) {
        return {
          passed: false,
          feedback: 'Put an "If Friend Near" block inside a Repeat (4 or more) loop!',
        };
      }
      if (s.distanceTravelledCm < 5 || s.ledColorsUsed.size === 0) {
        return {
          passed: false,
          feedback:
            'Keep Octy close in front of mBot (or wave your hand in front of real mBot) so the magic Force push triggers!',
        };
      }
      return {
        passed: true,
        feedback: 'WHOAAA! Pure robotics magic, Ilse! Show everyone your hands-free Force push!',
      };
    },
  },
  {
    id: 'w5-m2',
    worldId: 5,
    order: 2,
    title: 'Four-Friends Rainbow Parade',
    host: 'chicky',
    starsReward: 20,
    story:
      'Chicky, Enid, Octy, and Lamby are standing in all four corners! Drive a celebration parade around the arena using at least 3 different LED colours and 3 musical sounds!',
    goalText: 'Show off 3+ different LED colours, 3+ notes/sounds, and travel at least 75 cm around the friends!',
    floorTip:
      'Place all four plushies at the corners of a rug and let mBot parade past every single buddy!',
    hint: 'Mix colourful Light blocks, Drive Forward + Turn blocks (or a Repeat loop!), and your favourite Notes!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 70, y: 65 },
        { id: 'enid', x: 330, y: 65 },
        { id: 'octy', x: 330, y: 255 },
        { id: 'lamby', x: 70, y: 255 },
      ],
      startX: 120,
      startY: 110,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'both', colorHex: '#f46b87', colorName: 'Rose Pink' },
      { id: 's2', kind: 'note', noteName: 'C4', beats: 0.5 },
      { id: 's3', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
    ],
    evaluate: (s) => {
      if (s.ledColorsUsed.size < 3) {
        return {
          passed: false,
          feedback: `Use at least 3 different Light colours in your parade (you used ${s.ledColorsUsed.size})!`,
        };
      }
      if (s.notesPlayed + s.sfxPlayed.size < 3) {
        return {
          passed: false,
          feedback: 'Add at least 3 Musical Notes or Sound Effects so the parade has music!',
        };
      }
      if (s.distanceTravelledCm < 70) {
        return {
          passed: false,
          feedback: 'Drive a little further around the arena so all 4 friends get to wave!',
        };
      }
      return {
        passed: true,
        feedback: 'Hip-hip-hooray! Chicky, Enid, Octy, and Lamby loved the Rainbow Parade!',
      };
    },
  },
  {
    id: 'w5-m3',
    worldId: 5,
    order: 3,
    title: "Ilse's Grand Robot Invention",
    host: 'enid',
    starsReward: 25,
    story:
      'You’ve mastered Sequencing, Loops, Ultrasonic Sonar, Light Sensors, and Line Detectors! Build your ultimate signature show using a Loop, a Sensor, Lights, Sound, and Motion — and don’t forget to press "Save Invention" to keep it forever!',
    goalText: 'Combine a Repeat Loop + any Smart Sensor + Lights + Sound + Motion in one grand invention!',
    floorTip:
      'Invite your family to the living room, announce your show with the Read-Aloud button, and press Run on Real mBot!',
    hint: 'Include at least 1 Repeat block, 1 Smart Sensor block, 1 Light block, 1 Sound/Note block, and 1 Drive/Turn block!',
    arenaSetup: {
      showBlackTrack: 'ovalTrack',
      toyProps: [
        { id: 'chicky', x: 85, y: 70 },
        { id: 'enid', x: 315, y: 70 },
        { id: 'octy', x: 315, y: 250 },
        { id: 'lamby', x: 85, y: 250 },
      ],
      startX: 200,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [],
    evaluate: (s) => {
      const okLoop = s.maxRepeatCount >= 2;
      const okSensor = s.usedSensorCondition.size >= 1;
      const okLight = s.ledColorsUsed.size >= 1;
      const okSound = s.notesPlayed + s.sfxPlayed.size >= 1;
      const okMove = s.distanceTravelledCm > 10 || s.totalTurnDegrees > 45;
      if (!okLoop || !okSensor || !okLight || !okSound || !okMove) {
        return {
          passed: false,
          feedback:
            'For the Grand Trophy, combine all 5 robotics superpowers: Repeat Loop + Smart Sensor + Light + Sound + Motion!',
        };
      }
      return {
        passed: true,
        feedback:
          '👑 GRAND ROBOTICS INVENTOR ILSE! All four Clubhouse buddies bow to their Master Robot Engineer!',
      };
    },
  },
];

export const STICKER_BADGES: StickerBadge[] = [
  {
    id: 'first-quest',
    name: 'First Spark!',
    icon: '✨',
    friend: 'chicky',
    description: 'Complete your very first mBot mission',
    quote: 'Chicky peeps: Your robotics adventure has begun, Ilse! ✨',
    unlockCheck: (p) => p.completedMissionIds.length >= 1,
  },
  {
    id: 'dj-disco',
    name: 'Disco DJ Master',
    icon: '🎵',
    friend: 'chicky',
    description: "Finish all 4 missions in Chicky's Light & Music Disco",
    quote: 'Chicky dances: Best lights and buzzer tunes in the land! 🎵',
    unlockCheck: (p) =>
      ['w1-m1', 'w1-m2', 'w1-m3', 'w1-m4'].every((id) => p.completedMissionIds.includes(id)),
  },
  {
    id: 'pilot-ace',
    name: 'Precision Pilot Ace',
    icon: '🏁',
    friend: 'enid',
    description: "Finish all 3 missions in Enid's Precision Pilot Track",
    quote: 'Enid purrs: Crisp 90-degree corners and super slaloms! 🏁',
    unlockCheck: (p) =>
      ['w2-m1', 'w2-m2', 'w2-m3'].every((id) => p.completedMissionIds.includes(id)),
  },
  {
    id: 'sonar-detective',
    name: 'Super Senses Scientist',
    icon: '👀',
    friend: 'octy',
    description: "Finish all 3 missions in Octy's Super Senses Lab",
    quote: 'Octy twirls: Ultrasonic bat-eyes and night sensors mastered! 👀',
    unlockCheck: (p) =>
      ['w3-m1', 'w3-m2', 'w3-m3'].every((id) => p.completedMissionIds.includes(id)),
  },
  {
    id: 'rescue-captain',
    name: 'Rescue Ranger Captain',
    icon: '🛟',
    friend: 'lamby',
    description: "Finish all 3 missions in Lamby's Smart Rescue Rangers",
    quote: 'Lamby hops: Every single plushie rescued safely! 🛟',
    unlockCheck: (p) =>
      ['w4-m1', 'w4-m2', 'w4-m3'].every((id) => p.completedMissionIds.includes(id)),
  },
  {
    id: 'inventor-saver',
    name: 'Blueprint Inventor',
    icon: '🛠️',
    friend: 'enid',
    description: 'Save at least 1 custom program in My Saved Inventions',
    quote: 'Enid sketches a gold star on your very own robot blueprint! 🛠️',
    unlockCheck: (p) => p.savedInventions.length >= 1,
  },
  {
    id: 'pet-bestie',
    name: 'Robot Pet Bestie',
    icon: '🐾',
    friend: 'lamby',
    description: 'Play with Robot Pet Mode until happiness reaches 100%',
    quote: 'Lamby cuddles: Your mBot pet loves being tickled and sung to! 🐾',
    unlockCheck: (p) => p.petHappiness >= 100,
  },
  {
    id: 'real-hardware',
    name: 'Real Robot Commander',
    icon: '🤖',
    friend: 'octy',
    description: 'Connect your real Makeblock mBot via Bluetooth or USB cable',
    quote: 'Octy cheers: Real motors, real sensors, real Clubhouse robot! 🤖',
    unlockCheck: (p) => p.realBotConnectedEver,
  },
  {
    id: 'stars-100',
    name: '100-Star Engineer',
    icon: '🌟',
    friend: 'chicky',
    description: 'Collect 100 robotics stars',
    quote: '100 sparkling stars lighting up Ilse’s Robotics Clubhouse! 🌟',
    unlockCheck: (p) => p.stars >= 100,
  },
  {
    id: 'grand-champion',
    name: 'Grand Robotics Legend',
    icon: '👑',
    friend: 'octy',
    description: 'Complete all 16 Clubhouse Robotics Missions',
    quote: 'All four friends cheer: Hail Commander Ilse, Grand Robotics Legend! 👑',
    unlockCheck: (p) => p.completedMissionIds.length >= MISSIONS.length,
  },
];

export const BOT_HATS = [
  { id: '', label: 'No Hat', starsNeeded: 0 },
  { id: '🎀', label: 'Pink Bow', starsNeeded: 0 },
  { id: '👑', label: 'Gold Crown', starsNeeded: 25 },
  { id: '🎩', label: 'Magician Hat', starsNeeded: 50 },
  { id: '🚀', label: 'Space Helmet', starsNeeded: 80 },
  { id: '🦄', label: 'Unicorn Horn', starsNeeded: 120 },
  { id: '🎧', label: 'DJ Headphones', starsNeeded: 160 },
];
