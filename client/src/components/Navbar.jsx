import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = isAuthenticated
    ? [
        { label: 'Dashboard',   to: '/dashboard' },
        { label: 'Create Quiz', to: '/host/create' },
        { label: 'Join Game',   to: '/join' },
        { label: 'History',     to: '/history' },
        { label: 'Analytics',   to: '/analytics' },
      ]
    : [
        { label: 'Home', to: '/' },
      ];

  const isActive = (to) => location.pathname === to;

  return (
    <>
      <nav
        style={{ borderBottom: '1px solid var(--color-border)', background: 'rgba(10,14,26,0.85)' }}
        className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
            >
              AQ
            </div>
            <span className="text-white font-semibold text-lg tracking-tight">AI Quiz Builder</span>
          </Link>

          {/* Centre Nav Links — desktop only */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                  isActive(link.to)
                    ? 'text-white bg-white/10'
                    : 'text-[var(--color-muted)] hover:text-white hover:bg-white/5'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right — auth + hamburger */}
          <div className="flex items-center gap-3">
            {/* Desktop auth controls */}
            <div className="hidden md:flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  <span className="hidden sm:block text-sm text-[var(--color-muted)]">
                    Hey, <span className="text-white font-medium">{user?.name}</span>
                  </span>
                  <button
                    id="navbar-logout"
                    onClick={handleLogout}
                    className="text-sm font-medium text-[var(--color-muted)] hover:text-white px-3 py-1.5 rounded-lg transition-colors border"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-sm font-medium text-[var(--color-muted)] hover:text-white transition-colors">
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="text-sm font-medium text-white px-4 py-2 rounded-lg transition-all duration-200 hover:opacity-90"
                    style={{ background: 'var(--color-primary)' }}
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>

            {/* Hamburger — mobile only */}
            <button
              className="md:hidden w-9 h-9 flex flex-col items-center justify-center gap-1.5 rounded-lg hover:bg-white/5 transition-colors"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              <span className={`block w-5 h-0.5 bg-white transition-all duration-300 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
              <span className={`block w-5 h-0.5 bg-white transition-all duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
              <span className={`block w-5 h-0.5 bg-white transition-all duration-300 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ${menuOpen ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0'}`}
          style={{ borderTop: menuOpen ? '1px solid var(--color-border)' : 'none' }}
        >
          <div className="px-6 py-4 flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive(link.to)
                    ? 'text-white bg-white/10'
                    : 'text-[var(--color-muted)] hover:text-white hover:bg-white/5'
                }`}
              >
                {link.label}
              </Link>
            ))}

            {/* Mobile auth */}
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--color-border)' }}>
              {isAuthenticated ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-muted)]">
                    Hey, <span className="text-white font-medium">{user?.name}</span>
                  </span>
                  <button
                    onClick={handleLogout}
                    className="text-sm text-red-400 hover:text-red-300 transition-colors"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <Link to="/login" className="flex-1 text-center py-2.5 rounded-xl border text-sm text-white transition-colors hover:bg-white/5"
                    style={{ borderColor: 'var(--color-border)' }}>
                    Login
                  </Link>
                  <Link to="/signup" className="flex-1 text-center py-2.5 rounded-xl text-sm text-white font-semibold transition-all hover:opacity-90"
                    style={{ background: 'var(--color-primary)' }}>
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navbar;
