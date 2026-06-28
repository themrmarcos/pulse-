import React from 'react';
import { Task } from '../types';
import { AlertTriangle, Clock, Calendar, CheckCircle2, ShieldAlert, Zap, BookOpen, CreditCard, Briefcase, Handshake, Info, BellRing } from 'lucide-react';

interface TaskGridProps {
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectTask: (task: Task) => void;
  onToggleComplete: (taskId: string) => void;
}

export default function TaskGrid({ tasks, selectedTaskId, onSelectTask, onToggleComplete }: TaskGridProps) {
  
  const getQuadrant = (task: Task): 1 | 2 | 3 | 4 => {
    const isUrgent = task.urgencyScore >= 6;
    const isImportant = task.importanceScore >= 6;

    if (isUrgent && isImportant) return 1; // Do First
    if (!isUrgent && isImportant) return 2; // Schedule
    if (isUrgent && !isImportant) return 3; // Delegate / Focus Sprint
    return 4; // De-prioritize
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'assignment': return <BookOpen className="w-3.5 h-3.5" />;
      case 'meeting': return <Briefcase className="w-3.5 h-3.5" />;
      case 'bill': return <CreditCard className="w-3.5 h-3.5" />;
      case 'interview': return <Handshake className="w-3.5 h-3.5" />;
      case 'commitment': return <Clock className="w-3.5 h-3.5" />;
      default: return <Info className="w-3.5 h-3.5" />;
    }
  };

  const formatTimeLeft = (deadlineStr: string) => {
    const now = new Date();
    const deadline = new Date(deadlineStr);
    const diffMs = deadline.getTime() - now.getTime();

    if (diffMs < 0) {
      const hoursAgo = Math.abs(Math.floor(diffMs / (1000 * 60 * 60)));
      if (hoursAgo < 24) return `Overdue by ${hoursAgo}h`;
      return `Overdue by ${Math.floor(hoursAgo / 24)}d`;
    }

    const minsLeft = Math.floor(diffMs / (1000 * 60));
    if (minsLeft < 60) return `Due in ${minsLeft}m`;
    
    const hoursLeft = Math.floor(minsLeft / 60);
    if (hoursLeft < 24) return `Due in ${hoursLeft}h`;

    const daysLeft = Math.floor(hoursLeft / 24);
    return `Due in ${daysLeft}d`;
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'medium': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-white/5 text-white/40 border-white/10';
    }
  };

  const renderTaskCard = (task: Task) => {
    const isSelected = selectedTaskId === task.id;
    const isCompleted = task.status === 'completed';
    const isMissed = new Date(task.deadline).getTime() < Date.now() && !isCompleted;
    const timeLeftText = formatTimeLeft(task.deadline);

    return (
      <div
        key={task.id}
        id={`task-card-${task.id}`}
        onClick={() => onSelectTask(task)}
        className={`p-4 border text-left transition-all cursor-pointer relative ${
          isCompleted 
            ? 'bg-black/40 border-white/5 opacity-50 hover:opacity-70' 
            : isSelected
              ? 'bg-white/10 border-neon shadow-[0_0_10px_rgba(193,255,114,0.25)] ring-1 ring-neon'
              : 'bg-white/5 border-white/10 hover:border-white/30'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 border text-[9px] font-mono font-bold uppercase tracking-wider ${
              task.category === 'bill' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
              task.category === 'assignment' ? 'bg-neon/10 text-neon border-neon/20' :
              task.category === 'meeting' ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' :
              task.category === 'interview' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
              'bg-white/5 text-white/60 border-white/10'
            }`}>
              {getCategoryIcon(task.category)}
              {task.category}
            </span>
            <span className={`px-1.5 py-0.5 border text-[8px] font-mono font-black uppercase ${getPriorityBadgeColor(task.priority)}`}>
              {task.priority}
            </span>
          </div>
          
          <button
            id={`toggle-complete-${task.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleComplete(task.id);
            }}
            className="text-white/30 hover:text-neon transition-colors"
          >
            <CheckCircle2 className={`w-5 h-5 ${isCompleted ? 'text-neon fill-neon/10' : 'text-white/20'}`} />
          </button>
        </div>

        <h4 className={`text-xs font-black uppercase tracking-wider mt-3 font-display ${isCompleted ? 'line-through text-white/40' : 'text-white'}`}>
          {task.title}
        </h4>
        
        {task.description && (
          <p className="text-[10px] text-white/60 mt-1.5 line-clamp-2 uppercase font-sans tracking-wide leading-relaxed">
            {task.description}
          </p>
        )}

        <div className="mt-3.5 flex items-center justify-between gap-1 border-t border-white/10 pt-2 text-[10px] text-white/40 font-mono">
          <span className={`flex items-center gap-1 ${isMissed ? 'text-rose-400 font-bold' : 'text-white/60'}`}>
            <Clock className="w-3 h-3" />
            {timeLeftText}
          </span>
          <span className="bg-white/5 px-1.5 py-0.5 text-white/40 border border-white/5 text-[9px]">
            E:{task.effortScore} | I:{task.importanceScore}
          </span>
        </div>
      </div>
    );
  };

  const q1Tasks = tasks.filter(t => getQuadrant(t) === 1);
  const q2Tasks = tasks.filter(t => getQuadrant(t) === 2);
  const q3Tasks = tasks.filter(t => getQuadrant(t) === 3);
  const q4Tasks = tasks.filter(t => getQuadrant(t) === 4);

  return (
    <div id="priority-matrix-grid" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-sm font-black font-display text-white uppercase tracking-widest">DYNAMIC PRIORITY MATRIX</h2>
          <p className="text-[10px] text-white/40 uppercase tracking-wider">AI-mapped into Eisenhower quadrants. Tap any task to focus action steps.</p>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-white/40 font-mono uppercase tracking-wider">
          <span className="flex items-center gap-1"><span className="w-2 h-2 bg-rose-500 rounded-none shadow-[0_0_5px_#f43f5e]"></span> Urgent</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 bg-neon rounded-none shadow-[0_0_5px_#C1FF72]"></span> Important</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Quadrant 1: DO FIRST */}
        <div className="bg-white/5 border border-white/10 p-5 flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-rose-500/30">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black font-display text-rose-400 uppercase tracking-widest">Q1: IMMEDIATE DO</h3>
                <p className="text-[9px] text-white/40 uppercase tracking-wider">Urgent & Important (Crises / Deadlines)</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-rose-500/10 border border-rose-500/20 text-rose-400 px-2.5 py-0.5">{q1Tasks.length}</span>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] scrollbar-thin">
            {q1Tasks.length > 0 ? (
              q1Tasks.map(renderTaskCard)
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/5">
                <p className="text-[10px] text-rose-400 font-mono uppercase tracking-widest">CRISIS FREE. PROACTIVE STATE ACHIEVED.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quadrant 2: SCHEDULE */}
        <div className="bg-white/5 border border-white/10 p-5 flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-neon/30">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-neon/10 text-neon border border-neon/20">
                <Calendar className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black font-display text-neon uppercase tracking-widest">Q2: CALENDAR LOCK</h3>
                <p className="text-[9px] text-white/40 uppercase tracking-wider">Not Urgent but Important (Planning & Growth)</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-neon/10 border border-neon/20 text-neon px-2.5 py-0.5">{q2Tasks.length}</span>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] scrollbar-thin">
            {q2Tasks.length > 0 ? (
              q2Tasks.map(renderTaskCard)
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/5">
                <p className="text-[10px] text-neon font-mono uppercase tracking-widest">NO LONG-TERM GOALS MAP. LOCK SLOTS BELOW.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quadrant 3: FOCUS SPRINT */}
        <div className="bg-white/5 border border-white/10 p-5 flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-500/30">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Zap className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black font-display text-amber-400 uppercase tracking-widest">Q3: FOCUS SPRINTS</h3>
                <p className="text-[9px] text-white/40 uppercase tracking-wider">Urgent, Low Importance (Delegatable / Fast Actions)</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2.5 py-0.5">{q3Tasks.length}</span>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] scrollbar-thin">
            {q3Tasks.length > 0 ? (
              q3Tasks.map(renderTaskCard)
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/5">
                <p className="text-[10px] text-amber-400 font-mono uppercase tracking-widest">NO RAPID TRIVIA PENDING.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quadrant 4: ELIMINATE / DE-PRIORITIZE */}
        <div className="bg-white/5 border border-white/10 p-5 flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/20">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-white/5 text-white/60 border border-white/10">
                <BellRing className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black font-display text-white uppercase tracking-widest">Q4: DE-PRIORITIZE</h3>
                <p className="text-[9px] text-white/40 uppercase tracking-wider">Not Urgent & Not Important (Trivial tasks)</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-white/10 border border-white/20 text-white/80 px-2.5 py-0.5">{q4Tasks.length}</span>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] scrollbar-thin">
            {q4Tasks.length > 0 ? (
              q4Tasks.map(renderTaskCard)
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/5">
                <p className="text-[10px] text-white/40 font-mono uppercase tracking-widest">CLEAR OF COGNITIVE NOISE.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
