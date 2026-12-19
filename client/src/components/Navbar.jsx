import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, LayoutDashboard, LogOut, Menu, PlusCircle, TrendingUp, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
      isActive
        ? 'bg-forest-100 text-forest-800'
        : 'text-stone-700 hover:bg-cream-200 hover:text-forest-800'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-cream-300/90 bg-cream-50/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-700 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-forest-900">
            SharePlate
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Browse Food
          </NavLink>
          <NavLink to="/impact" className={navLinkClass}>
            <TrendingUp className="h-4 w-4" />
            Impact
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <Link to="/share" className="btn-primary ml-2 py-2">
                <PlusCircle className="h-4 w-4" />
                Share Food
              </Link>
              <div className="ml-2 flex items-center gap-2 border-l border-cream-300 pl-3">
                <div className="text-right leading-tight">
                  <p className="text-xs font-bold text-stone-900">{user.name}</p>
                  <p className="max-w-[140px] truncate text-[11px] text-stone-500">
                    {user.organization || user.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-200/70 hover:text-stone-900"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="ml-3 flex items-center gap-2">
              <Link to="/login" className="btn-secondary py-2">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary py-2">
                Get Started
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="rounded-lg p-2 text-stone-700 hover:bg-cream-200 md:hidden"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {menuOpen ? (
        <div className="border-t border-cream-300 bg-cream-50 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
              Browse Food
            </NavLink>
            <NavLink to="/impact" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              <TrendingUp className="h-4 w-4" />
              Impact
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </NavLink>
                <Link
                  to="/share"
                  className="btn-primary mt-1"
                  onClick={() => setMenuOpen(false)}
                >
                  <PlusCircle className="h-4 w-4" />
                  Share Surplus Food
                </Link>
                <div className="mt-2 flex items-center justify-between border-t border-cream-300 pt-3">
                  <div>
                    <p className="text-sm font-bold text-stone-900">{user.name}</p>
                    <p className="text-xs text-stone-500">{user.email}</p>
                  </div>
                  <button type="button" onClick={handleLogout} className="btn-secondary py-1.5">
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-secondary" onClick={() => setMenuOpen(false)}>
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary" onClick={() => setMenuOpen(false)}>
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
