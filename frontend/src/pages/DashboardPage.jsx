import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, TrendingUp, Target, Award, ArrowRight, Clock, Loader2, Zap } from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Tooltip, Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import ScoreRing, { getGrade, GRADE_CONFIG } from '../components/ui/ScoreRing';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

const StatCard = ({ icon: Icon, label, value, sub, color = 'brand' }) => {
  const colors = {
    brand: 'text-brand-400 bg-brand-500/10',
    emerald: 'text-emerald-400 bg-emerald-500/10',
    amber: 'text-amber-400 bg-amber-500/10',
    violet: 'text-violet-400 bg-violet-500/10',
  };
  return (
    <div className="stat-card animate-slide-up">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-2xl font-display font-bold text-white">{value}</p>
      <p className="text-sm font-medium text-slate-300">{label}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
};

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [statsRes, historyRes] = await Promise.all([
          api.get('/analyses/stats/overview'),
          api.get('/analyses?limit=5'),
        ]);
        setStats(statsRes.data);
        setHistory(historyRes.data.analyses || []);
      } catch { /* silently handle */ }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  const chartData = stats?.recentScores?.length > 1
    ? {
        labels: stats.recentScores.map((_, i) => `#${i + 1}`),
        datasets: [{
          data: stats.recentScores.map(r => r.score),
          borderColor: '#0ea5e9',
          backgroundColor: 'rgba(14,165,233,0.08)',
          borderWidth: 2,
          pointBackgroundColor: '#0ea5e9',
          pointRadius: 4,
          tension: 0.4,
          fill: true,
        }],
      }
    : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: {
      backgroundColor: '#1e293b',
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      titleColor: '#94a3b8',
      bodyColor: '#f1f5f9',
      callbacks: { label: ctx => `Score: ${ctx.raw}` },
    }},
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#64748b', font: { size: 11 } } },
      y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#64748b', font: { size: 11 } }, min: 0, max: 100 },
    },
  };

  const firstName = user?.name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">
            {greeting}, {firstName} 👋
          </h1>
          <p className="text-slate-400">Track your resume improvement journey.</p>
        </div>
        <button onClick={() => navigate('/upload')} className="btn-primary">
          <Upload className="w-4 h-4" /> Analyze Resume <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
        </div>
      ) : stats?.totalAnalyses === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-6">
            <Zap className="w-10 h-10 text-brand-400" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">Run your first analysis</h2>
          <p className="text-slate-400 max-w-md mb-8">
            Upload your resume and paste a job description to see your ATS score,
            keyword gaps, and personalized suggestions.
          </p>
          <button onClick={() => navigate('/upload')} className="btn-primary text-base px-8 py-4">
            <Upload className="w-5 h-5" /> Get Started <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      ) : (
        <>
          {/* Stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard icon={Target} label="Total Analyses" value={stats.totalAnalyses} color="brand" />
            <StatCard icon={Award} label="Highest Score" value={`${stats.highestScore}`} sub="out of 100" color="emerald" />
            <StatCard icon={TrendingUp} label="Average Score" value={`${stats.averageScore}`} sub="across all runs" color="violet" />
            <StatCard
              icon={TrendingUp}
              label="Improvement"
              value={stats.improvement > 0 ? `+${stats.improvement}` : stats.improvement === 0 ? '—' : `${stats.improvement}`}
              sub="vs first analysis"
              color={stats.improvement >= 0 ? 'emerald' : 'amber'}
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Score trend chart */}
            <div className="lg:col-span-2 glass-card p-6">
              <h2 className="section-title mb-5">Score Trend</h2>
              {chartData ? (
                <div className="h-48">
                  <Line data={chartData} options={chartOptions} />
                </div>
              ) : (
                <p className="text-slate-500 text-sm text-center py-16">Run more analyses to see your trend.</p>
              )}
            </div>

            {/* Latest score ring */}
            <div className="glass-card p-6 flex flex-col items-center justify-center">
              <p className="text-slate-400 text-sm mb-4">Latest ATS Score</p>
              <ScoreRing score={stats.latestScore} size={150} />
              <p className="text-slate-500 text-xs mt-4">
                {stats.latestScore >= 75 ? '✅ Strong profile for ATS screening'
                : stats.latestScore >= 55 ? '⚠️ Some improvements needed'
                : '❌ Significant gaps to address'}
              </p>
            </div>

            {/* Recent analyses */}
            <div className="lg:col-span-3 glass-card p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="section-title">Recent Analyses</h2>
                <button onClick={() => navigate('/history')} className="text-sm text-brand-400 hover:text-brand-300 transition-colors flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {history.map(item => {
                  const grade = getGrade(item.atsScore);
                  const cfg = GRADE_CONFIG[grade];
                  return (
                    <button
                      key={item._id}
                      onClick={() => navigate(`/analysis/${item._id}`)}
                      className="flex items-center gap-4 p-4 rounded-xl bg-white/3 hover:bg-white/6 border border-white/5 hover:border-white/10 transition-all text-left group"
                    >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-lg flex-shrink-0`}
                        style={{ background: `${cfg.color}15`, color: cfg.color }}>
                        {item.atsScore}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{item.resumeFileName}</p>
                        <p className="text-xs text-slate-500 truncate">{item.jobTitle !== 'Not specified' ? item.jobTitle : 'Job Analysis'}</p>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`badge ${cfg.bg?.replace('bg-', 'bg-').replace('/10', '/10')} ${cfg.text} border ${cfg.bg?.split(' ')[1]}`}>
                          {cfg.label}
                        </span>
                        <div className="flex items-center gap-1 text-slate-600 text-xs">
                          <Clock className="w-3 h-3" />
                          {new Date(item.createdAt).toLocaleDateString()}
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
