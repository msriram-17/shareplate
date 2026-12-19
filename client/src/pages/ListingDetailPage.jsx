import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Edit3,
  MapPin,
  Phone,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
} from 'lucide-react';
import { api } from '../api/client';
import { ConfirmModal } from '../components/ConfirmModal';
import { ExpiryBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CATEGORY_GRADIENTS } from '../utils/constants';
import { formatDateTime, formatPickupWindow } from '../utils/format';

export function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [listing, setListing] = useState(null);
  const [activeClaimsCount, setActiveClaimsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const [servings, setServings] = useState(1);
  const [pickupNote, setPickupNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [claimResult, setClaimResult] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadListing = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listings.getById(id);
      setListing(data.listing);
      setActiveClaimsCount(data.activeClaimsCount || 0);
      setServings((prev) => Math.min(Math.max(1, prev), Math.max(1, data.listing.availableServings)));
    } catch (err) {
      setError(err.message || 'Unable to load listing.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadListing();
  }, [loadListing]);

  const isOwner = Boolean(user && listing && listing.donor?.id === user.id);
  const canClaim = Boolean(
    listing && listing.status === 'available' && listing.availableServings > 0 && !isOwner
  );

  const handleClaim = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/listings/${id}` } });
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.claims.create({
        listingId: listing.id,
        servingsClaimed: Number(servings),
        pickupNote,
      });
      setClaimResult(data.claim);
      setPickupNote('');
      showToast('Servings reserved! Share your pickup code at handover.', 'success');
      await loadListing();
    } catch (err) {
      showToast(err.message || 'Could not claim this listing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.listings.remove(listing.id);
      showToast('Listing deleted.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(err.message || 'Failed to delete listing.', 'error');
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-96 animate-pulse rounded-3xl bg-cream-200" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-4 font-display text-2xl font-bold text-stone-900">Listing unavailable</h1>
          <p className="mt-2 text-sm text-stone-600">{error || 'This food listing could not be found.'}</p>
          <Link to="/" className="btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" />
            Back to listings
          </Link>
        </div>
      </div>
    );
  }

  const progress =
    listing.totalServings > 0
      ? Math.round((listing.availableServings / listing.totalServings) * 100)
      : 0;
  const gradient = CATEGORY_GRADIENTS[listing.category] || 'from-forest-700 to-emerald-900';

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 transition hover:text-forest-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all listings
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.35fr_0.95fr]">
        {/* Left Details Column */}
        <div className="space-y-6">
          <div className={`relative aspect-[16/10] overflow-hidden rounded-3xl bg-gradient-to-br ${gradient} shadow-card`}>
            {listing.imageUrl && !imgFailed ? (
              <img
                src={listing.imageUrl}
                alt={listing.title}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center text-white/90">
                <UtensilsCrossed className="h-12 w-12" />
                <span className="mt-2 text-sm font-semibold uppercase tracking-widest">
                  {listing.category}
                </span>
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-forest-900/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                {listing.category}
              </span>
              <StatusBadge status={listing.status} />
            </div>
            <div className="absolute bottom-4 left-4">
              <ExpiryBadge expiresAt={listing.expiresAt} status={listing.status} />
            </div>
          </div>

          <div className="card-surface p-6 sm:p-8">
            <h1 className="font-display text-2xl font-bold text-stone-900 sm:text-3xl">
              {listing.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-stone-700 sm:text-base">
              {listing.description}
            </p>

            {listing.dietaryTags?.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {listing.dietaryTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-800 ring-1 ring-forest-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-6 grid gap-4 border-t border-cream-300 pt-6 sm:grid-cols-2">
              <InfoRow
                icon={CalendarClock}
                label="Pickup Window"
                value={formatPickupWindow(listing.pickupWindowStart, listing.pickupWindowEnd)}
              />
              <InfoRow
                icon={ShieldCheck}
                label="Best Picked Up Before"
                value={formatDateTime(listing.expiresAt)}
              />
              <InfoRow
                icon={MapPin}
                label={`Pickup Address (${listing.neighborhood})`}
                value={listing.pickupAddress}
              />
              <InfoRow
                icon={UserIcon}
                label="Shared By"
                value={`${listing.donor?.organization || listing.donor?.name || 'Donor'}${
                  listing.donor?.organization ? ` (${listing.donor.name})` : ''
                }`}
              />
            </div>

            {listing.pickupInstructions ? (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Pickup Instructions
                </p>
                <p className="mt-1 text-sm text-amber-950">{listing.pickupInstructions}</p>
              </div>
            ) : null}

            {listing.donor?.phone && isAuthenticated ? (
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-700">
                <Phone className="h-4 w-4 text-forest-700" />
                Contact: {listing.donor.phone}
              </p>
            ) : null}
          </div>
        </div>

        {/* Right Action Column */}
        <div className="space-y-4">
          <div className="card-surface p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-stone-600">Availability</span>
              <span className="text-sm font-semibold text-stone-500">
                {listing.quantity} {listing.unit} (~{listing.estimatedWeightKg} kg)
              </span>
            </div>
            <p className="mt-1 font-display text-3xl font-bold text-forest-800">
              {listing.availableServings}
              <span className="ml-1.5 font-sans text-base font-medium text-stone-500">
                / {listing.totalServings} servings left
              </span>
            </p>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-cream-200">
              <div
                className="h-full rounded-full bg-forest-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            {activeClaimsCount > 0 ? (
              <p className="mt-2.5 text-xs font-medium text-stone-500">
                {activeClaimsCount} active {activeClaimsCount === 1 ? 'reservation' : 'reservations'} in progress
              </p>
            ) : null}
          </div>

          {claimResult ? (
            <div className="card-surface border-emerald-200 bg-emerald-50 p-6">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-6 w-6" />
                <h2 className="font-display text-xl font-bold">Reservation Confirmed!</h2>
              </div>
              <p className="mt-2 text-sm text-emerald-900">
                You requested <strong>{claimResult.servingsClaimed} servings</strong>. Present this
                code to the donor when picking up:
              </p>
              <div className="mt-4 rounded-xl border border-emerald-300 bg-white px-4 py-3 text-center">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                  Pickup Code
                </span>
                <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-forest-800">
                  {claimResult.pickupCode}
                </p>
              </div>
              <Link to="/dashboard" className="btn-primary mt-5 w-full">
                Track in Dashboard
              </Link>
            </div>
          ) : null}

          {isOwner ? (
            <div className="card-surface space-y-3 p-6">
              <h2 className="font-display text-lg font-bold text-stone-900">Manage Your Listing</h2>
              <p className="text-sm text-stone-600">
                You posted this surplus food listing. Review incoming pickup requests in your dashboard.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <Link to={`/listings/${listing.id}/edit`} className="btn-secondary w-full">
                  <Edit3 className="h-4 w-4" />
                  Edit Listing
                </Link>
                <Link to="/dashboard" className="btn-primary w-full">
                  View Incoming Claims
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Listing
                </button>
              </div>
            </div>
          ) : canClaim ? (
            <form onSubmit={handleClaim} className="card-surface space-y-4 p-6">
              <h2 className="font-display text-xl font-bold text-stone-900">Claim servings</h2>
              <p className="text-xs leading-relaxed text-stone-600">
                Servings are atomically reserved for you so two people can never double-book the
                same meal.
              </p>

              <div>
                <label htmlFor="claim-servings" className="label-text">
                  Number of servings
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    className="btn-secondary px-3 py-2"
                    aria-label="Decrease servings"
                  >
                    −
                  </button>
                  <input
                    id="claim-servings"
                    type="number"
                    min={1}
                    max={listing.availableServings}
                    value={servings}
                    onChange={(e) =>
                      setServings(
                        Math.min(listing.availableServings, Math.max(1, Number(e.target.value) || 1))
                      )
                    }
                    className="input-field text-center font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.min(listing.availableServings, s + 1))}
                    className="btn-secondary px-3 py-2"
                    aria-label="Increase servings"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="claim-note" className="label-text">
                  Pickup note (optional)
                </label>
                <textarea
                  id="claim-note"
                  rows={3}
                  maxLength={300}
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                  placeholder="Share your ETA, containers, or volunteer name..."
                  className="input-field resize-none"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting
                  ? 'Reserving...'
                  : isAuthenticated
                    ? `Reserve ${servings} ${servings === 1 ? 'Serving' : 'Servings'}`
                    : 'Sign in to Reserve'}
              </button>
            </form>
          ) : (
            <div className="card-surface p-6 text-center">
              <StatusBadge status={listing.status} />
              <p className="mt-3 text-sm text-stone-600">
                This listing is no longer open for new reservations.
              </p>
              <Link to="/" className="btn-secondary mt-4 w-full">
                Browse Available Meals
              </Link>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={deleteOpen}
        title="Delete this listing?"
        description="This action permanently removes the listing. Listings with active claims cannot be deleted until resolved."
        confirmLabel="Delete Listing"
        variant="danger"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-stone-900">{value}</p>
      </div>
    </div>
  );
}
