import {Clock, Package, Shield, Sparkles, Star, Trophy, X} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {
  ASSETS_MANIFEST,
  getConfig,
  LandscapeId,
  THEME,
  TREE_SPECIES,
  TreeSpeciesId,
} from './constants';
import {
  computePlanterLevel,
  ForestEntry,
  ForestFilter,
  getDateKey,
  getLandscapeSpec,
  getSpeciesSpec,
  isWithinThisWeek,
  ThemeMode,
} from './forestTypes';
import {MenuOverlay} from './utils/helper';

export interface ForestModalProps {
  initialTab: 'plot' | 'shop';
  theme: ThemeMode;
  selectedLandscape: LandscapeId;
  coins: number;
  xp: number;
  streak: number;
  unlockedSpecies: TreeSpeciesId[];
  selectedSpecies: TreeSpeciesId;
  forestEntries: ForestEntry[];
  onClose: () => void;
  onSelectSpecies: (id: TreeSpeciesId) => void;
  onUnlockSpecies: (id: TreeSpeciesId) => void;
}

export function ForestModal({
  initialTab,
  theme,
  selectedLandscape,
  coins,
  xp,
  streak,
  unlockedSpecies,
  selectedSpecies,
  forestEntries,
  onClose,
  onSelectSpecies,
  onUnlockSpecies,
}: ForestModalProps) {
  const [activeTab, setActiveTab] = useState<'plot' | 'shop'>(initialTab);
  const [filter, setFilter] = useState<ForestFilter>('all');
  const [inspectedEntry, setInspectedEntry] = useState<ForestEntry | null>(
    null,
  );

  const isTwilight = theme === 'twilight';
  const landscapeSpec = getLandscapeSpec(selectedLandscape);
  const xpPerLevel = Math.max(1, getConfig('xpPerLevel'));
  const level = computePlanterLevel(xp);
  const xpInLevel = xp % xpPerLevel;
  const xpPercent = Math.min(100, Math.round((xpInLevel / xpPerLevel) * 100));

  const nowTs = Date.now();
  const todayKey = getDateKey(nowTs);

  const filterLabel =
    filter === 'today'
      ? 'Today'
      : filter === 'week'
        ? 'This Week'
        : 'All Time';

  const filteredEntries = useMemo(() => {
    return forestEntries.filter((entry) => {
      if (filter === 'today') return getDateKey(entry.timestamp) === todayKey;
      if (filter === 'week') return isWithinThisWeek(entry.timestamp, nowTs);
      return true;
    });
  }, [forestEntries, filter, todayKey, nowTs]);

  const filteredAliveCount = useMemo(
    () => filteredEntries.filter((e) => e.status === 'alive').length,
    [filteredEntries],
  );

  const filteredWitheredCount = useMemo(
    () => filteredEntries.filter((e) => e.status === 'withered').length,
    [filteredEntries],
  );

  const filteredFocusedMinutes = useMemo(
    () =>
      filteredEntries
        .filter((e) => e.status === 'alive')
        .reduce((sum, e) => sum + e.durationMinutes, 0),
    [filteredEntries],
  );

  const formattedFocusedTime = useMemo(() => {
    if (filteredFocusedMinutes < 60) return `${filteredFocusedMinutes}m`;
    const hours = Math.floor(filteredFocusedMinutes / 60);
    const mins = filteredFocusedMinutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }, [filteredFocusedMinutes]);

  const surfaceCard = isTwilight
    ? 'bg-[#242321] border-[#353432] text-[#F1F0ED]'
    : 'bg-[#fdfcf9] border-[#1c1917]/15 text-[#1c1917]';

  const subtleCard = isTwilight
    ? 'bg-[#20201F] border-[#353432]'
    : 'bg-[#f0ede5] border-[#1c1917]/12';

  const mutedText = isTwilight ? 'text-[#96938D]' : 'text-[#57534e]';

  return (
    <MenuOverlay tone="neutral" zIndex={38} layout="card">
      <div
        className={`w-full max-w-2xl max-h-[calc(100dvh-16px)] overflow-y-auto touch-auto rounded-xl border shadow-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 flex flex-col gap-3 [@media(max-height:450px)]:gap-2 ${surfaceCard}`}
        style={{fontFamily: THEME.bodyFont}}>
        {/* Top Row: Title, Coin Balance, Close */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy
              size={20}
              className={isTwilight ? 'text-[#D8AD60]' : 'text-[#2d6a4f]'}
            />
            <h2
              className="text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-normal tracking-tight truncate"
              style={{fontFamily: THEME.displayFont}}>
              My Campus Forest
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${subtleCard}`}>
              <img
                src={ASSETS_MANIFEST.icon_focus_coin}
                alt="Focus Coins"
                className="w-4 h-4 object-contain"
              />
              <span style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>{coins}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Campus Forest"
              className={`min-w-[44px] min-h-[44px] rounded-lg border flex items-center justify-center transition-colors ${
                isTwilight
                  ? 'bg-[#20201F] border-[#353432] hover:bg-[#2c2b28] text-[#F1F0ED]'
                  : 'bg-[#f0ede5] border-[#1c1917]/15 hover:bg-[#ece8de] text-[#1c1917]'
              }`}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Global Planter Level & XP Banner */}
        <div
          className={`rounded-lg border p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${subtleCard}`}>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1 font-semibold">
              <Star size={14} className={isTwilight ? 'text-[#D8AD60]' : 'text-[#92400e]'} />
              <span style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>Planter Lv.{level}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div
                className={`w-20 sm:w-28 h-2 rounded-full overflow-hidden ${
                  isTwilight ? 'bg-[#353432]' : 'bg-[#1c1917]/12'
                }`}>
                <div
                  className={`h-full transition-all duration-300 ${
                    isTwilight ? 'bg-[#55B99B]' : 'bg-[#2d6a4f]'
                  }`}
                  style={{width: `${xpPercent}%`}}
                />
              </div>
              <span
                className={`text-[11px] ${mutedText}`}
                style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
                {xpInLevel}/{xpPerLevel} XP
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 font-semibold" style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
            <span className="inline-flex items-center gap-1">
              <Shield size={13} className={isTwilight ? 'text-[#D8AD60]' : 'text-[#92400e]'} />
              {streak}d Streak
            </span>
            <span className={mutedText}>
              {unlockedSpecies.length}/{TREE_SPECIES.length} Species
            </span>
          </div>
        </div>

        {/* Dynamic Filter-Responsive Stats Strip (Trees Grown, Withered, Focused Time) */}
        <div className="grid grid-cols-3 gap-2">
          <div
            className={`rounded-lg border px-2.5 py-2 flex flex-col items-center justify-center text-center ${subtleCard}`}>
            <span
              className={`text-base sm:text-lg font-bold leading-tight ${
                isTwilight ? 'text-[#55B99B]' : 'text-[#2d6a4f]'
              }`}
              style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
              {filteredAliveCount}
            </span>
            <span className={`text-[10px] sm:text-[11px] font-semibold ${mutedText}`}>
              Trees Grown
            </span>
          </div>
          <div
            className={`rounded-lg border px-2.5 py-2 flex flex-col items-center justify-center text-center ${subtleCard}`}>
            <span
              className={`text-base sm:text-lg font-bold leading-tight ${
                filteredWitheredCount > 0
                  ? isTwilight
                    ? 'text-[#D97962]'
                    : 'text-[#9a3412]'
                  : mutedText
              }`}
              style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
              {filteredWitheredCount}
            </span>
            <span className={`text-[10px] sm:text-[11px] font-semibold ${mutedText}`}>
              Withered
            </span>
          </div>
          <div
            className={`rounded-lg border px-2.5 py-2 flex flex-col items-center justify-center text-center ${subtleCard}`}>
            <span
              className={`text-base sm:text-lg font-bold leading-tight inline-flex items-center gap-1 ${
                isTwilight ? 'text-[#D8AD60]' : 'text-[#92400e]'
              }`}
              style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
              <Clock size={13} className="shrink-0" />
              {formattedFocusedTime}
            </span>
            <span className={`text-[10px] sm:text-[11px] font-semibold ${mutedText}`}>
              Focused · {filterLabel}
            </span>
          </div>
        </div>

        {/* Tabs: Plot vs Species Shop */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('plot')}
            className={`min-h-[44px] rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-1.5 border ${
              activeTab === 'plot'
                ? isTwilight
                  ? 'bg-[#FFFFFF] text-[#171717] border-[#FFFFFF]'
                  : 'bg-[#1c1917] text-[#f7f5f0] border-[#1c1917]'
                : isTwilight
                  ? 'bg-[#20201F] border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                  : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#1c1917] hover:bg-[#ece8de]'
            }`}>
            <Sparkles size={16} />
            Forest Plot ({filteredAliveCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`min-h-[44px] rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-1.5 border ${
              activeTab === 'shop'
                ? isTwilight
                  ? 'bg-[#FFFFFF] text-[#171717] border-[#FFFFFF]'
                  : 'bg-[#1c1917] text-[#f7f5f0] border-[#1c1917]'
                : isTwilight
                  ? 'bg-[#20201F] border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                  : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#1c1917] hover:bg-[#ece8de]'
            }`}>
            <Package size={16} />
            Species Shop ({unlockedSpecies.length}/{TREE_SPECIES.length})
          </button>
        </div>

        {/* TAB 1: Dynamic Campus Forest Plot (Only actual planted trees — zero empty placeholders) */}
        {activeTab === 'plot' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['today', 'week', 'all'] as ForestFilter[]).map((f) => {
                  const labels: Record<ForestFilter, string> = {
                    today: 'Today',
                    week: 'This Week',
                    all: 'All Time',
                  };
                  const active = filter === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        setFilter(f);
                        setInspectedEntry(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? isTwilight
                            ? 'bg-[#55B99B] text-[#171717] border-[#55B99B]'
                            : 'bg-[#2d6a4f] text-[#f7f5f0] border-[#2d6a4f]'
                          : isTwilight
                            ? 'bg-[#20201F] border-[#353432] text-[#96938D] hover:bg-[#2c2b28] hover:text-[#F1F0ED]'
                            : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#57534e] hover:bg-[#ece8de] hover:text-[#1c1917]'
                      }`}>
                      {labels[f]}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Planted Tree Count Pill reflecting active filter */}
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                    isTwilight
                      ? 'bg-[#55B99B]/15 border-[#55B99B]/35 text-[#55B99B]'
                      : 'bg-[#2d6a4f]/10 border-[#2d6a4f]/25 text-[#2d6a4f]'
                  }`}
                  style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
                  <Sparkles size={11} className="shrink-0" />
                  <span>
                    {filteredAliveCount}{' '}
                    {filteredAliveCount === 1 ? 'Tree' : 'Trees'} Planted ·{' '}
                    {filterLabel}
                  </span>
                </span>
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              /* Cozy, welcoming empty-forest card */
              <div
                className={`rounded-xl border border-dashed p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-2.5 ${
                  isTwilight
                    ? 'bg-[#171717]/75 border-[#353432]'
                    : 'bg-[#f0ede5]/80 border-[#1c1917]/20'
                }`}>
                <div
                  className={`w-16 h-16 rounded-xl flex items-center justify-center p-2 border ${
                    isTwilight
                      ? 'bg-[#20201F] border-[#353432]'
                      : 'bg-[#fdfcf9] border-[#1c1917]/12'
                  }`}>
                  <img
                    src={ASSETS_MANIFEST.stage_sprout}
                    alt="Young sprout"
                    className="w-full h-full object-contain drop-shadow-sm"
                  />
                </div>
                <div
                  className="text-base sm:text-lg font-normal"
                  style={{fontFamily: THEME.displayFont}}>
                  {filter === 'today'
                    ? 'No trees planted today yet'
                    : filter === 'week'
                      ? 'No trees planted this week yet'
                      : 'Your Campus Forest awaits its first sapling'}
                </div>
                <p className={`text-xs max-w-xs leading-relaxed ${mutedText}`}>
                  Start a calm focus session in your{' '}
                  <strong className="font-semibold">{landscapeSpec.name}</strong>{' '}
                  sanctuary to grow a tree and watch your personal grove bloom.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className={`mt-1 min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isTwilight
                      ? 'bg-[#FFFFFF] hover:bg-[#E6E4DF] text-[#171717]'
                      : 'bg-[#1c1917] hover:bg-[#2e2926] text-[#f7f5f0]'
                  }`}>
                  Return to Sanctuary
                </button>
              </div>
            ) : (
              <>
                {/* Render ONLY actual planted trees matching the active filter */}
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {filteredEntries.map((entry) => {
                    const isSelected = inspectedEntry?.id === entry.id;
                    const spec = getSpeciesSpec(entry.speciesId);
                    const imgSrc =
                      entry.status === 'withered'
                        ? ASSETS_MANIFEST.tree_withered
                        : ASSETS_MANIFEST[spec.assetKey];

                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setInspectedEntry(entry)}
                        title={`${spec.name} · ${entry.subject} (${entry.durationMinutes}m)`}
                        className={`aspect-square rounded-lg border flex flex-col items-center justify-center p-1.5 relative transition-all ${
                          isSelected
                            ? isTwilight
                              ? 'border-[#D8AD60] ring-2 ring-[#D8AD60]/50 scale-[1.03]'
                              : 'border-[#92400e] ring-2 ring-[#92400e]/40 scale-[1.03]'
                            : entry.status === 'withered'
                              ? isTwilight
                                ? 'bg-[#20201F] border-[#353432] hover:border-[#77746F]'
                                : 'bg-[#e8e4da] border-[#1c1917]/15 hover:border-[#1c1917]/35'
                              : isTwilight
                                ? landscapeSpec.plotTileTwilight
                                : landscapeSpec.plotTileDaylight
                        }`}>
                        <img
                          src={imgSrc}
                          alt={
                            entry.status === 'withered'
                              ? 'Withered tree'
                              : spec.name
                          }
                          className="w-full h-full object-contain drop-shadow-sm"
                        />
                        {entry.strictMode && entry.status === 'alive' && (
                          <span
                            className={`absolute top-1 right-1 w-2.5 h-2.5 rounded-full border ${
                              isTwilight
                                ? 'bg-[#D8AD60] border-[#171717]/40'
                                : 'bg-[#92400e] border-[#fdfcf9]'
                            }`}
                            title="Strict Mode Bonus"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Inspected Tile Detail Bar */}
                {inspectedEntry ? (
                  <div
                    className={`rounded-lg border p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${subtleCard}`}>
                    <div className="flex items-center gap-2">
                      <img
                        src={
                          inspectedEntry.status === 'withered'
                            ? ASSETS_MANIFEST.tree_withered
                            : ASSETS_MANIFEST[
                                getSpeciesSpec(inspectedEntry.speciesId)
                                  .assetKey
                              ]
                        }
                        alt="Selected tree"
                        className="w-8 h-8 object-contain"
                      />
                      <div>
                        <div className="font-semibold">
                          {getSpeciesSpec(inspectedEntry.speciesId).name}{' '}
                          <span
                            className={
                              inspectedEntry.status === 'withered'
                                ? isTwilight
                                  ? 'text-[#D97962]'
                                  : 'text-[#9a3412]'
                                : isTwilight
                                  ? 'text-[#55B99B]'
                                  : 'text-[#2d6a4f]'
                            }>
                            (
                            {inspectedEntry.status === 'withered'
                              ? 'Withered'
                              : 'Thriving'}
                            )
                          </span>
                        </div>
                        <div className={`text-[11px] ${mutedText}`} style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
                          {inspectedEntry.subject} ·{' '}
                          {inspectedEntry.durationMinutes}m
                          {inspectedEntry.strictMode ? ' · Strict (+20%)' : ''}{' '}
                          ·{' '}
                          {new Date(
                            inspectedEntry.timestamp,
                          ).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    {inspectedEntry.status === 'alive' && (
                      <div
                        className={`font-semibold ${isTwilight ? 'text-[#D8AD60]' : 'text-[#92400e]'}`}
                        style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
                        +{inspectedEntry.coinsEarned} Coins · +
                        {inspectedEntry.xpEarned} XP
                      </div>
                    )}
                  </div>
                ) : (
                  <p className={`text-xs text-center ${mutedText}`}>
                    Tap any planted tree above to inspect its study log.
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: Species Shop (12 Botanical Species) */}
        {activeTab === 'shop' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TREE_SPECIES.map((species) => {
              const isUnlocked = unlockedSpecies.includes(species.id);
              const isSelected = selectedSpecies === species.id;
              const canAfford = coins >= species.cost;

              return (
                <div
                  key={species.id}
                  className={`rounded-lg border p-3 flex items-center gap-3 transition-all ${
                    isSelected
                      ? isTwilight
                        ? 'border-[#55B99B] ring-1 ring-[#55B99B]/40 bg-[#20201F]'
                        : 'border-[#2d6a4f] ring-1 ring-[#2d6a4f]/30 bg-[#f0ede5]'
                      : isTwilight
                        ? 'border-[#353432] bg-[#20201F]'
                        : 'border-[#1c1917]/12 bg-[#f0ede5]'
                  }`}>
                  <div
                    className={`w-16 h-16 shrink-0 rounded-lg flex items-center justify-center p-1.5 border ${
                      isTwilight
                        ? 'bg-[#171717] border-[#353432]'
                        : 'bg-[#fdfcf9] border-[#1c1917]/12'
                    }`}>
                    <img
                      src={ASSETS_MANIFEST[species.assetKey]}
                      alt={species.name}
                      className={`w-full h-full object-contain ${
                        !isUnlocked ? 'opacity-80' : ''
                      }`}
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-sm truncate">
                        {species.name}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                          isTwilight
                            ? 'bg-[#2c2b28] text-[#96938D]'
                            : 'bg-[#1c1917]/8 text-[#57534e]'
                        }`}
                        style={{fontFamily: THEME.monoFont}}>
                        {species.silhouetteLabel}
                      </span>
                    </div>
                    <p className={`text-[11px] leading-snug ${mutedText}`}>
                      {species.tagline}
                    </p>

                    <div className="mt-1">
                      {isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectSpecies(species.id)}
                          className={`w-full min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                            isSelected
                              ? isTwilight
                                ? 'bg-[#55B99B] text-[#171717] cursor-default'
                                : 'bg-[#2d6a4f] text-[#f7f5f0] cursor-default'
                              : isTwilight
                                ? 'bg-[#2c2b28] hover:bg-[#55B99B] hover:text-[#171717] text-[#F1F0ED]'
                                : 'bg-[#e8e4da] hover:bg-[#2d6a4f] hover:text-[#f7f5f0] text-[#1c1917]'
                          }`}>
                          {isSelected ? 'Equipped for Planting' : 'Select Tree'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUnlockSpecies(species.id)}
                          style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}
                          className={`w-full min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                            canAfford
                              ? isTwilight
                                ? 'bg-[#D8AD60] hover:bg-[#e2bb75] text-[#171717]'
                                : 'bg-[#92400e] hover:bg-[#78350f] text-[#f7f5f0]'
                              : isTwilight
                                ? 'bg-[#2c2b28] text-[#77746F] border border-[#353432]'
                                : 'bg-[#e8e4da] text-[#78716c] border border-[#1c1917]/12'
                          }`}>
                          <img
                            src={ASSETS_MANIFEST.icon_focus_coin}
                            alt=""
                            className="w-3.5 h-3.5 object-contain"
                          />
                          Unlock · {species.cost} Coins
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </MenuOverlay>
  );
}
