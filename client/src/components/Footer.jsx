import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-cream-300 bg-cream-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-forest-700 text-white">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-bold text-forest-900">SharePlate</span>
          </div>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-stone-600">
            Rescuing safe surplus meals from kitchens, bakeries, and campuses for nearby shelters
            and neighbors. Built with MongoDB, Express.js, React, and Node.js.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm font-semibold text-stone-600">
          <Link to="/" className="hover:text-forest-700">
            Browse
          </Link>
          <Link to="/impact" className="hover:text-forest-700">
            Community Impact
          </Link>
          <Link to="/share" className="hover:text-forest-700">
            Share Food
          </Link>
          <Link to="/dashboard" className="hover:text-forest-700">
            Dashboard
          </Link>
        </div>
      </div>
    </footer>
  );
}
