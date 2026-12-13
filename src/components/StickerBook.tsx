import React, { useState } from 'react';
import { Lock, Volume2 } from 'lucide-react';
import { BOT_HATS, CHASSIS_SKINS, STICKER_BADGES, TOY_FRIENDS } from '../data/curriculum';
import { speakUkAloud } from '../lib/soundAndSpeech';
import type { MbotCalibration, UserProgress } from '../types';

interface StickerBookProps {
  progress: UserProgress;
  calibration: MbotCalibration;
  onUpdateCalibration: (patch: Partial<MbotCalibration>) => void;
}

export const StickerBook: React.FC<StickerBookProps> = ({
  progress,
  calibration,
  onUpdateCalibration,
}) => {
  const [buddyMessage, setBuddyMessage] = useState(
    `Tap any unlocked sticker to hear Chicky, Enid, Octy, or Lamby cheer for ${calibration.commanderName}!`
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Robot Makeover & Hat Wardrobe Card */}
      <div className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-5 flex items-center gap-4">
          <div
            className={`w-24 h-24 rounded-3xl border-4 flex flex-col items-center justify-center relative shrink-0 ${
              (CHASSIS_SKINS.find((s) => s.id === (calibration.chassisSkin || 'classic'))?.previewClass) ||
              (calibration.chassisColor === 'pink'
                ? 'bg-[#ffe4ea] border-[#f46b87]'
                : 'bg-[#e5f3ff] border-[#3898ec]')
            }`}
          >
            {calibration.botHat && (
              <span className="text-3xl -mt-3 leading-none">{calibration.botHat}</span>
            )}
            <span className="text-4xl">🤖</span>
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7c68d8]">
              Robot Wardrobe
            </span>
            <h2 className="text-xl font-black text-[#25304a]">
              Dress Up {calibration.botName}
            </h2>
            <p className="text-xs font-bold text-[#6d7891] mt-0.5">
              Collect ⭐ Stars to unlock silly hats for your mBot!
            </p>
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col gap-3">
          {/* Name & Chassis Colour */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <label className="text-xs font-extrabold text-[#25304a] flex items-center gap-1.5">
              Robot Name:
              <input
                type="text"
                value={calibration.botName}
                onChange={(e) => onUpdateCalibration({ botName: e.target.value || 'mBot' })}
                className="px-2.5 py-1 rounded-xl border-2 border-[#dfd5c9] text-xs font-extrabold w-32"
              />
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateCalibration({ chassisColor: 'blue', chassisSkin: 'classic' })}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border-2 ${
                  calibration.chassisColor === 'blue' && (calibration.chassisSkin || 'classic') === 'classic'
                    ? 'bg-[#3898ec] text-white border-[#1d68b8]'
                    : 'bg-white text-[#25304a] border-[#dfd5c9]'
                }`}
              >
                💙 Classic Blue
              </button>
              <button
                type="button"
                onClick={() => onUpdateCalibration({ chassisColor: 'pink', chassisSkin: 'classic' })}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border-2 ${
                  calibration.chassisColor === 'pink' && (calibration.chassisSkin || 'classic') === 'classic'
                    ? 'bg-[#f46b87] text-white border-[#be2e50]'
                    : 'bg-white text-[#25304a] border-[#dfd5c9]'
                }`}
              >
                🩷 Rose Pink
              </button>
            </div>
          </div>

          {/* Unlockable Robot Chassis Skins */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-black uppercase text-[#6d7891] mr-1">Skins:</span>
            {CHASSIS_SKINS.map((sk) => {
              const unlocked = progress.stars >= sk.starsNeeded;
              const active = (calibration.chassisSkin || 'classic') === sk.id;
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onUpdateCalibration({ chassisSkin: sk.id })}
                  className={`px-2.5 py-1 rounded-full text-xs font-extrabold border-2 flex items-center gap-1 transition ${
                    active
                      ? 'bg-[#f3f0ff] border-[#7c68d8] text-[#5643c7]'
                      : unlocked
                        ? 'bg-white border-[#e5dcd2] text-[#25304a] hover:border-[#7c68d8]'
                        : 'bg-[#f8f5f0] border-[#ebe2d8] text-[#9ca3af] opacity-70 cursor-not-allowed'
                  }`}
                >
                  <span>{sk.icon}</span>
                  <span>{sk.label}</span>
                  {!unlocked && <span className="text-[10px]">({sk.starsNeeded}⭐)</span>}
                </button>
              );
            })}
          </div>

          {/* Unlockable Hats */}
          <div className="flex items-center gap-2 flex-wrap">
            {BOT_HATS.map((hat) => {
              const unlocked = progress.stars >= hat.starsNeeded;
              const active = calibration.botHat === hat.id;
              return (
                <button
                  key={hat.label}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onUpdateCalibration({ botHat: hat.id })}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-extrabold border-2 flex items-center gap-1 transition ${
                    active
                      ? 'bg-[#f3f0ff] border-[#7c68d8] text-[#5643c7]'
                      : unlocked
                        ? 'bg-white border-[#e5dcd2] text-[#25304a] hover:border-[#7c68d8]'
                        : 'bg-[#f8f5f0] border-[#ebe2d8] text-[#9ca3af] opacity-70 cursor-not-allowed'
                  }`}
                >
                  <span>{hat.id || '✨'}</span>
                  <span>{hat.label}</span>
                  {!unlocked && <span className="text-[10px]">({hat.starsNeeded}⭐)</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sticker Album Header */}
      <div className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <div>
            <h2 className="text-xl font-black text-[#25304a]">
              📖 {calibration.commanderName}&apos;s Robotics Sticker Book
            </h2>
            <p className="text-xs font-bold text-[#7c68d8] mt-0.5 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" />
              {buddyMessage}
            </p>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-[#fff4db] border border-[#f8cc71] font-black text-sm text-[#92400e]">
            ⭐ {progress.stars} Total Stars
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {STICKER_BADGES.map((badge) => {
            const unlocked = badge.unlockCheck(progress);
            const friend = TOY_FRIENDS[badge.friend];
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => {
                  const text = unlocked
                    ? badge.quote
                    : `Locked sticker: ${badge.name}. ${badge.description}`;
                  setBuddyMessage(text);
                  speakUkAloud(text, calibration.voiceEnabled);
                }}
                className={`rounded-2xl border-2 p-3.5 text-left flex flex-col justify-between gap-2 transition ${
                  unlocked
                    ? 'bg-[#fffcf7] border-[#ffd36e] hover:scale-[1.02] shadow-xs'
                    : 'bg-[#f8f5f0] border-[#e8dfd5] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{unlocked ? badge.icon : '❔'}</span>
                  {unlocked ? (
                    <img
                      src={friend.pose}
                      alt={friend.name}
                      className="w-9 h-9 object-contain"
                    />
                  ) : (
                    <Lock className="w-4 h-4 text-[#9ca3af]" />
                  )}
                </div>
                <div>
                  <div className="font-black text-sm text-[#25304a]">{badge.name}</div>
                  <div className="text-[11px] font-bold text-[#6d7891] mt-0.5 leading-snug">
                    {badge.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
