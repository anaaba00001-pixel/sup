import { useState } from 'react';
import { FadeImage } from './FadeImage';
import type { Venue, VenuePhoto } from '../types';
import { photoSrc, venuePhotos } from '../lib/venues';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

/**
 * A venue's image.
 *
 * Real photography from Mapillary or open-licence Wikimedia Commons/Flickr —
 * attached at build time and credited below the image. Coverage depends on
 * someone having photographed the venue or its surroundings, so many venues
 * still have none.
 *
 * Those get an invitation rather than an apology. "No photo yet" was accurate
 * but inert — it told you about a gap and gave you nowhere to go with that.
 * "Add photo" points at the thing a reader can actually do, and on the
 * venue card it is a link to the repo, so the distance between noticing a
 * missing photo and sending one is a single click.
 *
 * The silhouette that used to stand here scaled a triangle to the climb, but
 * the card prints that same height in metres two lines below, so the drawing
 * added nothing the text did not already say — and a decorative shape sitting
 * in a photo slot reads as a photo until you look twice.
 *
 * `venue.photo` is the cover everywhere; `index` steps through the rest of the
 * stored gallery (see `CardPhotoNav`).
 */
export function VenueThumb({ venue, rounded = true, index = 0 }: { venue: Venue; rounded?: boolean; index?: number }) {
  const photos = venuePhotos(venue);
  const photo = photos[index] ?? photos[0];
  // Commons photos are hotlinked; a file deleted upstream falls back to the placeholder.
  const [failed, setFailed] = useState<string | null>(null);
  if (photo && failed !== photo.file) {
    return (
      <span className={`card-thumb${rounded ? '' : ' square'}`}>
        <FadeImage
          key={photo.file}
          src={photoSrc(photo)}
          alt={index > 0 ? `${venue.name}, photo ${index + 1} of ${photos.length}` : venue.name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(photo.file)}
        />
      </span>
    );
  }

  return <span className={`card-thumb placeholder${rounded ? '' : ' square'}`} role="img" aria-label={`لا تتوفر صورة لـ ${venue.name}`}><img src={`${import.meta.env.BASE_URL}brand/missing-place.png`} alt="" loading="lazy" decoding="async" /></span>;
}

const MAX_DOTS = 5;

/**
 * Airbnb's in-card photo stepper: arrows on hover, dots along the bottom.
 * Rendered as a sibling laid over the card's photo, not inside the card's
 * link, so the buttons are not nested in an anchor.
 */
export function CardPhotoNav({ count, index, onIndex, name }: { count: number; index: number; onIndex: (index: number) => void; name: string }) {
  if (count < 2) return null;
  const dots = Math.min(count, MAX_DOTS);
  return (
    <span className="card-photo-nav">
      {index > 0 && (
        <button type="button" className="card-photo-arrow prev" aria-label={`Previous photo of ${name}`} onClick={() => onIndex(index - 1)}>
          <ChevronLeftIcon size={12} />
        </button>
      )}
      {index < count - 1 && (
        <button type="button" className="card-photo-arrow next" aria-label={`Next photo of ${name}`} onClick={() => onIndex(index + 1)}>
          <ChevronRightIcon size={12} />
        </button>
      )}
      <span className="card-photo-dots" aria-hidden="true">
        {Array.from({ length: dots }, (_, i) => <i key={i} className={i === Math.min(index, dots - 1) ? 'on' : ''} />)}
      </span>
    </span>
  );
}

/**
 * The one placeholder used everywhere a place has no photo yet: a drawn
 * ridge tinted by height for hills and mountains, and a plain tile with the
 * type icon for blocks and stairs.
 */
export function PlaceArt({ venue }: { venue: Venue }) {
  return <span className="place-art" role="img" aria-label={`لا تتوفر صورة لـ ${venue.name}`} style={{ backgroundImage: `url(${import.meta.env.BASE_URL}brand/missing-place.png)`, backgroundSize: 'cover', backgroundPosition: 'center' }} />;
}

/** Attribution line required wherever a published photo is shown. */
export function PhotoCredit({ photo }: { photo: VenuePhoto }) {
  if (!photo.file) return null;
  const { credit, license, licenseUrl, source, sourceUrl } = photo;

  if (source) {
    return (
      <p className="photo-credit small muted">
        {credit ? `Photo by ${credit}` : 'Photo'}
        {source && (
          <>
            {' · '}
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noreferrer">
                {source}
              </a>
            ) : source}
          </>
        )}
        {license && (
          <>
            {' · '}
            {licenseUrl ? (
              <a href={licenseUrl} target="_blank" rel="noreferrer">
                {license}
              </a>
            ) : license}
          </>
        )}
      </p>
    );
  }

  return (
    <p className="photo-credit small muted">
      Photo{credit ? ` by ${credit}` : ''} ·{' '}
      <a href="https://www.mapillary.com" target="_blank" rel="noreferrer">
        Mapillary
      </a>
      , CC BY-SA
    </p>
  );
}
