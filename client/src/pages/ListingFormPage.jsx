import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { DIETARY_TAGS, FOOD_CATEGORIES, QUANTITY_UNITS } from '../utils/constants';
import { toLocalDateTimeInput } from '../utils/format';

function buildDefaultForm() {
  const now = Date.now();
  return {
    title: '',
    description: '',
    category: 'Cooked Meals',
    dietaryTags: ['Veg'],
    quantity: '10',
    unit: 'servings',
    totalServings: '10',
    pickupAddress: '',
    neighborhood: '',
    pickupInstructions: '',
    pickupWindowStart: toLocalDateTimeInput(new Date(now + 30 * 60 * 1000)),
    pickupWindowEnd: toLocalDateTimeInput(new Date(now + 4 * 60 * 60 * 1000)),
    expiresAt: toLocalDateTimeInput(new Date(now + 6 * 60 * 60 * 1000)),
    imageUrl: '',
  };
}

export function ListingFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState(buildDefaultForm);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isEdit) return;
    api.listings
      .getById(id)
      .then((data) => {
        const l = data.listing;
        setForm({
          title: l.title || '',
          description: l.description || '',
          category: l.category || 'Cooked Meals',
          dietaryTags: l.dietaryTags || [],
          quantity: String(l.quantity ?? ''),
          unit: l.unit || 'servings',
          totalServings: String(l.totalServings ?? ''),
          pickupAddress: l.pickupAddress || '',
          neighborhood: l.neighborhood || '',
          pickupInstructions: l.pickupInstructions || '',
          pickupWindowStart: toLocalDateTimeInput(new Date(l.pickupWindowStart)),
          pickupWindowEnd: toLocalDateTimeInput(new Date(l.pickupWindowEnd)),
          expiresAt: toLocalDateTimeInput(new Date(l.expiresAt)),
          imageUrl: l.imageUrl || '',
        });
      })
      .catch((err) => setError(err.message || 'Could not load listing for editing.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const toggleTag = (tag) => {
    setForm((prev) => {
      const exists = prev.dietaryTags.includes(tag);
      return {
        ...prev,
        dietaryTags: exists
          ? prev.dietaryTags.filter((item) => item !== tag)
          : [...prev.dietaryTags, tag],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      dietaryTags: form.dietaryTags,
      quantity: Number(form.quantity),
      unit: form.unit,
      totalServings: Number(form.totalServings),
      pickupAddress: form.pickupAddress.trim(),
      neighborhood: form.neighborhood.trim(),
      pickupInstructions: form.pickupInstructions.trim(),
      pickupWindowStart: new Date(form.pickupWindowStart).toISOString(),
      pickupWindowEnd: new Date(form.pickupWindowEnd).toISOString(),
      expiresAt: new Date(form.expiresAt).toISOString(),
      imageUrl: form.imageUrl.trim(),
    };

    try {
      const result = isEdit
        ? await api.listings.update(id, payload)
        : await api.listings.create(payload);
      showToast(isEdit ? 'Listing updated!' : 'Surplus food published!', 'success');
      navigate(`/listings/${result.listing.id}`);
    } catch (err) {
      setError(err.message || 'Please check the form fields and try again.');
      if (Array.isArray(err.details)) {
        const nextErrors = {};
        err.details.forEach((d) => {
          nextErrors[d.field] = d.message;
        });
        setFieldErrors(nextErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="h-96 animate-pulse rounded-3xl bg-cream-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        to={isEdit ? `/listings/${id}` : '/dashboard'}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-forest-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {isEdit ? 'Back to listing' : 'Back to dashboard'}
      </Link>

      <div className="mt-4">
        <h1 className="font-display text-3xl font-bold text-stone-900">
          {isEdit ? 'Edit surplus listing' : 'Share surplus food'}
        </h1>
        <p className="mt-1.5 text-sm text-stone-600">
          Provide accurate quantity, dietary details, and pickup windows so food is rescued safely.
        </p>
      </div>

      {error ? (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="card-surface mt-6 space-y-6 p-6 sm:p-8">
        {/* Basic Details */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-stone-900">1. Food details</h2>

          <div>
            <label htmlFor="title" className="label-text">
              Listing title *
            </label>
            <input
              id="title"
              required
              minLength={3}
              maxLength={100}
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Fresh Veg Pulao & Raita Trays"
              className="input-field"
            />
            {fieldErrors.title ? <FieldError message={fieldErrors.title} /> : null}
          </div>

          <div>
            <label htmlFor="description" className="label-text">
              Description & handling notes *
            </label>
            <textarea
              id="description"
              required
              rows={3}
              minLength={10}
              maxLength={1000}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe the food condition, packaging, and whether recipients should bring containers."
              className="input-field"
            />
            {fieldErrors.description ? <FieldError message={fieldErrors.description} /> : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="category" className="label-text">
                Category *
              </label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="input-field"
              >
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="quantity" className="label-text">
                Quantity *
              </label>
              <input
                id="quantity"
                type="number"
                step="0.5"
                min="0.5"
                required
                value={form.quantity}
                onChange={(e) => updateField('quantity', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="unit" className="label-text">
                Unit *
              </label>
              <select
                id="unit"
                value={form.unit}
                onChange={(e) => updateField('unit', e.target.value)}
                className="input-field"
              >
                {QUANTITY_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="totalServings" className="label-text">
                Estimated total servings *
              </label>
              <input
                id="totalServings"
                type="number"
                min="1"
                max="500"
                required
                value={form.totalServings}
                onChange={(e) => updateField('totalServings', e.target.value)}
                className="input-field"
              />
              {fieldErrors.totalServings ? <FieldError message={fieldErrors.totalServings} /> : null}
            </div>
            <div>
              <label htmlFor="imageUrl" className="label-text">
                Photo URL (optional)
              </label>
              <input
                id="imageUrl"
                type="url"
                value={form.imageUrl}
                onChange={(e) => updateField('imageUrl', e.target.value)}
                placeholder="https://..."
                className="input-field"
              />
              {fieldErrors.imageUrl ? <FieldError message={fieldErrors.imageUrl} /> : null}
            </div>
          </div>

          <div>
            <span className="label-text">Dietary tags</span>
            <div className="flex flex-wrap gap-2">
              {DIETARY_TAGS.map((tag) => {
                const active = form.dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-forest-700 text-white'
                        : 'border border-stone-300 bg-white text-stone-700 hover:border-forest-500'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pickup Location & Time */}
        <div className="space-y-4 border-t border-cream-300 pt-6">
          <h2 className="font-display text-lg font-bold text-stone-900">2. Pickup logistics</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="neighborhood" className="label-text">
                Neighborhood *
              </label>
              <input
                id="neighborhood"
                required
                value={form.neighborhood}
                onChange={(e) => updateField('neighborhood', e.target.value)}
                placeholder="e.g. Indiranagar"
                className="input-field"
              />
              {fieldErrors.neighborhood ? <FieldError message={fieldErrors.neighborhood} /> : null}
            </div>
            <div>
              <label htmlFor="pickupAddress" className="label-text">
                Pickup address *
              </label>
              <input
                id="pickupAddress"
                required
                value={form.pickupAddress}
                onChange={(e) => updateField('pickupAddress', e.target.value)}
                placeholder="Building, street, or gate number"
                className="input-field"
              />
              {fieldErrors.pickupAddress ? <FieldError message={fieldErrors.pickupAddress} /> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pickupWindowStart" className="label-text">
                Pickup starts *
              </label>
              <input
                id="pickupWindowStart"
                type="datetime-local"
                required
                value={form.pickupWindowStart}
                onChange={(e) => updateField('pickupWindowStart', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="pickupWindowEnd" className="label-text">
                Pickup ends *
              </label>
              <input
                id="pickupWindowEnd"
                type="datetime-local"
                required
                value={form.pickupWindowEnd}
                onChange={(e) => updateField('pickupWindowEnd', e.target.value)}
                className="input-field"
              />
              {fieldErrors.pickupWindowEnd ? (
                <FieldError message={fieldErrors.pickupWindowEnd} />
              ) : null}
            </div>
            <div>
              <label htmlFor="expiresAt" className="label-text">
                Expires at *
              </label>
              <input
                id="expiresAt"
                type="datetime-local"
                required
                value={form.expiresAt}
                onChange={(e) => updateField('expiresAt', e.target.value)}
                className="input-field"
              />
              {fieldErrors.expiresAt ? <FieldError message={fieldErrors.expiresAt} /> : null}
            </div>
          </div>

          <div>
            <label htmlFor="pickupInstructions" className="label-text">
              Pickup instructions (optional)
            </label>
            <input
              id="pickupInstructions"
              maxLength={300}
              value={form.pickupInstructions}
              onChange={(e) => updateField('pickupInstructions', e.target.value)}
              placeholder="e.g. Ring bell at side kitchen door"
              className="input-field"
            />
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-forest-50 p-4 text-xs text-forest-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
          <p>
            <strong>Food safety reminder:</strong> Only share fresh, hygienically stored food that
            has remained within safe holding temperatures.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link to={isEdit ? `/listings/${id}` : '/dashboard'} className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn-primary px-6">
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Listing'}
          </button>
        </div>
      </form>
    </div>
  );
}

function FieldError({ message }) {
  return <p className="mt-1 text-xs font-semibold text-red-600">{message}</p>;
}
