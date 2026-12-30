import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookmarkPlus,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Volume2,
} from 'lucide-react';
import {
  BUG_BUSTER_MISSIONS,
  cloneBlocks,
  getMissionCollectibles,
  getMissionEducation,
  makeBlockId,
  MISSIONS,
  TOY_FRIENDS,
} from '../data/curriculum';
import type { MbotHardwareDriver } from '../lib/mbotHardware';
import {
  computeGhostPath,
  computeMissionStars,
  computeVirtualSensors,
  DEFAULT_SENSOR_THRESHOLDS,
  executeBlockProgram,
  LED_PALETTE,
} from '../lib/programRunner';
import {
  JUKEBOX_SONGS,
  NOTE_FREQUENCIES,
  playSimTone,
  SFX_SEQUENCES,
  speakUkAloud,
} from '../lib/soundAndSpeech';
import { DEFAULT_VOICE_WORDS, matchSpokenWord } from '../lib/voiceCommands';
import type {
  ArenaToyProp,
  BlockItem,
  ConnectionMode,
  LedSide,
  LiveBotState,
  MbotCalibration,
  Mission,
  MissionCheckSummary,
  MoveDirection,
  SavedInvention,
  SensorCondition,
  SfxKind,
  SongKind,
  SpeedPreset,
  StartTrigger,
  TurnDirection,
} from '../types';
import { SensorTunerPanel } from './SensorTunerPanel';
import { VirtualArena } from './VirtualArena';

interface SpeechRecResultLike {
  0: { transcript: string };
}
interface SpeechRecEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecResultLike>;
}
interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecCtor = new () => SpeechRecInstance;

interface MissionStudioProps {
  mission: Mission | null; // null = Free-Build Sandbox Studio!
  initialBlocks?: BlockItem[];
  completedMissionIds: string[];
  calibration: MbotCalibration;
  onUpdateCalibration: (patch: Partial<MbotCalibration>) => void;
  hardware: MbotHardwareDriver;
  connectionMode: ConnectionMode;
  botState: LiveBotState;
  setBotState: React.Dispatch<React.SetStateAction<LiveBotState>>;
  onMissionCompleted: (mission: Mission, earnedStars?: number) => void;
  onSelectMission: (mission: Mission | null) => void;
  onSaveInvention: (title: string, blocks: BlockItem[]) => void;
  savedInventions: SavedInvention[];
  onOpenConnectModal: () => void;
  onBackToMap: () => void;
}

type PaletteTab = 'move' | 'light' | 'sound' | 'loop' | 'sensor';

export const MissionStudio: React.FC<MissionStudioProps> = ({
  mission,
  initialBlocks,
  completedMissionIds,
  calibration,
  onUpdateCalibration,
  hardware,
  connectionMode,
  botState,
  setBotState,
  onMissionCompleted,
  onSelectMission,
  onSaveInvention,
  savedInventions,
  onOpenConnectModal,
  onBackToMap,
}) => {
  const [blocks, setBlocks] = useState<BlockItem[]>(() =>
    initialBlocks
      ? cloneBlocks(initialBlocks)
      : mission
        ? cloneBlocks(mission.starterBlocks)
        : [
            {
              id: makeBlockId(),
              kind: 'led',
              ledSide: 'both',
              colorHex: '#f46b87',
              colorName: 'Rose Pink',
            },
            {
              id: makeBlockId(),
              kind: 'move',
              moveDir: 'forward',
              speed: 'normal',
              seconds: 1,
            },
          ]
  );

  const [paletteTab, setPaletteTab] = useState<PaletteTab>(() =>
    mission?.worldId === 7 || mission?.worldId === 8
      ? 'sensor'
      : mission?.isMusicQuest
        ? 'sound'
        : 'move'
  );
  // null = add to top-level program; string = add inside container block with that ID
  const [targetContainerId, setTargetContainerId] = useState<string | null>(null);

  const [toyProps, setToyProps] = useState<ArenaToyProp[]>(
    () =>
      mission?.arenaSetup.toyProps || [
        { id: 'chicky', x: 280, y: 100 },
        { id: 'lamby', x: 280, y: 220 },
      ]
  );
  const [trackMode, setTrackMode] = useState<'none' | 'lineEdge' | 'ovalTrack'>(
    () => mission?.arenaSetup.showBlackTrack || 'none'
  );
  const [roomDark, setRoomDark] = useState<boolean>(() => Boolean(mission?.arenaSetup.roomDark));
  const [roomLoud, setRoomLoud] = useState<boolean>(() => Boolean(mission?.arenaSetup.roomLoud));

  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [undoStack, setUndoStack] = useState<BlockItem[][]>([]);
  const [redoStack, setRedoStack] = useState<BlockItem[][]>([]);
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    passed: boolean;
    message: string;
    starsEarned?: number;
    starReasons?: string[];
  } | null>(null);
  const [saveName, setSaveName] = useState('');
  const [showSaveBox, setShowSaveBox] = useState(false);
  const [startTrigger, setStartTrigger] = useState<StartTrigger>(
    () => mission?.defaultStartTrigger || 'runClick'
  );
  const [startWord, setStartWord] = useState<string>(() => mission?.defaultStartWord || 'go');
  const [waitingForSensor, setWaitingForSensor] = useState<SensorCondition | null>(null);
  const [waitingForWord, setWaitingForWord] = useState<string | null>(null);
  const [heardWordText, setHeardWordText] = useState<string>('');
  const [showSensorTuner, setShowSensorTuner] = useState(false);
  const [lastSummary, setLastSummary] = useState<MissionCheckSummary | null>(null);
  const wordSimResolveRef = useRef<(() => void) | null>(null);

  const missionEducation = mission ? getMissionEducation(mission) : null;

  const collectibles = getMissionCollectibles(mission);
  const ghostPath = computeGhostPath(
    blocks,
    mission?.arenaSetup.startX ?? 120,
    mission?.arenaSetup.startY ?? 160,
    mission?.arenaSetup.startAngleDeg ?? 0
  );

  const commitBlocks = (updater: (prev: BlockItem[]) => BlockItem[]) => {
    setBlocks((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-24), cloneBlocks(prev)]);
      setRedoStack([]);
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, cloneBlocks(blocks)]);
    setBlocks(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, cloneBlocks(blocks)]);
    setBlocks(next);
  };

  const abortRef = useRef<AbortController | null>(null);
  const botStateRef = useRef(botState);
  const envRef = useRef({ toyProps, trackMode, roomDark, roomLoud });

  useEffect(() => {
    botStateRef.current = botState;
  }, [botState]);

  useEffect(() => {
    envRef.current = { toyProps, trackMode, roomDark, roomLoud };
  }, [toyProps, trackMode, roomDark, roomLoud]);

  const resetArenaPose = (customMission = mission) => {
    const startX = customMission?.arenaSetup.startX ?? 120;
    const startY = customMission?.arenaSetup.startY ?? 160;
    const startAngle = customMission?.arenaSetup.startAngleDeg ?? 0;
    const nextProps = customMission?.arenaSetup.toyProps
      ? customMission.arenaSetup.toyProps.map((p) => ({ ...p }))
      : toyProps;
    const nextTrack = customMission?.arenaSetup.showBlackTrack || 'none';
    const nextDark = Boolean(customMission?.arenaSetup.roomDark);
    const nextLoud = Boolean(customMission?.arenaSetup.roomLoud);

    const virt = computeVirtualSensors(startX, startY, startAngle, nextProps, nextTrack, nextDark, nextLoud);
    setBotState((prev) => ({
      ...prev,
      x: startX,
      y: startY,
      angleDeg: startAngle,
      leftSpeed: 0,
      rightSpeed: 0,
      buzzerHz: 0,
      leftLed: { r: 0, g: 0, b: 0 },
      rightLed: { r: 0, g: 0, b: 0 },
      trail: [{ x: startX, y: startY, color: '#7c68d8' }],
      ultrasonicCm: connectionMode !== 'disconnected' ? prev.ultrasonicCm : virt.ultrasonicCm,
      lineValue: connectionMode !== 'disconnected' ? prev.lineValue : virt.lineValue,
      lightLevel: connectionMode !== 'disconnected' ? prev.lightLevel : virt.lightLevel,
      soundLevel: connectionMode !== 'disconnected' ? prev.soundLevel : virt.soundLevel,
    }));
  };

  // Position mBot on mount for the selected mission
  useEffect(() => {
    resetArenaPose(mission);
    return () => {
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep virtual sensors live whenever Ilse drags toy props or flips Day/Night/Clap
  useEffect(() => {
    if (isRunning || connectionMode !== 'disconnected') return;
    setBotState((prev) => {
      const virt = computeVirtualSensors(
        prev.x,
        prev.y,
        prev.angleDeg,
        toyProps,
        trackMode,
        roomDark,
        roomLoud
      );
      return {
        ...prev,
        ultrasonicCm: virt.ultrasonicCm,
        lineValue: virt.lineValue,
        lightLevel: virt.lightLevel,
        soundLevel: virt.soundLevel,
      };
    });
  }, [toyProps, trackMode, roomDark, roomLoud, isRunning, connectionMode, setBotState]);

  const hostFriend = mission ? TOY_FRIENDS[mission.host] : TOY_FRIENDS.octy;

  const insertBlock = (newBlock: BlockItem) => {
    if (!targetContainerId) {
      commitBlocks((prev) => [...prev, newBlock]);
      return;
    }
    // Insert inside target Repeat / If block
    const addRecursive = (list: BlockItem[]): BlockItem[] =>
      list.map((item) => {
        if (item.id === targetContainerId && (item.kind === 'repeat' || item.kind === 'ifSensor')) {
          return {
            ...item,
            children: [...(item.children || []), newBlock],
          };
        }
        if (item.children) {
          return { ...item, children: addRecursive(item.children) };
        }
        return item;
      });
    commitBlocks((prev) => addRecursive(prev));
  };

  const updateBlockById = (id: string, patch: Partial<BlockItem>) => {
    const patchRec = (list: BlockItem[]): BlockItem[] =>
      list.map((item) => {
        if (item.id === id) return { ...item, ...patch };
        if (item.children) return { ...item, children: patchRec(item.children) };
        return item;
      });
    commitBlocks((prev) => patchRec(prev));
  };

  const deleteBlockById = (id: string) => {
    if (targetContainerId === id) setTargetContainerId(null);
    const delRec = (list: BlockItem[]): BlockItem[] =>
      list
        .filter((item) => item.id !== id)
        .map((item) => (item.children ? { ...item, children: delRec(item.children) } : item));
    commitBlocks((prev) => delRec(prev));
  };

  const moveBlockInList = (id: string, dir: -1 | 1) => {
    const moveRec = (list: BlockItem[]): BlockItem[] => {
      const idx = list.findIndex((b) => b.id === id);
      if (idx !== -1) {
        const swapIdx = idx + dir;
        if (swapIdx < 0 || swapIdx >= list.length) return list;
        const copy = [...list];
        const [item] = copy.splice(idx, 1);
        copy.splice(swapIdx, 0, item);
        return copy;
      }
      return list.map((b) => (b.children ? { ...b, children: moveRec(b.children) } : b));
    };
    commitBlocks((prev) => moveRec(prev));
  };

  const moveBlockIntoContainer = (blockId: string, containerId: string) => {
    if (blockId === containerId) return;
    const moveIntoRec = (list: BlockItem[]): BlockItem[] => {
      const bIdx = list.findIndex((b) => b.id === blockId);
      const cIdx = list.findIndex((b) => b.id === containerId);
      if (bIdx !== -1 && cIdx !== -1) {
        const moving = list[bIdx];
        return list
          .filter((b) => b.id !== blockId)
          .map((b) =>
            b.id === containerId
              ? { ...b, children: [...(b.children || []), moving] }
              : b
          );
      }
      return list.map((b) => (b.children ? { ...b, children: moveIntoRec(b.children) } : b));
    };
    commitBlocks((prev) => moveIntoRec(prev));
  };

  const moveBlockOutOfContainer = (blockId: string) => {
    const moveOutRec = (list: BlockItem[]): BlockItem[] => {
      const out: BlockItem[] = [];
      for (const item of list) {
        if (item.children?.some((c) => c.id === blockId)) {
          const moving = item.children.find((c) => c.id === blockId)!;
          out.push({
            ...item,
            children: item.children.filter((c) => c.id !== blockId),
          });
          out.push(moving);
        } else if (item.children) {
          out.push({ ...item, children: moveOutRec(item.children) });
        } else {
          out.push(item);
        }
      }
      return out;
    };
    commitBlocks((prev) => moveOutRec(prev));
  };

  const handleStop = async () => {
    abortRef.current?.abort();
    setIsRunning(false);
    setActiveBlockId(null);
    await hardware.stopAll();
  };

  const waitForSpokenWord = (targetWord: string, signal: AbortSignal): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(new Error('ABORTED'));
        return;
      }
      setHeardWordText('');
      let settled = false;
      let rec: SpeechRecInstance | null = null;

      const cleanup = () => {
        wordSimResolveRef.current = null;
        signal.removeEventListener('abort', onAbort);
        if (rec) {
          try {
            rec.onend = null;
            rec.stop();
          } catch {
            // ignore
          }
          rec = null;
        }
      };

      const finish = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('ABORTED'));
      };

      signal.addEventListener('abort', onAbort, { once: true });
      wordSimResolveRef.current = finish;

      const w = window as unknown as {
        SpeechRecognition?: SpeechRecCtor;
        webkitSpeechRecognition?: SpeechRecCtor;
      };
      const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (Ctor) {
        try {
          const instance = new Ctor();
          instance.lang = 'en-GB';
          instance.continuous = true;
          instance.interimResults = true;
          instance.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const phrase = event.results[i]?.[0]?.transcript?.trim();
              if (phrase) {
                setHeardWordText(phrase);
                if (matchSpokenWord(phrase, targetWord)) {
                  finish();
                  return;
                }
              }
            }
          };
          instance.onend = () => {
            if (!settled && !signal.aborted) {
              try {
                instance.start();
              } catch {
                // ignore restart race
              }
            }
          };
          rec = instance;
          instance.start();
        } catch {
          // Fallback: user can still tap Simulate Saying button!
        }
      }
    });
  };

  const handleRun = async (wantRealHardware: boolean) => {
    if (wantRealHardware && connectionMode === 'disconnected') {
      onOpenConnectModal();
      return;
    }
    if (blocks.length === 0) return;

    await handleStop();
    setFeedbackBanner(null);
    setCollectedIds([]);

    // Reset simulator starting spot before running so repeat tests are consistent
    const startX = mission?.arenaSetup.startX ?? 120;
    const startY = mission?.arenaSetup.startY ?? 160;
    const startAngle = mission?.arenaSetup.startAngleDeg ?? 0;
    setBotState((prev) => ({
      ...prev,
      x: startX,
      y: startY,
      angleDeg: startAngle,
      trail: [{ x: startX, y: startY, color: '#7c68d8' }],
    }));

    const controller = new AbortController();
    abortRef.current = controller;
    setIsRunning(true);

    try {
      const summary = await executeBlockProgram({
        blocks,
        startTrigger,
        startWord,
        thresholds: {
          soundThreshold:
            calibration.soundThreshold ?? DEFAULT_SENSOR_THRESHOLDS.soundThreshold,
          lightThreshold:
            calibration.lightThreshold ?? DEFAULT_SENSOR_THRESHOLDS.lightThreshold,
          ultrasonicThresholdCm:
            calibration.ultrasonicThresholdCm ??
            DEFAULT_SENSOR_THRESHOLDS.ultrasonicThresholdCm,
        },
        runOnHardware: wantRealHardware,
        hardware,
        simAudio: calibration.simAudio,
        slowMo,
        turn90Seconds: calibration.turn90Seconds ?? 0.55,
        collectibles,
        onCollect: (cid) =>
          setCollectedIds((prev) => (prev.includes(cid) ? prev : [...prev, cid])),
        getState: () => botStateRef.current,
        updateState: setBotState,
        getArenaEnv: () => envRef.current,
        onHighlightBlock: setActiveBlockId,
        onWaitingForSensor: setWaitingForSensor,
        onWaitingForWord: setWaitingForWord,
        waitForSpokenWord,
        abortSignal: controller.signal,
      });

      if (!controller.signal.aborted) {
        setLastSummary(summary);
      }

      if (!controller.signal.aborted && mission) {
        const result = mission.evaluate(summary);
        const mastery = result.passed ? computeMissionStars(mission, summary) : null;
        setFeedbackBanner({
          passed: result.passed,
          message: result.feedback,
          starsEarned: mastery?.stars,
          starReasons: mastery?.reasons,
        });
        if (result.passed) {
          onMissionCompleted(mission, mastery?.stars ?? 1);
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.65 },
          });
          if (!calibration.readQuestionOnly) {
            speakUkAloud(
              `${hostFriend.cheer} ${result.feedback}`,
              calibration.voiceEnabled
            );
          }
        } else {
          if (!calibration.readQuestionOnly) {
            speakUkAloud(result.feedback, calibration.voiceEnabled);
          }
        }
      }
    } catch {
      // Aborted by user
    } finally {
      setIsRunning(false);
      setActiveBlockId(null);
    }
  };

  const nextMission = (() => {
    if (!mission) return null;
    const pool = mission.isBugBuster ? BUG_BUSTER_MISSIONS : MISSIONS;
    const idx = pool.findIndex((m) => m.id === mission.id);
    return idx >= 0 ? pool[idx + 1] || null : null;
  })();

  const renderBlockCard = (
    block: BlockItem,
    index: number,
    siblings: BlockItem[],
    depth = 0
  ) => {
    const siblingsCount = siblings.length;
    const isActive = activeBlockId === block.id;
    const isTargetContainer = targetContainerId === block.id;
    const isContainer = block.kind === 'repeat' || block.kind === 'ifSensor';

    // Find nearest Repeat/If container among siblings (so Ilse can tuck any block into a loop in 1 tap!)
    const canNestIntoSibling = depth < 2 && !(isContainer && (block.children?.length || 0) > 0);
    let nearestContainer: BlockItem | null = null;
    if (canNestIntoSibling) {
      let bestDist = Infinity;
      for (let sIdx = 0; sIdx < siblings.length; sIdx++) {
        const sib = siblings[sIdx];
        if (sib.id === block.id) continue;
        if (sib.kind !== 'repeat' && sib.kind !== 'ifSensor') continue;
        const d = Math.abs(sIdx - index);
        if (d < bestDist) {
          bestDist = d;
          nearestContainer = sib;
        }
      }
    }

    let bgClass = 'bg-[#e8f4ff] border-[#9bc9f5]';
    if (block.kind === 'led' || block.kind === 'ledOff') bgClass = 'bg-[#f3f0ff] border-[#c4b5fd]';
    if (block.kind === 'note' || block.kind === 'song' || block.kind === 'sfx')
      bgClass = 'bg-[#ffe9f0] border-[#f9a8c0]';
    if (block.kind === 'wait' || block.kind === 'repeat') bgClass = 'bg-[#fff4db] border-[#f8cc71]';
    if (
      block.kind === 'driveUntil' ||
      block.kind === 'waitUntil' ||
      block.kind === 'ifSensor'
    )
      bgClass = 'bg-[#e3faf3] border-[#7ad7ba]';
    if (block.kind === 'waitWord') bgClass = 'bg-[#fff1f2] border-[#fda4af]';

    return (
      <div
        key={block.id}
        className={`rounded-2xl border-2 p-2.5 transition-all ${bgClass} ${
          isActive ? 'ring-4 ring-[#f46b87] scale-[1.01] shadow-md' : 'shadow-xs'
        }`}
        style={{ marginLeft: depth > 0 ? 12 : 0 }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Block Parameters */}
          <div className="flex items-center gap-2 flex-wrap text-sm font-extrabold text-[#25304a]">
            {block.kind === 'move' && (
              <>
                <span className="text-base">{block.moveDir === 'backward' ? '⬇️' : '⬆️'}</span>
                <span>Drive</span>
                <select
                  value={block.moveDir || 'forward'}
                  onChange={(e) =>
                    updateBlockById(block.id, { moveDir: e.target.value as MoveDirection })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#bfdcf9] text-xs font-extrabold"
                >
                  <option value="forward">Forward</option>
                  <option value="backward">Backward</option>
                </select>
                <select
                  value={block.speed || 'normal'}
                  onChange={(e) =>
                    updateBlockById(block.id, { speed: e.target.value as SpeedPreset })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#bfdcf9] text-xs font-extrabold"
                >
                  <option value="gentle">🐢 Gentle</option>
                  <option value="normal">🚗 Normal</option>
                  <option value="turbo">🚀 Turbo</option>
                </select>
                <span>for</span>
                <select
                  value={String(block.seconds ?? 1)}
                  onChange={(e) =>
                    updateBlockById(block.id, { seconds: Number(e.target.value) })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#bfdcf9] text-xs font-extrabold"
                >
                  {[0.5, 1, 1.5, 2, 3].map((sec) => (
                    <option key={sec} value={String(sec)}>
                      {sec}s
                    </option>
                  ))}
                </select>
              </>
            )}

            {block.kind === 'turn' && (
              <>
                <span className="text-base">
                  {block.turnDir === 'left' ? '↩️' : block.turnDir === 'spin' ? '🌀' : '↪️'}
                </span>
                <select
                  value={block.turnDir || 'right'}
                  onChange={(e) =>
                    updateBlockById(block.id, { turnDir: e.target.value as TurnDirection })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#bfdcf9] text-xs font-extrabold"
                >
                  <option value="left">Turn Left</option>
                  <option value="right">Turn Right</option>
                  <option value="spin">Disco Spin!</option>
                </select>
                <span>for</span>
                <select
                  value={String(block.seconds ?? 1)}
                  onChange={(e) =>
                    updateBlockById(block.id, { seconds: Number(e.target.value) })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#bfdcf9] text-xs font-extrabold"
                >
                  {[0.2, 0.3, 0.4, 0.5, 0.75, 1, 1.5, 2].map((sec) => (
                    <option key={sec} value={String(sec)}>
                      {sec}s {sec === 1 ? '(~90°)' : sec === 2 ? '(~180°)' : ''}
                    </option>
                  ))}
                </select>
              </>
            )}

            {block.kind === 'stop' && (
              <>
                <span>🛑</span>
                <span>Stop Wheels</span>
              </>
            )}

            {block.kind === 'led' && (
              <>
                <span>🌈</span>
                <span>Light</span>
                <select
                  value={block.ledSide || 'both'}
                  onChange={(e) =>
                    updateBlockById(block.id, { ledSide: e.target.value as LedSide })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#d4c9ff] text-xs font-extrabold"
                >
                  <option value="both">Both Lights</option>
                  <option value="left">Left Light</option>
                  <option value="right">Right Light</option>
                </select>
                <div className="flex items-center gap-1 flex-wrap">
                  {LED_PALETTE.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() =>
                        updateBlockById(block.id, { colorHex: c.hex, colorName: c.name })
                      }
                      title={c.name}
                      className={`w-5 h-5 rounded-full border-2 transition ${
                        (block.colorHex || '').toLowerCase() === c.hex.toLowerCase()
                          ? 'border-[#25304a] scale-125'
                          : 'border-white'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </>
            )}

            {block.kind === 'ledOff' && (
              <>
                <span>🌑</span>
                <span>Turn Lights Off</span>
              </>
            )}

            {block.kind === 'note' && (
              <>
                <span
                  className="w-5 h-5 rounded-full inline-block border-2 border-white shadow-xs"
                  style={{
                    backgroundColor:
                      NOTE_FREQUENCIES[block.noteName || 'C4']?.color || '#f46b87',
                  }}
                />
                <span>🎹 Note</span>
                <select
                  value={block.noteName || 'C4'}
                  onChange={(e) => {
                    const key = e.target.value;
                    updateBlockById(block.id, { noteName: key });
                    const hz = NOTE_FREQUENCIES[key]?.hz || 0;
                    if (hz > 0) playSimTone(hz, 200, calibration.simAudio);
                  }}
                  className="bg-white rounded-xl px-2 py-1 border border-[#f9a8c0] text-xs font-extrabold"
                >
                  {Object.entries(NOTE_FREQUENCIES).map(([key, info]) => (
                    <option key={key} value={key}>
                      {info.label}
                    </option>
                  ))}
                </select>
                <select
                  value={String(block.beats ?? 0.5)}
                  onChange={(e) =>
                    updateBlockById(block.id, { beats: Number(e.target.value) })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#f9a8c0] text-xs font-extrabold"
                >
                  <option value="0.25">Quick (¼)</option>
                  <option value="0.5">Normal (½)</option>
                  <option value="1">Long (1)</option>
                </select>
              </>
            )}

            {block.kind === 'song' && (
              <>
                <span>🎶</span>
                <span>Jukebox Song</span>
                <select
                  value={block.song || 'twinkle'}
                  onChange={(e) =>
                    updateBlockById(block.id, { song: e.target.value as SongKind })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#f9a8c0] text-xs font-extrabold"
                >
                  {Object.entries(JUKEBOX_SONGS).map(([key, info]) => (
                    <option key={key} value={key}>
                      {info.emoji} {info.label}
                    </option>
                  ))}
                </select>
              </>
            )}

            {block.kind === 'sfx' && (
              <>
                <span>🔊</span>
                <span>Sound Effect</span>
                <select
                  value={block.sfx || 'happyChirp'}
                  onChange={(e) =>
                    updateBlockById(block.id, { sfx: e.target.value as SfxKind })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#f9a8c0] text-xs font-extrabold"
                >
                  {Object.entries(SFX_SEQUENCES).map(([key, info]) => (
                    <option key={key} value={key}>
                      {info.emoji} {info.label}
                    </option>
                  ))}
                </select>
              </>
            )}

            {block.kind === 'wait' && (
              <>
                <span>⏳</span>
                <span>Wait</span>
                <select
                  value={String(block.seconds ?? 1)}
                  onChange={(e) =>
                    updateBlockById(block.id, { seconds: Number(e.target.value) })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#f8cc71] text-xs font-extrabold"
                >
                  {[0.5, 1, 1.5, 2, 3].map((sec) => (
                    <option key={sec} value={String(sec)}>
                      {sec} sec
                    </option>
                  ))}
                </select>
              </>
            )}

            {block.kind === 'repeat' && (
              <>
                <span>🔁</span>
                <span>Repeat</span>
                <select
                  value={String(block.repeatCount ?? 4)}
                  onChange={(e) =>
                    updateBlockById(block.id, { repeatCount: Number(e.target.value) })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#f8cc71] text-xs font-extrabold"
                >
                  {[2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={String(n)}>
                      {n} times
                    </option>
                  ))}
                </select>
              </>
            )}

            {block.kind === 'waitWord' && (
              <>
                <span>🗣️</span>
                <span>Wait Until I Say</span>
                <input
                  type="text"
                  aria-label="Spoken trigger word"
                  value={block.triggerWord ?? 'go'}
                  onChange={(e) =>
                    updateBlockById(block.id, { triggerWord: e.target.value })
                  }
                  placeholder="go"
                  className="w-24 bg-white rounded-xl px-2 py-1 border border-[#fda4af] text-xs font-black text-[#9f1239]"
                />
                <select
                  aria-label="Quick word presets"
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      updateBlockById(block.id, { triggerWord: e.target.value });
                    }
                  }}
                  className="bg-white rounded-xl px-1.5 py-1 border border-[#fda4af] text-[11px] font-bold text-[#6d7891]"
                >
                  <option value="">✨ Words...</option>
                  {DEFAULT_VOICE_WORDS.map((w) => (
                    <option key={w} value={w}>
                      &ldquo;{w}&rdquo;
                    </option>
                  ))}
                </select>
              </>
            )}

            {block.kind === 'waitUntil' && (
              <>
                <span>👂</span>
                <span>Wait Until</span>
                <select
                  value={block.condition || 'loudSound'}
                  onChange={(e) =>
                    updateBlockById(block.id, {
                      condition: e.target.value as SensorCondition,
                    })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#7ad7ba] text-xs font-extrabold"
                >
                  <option value="loudSound">👏 Loud Sound / Clap!</option>
                  <option value="quietRoom">🤫 Quiet Room</option>
                  <option value="brightRoom">☀️ Torch / Bright Room</option>
                  <option value="darkRoom">🌙 Room is Dark</option>
                  <option value="obstacleNear">🧸 Friend Near (&lt; 20 cm)</option>
                  <option value="onBlackLine">⬛ Black Tape Line</option>
                </select>
              </>
            )}

            {block.kind === 'driveUntil' && (
              <>
                <span>👀</span>
                <span>Drive Forward Until</span>
                <select
                  value={block.condition || 'obstacleNear'}
                  onChange={(e) =>
                    updateBlockById(block.id, {
                      condition: e.target.value as SensorCondition,
                    })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#7ad7ba] text-xs font-extrabold"
                >
                  <option value="obstacleNear">🧸 Friend Near (&lt; cm)</option>
                  <option value="onBlackLine">⬛ Black Tape Line</option>
                </select>
                {(block.condition || 'obstacleNear') === 'obstacleNear' && (
                  <select
                    value={String(block.distanceThresholdCm ?? 20)}
                    onChange={(e) =>
                      updateBlockById(block.id, {
                        distanceThresholdCm: Number(e.target.value),
                      })
                    }
                    className="bg-white rounded-xl px-2 py-1 border border-[#7ad7ba] text-xs font-extrabold"
                  >
                    {[12, 18, 20, 25, 35].map((cm) => (
                      <option key={cm} value={String(cm)}>
                        {cm} cm
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}

            {block.kind === 'ifSensor' && (
              <>
                <span>🪄</span>
                <span>If</span>
                <select
                  value={block.condition || 'obstacleNear'}
                  onChange={(e) =>
                    updateBlockById(block.id, {
                      condition: e.target.value as SensorCondition,
                    })
                  }
                  className="bg-white rounded-xl px-2 py-1 border border-[#7ad7ba] text-xs font-extrabold"
                >
                  <option value="obstacleNear">🧸 Friend Near (&lt; cm)</option>
                  <option value="pathClear">🛣️ Path is Clear (&gt; cm)</option>
                  <option value="darkRoom">🌙 Room is Dark</option>
                  <option value="brightRoom">☀️ Room is Bright</option>
                  <option value="loudSound">👏 Loud Sound / Clap</option>
                  <option value="quietRoom">🤫 Room is Quiet</option>
                  <option value="onBlackLine">⬛ Touching Black Tape</option>
                </select>
                {(block.condition === 'obstacleNear' || block.condition === 'pathClear') && (
                  <select
                    value={String(block.distanceThresholdCm ?? 22)}
                    onChange={(e) =>
                      updateBlockById(block.id, {
                        distanceThresholdCm: Number(e.target.value),
                      })
                    }
                    className="bg-white rounded-xl px-2 py-1 border border-[#7ad7ba] text-xs font-extrabold"
                  >
                    {[15, 20, 22, 25, 35].map((cm) => (
                      <option key={cm} value={String(cm)}>
                        {cm} cm
                      </option>
                    ))}
                  </select>
                )}
                <span>then do:</span>
              </>
            )}
          </div>

          {/* Into Loop / Out of Loop / Up / Down / Delete Controls */}
          <div className="flex items-center gap-1 flex-wrap">
            {depth > 0 && (
              <button
                type="button"
                onClick={() => moveBlockOutOfContainer(block.id)}
                className="px-2 py-1 rounded-lg bg-white/90 hover:bg-[#fff4db] border border-[#f8cc71] text-[11px] font-extrabold text-[#92400e]"
                title="Pull this block out of the loop"
              >
                ↖ Out
              </button>
            )}
            {nearestContainer && (
              <button
                type="button"
                onClick={() => moveBlockIntoContainer(block.id, nearestContainer!.id)}
                className="px-2 py-1 rounded-lg bg-white/90 hover:bg-[#f3f0ff] border border-[#c4b5fd] text-[11px] font-extrabold text-[#5643c7]"
                title={`Move this block inside the ${nearestContainer.kind === 'repeat' ? 'Repeat loop' : 'If block'}`}
              >
                ↳ Into {nearestContainer.kind === 'repeat' ? 'loop' : 'If'}
              </button>
            )}
            <button
              type="button"
              disabled={index === 0}
              onClick={() => moveBlockInList(block.id, -1)}
              className="p-1 rounded-lg bg-white/80 hover:bg-white disabled:opacity-30 text-[#25304a]"
              title="Move step up"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={index === siblingsCount - 1}
              onClick={() => moveBlockInList(block.id, 1)}
              className="p-1 rounded-lg bg-white/80 hover:bg-white disabled:opacity-30 text-[#25304a]"
              title="Move step down"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => deleteBlockById(block.id)}
              className="p-1 rounded-lg bg-white/80 hover:bg-[#ffe4ea] text-[#d94867]"
              title="Remove block"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Nested Children for Repeat & If blocks */}
        {(block.kind === 'repeat' || block.kind === 'ifSensor') && (
          <div className="mt-2.5 pl-2 border-l-4 border-white/80 flex flex-col gap-2">
            {(block.children || []).length === 0 ? (
              <div className="text-xs text-[#6d7891] italic bg-white/60 rounded-xl px-3 py-2">
                Empty inside — tap &ldquo;+ Add blocks inside here&rdquo; below, or tap &ldquo;↳ Into {block.kind === 'repeat' ? 'loop' : 'If'}&rdquo; on any block!
              </div>
            ) : (
              (block.children || []).map((child, cIdx, arr) =>
                renderBlockCard(child, cIdx, arr, depth + 1)
              )
            )}
            <button
              type="button"
              onClick={() =>
                setTargetContainerId(isTargetContainer ? null : block.id)
              }
              className={`self-start px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 border transition ${
                isTargetContainer
                  ? 'bg-[#7c68d8] text-white border-[#5643c7]'
                  : 'bg-white text-[#5643c7] border-[#c4b5fd] hover:bg-[#f3f0ff]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              {isTargetContainer
                ? 'Adding blocks inside here! (Tap to add to bottom instead)'
                : 'Add blocks inside here'}
            </button>
          </div>
        )}
      </div>
    );
  };

  const isCompleted = mission ? completedMissionIds.includes(mission.id) : false;

  return (
    <div className="flex flex-col gap-4 pb-20">
      {/* Top Breadcrumb Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={onBackToMap}
          className="px-3.5 py-2 rounded-full bg-white border-2 border-[#eee6dc] font-extrabold text-sm text-[#25304a] flex items-center gap-1.5 hover:border-[#7c68d8]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Worlds Map
        </button>

        {mission ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#fff4db] text-[#9a6700]">
              ⭐ +{mission.starsReward} Stars
            </span>
            {isCompleted && (
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#e6faf3] text-[#158062] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Completed!
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#f3f0ff] text-[#5643c7]">
              🧪 Free Inventor Sandbox
            </span>
            {savedInventions.length > 0 && (
              <select
                aria-label="Load a saved invention"
                defaultValue=""
                onChange={(e) => {
                  const found = savedInventions.find((inv) => inv.id === e.target.value);
                  if (found) {
                    setBlocks(cloneBlocks(found.blocks));
                  }
                }}
                className="px-3 py-1.5 rounded-full text-xs font-extrabold bg-white border-2 border-[#d6cdfa] text-[#5643c7]"
              >
                <option value="" disabled>
                  📂 Load Saved Invention ({savedInventions.length})
                </option>
                {savedInventions.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* Story Briefing Card */}
      <div
        className="rounded-3xl border-2 p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
        style={{
          backgroundColor: hostFriend.softBg,
          borderColor: `${hostFriend.color}44`,
        }}
      >
        <div className="flex items-start gap-3.5">
          <img
            src={hostFriend.gif}
            alt={hostFriend.name}
            className="w-18 h-18 rounded-2xl object-contain bg-white p-1 border-2 border-white shadow-sm shrink-0"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full text-white"
                style={{ backgroundColor: hostFriend.color }}
              >
                {hostFriend.emoji} {hostFriend.name}&apos;s Mission
              </span>
              <h2 className="text-lg md:text-xl font-black text-[#25304a]">
                {mission ? mission.title : `${calibration.commanderName}'s Free Robot Lab`}
              </h2>
            </div>

            <p className="text-sm text-[#25304a] mt-1.5 leading-relaxed font-medium">
              {mission
                ? mission.story
                : `Hi ${calibration.commanderName}! Mix any Move, Light, Sound, Loop, and Sensor blocks you like—test on the rug and save your favourite robot tricks!`}
            </p>

            {mission && (
              <div className="mt-2 flex flex-col gap-2">
                {mission.sheetMusicGuide && mission.sheetMusicGuide.length > 0 && (
                  <div className="bg-white/95 rounded-2xl px-3 py-2 border-2 border-[#f9a8c0] flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-black text-[#9d174d] mr-1">
                      🎼 Sheet Music (tap a note to hear &amp; add!):
                    </span>
                    {mission.sheetMusicGuide.map((item, idx) => (
                      <button
                        key={`${item.note}-${idx}`}
                        type="button"
                        onClick={() => {
                          const hz = NOTE_FREQUENCIES[item.note]?.hz || 0;
                          if (hz > 0) playSimTone(hz, 220, calibration.simAudio);
                          insertBlock({
                            id: makeBlockId(),
                            kind: 'note',
                            noteName: item.note,
                            beats: 0.5,
                          });
                        }}
                        className="px-2.5 py-1 rounded-xl text-white font-black text-xs shadow-xs hover:scale-105 active:scale-95 transition flex items-center gap-1"
                        style={{ backgroundColor: item.color }}
                        title={`Add ${item.label} (${item.note})`}
                      >
                        <span className="opacity-80 text-[10px]">{idx + 1}.</span>
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold bg-white/90 text-[#25304a] px-3 py-1 rounded-xl border border-black/10">
                    🎯 Goal: {mission.goalText}
                  </span>
                  <span className="text-xs font-bold bg-white/75 text-[#5643c7] px-3 py-1 rounded-xl border border-[#7c68d8]/25">
                    🧸 Real Floor Idea: {mission.floorTip}
                  </span>
                </div>

                {/* KS2 Educational Discovery + Live Multi-Step Engineering Checklist */}
                {missionEducation && (
                  <div className="mt-1 rounded-2xl bg-white/92 border border-[#dfd5c9] p-3 flex flex-col gap-2">
                    <div className="flex items-start gap-2 text-xs flex-wrap sm:flex-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-[#f3f0ff] text-[#5643c7] font-black shrink-0">
                        🧠 {missionEducation.conceptLabel}
                      </span>
                      <span className="text-[#475569] font-bold leading-snug">
                        {missionEducation.learnFact}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#f1ece6]">
                      {missionEducation.steps.map((step) => {
                        const done = lastSummary ? step.check(lastSummary) : false;
                        return (
                          <span
                            key={step.id}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition flex items-center gap-1 ${
                              done
                                ? 'bg-[#e6faf3] border-[#34d399] text-[#065f46]'
                                : 'bg-[#fbf8f4] border-[#e5dcd2] text-[#475569]'
                            }`}
                          >
                            <span>{done ? '✅' : '⬜'}</span>
                            <span>{step.label}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Read Aloud & Hint Buttons */}
        <div className="flex md:flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              speakUkAloud(
                mission
                  ? calibration.readQuestionOnly
                    ? mission.goalText
                    : `${mission.title}. ${mission.story} Your goal is: ${mission.goalText}`
                  : `Welcome to your Free Robot Lab, ${calibration.commanderName}! Build any invention you can imagine!`,
                true
              )
            }
            className="px-3.5 py-2 rounded-2xl bg-white border-2 border-[#eee6dc] text-xs font-extrabold text-[#25304a] flex items-center gap-1.5 hover:border-[#7c68d8]"
          >
            <Volume2 className="w-4 h-4 text-[#7c68d8]" />
            {calibration.readQuestionOnly ? 'Read Goal Only' : 'Read Aloud'}
          </button>

          {mission && (
            <button
              type="button"
              onClick={() => {
                const next = !showHint;
                setShowHint(next);
                if (next && !calibration.readQuestionOnly) {
                  speakUkAloud(`Hint from ${hostFriend.name}: ${mission.hint}`, calibration.voiceEnabled);
                }
              }}
              className="px-3.5 py-2 rounded-2xl bg-white border-2 border-[#eee6dc] text-xs font-extrabold text-[#d94867] flex items-center gap-1.5 hover:border-[#f46b87]"
            >
              <HelpCircle className="w-4 h-4" />
              {showHint ? 'Hide Hint' : 'Buddy Hint'}
            </button>
          )}
        </div>
      </div>

      {showHint && mission && (
        <div className="rounded-2xl bg-[#fff9e6] border-2 border-[#ffd36e] px-4 py-2.5 text-sm font-bold text-[#7c5800] flex items-center gap-2">
          <span>💡</span>
          <span>
            <strong>{hostFriend.name}&apos;s Hint:</strong> {mission.hint}
          </span>
        </div>
      )}

      {/* Celebration / Feedback Result Card */}
      {feedbackBanner && (
        <div
          className={`rounded-3xl border-2 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm ${
            feedbackBanner.passed
              ? 'bg-[#e6faf3] border-[#34d399]'
              : 'bg-[#fff4e6] border-[#fbbf24]'
          }`}
        >
          <div className="flex items-center gap-3">
            {feedbackBanner.passed ? (
              <img
                src={hostFriend.celebration}
                alt={`${hostFriend.name} cheering`}
                className="w-16 h-16 object-contain shrink-0"
              />
            ) : (
              <span className="text-3xl">🤗</span>
            )}
            <div>
              <h3 className="font-black text-base text-[#25304a]">
                {feedbackBanner.passed
                  ? `You did it, ${calibration.commanderName}! ${'⭐'.repeat(feedbackBanner.starsEarned || 1)}`
                  : 'Good test! Try one little tweak:'}
              </h3>
              <p className="text-sm font-bold text-[#3b4764]">{feedbackBanner.message}</p>
              {feedbackBanner.passed && feedbackBanner.starReasons && (
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  {feedbackBanner.starReasons.map((r, i) => (
                    <span
                      key={i}
                      className="text-[11px] font-black px-2 py-0.5 rounded-full bg-white/80 text-[#065f46] border border-[#a7f3d0]"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {feedbackBanner.passed && nextMission && (
            <button
              type="button"
              onClick={() => onSelectMission(nextMission)}
              className="px-4 py-2.5 rounded-2xl bg-[#158062] text-white font-extrabold text-sm flex items-center gap-1.5 hover:bg-[#116950] shrink-0 shadow-sm"
            >
              Next Mission
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Main 2-Column Studio: Visual Block Builder + Live 2D Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Center: Block Palette & Program Workspace (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border-2 border-[#eee6dc] shadow-sm p-4 flex flex-col gap-3">
          {/* Category Drawer Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'move', label: '🚗 Move', activeBg: 'bg-[#3898ec] text-white' },
                { id: 'light', label: '🌈 Lights', activeBg: 'bg-[#7c68d8] text-white' },
                { id: 'sound', label: '🎵 Sounds', activeBg: 'bg-[#f46b87] text-white' },
                { id: 'loop', label: '🔁 Loops & Wait', activeBg: 'bg-[#f59e0b] text-white' },
                { id: 'sensor', label: '👀 Sensors & Voice', activeBg: 'bg-[#14b8a6] text-white' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPaletteTab(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold transition border ${
                  paletteTab === tab.id
                    ? `${tab.activeBg} border-transparent shadow-xs`
                    : 'bg-[#f8f5f0] text-[#25304a] border-[#e5dcd2] hover:bg-[#efe9e0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tap-to-Add Block Tray */}
          <div className="rounded-2xl bg-[#fbf8f4] border border-[#ebe2d8] p-2.5 flex items-center gap-2 flex-wrap">
            {paletteTab === 'move' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'move',
                      moveDir: 'forward',
                      speed: 'normal',
                      seconds: 1,
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e8f4ff] border-2 border-[#9bc9f5] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ ⬆️ Drive Forward
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'move',
                      moveDir: 'backward',
                      speed: 'normal',
                      seconds: 1,
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e8f4ff] border-2 border-[#9bc9f5] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ ⬇️ Drive Backward
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'turn',
                      turnDir: 'right',
                      speed: 'normal',
                      seconds: 1,
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e8f4ff] border-2 border-[#9bc9f5] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ ↪️ Turn Right (90°)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'turn',
                      turnDir: 'left',
                      speed: 'normal',
                      seconds: 1,
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e8f4ff] border-2 border-[#9bc9f5] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ ↩️ Turn Left (90°)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'turn',
                      turnDir: 'spin',
                      speed: 'normal',
                      seconds: 1.5,
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e8f4ff] border-2 border-[#9bc9f5] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 🌀 Disco Spin!
                </button>
              </>
            )}

            {paletteTab === 'light' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'led',
                      ledSide: 'both',
                      colorHex: '#f46b87',
                      colorName: 'Rose Pink',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#f3f0ff] border-2 border-[#c4b5fd] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 🌈 Glow Both Lights
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'led',
                      ledSide: 'left',
                      colorHex: '#f46b87',
                      colorName: 'Rose Pink',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#f3f0ff] border-2 border-[#c4b5fd] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 👈 Left Light Only
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'led',
                      ledSide: 'right',
                      colorHex: '#38bdf8',
                      colorName: 'Sky Cyan',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#f3f0ff] border-2 border-[#c4b5fd] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 👉 Right Light Only
                </button>
                <button
                  type="button"
                  onClick={() => insertBlock({ id: makeBlockId(), kind: 'ledOff' })}
                  className="px-3 py-2 rounded-xl bg-[#f3f0ff] border-2 border-[#c4b5fd] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 🌑 Lights Off
                </button>
              </>
            )}

            {paletteTab === 'sound' && (
              <div className="w-full flex flex-col gap-2">
                {/* One-Tap Rainbow Piano Note Composer */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-black text-[#9d174d] mr-0.5">
                    🎹 Tap Note to Add:
                  </span>
                  {(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'REST'] as const).map(
                    (nKey) => {
                      const info = NOTE_FREQUENCIES[nKey];
                      return (
                        <button
                          key={nKey}
                          type="button"
                          onClick={() => {
                            if (info.hz > 0) playSimTone(info.hz, 210, calibration.simAudio);
                            insertBlock({
                              id: makeBlockId(),
                              kind: 'note',
                              noteName: nKey,
                              beats: 0.5,
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-white text-xs font-black shadow-xs hover:scale-105 active:scale-95 transition"
                          style={{ backgroundColor: info.color }}
                        >
                          ➕ {info.shortLabel}
                        </button>
                      );
                    }
                  )}
                </div>

                {/* Jukebox Songs & Sound Effects */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[#efe4d8]">
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock({
                        id: makeBlockId(),
                        kind: 'song',
                        song: 'twinkle',
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-[#7c68d8] text-white text-xs font-extrabold hover:bg-[#6852cc] transition shadow-xs"
                  >
                    ➕ 🎶 Jukebox Song (6 Tunes!)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock({
                        id: makeBlockId(),
                        kind: 'sfx',
                        sfx: 'happyChirp',
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                  >
                    ➕ 🐥 Chirp
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock({
                        id: makeBlockId(),
                        kind: 'sfx',
                        sfx: 'siren',
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                  >
                    ➕ 🚨 Siren
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock({
                        id: makeBlockId(),
                        kind: 'sfx',
                        sfx: 'victory',
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                  >
                    ➕ 🎺 Victory
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock({
                        id: makeBlockId(),
                        kind: 'sfx',
                        sfx: 'beepHorn',
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                  >
                    ➕ 📯 Horn
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock({
                        id: makeBlockId(),
                        kind: 'sfx',
                        sfx: 'lullaby',
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                  >
                    ➕ 🌙 Lullaby
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock({
                        id: makeBlockId(),
                        kind: 'sfx',
                        sfx: 'bark',
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                  >
                    ➕ 🐶 Bark
                  </button>
                </div>
              </div>
            )}

            {paletteTab === 'loop' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'repeat',
                      repeatCount: 4,
                      children: [],
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#fff4db] border-2 border-[#f8cc71] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 🔁 Repeat Loop (4x)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'wait',
                      seconds: 1,
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#fff4db] border-2 border-[#f8cc71] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ ⏳ Wait 1 Sec
                </button>
                <button
                  type="button"
                  onClick={() => insertBlock({ id: makeBlockId(), kind: 'stop' })}
                  className="px-3 py-2 rounded-xl bg-[#fff4db] border-2 border-[#f8cc71] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 🛑 Stop Wheels
                </button>
              </>
            )}

            {paletteTab === 'sensor' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'driveUntil',
                      condition: 'obstacleNear',
                      distanceThresholdCm: 20,
                      speed: 'normal',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e3faf3] border-2 border-[#7ad7ba] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 👀 Drive Until Friend Near
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'driveUntil',
                      condition: 'onBlackLine',
                      speed: 'normal',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e3faf3] border-2 border-[#7ad7ba] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ ⬛ Drive Until Black Tape
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'ifSensor',
                      condition: 'obstacleNear',
                      distanceThresholdCm: 22,
                      children: [],
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e3faf3] border-2 border-[#7ad7ba] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 🪄 If Friend Near...
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'ifSensor',
                      condition: 'darkRoom',
                      children: [],
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#e3faf3] border-2 border-[#7ad7ba] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 🌙 If Room is Dark...
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'waitWord',
                      triggerWord: 'go',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#fff1f2] border-2 border-[#fb7185] text-xs font-extrabold text-[#9f1239] hover:scale-[1.02] transition"
                >
                  ➕ 🗣️ Wait Until I Say Word...
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'waitUntil',
                      condition: 'loudSound',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 👂 Wait Until Clap...
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock({
                      id: makeBlockId(),
                      kind: 'ifSensor',
                      condition: 'loudSound',
                      children: [],
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#ffe9f0] border-2 border-[#f9a8c0] text-xs font-extrabold hover:scale-[1.02] transition"
                >
                  ➕ 👏 If Loud Clap...
                </button>
              </>
            )}
          </div>

          {/* Program Stack Header — Choose Start Trigger (Run Click OR Start on Sensor!) */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Choose when program starts"
                value={startTrigger}
                onChange={(e) => setStartTrigger(e.target.value as StartTrigger)}
                disabled={isRunning}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition ${
                  startTrigger === 'runClick'
                    ? 'bg-[#7c68d8] border-[#6954c9] text-white'
                    : 'bg-[#f43f5e] border-[#e11d48] text-white shadow-xs'
                }`}
              >
                <option value="runClick" className="text-[#25304a] bg-white">
                  🚩 When Run Clicked
                </option>
                <option value="spokenWord" className="text-[#25304a] bg-white">
                  🗣️ Start When I Say Word!
                </option>
                <option value="loudSound" className="text-[#25304a] bg-white">
                  👏 Start When Loud Clap!
                </option>
                <option value="brightRoom" className="text-[#25304a] bg-white">
                  ☀️ Start When Torch / Bright!
                </option>
                <option value="darkRoom" className="text-[#25304a] bg-white">
                  🌙 Start When Room is Dark!
                </option>
                <option value="obstacleNear" className="text-[#25304a] bg-white">
                  👀 Start When Friend Near!
                </option>
                <option value="onBlackLine" className="text-[#25304a] bg-white">
                  ⬛ Start On Black Tape!
                </option>
                <option value="quietRoom" className="text-[#25304a] bg-white">
                  🤫 Start When Quiet Room
                </option>
              </select>
              {startTrigger === 'spokenWord' && (
                <input
                  type="text"
                  aria-label="Magic start word"
                  value={startWord}
                  disabled={isRunning}
                  onChange={(e) => setStartWord(e.target.value)}
                  placeholder="go"
                  className="w-24 px-2.5 py-1 rounded-xl border-2 border-[#fb7185] bg-[#fff1f2] text-xs font-black text-[#9f1239]"
                />
              )}
              {targetContainerId && (
                <button
                  type="button"
                  onClick={() => setTargetContainerId(null)}
                  className="text-xs font-bold text-[#7c68d8] underline"
                >
                  Switch back to main bottom list
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStack.length === 0 || isRunning}
                className="px-2.5 py-1 rounded-xl bg-[#f8f5f0] text-[#25304a] disabled:opacity-40 text-xs font-extrabold flex items-center gap-1 hover:bg-[#efe8df]"
                title="Undo last block change"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0 || isRunning}
                className="px-2.5 py-1 rounded-xl bg-[#f8f5f0] text-[#25304a] disabled:opacity-40 text-xs font-extrabold flex items-center gap-1 hover:bg-[#efe8df]"
                title="Redo block change"
              >
                <Redo2 className="w-3.5 h-3.5" />
                Redo
              </button>
              <button
                type="button"
                onClick={() => setShowSaveBox((s) => !s)}
                className="px-2.5 py-1 rounded-xl bg-[#f3f0ff] text-[#5643c7] text-xs font-extrabold flex items-center gap-1 hover:bg-[#e5dfff]"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Save Invention
              </button>
              <button
                type="button"
                onClick={() => {
                  setTargetContainerId(null);
                  commitBlocks(() => (mission ? cloneBlocks(mission.starterBlocks) : []));
                }}
                className="px-2.5 py-1 rounded-xl bg-[#f8f5f0] text-[#6d7891] text-xs font-bold flex items-center gap-1 hover:text-[#d94867]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Start Over
              </button>
            </div>
          </div>

          {/* Save Invention Mini Drawer */}
          {showSaveBox && (
            <div className="rounded-2xl bg-[#f3f0ff] border-2 border-[#c4b5fd] p-3 flex items-center gap-2 flex-wrap">
              <input
                type="text"
                placeholder="Name your invention (e.g. Lamby Disco Dance!)"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                className="flex-1 min-w-[180px] bg-white rounded-xl px-3 py-1.5 text-sm font-bold border border-[#c4b5fd]"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = saveName.trim() || `${calibration.commanderName}'s Robot Trick`;
                  onSaveInvention(clean, blocks);
                  setSaveName('');
                  setShowSaveBox(false);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#7c68d8] text-white text-xs font-extrabold"
              >
                💾 Save to Clubhouse!
              </button>
            </div>
          )}

          {/* Live Armed Spoken-Word Waiting Banner (Real Mic + 1-Tap Simulate Test!) */}
          {waitingForWord && (
            <div className="rounded-2xl bg-[#fff1f2] border-2 border-[#f43f5e] px-3.5 py-2.5 text-xs font-black text-[#9f1239] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex flex-col gap-0.5">
                <span className="animate-pulse">
                  🎙️ Listening on Mic! Say the magic word: &ldquo;{waitingForWord}&rdquo;
                </span>
                {heardWordText && (
                  <span className="text-[11px] font-bold text-[#5643c7]">
                    👂 Heard: &ldquo;{heardWordText}&rdquo;
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => wordSimResolveRef.current?.()}
                className="px-3 py-1.5 rounded-xl bg-[#f43f5e] hover:bg-[#e11d48] text-white font-black text-xs shadow-xs"
              >
                🗣️ Tap to Simulate Saying &ldquo;{waitingForWord}&rdquo;
              </button>
            </div>
          )}

          {/* Live Armed Sensor Waiting Banner */}
          {waitingForSensor && (
            <div className="rounded-2xl bg-[#fff1f2] border-2 border-[#fb7185] px-3.5 py-2.5 text-xs font-black text-[#be123c] flex items-center justify-between gap-2 animate-pulse">
              <span>
                👂 Armed &amp; Waiting for{' '}
                {waitingForSensor === 'loudSound'
                  ? '👏 Loud Clap!'
                  : waitingForSensor === 'brightRoom'
                    ? '☀️ Torch / Bright Light!'
                    : waitingForSensor === 'darkRoom'
                      ? '🌙 Dark Room!'
                      : waitingForSensor === 'obstacleNear'
                        ? '👀 Friend Near!'
                        : waitingForSensor === 'onBlackLine'
                          ? '⬛ Black Tape!'
                          : '🤫 Quiet Room!'}
              </span>
              <span className="text-[11px] font-bold text-[#9f1239]">
                Trigger the sensor (or tap Stop)
              </span>
            </div>
          )}

          {/* Block Stack — flows naturally with single page scroll (no inner scroll trap!) */}
          <div className="flex flex-col gap-2 min-h-[210px] pb-3">
            {blocks.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#dfd5c9] p-8 text-center text-sm font-bold text-[#6d7891]">
                Tap any colourful block button above to snap your first robot command here! ✨
              </div>
            ) : (
              blocks.map((b, idx, arr) => renderBlockCard(b, idx, arr, 0))
            )}
          </div>

          {/* Sticky Action Bar — always 1 tap away without burying bottom blocks */}
          <div className="sticky bottom-2 z-20 bg-white/95 backdrop-blur-sm rounded-2xl p-2.5 -mx-1 border-2 border-[#eee6dc] shadow-[0_-6px_20px_rgba(37,48,74,0.08)] flex items-center gap-2.5 flex-wrap">
            {!isRunning ? (
              <>
                <button
                  type="button"
                  onClick={() => setSlowMo((s) => !s)}
                  className={`py-3 px-3.5 rounded-2xl border-2 font-black text-xs flex items-center gap-1.5 transition ${
                    slowMo
                      ? 'bg-[#e6faf3] border-[#2dd4bf] text-[#115e59]'
                      : 'bg-[#fbf8f4] border-[#e5dcd2] text-[#6d7891] hover:border-[#7c68d8]'
                  }`}
                  title="Run at gentle turtle speed so you can trace every block!"
                >
                  <span>🐢</span>
                  <span>{slowMo ? 'Slow-Mo ON' : 'Slow-Mo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRun(false)}
                  disabled={blocks.length === 0}
                  className="flex-1 min-w-[165px] py-3 px-4 rounded-2xl bg-[#7c68d8] hover:bg-[#6954c9] disabled:opacity-40 text-white font-black text-sm shadow-sm flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {startTrigger === 'runClick' ? 'Test on Screen' : 'Arm & Wait on Screen'}
                </button>

                <button
                  type="button"
                  onClick={() => handleRun(true)}
                  disabled={blocks.length === 0}
                  className={`flex-1 min-w-[185px] py-3 px-4 rounded-2xl font-black text-sm shadow-sm flex items-center justify-center gap-2 transition ${
                    connectionMode !== 'disconnected'
                      ? 'bg-[#158062] hover:bg-[#116950] text-white'
                      : 'bg-[#f46b87] hover:bg-[#d94867] text-white'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {connectionMode !== 'disconnected'
                    ? `Run on Real ${calibration.botName}!`
                    : `Connect & Run on Real ${calibration.botName}`}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleStop}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#ef4444] hover:bg-[#dc2626] text-white font-black text-base shadow-md flex items-center justify-center gap-2 animate-pulse"
              >
                <Square className="w-5 h-5 fill-current" />
                STOP ROBOT!
              </button>
            )}
          </div>
        </div>

        {/* Right: Sticky 2D Virtual Arena + Live Sensor Sensitivity Tuner (5 cols) */}
        <div className="lg:col-span-5 lg:sticky lg:top-4 self-start flex flex-col gap-3">
          <VirtualArena
            botState={botState}
            calibration={calibration}
            toyProps={toyProps}
            onChangeToyProps={setToyProps}
            trackMode={trackMode}
            onChangeTrackMode={setTrackMode}
            roomDark={roomDark}
            onToggleRoomDark={() => setRoomDark((d) => !d)}
            roomLoud={roomLoud}
            onToggleRoomLoud={() => setRoomLoud((l) => !l)}
            onResetArena={() => {
              setCollectedIds([]);
              resetArenaPose();
            }}
            onToggleSensorTuner={() => setShowSensorTuner((s) => !s)}
            isConnectedHardware={connectionMode !== 'disconnected'}
            collectibles={collectibles}
            collectedIds={collectedIds}
            ghostPath={ghostPath}
          />
          {showSensorTuner && (
            <SensorTunerPanel
              calibration={calibration}
              botState={botState}
              isConnectedHardware={connectionMode !== 'disconnected'}
              onUpdateCalibration={onUpdateCalibration}
              compact
            />
          )}
        </div>
      </div>
    </div>
  );
};
