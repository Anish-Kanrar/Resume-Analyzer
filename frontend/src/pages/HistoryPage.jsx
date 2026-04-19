import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  History, ArrowRight, Clock, Upload, Loader2, Trash2,
  ChevronLeft, ChevronRight, Search
} from 'lucide-react';
import api from '../utils/api';
import { getGrade, GRADE_CONFIG } from '../components/ui/ScoreRing';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ analyses: [], pagination: {} });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState('');

  const fetchHistory = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const { data: res } = await api.get(`/analyses?page=${p}&limit=10`);
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHistory(page); }, [page, fetchHistory]);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this analysis?')) return;
    setDeleting(id);
    try {
      await api.delete(`/analyses/${id}`);
      toast.success('Deleted');
      fetchHistory(page);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const filtered = (data.analyses || []).filter(a =>
    !search || a.resumeFileName?.toLowerCase().includes(search.toLowerCase()) ||
    a.jobTitle?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">Analysis History</h1>
          <p className="text-slate-400">
            {data.pagination?.total || 0} total {data.pagination?.total === 1 ? 'analysis' : 'analyses'}
          </p>
        </div>
        <button onClick={() => navigate('/upload')} className="btn-primary">
          <Upload className="w-4 h-4" /> New Analysis
        </button>
      </div>

      {/* Search */}
      {data.analyses?.length > 0 && (
        <div className="relative mb-5">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            className="input-field pl-10"
            type="text"
            placeholder="Search by file name or job title…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-5">
            <History className="w-8 h-8 text-slate-600" />
          </div>
          <h2 className="font-display text-xl font-semibold text-white mb-2">
            {search ? 'No results found' : 'No analyses yet'}
          </h2>
          <p className="text-slate-500 mb-6">
            {search ? 'Try a different search term.' : 'Run your first analysis to see it here.'}
          </p>
          {!search && (
            <button onClick={() => navigate('/upload')} className="btn-primary">
              <Upload className="w-4 h-4" /> Analyze Resume
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {filtered.map((item, idx) => {
              const grade = getGrade(item.atsScore);
              const cfg = GRADE_CONFIG[grade];

              return (
                <div
                  key={item._id}
                  onClick={() => navigate(`/analysis/${item._id}`)}
                  className="group flex items-center gap-5 p-5 glass-card hover:border-white/15 cursor-pointer transition-all duration-150 animate-slide-up"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  {/* Score bubble */}
                  <div
                    className="w-14 h-14 rounded-2xl flex-shrink-0 flex flex-col items-center justify-center"
                    style={{ background: `${cfg.color}10`, border: `1px solid ${cfg.color}25` }}
                  >
                    <span className="font-display font-bold text-xl leading-none" style={{ color: cfg.color }}>
                      {item.atsScore}
                    </span>
                    <span className="text-slate-600 text-[10px]">/ 100</span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-semibold text-white truncate">{item.resumeFileName}</p>
                      <span className={`badge flex-shrink-0 ${
                        grade === 'Excellent' ? 'badge-green' : grade === 'Good' ? 'badge-blue' : grade === 'Fair' ? 'badge-yellow' : 'badge-red'
                      }`}>{cfg.label}</span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {item.jobTitle !== 'Not specified' ? item.jobTitle : 'No job title specified'}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      {item.matchedKeywords?.length > 0 && (
                        <span className="text-emerald-600">{item.matchedKeywords.length} keywords matched</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={(e) => handleDelete(item._id, e)}
                      disabled={deleting === item._id}
                      className="p-2 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                    >
                      {deleting === item._id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Trash2 className="w-4 h-4" />}
                    </button>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {data.pagination?.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary py-2 px-3 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-slate-400 text-sm">
                Page {page} of {data.pagination.totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))}
                disabled={page === data.pagination.totalPages}
                className="btn-secondary py-2 px-3 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
