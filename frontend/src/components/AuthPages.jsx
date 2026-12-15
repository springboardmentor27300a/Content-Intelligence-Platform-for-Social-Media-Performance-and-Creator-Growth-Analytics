import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { api } from '../services/api';

const ROLES = [
  { value: 'Creator', label: 'Creator', desc: 'Personal analytics & growth metrics' },
  { value: 'Agency', label: 'Agency', desc: 'Multi-creator roster & deal splits' },
  { value: 'Marketing Team', label: 'Marketing Team', desc: 'Brand campaigns & ROI tracking' },
  { value: 'Administrator', label: 'Administrator', desc: 'System control & user management' },
];

function RoleSelector({ value, onChange, label }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const selected = ROLES.find((r) => r.value === value) || ROLES[0];

  return (
    <div className="mb-[19px] relative" ref={containerRef}>
      <label className="block mb-2 text-[13px] font-semibold text-[#42475c]">
        {label}
      </label>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`w-full h-[44px] px-[13px] rounded-[8px] border bg-white flex items-center justify-between text-[13px] transition-all text-left ${
          open
            ? 'border-[#7564d6] ring-4 ring-[#7564d6]/10'
            : 'border-[#dfe2eb] hover:border-[#c6cbd9]'
        }`}
      >
        <span className="font-medium text-[#252a41]">{selected.label}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#85899b] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#705bd1]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#eaecf3] rounded-xl shadow-[0_12px_32px_rgba(40,45,80,0.12)] py-1.5 overflow-hidden">
          {ROLES.map((r) => {
            const isSelected = r.value === value;
            return (
              <button
                key={r.value}
                type="button"
                onClick={() => {
                  onChange(r.value);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left transition-colors ${
                  isSelected
                    ? 'bg-[#f4f1ff] text-[#705bd1]'
                    : 'text-[#252a41] hover:bg-[#f8f9fc]'
                }`}
              >
                <div>
                  <span className="block text-[13px] font-semibold leading-tight">
                    {r.label}
                  </span>
                  <span className="block text-[11px] text-[#85899b] mt-0.5">
                    {r.desc}
                  </span>
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#705bd1] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Login({ onLogin, onCreateAccount }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await api.login(email, password);
      onLogin(data);
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to backend. Please start the server.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Creator Dashboard</h1>
        <p className="login-subtitle">
          Welcome back! Please login to your account.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="password-heading">
            <label>Password</label>
            <a
              href="#forgot"
              onClick={(e) => {
                e.preventDefault();
                setError('Password reset is not available yet.');
              }}
            >
              Forgot password?
            </a>
          </div>

          <div className="password-input">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {error && <p className="login-error">{error}</p>}

          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="register-text">
          Don&apos;t have an account?{' '}
          <a
            href="#register"
            onClick={(e) => {
              e.preventDefault();
              onCreateAccount();
            }}
          >
            Create account
          </a>
        </p>
        <p className="login-footer">© 2026 Creator Dashboard. All rights reserved.</p>
      </div>
    </div>
  );
}

export function Register({ onRegister, onBackToLogin }) {
  const [role, setRole] = useState('Creator');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const data = await api.register(name.trim(), email.trim(), password, role);
      onRegister(data);
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to backend. Please start the server.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Create Account</h1>
        <p className="login-subtitle">
          Choose your role and register to get started.
        </p>

        <form onSubmit={handleSubmit}>
          <RoleSelector label="Account Role" value={role} onChange={setRole} />

          <label>Full Name</label>
          <input
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="password-heading">
            <label>Password</label>
          </div>

          <div className="password-input">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a password (minimum 8 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          <label>Confirm Password</label>
          <input
            type="password"
            placeholder="Enter your password again"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? 'Creating account...' : `Create ${role} Account`}
          </button>
        </form>

        <p className="register-text">
          Already have an account?{' '}
          <a
            href="#login"
            onClick={(e) => {
              e.preventDefault();
              onBackToLogin();
            }}
          >
            Sign In
          </a>
        </p>
        <p className="login-footer">© 2026 Creator Dashboard. All rights reserved.</p>
      </div>
    </div>
  );
}
