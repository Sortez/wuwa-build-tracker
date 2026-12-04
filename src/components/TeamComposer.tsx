import { useState, type ReactNode } from 'react';
import { characters, charactersById } from '../data';
import { useApp } from '../state';
import CharacterAvatar from './CharacterAvatar';
import { MAX_TEAM_SIZE } from './TeamParts';

interface Props {
  title: string;
  placeholder: string;
  submitLabel: string;
  onSubmit: (name: string, characterIds: string[]) => void;
  /** Extra fields between the name input and the submit button. */
  children?: ReactNode;
  /** Marks characters the user doesn't own yet in the picker. */
  showOwnership?: boolean;
}

/** Name + up to three resonators, shared by the Teams and Teams in Progress tabs. */
export default function TeamComposer({
  title,
  placeholder,
  submitLabel,
  onSubmit,
  children,
  showOwnership = false,
}: Props) {
  const { ownedIds } = useApp();
  const [name, setName] = useState('');
  const [members, setMembers] = useState<string[]>([]);

  const toggleMember = (id: string) => {
    setMembers((current) => {
      if (current.includes(id)) {
        return current.filter((member) => member !== id);
      }
      if (current.length >= MAX_TEAM_SIZE) return current;
      return [...current, id];
    });
  };

  const submit = () => {
    if (!name.trim() || members.length === 0) return;
    onSubmit(name.trim(), members);
    setName('');
    setMembers([]);
  };

  return (
    <div className="team-builder">
      <div className="team-builder-head">
        <h4 className="section-subtitle">{title}</h4>
        <div className="builder-slots" aria-label="Selected team slots">
          {Array.from({ length: MAX_TEAM_SIZE }).map((_, slotIndex) => {
            const memberId = members[slotIndex];
            const member = memberId ? charactersById.get(memberId) : null;
            if (!member) {
              return (
                <span
                  key={slotIndex}
                  className="builder-slot-empty"
                  title={`Empty slot ${slotIndex + 1}`}
                >
                  +{slotIndex + 1}
                </span>
              );
            }
            return (
              <button
                key={member.id}
                type="button"
                className="builder-slot-filled"
                title={`Remove ${member.name}`}
                onClick={() => toggleMember(member.id)}
              >
                <CharacterAvatar character={member} size="sm" />
                <span>{member.name}</span>
                <span className="builder-slot-x" aria-hidden="true">
                  ×
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="team-builder-row">
        <label className="select-field">
          <span className="field-label tiny">Team name</span>
          <input
            type="text"
            value={name}
            placeholder={placeholder}
            onChange={(event) => setName(event.target.value)}
          />
        </label>

        {children}

        <button
          type="button"
          className="primary-button"
          onClick={submit}
          disabled={!name.trim() || members.length === 0}
        >
          {submitLabel} ({members.length}/{MAX_TEAM_SIZE})
        </button>
      </div>

      <div className="team-picker">
        {characters.map((character) => {
          const active = members.includes(character.id);
          const disabled = !active && members.length >= MAX_TEAM_SIZE;
          const missing =
            showOwnership && ownedIds.size > 0 && !ownedIds.has(character.id);
          const classes = [
            'pick-chip',
            active && 'active',
            missing && 'pick-chip-missing',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={character.id}
              type="button"
              className={classes}
              disabled={disabled}
              aria-pressed={active}
              title={missing ? `${character.name} (not owned)` : character.name}
              onClick={() => toggleMember(character.id)}
            >
              <CharacterAvatar character={character} size="md" />
              <span className="pick-name">{character.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
