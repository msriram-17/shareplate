import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  HeartHandshake,
  Inbox,
  Leaf,
  Package,
  PlusCircle,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/format';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(
    user?.role === 'donor' ? 'incoming' : 'my_claims'
  );
  const [myClaims, setMyClaims] = useState([]);
  const [incomingClaims, setIncomingClaims] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  const [pickupModalClaim, setPickupModalClaim] = useState(null);
  const [pickupCodeInput, setPickupCodeInput] = useState('');
  const [deleteListing, setDeleteListing] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mineRes, incomingRes, listingsRes, statsRes] = await Promise.all([
        api.claims.my(),
        api.claims.incoming(),
        api.listings.list({ mine: 'true', status: 'all', limit: 50, sort: 'newest' }),
        api.stats.my(),
      ]);
      setMyClaims(mineRes.items);
      setIncomingClaims(incomingRes.items);
      setMyListings(listingsRes.items);
      setStats(statsRes);
    } catch (err) {
      showToast(err.message || 'Could not load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStatusChange = async (claimId, status, extra = {}) => {
    setBusyId(claimId);
    try {
      await api.claims.updateStatus(claimId, { status, ...extra });
      const labelMap = {
        confirmed: 'Claim confirmed!',
        rejected: 'Claim rejected and servings restored.',
        cancelled: 'Claim cancelled and servings restored.',
        picked_up: 'Handover completed! Impact stats updated.',
      };
      showToast(labelMap[status] || 'Claim updated.', 'success');
      setPickupModalClaim(null);
      setPickupCodeInput('');
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to update claim.', 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteListing = async () => {
    if (!deleteListing) return;
    setBusyId(deleteListing.id);
    try {
      await api.listings.remove(deleteListing.id);
      showToast('Listing deleted.', 'success');
      setDeleteListing(null);
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to delete listing.', 'error');
      setDeleteListing(null);
    } finally {
      setBusyId('');
    }
  };

  const tabs = [
    { id: 'my_claims', label: 'My Claims', count: myClaims.length, icon: ClipboardCheck },
    { id: 'incoming', label: 'Incoming Requests', count: incomingClaims.length, icon: Inbox },
    { id: 'my_listings', label: 'My Listings', count: myListings.length, icon: Package },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-forest-700">
            Activity Dashboard
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-stone-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage reservations, confirm handovers with pickup codes, and track your food rescue impact.
          </p>
        </div>
        <Link to="/share" className="btn-primary self-start">
          <PlusCircle className="h-4 w-4" />
          Share Surplus Food
        </Link>
      </div>

      {/* Personal Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          icon={HeartHandshake}
          label="Meals shared"
          value={stats ? stats.mealsShared : '—'}
        />
        <MetricCard
          icon={ClipboardCheck}
          label="Meals rescued"
          value={stats ? stats.mealsRescued : '—'}
        />
        <MetricCard
          icon={Leaf}
          label="CO₂e prevented"
          value={stats ? `${stats.co2SavedKg} kg` : '—'}
        />
        <MetricCard
          icon={Inbox}
          label="Active handovers"
          value={
            stats ? stats.pendingIncomingCount + stats.activeOutgoingCount : '—'
          }
        />
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-cream-300 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-forest-700 text-white shadow-sm'
                  : 'bg-white text-stone-700 hover:bg-cream-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  active ? 'bg-white/20 text-white' : 'bg-cream-200 text-stone-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-cream-200" />
            ))}
          </div>
        ) : activeTab === 'my_claims' ? (
          myClaims.length === 0 ? (
            <EmptyState
              title="No claims yet"
              message="Browse nearby surplus listings to reserve meals and get a pickup code."
              actionLabel="Browse Food"
              actionTo="/"
            />
          ) : (
            <div className="space-y-4">
              {myClaims.map((claim) => (
                <div key={claim.id} className="card-surface p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/listings/${claim.listing?.id}`}
                          className="font-display text-lg font-bold text-stone-900 hover:text-forest-700"
                        >
                          {claim.listing?.title || 'Listing'}
                        </Link>
                        <StatusBadge status={claim.status} />
                      </div>
                      <p className="text-sm text-stone-600">
                        <strong>{claim.servingsClaimed} servings</strong> (~{claim.estimatedWeightKg} kg)
                        from {claim.donor?.organization || claim.donor?.name} ·{' '}
                        {claim.listing?.neighborhood}
                      </p>
                      <p className="text-xs text-stone-500">
                        Address: {claim.listing?.pickupAddress} · Requested {formatDateTime(claim.createdAt)}
                      </p>
                      {claim.pickupNote ? (
                        <p className="text-xs italic text-stone-600">Note: “{claim.pickupNote}”</p>
                      ) : null}
                    </div>

                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      <div className="rounded-xl border border-forest-200 bg-forest-50 px-3.5 py-2 text-center">
                        <span className="block text-[10px] font-bold uppercase tracking-widest text-forest-700">
                          Pickup Code
                        </span>
                        <span className="font-mono text-base font-bold tracking-wider text-forest-900">
                          {claim.pickupCode}
                        </span>
                      </div>
                      {['pending', 'confirmed'].includes(claim.status) ? (
                        <button
                          type="button"
                          disabled={busyId === claim.id}
                          onClick={() => handleStatusChange(claim.id, 'cancelled')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel claim
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'incoming' ? (
          incomingClaims.length === 0 ? (
            <EmptyState
              title="No incoming requests"
              message="When someone reserves your surplus food listing, their request appears here."
              actionLabel="Share Surplus Food"
              actionTo="/share"
            />
          ) : (
            <div className="space-y-4">
              {incomingClaims.map((claim) => (
                <div key={claim.id} className="card-surface p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/listings/${claim.listing?.id}`}
                          className="font-display text-lg font-bold text-stone-900 hover:text-forest-700"
                        >
                          {claim.listing?.title || 'Listing'}
                        </Link>
                        <StatusBadge status={claim.status} />
                      </div>
                      <p className="text-sm text-stone-600">
                        Requested by{' '}
                        <strong>
                          {claim.recipient?.organization || claim.recipient?.name}
                        </strong>{' '}
                        · <strong>{claim.servingsClaimed} servings</strong>
                      </p>
                      <p className="text-xs text-stone-500">
                        Expected code: <span className="font-mono font-semibold">{claim.pickupCode}</span>{' '}
                        · {formatDateTime(claim.createdAt)}
                      </p>
                      {claim.pickupNote ? (
                        <p className="text-xs italic text-stone-600">Note: “{claim.pickupNote}”</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {claim.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === claim.id}
                            onClick={() => handleStatusChange(claim.id, 'confirmed')}
                            className="btn-primary py-2"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Confirm
                          </button>
                          <button
                            type="button"
                            disabled={busyId === claim.id}
                            onClick={() => handleStatusChange(claim.id, 'rejected')}
                            className="btn-secondary py-2 text-red-700 hover:border-red-400 hover:text-red-800"
                          >
                            Reject
                          </button>
                        </>
                      ) : null}

                      {claim.status === 'confirmed' ? (
                        <button
                          type="button"
                          disabled={busyId === claim.id}
                          onClick={() => {
                            setPickupModalClaim(claim);
                            setPickupCodeInput('');
                          }}
                          className="btn-primary py-2"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Picked Up
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : myListings.length === 0 ? (
          <EmptyState
            title="You haven’t shared food yet"
            message="Post surplus meals from your kitchen, event, or bakery in under a minute."
            actionLabel="Create First Listing"
            actionTo="/share"
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {myListings.map((listing) => (
              <div key={listing.id} className="card-surface flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/listings/${listing.id}`}
                      className="font-display text-lg font-bold text-stone-900 hover:text-forest-700"
                    >
                      {listing.title}
                    </Link>
                    <StatusBadge status={listing.status} />
                  </div>
                  <p className="mt-1 text-sm text-stone-600">
                    {listing.category} · {listing.neighborhood}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-forest-800">
                    {listing.availableServings} / {listing.totalServings} servings remaining
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Expires {formatDateTime(listing.expiresAt)}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-cream-200 pt-3">
                  <Link to={`/listings/${listing.id}/edit`} className="btn-secondary py-1.5 text-xs">
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteListing(listing)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pickup Code Verification Modal */}
      <ConfirmModal
        open={Boolean(pickupModalClaim)}
        title="Verify pickup handover"
        description="Enter the recipient's 6-character pickup code to verify and complete the handover."
        confirmLabel="Complete Handover"
        busy={busyId === pickupModalClaim?.id}
        onConfirm={() =>
          handleStatusChange(pickupModalClaim.id, 'picked_up', {
            pickupCode: pickupCodeInput.trim() || undefined,
          })
        }
        onCancel={() => setPickupModalClaim(null)}
      >
        <div>
          <label htmlFor="verify-code" className="label-text">
            Pickup code (expected: {pickupModalClaim?.pickupCode})
          </label>
          <input
            id="verify-code"
            value={pickupCodeInput}
            onChange={(e) => setPickupCodeInput(e.target.value.toUpperCase())}
            placeholder="SP-XXXXXX"
            className="input-field font-mono uppercase tracking-wider"
          />
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={Boolean(deleteListing)}
        title="Delete listing?"
        description={`Are you sure you want to delete "${deleteListing?.title}"? Active claims must be resolved first.`}
        confirmLabel="Delete"
        variant="danger"
        busy={busyId === deleteListing?.id}
        onConfirm={handleDeleteListing}
        onCancel={() => setDeleteListing(null)}
      />
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <div className="card-surface p-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
        <Icon className="h-4 w-4" />
      </div>
      <p className="mt-3 font-display text-2xl font-bold text-stone-900">{value}</p>
      <p className="mt-0.5 text-xs font-semibold text-stone-500">{label}</p>
    </div>
  );
}

function EmptyState({ title, message, actionLabel, actionTo }) {
  return (
    <div className="card-surface p-12 text-center">
      <h3 className="font-display text-xl font-bold text-stone-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-stone-600">{message}</p>
      <Link to={actionTo} className="btn-primary mt-5">
        {actionLabel}
      </Link>
    </div>
  );
}
