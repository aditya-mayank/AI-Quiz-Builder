import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();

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

  return (
    <nav
      style={{ borderBottom: '1px solid var(--color-border)' }}
      className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md"
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ background: 'var(--color-primary)' }}
          >
            AQ
          </div>
          <span className="text-white font-semibold text-lg tracking-tight">AI Quiz Builder</span>
        </Link>

        {/* Centre Nav Links */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                location.pathname === link.to
                  ? 'text-white bg-white/10'
                  : 'text-[var(--color-muted)] hover:text-white hover:bg-white/5'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right side — auth controls */}
        <div className="flex items-center gap-3">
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
              <Link
                to="/login"
                className="text-sm font-medium text-[var(--color-muted)] hover:text-white transition-colors"
              >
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
      </div>
    </nav>
  );
};

export default Navbar;
