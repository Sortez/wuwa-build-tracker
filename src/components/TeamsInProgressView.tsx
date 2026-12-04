import { charactersById, recommendedTeams } from '../data';
import { useBannerPhase } from '../lib/bannerPhase';
import { useApp } from '../state';
import type { BannerPhase, GoalTeam, RecommendedTeam } from '../types';
import CharacterAvatar from './CharacterAvatar';
import TeamComposer from './TeamComposer';
import {
  ModeIcon,
  ratingTier,
  ReadyBadge,
  TeamRoster,
  tierKey,
} from './TeamParts';

/** S tier (10) and above in at least one mode counts as a premium team. */
const PREMIUM_RATING = 10;

const bestRating = (team: RecommendedTeam) =>
  Math.max(team.ratings.tower, team.ratings.wastes);

/** Characters on a banner that is still open today. */
function bannerCharacterIds(phase: BannerPhase): Set<string> {
  const today = new Date().toISOString().slice(0, 10);
  if (phase.start > today) return new Set();
  return new Set(
    phase.banners
      .filter((banner) => (banner.end ?? phase.end) >= today)
      .flatMap((banner) => banner.characterIds),
  );
}

function TierBadges({ team }: { team: RecommendedTeam }) {
  const tower = ratingTier(team.ratings.tower);
  const wastes = ratingTier(team.ratings.wastes);
  return (
    <span className="character-team-tiers">
      {tower && (
        <span
          className={`tier-badge tier-${tierKey(tower)}`}
          title={`Tower of Adversity · ${tower}`}
        >
          <ModeIcon mode="tower" />
          {tower}
        </span>
      )}
      {wastes && (
        <span
          className={`tier-badge tier-${tierKey(wastes)}`}
          title={`Whimpering Wastes · ${wastes}`}
        >
          <ModeIcon mode="wastes" />
          {wastes}
        </span>
      )}
    </span>
  );
}

function BannerTag() {
  return (
    <span className="on-banner-tag" title="Featured on a banner right now">
      On banner now
    </span>
  );
}

interface FocusGroup {
  characterId: string;
  teams: RecommendedTeam[];
}

function FocusCard({
  group,
  onBanner,
  trackedIds,
  onTrack,
}: {
  group: FocusGroup;
  onBanner: boolean;
  trackedIds: ReadonlySet<string>;
  onTrack: (team: RecommendedTeam) => void;
}) {
  const character = charactersById.get(group.characterId);
  if (!character) return null;
  const count = group.teams.length;
  return (
    <article className="focus-card">
      <header className="focus-card-head">
        <CharacterAvatar character={character} size="lg" />
        <div className="focus-card-title">
          <span className="focus-kicker">Pull next</span>
          <h3>{character.name}</h3>
          <span className="muted small">
            Completes {count} premium {count === 1 ? 'team' : 'teams'}
          </span>
          {onBanner && <BannerTag />}
        </div>
      </header>
      <div className="focus-teams">
        {group.teams.map((team) => {
          const tracked = trackedIds.has(team.id);
          return (
            <div key={team.id} className="focus-team">
              <div className="focus-team-head">
                <span className="character-team-name">{team.name}</span>
                <TierBadges team={team} />
              </div>
              <div className="focus-team-row">
                <TeamRoster
                  characterIds={team.characterIds}
                  size="md"
                  pad={false}
                  highlightId={group.characterId}
                />
                <button
                  type="button"
                  className="ghost-button"
                  disabled={tracked}
                  onClick={() => onTrack(team)}
                  title={
                    tracked
                      ? 'Already in your goal teams'
                      : 'Add this team to your goal teams'
                  }
                >
                  {tracked ? 'Tracked' : 'Track'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

function GoalCard({
  team,
  bannerIds,
  onRemove,
}: {
  team: GoalTeam;
  bannerIds: ReadonlySet<string>;
  onRemove: () => void;
}) {
  const { ownedIds } = useApp();
  const ownedCount = team.characterIds.filter((id) => ownedIds.has(id)).length;
  const missing = team.characterIds.filter((id) => !ownedIds.has(id));
  const total = team.characterIds.length;
  const complete = missing.length === 0;

  return (
    <article className="team-card goal-card">
      <header className="team-card-head">
        <div className="team-card-heading">
          <h4>{team.name}</h4>
          {complete ? (
            <ReadyBadge />
          ) : (
            <span className="muted small">
              {ownedCount}/{total} owned
            </span>
          )}
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={onRemove}
          aria-label={`Remove ${team.name}`}
          title="Remove goal"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path
              d="M4 4l8 8M12 4l-8 8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </header>
      <div
        className="goal-meter"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={ownedCount}
        aria-label={`${ownedCount} of ${total} owned`}
      >
        <span style={{ width: `${(ownedCount / Math.max(1, total)) * 100}%` }} />
      </div>
      <TeamRoster characterIds={team.characterIds} />
      {!complete && (
        <ul className="goal-missing">
          {missing.map((id) => (
            <li key={id}>
              <span>Missing {charactersById.get(id)?.name ?? id}</span>
              {bannerIds.has(id) && <BannerTag />}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default function TeamsInProgressView() {
  const { state, ownedIds, addGoalTeam, removeGoalTeam } = useApp();
  const phase = useBannerPhase();
  const bannerIds = bannerCharacterIds(phase);
  const hasOwned = ownedIds.size > 0;

  const groupsById = new Map<string, RecommendedTeam[]>();
  if (hasOwned) {
    for (const team of recommendedTeams) {
      if (bestRating(team) < PREMIUM_RATING) continue;
      const missing = team.characterIds.filter((id) => !ownedIds.has(id));
      if (missing.length !== 1) continue;
      groupsById.set(missing[0], [...(groupsById.get(missing[0]) ?? []), team]);
    }
  }
  const groups: FocusGroup[] = [...groupsById]
    .map(([characterId, teams]) => ({
      characterId,
      teams: [...teams].sort((a, b) => bestRating(b) - bestRating(a)),
    }))
    .sort(
      (a, b) =>
        b.teams.length - a.teams.length ||
        bestRating(b.teams[0]) - bestRating(a.teams[0]) ||
        Number(bannerIds.has(b.characterId)) - Number(bannerIds.has(a.characterId)),
    );

  const trackedIds = new Set(
    state.goalTeams
      .map((goal) => goal.sourceTeamId)
      .filter((id): id is string => Boolean(id)),
  );

  const track = (team: RecommendedTeam) =>
    addGoalTeam({
      id: `goal-${Date.now()}`,
      name: team.name,
      characterIds: team.characterIds,
      sourceTeamId: team.id,
    });

  return (
    <main className="teams-view" id="main">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Next pull</h2>
            <p className="muted tiny">
              S and Z tier teams you are one resonator away from
            </p>
          </div>
        </div>

        {!hasOwned ? (
          <div className="empty-teams">
            <p className="empty-teams-title">Mark your resonators first</p>
            <p className="muted small">
              Set the resonators you own in the Resonators tab to see which
              premium teams are one pull away.
            </p>
          </div>
        ) : groups.length === 0 ? (
          <div className="empty-teams">
            <p className="empty-teams-title">No premium team is one pull away</p>
            <p className="muted small">
              You either own every S and Z tier team already, or each one is
              still missing two or more resonators.
            </p>
          </div>
        ) : (
          <div className="focus-list">
            {groups.map((group) => (
              <FocusCard
                key={group.characterId}
                group={group}
                onBanner={bannerIds.has(group.characterId)}
                trackedIds={trackedIds}
                onTrack={track}
              />
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3 className="panel-title">My goal teams</h3>
          <span className="muted small">{state.goalTeams.length} tracked</span>
        </div>

        {state.goalTeams.length === 0 ? (
          <div className="empty-teams">
            <p className="empty-teams-title">No goal teams yet</p>
            <p className="muted small">
              Track a team above, or put together the lineup you are saving for
              below.
            </p>
          </div>
        ) : (
          <div className="team-grid">
            {state.goalTeams.map((team) => (
              <GoalCard
                key={team.id}
                team={team}
                bannerIds={bannerIds}
                onRemove={() => removeGoalTeam(team.id)}
              />
            ))}
          </div>
        )}

        <TeamComposer
          title="New goal team"
          placeholder="e.g. Xuanling Havoc team"
          submitLabel="Save goal"
          showOwnership
          onSubmit={(name, characterIds) =>
            addGoalTeam({ id: `goal-${Date.now()}`, name, characterIds })
          }
        />
      </section>
    </main>
  );
}
