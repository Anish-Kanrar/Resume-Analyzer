import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Eye, EyeOff, Zap, BarChart2, Shield, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: BarChart2, text: 'ATS scoring with detailed breakdown' },
  { icon: Zap, text: 'AI-powered resume suggestions' },
  { icon: Shield, text: 'Keyword & skill gap analysis' },
];

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        toast.success('Welcome back!');
      } else {
        if (form.name.trim().length < 2) { toast.error('Name must be at least 2 characters'); return; }
        await signup(form.name, form.email, form.password);
        toast.success('Account created! Welcome aboard 🎉');
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setMode(m => m === 'login' ? 'signup' : 'login');
    setForm({ name: '', email: '', password: '' });
  };

  return (
    <div className="min-h-screen bg-slate-950 bg-grid-pattern flex">
      {/* ── Left Panel ── */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 bg-gradient-to-br from-slate-900 to-slate-950 border-r border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-xl text-white">ResumeAI</span>
        </div>

        <div>
          <h1 className="font-display text-5xl font-bold text-white leading-tight mb-6">
            Beat the ATS.<br />
            <span className="gradient-text">Land the interview.</span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed mb-10">
            Analyze your resume against any job description with our intelligent scoring engine.
            Get actionable feedback to increase your shortlisting chances.
          </p>
          <div className="flex flex-col gap-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-brand-400" />
                </div>
                <span className="text-slate-300">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-accent-500 flex items-center justify-center text-xs font-bold text-white">S</div>
            <div>
              <p className="text-sm font-medium text-white">Sarah K.</p>
              <p className="text-xs text-slate-500">Software Engineer</p>
            </div>
          </div>
          <p className="text-slate-300 text-sm italic">
            "Got my ATS score from 42 to 87 in two revisions. Landed 3 interviews the next week."
          </p>
        </div>
      </div>

      {/* ── Right Panel: Form ── */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-lg text-white">ResumeAI</span>
          </div>

          <div className="glass-card p-8 animate-slide-up">
            <h2 className="font-display text-2xl font-semibold text-white mb-1">
              {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h2>
            <p className="text-slate-400 text-sm mb-8">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button onClick={toggleMode} className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
                {mode === 'login' ? 'Sign up free' : 'Sign in'}
              </button>
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {mode === 'signup' && (
                <div>
                  <label className="label">Full Name</label>
                  <input
                    className="input-field"
                    type="text"
                    name="name"
                    placeholder="Alex Johnson"
                    value={form.name}
                    onChange={handleChange}
                    required
                    autoFocus
                  />
                </div>
              )}

              <div>
                <label className="label">Email Address</label>
                <input
                  className="input-field"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                  autoFocus={mode === 'login'}
                />
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <input
                    className="input-field pr-12"
                    type={showPass ? 'text' : 'password'}
                    name="password"
                    placeholder={mode === 'signup' ? 'Min. 8 characters' : '••••••••'}
                    value={form.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary justify-center mt-2"
              >
                {loading
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> {mode === 'login' ? 'Signing in…' : 'Creating account…'}</>
                  : <>{mode === 'login' ? 'Sign In' : 'Create Account'} <ArrowRight className="w-4 h-4" /></>
                }
              </button>
            </form>

            {/* Demo credentials hint */}
            <div className="mt-6 p-3 rounded-lg bg-white/5 border border-white/5 text-center">
              <p className="text-xs text-slate-500">
                Demo: <span className="text-slate-400">demo@resumeai.com</span> / <span className="text-slate-400">demo1234</span>
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-slate-600 mt-6">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
