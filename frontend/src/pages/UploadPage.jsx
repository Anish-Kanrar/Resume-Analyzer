import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Upload, FileText, X, Briefcase, Loader2, ArrowRight,
  CheckCircle2, AlertCircle, Sparkles
} from 'lucide-react';
import api from '../utils/api';

const STEP_LABELS = ['Upload Resume', 'Job Description', 'Analyzing…'];

export default function UploadPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0); // 0: upload, 1: job desc, 2: analyzing
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeData, setResumeData] = useState(null); // { text, fileName, wordCount }
  const [jobTitle, setJobTitle] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  // ── Step 1: PDF Drop ───────────────────────────────────────────────────────
  const onDrop = useCallback(async (accepted, rejected) => {
    if (rejected.length > 0) {
      const err = rejected[0].errors[0];
      toast.error(err.code === 'file-too-large' ? 'File too large (max 5MB)' : 'Only PDF files are allowed');
      return;
    }
    if (!accepted.length) return;

    const file = accepted[0];
    setResumeFile(file);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('resume', file);

      const { data } = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setResumeData({ text: data.text, fileName: data.fileName, wordCount: data.wordCount, pages: data.pageCount });
      toast.success(`Resume parsed! ${data.wordCount} words extracted.`);
      setStep(1);
    } catch (err) {
      toast.error(err.message);
      setResumeFile(null);
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxSize: 5 * 1024 * 1024,
    maxFiles: 1,
    disabled: uploading,
  });

  // ── Step 2: Run Analysis ───────────────────────────────────────────────────
  const handleAnalyze = async () => {
    if (!resumeData) { toast.error('Please upload your resume first'); return; }
    if (jobDesc.trim().length < 50) { toast.error('Please enter a job description (min 50 characters)'); return; }

    setAnalyzing(true);
    setStep(2);

    try {
      const { data } = await api.post('/analyses', {
        resumeText: resumeData.text,
        resumeFileName: resumeData.fileName,
        jobDescription: jobDesc,
        jobTitle: jobTitle.trim(),
      });

      toast.success('Analysis complete!');
      navigate(`/analysis/${data.analysis.id}`);
    } catch (err) {
      toast.error(err.message);
      setStep(1);
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setStep(0); setResumeFile(null); setResumeData(null);
    setJobTitle(''); setJobDesc('');
  };

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-white mb-1">Analyze Your Resume</h1>
        <p className="text-slate-400">Upload your PDF and paste a job description to get your ATS score.</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {STEP_LABELS.map((label, i) => (
          <React.Fragment key={label}>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              i === step ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
              : i < step ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
              : 'text-slate-600 border border-white/5'
            }`}>
              {i < step ? <CheckCircle2 className="w-3 h-3" /> : <span className="w-3 h-3 text-center leading-3">{i + 1}</span>}
              {label}
            </div>
            {i < 2 && <div className={`flex-1 h-px ${i < step ? 'bg-emerald-500/30' : 'bg-white/5'}`} />}
          </React.Fragment>
        ))}
      </div>

      {/* ── Step 0: Upload ── */}
      {step === 0 && (
        <div className="animate-slide-up">
          <div
            {...getRootProps()}
            className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200 ${
              isDragActive
                ? 'border-brand-500 bg-brand-500/5 scale-[1.01]'
                : 'border-white/10 hover:border-brand-500/50 hover:bg-white/3'
            } ${uploading ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <input {...getInputProps()} />
            {uploading ? (
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="w-12 h-12 text-brand-400 animate-spin" />
                <p className="text-slate-300 font-medium">Parsing your resume…</p>
                <p className="text-slate-500 text-sm">Extracting text and analyzing structure</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${
                  isDragActive ? 'bg-brand-500/20' : 'bg-white/5'
                }`}>
                  <Upload className={`w-8 h-8 ${isDragActive ? 'text-brand-400' : 'text-slate-500'}`} />
                </div>
                <div>
                  <p className="text-white font-medium mb-1">
                    {isDragActive ? 'Drop it here!' : 'Drag & drop your resume'}
                  </p>
                  <p className="text-slate-400 text-sm">or <span className="text-brand-400">click to browse</span></p>
                  <p className="text-slate-600 text-xs mt-2">PDF only · Max 5MB</p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-start gap-3 p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-300/80">
              For best results, use a text-based PDF (not a scanned image). ATS systems cannot read image-based resumes.
            </p>
          </div>
        </div>
      )}

      {/* ── Step 1: Job Description ── */}
      {step === 1 && (
        <div className="animate-slide-up flex flex-col gap-6">
          {/* Resume preview card */}
          <div className="flex items-center gap-4 p-4 glass-card">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{resumeData?.fileName}</p>
              <p className="text-xs text-slate-500">{resumeData?.wordCount} words · {resumeData?.pages} page{resumeData?.pages !== 1 ? 's' : ''} · Parsed successfully</p>
            </div>
            <button onClick={reset} className="text-slate-500 hover:text-red-400 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Job title */}
          <div>
            <label className="label">
              <Briefcase className="w-3.5 h-3.5 inline mr-1.5" />
              Job Title <span className="text-slate-600 font-normal">(optional)</span>
            </label>
            <input
              className="input-field"
              type="text"
              placeholder="e.g. Senior Frontend Engineer"
              value={jobTitle}
              onChange={e => setJobTitle(e.target.value)}
            />
          </div>

          {/* Job description */}
          <div>
            <label className="label">
              <span className="text-red-400 mr-1">*</span>
              Job Description
            </label>
            <textarea
              className="input-field resize-none"
              rows={12}
              placeholder="Paste the full job description here…

Include:
- Required qualifications & experience
- Technical skills & tools
- Responsibilities
- Preferred qualifications

The more complete the JD, the more accurate your ATS score."
              value={jobDesc}
              onChange={e => setJobDesc(e.target.value)}
            />
            <p className="text-xs text-slate-600 mt-1.5 text-right">
              {jobDesc.length} chars {jobDesc.length < 50 && <span className="text-amber-500">(min 50)</span>}
            </p>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(0)} className="btn-secondary">
              Back
            </button>
            <button
              onClick={handleAnalyze}
              disabled={jobDesc.trim().length < 50}
              className="btn-primary flex-1 justify-center"
            >
              <Sparkles className="w-4 h-4" /> Analyze Resume <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Step 2: Analyzing ── */}
      {step === 2 && (
        <div className="flex flex-col items-center justify-center py-24 animate-slide-up">
          <div className="relative mb-8">
            <div className="w-24 h-24 rounded-full border-2 border-brand-500/20 border-t-brand-500 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-brand-400 animate-pulse" />
            </div>
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">Analyzing your resume…</h2>
          <p className="text-slate-400 text-center max-w-sm">
            Our engine is computing your ATS score, matching keywords, and generating personalized feedback.
          </p>
          <div className="mt-8 flex flex-col gap-2 text-sm text-slate-500">
            {['Extracting keywords from job description…', 'Matching skills and qualifications…', 'Scoring resume structure…', 'Generating suggestions…'].map((msg, i) => (
              <div key={msg} className="flex items-center gap-2" style={{ animationDelay: `${i * 0.5}s` }}>
                <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                {msg}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
