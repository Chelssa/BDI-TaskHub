import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface AuthPageProps {
  onNotify: (message: string, type: 'success' | 'error') => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onNotify }) => {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState<boolean>(true);
  
  // Form state
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER');
  const [loading, setLoading] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<Array<{ field: string; message: string }>>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFieldErrors([]);

    try {
      if (isLogin) {
        await login(email, password);
        onNotify('Welcome back!', 'success');
      } else {
        await register(email, password, name, role);
        onNotify('Account created successfully!', 'success');
      }
    } catch (err: any) {
      console.error(err);
      if (err.errors) {
        setFieldErrors(err.errors);
      }
      onNotify(err.message || 'Authentication failed. Please check inputs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFieldErrors([]);
    setEmail('');
    setPassword('');
    setName('');
    setRole('USER');
  };

  const getFieldError = (field: string) => {
    return fieldErrors.find((err) => err.field === field)?.message;
  };

  return (
    <div className="auth-wrapper animate-fade-in">
      <div className="glass-card auth-container">
        <div className="auth-header">
          <div className="auth-logo">BDI TaskHub</div>
          <div className="auth-subtitle">
            {isLogin ? 'Sign in to access your secure dashboard' : 'Create an account to get started'}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label" htmlFor="name">Full Name</label>
              <div className="form-input-wrapper">
                <input
                  type="text"
                  id="name"
                  className={`form-input ${getFieldError('name') ? 'input-error' : ''}`}
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required={!isLogin}
                />
              </div>
              {getFieldError('name') && (
                <span style={{ color: 'var(--status-error)', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>
                  {getFieldError('name')}
                </span>
              )}
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email">Email Address</label>
            <div className="form-input-wrapper">
              <input
                type="email"
                id="email"
                className={`form-input ${getFieldError('email') ? 'input-error' : ''}`}
                placeholder="test@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {getFieldError('email') && (
              <span style={{ color: 'var(--status-error)', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>
                {getFieldError('email')}
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <div className="form-input-wrapper">
              <input
                type="password"
                id="password"
                className={`form-input ${getFieldError('password') ? 'input-error' : ''}`}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {getFieldError('password') && (
              <span style={{ color: 'var(--status-error)', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>
                {getFieldError('password')}
              </span>
            )}
          </div>

          {!isLogin && (
            <div className="form-group">
              <label className="form-label" htmlFor="role">Account Role</label>
              <div className="form-input-wrapper">
                <select
                  id="role"
                  className="form-input form-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'USER' | 'ADMIN')}
                >
                  <option value="USER">Standard User (Scoped CRUD)</option>
                  <option value="ADMIN">Administrator (Global RBAC Access)</option>
                </select>
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></span>
                Processing...
              </>
            ) : (
              isLogin ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>

        <div className="auth-toggle">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}
          <span className="auth-toggle-link" onClick={toggleMode}>
            {isLogin ? 'Register here' : 'Sign in here'}
          </span>
        </div>
      </div>
    </div>
  );
};
