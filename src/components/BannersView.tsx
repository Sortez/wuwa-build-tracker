import { useState } from 'react';
import { charactersById, weaponsById } from '../data';
import { useBannerPhase } from '../lib/bannerPhase';
import { elementClass } from '../lib/format';
import type { Banner, Character } from '../types';
import CharacterAvatar from './CharacterAvatar';
import OwnedToggle from './OwnedToggle';
import { CharacterTierBadges } from './TeamParts';
import WeaponIcon from './WeaponIcon';

interface Props {
  onOpenBuild: (id: string) => void;
}

const DAY = 24 * 60 * 60 * 1000;

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

/** Whole days from today until the end date; 0 on the last day, negative once over. */
function daysUntil(date: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round(
    (new Date(`${date}T00:00:00`).getTime() - today.getTime()) / DAY,
  );
}

function timeLeft(date: string): string {
  const days = daysUntil(date);
  if (days < 0) return 'ended';
  if (days === 0) return 'last day';
  return days === 1 ? '1 day left' : `${days} days left`;
}

function resolve(ids: string[]): Character[] {
  return ids
    .map((id) => charactersById.get(id))
    .filter((character): character is Character => Boolean(character));
}

/**
 * The Resonators stage backdrop (dot field, diagonal slash, orbit rings and
 * wave in the element colour) laid out for an upright card.
 */
function BannerBackdrop({ element }: { element: string }) {
  return (
    <>
      <div className="stage-field" aria-hidden="true" />
      <svg
        className="stage-geometry banner-geometry"
        viewBox="0 0 400 640"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
        aria-hidden="true"
      >
        <g className="stage-slash-group">
          <polygon
            className="stage-slash-plane"
            points="262,0 400,0 400,640 82,640"
          />
          <polygon
            className="stage-slash-band"
            points="244,0 253,0 73,640 64,640"
          />
          <line
            className="stage-slash-edge"
            x1="262"
            y1="0"
            x2="82"
            y2="640"
            strokeWidth="1.75"
          />
          <line
            className="stage-slash-edge-sub"
            x1="232"
            y1="0"
            x2="52"
            y2="640"
            strokeWidth="1"
          />
        </g>
        <g className="stage-motif-rings">
          <circle
            cx="210"
            cy="230"
            r="168"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
            strokeDasharray="3 7"
          />
          <circle
            cx="210"
            cy="230"
            r="120"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
          <ellipse
            cx="210"
            cy="230"
            rx="214"
            ry="70"
            transform="rotate(-22 210 230)"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="1.35"
          />
          <circle cx="372" cy="150" r="3.5" fill="currentColor" fillOpacity="0.8" />
          <circle cx="54" cy="318" r="2.5" fill="currentColor" fillOpacity="0.55" />
        </g>
        <path
          className="stage-motif-wave"
          d="M0 424 C 48 424, 68 392, 116 392 C 164 392, 180 446, 232 446 C 284 446, 300 378, 352 378 C 374 378, 390 386, 400 390"
          stroke="currentColor"
          strokeOpacity="0.26"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <div className="banner-watermark" aria-hidden="true">
        {element}
      </div>
    </>
  );
}

/**
 * Full-body render from /banners/<id>.webp; falls back to the roster portrait
 * so a new banner still shows art before its render is added.
 */
function BannerArt({ character }: { character: Character }) {
  const [fallback, setFallback] = useState(false);
  return (
    <img
      className={fallback ? 'banner-art is-fallback' : 'banner-art'}
      src={
        fallback
          ? `/characters/${character.id}.webp`
          : `/banners/${character.id}.webp`
      }
      alt=""
      onError={() => setFallback(true)}
    />
  );
}

function FeaturedBanner({
  banner,
  character,
  onOpenBuild,
}: {
  banner: Banner;
  character: Character;
  onOpenBuild: (id: string) => void;
}) {
  const weapon = banner.weaponId ? weaponsById.get(banner.weaponId) : undefined;

  return (
    <article
      className={`banner-hero ${elementClass(character.element)}${
        banner.isNew ? ' is-new' : ''
      }`}
    >
      <BannerBackdrop element={character.element} />
      <BannerArt character={character} />
      <div className="banner-copy">
        <h3 className="banner-title">{character.name}</h3>
        <p className="banner-meta">
          {banner.isNew && <span className="banner-new">New resonator</span>}
          <span className="banner-element">{character.element}</span>
          <span>{character.weaponType}</span>
        </p>
        <p className="banner-name">{banner.name}</p>
        <div className="banner-tiers">
          <span className="banner-tiers-label">Best team tier</span>
          <CharacterTierBadges characterId={character.id} />
        </div>
        <div className="banner-actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => onOpenBuild(character.id)}
          >
            Plan build
          </button>
          <OwnedToggle character={character} />
        </div>
        {weapon && (
          <div className="banner-weapon">
            <WeaponIcon weapon={weapon} size="sm" />
            <span>
              <span className="banner-weapon-name">{weapon.name}</span>
              <span className="banner-weapon-type">Signature weapon banner</span>
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

function SelectorBanner({
  banner,
  options,
  onOpenBuild,
}: {
  banner: Banner;
  options: Character[];
  onOpenBuild: (id: string) => void;
}) {
  return (
    <section className="banner-selector" aria-label={banner.name}>
      <div className="banner-selector-head">
        <div>
          <h3 className="panel-title">{banner.name}</h3>
          <p className="muted tiny">Pick one returning resonator</p>
        </div>
        {banner.end && (
          <span className="banner-until">
            Until {formatDate(banner.end)}, {timeLeft(banner.end)}
          </span>
        )}
      </div>
      <div className="banner-tiles">
        {options.map((character) => (
          <article
            key={character.id}
            className={`banner-tile ${elementClass(character.element)}`}
          >
            <BannerArt character={character} />
            <button
              type="button"
              className="banner-tile-link"
              onClick={() => onOpenBuild(character.id)}
              aria-label={`Plan ${character.name}'s build`}
            />
            <div className="banner-tile-copy">
              <span className="banner-tile-name">{character.name}</span>
              <span className="banner-meta">
                <span className="banner-element">{character.element}</span>
                <span>{character.weaponType}</span>
              </span>
              <CharacterTierBadges characterId={character.id} />
            </div>
            <OwnedToggle character={character} variant="compact" />
          </article>
        ))}
      </div>
    </section>
  );
}

export default function BannersView({ onOpenBuild }: Props) {
  const phase = useBannerPhase();
  const fourStars = resolve(phase.fourStarCharacterIds);
  const fourStarWeapons = phase.fourStarWeaponIds
    .map((id) => weaponsById.get(id))
    .filter((weapon) => weapon !== undefined);
  const over = daysUntil(phase.end) < 0;

  const featured = phase.banners
    .map((banner) => ({ banner, characters: resolve(banner.characterIds) }))
    .filter(({ characters }) => characters.length > 0);
  const singles = featured.filter(({ characters }) => characters.length === 1);
  const selectors = featured.filter(({ characters }) => characters.length > 1);

  return (
    <main className="index-view banners-view" id="main">
      <header className="banners-head">
        <div>
          <h2 className="panel-title">
            Version {phase.version}, {phase.phase}
          </h2>
          <p className="muted tiny">
            {formatDate(phase.start)} to {formatDate(phase.end)},{' '}
            {phase.endTime}
          </p>
        </div>
        <span className={over ? 'banner-countdown over' : 'banner-countdown'}>
          {over
            ? 'This phase is over. Banner data needs an update.'
            : timeLeft(phase.end)}
        </span>
      </header>

      <div className="banner-heroes">
        {singles.map(({ banner, characters }) => (
          <FeaturedBanner
            key={banner.id}
            banner={banner}
            character={characters[0]}
            onOpenBuild={onOpenBuild}
          />
        ))}
      </div>

      {selectors.map(({ banner, characters }) => (
        <SelectorBanner
          key={banner.id}
          banner={banner}
          options={characters}
          onOpenBuild={onOpenBuild}
        />
      ))}

      {(fourStars.length > 0 || fourStarWeapons.length > 0) && (
        <section className="panel banner-four-panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Featured 4-stars</h2>
              <p className="muted tiny">
                Boosted on every limited banner this phase
              </p>
            </div>
          </div>
          <div className="banner-four-stars">
            {fourStars.map((character) => (
              <button
                type="button"
                key={character.id}
                className={`banner-four-star ${elementClass(character.element)}`}
                onClick={() => onOpenBuild(character.id)}
                title={`Plan ${character.name}'s build`}
              >
                <CharacterAvatar character={character} size="md" />
                <span>{character.name}</span>
              </button>
            ))}
            {fourStarWeapons.map((weapon) => (
              <span key={weapon.id} className="banner-four-star">
                <WeaponIcon weapon={weapon} size="sm" />
                <span>{weapon.name}</span>
              </span>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
