import { charactersById, recommendedTeams } from '../data';
import { useApp } from '../state';
import type { TeamMode } from '../types';
import CharacterAvatar from './CharacterAvatar';

export const MAX_TEAM_SIZE = 3;

export const MODE_META: Record<TeamMode, { label: string; short: string }> = {
  tower: { label: 'Tower of Adversity', short: 'ToA' },
  wastes: { label: 'Whimpering Wastes', short: 'WW' },
};

/** Prydwen rating (5-11) to tier label, highest first. */
export const TIERS = [
  { label: 'Z', rating: 11 },
  { label: 'S', rating: 10 },
  { label: 'A', rating: 9 },
  { label: 'B', rating: 8 },
  { label: 'C', rating: 7 },
  { label: 'D', rating: 6 },
  { label: 'E', rating: 5 },
] as const;

export const tierKey = (label: string) => label.toLowerCase().replace('.', '-');

export function ratingTier(rating: number): string | null {
  return TIERS.find((tier) => tier.rating === rating)?.label ?? null;
}

/**
 * A character's best Prydwen team rating per mode: the highest-rated
 * recommended team they appear in (1 = not listed for that mode).
 */
export function bestTeamRatings(characterId: string): Record<TeamMode, number> {
  const best: Record<TeamMode, number> = { tower: 1, wastes: 1 };
  for (const team of recommendedTeams) {
    if (!team.characterIds.includes(characterId)) continue;
    best.tower = Math.max(best.tower, team.ratings.tower);
    best.wastes = Math.max(best.wastes, team.ratings.wastes);
  }
  return best;
}

/** Tower and Wastes tier letters for a character, from their best team. */
export function CharacterTierBadges({ characterId }: { characterId: string }) {
  const ratings = bestTeamRatings(characterId);
  const modes = (Object.keys(MODE_META) as TeamMode[])
    .map((mode) => ({ mode, tier: ratingTier(ratings[mode]) }))
    .filter((entry): entry is { mode: TeamMode; tier: string } =>
      Boolean(entry.tier),
    );
  if (modes.length === 0) {
    return <span className="character-tiers is-unrated">Not rated</span>;
  }
  return (
    <span className="character-tiers">
      {modes.map(({ mode, tier }) => (
        <span
          key={mode}
          className={`tier-badge tier-${tierKey(tier)}`}
          title={`${MODE_META[mode].label}: best team is ${tier} tier (Prydwen)`}
        >
          <ModeIcon mode={mode} />
          <span className="tier-badge-mode">{MODE_META[mode].short}</span>
          {tier}
        </span>
      ))}
    </span>
  );
}

export function ReadyBadge() {
  return (
    <span className="ready-badge" title="You own every character in this team">
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <path
          d="m3.5 8.5 3 3 6-7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Ready
    </span>
  );
}

export function ModeIcon({ mode }: { mode: TeamMode }) {
  if (mode === 'tower') {
    return (
      <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
        <path
          d="M8 1.6 11.8 5.2v9.2H4.2V5.2L8 1.6Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M6.6 14.4v-3.2a1.4 1.4 0 0 1 2.8 0v3.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <path
        d="M8 2.4a5 5 0 0 0-3.1 8.9v1.3a1.1 1.1 0 0 0 1.1 1.1h4a1.1 1.1 0 0 0 1.1-1.1v-1.3A5 5 0 0 0 8 2.4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="6.2" cy="6.9" r="1.05" fill="currentColor" />
      <circle cx="9.8" cy="6.9" r="1.05" fill="currentColor" />
    </svg>
  );
}

interface BadgeProps {
  mode?: TeamMode;
  onChange?: (mode: TeamMode) => void;
}

export function TeamModeBadge({ mode, onChange }: BadgeProps) {
  if (!mode) {
    if (!onChange) return null;
    return (
      <button
        type="button"
        className="mode-badge mode-none"
        onClick={() => onChange('tower')}
        title="Assign Tower of Adversity or Whimpering Wastes"
      >
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path
            d="M8 4v8M4 8h8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
        <span>Set mode</span>
      </button>
    );
  }

  const meta = MODE_META[mode];
  const content = (
    <>
      <ModeIcon mode={mode} />
      <span>{meta.label}</span>
    </>
  );

  if (!onChange) {
    return (
      <span className={`mode-badge mode-${mode}`} title={meta.label}>
        {content}
      </span>
    );
  }

  const next: TeamMode = mode === 'tower' ? 'wastes' : 'tower';
  return (
    <button
      type="button"
      className={`mode-badge mode-${mode}`}
      onClick={() => onChange(next)}
      title={`${meta.label} — click to switch to ${MODE_META[next].label}`}
    >
      {content}
    </button>
  );
}

interface RosterProps {
  characterIds: string[];
  size?: 'md' | 'xl';
  pad?: boolean;
  highlightId?: string;
}

export function TeamRoster({
  characterIds,
  size = 'xl',
  pad = true,
  highlightId,
}: RosterProps) {
  const { ownedIds } = useApp();
  const emptySlots = pad ? Math.max(0, MAX_TEAM_SIZE - characterIds.length) : 0;

  return (
    <div className="team-roster">
      {characterIds.map((id) => {
        const member = charactersById.get(id);
        // Only dim once the user has started marking owned characters,
        // otherwise every team would look greyed out.
        const missing = ownedIds.size > 0 && !ownedIds.has(id);
        const slotClass = [
          'team-slot',
          highlightId === id && 'team-slot-highlight',
          missing && 'team-slot-missing',
        ]
          .filter(Boolean)
          .join(' ');
        if (!member) {
          return (
            <span
              key={id}
              className={`${slotClass} avatar avatar-${size} avatar-unknown`}
              role="img"
              aria-label={id}
              title={id}
            >
              <span className="avatar-fallback">?</span>
            </span>
          );
        }
        return (
          <span
            key={id}
            className={slotClass}
            role="img"
            aria-label={missing ? `${member.name} (not owned)` : member.name}
            title={missing ? `${member.name} (not owned)` : member.name}
          >
            <CharacterAvatar character={member} size={size} />
          </span>
        );
      })}
      {Array.from({ length: emptySlots }).map((_, index) => (
        <span
          key={`empty-${index}`}
          className={`team-slot avatar avatar-${size} avatar-empty`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
