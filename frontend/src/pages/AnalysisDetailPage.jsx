import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';

import {
  ArrowLeft, CheckCircle2, XCircle, AlertTriangle, Lightbulb,
  Loader2, Trash2, Download, BookOpen, Zap, Target, BarChart3,
  ChevronDown, ChevronUp, Sparkles, Upload
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Tooltip, ArcElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import api from '../utils/api';
import ScoreRing from '../components/ui/ScoreRing';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, ArcElement);

const PRIORITY_CONFIG = {
  high: { cls: 'badge-red', label: 'High Priority', icon: AlertTriangle },
  medium: { cls: 'badge-yellow', label: 'Medium', icon: Lightbulb },
  low: { cls: 'badge-blue', label: 'Low', icon: BookOpen },
};

const Section = ({ title, icon: Icon, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/3 transition-colors"
      >
        <div className="flex items-center gap-3">
          {Icon && <Icon className="w-4 h-4 text-brand-400" />}
          <span className="section-title">{title}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
      </button>
      {open && <div className="px-5 pb-5 border-t border-white/5">{children}</div>}
    </div>
  );
};

export default function AnalysisDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get(`/analyses/${id}`)
      .then(({ data }) => setAnalysis(data.analysis))
      .catch(err => { toast.error(err.message); navigate('/history'); })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this analysis? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await api.delete(`/analyses/${id}`);
      toast.success('Analysis deleted');
      navigate('/history');
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
    </div>
  );

  if (!analysis) return null;

  const { atsScore, scoreBreakdown, matchedKeywords, missingKeywords,
    detectedSkills, jobRequiredSkills, weaknesses, suggestions,
    sectionsFound, sectionsMissing, actionVerbsFound, wordCount,
    aiSummary, resumeFileName, jobTitle, scoreGrade, createdAt } = analysis;

  // Score breakdown bar chart
  const breakdownData = {
    labels: ['Keyword Match', 'Skills Relevance', 'Structure', 'Action Verbs'],
    datasets: [{
      data: [
        scoreBreakdown?.keywordMatch?.score || 0,
        scoreBreakdown?.skillsRelevance?.score || 0,
        scoreBreakdown?.structureCompleteness?.score || 0,
        scoreBreakdown?.actionVerbs?.score || 0,
      ],
      backgroundColor: ['rgba(14,165,233,0.7)', 'rgba(139,92,246,0.7)', 'rgba(16,185,129,0.7)', 'rgba(245,158,11,0.7)'],
      borderRadius: 6,
      borderSkipped: false,
    }],
  };

  const breakdownMax = {
    labels: ['Keyword Match', 'Skills Relevance', 'Structure', 'Action Verbs'],
    datasets: [{
      data: [40, 30, 20, 10],
      backgroundColor: 'rgba(255,255,255,0.04)',
      borderRadius: 6,
      borderSkipped: false,
    }],
  };

  const barOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: {
      backgroundColor: '#1e293b',
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      titleColor: '#94a3b8',
      bodyColor: '#f1f5f9',
    }},
    scales: {
      x: { max: 40, grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#64748b', font: { size: 11 } } },
      y: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 12 } } },
    },
  };

  // Keyword doughnut
  const donutData = {
    labels: ['Matched', 'Missing'],
    datasets: [{
      data: [matchedKeywords.length, missingKeywords.length],
      backgroundColor: ['rgba(16,185,129,0.8)', 'rgba(239,68,68,0.3)'],
      borderColor: ['rgba(16,185,129,0.3)', 'rgba(239,68,68,0.1)'],
      borderWidth: 1,
    }],
  };
  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 }},
  };

  const totalKeywords = matchedKeywords.length + missingKeywords.length;
  const matchPct = totalKeywords > 0 ? Math.round((matchedKeywords.length / totalKeywords) * 100) : 0;

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="btn-secondary py-2 px-3">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-white truncate max-w-md">{resumeFileName}</h1>
            <p className="text-slate-500 text-sm">
              {jobTitle !== 'Not specified' ? jobTitle : 'Job Analysis'} · {new Date(createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
        </div>
        <button onClick={handleDelete} disabled={deleting} className="flex items-center gap-2 text-sm text-slate-500 hover:text-red-400 transition-colors">
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Delete
        </button>
      </div>

      {/* Hero score row */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Score ring */}
        <div className="glass-card p-8 flex flex-col items-center justify-center glow-blue">
          <p className="text-slate-400 text-sm mb-5">ATS Score</p>
          <ScoreRing score={atsScore} size={160} animate={true} />
          {aiSummary && (
            <div className="mt-5 p-3 rounded-xl bg-white/3 border border-white/5">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                <span className="text-xs text-brand-400 font-medium">AI Summary</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{aiSummary}</p>
            </div>
          )}
        </div>

        {/* Score breakdown bar chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <h2 className="section-title mb-1">Score Breakdown</h2>
          <p className="text-slate-500 text-sm mb-5">How each component contributes to your total score</p>
          <div className="h-48">
            <Bar
              data={{
                labels: breakdownData.labels,
                datasets: [breakdownMax.datasets[0], breakdownData.datasets[0]],
              }}
              options={{ ...barOptions, scales: { ...barOptions.scales, x: { ...barOptions.scales.x, stacked: false } } }}
            />
          </div>
          {/* Breakdown details */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            {[
              { key: 'keywordMatch', label: 'Keywords', max: 40, color: 'text-brand-400' },
              { key: 'skillsRelevance', label: 'Skills', max: 30, color: 'text-violet-400' },
              { key: 'structureCompleteness', label: 'Structure', max: 20, color: 'text-emerald-400' },
              { key: 'actionVerbs', label: 'Action Verbs', max: 10, color: 'text-amber-400' },
            ].map(({ key, label, max, color }) => (
              <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-white/3">
                <div>
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="text-xs text-slate-600">{scoreBreakdown?.[key]?.details}</p>
                </div>
                <span className={`font-display font-bold ${color}`}>
                  {scoreBreakdown?.[key]?.score || 0}<span className="text-slate-600 text-xs">/{max}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Keyword Match Donut */}
        <div className="glass-card p-6">
          <h2 className="section-title mb-1">Keyword Match</h2>
          <p className="text-slate-500 text-sm mb-5">{matchedKeywords.length} matched · {missingKeywords.length} missing</p>
          <div className="flex items-center gap-8">
            <div className="relative w-32 h-32 flex-shrink-0">
              <Doughnut data={donutData} options={donutOptions} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display font-bold text-2xl text-white">{matchPct}%</span>
                <span className="text-slate-500 text-xs">match</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-sm text-slate-300">Matched: <strong className="text-white">{matchedKeywords.length}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                <span className="text-sm text-slate-300">Missing: <strong className="text-white">{missingKeywords.length}</strong></span>
              </div>
              <p className="text-xs text-slate-600 mt-2">
                {matchPct >= 70 ? 'Strong keyword alignment' : matchPct >= 50 ? 'Moderate alignment' : 'Low alignment — add missing keywords'}
              </p>
            </div>
          </div>
        </div>

        {/* Resume stats */}
        <div className="glass-card p-6">
          <h2 className="section-title mb-5">Resume Stats</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-white/3">
              <p className="text-xs text-slate-500 mb-1">Word Count</p>
              <p className="text-xl font-display font-bold text-white">{wordCount}</p>
              <p className="text-xs text-slate-600">{wordCount < 300 ? 'Too short' : wordCount > 800 ? 'Consider trimming' : 'Good length'}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/3">
              <p className="text-xs text-slate-500 mb-1">Sections Found</p>
              <p className="text-xl font-display font-bold text-white">{sectionsFound?.length || 0}</p>
              <p className="text-xs text-slate-600">{sectionsMissing?.length || 0} missing</p>
            </div>
            <div className="p-3 rounded-xl bg-white/3">
              <p className="text-xs text-slate-500 mb-1">Strong Verbs</p>
              <p className="text-xl font-display font-bold text-white">{actionVerbsFound?.length || 0}</p>
              <p className="text-xs text-slate-600">{actionVerbsFound?.slice(0, 3).join(', ')}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/3">
              <p className="text-xs text-slate-500 mb-1">Skills Found</p>
              <p className="text-xl font-display font-bold text-white">{detectedSkills?.length || 0}</p>
              <p className="text-xs text-slate-600">of {jobRequiredSkills?.length || 0} required</p>
            </div>
          </div>
        </div>
      </div>

      {/* Keywords & Skills */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <Section title="Matched Keywords" icon={CheckCircle2} defaultOpen={true}>
          <div className="pt-4 flex flex-wrap gap-2">
            {matchedKeywords.length > 0
              ? matchedKeywords.map(kw => <span key={kw} className="badge-green">{kw}</span>)
              : <p className="text-slate-500 text-sm">No keywords matched.</p>}
          </div>
        </Section>

        <Section title="Missing Keywords" icon={XCircle} defaultOpen={true}>
          <div className="pt-4 flex flex-wrap gap-2">
            {missingKeywords.length > 0
              ? missingKeywords.map(kw => <span key={kw} className="badge-red">{kw}</span>)
              : <p className="text-slate-500 text-sm">All keywords matched! 🎉</p>}
          </div>
        </Section>
      </div>

      {/* Skills */}
      <Section title="Skills Analysis" icon={Target} defaultOpen={true}>
        <div className="pt-4 grid lg:grid-cols-2 gap-6">
          <div>
            <p className="text-sm font-medium text-slate-300 mb-3">Detected in Your Resume</p>
            <div className="flex flex-wrap gap-2">
              {detectedSkills?.length > 0
                ? detectedSkills.map(s => <span key={s} className="badge-blue">{s}</span>)
                : <p className="text-slate-500 text-sm">No recognizable skills found.</p>}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-300 mb-3">Required by Job</p>
            <div className="flex flex-wrap gap-2">
              {jobRequiredSkills?.length > 0
                ? jobRequiredSkills.map(s => (
                    <span key={s} className={detectedSkills?.includes(s) ? 'badge-green' : 'badge-red'}>{s}</span>
                  ))
                : <p className="text-slate-500 text-sm">No specific skills detected in JD.</p>}
            </div>
          </div>
        </div>
      </Section>

      {/* Sections */}
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <Section title="Resume Structure" icon={BarChart3} defaultOpen={false}>
          <div className="pt-4 flex flex-col gap-2">
            {sectionsFound?.map(s => (
              <div key={s} className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span className="capitalize text-slate-300">{s}</span>
              </div>
            ))}
            {sectionsMissing?.map(s => (
              <div key={s} className="flex items-center gap-2 text-sm">
                <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span className="capitalize text-slate-400">{s} (missing)</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Weaknesses */}
        {weaknesses?.length > 0 && (
          <Section title="Identified Weaknesses" icon={AlertTriangle} defaultOpen={false}>
            <div className="pt-4 flex flex-col gap-2">
              {weaknesses.map((w, i) => (
                <div key={i} className="flex items-start gap-2.5 p-3 rounded-lg bg-red-500/5 border border-red-500/10">
                  <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-300">{w}</p>
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>

      {/* Suggestions */}
      {suggestions?.length > 0 && (
        <div className="mt-6">
          <Section title="Actionable Suggestions" icon={Lightbulb} defaultOpen={true}>
            <div className="pt-4 flex flex-col gap-3">
              {suggestions.sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]))
                .map((s, i) => {
                const pCfg = PRIORITY_CONFIG[s.priority] || PRIORITY_CONFIG.low;
                const Icon = pCfg.icon;
                return (
                  <div key={i} className={`flex items-start gap-3 p-4 rounded-xl border ${
                    s.priority === 'high' ? 'bg-red-500/5 border-red-500/15'
                    : s.priority === 'medium' ? 'bg-amber-500/5 border-amber-500/15'
                    : 'bg-brand-500/5 border-brand-500/15'
                  }`}>
                    <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                      s.priority === 'high' ? 'text-red-400' : s.priority === 'medium' ? 'text-amber-400' : 'text-brand-400'
                    }`} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          s.priority === 'high' ? 'bg-red-500/10 text-red-400'
                          : s.priority === 'medium' ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-brand-500/10 text-brand-400'
                        }`}>{s.category}</span>
                        <span className="text-xs text-slate-600">{pCfg.label}</span>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">{s.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>
        </div>
      )}

      {/* CTA */}
      <div className="mt-8 p-6 glass-card text-center glow-blue">
        <Zap className="w-8 h-8 text-brand-400 mx-auto mb-3" />
        <h3 className="font-display text-lg font-semibold text-white mb-2">Ready to improve?</h3>
        <p className="text-slate-400 text-sm mb-4">Apply the suggestions above and re-analyze to track your progress.</p>
        <button onClick={() => navigate('/upload')} className="btn-primary mx-auto">
          <Upload className="w-4 h-4" /> Analyze Updated Resume
        </button>
      </div>
    </div>
  );
}
