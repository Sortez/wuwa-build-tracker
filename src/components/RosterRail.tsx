import { setSidebarCollapsed } from '../lib/sidebar';
import { elementClass } from '../lib/format';
import { useApp } from '../state';
import type { Character } from '../types';
import CharacterAvatar from './CharacterAvatar';

function PanelIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <rect
        x="1.8"
        y="2.6"
        width="12.4"
        height="10.8"
        rx="2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M6 2.8v10.4" stroke="currentColor" strokeWidth="1.4" />
      <path
        d={collapsed ? 'm8.9 6.2 1.8 1.8-1.8 1.8' : 'm10.7 6.2-1.8 1.8 1.8 1.8'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Collapse button for the full resonator list's header. */
export function CollapseButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="icon-button sidebar-toggle"
      aria-expanded="true"
      aria-label={`Collapse ${label}`}
      title={`Collapse ${label}`}
      onClick={() => setSidebarCollapsed(true)}
    >
      <PanelIcon collapsed={false} />
    </button>
  );
}

interface Props {
  label: string;
  characters: Character[];
  selectedId: string;
  onSelect: (id: string) => void;
}

/**
 * The collapsed resonator list: a narrow column of portraits so the stage can
 * take the full width while switching characters stays one click away.
 */
export default function RosterRail({
  label,
  characters,
  selectedId,
  onSelect,
}: Props) {
  const { ownedIds } = useApp();
  return (
    <aside className="roster roster-rail" aria-label={label}>
      <button
        type="button"
        className="icon-button sidebar-toggle"
        aria-expanded="false"
        aria-label={`Expand ${label}`}
        title={`Expand ${label}`}
        onClick={() => setSidebarCollapsed(false)}
      >
        <PanelIcon collapsed />
      </button>
      <div
        className={
          ownedIds.size > 0 ? 'roster-rail-list has-owned' : 'roster-rail-list'
        }
      >
        {characters.map((character) => {
          const selected = character.id === selectedId;
          const classes = [
            'rail-chip',
            elementClass(character.element),
            selected && 'selected',
            ownedIds.has(character.id) && 'is-owned',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={character.id}
              type="button"
              className={classes}
              aria-pressed={selected}
              aria-label={character.name}
              title={character.name}
              onClick={() => onSelect(character.id)}
            >
              <CharacterAvatar character={character} size="md" />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
