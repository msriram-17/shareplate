import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Leaf, PackageCheck, Scale, Users } from 'lucide-react';
import { api } from '../api/client';
import { formatDateTime } from '../utils/format';

export function ImpactPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.stats
      .summary()
      .then((data) => setSummary(data))
      .catch((err) => setError(err.message || 'Unable to load community impact metrics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-80 animate-pulse rounded-3xl bg-cream-200" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="card-surface p-8">
          <p className="font-semibold text-red-700">{error || 'No impact data available.'}</p>
        </div>
      </div>
    );
  }

  const maxServings = Math.max(
    1,
    ...summary.categoryBreakdown.map((item) => item.totalServings)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="rounded-3xl bg-forest-800 px-6 py-10 text-white shadow-lift sm:px-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100">
          <Leaf className="h-3.5 w-3.5" />
          Live MongoDB Aggregation Metrics
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
          Community Food Rescue Impact
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-emerald-100/90">
          Every completed pickup updates these totals directly from verified handovers stored in
          MongoDB.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <HeroKpi icon={PackageCheck} value={summary.totalMealsRescued} label="Meals rescued" />
          <HeroKpi icon={Scale} value={`${summary.totalWeightKg} kg`} label="Food diverted from waste" />
          <HeroKpi icon={Leaf} value={`${summary.co2SavedKg} kg`} label="Estimated CO₂e saved" />
          <HeroKpi icon={Users} value={summary.communityMembers} label="Active members" />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Category Breakdown Bar Chart */}
        <section className="card-surface p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-stone-900">
            Servings shared by category
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Across {summary.totalListings} total listings ({summary.availableListings} currently open).
          </p>

          <div className="mt-6 space-y-4">
            {summary.categoryBreakdown.length === 0 ? (
              <p className="text-sm text-stone-500">No category data recorded yet.</p>
            ) : (
              summary.categoryBreakdown.map((item) => {
                const widthPct = Math.round((item.totalServings / maxServings) * 100);
                return (
                  <div key={item.category}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-semibold text-stone-800">{item.category}</span>
                      <span className="text-stone-600">
                        <strong className="text-forest-800">{item.totalServings}</strong> servings ·{' '}
                        {item.listings} {item.listings === 1 ? 'listing' : 'listings'}
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-cream-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-forest-700 to-forest-500 transition-all duration-500"
                        style={{ width: `${Math.max(widthPct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-8 rounded-xl bg-cream-100 p-4 text-xs leading-relaxed text-stone-600">
            <strong className="text-stone-800">Estimation methodology:</strong> Weight defaults to{' '}
            0.42 kg per meal serving when donors don’t supply an exact weight. Emissions savings
            use an illustrative conversion of 2.5 kg CO₂e prevented per kg of rescued edible food.
          </div>
        </section>

        {/* Recent Handovers */}
        <section className="card-surface p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-forest-700" />
            <h2 className="font-display text-2xl font-bold text-stone-900">Recent rescues</h2>
          </div>

          <div className="mt-5 divide-y divide-cream-200">
            {summary.recentPickups.length === 0 ? (
              <p className="py-6 text-sm text-stone-500">
                Completed pickups will appear here in real time.
              </p>
            ) : (
              summary.recentPickups.map((pickup) => (
                <div key={pickup.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-stone-900">{pickup.title}</p>
                      <p className="mt-0.5 text-xs text-stone-600">
                        {pickup.donorName} → {pickup.recipientName}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-400">
                        {pickup.neighborhood} · {formatDateTime(pickup.completedAt)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                      {pickup.servingsClaimed} meals
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link to="/share" className="btn-primary mt-6 w-full">
            Contribute a Listing
          </Link>
        </section>
      </div>
    </div>
  );
}

function HeroKpi({ icon: Icon, value, label }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
      <Icon className="h-5 w-5 text-emerald-200" />
      <p className="mt-3 font-display text-2xl font-bold sm:text-3xl">{value}</p>
      <p className="mt-0.5 text-xs text-emerald-100/85">{label}</p>
    </div>
  );
}
