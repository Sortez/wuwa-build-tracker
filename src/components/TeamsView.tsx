import { useState } from 'react';
import { recommendedTeams } from '../data';
import type { RecommendedTeam, Team, TeamMode } from '../types';
import { useApp } from '../state';
import TeamComposer from './TeamComposer';
import {
  MODE_META,
  ModeIcon,
  ReadyBadge,
  TeamModeBadge,
  TeamRoster,
  TIERS,
  tierKey,
} from './TeamParts';

function ModePicker({
  value,
  onChange,
}: {
  value: TeamMode;
  onChange: (mode: TeamMode) => void;
}) {
  return (
    <div className="mode-picker" role="group" aria-label="Content mode">
      {(Object.keys(MODE_META) as TeamMode[]).map((option) => (
        <button
          key={option}
          type="button"
          className={value === option ? 'mode-option active' : 'mode-option'}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          <ModeIcon mode={option} />
          <span>{MODE_META[option].label}</span>
        </button>
      ))}
    </div>
  );
}

function RecommendedCard({
  team,
  ready,
}: {
  team: RecommendedTeam;
  ready: boolean;
}) {
  return (
    <article className="team-card">
      <header className="team-card-head">
        <div className="team-card-heading">
          <h4>{team.name}</h4>
          {ready && <ReadyBadge />}
        </div>
      </header>
      <TeamRoster characterIds={team.characterIds} />
    </article>
  );
}

function TeamCard({
  team,
  onRemove,
  onModeChange,
}: {
  team: Team;
  onRemove: () => void;
  onModeChange: (mode: TeamMode) => void;
}) {
  return (
    <article className="team-card">
      <header className="team-card-head">
        <div className="team-card-heading">
          <h4>{team.name}</h4>
          <TeamModeBadge mode={team.mode} onChange={onModeChange} />
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={onRemove}
          aria-label={`Remove ${team.name}`}
          title="Remove team"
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
      <TeamRoster characterIds={team.characterIds} />
      {team.note && <p className="team-note">{team.note}</p>}
    </article>
  );
}

export default function TeamsView() {
  const { state, ownedIds, addTeam, removeTeam, setTeamMode } = useApp();
  const [mode, setMode] = useState<TeamMode>('tower');
  const [recommendedMode, setRecommendedMode] = useState<TeamMode>('tower');
  const [onlyReady, setOnlyReady] = useState(false);

  const isReady = (team: RecommendedTeam) =>
    ownedIds.size > 0 && team.characterIds.every((id) => ownedIds.has(id));
  const showOnlyReady = onlyReady && ownedIds.size > 0;
  const visibleTeams = recommendedTeams.filter(
    (team) => !showOnlyReady || isReady(team),
  );

  const submit = (name: string, characterIds: string[]) => {
    const team: Team = {
      id: `custom-${Date.now()}`,
      name,
      characterIds,
      note: 'Custom team',
      mode,
    };
    addTeam(team);
    setMode('tower');
  };

  return (
    <main className="teams-view" id="main">
      <section className="panel">
        <div className="panel-head recommended-head">
          <div>
            <h2 className="panel-title">Recommended teams</h2>
            <p className="muted tiny">
              Prydwen tier list &middot; {MODE_META[recommendedMode].label}
            </p>
          </div>
          <div className="recommended-controls">
            <label
              className="ready-filter"
              title={
                ownedIds.size === 0
                  ? 'Mark characters as owned in the roster first'
                  : undefined
              }
            >
              <input
                type="checkbox"
                checked={showOnlyReady}
                disabled={ownedIds.size === 0}
                onChange={(event) => setOnlyReady(event.target.checked)}
              />
              <span>Only teams I can build</span>
            </label>
            <ModePicker value={recommendedMode} onChange={setRecommendedMode} />
          </div>
        </div>

        {showOnlyReady &&
          !visibleTeams.some((team) => team.ratings[recommendedMode] > 1) && (
            <p className="muted small">
              You don't own a full recommended team for this mode yet.
            </p>
          )}

        {TIERS.map(({ label, rating }) => {
          const list = visibleTeams.filter(
            (team) => team.ratings[recommendedMode] === rating,
          );
          if (list.length === 0) return null;
          return (
            <section
              key={label}
              className={`tier-group tier-${tierKey(label)}`}
              aria-label={`Tier ${label}`}
            >
              <div className="tier-rail">
                <div className="tier-rail-inner">
                  <span className="tier-rail-label">{label}</span>
                  <span className="tier-rail-count">
                    {list.length} {list.length === 1 ? 'team' : 'teams'}
                  </span>
                </div>
              </div>
              <div className="team-grid">
                {list.map((team) => (
                  <RecommendedCard
                    key={team.id}
                    team={team}
                    ready={isReady(team)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3 className="panel-title">My teams</h3>
          <span className="muted small">{state.myTeams.length} saved</span>
        </div>

        {state.myTeams.length === 0 ? (
          <div className="empty-teams">
            <p className="empty-teams-title">No saved teams yet</p>
            <p className="muted small">
              Select up to three resonators below to save a lineup.
            </p>
          </div>
        ) : (
          <div className="team-grid">
            {state.myTeams.map((team) => (
              <TeamCard
                key={team.id}
                team={team}
                onRemove={() => removeTeam(team.id)}
                onModeChange={(next) => setTeamMode(team.id, next)}
              />
            ))}
          </div>
        )}

        <TeamComposer
          title="Team composer"
          placeholder="e.g. Havoc Hypercarry"
          submitLabel="Add team"
          onSubmit={submit}
        >
          <div className="mode-field">
            <span className="field-label tiny">Used for</span>
            <ModePicker value={mode} onChange={setMode} />
          </div>
        </TeamComposer>
      </section>
    </main>
  );
}
