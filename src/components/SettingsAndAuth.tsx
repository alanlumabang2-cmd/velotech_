import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  User,
  UserPlus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ORGANIZATIONS } from '../data/organizations';
import { OrganizationId, UserRole } from '../types';
import { BrandLogo } from './BrandLogo';

// ==================== SCREEN 1: LOGIN PAGE ====================
export const LoginScreen: React.FC = () => {
  const {
    customers,
    loginAs,
    loginWithSupabase,
    registerCustomer,
    showToast,
    setScreen,
    authMode,
    setAuthMode,
    pendingAuthMessage,
    clearPendingAuth,
  } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  // Sign Up state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupAddress, setSignupAddress] = useState('');
  const [signupOrg, setSignupOrg] = useState<OrganizationId>('mountain-bikes');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [signupError, setSignupError] = useState<string | null>(null);
  const [signupSuccess, setSignupSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSignupSuccess(null);
    const identifier = email.trim().toLowerCase();

    if (isSupabaseConfigured) {
      setIsSubmitting(true);
      try {
        const result = await loginWithSupabase(email.trim(), password);
        if (!result.ok) {
          setLoginError(result.error ?? 'Invalid email or password.');
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Default Admin Account (Lumabang, Alan) — demo fallback when Supabase is not configured
    if (
      (identifier === 'alan.lumabang@velotech.com' || identifier === 'admin') &&
      password === 'admin123'
    ) {
      loginAs('admin');
      return;
    }

    if (identifier === 'alan.lumabang@velotech.com' || identifier === 'admin') {
      setLoginError('Invalid password for admin account. Default password is: admin123');
      return;
    }

    // Customer Account Lookup
    const matchedCustomer = customers.find(
      (c) => c.email.toLowerCase() === identifier
    );
    if (matchedCustomer) {
      loginAs('customer', matchedCustomer.id);
      return;
    }

    setLoginError('Account not found. Please check your email or Sign Up for a new account.');
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    setSignupSuccess(null);
    if (signupPassword.length < 6) {
      setSignupError('Password must be at least 6 characters.');
      return;
    }
    if (signupPassword !== signupConfirm) {
      setSignupError('Passwords do not match. Please re-enter.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await registerCustomer({
        name: signupName,
        email: signupEmail,
        phone: signupPhone,
        address: signupAddress,
        favoriteOrganization: signupOrg,
        password: signupPassword,
      });
      if (!res.ok) {
        setSignupError(res.error ?? 'Unable to create account.');
      } else if (res.needsConfirmation) {
        setSignupSuccess(
          'Account created! Please check your email to confirm your address, then sign in.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (resetEmail || email).trim();
    if (isSupabaseConfigured && supabase && targetEmail) {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail);
      if (error) {
        showToast(error.message, 'warning');
        return;
      }
    }
    setForgotOpen(false);
    showToast(`Password reset instructions sent to ${targetEmail}`, 'info');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl grid lg:grid-cols-12">
        {/* Left Brand Showcase */}
        <div className="lg:col-span-6 bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-6">
            <BrandLogo variant="light" size="lg" subtitle="Multi-Organization Cycling Retail" />
            <div className="space-y-3 pt-4">
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Centralized Bicycle E-Commerce &amp; Management BI
              </h1>
              <p className="text-slate-300 text-sm leading-relaxed">
                Unified operations across <strong>Mountain Bikes</strong>, <strong>BMX Bikes</strong>,{' '}
                <strong>Bike Parts &amp; Components</strong>, and{' '}
                <strong>Cycling Accessories &amp; Apparel</strong>—managed by{' '}
                <span className="text-emerald-400 font-semibold">Lumabang, Alan</span>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-white/10 rounded-2xl p-3">
                <img src="/images/mtb-hardtail.jpg" alt="MTB" className="h-20 w-full object-contain rounded-lg bg-white p-1" />
                <div className="text-xs font-bold mt-2">Mountain &amp; E-MTBs</div>
              </div>
              <div className="bg-white/10 rounded-2xl p-3">
                <img src="/images/bmx-race.jpg" alt="BMX" className="h-20 w-full object-contain rounded-lg bg-white p-1" />
                <div className="text-xs font-bold mt-2">Freestyle &amp; Race BMX</div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 text-[11px] text-slate-400">
            VeloTech Data Warehousing &amp; Business Intelligence Platform
          </div>
        </div>

        {/* Right Role-Based Login Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-5">
          <button
            type="button"
            onClick={() => {
              clearPendingAuth();
              setScreen('customer-home');
            }}
            className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Customer Storefront
          </button>

          {pendingAuthMessage && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold animate-modal-in">
              {pendingAuthMessage}
            </div>
          )}

          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {authMode === 'login' ? 'Sign In to VeloTech' : 'Create VeloTech Account'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === 'login'
                ? 'Sign in as a Customer or Organization Admin, or create a new customer account.'
                : 'Register once to shop across Mountain Bikes, BMX, Parts, and Accessories.'}
            </p>
          </div>

          {/* Accessible Sign In / Sign Up Tab Switcher */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              onClick={() => setAuthMode('login')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5 text-emerald-600" />
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'signup'}
              onClick={() => setAuthMode('signup')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                authMode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
              Sign Up
            </button>
          </div>

          {authMode === 'login' ? (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                {signupSuccess && (
                  <div
                    role="status"
                    className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                  >
                    {signupSuccess}
                  </div>
                )}

                {loginError && (
                  <div
                    role="alert"
                    className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
                  >
                    {loginError}
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className="block text-xs font-bold text-slate-700 mb-1">
                    Email or Username
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alan.lumabang@velotech.com or customer email"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-bold text-slate-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      required
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="accent-emerald-600 rounded"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="font-semibold text-emerald-600 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-emerald-600/20 cursor-pointer transition"
                >
                  {isSubmitting ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-800">Default Admin Account:</div>
                <div>
                  Email: <code className="font-mono text-slate-900">alan.lumabang@velotech.com</code>{' '}
                  &bull; Password: <code className="font-mono text-slate-900">admin123</code>
                </div>
              </div>

              <p className="text-center text-xs text-slate-500">
                New to VeloTech?{' '}
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </p>
            </>
          ) : (
            <form onSubmit={handleSignup} className="space-y-3.5" aria-label="Sign up form">
              {signupError && (
                <div
                  role="alert"
                  className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
                >
                  {signupError}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-name"
                      required
                      autoComplete="name"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="Juan Dela Cruz"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="signup-phone" className="block text-xs font-bold text-slate-700 mb-1">
                    Contact Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-phone"
                      required
                      type="tel"
                      autoComplete="tel"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                      placeholder="+63 917 555 0100"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="signup-address" className="block text-xs font-bold text-slate-700 mb-1">
                    Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-address"
                      required
                      autoComplete="street-address"
                      value={signupAddress}
                      onChange={(e) => setSignupAddress(e.target.value)}
                      placeholder="City, Metro Manila"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="signup-org" className="block text-xs font-bold text-slate-700 mb-1">
                    Preferred Category
                  </label>
                  <select
                    id="signup-org"
                    value={signupOrg}
                    onChange={(e) => setSignupOrg(e.target.value as OrganizationId)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {ORGANIZATIONS.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-bold text-slate-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-password"
                      required
                      minLength={6}
                      type="password"
                      autoComplete="new-password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="signup-confirm" className="block text-xs font-bold text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-confirm"
                      required
                      minLength={6}
                      type="password"
                      autoComplete="new-password"
                      value={signupConfirm}
                      onChange={(e) => setSignupConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 cursor-pointer transition"
              >
                Create Account &amp; Continue
              </button>

              <p className="text-center text-xs text-slate-500">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  Sign in instead
                </button>
              </p>
            </form>
          )}

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Demo Presentation Shortcuts:</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => loginAs('customer', 'CUST-101')}
                className="font-semibold text-emerald-600 hover:underline cursor-pointer"
              >
                Customer Flow
              </button>
              <span>&bull;</span>
              <button
                type="button"
                onClick={() => loginAs('admin')}
                className="font-semibold text-slate-800 hover:underline cursor-pointer"
              >
                Management Flow
              </button>
            </div>
          </div>
        </div>
      </div>

      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleForgot}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-extrabold text-slate-900">Reset Password</h3>
            <p className="text-xs text-slate-500">
              Enter your VeloTech account email to receive password recovery instructions.
            </p>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="alan.lumabang@velotech.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                Send Reset Link
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ==================== SCREEN 14: PROFILE / SETTINGS ====================
export const AdminSettingsScreen: React.FC = () => {
  const { adminSettings, updateAdminSettings, resetDatabase, showToast } = useStore();

  const [staffName, setStaffName] = useState(adminSettings.staffName);
  const [roleTitle, setRoleTitle] = useState(adminSettings.roleTitle);
  const [email, setEmail] = useState(adminSettings.email);
  const [phone, setPhone] = useState(adminSettings.phone);
  const [currency, setCurrency] = useState<'USD' | 'PHP'>(adminSettings.currency);
  const [defaultOrg, setDefaultOrg] = useState<OrganizationId | 'all'>(
    adminSettings.defaultOrganization
  );
  const [lowStockNotifications, setLowStockNotifications] = useState(
    adminSettings.lowStockNotifications
  );
  const [newOrderAlerts, setNewOrderAlerts] = useState(adminSettings.newOrderAlerts);
  const [dailyBIDigest, setDailyBIDigest] = useState(adminSettings.dailyBIDigest);

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminSettings({
      staffName,
      roleTitle,
      email,
      phone,
      currency,
      defaultOrganization: defaultOrg,
      lowStockNotifications,
      newOrderAlerts,
      dailyBIDigest,
    });
  };

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPass || !newPass) return;
    setCurrentPass('');
    setNewPass('');
    showToast('Administrator password updated successfully.', 'success');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Profile &amp; System Settings</h1>
        <p className="text-xs text-slate-500">
          Organization Manager account, notifications, security, and centralized VeloTech preferences
        </p>
      </div>

      {/* Staff Profile Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 text-emerald-400 font-extrabold text-xl flex items-center justify-center shrink-0">
            LA
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 mb-1">
              <CheckCircle2 className="w-3 h-3" /> Main Organization Manager
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">{adminSettings.staffName}</h2>
            <p className="text-xs text-slate-500">{adminSettings.roleTitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetDatabase}
          className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Database
        </button>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Account Settings */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-600" /> Staff Profile &amp; Account Settings
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Staff Name</label>
              <input
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Role Title</label>
              <input
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Contact Number</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Notification & System Preferences */}
        <div className="grid md:grid-cols-2 gap-5">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-600" /> Notification Settings
            </h3>
            <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 cursor-pointer">
              <span className="text-xs font-semibold text-slate-700">Low-Stock Alerts</span>
              <input
                type="checkbox"
                checked={lowStockNotifications}
                onChange={(e) => setLowStockNotifications(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 cursor-pointer">
              <span className="text-xs font-semibold text-slate-700">New Customer Order Alerts</span>
              <input
                type="checkbox"
                checked={newOrderAlerts}
                onChange={(e) => setNewOrderAlerts(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 cursor-pointer">
              <span className="text-xs font-semibold text-slate-700">Daily BI Digest Email</span>
              <input
                type="checkbox"
                checked={dailyBIDigest}
                onChange={(e) => setDailyBIDigest(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
            </label>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" /> System Preferences
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Display Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'USD' | 'PHP')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="PHP">PHP (₱) — Philippine Peso (SRP)</option>
                <option value="USD">USD ($) — US Dollar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Default Dashboard Organization View
              </label>
              <select
                value={defaultOrg}
                onChange={(e) => setDefaultOrg(e.target.value as OrganizationId | 'all')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="all">All Organizations (Consolidated)</option>
                {ORGANIZATIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save All Preferences
          </button>
        </div>
      </form>

      {/* Password Settings */}
      <form
        onSubmit={handlePasswordUpdate}
        className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-emerald-600" /> Password Settings
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="password"
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
            placeholder="Current Password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New Password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
        >
          Update Password
        </button>
      </form>
    </div>
  );
};

// ==================== SCREEN 15: LOGOUT CONFIRMATION ====================
export const LogoutModal: React.FC = () => {
  const { showLogoutModal, setShowLogoutModal, logout } = useStore();
  if (!showLogoutModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <LogOut className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-extrabold text-slate-900">Confirm Logout</h3>
          <p className="text-sm text-slate-600">Are you sure you want to log out?</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setShowLogoutModal(false)}
            className="py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={logout}
            className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};
