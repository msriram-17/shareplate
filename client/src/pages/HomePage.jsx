import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Clock,
  Leaf,
  PackageCheck,
  PlusCircle,
  RefreshCw,
  Search,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { api } from '../api/client';
import { ListingCard } from '../components/ListingCard';
import { SkeletonGrid } from '../components/SkeletonGrid';
import { useDebounce } from '../hooks/useDebounce';
import { DIETARY_TAGS, FOOD_CATEGORIES } from '../utils/constants';

export function HomePage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [category, setCategory] = useState('');
  const [dietary, setDietary] = useState('');
  const [status, setStatus] = useState('available');
  const [expiringSoon, setExpiringSoon] = useState(false);
  const [sort, setSort] = useState('expiring_soon');
  const [page, setPage] = useState(1);

  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [impact, setImpact] = useState(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listings.list({
        search: debouncedSearch,
        category,
        dietary,
        status: expiringSoon ? 'available' : status,
        expiringSoon: expiringSoon ? 'true' : undefined,
        sort,
        page,
        limit: 9,
      });
      setListings(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load listings.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, dietary, status, expiringSoon, sort, page]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  useEffect(() => {
    api.stats
      .summary()
      .then((data) => setImpact(data))
      .catch(() => {});
  }, []);

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setDietary('');
    setStatus('available');
    setExpiringSoon(false);
    setSort('expiring_soon');
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || category || dietary || expiringSoon || status !== 'available');

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6 sm:pt-10">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-forest-800 px-6 py-10 text-white shadow-lift sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-forest-500/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl"
        />

        <div className="relative grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" />
              Neighborhood surplus food rescue
            </span>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Good food belongs on tables, not in landfills.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
              SharePlate connects surplus meals from campus kitchens, bakeries, and local events
              with nearby shelters, volunteers, and community members before pickup windows close.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#browse"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-forest-900 shadow-sm transition hover:bg-cream-100"
              >
                <Utensils className="h-4 w-4" />
                Browse Available Meals
              </a>
              <Link
                to="/share"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-600 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-forest-500"
              >
                <PlusCircle className="h-4 w-4" />
                Share Surplus Food
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <StatTile
              icon={PackageCheck}
              value={impact ? impact.totalMealsRescued : '—'}
              label="Meals rescued"
            />
            <StatTile
              icon={Leaf}
              value={impact ? `${impact.co2SavedKg} kg` : '—'}
              label="CO₂e prevented"
            />
            <StatTile
              icon={Utensils}
              value={impact ? impact.availableServingsNow : '—'}
              label="Servings live now"
            />
            <StatTile
              icon={Clock}
              value={impact ? impact.availableListings : '—'}
              label="Active pickups"
            />
          </div>
        </div>
      </section>

      {/* Filter & Search Section */}
      <section id="browse" className="mt-10 scroll-mt-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900 sm:text-3xl">
              Available near you
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              {pagination.total} {pagination.total === 1 ? 'listing' : 'listings'} matching your filters
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-forest-700 hover:text-forest-900"
            >
              <RefreshCw className="h-4 w-4" />
              Reset filters
            </button>
          ) : null}
        </div>

        {/* Category Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setCategory('');
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              category === ''
                ? 'bg-forest-700 text-white shadow-sm'
                : 'border border-cream-300 bg-white text-stone-700 hover:border-forest-500'
            }`}
          >
            All Categories
          </button>
          {FOOD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat === category ? '' : cat);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                category === cat
                  ? 'bg-forest-700 text-white shadow-sm'
                  : 'border border-cream-300 bg-white text-stone-700 hover:border-forest-500'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Control Bar */}
        <div className="card-surface mt-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search food, area, or description..."
              className="input-field pl-10"
              aria-label="Search food listings"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={dietary}
              onChange={(e) => {
                setDietary(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by dietary tag"
            >
              <option value="">Any Diet</option>
              {DIETARY_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                if (e.target.value !== 'available') setExpiringSoon(false);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by status"
            >
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="completed">Completed</option>
              <option value="all">All Statuses</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Sort listings"
            >
              <option value="expiring_soon">Expiring Soonest</option>
              <option value="newest">Newest Listed</option>
              <option value="most_servings">Most Servings</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setExpiringSoon((prev) => !prev);
              setStatus('available');
              setPage(1);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition md:col-span-2 ${
              expiringSoon
                ? 'border-amber-600 bg-amber-100 text-amber-900'
                : 'border-stone-300 bg-white text-stone-700 hover:border-amber-500'
            }`}
          >
            <Clock className="h-4 w-4" />
            &lt; 6 hrs
          </button>
        </div>

        {/* Listings Grid */}
        <div className="mt-6">
          {error ? (
            <div className="card-surface flex flex-col items-center justify-center gap-3 border-red-200 bg-red-50/70 p-10 text-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
              <p className="font-semibold text-red-900">{error}</p>
              <button type="button" onClick={loadListings} className="btn-secondary">
                Try Again
              </button>
            </div>
          ) : loading ? (
            <SkeletonGrid count={6} />
          ) : listings.length === 0 ? (
            <div className="card-surface flex flex-col items-center justify-center p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
                <Utensils className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-stone-900">
                No matching listings right now
              </h3>
              <p className="mt-1.5 max-w-sm text-sm text-stone-600">
                Try widening your filters or be the first to share surplus food in your neighborhood.
              </p>
              <div className="mt-5 flex gap-3">
                {hasActiveFilters ? (
                  <button type="button" onClick={resetFilters} className="btn-secondary">
                    Clear Filters
                  </button>
                ) : null}
                <Link to="/share" className="btn-primary">
                  Share Surplus Food
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {listings.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>

              {pagination.totalPages > 1 ? (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="btn-secondary py-2"
                  >
                    Previous
                  </button>
                  <span className="text-sm font-semibold text-stone-700">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="btn-secondary py-2"
                  >
                    Next
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function StatTile({ icon: Icon, value, label }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
      <Icon className="h-5 w-5 text-emerald-200" />
      <p className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">{value}</p>
      <p className="mt-0.5 text-xs font-medium text-emerald-100/85">{label}</p>
    </div>
  );
}
