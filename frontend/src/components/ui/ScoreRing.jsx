import React, { useEffect, useState } from 'react';

const GRADE_CONFIG = {
  Excellent: { color: '#10b981', bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-400', label: 'Excellent' },
  Good:      { color: '#38bdf8', bg: 'bg-brand-500/10 border-brand-500/20',   text: 'text-brand-400',   label: 'Good' },
  Fair:      { color: '#f59e0b', bg: 'bg-amber-500/10 border-amber-500/20',   text: 'text-amber-400',   label: 'Fair' },
  Poor:      { color: '#ef4444', bg: 'bg-red-500/10 border-red-500/20',       text: 'text-red-400',     label: 'Needs Work' },
};

function getGrade(score) {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Fair';
  return 'Poor';
}

/**
 * ScoreRing - animated circular progress indicator
 * @param {number} score - 0 to 100
 * @param {number} size - SVG size in px (default 160)
 * @param {boolean} animate - whether to animate on mount
 */
export default function ScoreRing({ score = 0, size = 160, animate = true, showLabel = true }) {
  const [displayed, setDisplayed] = useState(animate ? 0 : score);
  const grade = getGrade(score);
  const config = GRADE_CONFIG[grade];

  const radius = (size / 2) - 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (displayed / 100) * circumference;

  // Animate score counter
  useEffect(() => {
    if (!animate) { setDisplayed(score); return; }
    const start = Date.now();
    const duration = 1400;
    const raf = requestAnimationFrame(function step() {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * score));
      if (progress < 1) requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [score, animate]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="10"
          />
          {/* Score arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={config.color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: animate ? 'stroke-dashoffset 0.05s linear' : 'none', filter: `drop-shadow(0 0 8px ${config.color}60)` }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display font-bold text-white" style={{ fontSize: size * 0.22 }}>
            {displayed}
          </span>
          <span className="text-slate-500 text-xs">/ 100</span>
        </div>
      </div>

      {showLabel && (
        <div className={`px-3 py-1 rounded-full border text-sm font-medium ${config.bg} ${config.text}`}>
          {config.label}
        </div>
      )}
    </div>
  );
}

export { getGrade, GRADE_CONFIG };
