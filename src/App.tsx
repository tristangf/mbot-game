import { useEffect, useState } from 'react';
import {
  Award,
  Bluetooth,
  CheckCircle2,
  Flame,
  Gamepad2,
  Heart,
  Map,
  Play,
  Sparkles,
  Tent,
  Trash2,
  Usb,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { ConnectionModal } from './components/ConnectionModal';
import { FloorGames } from './components/FloorGames';
import { LiveCockpit } from './components/LiveCockpit';
import { MissionStudio } from './components/MissionStudio';
import { RobotPetMode } from './components/RobotPetMode';
import { StickerBook } from './components/StickerBook';
import {
  BUG_BUSTER_MISSIONS,
  cloneBlocks,
  FRIEND_LIST,
  MISSIONS,
  TOY_FRIENDS,
  WORLDS,
} from './data/curriculum';
import { sanitizeCalibrationPorts } from './data/sensorPresets';
import { MbotHardwareDriver } from './lib/mbotHardware';
import { setPreferredVoiceName, speakUkAloud } from './lib/soundAndSpeech';
import type {
  BlockItem,
  ConnectionMode,
  FloorGameCard,
  LiveBotState,
  MbotCalibration,
  Mission,
  UserProgress,
} from './types';

const STORAGE_PROGRESS_KEY = 'ilse_mbot_clubhouse_progress_v1';
const STORAGE_CAL_KEY = 'ilse_mbot_clubhouse_calibration_v1';

const DEFAULT_CALIBRATION: MbotCalibration = {
  botName: 'Sparky mBot',
  commanderName: 'Ilse',
  chassisColor: 'blue',
  botHat: '🎀',
  swapMotors: false,
  invertLeft: false,
  invertRight: false,
  ultrasonicPort: 3,
  linePort: 2,
  lightPort: 6,
  simAudio: true,
  voiceEnabled: true,
};

const DEFAULT_PROGRESS: UserProgress = {
  stars: 0,
  completedMissionIds: [],
  savedInventions: [],
  petHappiness: 35,
  cockpitVisits: 0,
  realBotConnectedEver: false,
  unlockedHats: ['🎀'],
};

type ActiveTab = 'map' | 'studio' | 'cockpit' | 'floor' | 'pet' | 'stickers';

const FRIEND_QUOTES = [
  { friend: 'chicky' as const, text: '“Ready to make your mBot sing and sparkle, Ilse?” — Chicky ✨' },
  { friend: 'enid' as const, text: '“Let’s steer crisp corners and slalom around the rug!” — Enid 🏁' },
  { friend: 'octy' as const, text: '“Ultrasonic bat-eyes ready for super science!” — Octy 🐙' },
  { friend: 'lamby' as const, text: '“Gentle brakes keep every plushie safe and cosy!” — Lamby 🐑' },
];

export function App() {
  const [calibration, setCalibration] = useState<MbotCalibration>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CAL_KEY);
      return raw
        ? sanitizeCalibrationPorts({ ...DEFAULT_CALIBRATION, ...JSON.parse(raw) })
        : DEFAULT_CALIBRATION;
    } catch {
      return DEFAULT_CALIBRATION;
    }
  });

  const [progress, setProgress] = useState<UserProgress>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
      return raw ? { ...DEFAULT_PROGRESS, ...JSON.parse(raw) } : DEFAULT_PROGRESS;
    } catch {
      return DEFAULT_PROGRESS;
    }
  });

  const [tab, setTab] = useState<ActiveTab>('map');
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [loadedInventionBlocks, setLoadedInventionBlocks] = useState<BlockItem[] | undefined>(
    undefined
  );
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [connectModalView, setConnectModalView] = useState<'connect' | 'wiring'>('connect');
  const openConnectModal = (view: 'connect' | 'wiring' = 'connect') => {
    setConnectModalView(view);
    setConnectModalOpen(true);
  };
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('disconnected');
  const [deviceLabel, setDeviceLabel] = useState('');
  const [quoteIdx, setQuoteIdx] = useState(0);

  const [botState, setBotState] = useState<LiveBotState>({
    leftSpeed: 0,
    rightSpeed: 0,
    leftLed: { r: 0, g: 0, b: 0 },
    rightLed: { r: 0, g: 0, b: 0 },
    buzzerHz: 0,
    ultrasonicCm: 65,
    lineValue: 3,
    lightLevel: 800,
    soundLevel: 75,
    buttonPressed: false,
    x: 120,
    y: 160,
    angleDeg: 0,
    trail: [],
  });

  const [studioKey, setStudioKey] = useState(0);
  const [brownoutAlert, setBrownoutAlert] = useState(false);

  const [hardware] = useState(
    () =>
      new MbotHardwareDriver(
        calibration,
        (snap) => {
          setBotState((prev) => ({
            ...prev,
            ultrasonicCm: snap.ultrasonicCm ?? prev.ultrasonicCm,
            lineValue: snap.lineValue ?? prev.lineValue,
            lightLevel: snap.lightLevel ?? prev.lightLevel,
            lightRightLevel: snap.lightRightLevel ?? prev.lightRightLevel,
            soundLevel: snap.soundLevel ?? prev.soundLevel,
            buttonPressed: snap.buttonPressed ?? prev.buttonPressed,
          }));
        },
        (mode, label) => {
          setConnectionMode(mode);
          setDeviceLabel(label);
          if (mode !== 'disconnected') {
            setBrownoutAlert(false);
            setProgress((prev) => ({ ...prev, realBotConnectedEver: true }));
          }
        },
        () => {
          setBrownoutAlert(true);
        }
      )
  );

  useEffect(() => {
    setPreferredVoiceName(calibration.preferredVoiceName);
    hardware.setCalibration(calibration);
  }, [hardware, calibration]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CAL_KEY, JSON.stringify(calibration));
    } catch {
      // ignore storage quota errors
    }
  }, [calibration]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  const updateCalibration = (patch: Partial<MbotCalibration>) => {
    setCalibration((prev) => sanitizeCalibrationPorts({ ...prev, ...patch }));
  };

  const [todayKey] = useState(() => new Date().toISOString().slice(0, 10));
  const dailyMission = (() => {
    let hash = 0;
    for (let i = 0; i < todayKey.length; i++) {
      hash = (hash * 31 + todayKey.charCodeAt(i)) % MISSIONS.length;
    }
    return MISSIONS[Math.abs(hash) % MISSIONS.length];
  })();

  const handleMissionCompleted = (mission: Mission, earnedStars = 1) => {
    setProgress((prev) => {
      const firstTime = !prev.completedMissionIds.includes(mission.id);
      const isDailyBonus = mission.id === dailyMission.id && prev.dailyCompletedDate !== todayKey;
      const prevBestStars = prev.missionStars?.[mission.id] || 0;
      const starUpgradeBonus = !firstTime && earnedStars > prevBestStars ? (earnedStars - prevBestStars) * 5 : 0;

      if (!firstTime && !isDailyBonus && starUpgradeBonus === 0) {
        return prev;
      }
      const nextCompleted = firstTime
        ? [...prev.completedMissionIds, mission.id]
        : prev.completedMissionIds;
      const bonusStars =
        (firstTime ? mission.starsReward : 0) +
        (isDailyBonus ? 10 : 0) +
        starUpgradeBonus;
      return {
        ...prev,
        stars: prev.stars + bonusStars,
        completedMissionIds: nextCompleted,
        missionStars: {
          ...(prev.missionStars || {}),
          [mission.id]: Math.max(prevBestStars, earnedStars),
        },
        dailyCompletedDate: isDailyBonus ? todayKey : prev.dailyCompletedDate,
        dailyStreak: isDailyBonus ? (prev.dailyStreak || 0) + 1 : prev.dailyStreak,
      };
    });
  };

  const handleCompleteFloorGame = (card: FloorGameCard) => {
    setProgress((prev) => {
      const doneList = prev.completedFloorGameIds || [];
      if (doneList.includes(card.id)) return prev;
      return {
        ...prev,
        stars: prev.stars + card.starsReward,
        completedFloorGameIds: [...doneList, card.id],
      };
    });
  };

  const handleSaveInvention = (title: string, blocks: BlockItem[]) => {
    setProgress((prev) => ({
      ...prev,
      stars: prev.savedInventions.length === 0 ? prev.stars + 10 : prev.stars,
      savedInventions: [
        {
          id: `inv_${Date.now()}`,
          title,
          createdAt: new Date().toLocaleDateString('en-GB'),
          host: selectedMission?.host || 'octy',
          blocks: cloneBlocks(blocks),
        },
        ...prev.savedInventions,
      ],
    }));
  };

  const handleDeleteInvention = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      savedInventions: prev.savedInventions.filter((inv) => inv.id !== id),
    }));
  };

  const openMission = (m: Mission | null, customBlocks?: BlockItem[]) => {
    setSelectedMission(m);
    setLoadedInventionBlocks(customBlocks);
    setStudioKey((k) => k + 1);
    setTab('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeQuote = FRIEND_QUOTES[quoteIdx % FRIEND_QUOTES.length];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="max-w-6xl w-full mx-auto px-4 py-4 md:py-6 flex-1 flex flex-col gap-5">
        {/* Top Clubhouse Navigation Pill Bar */}
        <header className="bg-white/90 backdrop-blur-md border-2 border-[#eee6dc] rounded-full px-3.5 py-2.5 shadow-sm flex items-center justify-between gap-2.5 flex-wrap">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setTab('map')}
            className="flex items-center gap-2.5 text-left pl-1"
          >
            <div className="w-10 h-10 rounded-full bg-[#f3f0ff] border-2 border-[#c4b5fd] flex items-center justify-center text-lg">
              {calibration.botHat || '🤖'}
            </div>
            <div>
              <div className="font-black text-sm md:text-base text-[#25304a] leading-tight">
                {calibration.commanderName}&apos;s mBot Clubhouse
              </div>
              <div className="text-[11px] font-bold text-[#6d7891]">
                Robotics Adventures with Chicky, Enid, Octy &amp; Lamby
              </div>
            </div>
          </button>

          {/* Center Navigation Tabs */}
          <nav className="flex items-center gap-1.5 flex-wrap" aria-label="Main sections">
            {(
              [
                { id: 'map', label: 'Worlds', icon: Map },
                { id: 'studio', label: 'Free Lab', icon: Wrench },
                { id: 'cockpit', label: 'Drive & Piano', icon: Gamepad2 },
                { id: 'floor', label: 'Floor Games', icon: Tent },
                { id: 'pet', label: 'Robot Pet', icon: Heart },
                { id: 'stickers', label: 'Stickers', icon: Award },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive =
                tab === item.id && !(item.id === 'studio' && selectedMission !== null && tab !== 'studio');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'studio') {
                      openMission(null);
                    } else {
                      setTab(item.id);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition ${
                    isActive
                      ? 'bg-[#7c68d8] text-white shadow-xs'
                      : 'bg-[#fbf8f4] text-[#25304a] hover:bg-[#efe9e0]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Status Pills: Sound, Stars, Connect mBot */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateCalibration({
                  simAudio: !calibration.simAudio,
                  voiceEnabled: !calibration.simAudio,
                })
              }
              className="p-2 rounded-full bg-[#fbf8f4] border border-[#e5dcd2] text-[#25304a]"
              title={calibration.simAudio ? 'Sound & UK Voice On' : 'Muted'}
            >
              {calibration.simAudio ? (
                <Volume2 className="w-4 h-4 text-[#7c68d8]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#9ca3af]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('stickers')}
              className="px-3 py-1.5 rounded-full bg-[#fff4db] border border-[#f8cc71] text-xs font-black text-[#92400e]"
            >
              ⭐ {progress.stars}
            </button>

            <button
              type="button"
              onClick={() => openConnectModal('wiring')}
              className="px-3 py-1.5 rounded-full bg-[#eef6ff] border border-[#93c5fd] text-xs font-black text-[#1d4ed8] hover:bg-[#dbeafe] transition"
              title="mBot Sensor Wiring Diagrams & Configurations"
            >
              🔌 Wiring
            </button>

            <button
              type="button"
              onClick={() => openConnectModal('connect')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border-2 transition ${
                connectionMode !== 'disconnected'
                  ? 'bg-[#e6faf3] border-[#34d399] text-[#065f46]'
                  : 'bg-[#f46b87] border-[#f46b87] text-white hover:bg-[#d94867]'
              }`}
            >
              {connectionMode === 'bluetooth' ? (
                <Bluetooth className="w-3.5 h-3.5" />
              ) : connectionMode === 'usb' ? (
                <Usb className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {connectionMode !== 'disconnected'
                  ? `${calibration.botName} Ready`
                  : 'Connect mBot'}
              </span>
            </button>
          </div>
        </header>

        {brownoutAlert && (
          <div className="rounded-3xl bg-[#fff4e6] border-2 border-[#f59e0b] px-4 py-3 shadow-sm flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs sm:text-sm font-extrabold text-[#92400e]">
              🔋 Looks like {calibration.botName} disconnected right as the wheels started—the AA batteries might be getting low! Try fresh batteries, then reconnect.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConnectModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#f59e0b] text-white text-xs font-black hover:bg-[#d97706]"
              >
                Reconnect
              </button>
              <button
                type="button"
                onClick={() => setBrownoutAlert(false)}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-[#f5d08a] text-xs font-extrabold text-[#92400e]"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* ===================== TAB 1: HOME WORLDS MAP ===================== */}
        {tab === 'map' && (
          <div className="flex flex-col gap-5">
            {/* Hero Welcome Card with All 4 Toy Friends */}
            <section className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 md:p-6 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-7 flex flex-col gap-3">
                <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#f3f0ff] text-[#5643c7] text-xs font-extrabold">
                  <span>🤖 Makeblock mBot v1</span>
                  <span>•</span>
                  <span>
                    {progress.completedMissionIds.length} / {MISSIONS.length} Quests Completed
                  </span>
                </div>

                <h1 className="text-2xl md:text-3xl font-black text-[#25304a] leading-tight">
                  Welcome back, Commander {calibration.commanderName}! ✨
                </h1>

                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (quoteIdx + 1) % FRIEND_QUOTES.length;
                    setQuoteIdx(nextIdx);
                    speakUkAloud(FRIEND_QUOTES[nextIdx].text, calibration.voiceEnabled);
                  }}
                  className="self-start text-left rounded-2xl bg-[#fff9f2] border-2 border-[#eee6dc] hover:border-[#c4b5fd] px-4 py-2.5 text-xs md:text-sm font-extrabold text-[#5643c7] transition"
                >
                  {activeQuote.text} <span className="text-[11px] text-[#6d7891]">(Tap!)</span>
                </button>

                <div className="flex items-center gap-2.5 flex-wrap pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const nextUnfinished =
                        MISSIONS.find((m) => !progress.completedMissionIds.includes(m.id)) ||
                        MISSIONS[0];
                      openMission(nextUnfinished);
                    }}
                    className="px-5 py-3 rounded-2xl bg-[#f46b87] hover:bg-[#d94867] text-white font-black text-sm shadow-sm flex items-center gap-2 transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {progress.completedMissionIds.length === 0
                      ? 'Start First Mission!'
                      : 'Continue Next Mission'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openMission(null)}
                    className="px-4 py-3 rounded-2xl bg-[#f3f0ff] hover:bg-[#e5deff] text-[#5643c7] font-extrabold text-sm transition"
                  >
                    🧪 Open Free Robot Lab
                  </button>
                </div>
              </div>

              {/* Four Toy Buddies Lineup */}
              <div className="md:col-span-5 flex flex-col items-center">
                <div className="grid grid-cols-4 gap-2 w-full">
                  {FRIEND_LIST.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => speakUkAloud(f.cheer, calibration.voiceEnabled)}
                      className="rounded-2xl p-2 border-2 flex flex-col items-center hover:-translate-y-1 transition"
                      style={{
                        backgroundColor: f.softBg,
                        borderColor: `${f.color}40`,
                      }}
                    >
                      <img
                        src={f.gif}
                        alt={f.name}
                        className="w-16 h-16 object-contain"
                      />
                      <span className="font-black text-xs text-[#25304a] mt-1">
                        {f.name}
                      </span>
                      <span className="text-[10px] font-bold text-[#6d7891] text-center leading-tight">
                        {f.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Daily Robot Challenge Card */}
            <section className="rounded-3xl border-2 border-[#f8cc71] bg-gradient-to-r from-[#fff9e6] to-[#fff1f5] p-4 shadow-xs flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <img
                  src={TOY_FRIENDS[dailyMission.host].pose}
                  alt={TOY_FRIENDS[dailyMission.host].name}
                  className="w-12 h-12 object-contain bg-white rounded-2xl p-1 border border-[#f8cc71]"
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#f59e0b] text-white">
                      🌟 Today&apos;s Daily Robot Challenge
                    </span>
                    {(progress.dailyStreak || 0) > 0 && (
                      <span className="text-xs font-black text-[#d94867] flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 fill-current" />
                        {progress.dailyStreak} Day Streak!
                      </span>
                    )}
                  </div>
                  <div className="font-black text-sm md:text-base text-[#25304a] mt-0.5">
                    {dailyMission.title}{' '}
                    <span className="text-xs font-bold text-[#6d7891]">
                      — with {TOY_FRIENDS[dailyMission.host].name}
                    </span>
                  </div>
                </div>
              </div>

              {progress.dailyCompletedDate === todayKey ? (
                <span className="px-4 py-2 rounded-2xl bg-[#d1fae5] text-[#065f46] text-xs font-black flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Daily +10⭐ Bonus Earned!
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => openMission(dailyMission)}
                  className="px-4 py-2 rounded-2xl bg-[#7c68d8] hover:bg-[#6954c9] text-white text-xs font-black shadow-xs transition"
                >
                  Play Daily Quest (+10⭐ Bonus!) ➔
                </button>
              )}
            </section>

            {/* Saved Inventions Shelf (if Ilse has saved any custom creations) */}
            {progress.savedInventions.length > 0 && (
              <section className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm">
                <h2 className="font-black text-lg text-[#25304a] mb-3">
                  🛠️ {calibration.commanderName}&apos;s Saved Robot Inventions
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {progress.savedInventions.map((inv) => {
                    const f = TOY_FRIENDS[inv.host];
                    return (
                      <div
                        key={inv.id}
                        className="rounded-2xl bg-[#fbf8f4] border-2 border-[#e5dcd2] p-3.5 flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => openMission(null, inv.blocks)}
                          className="flex items-center gap-2.5 text-left flex-1"
                        >
                          <img src={f.pose} alt={f.name} className="w-10 h-10 object-contain" />
                          <div>
                            <div className="font-black text-sm text-[#25304a]">{inv.title}</div>
                            <div className="text-[11px] font-bold text-[#6d7891]">
                              {inv.blocks.length} blocks • Saved {inv.createdAt}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInvention(inv.id)}
                          className="p-1.5 rounded-lg text-[#9ca3af] hover:text-[#d94867]"
                          title="Delete saved invention"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Bug Buster "Fix the Silly Robot!" Puzzles */}
            <section className="bg-gradient-to-r from-[#fff4e6] via-white to-[#ffeef4] rounded-3xl border-2 border-[#f8cc71] p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#c2410c]">
                    🐛 Fix the Silly Broken Robot!
                  </span>
                  <h2 className="text-lg font-black text-[#25304a]">
                    Bug Buster Detective Challenges
                  </h2>
                  <p className="text-xs font-bold text-[#6d7891]">
                    Watch the goofy broken code run first, spot the bug, and fix it for +20⭐!
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {BUG_BUSTER_MISSIONS.map((bm) => {
                  const done = progress.completedMissionIds.includes(bm.id);
                  const bestStars = progress.missionStars?.[bm.id] || (done ? 1 : 0);
                  const f = TOY_FRIENDS[bm.host];
                  return (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => openMission(bm)}
                      className={`rounded-2xl border-2 p-3.5 text-left flex flex-col justify-between gap-2 transition hover:-translate-y-0.5 ${
                        done
                          ? 'bg-[#e6faf3] border-[#6ee7b7]'
                          : 'bg-white border-[#f3d8a0] hover:border-[#f46b87]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#c2410c]">
                          {f.emoji} {f.name}
                        </span>
                        <span className="text-xs font-black text-[#92400e]">
                          {bestStars > 0 ? '⭐'.repeat(bestStars) : `+${bm.starsReward}⭐`}
                        </span>
                      </div>
                      <div className="font-black text-sm text-[#25304a] leading-snug">
                        {bm.title.replace(/^Bug Buster:\s*/, '')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 5 Progressive Learning Worlds */}
            <div className="flex flex-col gap-4">
              {WORLDS.map((world) => {
                const worldMissions = MISSIONS.filter((m) => m.worldId === world.id);
                const doneCount = worldMissions.filter((m) =>
                  progress.completedMissionIds.includes(m.id)
                ).length;
                const host = TOY_FRIENDS[world.host];

                return (
                  <section
                    key={world.id}
                    className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={host.gif}
                          alt={host.name}
                          className="w-14 h-14 rounded-2xl object-contain p-1 border-2"
                          style={{
                            backgroundColor: host.softBg,
                            borderColor: `${host.color}55`,
                          }}
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full text-[#25304a]"
                              style={{ backgroundColor: world.badgeColor }}
                            >
                              World {world.id} • {world.conceptTag}
                            </span>
                            <span className="text-xs font-extrabold text-[#158062]">
                              {doneCount}/{worldMissions.length} Done
                            </span>
                          </div>
                          <h2 className="text-lg md:text-xl font-black text-[#25304a] mt-0.5">
                            {world.icon} {world.title}
                          </h2>
                          <p className="text-xs font-bold text-[#6d7891]">{world.subtitle}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {worldMissions.map((m) => {
                        const completed = progress.completedMissionIds.includes(m.id);
                        const mFriend = TOY_FRIENDS[m.host];
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => openMission(m)}
                            className={`rounded-2xl border-2 p-3.5 text-left flex flex-col justify-between gap-3 transition hover:-translate-y-0.5 hover:shadow-md ${
                              completed
                                ? 'bg-[#f4fdf9] border-[#6ee7b7]'
                                : 'bg-[#fffcf9] border-[#eae0d5] hover:border-[#7c68d8]'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1.5 mb-1.5">
                                <span className="text-[11px] font-extrabold text-[#6d7891] flex items-center gap-1">
                                  <span>Quest {world.id}.{m.order}</span>
                                  {m.isMusicQuest && (
                                    <span
                                      className="px-1.5 py-0.5 rounded-full bg-[#ffe9f0] text-[#d94867] text-[10px]"
                                      title="Musical Mission!"
                                    >
                                      🎵
                                    </span>
                                  )}
                                </span>
                                {completed ? (
                                  <span className="px-2 py-0.5 rounded-full bg-[#d1fae5] text-[#065f46] text-[11px] font-extrabold flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" />{' '}
                                    {'⭐'.repeat(progress.missionStars?.[m.id] || 1)}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-[#fff4db] text-[#92400e] text-[11px] font-extrabold">
                                    +{m.starsReward}⭐
                                  </span>
                                )}
                              </div>
                              <h3 className="font-black text-sm text-[#25304a] leading-snug">
                                {m.title}
                              </h3>
                              <p className="text-xs font-medium text-[#6d7891] mt-1 line-clamp-2">
                                {m.goalText}
                              </p>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-black/5">
                              <span className="text-[11px] font-extrabold text-[#5643c7]">
                                {mFriend.emoji} With {mFriend.name}
                              </span>
                              <span className="text-xs font-black text-[#f46b87]">
                                {completed ? 'Replay ➔' : 'Play ➔'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {/* ===================== TAB 2: MISSION & FREE BLOCK STUDIO ===================== */}
        {tab === 'studio' && (
          <MissionStudio
            key={`${selectedMission?.id || 'free'}_${studioKey}`}
            mission={selectedMission}
            initialBlocks={loadedInventionBlocks}
            completedMissionIds={progress.completedMissionIds}
            calibration={calibration}
            onUpdateCalibration={updateCalibration}
            hardware={hardware}
            connectionMode={connectionMode}
            botState={botState}
            setBotState={setBotState}
            onMissionCompleted={handleMissionCompleted}
            onSelectMission={(m) => openMission(m)}
            onSaveInvention={handleSaveInvention}
            savedInventions={progress.savedInventions}
            onOpenConnectModal={() => setConnectModalOpen(true)}
            onBackToMap={() => setTab('map')}
          />
        )}

        {/* ===================== TAB 3: LIVE COMMANDER COCKPIT ===================== */}
        {tab === 'cockpit' && (
          <LiveCockpit
            calibration={calibration}
            onUpdateCalibration={updateCalibration}
            hardware={hardware}
            connectionMode={connectionMode}
            botState={botState}
            setBotState={setBotState}
            onOpenConnectModal={() => setConnectModalOpen(true)}
            onSendSongToStudio={(songBlocks) => openMission(null, songBlocks)}
          />
        )}

        {/* ===================== TAB 3B: LIVING-ROOM FLOOR GAMES ===================== */}
        {tab === 'floor' && (
          <FloorGames
            completedFloorIds={progress.completedFloorGameIds || []}
            calibration={calibration}
            hardware={hardware}
            connectionMode={connectionMode}
            botState={botState}
            bowlingBest={progress.bowlingBest || 0}
            onUpdateBowlingBest={(pins) =>
              setProgress((prev) => ({
                ...prev,
                bowlingBest: Math.max(prev.bowlingBest || 0, pins),
              }))
            }
            onCompleteFloorGame={handleCompleteFloorGame}
            onOpenFreeLab={(starterBlocks) => openMission(null, starterBlocks)}
            onOpenWiring={() => openConnectModal('wiring')}
          />
        )}

        {/* ===================== TAB 4: ROBOT PET MODE ===================== */}
        {tab === 'pet' && (
          <RobotPetMode
            calibration={calibration}
            hardware={hardware}
            connectionMode={connectionMode}
            botState={botState}
            petHappiness={progress.petHappiness}
            simonBest={progress.simonBest || 0}
            onBoostHappiness={(delta) =>
              setProgress((prev) => ({
                ...prev,
                petHappiness: Math.min(100, prev.petHappiness + delta),
              }))
            }
            onSimonWin={(score) =>
              setProgress((prev) => ({
                ...prev,
                simonBest: Math.max(prev.simonBest || 0, score),
                stars: score >= 3 && score > (prev.simonBest || 0) ? prev.stars + 5 : prev.stars,
              }))
            }
            onOpenConnectModal={() => setConnectModalOpen(true)}
          />
        )}

        {/* ===================== TAB 5: STICKERS & WARDROBE ===================== */}
        {tab === 'stickers' && (
          <StickerBook
            progress={progress}
            calibration={calibration}
            onUpdateCalibration={updateCalibration}
          />
        )}
      </div>

      {/* USB & Bluetooth Chromebook Connection Modal */}
      <ConnectionModal
        isOpen={connectModalOpen}
        view={connectModalView}
        onChangeView={setConnectModalView}
        onClose={() => setConnectModalOpen(false)}
        hardware={hardware}
        connectionMode={connectionMode}
        deviceLabel={deviceLabel}
        botState={botState}
        calibration={calibration}
        onUpdateCalibration={updateCalibration}
        progress={progress}
        onImportProgress={(next) => setProgress(next)}
      />
    </div>
  );
}

export default App;
