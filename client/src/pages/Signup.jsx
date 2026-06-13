import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../services/authService';
import useAuthStore from '../store/useAuthStore';

const Signup = () => {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name || !form.username || !form.email || !form.password || !form.confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    const passwordRules = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-={}|;:,.<>?]).{8,}$/;
    if (!passwordRules.test(form.password)) {
      setError(
        'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character (e.g. !@#$%).'
      );
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerUser({
        name: form.name,
        username: form.username,
        email: form.email,
        password: form.password,
      });
      setUser(res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputBase =
    'w-full px-4 py-3 rounded-lg text-white text-sm outline-none transition-all duration-200';
  const inputStyle = {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--color-border)',
  };

  const renderInput = (id, name, type, placeholder, label, autocomplete) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-[var(--color-muted)]">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autocomplete}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        className={inputBase}
        style={{ ...inputStyle }}
        onFocus={(e) => (e.target.style.borderColor = 'var(--color-primary)')}
        onBlur={(e) => (e.target.style.borderColor = 'var(--color-border)')}
      />
    </div>
  );

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-8">
      <div className="w-full max-w-md">
        <div
          className="rounded-2xl p-8 border"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg mx-auto mb-4"
              style={{ background: 'var(--color-primary)' }}
            >
              AQ
            </div>
            <h1 className="text-2xl font-bold text-white">Create an account</h1>
            <p className="text-[var(--color-muted)] text-sm mt-1">Start building amazing quizzes</p>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              className="mb-4 px-4 py-3 rounded-lg text-sm text-red-300 border border-red-500/30"
              style={{ background: 'rgba(239,68,68,0.1)' }}
            >
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" id="signup-form">
            {renderInput('signup-name',     'name',            'text',     'John Doe',         'Full Name',       'name')}
            {renderInput('signup-username', 'username',        'text',     'johndoe_42',       'Username',        'username')}
            {renderInput('signup-email',    'email',           'email',    'you@example.com',  'Email',           'email')}

            {/* Password with requirements hint */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-password" className="text-sm font-medium text-[var(--color-muted)]">
                Password
              </label>
              <input
                id="signup-password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className={inputBase}
                style={{ ...inputStyle }}
                onFocus={(e) => (e.target.style.borderColor = 'var(--color-primary)')}
                onBlur={(e) => (e.target.style.borderColor = 'var(--color-border)')}
              />
              <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                Must be <span className="text-white">8+ characters</span> with at least one{' '}
                <span className="text-white">uppercase</span>,{' '}
                <span className="text-white">lowercase</span>,{' '}
                <span className="text-white">number</span>, and{' '}
                <span className="text-white">special character</span>{' '}
                <span className="opacity-60">(e.g. !@#$%)</span>
              </p>
            </div>

            {renderInput('signup-confirm',  'confirmPassword', 'password', '••••••••',         'Confirm Password','new-password')}

            <button
              id="signup-submit"
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg text-white font-semibold text-sm transition-all duration-200 mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'var(--color-primary)' }}
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          {/* Footer */}
          <p className="text-center text-sm text-[var(--color-muted)] mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-white hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
