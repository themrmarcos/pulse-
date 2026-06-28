import React, { useState } from 'react';
import { TaskCategory } from '../types';
import { Calendar, AlertCircle, Sparkles, BookOpen, Clock, CreditCard, Briefcase, Handshake, Info } from 'lucide-react';

interface TaskFormProps {
  onAddTask: (task: {
    title: string;
    description: string;
    category: TaskCategory;
    deadline: string;
  }) => Promise<void>;
}

export default function TaskForm({ onAddTask }: TaskFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('assignment');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineTime, setDeadlineTime] = useState('17:00');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);

  const steps = [
    "Analyzing deadline urgency relative to now...",
    "Estimating task cognitive effort & friction...",
    "Drafting action plan with small, active micro-steps...",
    "Predicting mental roadblocks & perfectionism triggers...",
    "Synthesizing focus sprints & rescue paths..."
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadlineDate) return;

    setIsAnalyzing(true);
    setAnalysisStep(0);

    // Simulate progress ticks during LLM request for outstanding UX
    const interval = setInterval(() => {
      setAnalysisStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 1200);

    try {
      const deadlineString = `${deadlineDate}T${deadlineTime}:00`;
      await onAddTask({
        title,
        description,
        category,
        deadline: deadlineString,
      });
      // Clear fields on success
      setTitle('');
      setDescription('');
      setCategory('assignment');
      setDeadlineDate('');
      setDeadlineTime('17:00');
    } catch (err) {
      console.error(err);
    } finally {
      clearInterval(interval);
      setIsAnalyzing(false);
    }
  };

  const categories: { value: TaskCategory; label: string; icon: React.ReactNode; color: string }[] = [
    { value: 'assignment', label: 'Assignment', icon: <BookOpen className="w-4 h-4" />, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { value: 'meeting', label: 'Meeting', icon: <Briefcase className="w-4 h-4" />, color: 'bg-sky-50 text-sky-700 border-sky-200' },
    { value: 'bill', label: 'Bill Payment', icon: <CreditCard className="w-4 h-4" />, color: 'bg-rose-50 text-rose-700 border-rose-200' },
    { value: 'interview', label: 'Interview', icon: <Handshake className="w-4 h-4" />, color: 'bg-amber-50 text-amber-700 border-amber-200' },
    { value: 'commitment', label: 'Commitment', icon: <Clock className="w-4 h-4" />, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    { value: 'other', label: 'Other', icon: <Info className="w-4 h-4" />, color: 'bg-slate-50 text-slate-700 border-slate-200' },
  ];

  return (
    <div id="task-creation-form" className="bg-dark-card border border-white/10 p-6 relative overflow-hidden">
      {isAnalyzing && (
        <div className="absolute inset-0 bg-black/95 backdrop-blur-xs z-50 flex flex-col items-center justify-center p-6 text-center">
          <div className="relative mb-6">
            <div className="w-16 h-16 border-4 border-white/10 border-t-neon rounded-full animate-spin"></div>
            <Sparkles className="w-6 h-6 text-neon absolute inset-0 m-auto animate-pulse" />
          </div>
          <h3 className="text-lg font-black tracking-tighter uppercase italic text-white mb-2">PULSE AI ENGINE</h3>
          <p className="text-xs font-mono font-medium text-neon uppercase tracking-wider animate-pulse h-5">{steps[analysisStep]}</p>
          <p className="text-[10px] text-white/40 uppercase tracking-widest mt-4">Synthesizing a high-friction crisis plan for execution...</p>
        </div>
      )}

      <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
        <div className="p-2 bg-white/5 text-neon border border-white/10">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-black font-display text-white uppercase tracking-widest">ADD CRITICAL COMMITTMENT</h2>
          <p className="text-[10px] text-white/40 uppercase tracking-wider">Pulse AI generates actionable micro-steps and Eisenhower urgency ratings.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">01. TASK IDENTIFIER / NAME</label>
          <input
            id="task-title-input"
            type="text"
            required
            placeholder="e.g. SUBMIT CS101 COMPILER, PAY AWS BILL, FINALIZE PITCH DECK"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-white/20 text-xs font-mono uppercase tracking-wide focus:outline-none focus:ring-1 focus:ring-neon focus:border-neon"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">02. CRITICAL DELIVERABLES / EXTRA DETAILS</label>
          <textarea
            id="task-desc-input"
            rows={2}
            placeholder="e.g. MUST SUBMIT TO UNIVERSITY PORTAL WITH CODE SCREENSHOTS IN PDF."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-white/20 text-xs font-mono uppercase tracking-wide focus:outline-none focus:ring-1 focus:ring-neon focus:border-neon resize-none"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">03. STRATEGIC CATEGORY</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {categories.map((cat) => (
              <button
                key={cat.value}
                type="button"
                id={`cat-btn-${cat.value}`}
                onClick={() => setCategory(cat.value)}
                className={`flex items-center justify-center gap-2 px-3 py-2 border text-[10px] font-black uppercase tracking-wider transition-all ${
                  category === cat.value
                    ? 'bg-neon text-black border-neon'
                    : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10'
                }`}
              >
                <span>{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">04. DEADLINE DATE</label>
            <div className="relative">
              <input
                id="task-date-input"
                type="date"
                required
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 text-white text-xs font-mono uppercase focus:outline-none focus:ring-1 focus:ring-neon focus:border-neon"
              />
              <Calendar className="w-4 h-4 text-white/30 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">05. DEADLINE TIME</label>
            <div className="relative">
              <input
                id="task-time-input"
                type="time"
                required
                value={deadlineTime}
                onChange={(e) => setDeadlineTime(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 text-white text-xs font-mono uppercase focus:outline-none focus:ring-1 focus:ring-neon focus:border-neon"
              />
              <Clock className="w-4 h-4 text-white/30 absolute left-3.5 top-3.5" />
            </div>
          </div>
        </div>

        <button
          type="submit"
          id="btn-submit-task"
          className="w-full flex items-center justify-center gap-2 bg-neon hover:bg-white text-black font-black uppercase text-xs tracking-widest py-4 transition-all cursor-pointer"
        >
          <Sparkles className="w-4 h-4 fill-black" />
          PRIORITIZE & BLUEPRINT WITH PULSE AI
        </button>
      </form>
    </div>
  );
}
