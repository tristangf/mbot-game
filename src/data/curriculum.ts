import { NOTE_FREQUENCIES } from '../lib/soundAndSpeech';
import type {
  BlockItem,
  FloorGameCard,
  Mission,
  MissionStepCheck,
  StickerBadge,
  ToyFriend,
  ToyFriendId,
  WorldDef,
} from '../types';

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
    cheer: 'Chirp-hooray, Ilse! That melody and sequence sparkled!',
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
    role: 'Music & Senses Scientist',
    color: '#7c68d8',
    softBg: '#f3f0ff',
    gif: './toys/octy.gif',
    pose: './toys/poses/octy-pose-1.png',
    celebration: './toys/celebrations/octy-correct.svg',
    cheer: 'Eight tentacles up! Your robot music and sensors are super smart!',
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
    cheer: 'Baa-rilliant work, Ilse! Everyone is safe, cosy, and singing!',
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
    title: "Chicky's Light & Disco Studio",
    subtitle: 'Mix glowing Left & Right LEDs, traffic lights, sirens & dance spins',
    icon: '🌈',
    host: 'chicky',
    badgeColor: '#ffd36e',
    conceptTag: 'Sequencing & Timing',
  },
  {
    id: 2,
    title: "Octy & Chicky's Robot Music Band",
    subtitle: 'Play real songs on mBot’s buzzer, use musical loops & march on beat!',
    icon: '🎹',
    host: 'octy',
    badgeColor: '#f9a8d4',
    conceptTag: 'Melodies, Rhythm & Musical Loops',
  },
  {
    id: 3,
    title: "Enid's Precision Pilot Track",
    subtitle: 'Master squares, triangles, reversing beepers & toy slaloms',
    icon: '🏁',
    host: 'enid',
    badgeColor: '#ffb3c4',
    conceptTag: 'Loops & Spatial Maths',
  },
  {
    id: 4,
    title: "Octy's Super Senses Lab",
    subtitle: 'Ultrasonic eyes, magic hands-free Theremin music & night-light sensors',
    icon: '👀',
    host: 'octy',
    badgeColor: '#d4c9ff',
    conceptTag: 'Sensors & If Decisions',
  },
  {
    id: 5,
    title: "Lamby's Smart Rescue Rangers",
    subtitle: 'Brake on black tape lava, run siren ambulances & rescue plushies',
    icon: '🛟',
    host: 'lamby',
    badgeColor: '#a9dfc5',
    conceptTag: 'Autonomous Robotics',
  },
  {
    id: 6,
    title: 'All-Friends Grand Concert Stage',
    subtitle: 'Force-hand magic, musical chairs party game & grand robot concerts',
    icon: '🌟',
    host: 'chicky',
    badgeColor: '#fde68a',
    conceptTag: 'Creative Mastery',
  },
  {
    id: 7,
    title: 'Light & Sound Add-On Lab',
    subtitle: 'Clap-on desk lamps, cheeky scorpions, torch-chasers & noise guardians!',
    icon: '💡',
    host: 'chicky',
    badgeColor: '#c4b5fd',
    conceptTag: 'Light & Sound Add-On Pack',
  },
  {
    id: 8,
    title: 'Voice & Word AI Command Lab',
    subtitle: 'Teach mBot to wake up, run traffic lights, dance & unlock vaults from spoken words!',
    icon: '🎙️',
    host: 'octy',
    badgeColor: '#fda4af',
    conceptTag: 'Voice AI & Multi-Step Events',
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

function sheetNotes(keys: string[]): Array<{ note: string; label: string; color: string }> {
  return keys.map((k) => ({
    note: k,
    label: NOTE_FREQUENCIES[k]?.shortLabel || k,
    color: NOTE_FREQUENCIES[k]?.color || '#f46b87',
  }));
}

function checkExactMelodyStart(
  played: string[],
  target: string[]
): { ok: boolean; mismatchIndex: number } {
  if (played.length < target.length) {
    return { ok: false, mismatchIndex: played.length };
  }
  // Check sliding window so extra intro/outro notes still pass!
  for (let offset = 0; offset <= played.length - target.length; offset++) {
    let allMatch = true;
    for (let i = 0; i < target.length; i++) {
      if (played[offset + i] !== target[i]) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return { ok: true, mismatchIndex: -1 };
  }
  // Find first mismatch from position 0 for helpful hint
  for (let i = 0; i < target.length; i++) {
    if (played[i] !== target[i]) {
      return { ok: false, mismatchIndex: i };
    }
  }
  return { ok: false, mismatchIndex: 0 };
}

export const MISSIONS: Mission[] = [
  // =========================================================================
  // WORLD 1: CHICKY'S LIGHT & DISCO STUDIO (5 Missions)
  // =========================================================================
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
          feedback: 'Lovely lights! Now add a Note, Song, or Sound Effect block at the end for Chicky.',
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
    id: 'w1-m5',
    worldId: 1,
    order: 3,
    title: 'Grand Prix Traffic-Light Start!',
    host: 'enid',
    starsReward: 12,
    isMusicQuest: true,
    sheetMusicGuide: sheetNotes(['C4', 'C4', 'C5']),
    story:
      'Ready, Steady, GO! Like a real Mario Kart race countdown, flash Fire Red + Low Do, Wait, Sunny Gold + Low Do, Wait, Emerald Green + High Do!, and zoom forward!',
    goalText: 'Flash 3 colours (Red, Gold, Green), play 3 countdown notes, and Drive Forward!',
    floorTip:
      'Line up Enid beside mBot at a starting line on the carpet and race when the Green light + High Do beeps!',
    hint: 'Red Light → Note Do (C4) → Gold Light → Note Do (C4) → Emerald Light → High Do (C5) → Drive Forward!',
    arenaSetup: {
      toyProps: [{ id: 'enid', x: 110, y: 225 }],
      startX: 110,
      startY: 150,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
      { id: 's2', kind: 'note', noteName: 'C4', beats: 0.5 },
      { id: 's3', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
      { id: 's4', kind: 'note', noteName: 'C4', beats: 0.5 },
    ],
    evaluate: (s) => {
      if (s.ledColorsUsed.size < 3) {
        return {
          passed: false,
          feedback: 'Add the 3rd traffic-light colour (Emerald Green) before zooming off!',
        };
      }
      if (s.notesPlayed < 3) {
        return {
          passed: false,
          feedback: 'Play 3 countdown beep notes (try High Do for GO!) before driving!',
        };
      }
      if (s.distanceTravelledCm < 15) {
        return {
          passed: false,
          feedback: 'Awesome traffic-light countdown! Now add a Drive Forward block to launch off the start line!',
        };
      }
      return {
        passed: true,
        feedback: 'BEEP… BEEP… BEEEEEP — GO! What a thrilling race start, Ilse!',
      };
    },
  },
  {
    id: 'w1-m3',
    worldId: 1,
    order: 4,
    title: "Chicky's First 4-Note Song",
    host: 'chicky',
    starsReward: 12,
    isMusicQuest: true,
    story:
      'Octy loves ukulele tunes and I love buzzer songs! Before we join the Robot Music Band in World 2, compose your very own warm-up tune with at least 4 Musical Note blocks!',
    goalText: 'Play at least 4 Musical Note blocks to compose an original tune.',
    floorTip:
      'Tap different colourful notes (Do, Re, Mi, Sol, High Do!) to invent Ilse’s official Clubhouse warm-up jingle!',
    hint: 'Add 4 "Musical Note" blocks from the Pink Sounds drawer and tap any rainbow note pills you like!',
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
      if (s.notesSequence.length < 4) {
        return {
          passed: false,
          feedback: `You played ${s.notesSequence.length} note${s.notesSequence.length === 1 ? '' : 's'} — add ${4 - s.notesSequence.length} more Musical Note blocks!`,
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
    order: 5,
    title: 'The Grand Disco Spin',
    host: 'chicky',
    starsReward: 15,
    isMusicQuest: true,
    story:
      'Time for the finale of World 1! All four friends want a Robot Dance Party: light up, drive forward or backward, do a Spin dance, and play a Jukebox Song or notes!',
    goalText: 'Combine Lights + Drive + Turn/Spin + Music/Sound in one routine!',
    floorTip:
      'Clear a little space on the floor, put Chicky, Enid, Octy, and Lamby in a circle around mBot, and run your dance on the real robot!',
    hint: 'Include at least one Light block, one Drive block, one Turn/Spin block, and a Jukebox Song or Note block.',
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
      const hasSound = s.notesPlayed >= 1 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1;
      if (!hasLight || !hasMove || !hasTurn || !hasSound) {
        return {
          passed: false,
          feedback:
            'To make a full Disco Dance, include all 4 ingredients: a Light, a Forward/Back Drive, a Turn/Spin, and Music!',
        };
      }
      return {
        passed: true,
        feedback: 'WHAT A SHOW! All four Clubhouse friends give Ilse 10 out of 10!',
      };
    },
  },

  // =========================================================================
  // WORLD 2: OCTY & CHICKY'S ROBOT MUSIC BAND (5 Dedicated Music Missions!)
  // =========================================================================
  {
    id: 'music-m1',
    worldId: 2,
    order: 1,
    title: "Lamby's Little Lamb Song!",
    host: 'lamby',
    starsReward: 15,
    isMusicQuest: true,
    sheetMusicGuide: sheetNotes(['E4', 'D4', 'C4', 'D4', 'E4', 'E4', 'E4']),
    story:
      'Baa-hello, Ilse! Did you know my favourite nursery rhyme only uses THREE notes (Mi, Re, and Do)? Follow the 7 colourful music pills below to play "Mary Had a Little Lamb" on mBot’s buzzer!',
    goalText: 'Build the 7-note melody: Mi → Re → Do → Re → Mi → Mi → Mi!',
    floorTip:
      'Hold real Lamby up to dance on two legs while your real mBot plays her special theme song!',
    hint: 'We started the first 3 notes (Mi, Re, Do) for you! Add 4 more Musical Note blocks: Re, Mi, Mi, Mi (make the last Mi "Long" for extra flair!).',
    arenaSetup: {
      toyProps: [{ id: 'lamby', x: 260, y: 160 }],
      startX: 145,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'both', colorHex: '#2dd4bf', colorName: 'Mint Green' },
      { id: 's2', kind: 'note', noteName: 'E4', beats: 0.5 },
      { id: 's3', kind: 'note', noteName: 'D4', beats: 0.5 },
      { id: 's4', kind: 'note', noteName: 'C4', beats: 0.5 },
    ],
    evaluate: (s) => {
      const target = ['E4', 'D4', 'C4', 'D4', 'E4', 'E4', 'E4'];
      const check = checkExactMelodyStart(s.notesSequence, target);
      if (!check.ok) {
        const idx = check.mismatchIndex;
        const wanted = NOTE_FREQUENCIES[target[idx]]?.label || target[idx];
        return {
          passed: false,
          feedback:
            s.notesSequence.length < target.length
              ? `You have ${s.notesSequence.length} of 7 notes so far — next up is Note #${idx + 1}: ${wanted}!`
              : `Close! Check Note #${idx + 1} — try ${wanted} to match Lamby's tune!`,
        };
      }
      return {
        passed: true,
        feedback: '🎵 Mary had a little Lamby! Every single note was pitch-perfect, Ilse!',
      };
    },
  },
  {
    id: 'music-m2',
    worldId: 2,
    order: 2,
    title: 'Twinkle Twinkle Starlight',
    host: 'octy',
    starsReward: 15,
    isMusicQuest: true,
    sheetMusicGuide: sheetNotes(['C4', 'C4', 'G4', 'G4', 'A4', 'A4', 'G4']),
    story:
      'Look up at the night sky through our Clubhouse telescope! Switch on glowing lights and play the 7 notes of "Twinkle, Twinkle, Little Star": Do, Do, Sol, Sol, La, La, Sol!',
    goalText: 'Glow a starry Light colour and play: Do → Do → Sol → Sol → La → La → Sol!',
    floorTip:
      'Switch off the room light so mBot’s golden LED twinkles on the ceiling like a real star while playing!',
    hint: 'We gave you Do, Do, Sol, Sol — add La (A4), La (A4), and a Long Sol (G4) at the end, plus a Light block!',
    arenaSetup: {
      roomDark: true,
      toyProps: [
        { id: 'octy', x: 265, y: 120 },
        { id: 'lamby', x: 265, y: 205 },
      ],
      startX: 145,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
      { id: 's2', kind: 'note', noteName: 'C4', beats: 0.5 },
      { id: 's3', kind: 'note', noteName: 'C4', beats: 0.5 },
      { id: 's4', kind: 'note', noteName: 'G4', beats: 0.5 },
      { id: 's5', kind: 'note', noteName: 'G4', beats: 0.5 },
    ],
    evaluate: (s) => {
      const target = ['C4', 'C4', 'G4', 'G4', 'A4', 'A4', 'G4'];
      const check = checkExactMelodyStart(s.notesSequence, target);
      if (!check.ok) {
        const idx = check.mismatchIndex;
        const wanted = NOTE_FREQUENCIES[target[idx]]?.label || target[idx];
        return {
          passed: false,
          feedback:
            s.notesSequence.length < target.length
              ? `Keep going! Add Note #${idx + 1}: ${wanted}!`
              : `Check Note #${idx + 1} — change it to ${wanted} for Twinkle Twinkle!`,
        };
      }
      if (s.ledColorsUsed.size === 0) {
        return {
          passed: false,
          feedback: 'Beautiful melody! Add a Light block so your star twinkles too!',
        };
      }
      return {
        passed: true,
        feedback: '⭐ Twinkle, twinkle, little mBot! Octy’s telescope spotted a superstar!',
      };
    },
  },
  {
    id: 'music-m3',
    worldId: 2,
    order: 3,
    title: 'Musical Loops: Brother Chicky!',
    host: 'chicky',
    starsReward: 15,
    isMusicQuest: true,
    sheetMusicGuide: sheetNotes(['C4', 'D4', 'E4', 'C4', 'C4', 'D4', 'E4', 'C4']),
    story:
      'Musicians use LOOPS too — they call them "repeat bars"! In "Are You Sleeping, Brother Chicky?" (Frère Jacques), the bar Do → Re → Mi → Do plays TWICE in a row. Use an orange Repeat 2 loop so 4 Note blocks play all 8 notes!',
    goalText: 'Put Do → Re → Mi → Do INSIDE a Repeat (2 times) loop!',
    floorTip:
      'Sing along with mBot: "Are you sleep-ing, Are you sleep-ing, Bro-ther Chick-y!"',
    hint: 'Tap "+ Add blocks inside here" on the Repeat 2 block and add Do (C4), Re (D4), Mi (E4), Do (C4) inside it!',
    arenaSetup: {
      toyProps: [{ id: 'chicky', x: 255, y: 160 }],
      startX: 145,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'repeat',
        repeatCount: 2,
        children: [
          { id: 's2', kind: 'note', noteName: 'C4', beats: 0.5 },
          { id: 's3', kind: 'note', noteName: 'D4', beats: 0.5 },
        ],
      },
    ],
    evaluate: (s) => {
      if (s.maxRepeatCount < 2) {
        return {
          passed: false,
          feedback: 'Use an orange Repeat 2 loop so you don’t have to write the bar twice!',
        };
      }
      const target = ['C4', 'D4', 'E4', 'C4', 'C4', 'D4', 'E4', 'C4'];
      const check = checkExactMelodyStart(s.notesSequence, target);
      if (!check.ok) {
        return {
          passed: false,
          feedback:
            'Inside your Repeat 2 loop, place the 4 notes in order: Do (C4) → Re (D4) → Mi (E4) → Do (C4)!',
        };
      }
      return {
        passed: true,
        feedback: '🎶 Ding-dang-dong! You just coded a real musical repeat bar like a pro composer!',
      };
    },
  },
  {
    id: 'music-m4',
    worldId: 2,
    order: 4,
    title: 'The Ice-Cream Van Delivery!',
    host: 'enid',
    starsReward: 15,
    isMusicQuest: true,
    story:
      'Ting-a-ling! Turn mBot into a rolling Ice-Cream Van for Enid and Lamby! Play the "🍦 Ice-Cream Van Jingle" (or any Jukebox Song!), drive up to your hungry customers, and flash sweet ice-cream colours!',
    goalText: 'Use a Jukebox Song block (or 5+ Notes), Drive Forward to Enid & Lamby, and glow at least 2 colours!',
    floorTip:
      'Put a tiny paper cone or sticker on top of mBot and deliver pretend strawberry & mint ice creams across the floor!',
    hint: 'Open the Pink Sounds drawer and tap "🎶 Jukebox Song" (pick Ice-Cream Van Jingle!), plus Drive Forward and 2 Light colours!',
    arenaSetup: {
      toyProps: [
        { id: 'enid', x: 290, y: 120 },
        { id: 'lamby', x: 290, y: 205 },
      ],
      startX: 95,
      startY: 162,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'left', colorHex: '#f46b87', colorName: 'Rose Pink' },
      { id: 's2', kind: 'led', ledSide: 'right', colorHex: '#2dd4bf', colorName: 'Mint Green' },
      { id: 's3', kind: 'song', song: 'iceCreamVan' },
    ],
    evaluate: (s) => {
      if (s.songsPlayed.size === 0 && s.notesPlayed < 5) {
        return {
          passed: false,
          feedback: 'Play the Ice-Cream Van Jingle from "🎶 Jukebox Song" (or at least 5 notes)!',
        };
      }
      if (s.distanceTravelledCm < 20) {
        return {
          passed: false,
          feedback: 'Yummy jingle! Now add a Drive Forward block so the Ice-Cream Van rolls up to Enid and Lamby!',
        };
      }
      return {
        passed: true,
        feedback: '🍦 Strawberry for Enid and Mint Choc-Chip for Lamby! Best ice-cream robot ever!',
      };
    },
  },
  {
    id: 'music-m5',
    worldId: 2,
    order: 5,
    title: 'Ode to Joy Marching Band!',
    host: 'octy',
    starsReward: 18,
    isMusicQuest: true,
    sheetMusicGuide: sheetNotes(['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4']),
    story:
      'For our Band Finale, conduct Beethoven’s famous "Ode to Joy" (or use the Ode to Joy Jukebox block!) AND make mBot march & turn on the stage for all four buddies!',
    goalText: 'Play Ode to Joy (either 8 Notes: Mi-Mi-Fa-Sol-Sol-Fa-Mi-Re OR the Ode to Joy Song block) + Drive + Turn!',
    floorTip:
      'Clap along on the carpet while mBot marches and plays Beethoven for the whole family!',
    hint: 'Either build Mi-Mi-Fa-Sol-Sol-Fa-Mi-Re with Note blocks OR add the "🎻 Ode to Joy Anthem" Jukebox Song block, then add Drive + Turn!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 85, y: 75 },
        { id: 'enid', x: 315, y: 75 },
        { id: 'octy', x: 315, y: 245 },
        { id: 'lamby', x: 85, y: 245 },
      ],
      startX: 145,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'note', noteName: 'E4', beats: 0.5 },
      { id: 's2', kind: 'note', noteName: 'E4', beats: 0.5 },
      { id: 's3', kind: 'note', noteName: 'F4', beats: 0.5 },
      { id: 's4', kind: 'note', noteName: 'G4', beats: 0.5 },
    ],
    evaluate: (s) => {
      const target = ['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4'];
      const builtNotes = checkExactMelodyStart(s.notesSequence, target).ok;
      const usedJukebox = s.songsPlayed.has('odeToJoy');
      if (!builtNotes && !usedJukebox) {
        return {
          passed: false,
          feedback:
            'Finish the 8 Ode to Joy notes (Mi, Mi, Fa, Sol, Sol, Fa, Mi, Re) — or drop in the Ode to Joy Jukebox block!',
        };
      }
      if (s.distanceTravelledCm < 12 || s.totalTurnDegrees < 40) {
        return {
          passed: false,
          feedback: 'Magnificent music! Now add a Drive block and a Turn/Spin block so the Marching Band parades!',
        };
      }
      return {
        passed: true,
        feedback: '🎻 STANDING OVATION! Maestro Ilse has graduated from Robot Music Conservatory!',
      };
    },
  },

  // =========================================================================
  // WORLD 3: ENID'S PRECISION PILOT TRACK (5 Missions)
  // =========================================================================
  {
    id: 'w2-m1',
    worldId: 3,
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
      const hasSound = s.notesPlayed > 0 || s.sfxPlayed.size > 0 || s.songsPlayed.size > 0;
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
    worldId: 3,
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
    id: 'w2-m4',
    worldId: 3,
    order: 3,
    title: 'Musical Triangle Bell-Ringer',
    host: 'enid',
    starsReward: 15,
    isMusicQuest: true,
    story:
      'A triangle has 3 equal sides and sharper turns than a square! Use a Repeat 3 loop where mBot drives forward, rings a Musical Note bell at each corner, and makes a bigger 1.5s turn!',
    goalText: 'Use a Repeat (3 times) loop with Drive Forward + Turn (1.5s) + a Musical Note at all 3 corners!',
    floorTip:
      'Place Chicky, Enid, and Lamby at the 3 points of a giant triangle on the carpet so mBot rings a bell in front of each friend!',
    hint: 'Set Repeat to 3 times, and inside put: Drive Forward (1.5s) → Play Note → Turn Right (1.5s)!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 200, y: 70 },
        { id: 'enid', x: 300, y: 235 },
        { id: 'lamby', x: 100, y: 235 },
      ],
      startX: 135,
      startY: 195,
      startAngleDeg: -55,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'repeat',
        repeatCount: 3,
        children: [
          { id: 's2', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
        ],
      },
    ],
    evaluate: (s) => {
      if (s.maxRepeatCount !== 3) {
        return {
          passed: false,
          feedback: 'A triangle has 3 sides — set your orange Repeat loop to "3 times"!',
        };
      }
      if (s.distanceTravelledCm < 50 || s.totalTurnDegrees < 240) {
        return {
          passed: false,
          feedback: 'Put both Drive Forward and a 1.5s Turn inside your Repeat 3 loop!',
        };
      }
      if (s.notesPlayed < 3) {
        return {
          passed: false,
          feedback: 'Put a Musical Note inside the Repeat 3 loop so mBot rings a bell at all 3 triangle corners!',
        };
      }
      return {
        passed: true,
        feedback: 'Ding! Ding! Ding! Three sides, three corners, and three musical chimes!',
      };
    },
  },
  {
    id: 'w2-m3',
    worldId: 3,
    order: 4,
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
  {
    id: 'w2-m5',
    worldId: 3,
    order: 5,
    title: 'Beep-Beep Reverse Delivery Lorry!',
    host: 'enid',
    starsReward: 15,
    isMusicQuest: true,
    story:
      'Real delivery lorries go "BEEP… BEEP… BEEP!" while reversing into a parking bay between Chicky and Lamby! Drive forward past the bay, turn, and use a Repeat 3 loop that plays High Ti (B4) and reverses step-by-step!',
    goalText: 'Use a Repeat (3+ times) loop with a Note/Horn beep AND Drive Backward!',
    floorTip:
      'Make a little parking bay out of two books or Chicky & Lamby on the floor and reverse-park mBot neatly inside with real lorry beeps!',
    hint: 'Drive Forward (1.5s) → Turn Left (1s) → Repeat 3 times: [ Play Note Ti (B4) + Drive Backward (0.5s) ]!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 245, y: 70 },
        { id: 'lamby', x: 335, y: 70 },
      ],
      startX: 110,
      startY: 185,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
      { id: 's2', kind: 'turn', turnDir: 'left', speed: 'normal', seconds: 1 },
      {
        id: 's3',
        kind: 'repeat',
        repeatCount: 3,
        children: [
          { id: 's4', kind: 'note', noteName: 'B4', beats: 0.25 },
        ],
      },
    ],
    evaluate: (s) => {
      const hasBack = s.allFlattenedBlocks.some((b) => b.kind === 'move' && b.moveDir === 'backward');
      if (s.maxRepeatCount < 3 || !hasBack) {
        return {
          passed: false,
          feedback: 'Put a Drive Backward (0.5s) block inside your Repeat 3 loop!',
        };
      }
      if (s.notesPlayed < 3 && !s.sfxPlayed.has('beepHorn')) {
        return {
          passed: false,
          feedback: 'Keep a Note (or Beep-Beep Horn) inside the Repeat loop so your lorry beeps as it backs up!',
        };
      }
      return {
        passed: true,
        feedback: 'BEEP… BEEP… BEEP — Parked right between Chicky and Lamby without a scratch!',
      };
    },
  },

  // =========================================================================
  // WORLD 4: OCTY'S SUPER SENSES LAB (5 Missions)
  // =========================================================================
  {
    id: 'w3-m1',
    worldId: 4,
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
      if (
        s.ledColorsUsed.size === 0 &&
        s.notesPlayed === 0 &&
        s.sfxPlayed.size === 0 &&
        s.songsPlayed.size === 0
      ) {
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
    worldId: 4,
    order: 2,
    title: "Octy's Cosy Night-Light Lullaby",
    host: 'octy',
    starsReward: 15,
    isMusicQuest: true,
    story:
      'On top of your mBot board hides a tiny Light Sensor! Toggle the Arena to "🌙 Night" (or cover real mBot’s board gently with your hand) and teach mBot: IF the room is dark, glow warm lights and play a lullaby or Twinkle Star!',
    goalText: 'Switch the room to Dark and use "If Room is Dark" to turn on LEDs + play lullaby music.',
    floorTip:
      'On your real mBot, cup your hand over the top white board to make shadows—watch mBot start singing a bedtime lullaby!',
    hint: 'Put a Light block and a Lullaby / Twinkle Song block INSIDE an "If Room is Dark" sensor block, with 🌙 Night ON!',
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
      if (
        s.ledColorsUsed.size === 0 ||
        (s.notesPlayed === 0 && s.sfxPlayed.size === 0 && s.songsPlayed.size === 0)
      ) {
        return {
          passed: false,
          feedback:
            'Make sure 🌙 Night Mode is ON and put BOTH a Light block and a Lullaby/Note/Song block inside "If Room is Dark"!',
        };
      }
      return {
        passed: true,
        feedback: 'Twinkle twinkle! Octy and Lamby love their musical night-light lantern!',
      };
    },
  },
  {
    id: 'w3-m4',
    worldId: 4,
    order: 3,
    title: 'Sunrise Rooster Trumpet!',
    host: 'chicky',
    starsReward: 15,
    isMusicQuest: true,
    sheetMusicGuide: sheetNotes(['C4', 'E4', 'G4', 'C5']),
    story:
      'Cock-a-doodle-doo! Switch the room light to "☀️ Day"! Teach mBot: IF the Room is Bright, glow Sunny Gold and play Chicky’s rising 4-note morning bugle call: Do → Mi → Sol → High Do!',
    goalText: 'Use "If Room is Bright" to play the rising wake-up fanfare (Do → Mi → Sol → High Do)!',
    floorTip:
      'Shine a torch (or switch on the bedroom curtains!) onto real mBot’s top board so it plays a morning wake-up trumpet!',
    hint: 'Make sure the arena button says "☀️ Day", then inside "If Room is Bright" put: Do (C4), Mi (E4), Sol (G4), and High Do (C5)!',
    arenaSetup: {
      roomDark: false,
      toyProps: [{ id: 'chicky', x: 255, y: 160 }],
      startX: 140,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'ifSensor',
        condition: 'brightRoom',
        children: [
          { id: 's2', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
          { id: 's3', kind: 'note', noteName: 'C4', beats: 0.25 },
          { id: 's4', kind: 'note', noteName: 'E4', beats: 0.25 },
        ],
      },
    ],
    evaluate: (s) => {
      if (!s.usedSensorCondition.has('brightRoom')) {
        return {
          passed: false,
          feedback: 'Use an "If Room is Bright" sensor block!',
        };
      }
      const target = ['C4', 'E4', 'G4', 'C5'];
      const check = checkExactMelodyStart(s.notesSequence, target);
      if (!check.ok) {
        return {
          passed: false,
          feedback:
            'Make sure ☀️ Day mode is ON, and put all 4 rising bugle notes inside "If Room is Bright": Do (C4) → Mi (E4) → Sol (G4) → High Do (C5)!',
        };
      }
      return {
        passed: true,
        feedback: '🎺 Cock-a-doodle-BEEP! Rise and shine, Clubhouse buddies!',
      };
    },
  },
  {
    id: 'w3-m5',
    worldId: 4,
    order: 4,
    title: 'Magic Ultrasonic Music Box!',
    host: 'octy',
    starsReward: 18,
    isMusicQuest: true,
    story:
      'Let’s invent a hands-free "Theremin" instrument! Inside a Repeat 6 loop, put TWO sensor checks: IF Friend Near (< 22 cm) play High Do (C5), and IF Path is Clear (> 22 cm) play Low Do (C4)! Drag Octy in and out (or wave your hand in front of real mBot) while it plays!',
    goalText: 'Inside a Repeat (4+) loop, combine "If Friend Near → Note" AND "If Path is Clear → Note"!',
    floorTip:
      'Run this on real mBot and wave your hand closer and further from its eyes—you can play high and low notes in mid-air without touching anything!',
    hint: 'Inside Repeat 6, put TWO If blocks: 1) If Friend Near (22 cm) → High Do (C5), and 2) If Path is Clear (22 cm) → Low Do (C4)!',
    arenaSetup: {
      toyProps: [{ id: 'octy', x: 185, y: 160 }],
      startX: 120,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'repeat',
        repeatCount: 6,
        children: [
          {
            id: 's2',
            kind: 'ifSensor',
            condition: 'obstacleNear',
            distanceThresholdCm: 22,
            children: [{ id: 's3', kind: 'note', noteName: 'C5', beats: 0.5 }],
          },
        ],
      },
    ],
    evaluate: (s) => {
      if (
        s.maxRepeatCount < 4 ||
        !s.usedSensorCondition.has('obstacleNear') ||
        !s.usedSensorCondition.has('pathClear')
      ) {
        return {
          passed: false,
          feedback:
            'Inside your Repeat loop, include BOTH an "If Friend Near" block AND an "If Path is Clear" block with Musical Notes!',
        };
      }
      if (s.notesPlayed < 4) {
        return {
          passed: false,
          feedback: 'Put a Musical Note inside each If block so it plays music whether a hand is close or far!',
        };
      }
      return {
        passed: true,
        feedback: '🪄✨ INCREDIBLE! You built a real air-wave Ultrasonic Theremin instrument, Ilse!',
      };
    },
  },
  {
    id: 'w3-m3',
    worldId: 4,
    order: 5,
    title: 'Watchdog mBot Alert!',
    host: 'octy',
    starsReward: 15,
    story:
      'Someone is sneaking near the Clubhouse biscuit tin! Drag Enid close in front of mBot (within 22 cm) and program mBot: IF a friend is near, flash Fire Red, bark, and back up!',
    goalText: 'Use "If Friend Near" to trigger a Light, a Guard Bark (or sound), and a Backward move.',
    floorTip:
      'Run this inside a Repeat 6 loop on your real mBot and sneak your hand in front of its eyes to see it jump back and bark!',
    hint: 'Keep Enid in front of mBot’s green sensor cone, and inside "If Friend Near" put: Light + Guard Bark + Drive Backward!',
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
      const hasSound = s.sfxPlayed.size > 0 || s.notesPlayed > 0 || s.songsPlayed.size > 0;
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

  // =========================================================================
  // WORLD 5: LAMBY'S SMART RESCUE RANGERS (5 Missions)
  // =========================================================================
  {
    id: 'w4-m1',
    worldId: 5,
    order: 1,
    title: 'Black-Tape Cliff Brake!',
    host: 'lamby',
    starsReward: 15,
    story:
      'Careful, Ilse! See the black stripe ahead? Underneath mBot’s front wheel are two tiny Line-Follower eyes that spot dark lines. Drive until mBot touches the black line, STOP immediately, and back away from the cliff!',
    goalText: 'Use "Drive Until Black Tape" to brake at the black stripe, then reverse to safety!',
    floorTip:
      'Stick a strip of black electrical tape (or the figure-8 paper track from your mBot box!) on the floor and watch mBot brake right on the line!',
    hint: 'Use "Drive Until Black Tape" → Sound Effect → Drive Backward (1s)!',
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
          feedback: 'Use "Drive Until Black Tape" so mBot detects the black stripe with its floor sensors!',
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
    worldId: 5,
    order: 2,
    title: 'Search & Rescue Octy!',
    host: 'lamby',
    starsReward: 18,
    story:
      'Octy is stranded off to the side—mBot isn’t pointing at him yet! Turn to face Octy, drive until your ultrasonic sensor spots Octy, and play a Victory Fanfare!',
    goalText: 'Turn to scan, use "Drive Until Friend Near" to spot Octy, and celebrate with music!',
    floorTip:
      'Hide real Octy off to the left or right on the carpet so mBot has to turn, scan, and drive up to rescue him!',
    hint: 'Turn Right (0.5s) to aim toward Octy in the bottom-right, then "Drive Until Friend Near (< 20 cm)" → Victory Fanfare!',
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
      if (s.sfxPlayed.size === 0 && s.notesPlayed === 0 && s.songsPlayed.size === 0) {
        return {
          passed: false,
          feedback: 'You found Octy! Add a Victory Fanfare or happy song to celebrate the rescue!',
        };
      }
      return {
        passed: true,
        feedback: 'RESCUE COMPLETE! Octy waves all eight arms for Commander Ilse!',
      };
    },
  },
  {
    id: 'w4-m4',
    worldId: 5,
    order: 3,
    title: 'Musical Bumper-Car Ring!',
    host: 'lamby',
    starsReward: 18,
    isMusicQuest: true,
    story:
      'Your mBot sits inside the giant black oval ring! Build a Repeat 3 bumper-car game: Drive Until Black Tape, play a funny Note or Boop every time it hits the ring, reverse a little, and turn to bounce in a new direction!',
    goalText: 'Use Repeat (3+ times) with Drive Until Black Tape + Note/Sound + Reverse + Turn!',
    floorTip:
      'Unfold the black oval paper track from your Makeblock mBot box—mBot will stay trapped inside the ring playing music on every bounce!',
    hint: 'Inside Repeat 3: Drive Until Black Tape → Play Note → Drive Backward (0.5s) → Turn Right (0.75s)!',
    arenaSetup: {
      showBlackTrack: 'ovalTrack',
      toyProps: [
        { id: 'chicky', x: 45, y: 55 },
        { id: 'lamby', x: 355, y: 265 },
      ],
      startX: 200,
      startY: 160,
      startAngleDeg: 15,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'repeat',
        repeatCount: 3,
        children: [
          { id: 's2', kind: 'driveUntil', condition: 'onBlackLine', speed: 'normal' },
        ],
      },
    ],
    evaluate: (s) => {
      const hasBack = s.allFlattenedBlocks.some((b) => b.kind === 'move' && b.moveDir === 'backward');
      const hasSound = s.notesPlayed >= 2 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1;
      if (s.maxRepeatCount < 3 || !s.usedSensorCondition.has('onBlackLine')) {
        return {
          passed: false,
          feedback: 'Keep "Drive Until Black Tape" inside a Repeat (3 or more) loop!',
        };
      }
      if (!hasBack || s.totalTurnDegrees < 90 || !hasSound) {
        return {
          passed: false,
          feedback:
            'After touching the black tape inside your loop, add: a Musical Note/Sound + Drive Backward + Turn!',
        };
      }
      return {
        passed: true,
        feedback: 'Boing-ding! Boing-ding! Best musical bumper-car arena in the Clubhouse!',
      };
    },
  },
  {
    id: 'w4-m5',
    worldId: 5,
    order: 4,
    title: 'Birthday Cake Delivery for Lamby!',
    host: 'chicky',
    starsReward: 18,
    isMusicQuest: true,
    story:
      'Surprise! It’s Lamby’s un-birthday party! Drive gently until your ultrasonic sensor spots Lamby (< 20 cm), light up Rose Pink "candles" on mBot’s LEDs, and play the "🎂 Happy Birthday Tune"!',
    goalText: 'Drive Until Friend Near → glow LED candles → play the Happy Birthday Tune (or 6+ Notes)!',
    floorTip:
      'Put a party hat on real Lamby across the room and let mBot deliver a glowing musical birthday surprise!',
    hint: 'Drive Until Friend Near (20 cm) → Glow Both Lights (Rose Pink) → Jukebox Song (🎂 Happy Birthday Tune)!',
    arenaSetup: {
      toyProps: [
        { id: 'lamby', x: 295, y: 160 },
        { id: 'chicky', x: 295, y: 95 },
        { id: 'enid', x: 295, y: 225 },
      ],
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
        speed: 'gentle',
      },
    ],
    evaluate: (s) => {
      if (!s.usedSensorCondition.has('obstacleNear') || !s.stoppedNearToy) {
        return {
          passed: false,
          feedback: 'Use "Drive Until Friend Near" so mBot rolls right up to Lamby without spilling the cake!',
        };
      }
      if (!s.songsPlayed.has('happyBirthday') && s.notesPlayed < 6) {
        return {
          passed: false,
          feedback: 'Add the "🎂 Happy Birthday Tune" from Jukebox Songs (or compose 6 birthday notes)!',
        };
      }
      return {
        passed: true,
        feedback: '🎂 Happy Un-Birthday to Lamby! She blew out mBot’s LED candles and made a wish!',
      };
    },
  },
  {
    id: 'w4-m3',
    worldId: 5,
    order: 5,
    title: 'Midnight Ranger Patrol',
    host: 'lamby',
    starsReward: 20,
    story:
      'Our World 5 Boss Test! In the dark night room, switch on headlights if it’s dark, patrol twice to the black border, turn around each time, and chirp "All Clear!"',
    goalText: 'Use a Repeat loop + at least one Smart Sensor block (Dark Room or Black Line) + Lights + Turn!',
    floorTip:
      'Turn off the bedroom overhead light so mBot’s glowing LEDs light up the real floor track like tiny car headlights!',
    hint: 'Start with "If Room is Dark → Light Snow White", then Repeat 2 times: Drive Until Black Tape → Drive Backward (0.5s) → Turn Right (1s) → Happy Chirp!',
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

  // =========================================================================
  // WORLD 6: ALL-FRIENDS GRAND CONCERT STAGE (5 Missions)
  // =========================================================================
  {
    id: 'w5-m1',
    worldId: 6,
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
    id: 'w5-m4',
    worldId: 6,
    order: 2,
    title: 'Musical Freeze-Tag Party Game!',
    host: 'chicky',
    starsReward: 20,
    isMusicQuest: true,
    story:
      'Let’s play Musical Statues with real mBot! Spin around playing a Jukebox Song while glowing Mint Green ("DANCE!"), then suddenly STOP wheels, flash Fire Red ("FREEZE!"), and play a Horn beep! Whoever is mBot pointing at when it freezes wins!',
    goalText: 'Play a Song/Melody + Spin + Glow Green, then Stop + Flash Fire Red ("Freeze!")!',
    floorTip:
      'Sit in a circle on the living room carpet with Chicky, Enid, Octy, Lamby, and your family—dance until mBot turns RED and points at the winner!',
    hint: 'Glow Emerald/Mint → Jukebox Song → Disco Spin → Stop Wheels → Glow Fire Red → Beep-Beep Horn!',
    arenaSetup: {
      toyProps: [
        { id: 'chicky', x: 200, y: 60 },
        { id: 'enid', x: 325, y: 160 },
        { id: 'octy', x: 200, y: 265 },
        { id: 'lamby', x: 75, y: 160 },
      ],
      startX: 200,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      { id: 's1', kind: 'led', ledSide: 'both', colorHex: '#22c55e', colorName: 'Emerald' },
      { id: 's2', kind: 'song', song: 'odeToJoy' },
      { id: 's3', kind: 'turn', turnDir: 'spin', speed: 'turbo', seconds: 1.5 },
    ],
    evaluate: (s) => {
      const hasRed = s.ledColorsUsed.has('#ef4444');
      const hasMusic = s.songsPlayed.size > 0 || s.notesPlayed >= 4;
      if (!hasMusic || s.totalTurnDegrees < 90) {
        return {
          passed: false,
          feedback: 'Play a Jukebox Song (or 4+ notes) and do a Spin so mBot points to a surprise friend!',
        };
      }
      if (!hasRed || s.ledColorsUsed.size < 2) {
        return {
          passed: false,
          feedback: 'Switch mBot’s lights to Fire Red at the end so everyone knows when to FREEZE!',
        };
      }
      return {
        passed: true,
        feedback: '🕺💃 FREEZE!! What an awesome living-room party game you coded, Ilse!',
      };
    },
  },
  {
    id: 'w5-m5',
    worldId: 6,
    order: 3,
    title: 'Singing Night Lighthouse!',
    host: 'lamby',
    starsReward: 20,
    isMusicQuest: true,
    story:
      'Ships at sea need a Singing Lighthouse! In the dark Night Room, use a Repeat 4 loop that rotates mBot step-by-step like a sweeping lighthouse beam (Snow White or Sunny Gold), AND if its sonar spots Sailor Octy’s boat (< 35 cm), chimes a foghorn note!',
    goalText: 'In Night Mode, use Repeat (4+) with Turn + Bright Lights + "If Friend Near → Foghorn Note"!',
    floorTip:
      'Put mBot on an upside-down cereal bowl or coaster in a dark room so its LED beam sweeps past all 4 plushies!',
    hint: 'Inside Repeat 4: Glow Sunny Gold/Snow White → Turn Right (1s) → If Friend Near (35 cm) → Play Note Low Do (C4)!',
    arenaSetup: {
      roomDark: true,
      toyProps: [
        { id: 'octy', x: 200, y: 245 },
        { id: 'lamby', x: 290, y: 160 },
      ],
      startX: 200,
      startY: 160,
      startAngleDeg: 0,
    },
    starterBlocks: [
      {
        id: 's1',
        kind: 'repeat',
        repeatCount: 4,
        children: [
          { id: 's2', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
          { id: 's3', kind: 'turn', turnDir: 'right', speed: 'normal', seconds: 1 },
        ],
      },
    ],
    evaluate: (s) => {
      if (s.maxRepeatCount < 4 || s.totalTurnDegrees < 200) {
        return {
          passed: false,
          feedback: 'Use a Repeat 4 loop with a Turn block inside so the lighthouse sweeps all the way round!',
        };
      }
      if (!s.usedSensorCondition.has('obstacleNear') || s.notesPlayed < 1) {
        return {
          passed: false,
          feedback:
            'Add an "If Friend Near (35 cm)" block with a Musical Note inside your Repeat loop to chime the foghorn when mBot spots Octy & Lamby!',
        };
      }
      return {
        passed: true,
        feedback: '🚨🌊 BOOOOP! Sailor Octy and Sailor Lamby steered safely into harbour thanks to your lighthouse!',
      };
    },
  },
  {
    id: 'w5-m2',
    worldId: 6,
    order: 4,
    title: 'Four-Friends Rainbow Symphony',
    host: 'chicky',
    starsReward: 20,
    isMusicQuest: true,
    story:
      'Chicky, Enid, Octy, and Lamby are standing in all four corners! Drive a celebration symphony around the arena using at least 3 different LED colours and 4 musical notes (or a Jukebox Song)!',
    goalText: 'Show off 3+ different LED colours, 4+ notes/song, and travel at least 75 cm around the friends!',
    floorTip:
      'Place all four plushies at the corners of a rug and let mBot parade and play music past every single buddy!',
    hint: 'Mix colourful Light blocks, Drive Forward + Turn blocks (or a Repeat loop!), and a Jukebox Song or 4+ Notes!',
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
      if (s.notesPlayed + s.sfxPlayed.size < 4 && s.songsPlayed.size === 0) {
        return {
          passed: false,
          feedback: 'Add at least 4 Musical Notes (or a Jukebox Song) so the symphony rings out!',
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
        feedback: 'Hip-hip-hooray! Chicky, Enid, Octy, and Lamby loved the Rainbow Symphony!',
      };
    },
  },
  {
    id: 'w5-m3',
    worldId: 6,
    order: 5,
    title: "Ilse's Grand Robot Concert",
    host: 'enid',
    starsReward: 25,
    isMusicQuest: true,
    story:
      'You’ve mastered Lights, Musical Songs, Loops, Ultrasonic Sonar, Light Sensors, and Line Detectors! Build your ultimate Grand Concert using a Loop, a Sensor, Lights, Music, and Motion — and press "Save Invention" to keep it forever!',
    goalText: 'Combine a Repeat Loop + any Smart Sensor + Lights + Music + Motion in one grand concert!',
    floorTip:
      'Invite your family to the living room, announce your concert with Read-Aloud, and press Run on Real mBot!',
    hint: 'Include at least 1 Repeat block, 1 Smart Sensor block, 1 Light block, 1 Note/Song block, and 1 Drive/Turn block!',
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
      const okSound = s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1;
      const okMove = s.distanceTravelledCm > 10 || s.totalTurnDegrees > 45;
      if (!okLoop || !okSensor || !okLight || !okSound || !okMove) {
        return {
          passed: false,
          feedback:
            'For the Grand Concert Trophy, combine all 5 superpowers: Repeat Loop + Smart Sensor + Light + Music + Motion!',
        };
      }
      return {
        passed: true,
        feedback:
          '👑 GRAND ROBOTICS & MUSIC MAESTRO ILSE! All four Clubhouse buddies bow to their Master Engineer!',
      };
    },
  },

  // =========================================================================
  // WORLD 7: LIGHT & SOUND ADD-ON LAB (5 Multi-Step Missions)
  // =========================================================================
  {
    id: 'w7-m1',
    worldId: 7,
    order: 1,
    title: 'Clap-On Magic Desk Lamp!',
    host: 'chicky',
    starsReward: 15,
    conceptLabel: 'KS2 Science: Sound Waves & Event Triggers',
    learnFact:
      'Sound travels as invisible vibrations through air! Your Me Sound Sensor measures how strong those vibrations are (0–1023) so mBot can wait patiently for your clap.',
    defaultStartTrigger: 'loudSound',
    checklist: [
      {
        id: 'clap',
        label: 'Step 1: Listen for a Loud Clap (Start on Clap, Wait Until Clap, or If Clap)',
        check: (s) => s.usedSensorCondition.has('loudSound'),
      },
      {
        id: 'light',
        label: 'Step 2: Switch on a glowing LED lamp colour',
        check: (s) => s.ledColorsUsed.size >= 1,
      },
      {
        id: 'chime',
        label: 'Step 3: Play a sparkly welcome note or sound effect',
        check: (s) => s.notesPlayed >= 1 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1,
      },
    ],
    story:
      'Chicky plugged the Makeblock Sound Sensor into mBot to build a Magical Clap-On Desk Lamp! Arm the sensor so mBot waits quietly in the dark, then lights up warm and chimes the instant you clap!',
    goalText:
      'Step 1: Wait for a Loud Clap → Step 2: Light up mBot’s LEDs → Step 3: Play a sparkly chime!',
    floorTip:
      'Tip: Click "Tune Sensors" under the rug if a normal clap doesn’t trigger yet — lower the Sound threshold to ~180!',
    hint: 'Keep "👏 Start When Loud Clap!" selected at the top (or add 👂 Wait Until Clap), then snap a Glowing Light + a Note or Sound Effect!',
    arenaSetup: {
      startX: 150,
      startY: 160,
      startAngleDeg: 0,
      roomDark: true,
      roomLoud: true,
      toyProps: [{ id: 'chicky', x: 265, y: 155 }],
    },
    starterBlocks: [
      { id: 'w7m1-led', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
    ],
    evaluate: (s) => {
      const hasClap = s.usedSensorCondition.has('loudSound');
      const hasLight = s.ledColorsUsed.size >= 1;
      const hasSound = s.notesPlayed >= 1 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1;
      const passed = hasClap && hasLight && hasSound;
      return {
        passed,
        feedback: passed
          ? '👏✨ Clap-on magic! Chicky’s desk lamp waited for your clap and lit up bright!'
          : 'Check your 3 steps: listen for a Loud Clap, switch on an LED colour, AND play a happy note or sound effect!',
      };
    },
  },
  {
    id: 'w7-m2',
    worldId: 7,
    order: 2,
    title: "Enid's Cheeky Clap-Scorpion!",
    host: 'enid',
    starsReward: 20,
    conceptLabel: 'KS2 Computing: Input → Process → Multi-Output',
    learnFact:
      'Real robots follow an Input → Process → Output cycle: the microphone is the Input, your code decides what happens, and the motors, lights, and buzzer are the Outputs!',
    checklist: [
      {
        id: 'clap',
        label: 'Step 1: Wait for a Loud Clap (Wait Until Clap or If Clap)',
        check: (s) => s.usedSensorCondition.has('loudSound'),
      },
      {
        id: 'light',
        label: 'Step 2: Flash glowing scorpion warning LEDs',
        check: (s) => s.ledColorsUsed.size >= 1,
      },
      {
        id: 'move',
        label: 'Step 3: Leap into action (Drive forward/back or Spin!)',
        check: (s) => s.distanceTravelledCm >= 12 || s.totalTurnDegrees >= 45,
      },
      {
        id: 'sound',
        label: 'Step 4: Play a cheeky scorpion beep or chirp!',
        check: (s) => s.notesPlayed >= 1 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1,
      },
    ],
    story:
      'Enid built the famous Makeblock Scorpion Robot with the Light & Sound Add-On Pack! Code a 4-step reaction: wait quietly for a clap, flash Fire Red eyes, dash or spin, and let out a cheeky beep!',
    goalText:
      'Step 1: Wait for Clap → Step 2: Flash LEDs → Step 3: Drive or Spin → Step 4: Play a cheeky sound!',
    floorTip:
      'Set your real mBot on the floor, press Run on Real mBot, and clap to wake up the Cheeky Scorpion!',
    hint: 'After "👂 Wait Until Clap", add a glowing LED + a Drive or Spin block + a Sound Effect or Note!',
    arenaSetup: {
      startX: 120,
      startY: 160,
      startAngleDeg: 0,
      roomLoud: true,
      toyProps: [{ id: 'enid', x: 280, y: 165 }],
    },
    starterBlocks: [
      { id: 'w7m2-wait', kind: 'waitUntil', condition: 'loudSound' },
      { id: 'w7m2-led', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
    ],
    evaluate: (s) => {
      const hasClap = s.usedSensorCondition.has('loudSound');
      const hasMove = s.distanceTravelledCm >= 12 || s.totalTurnDegrees >= 45;
      const hasLight = s.ledColorsUsed.size >= 1;
      const hasSound = s.notesPlayed >= 1 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1;
      const passed = hasClap && hasMove && hasLight && hasSound;
      return {
        passed,
        feedback: passed
          ? '🦂⚡ Snap-snap! Enid’s 4-step Cheeky Clap-Scorpion leapt into action!'
          : 'Check all 4 steps: wait for a Clap, flash a glowing LED, Drive or Spin, AND play a cheeky sound!',
      };
    },
  },
  {
    id: 'w7-m3',
    worldId: 7,
    order: 3,
    title: 'Torch-Chasing Firefly Bot!',
    host: 'octy',
    starsReward: 20,
    conceptLabel: 'KS2 Science: Light Intensity & Repeated Checking',
    learnFact:
      'Light sensors contain a tiny photoresistor that changes electrical signal when photons of light hit it. Wrapping a sensor check inside a Loop lets a robot keep checking again and again!',
    checklist: [
      {
        id: 'loop',
        label: 'Step 1: Use a Repeat loop (2+ times) to keep checking the light',
        check: (s) => s.maxRepeatCount >= 2,
      },
      {
        id: 'bright',
        label: 'Step 2: Check "If Room is Bright" inside the loop',
        check: (s) => s.usedSensorCondition.has('brightRoom'),
      },
      {
        id: 'glow',
        label: 'Step 3: Light up Firefly LEDs',
        check: (s) => s.ledColorsUsed.size >= 1,
      },
      {
        id: 'chase',
        label: 'Step 4: Drive at least 20 cm toward the torch beam',
        check: (s) => s.distanceTravelledCm >= 20,
      },
    ],
    story:
      'Octy loves the Light-Chasing Robot from the Add-On Pack! When you shine a torch (flashlight) at mBot’s Light Sensor, mBot lights up like a firefly and zooms forward step-by-step to chase the beam!',
    goalText:
      'Inside a Repeat loop (2+ times), check "If Room is Bright" so mBot glows and zooms forward toward the torch!',
    floorTip:
      'Dim the room lights and shine a torch in front of mBot’s Light Sensor — try the Firefly Torch-Chaser Arena in Floor Games too!',
    hint: 'Inside Repeat 3 → inside "If Room is Bright" → add a Glowing Light + Drive Forward (1s)!',
    arenaSetup: {
      startX: 95,
      startY: 160,
      startAngleDeg: 0,
      roomDark: false,
      toyProps: [{ id: 'octy', x: 295, y: 160 }],
    },
    starterBlocks: [
      {
        id: 'w7m3-rep',
        kind: 'repeat',
        repeatCount: 3,
        children: [
          {
            id: 'w7m3-if',
            kind: 'ifSensor',
            condition: 'brightRoom',
            children: [
              { id: 'w7m3-led', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
            ],
          },
        ],
      },
    ],
    evaluate: (s) => {
      const hasBright = s.usedSensorCondition.has('brightRoom');
      const hasLoop = s.maxRepeatCount >= 2;
      const hasDrive = s.distanceTravelledCm >= 20;
      const hasLight = s.ledColorsUsed.size >= 1;
      const passed = hasBright && hasLoop && hasDrive && hasLight;
      return {
        passed,
        feedback: passed
          ? '🔦✨ Zoom! Octy’s Firefly Bot chased the torch beam right across the Clubhouse!'
          : 'Put a Drive Forward block AND a glowing LED inside "If Room is Bright" inside a Repeat loop (2+ times)!',
      };
    },
  },
  {
    id: 'w7-m4',
    worldId: 7,
    order: 4,
    title: 'Shhh! Library Noise Guardian',
    host: 'lamby',
    starsReward: 20,
    conceptLabel: 'KS2 Computing: Two-Way Selection (Loud vs Quiet)',
    learnFact:
      'Smart devices use two opposite conditions (above a threshold vs below a threshold) to switch states cleanly — just like a thermostat or traffic sensor!',
    checklist: [
      {
        id: 'loud',
        label: 'Step 1: Add a "Loud Clap" sensor block for noisy alerts',
        check: (s) => s.usedSensorCondition.has('loudSound'),
      },
      {
        id: 'quiet',
        label: 'Step 2: Add a "Quiet Room" sensor block for calm reading',
        check: (s) => s.usedSensorCondition.has('quietRoom'),
      },
      {
        id: 'colors',
        label: 'Step 3: Use 2 different LED colours (e.g. Red for Loud, Green for Quiet)',
        check: (s) => {
          const configuredColors = new Set(
            s.allFlattenedBlocks
              .filter((b) => b.kind === 'led' && b.colorHex)
              .map((b) => (b.colorHex || '').toLowerCase())
          );
          return s.ledColorsUsed.size >= 2 || configuredColors.size >= 2;
        },
      },
    ],
    story:
      'Lamby is reading a storybook in the Clubhouse Library! Code mBot to be a two-state Noise Guardian: when it hears a Loud Clap, flash Fire Red + gentle beep; when the room is Quiet, glow peaceful Emerald Green!',
    goalText:
      'Build BOTH states: "If Loud Sound / Clap" (Red alert) AND "If Quiet Room" (Calm Green)!',
    floorTip:
      'Use "Tune Sensors" to set Sound sensitivity just above room noise, then test whispering vs clapping!',
    hint: 'Keep the "If Loud Sound / Clap" block with Fire Red, then add a second "If Quiet Room" block with Emerald Green LED!',
    arenaSetup: {
      startX: 145,
      startY: 160,
      startAngleDeg: 0,
      roomLoud: true,
      toyProps: [{ id: 'lamby', x: 270, y: 160 }],
    },
    starterBlocks: [
      {
        id: 'w7m4-if1',
        kind: 'ifSensor',
        condition: 'loudSound',
        children: [
          { id: 'w7m4-l1', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
          { id: 'w7m4-n1', kind: 'note', noteName: 'A4', beats: 0.5 },
        ],
      },
    ],
    evaluate: (s) => {
      const hasLoud = s.usedSensorCondition.has('loudSound');
      const hasQuiet = s.usedSensorCondition.has('quietRoom');
      const configuredColors = new Set(
        s.allFlattenedBlocks
          .filter((b) => b.kind === 'led' && b.colorHex)
          .map((b) => (b.colorHex || '').toLowerCase())
      );
      const hasTwoColors = s.ledColorsUsed.size >= 2 || configuredColors.size >= 2;
      const passed = hasLoud && hasQuiet && hasTwoColors;
      return {
        passed,
        feedback: passed
          ? '🤫📚 Lamby whispers: Thank you, Ilse! Two-state Library Noise Guardian mastered!'
          : 'Add BOTH "If Loud Sound / Clap" and "If Quiet Room", each lighting up a different LED colour!',
      };
    },
  },
  {
    id: 'w7-m5',
    worldId: 7,
    order: 5,
    title: 'Grand Light & Sound Disco Finale!',
    host: 'chicky',
    starsReward: 25,
    conceptLabel: 'KS2 Computing: Sensor Fusion & Loops',
    learnFact:
      'Combining information from TWO different sensors at once (Sound + Light) is called Sensor Fusion — real Mars rovers and self-driving cars do the exact same thing!',
    checklist: [
      {
        id: 'loop',
        label: 'Step 1: Repeat loop (2+ times)',
        check: (s) => s.maxRepeatCount >= 2,
      },
      {
        id: 'soundSensor',
        label: 'Step 2: Use a Sound Sensor condition (Loud or Quiet)',
        check: (s) =>
          s.usedSensorCondition.has('loudSound') || s.usedSensorCondition.has('quietRoom'),
      },
      {
        id: 'lightSensor',
        label: 'Step 3: Use a Light Sensor condition (Dark or Bright)',
        check: (s) =>
          s.usedSensorCondition.has('darkRoom') || s.usedSensorCondition.has('brightRoom'),
      },
      {
        id: 'party',
        label: 'Step 4: Show off 2+ LED colours + Music/SFX + Move or Spin!',
        check: (s) =>
          s.ledColorsUsed.size >= 2 &&
          s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1 &&
          (s.distanceTravelledCm > 10 || s.totalTurnDegrees > 45),
      },
    ],
    story:
      'It’s time for the ultimate Light & Sound Add-On Pack party! Combine BOTH your Sound Sensor AND your Light Sensor inside a Repeat loop so mBot throws a rainbow-flashing, music-playing, spinning disco show!',
    goalText:
      'Combine Repeat loop + Sound sensor + Light sensor + 2 LED colours + Music/SFX + Move or Spin!',
    floorTip:
      'Turn down the lights, clap along to the beat, and watch your real mBot + Add-On RGB LEDs light up the whole room!',
    hint: 'Inside Repeat 2+, put one Sound Sensor block AND one Light Sensor block, with 2 LED colours, a Note/Song/SFX, and a Spin or Move!',
    arenaSetup: {
      startX: 160,
      startY: 160,
      startAngleDeg: 0,
      roomDark: true,
      roomLoud: true,
      toyProps: [
        { id: 'chicky', x: 290, y: 110 },
        { id: 'octy', x: 290, y: 215 },
      ],
    },
    starterBlocks: [],
    evaluate: (s) => {
      const okLoop = s.maxRepeatCount >= 2;
      const okSoundSensor = s.usedSensorCondition.has('loudSound') || s.usedSensorCondition.has('quietRoom');
      const okLightSensor = s.usedSensorCondition.has('darkRoom') || s.usedSensorCondition.has('brightRoom');
      const okColors = s.ledColorsUsed.size >= 2;
      const okAudio = s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1;
      const okMotion = s.distanceTravelledCm > 10 || s.totalTurnDegrees > 45;
      const passed = okLoop && okSoundSensor && okLightSensor && okColors && okAudio && okMotion;
      return {
        passed,
        feedback: passed
          ? '💡🎉 LIGHT & SOUND WIZARD ILSE! Your Add-On Pack disco show blew the whole Clubhouse away!'
          : 'Combine all 4 steps: Repeat loop + Sound sensor + Light sensor + 2 LED colours + Music/SFX + Move or Spin!',
      };
    },
  },

  // =========================================================================
  // WORLD 8: VOICE & WORD AI COMMAND LAB (5 Multi-Step Missions)
  // =========================================================================
  {
    id: 'w8-m1',
    worldId: 8,
    order: 1,
    title: 'Magic Word Wake-Up!',
    host: 'octy',
    starsReward: 15,
    conceptLabel: 'KS2 Computing: Speech-to-Text & Keyword Triggers',
    learnFact:
      'Smart speakers turn your voice into text words first, then check if a keyword matches! Your Chromebook microphone listens for your magic word and signals mBot over Bluetooth.',
    defaultStartTrigger: 'spokenWord',
    defaultStartWord: 'go',
    checklist: [
      {
        id: 'word',
        label: 'Step 1: Listen for a spoken Magic Word (Start When I Say or Wait Until I Say)',
        check: (s) => s.wordsTriggered.size >= 1,
      },
      {
        id: 'led',
        label: 'Step 2: Light up mBot’s glowing eyes',
        check: (s) => s.ledColorsUsed.size >= 1,
      },
      {
        id: 'action',
        label: 'Step 3: Play a welcome sound AND move or wiggle!',
        check: (s) =>
          (s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1) &&
          (s.distanceTravelledCm >= 10 || s.totalTurnDegrees >= 40),
      },
    ],
    story:
      'Octy taught the Chromebook how to recognise spoken words! Arm mBot to wake up when you say "go" (or any magic word you pick!), glow bright, chime hello, and zoom forward!',
    goalText:
      'Step 1: Wait for a Spoken Word → Step 2: Glow LEDs → Step 3: Play a chime & Drive or Spin!',
    floorTip:
      'Connect real mBot via Bluetooth, press Run on Real mBot, and call out "GO!" from across the living room!',
    hint: 'Keep "🗣️ Start When I Say Word: go" at the top, then add a Drive Forward (or Spin) block and a Happy Chirp or Note!',
    arenaSetup: {
      startX: 115,
      startY: 160,
      startAngleDeg: 0,
      toyProps: [{ id: 'octy', x: 290, y: 160 }],
    },
    starterBlocks: [
      { id: 'w8m1-l1', kind: 'led', ledSide: 'both', colorHex: '#22c55e', colorName: 'Emerald' },
    ],
    evaluate: (s) => {
      const okWord = s.wordsTriggered.size >= 1;
      const okLed = s.ledColorsUsed.size >= 1;
      const okSound = s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1;
      const okMove = s.distanceTravelledCm >= 10 || s.totalTurnDegrees >= 40;
      const passed = okWord && okLed && okSound && okMove;
      return {
        passed,
        feedback: passed
          ? '🎙️✨ Abracadabra! mBot heard your magic word and leapt to life!'
          : 'Make sure mBot waits for a Spoken Word, turns on an LED light, plays a sound, AND drives or spins!',
      };
    },
  },
  {
    id: 'w8-m2',
    worldId: 8,
    order: 2,
    title: 'Voice-Controlled Traffic Lights!',
    host: 'enid',
    starsReward: 20,
    conceptLabel: 'KS2 Computing: Multi-Step Event Sequences',
    learnFact:
      'Multi-step algorithms wait for each real-world event in exact order: Step 1 ("red") must finish before Step 2 ("yellow"), which unlocks Step 3 ("green")!',
    checklist: [
      {
        id: 'words',
        label: 'Step 1: Chain at least 3 spoken word triggers (e.g. "red" → "yellow" → "green")',
        check: (s) => s.wordsTriggered.size >= 3,
      },
      {
        id: 'colors',
        label: 'Step 2: Light up 3 different LED colours (Red, Gold, Emerald)',
        check: (s) => s.ledColorsUsed.size >= 3,
      },
      {
        id: 'goDrive',
        label: 'Step 3: Drive forward when the final Green word is spoken!',
        check: (s) => s.distanceTravelledCm >= 15,
      },
    ],
    story:
      'Enid is directing Clubhouse traffic by voice! Build a 3-stage voice sequence: wait for "red" → glow Fire Red, wait for "yellow" → glow Sunny Gold + beep, then wait for "green" → glow Emerald and zoom forward!',
    goalText:
      'Wait for 3 spoken words ("red", "yellow", "green"), light up 3 colours, and Drive Forward on Green!',
    floorTip:
      'Play Traffic Officer on the carpet! Say "Red!"… pause… "Yellow!"… pause… "GREEN!" and watch mBot zoom off!',
    hint: 'Add a 3rd "🗣️ Wait Until I Say" block set to "green", followed by Emerald Light + Drive Forward (1s)!',
    arenaSetup: {
      startX: 100,
      startY: 160,
      startAngleDeg: 0,
      toyProps: [{ id: 'enid', x: 110, y: 235 }],
    },
    starterBlocks: [
      { id: 'w8m2-w1', kind: 'waitWord', triggerWord: 'red' },
      { id: 'w8m2-l1', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
      { id: 'w8m2-w2', kind: 'waitWord', triggerWord: 'yellow' },
      { id: 'w8m2-l2', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
      { id: 'w8m2-n1', kind: 'note', noteName: 'C4', beats: 0.5 },
    ],
    evaluate: (s) => {
      const passed =
        s.wordsTriggered.size >= 3 && s.ledColorsUsed.size >= 3 && s.distanceTravelledCm >= 15;
      return {
        passed,
        feedback: passed
          ? '🚦🎙️ Red… Yellow… GREEN — ZOOM! Enid salutes Chief Traffic Officer Ilse!'
          : 'Complete all 3 voice steps: 3 spoken words, 3 LED colours (Red, Gold, Emerald), and Drive Forward at the end!',
      };
    },
  },
  {
    id: 'w8-m3',
    worldId: 8,
    order: 3,
    title: 'Voice Choreographer Dance Studio!',
    host: 'chicky',
    starsReward: 20,
    isMusicQuest: true,
    conceptLabel: 'KS2 Computing & Music: Synchronised Multi-Step Routines',
    learnFact:
      'Stage directors cue lighting, music, and dancers on spoken cues! Chaining "Wait Until I Say" blocks lets you direct a live robot show just by calling out each cue.',
    checklist: [
      {
        id: 'cues',
        label: 'Step 1: Respond to 2+ different spoken cues (e.g. "spin" & "music")',
        check: (s) => s.wordsTriggered.size >= 2,
      },
      {
        id: 'dance',
        label: 'Step 2: Spin or turn at least 90° with 2+ disco LED colours',
        check: (s) => s.totalTurnDegrees >= 90 && s.ledColorsUsed.size >= 2,
      },
      {
        id: 'music',
        label: 'Step 3: Play a Jukebox Song or 3+ musical notes',
        check: (s) => s.songsPlayed.size >= 1 || s.notesPlayed >= 3,
      },
    ],
    story:
      'Chicky wants Ilse to direct a live robot dance show by voice! Call out "spin" so mBot flashes & twirls, then call out "music" so mBot changes colour and bursts into song!',
    goalText:
      'Use 2+ spoken word cues to trigger a Spin (90°+), 2+ LED colours, and a Jukebox Song or 3+ notes!',
    floorTip:
      'Stand beside your plushie audience and direct mBot like a theatre director: "SPIN!" … "MUSIC!"',
    hint: 'After the starter "spin" cue, add a second "🗣️ Wait Until I Say" block set to "music", a 2nd LED colour, and a Jukebox Song!',
    arenaSetup: {
      startX: 200,
      startY: 160,
      startAngleDeg: 0,
      toyProps: [
        { id: 'chicky', x: 95, y: 85 },
        { id: 'lamby', x: 305, y: 85 },
      ],
    },
    starterBlocks: [
      { id: 'w8m3-w1', kind: 'waitWord', triggerWord: 'spin' },
      { id: 'w8m3-l1', kind: 'led', ledSide: 'both', colorHex: '#f46b87', colorName: 'Rose Pink' },
      { id: 'w8m3-t1', kind: 'turn', turnDir: 'spin', speed: 'normal', seconds: 1.5 },
    ],
    evaluate: (s) => {
      const okWords = s.wordsTriggered.size >= 2;
      const okDance = s.totalTurnDegrees >= 90 && s.ledColorsUsed.size >= 2;
      const okMusic = s.songsPlayed.size >= 1 || s.notesPlayed >= 3;
      const passed = okWords && okDance && okMusic;
      return {
        passed,
        feedback: passed
          ? '💃🎙️ Bravo Director Ilse! Every single voice cue hit right on beat!'
          : 'Check all 3 steps: 2+ spoken word cues, a Spin with 2+ LED colours, AND a Jukebox Song or 3+ musical notes!',
      };
    },
  },
  {
    id: 'w8-m4',
    worldId: 8,
    order: 4,
    title: 'Secret Two-Word Treasure Vault!',
    host: 'lamby',
    starsReward: 20,
    conceptLabel: 'KS2 Computing: Two-Factor Passwords & Loops',
    learnFact:
      'Computer security often uses two secret steps in a row (two-step verification!) so nobody opens the treasure vault by accident.',
    checklist: [
      {
        id: 'pass1',
        label: 'Step 1: Require TWO different spoken password words in a row (e.g. "open" → "sesame")',
        check: (s) => s.wordsTriggered.size >= 2,
      },
      {
        id: 'loop',
        label: 'Step 2: Celebrate inside a Repeat loop (2+ times) with 2+ flashing LED colours',
        check: (s) => s.maxRepeatCount >= 2 && s.ledColorsUsed.size >= 2,
      },
      {
        id: 'fanfare',
        label: 'Step 3: Play a Victory Fanfare or musical treasure melody!',
        check: (s) => s.notesPlayed >= 2 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1,
      },
    ],
    story:
      'Lamby hid the Golden Yarn Ball inside a voice-locked vault! Code a two-word secret password ("open" then "sesame") that unlocks a Repeat-loop rainbow light show and Victory Fanfare!',
    goalText:
      'Require 2 secret spoken words → then Repeat (2+) flashing 2+ LED colours + play Victory Fanfare or melody!',
    floorTip:
      'Change the two password words to your own secret family code words and see if Mum or Dad can guess them!',
    hint: 'Add a 2nd "🗣️ Wait Until I Say" block ("sesame"), then an orange Repeat 3 loop with 2 LED colours and a Victory SFX!',
    arenaSetup: {
      startX: 165,
      startY: 160,
      startAngleDeg: 0,
      roomDark: true,
      toyProps: [{ id: 'lamby', x: 285, y: 160 }],
    },
    starterBlocks: [
      { id: 'w8m4-w1', kind: 'waitWord', triggerWord: 'open' },
      { id: 'w8m4-w2', kind: 'waitWord', triggerWord: 'sesame' },
    ],
    evaluate: (s) => {
      const okPass = s.wordsTriggered.size >= 2;
      const okLoop = s.maxRepeatCount >= 2 && s.ledColorsUsed.size >= 2;
      const okSound = s.notesPlayed >= 2 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1;
      const passed = okPass && okLoop && okSound;
      return {
        passed,
        feedback: passed
          ? '🔐✨ CLICK-CLACK! Secret two-word vault unlocked — Lamby cheers for Cybersecurity Pro Ilse!'
          : 'Check all 3 steps: 2 secret spoken words, a Repeat (2+) loop with 2+ LED colours, AND a Victory sound or melody!',
      };
    },
  },
  {
    id: 'w8-m5',
    worldId: 8,
    order: 5,
    title: 'Smart Voice & Sensor Robot Butler!',
    host: 'octy',
    starsReward: 25,
    conceptLabel: 'KS2 Computing: Complete Autonomous AI System',
    learnFact:
      'Combining Voice AI + Physical Sensors + Loops + Outputs is how real helper robots work — listening to humans while sensing the room safely!',
    checklist: [
      {
        id: 'voice',
        label: 'Step 1: Respond to a Spoken Word command',
        check: (s) => s.wordsTriggered.size >= 1,
      },
      {
        id: 'sensor',
        label: 'Step 2: Also use a physical mBot Sensor (Ultrasonic, Clap, Light, or Tape)',
        check: (s) => s.usedSensorCondition.size >= 1,
      },
      {
        id: 'loop',
        label: 'Step 3: Use a Repeat loop (2+ times)',
        check: (s) => s.maxRepeatCount >= 2,
      },
      {
        id: 'outputs',
        label: 'Step 4: Include Lights + Music/SFX + Motion!',
        check: (s) =>
          s.ledColorsUsed.size >= 1 &&
          s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1 &&
          (s.distanceTravelledCm > 10 || s.totalTurnDegrees > 45),
      },
    ],
    story:
      'Graduation Capstone of World 8! Build a real Smart Robot Butler that obeys your Spoken Word command AND uses one of mBot’s physical sensors (like Ultrasonic brakes, Light, or Clap!) inside a Repeat loop!',
    goalText:
      'Combine Spoken Word + Physical Sensor + Repeat Loop + Lights + Music + Motion!',
    floorTip:
      'Example: Say "go" → Drive Until Friend Near → Repeat 2 [ Flash lights + Happy Chirp + Spin ] — deliver a snack to Enid!',
    hint: 'Start with "🗣️ Wait Until I Say: go", add "👀 Drive Until Friend Near", then a Repeat 2 loop with Lights + Music + Turn!',
    arenaSetup: {
      startX: 105,
      startY: 160,
      startAngleDeg: 0,
      toyProps: [
        { id: 'octy', x: 280, y: 160 },
        { id: 'enid', x: 280, y: 80 },
      ],
    },
    starterBlocks: [],
    evaluate: (s) => {
      const okVoice = s.wordsTriggered.size >= 1;
      const okSensor = s.usedSensorCondition.size >= 1;
      const okLoop = s.maxRepeatCount >= 2;
      const okOutputs =
        s.ledColorsUsed.size >= 1 &&
        s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1 &&
        (s.distanceTravelledCm > 10 || s.totalTurnDegrees > 45);
      const passed = okVoice && okSensor && okLoop && okOutputs;
      return {
        passed,
        feedback: passed
          ? '🎙️👑 VOICE AI ROBOTICS MASTER ILSE! Your Smart Robot Butler combines Voice AI and real sensors!'
          : 'Combine all 4 Capstone steps: Spoken Word + Physical Sensor + Repeat Loop + Lights, Music & Motion!',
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
    name: 'Disco Light Artist',
    icon: '🌈',
    friend: 'chicky',
    description: "Finish all 5 missions in Chicky's Light & Disco Studio",
    quote: 'Chicky dances: Best rainbow lights and sirens in the land! 🌈',
    unlockCheck: (p) =>
      ['w1-m1', 'w1-m2', 'w1-m5', 'w1-m3', 'w1-m4'].every((id) =>
        p.completedMissionIds.includes(id)
      ),
  },
  {
    id: 'maestro-band',
    name: 'Robot Band Maestro',
    icon: '🎹',
    friend: 'octy',
    description: "Finish all 5 songs in Octy & Chicky's Robot Music Band",
    quote: 'Octy strums: Twinkle Star, Lamby’s Song, and Beethoven mastered! 🎹',
    unlockCheck: (p) =>
      ['music-m1', 'music-m2', 'music-m3', 'music-m4', 'music-m5'].every((id) =>
        p.completedMissionIds.includes(id)
      ),
  },
  {
    id: 'pilot-ace',
    name: 'Precision Pilot Ace',
    icon: '🏁',
    friend: 'enid',
    description: "Finish all 5 missions in Enid's Precision Pilot Track",
    quote: 'Enid purrs: Crisp squares, musical triangles, and reverse lorry parking! 🏁',
    unlockCheck: (p) =>
      ['w2-m1', 'w2-m2', 'w2-m4', 'w2-m3', 'w2-m5'].every((id) =>
        p.completedMissionIds.includes(id)
      ),
  },
  {
    id: 'sonar-detective',
    name: 'Super Senses Scientist',
    icon: '👀',
    friend: 'octy',
    description: "Finish all 5 missions in Octy's Super Senses Lab",
    quote: 'Octy twirls: Ultrasonic Theremin music and night sensors mastered! 👀',
    unlockCheck: (p) =>
      ['w3-m1', 'w3-m2', 'w3-m4', 'w3-m5', 'w3-m3'].every((id) =>
        p.completedMissionIds.includes(id)
      ),
  },
  {
    id: 'rescue-captain',
    name: 'Rescue Ranger Captain',
    icon: '🛟',
    friend: 'lamby',
    description: "Finish all 5 missions in Lamby's Smart Rescue Rangers",
    quote: 'Lamby hops: Cliff brakes, bumper cars, and birthday cake delivered! 🛟',
    unlockCheck: (p) =>
      ['w4-m1', 'w4-m2', 'w4-m4', 'w4-m5', 'w4-m3'].every((id) =>
        p.completedMissionIds.includes(id)
      ),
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
    quote: 'Octy cheers: Real motors, real buzzer songs, real Clubhouse robot! 🤖',
    unlockCheck: (p) => p.realBotConnectedEver,
  },
  {
    id: 'stars-150',
    name: '150-Star Engineer',
    icon: '🌟',
    friend: 'chicky',
    description: 'Collect 150 robotics stars',
    quote: '150 sparkling stars lighting up Ilse’s Robotics Clubhouse! 🌟',
    unlockCheck: (p) => p.stars >= 150,
  },
  {
    id: 'stars-300',
    name: '300-Star Virtuoso',
    icon: '🎻',
    friend: 'lamby',
    description: 'Collect 300 robotics stars',
    quote: '300 stars! Ilse is a true Robotics & Music Virtuoso! 🎻',
    unlockCheck: (p) => p.stars >= 300,
  },
  {
    id: 'light-sound-wizard',
    name: 'Light & Sound Wizard',
    icon: '💡',
    friend: 'chicky',
    description: 'Finish all 5 missions in the Light & Sound Add-On Lab',
    quote: 'Chicky cheers: Clap lamps, scorpions, and torch-chasers mastered! 💡',
    unlockCheck: (p) =>
      ['w7-m1', 'w7-m2', 'w7-m3', 'w7-m4', 'w7-m5'].every((id) =>
        p.completedMissionIds.includes(id)
      ),
  },
  {
    id: 'voice-ai-commander',
    name: 'Voice AI Commander',
    icon: '🎙️',
    friend: 'octy',
    description: 'Finish all 5 missions in the Voice & Word AI Command Lab',
    quote: 'Octy beams: You taught mBot to understand spoken magic words! 🎙️',
    unlockCheck: (p) =>
      ['w8-m1', 'w8-m2', 'w8-m3', 'w8-m4', 'w8-m5'].every((id) =>
        p.completedMissionIds.includes(id)
      ),
  },
  {
    id: 'grand-champion',
    name: 'Grand Robotics Legend',
    icon: '👑',
    friend: 'octy',
    description: 'Complete all 40 Clubhouse Robotics, Music & Voice Missions',
    quote: 'All four friends cheer: Hail Commander Ilse, Grand Robotics Legend! 👑',
    unlockCheck: (p) => p.completedMissionIds.length >= MISSIONS.length,
  },
];

export const BOT_HATS = [
  { id: '', label: 'No Hat', starsNeeded: 0 },
  { id: '🎀', label: 'Pink Bow', starsNeeded: 0 },
  { id: '👑', label: 'Gold Crown', starsNeeded: 25 },
  { id: '🎩', label: 'Magician Hat', starsNeeded: 50 },
  { id: '🎧', label: 'DJ Headphones', starsNeeded: 80 },
  { id: '🚀', label: 'Space Helmet', starsNeeded: 120 },
  { id: '🦄', label: 'Unicorn Horn', starsNeeded: 175 },
  { id: '🎸', label: 'Rockstar Star', starsNeeded: 240 },
  { id: '🧚', label: 'Fairy Wings', starsNeeded: 300 },
  { id: '🐱', label: 'Kitty Ears', starsNeeded: 350 },
  { id: '🦕', label: 'Dino Crest', starsNeeded: 400 },
  { id: '🧜', label: 'Mermaid Shell', starsNeeded: 450 },
  { id: '🦸', label: 'Superhero Mask', starsNeeded: 500 },
  { id: '🐉', label: 'Dragon Crown', starsNeeded: 550 },
  { id: '🌟', label: 'Grand Master', starsNeeded: 600 },
];

export const CHASSIS_SKINS: Array<{
  id: 'classic' | 'rainbow' | 'galaxy' | 'dino' | 'mermaid';
  label: string;
  icon: string;
  starsNeeded: number;
  previewClass: string;
}> = [
  { id: 'classic', label: 'Classic', icon: '🤖', starsNeeded: 0, previewClass: 'bg-[#e5f3ff] border-[#3898ec]' },
  { id: 'rainbow', label: 'Rainbow Spark', icon: '🌈', starsNeeded: 90, previewClass: 'bg-gradient-to-br from-[#ffe0e8] via-[#fff4c2] to-[#dcd4ff] border-[#7c68d8]' },
  { id: 'mermaid', label: 'Mermaid Aqua', icon: '🧜‍♀️', starsNeeded: 190, previewClass: 'bg-[#cffafe] border-[#06b6d4]' },
  { id: 'dino', label: 'Dino Emerald', icon: '🦕', starsNeeded: 290, previewClass: 'bg-[#dcfce7] border-[#16a34a]' },
  { id: 'galaxy', label: 'Starlight Galaxy', icon: '🌌', starsNeeded: 420, previewClass: 'bg-[#312e81] border-[#818cf8] text-white' },
];

export function getMissionCollectibles(mission: Mission | null) {
  if (!mission) {
    return [
      { id: 'free-1', x: 205, y: 160, icon: '⭐', label: 'Star 1' },
      { id: 'free-2', x: 280, y: 160, icon: '🧁', label: 'Cupcake' },
      { id: 'free-3', x: 280, y: 235, icon: '🌟', label: 'Bonus Star' },
    ];
  }
  if (mission.arenaSetup.collectibles?.length) return mission.arenaSetup.collectibles;
  // Auto-place fun rug targets for driving, geometry, sensor & rescue worlds!
  if (mission.worldId === 3) {
    return [
      { id: `${mission.id}-c1`, x: 200, y: 120, icon: '⭐', label: 'Corner Star' },
      { id: `${mission.id}-c2`, x: 265, y: 175, icon: '📦', label: 'Parcel' },
      { id: `${mission.id}-c3`, x: 185, y: 225, icon: '🌟', label: 'Finish Star' },
    ];
  }
  if (mission.worldId === 4 || mission.worldId === 5) {
    return [
      { id: `${mission.id}-c1`, x: 190, y: 160, icon: '⭐', label: 'Path Star' },
      { id: `${mission.id}-c2`, x: 255, y: 160, icon: '🧁', label: 'Treat' },
    ];
  }
  if (mission.worldId === 6 || mission.worldId === 7 || mission.worldId === 8) {
    return [
      { id: `${mission.id}-c1`, x: 210, y: 145, icon: '🎵', label: 'Music Star' },
      { id: `${mission.id}-c2`, x: 265, y: 200, icon: '🌟', label: 'Concert Star' },
    ];
  }
  return [];
}

const WORLD_EDUCATION: Record<number, { conceptLabel: string; learnFact: string }> = {
  1: {
    conceptLabel: 'KS2 Computing: Algorithms, Sequence & Timing',
    learnFact:
      'An algorithm is a precise ordered recipe! Computers run blocks from top to bottom — changing order or timing changes the whole light & sound show.',
  },
  2: {
    conceptLabel: 'KS2 Science & Music: Pitch, Frequency (Hz) & Pattern Loops',
    learnFact:
      'Musical notes are fast vibrations measured in Hertz (Hz)! Higher numbers like C5 (523 Hz) sound high and sparkly, while lower numbers sound deep.',
  },
  3: {
    conceptLabel: 'KS2 Maths & Computing: Angles (90°/120°), Distance & Loops',
    learnFact:
      'A square has 4 right angles (4 × 90° = 360° full turn) and a triangle turns 3 × 120° = 360°! Loops let engineers write compact, bug-free geometry code.',
  },
  4: {
    conceptLabel: 'KS2 Computing: Sensors, Selection (IF) & Echolocation',
    learnFact:
      'mBot’s ultrasonic eyes bounce high-pitched sound waves off toys just like a bat or dolphin — measuring echo time to calculate distance in centimetres!',
  },
  5: {
    conceptLabel: 'KS2 Science & Robotics: Infrared Reflection & Autonomous Safety',
    learnFact:
      'Black tape absorbs infrared light while a white floor reflects it back! Rescue robots combine sensors with loops to steer safely all by themselves.',
  },
  6: {
    conceptLabel: 'KS2 Computing: Decomposition & Combining Systems',
    learnFact:
      'Big inventions are built by breaking a goal into smaller parts (lights + music + sensors + loops) and testing each step one by one!',
  },
  7: {
    conceptLabel: 'KS2 Science: Sound Amplitude & Light Intensity',
    learnFact:
      'Real-world sensors output numbers from 0 to 1023. Engineers calibrate thresholds so sensors trigger reliably in both quiet bedrooms and sunny living rooms!',
  },
  8: {
    conceptLabel: 'KS2 Computing: Voice Recognition AI & Event Chains',
    learnFact:
      'Voice assistants convert sound waves into text words, match your secret keywords, and trigger multi-step robot actions over wireless Bluetooth!',
  },
};

export function getMissionEducation(mission: Mission): {
  conceptLabel: string;
  learnFact: string;
  steps: MissionStepCheck[];
} {
  const worldEdu = WORLD_EDUCATION[mission.worldId] ?? WORLD_EDUCATION[1];
  const conceptLabel = mission.conceptLabel || worldEdu.conceptLabel;
  const learnFact = mission.learnFact || worldEdu.learnFact;

  if (mission.checklist && mission.checklist.length > 0) {
    return { conceptLabel, learnFact, steps: mission.checklist };
  }

  // Generate tailored multi-step checklists for Worlds 1–6 & Bug Busters!
  const steps: MissionStepCheck[] = [];
  if (mission.isBugBuster) {
    steps.push(
      {
        id: 'inspect',
        label: 'Step 1: Spot what went wrong when running the starter code',
        check: (s) => s.allFlattenedBlocks.length >= 2,
      },
      {
        id: 'fix',
        label: 'Step 2: Fix the buggy blocks and test your repair',
        check: (s) => mission.evaluate(s).passed,
      }
    );
    return { conceptLabel: 'KS2 Computing: Debugging & Logical Reasoning', learnFact: 'Real programmers spend lots of time debugging! Watch which block highlights when the robot goes wrong, then fix one thing at a time.', steps };
  }

  if (mission.worldId === 1) {
    steps.push(
      {
        id: 'lights',
        label: 'Step 1: Program your glowing LED colours',
        check: (s) => s.ledColorsUsed.size >= 1,
      },
      {
        id: 'audio',
        label: 'Step 2: Add musical notes, song, or sound effect',
        check: (s) => s.notesPlayed >= 1 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1,
      },
      {
        id: 'goal',
        label: 'Step 3: Complete the full mission sequence!',
        check: (s) => mission.evaluate(s).passed,
      }
    );
  } else if (mission.worldId === 2) {
    steps.push(
      {
        id: 'notes',
        label: 'Step 1: Build the musical notes or melody blocks',
        check: (s) => s.notesPlayed >= 3 || s.songsPlayed.size >= 1,
      },
      {
        id: 'pattern',
        label: 'Step 2: Match the rhythm, melody, or musical loop',
        check: (s) => mission.evaluate(s).passed,
      },
      {
        id: 'flair',
        label: 'Step 3 (Bonus): Add glowing stage lights for 3-Star mastery!',
        check: (s) => s.ledColorsUsed.size >= 1 || mission.evaluate(s).passed,
      }
    );
  } else if (mission.worldId === 3) {
    steps.push(
      {
        id: 'drive',
        label: 'Step 1: Drive across the pilot track',
        check: (s) => s.distanceTravelledCm >= 35,
      },
      {
        id: 'geometry',
        label: 'Step 2: Add accurate turns or a Repeat geometry loop',
        check: (s) => s.totalTurnDegrees >= 60 || s.maxRepeatCount >= 3 || s.allFlattenedBlocks.some((b) => b.kind === 'move' && b.moveDir === 'backward'),
      },
      {
        id: 'complete',
        label: 'Step 3: Complete the full precision pilot route!',
        check: (s) => mission.evaluate(s).passed,
      }
    );
  } else if (mission.worldId === 4 || mission.worldId === 5) {
    steps.push(
      {
        id: 'sensor',
        label: 'Step 1: Add a Smart Sensor block (Ultrasonic, Light, or Black Tape)',
        check: (s) => s.usedSensorCondition.size >= 1,
      },
      {
        id: 'react',
        label: 'Step 2: Make mBot react with Lights, Sound, or Safe Braking',
        check: (s) =>
          s.ledColorsUsed.size >= 1 ||
          s.notesPlayed >= 1 ||
          s.sfxPlayed.size >= 1 ||
          s.stoppedNearToy ||
          s.stoppedOnBlackLine,
      },
      {
        id: 'goal',
        label: 'Step 3: Pass the full autonomous sensor test!',
        check: (s) => mission.evaluate(s).passed,
      }
    );
  } else {
    steps.push(
      {
        id: 'multi',
        label: 'Step 1: Combine Lights + Music/Sound',
        check: (s) => s.ledColorsUsed.size >= 1 && (s.notesPlayed + s.sfxPlayed.size + s.songsPlayed.size >= 1),
      },
      {
        id: 'motion',
        label: 'Step 2: Add Motion or a Repeat Loop',
        check: (s) => s.distanceTravelledCm >= 10 || s.totalTurnDegrees >= 45 || s.maxRepeatCount >= 2,
      },
      {
        id: 'finale',
        label: 'Step 3: Pass the Grand Concert Stage check!',
        check: (s) => mission.evaluate(s).passed,
      }
    );
  }

  return { conceptLabel, learnFact, steps };
}

export const BUG_BUSTER_MISSIONS: Mission[] = [
  {
    id: 'bug-dizzy-square',
    worldId: 3,
    order: 91,
    title: "Bug Buster: Enid's Dizzy Square!",
    host: 'enid',
    starsReward: 20,
    isBugBuster: true,
    story:
      'Uh oh! Enid tried to code mBot to drive a neat 4-sided square, but she accidentally put TWO turns in a row and only repeated 2 times! Spot the bug and fix her loop!',
    goalText: 'Fix the Repeat loop so it repeats 4 times with 1 Drive Forward + 1 Turn Right inside!',
    floorTip: 'Test the fixed square on your living-room carpet—does mBot return right back where it started?',
    hint: 'Change Repeat 2 → Repeat 4, and delete the extra Turn block so there is 1 Move + 1 Turn inside!',
    arenaSetup: {
      startX: 140,
      startY: 110,
      startAngleDeg: 0,
      toyProps: [{ id: 'enid', x: 310, y: 240 }],
      collectibles: [
        { id: 'bug-sq-1', x: 200, y: 110, icon: '⭐', label: 'Side 1' },
        { id: 'bug-sq-2', x: 200, y: 170, icon: '⭐', label: 'Side 2' },
      ],
    },
    starterBlocks: [
      {
        id: 'bug-sq-rep',
        kind: 'repeat',
        repeatCount: 2,
        children: [
          { id: 'bug-sq-m1', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1 },
          { id: 'bug-sq-t1', kind: 'turn', turnDir: 'right', speed: 'normal', seconds: 1 },
          { id: 'bug-sq-t2', kind: 'turn', turnDir: 'right', speed: 'normal', seconds: 1 },
        ],
      },
    ],
    evaluate: (s) => {
      const passed = s.maxRepeatCount >= 4 && s.distanceTravelledCm >= 70 && s.totalTurnDegrees >= 280 && s.totalTurnDegrees <= 460;
      return {
        passed,
        feedback: passed
          ? 'Bug squashed! Enid’s mBot drove a crisp, neat square without getting dizzy!'
          : 'Almost! Change Repeat to 4 and remove the extra Turn block inside the loop!',
      };
    },
  },
  {
    id: 'bug-backwards-siren',
    worldId: 1,
    order: 92,
    title: "Bug Buster: Chicky's Silent Siren!",
    host: 'chicky',
    starsReward: 20,
    isBugBuster: true,
    story:
      'Silly Chicky! She wanted a flashing Red & Blue rescue siren with a real siren sound, but she turned the LEDs OFF right away and forgot the Siren SFX!',
    goalText: 'Fix the program so it flashes at least 2 LED colours AND plays the Rescue Siren sound!',
    floorTip: 'Turn off the room lights and watch your real mBot flash like a rescue car!',
    hint: 'Add a second LED colour (like Sky Cyan or Fire Red) and add the Sound Effects → Rescue Siren block!',
    arenaSetup: {
      startX: 160,
      startY: 160,
      startAngleDeg: 0,
      roomDark: true,
      toyProps: [{ id: 'chicky', x: 285, y: 160 }],
    },
    starterBlocks: [
      { id: 'bug-sir-1', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
      { id: 'bug-sir-2', kind: 'ledOff' },
      { id: 'bug-sir-3', kind: 'wait', seconds: 0.5 },
    ],
    evaluate: (s) => {
      const passed = s.ledColorsUsed.size >= 2 && (s.sfxPlayed.has('siren') || s.notesPlayed >= 2);
      return {
        passed,
        feedback: passed
          ? 'Wee-ooo! Bug fixed — Chicky’s rescue siren is flashing and sounding loud and clear!'
          : 'Check the bug! Make sure mBot flashes 2 different LED colours and plays the Rescue Siren SFX!',
      };
    },
  },
  {
    id: 'bug-runaway-picnic',
    worldId: 4,
    order: 93,
    title: "Bug Buster: Lamby's Runaway Picnic!",
    host: 'lamby',
    starsReward: 20,
    isBugBuster: true,
    story:
      'Oh no! Lamby’s mBot drove BACKWARDS away from the picnic instead of using its ultrasonic eyes to stop gently in front of Lamby!',
    goalText: 'Replace the backwards Move with "Drive Until Friend Near" so mBot stops safely by Lamby + plays a happy chime!',
    floorTip: 'Put Lamby on the carpet 40 cm ahead of your real mBot and watch the ultrasonic brakes save the picnic!',
    hint: 'Delete the Backward block, add Sensors → Drive Until Friend Near, and add a Happy Chirp or Note!',
    arenaSetup: {
      startX: 90,
      startY: 160,
      startAngleDeg: 0,
      toyProps: [{ id: 'lamby', x: 280, y: 160 }],
      collectibles: [
        { id: 'bug-pic-1', x: 185, y: 160, icon: '🧁', label: 'Picnic Cake' },
      ],
    },
    starterBlocks: [
      { id: 'bug-pic-1', kind: 'move', moveDir: 'backward', speed: 'normal', seconds: 1 },
      { id: 'bug-pic-2', kind: 'led', ledSide: 'both', colorHex: '#22c55e', colorName: 'Emerald' },
    ],
    evaluate: (s) => {
      const passed = s.usedSensorCondition.has('obstacleNear') && (s.notesPlayed >= 1 || s.sfxPlayed.size >= 1 || s.songsPlayed.size >= 1);
      return {
        passed,
        feedback: passed
          ? 'Picnic saved! Bug busted — mBot braked gently right in front of Lamby!'
          : 'Swap the Backward block for "Drive Until Friend Near" and add a happy sound or note!',
      };
    },
  },
];

export const FLOOR_GAMES: FloorGameCard[] = [
  {
    id: 'fg-tunnel',
    title: 'Cardboard Cave Headlight Quest',
    icon: '📦',
    host: 'octy',
    starsReward: 15,
    itemsNeeded: ['1 cardboard box or chair blanket tunnel', 'Lamby waiting at the exit'],
    steps: [
      'Prop up a cardboard box or drape a blanket over two chairs to make a dark cave tunnel.',
      'Code mBot to drive slowly forward while checking "If Room is Dark" inside a Repeat loop.',
      'Watch mBot automatically switch on bright headlights and sing a tune inside the dark tunnel!',
    ],
    codingIdea: 'Repeat 6 → [ Drive Forward 0.5s + If Room is Dark → Snow White Lights + Note ]',
    starterBlocks: [
      {
        id: 'fg-tun-rep',
        kind: 'repeat',
        repeatCount: 6,
        children: [
          { id: 'fg-tun-m', kind: 'move', moveDir: 'forward', speed: 'gentle', seconds: 0.5 },
          {
            id: 'fg-tun-if',
            kind: 'ifSensor',
            condition: 'darkRoom',
            children: [
              { id: 'fg-tun-led', kind: 'led', ledSide: 'both', colorHex: '#f8fafc', colorName: 'Snow White' },
              { id: 'fg-tun-n', kind: 'note', noteName: 'G4', beats: 0.5 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'fg-bowling',
    title: 'Paper-Cup Musical Bowling!',
    icon: '🎳',
    host: 'enid',
    starsReward: 15,
    itemsNeeded: ['3 or 6 light paper/plastic cups', 'Chicky as the referee'],
    steps: [
      'Stack 3 or 6 paper cups in a pyramid 80 cm across the floor.',
      'Aim mBot carefully! Program a 3-note Traffic-Light countdown, then Turbo Forward for 2 seconds + Victory Fanfare!',
      'Count how many cups mBot bowls down in one strike!',
    ],
    codingIdea: 'Traffic-Light Notes → Drive Forward (Turbo, 2s) → Victory Fanfare!',
    starterBlocks: [
      { id: 'fg-b-1', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
      { id: 'fg-b-2', kind: 'note', noteName: 'C4', beats: 0.5 },
      { id: 'fg-b-3', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
      { id: 'fg-b-4', kind: 'note', noteName: 'E4', beats: 0.5 },
      { id: 'fg-b-5', kind: 'led', ledSide: 'both', colorHex: '#22c55e', colorName: 'Emerald' },
      { id: 'fg-b-6', kind: 'note', noteName: 'G4', beats: 0.5 },
      { id: 'fg-b-7', kind: 'move', moveDir: 'forward', speed: 'turbo', seconds: 2 },
      { id: 'fg-b-8', kind: 'sfx', sfx: 'victory' },
    ],
  },
  {
    id: 'fg-musical-statues',
    title: 'Family Musical Statues Spin!',
    icon: '🕺',
    host: 'chicky',
    starsReward: 15,
    itemsNeeded: ['Chicky, Enid, Octy, Lamby & family sitting in a circle'],
    steps: [
      'Place mBot in the middle of the carpet surrounded by people and plushies.',
      'Code mBot to glow Green, play a Jukebox Song, and Disco Spin — then suddenly flash Fire Red and Stop!',
      'Whoever mBot’s ultrasonic eyes point at when it turns Red gets to do a silly dance!',
    ],
    codingIdea: 'Emerald Light → Jukebox Song → Disco Spin → Stop → Fire Red Light + Horn!',
    starterBlocks: [
      { id: 'fg-ms-1', kind: 'led', ledSide: 'both', colorHex: '#22c55e', colorName: 'Emerald' },
      { id: 'fg-ms-2', kind: 'song', song: 'iceCreamVan' },
      { id: 'fg-ms-3', kind: 'turn', turnDir: 'spin', speed: 'normal', seconds: 2 },
      { id: 'fg-ms-4', kind: 'stop' },
      { id: 'fg-ms-5', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
      { id: 'fg-ms-6', kind: 'sfx', sfx: 'beepHorn' },
    ],
  },
  {
    id: 'fg-tape-maze',
    title: "Enid's Painter's-Tape Floor Maze",
    icon: '🗺️',
    host: 'enid',
    starsReward: 20,
    itemsNeeded: ['Masking/painter’s tape (or books as walls)', 'A ruler or tape measure'],
    steps: [
      'Lay out an L-shaped or Z-shaped corridor on the floor about 30 cm wide, with Octy at the finish.',
      'Measure each straight stretch in cm and estimate how many seconds mBot needs.',
      'Code the whole path in Free Lab and press Run on Real mBot — can it reach Octy hands-free without touching a wall?',
    ],
    codingIdea: 'Chain Forward + 90° Turn blocks, ending with Drive Until Friend Near → Ode to Joy!',
    starterBlocks: [
      { id: 'fg-mz-1', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
      { id: 'fg-mz-2', kind: 'turn', turnDir: 'right', speed: 'normal', seconds: 1 },
      { id: 'fg-mz-3', kind: 'driveUntil', condition: 'obstacleNear', distanceThresholdCm: 18, speed: 'gentle' },
      { id: 'fg-mz-4', kind: 'song', song: 'odeToJoy' },
    ],
  },
  {
    id: 'fg-air-band',
    title: 'Two-Hand Air-Piano Duet!',
    icon: '🎶',
    host: 'octy',
    starsReward: 15,
    itemsNeeded: ['Just your two hands and real mBot connected via Bluetooth/USB!'],
    steps: [
      'Load your Ultrasonic Music Box (Quest 4.4) or build a 3-zone distance loop (< 15 cm High Mi, < 30 cm Sol, Clear Low Do).',
      'Sit in front of mBot’s eyes and move a plushie closer and further like an orchestra conductor.',
      'Perform a hands-free robot concert for Mum or Dad!',
    ],
    codingIdea: 'Repeat 8 → [ If Friend Near 15cm → High Do, If Path Clear → Sol ]',
    starterBlocks: [
      {
        id: 'fg-ap-rep',
        kind: 'repeat',
        repeatCount: 8,
        children: [
          {
            id: 'fg-ap-if1',
            kind: 'ifSensor',
            condition: 'obstacleNear',
            distanceThresholdCm: 18,
            children: [
              { id: 'fg-ap-l1', kind: 'led', ledSide: 'both', colorHex: '#f46b87', colorName: 'Rose Pink' },
              { id: 'fg-ap-n1', kind: 'note', noteName: 'C5', beats: 0.5 },
            ],
          },
          {
            id: 'fg-ap-if2',
            kind: 'ifSensor',
            condition: 'pathClear',
            distanceThresholdCm: 18,
            children: [
              { id: 'fg-ap-l2', kind: 'led', ledSide: 'both', colorHex: '#38bdf8', colorName: 'Sky Cyan' },
              { id: 'fg-ap-n2', kind: 'note', noteName: 'G4', beats: 0.5 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'fg-plushie-taxi',
    title: 'Four-Stop Plushie Ice-Cream Taxi',
    icon: '🍦',
    host: 'lamby',
    starsReward: 20,
    itemsNeeded: ['Chicky, Enid, Octy & Lamby placed at 4 stations around the room'],
    steps: [
      'Open the Drive & Piano Cockpit and start the Slalom Stopwatch.',
      'Drive mBot to all 4 plushies in order — at each stop, play a different Jukebox Song for that friend!',
      'Stop the timer when you return home and try to beat your family record!',
    ],
    codingIdea: 'Use Live Drive & Piano + Jukebox Songs + Slalom Stopwatch!',
    starterBlocks: [
      { id: 'fg-tx-1', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
      { id: 'fg-tx-2', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
      { id: 'fg-tx-3', kind: 'song', song: 'iceCreamVan' },
      { id: 'fg-tx-4', kind: 'turn', turnDir: 'left', speed: 'normal', seconds: 1 },
      { id: 'fg-tx-5', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
      { id: 'fg-tx-6', kind: 'song', song: 'twinkle' },
    ],
  },
  {
    id: 'fg-clap-lamp-torch',
    title: 'Clap-Lamp & Torch-Chaser Showdown!',
    icon: '🔦',
    host: 'chicky',
    starsReward: 20,
    itemsNeeded: [
      'Makeblock Light & Sound Add-On Pack (Sound Sensor in Port 4 + optional 4-LED strip)',
      'A torch (flashlight) & a dimly lit living-room carpet',
    ],
    steps: [
      'Plug the Sound Sensor into Port 4 (and optional 4-LED strip into Port 1 in Parent Corner).',
      'Load the starter code in Free Lab and press Run on Real mBot!',
      'Clap your hands to make mBot flash and spin like a Cheeky Scorpion, then shine a torch at mBot to guide it across the rug!',
    ],
    codingIdea: 'Repeat 6 → [ If Loud Clap → Fire Red + Spin + Chime | If Room Bright → Sunny Gold + Drive Forward ]',
    starterBlocks: [
      {
        id: 'fg-ls-rep',
        kind: 'repeat',
        repeatCount: 6,
        children: [
          {
            id: 'fg-ls-clap',
            kind: 'ifSensor',
            condition: 'loudSound',
            children: [
              { id: 'fg-ls-l1', kind: 'led', ledSide: 'both', colorHex: '#ef4444', colorName: 'Fire Red' },
              { id: 'fg-ls-t1', kind: 'turn', turnDir: 'spin', speed: 'normal', seconds: 0.6 },
              { id: 'fg-ls-s1', kind: 'sfx', sfx: 'happyChirp' },
            ],
          },
          {
            id: 'fg-ls-torch',
            kind: 'ifSensor',
            condition: 'brightRoom',
            children: [
              { id: 'fg-ls-l2', kind: 'led', ledSide: 'both', colorHex: '#facc15', colorName: 'Sunny Gold' },
              { id: 'fg-ls-m1', kind: 'move', moveDir: 'forward', speed: 'gentle', seconds: 0.6 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'fg-magic-word-relay',
    title: 'Say the Magic Word Voice Relay!',
    icon: '🎙️',
    host: 'octy',
    starsReward: 20,
    itemsNeeded: [
      'Your Chromebook microphone + real mBot connected via Bluetooth',
      'Plushies lined up as checkpoints across the living-room carpet',
    ],
    steps: [
      'Load the starter Voice Relay code in Free Lab and press Run on Real mBot!',
      'Stand at Checkpoint 1 and call out "GO!" so mBot drives forward to the next buddy.',
      'Call out "SPIN!" for a rainbow victory twirl, then call "MUSIC!" to play Ode to Joy!',
    ],
    codingIdea: 'Wait Until I Say "go" → Drive Forward → Wait Until I Say "spin" → Spin → Wait Until I Say "music" → Song!',
    starterBlocks: [
      { id: 'fg-vr-w1', kind: 'waitWord', triggerWord: 'go' },
      { id: 'fg-vr-l1', kind: 'led', ledSide: 'both', colorHex: '#22c55e', colorName: 'Emerald' },
      { id: 'fg-vr-m1', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
      { id: 'fg-vr-w2', kind: 'waitWord', triggerWord: 'spin' },
      { id: 'fg-vr-l2', kind: 'led', ledSide: 'both', colorHex: '#f46b87', colorName: 'Rose Pink' },
      { id: 'fg-vr-t1', kind: 'turn', turnDir: 'spin', speed: 'normal', seconds: 1.5 },
      { id: 'fg-vr-w3', kind: 'waitWord', triggerWord: 'music' },
      { id: 'fg-vr-s1', kind: 'song', song: 'odeToJoy' },
    ],
  },
];
