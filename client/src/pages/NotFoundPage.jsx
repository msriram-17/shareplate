import { Link } from 'react-router-dom';
import { ArrowLeft, Utensils } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
        <Utensils className="h-8 w-8" />
      </div>
      <h1 className="mt-5 font-display text-3xl font-bold text-stone-900">Page not found</h1>
      <p className="mt-2 text-sm text-stone-600">
        The page you’re looking for doesn’t exist or may have moved.
      </p>
      <Link to="/" className="btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" />
        Back to SharePlate
      </Link>
    </div>
  );
}
