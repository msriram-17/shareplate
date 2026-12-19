import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, UtensilsCrossed } from 'lucide-react';
import { CATEGORY_GRADIENTS } from '../utils/constants';
import { ExpiryBadge, StatusBadge } from './StatusBadge';

export function ListingCard({ listing }) {
  const [imgFailed, setImgFailed] = useState(false);
  const progress =
    listing.totalServings > 0
      ? Math.round((listing.availableServings / listing.totalServings) * 100)
      : 0;
  const gradient = CATEGORY_GRADIENTS[listing.category] || 'from-forest-700 to-emerald-900';

  return (
    <Link
      to={`/listings/${listing.id}`}
      className="group card-surface flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className={`relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br ${gradient}`}>
        {listing.imageUrl && !imgFailed ? (
          <img
            src={listing.imageUrl}
            alt={listing.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-white/90">
            <UtensilsCrossed className="h-9 w-9 opacity-85" />
            <span className="mt-2 text-xs font-semibold uppercase tracking-widest opacity-80">
              {listing.category}
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-forest-900/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            {listing.category}
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <ExpiryBadge expiresAt={listing.expiresAt} status={listing.status} />
          {listing.status !== 'available' ? <StatusBadge status={listing.status} /> : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 font-display text-lg font-bold text-stone-900 group-hover:text-forest-800">
          {listing.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-600">
          {listing.description}
        </p>

        {listing.dietaryTags?.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {listing.dietaryTags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-forest-50 px-2 py-0.5 text-[11px] font-semibold text-forest-800"
              >
                {tag}
              </span>
            ))}
            {listing.dietaryTags.length > 3 ? (
              <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                +{listing.dietaryTags.length - 3}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
            <span>
              <strong className="text-forest-800">{listing.availableServings}</strong> /{' '}
              {listing.totalServings} servings left
            </span>
            <span className="inline-flex items-center gap-1 text-stone-500">
              <MapPin className="h-3.5 w-3.5" />
              {listing.neighborhood}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cream-200">
            <div
              className="h-full rounded-full bg-forest-600 transition-all"
              style={{ width: `${Math.max(progress, listing.availableServings > 0 ? 6 : 0)}%` }}
            />
          </div>
          <p className="mt-2.5 truncate text-xs text-stone-500">
            Shared by{' '}
            <span className="font-semibold text-stone-700">
              {listing.donor?.organization || listing.donor?.name || 'Local Donor'}
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}
