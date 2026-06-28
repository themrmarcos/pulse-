import React from 'react';
import { Task, Subtask } from '../types';
import { CheckCircle2, Circle, AlertCircle, CalendarRange, Flame, CheckCircle, ShieldAlert, Footprints, Clock } from 'lucide-react';

interface ActionPlannerProps {
  task: Task | null;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAllocateTime: (taskId: string) => void;
  onLaunchRescue: (taskId: string) => void;
}

export default function ActionPlanner({ task, onToggleSubtask, onAllocateTime, onLaunchRescue }: ActionPlannerProps) {
  if (!task) {
    return (
      <div id="action-planner-empty" className="bg-dark-card border border-white/10 p-8 text-center h-full flex flex-col items-center justify-center min-h-[300px]">
        <Footprints className="w-12 h-12 text-white/20 mb-4 animate-bounce" />
        <h3 className="text-xs font-black uppercase tracking-widest text-white">NO ACTIVE COMMITMENT</h3>
        <p className="text-[10px] text-white/40 uppercase tracking-wider mt-2 max-w-xs leading-relaxed">
          Select or add a task in the Priority Matrix to unpack its AI micro-steps and start executing immediately.
        </p>
      </div>
    );
  }

  const completedSubtasks = task.actionPlan.filter((s) => s.completed).length;
  const totalSubtasks = task.actionPlan.length;
  const progressPercent = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

  // Check if deadline is today or overdue
  const isUrgentCrisis = task.urgencyScore >= 7 || (new Date(task.deadline).getTime() - Date.now() < 24 * 60 * 60 * 1000);

  return (
    <div id={`action-planner-panel-${task.id}`} className="bg-dark-card border border-white/10 p-6 space-y-6">
      
      {/* Header Info */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-[9px] font-mono font-black uppercase tracking-widest text-neon bg-neon/10 border border-neon/20 px-2 py-0.5">
              ACTION BLUEPRINT
            </span>
            <h2 className="text-sm font-black uppercase tracking-wider text-white mt-2">{task.title}</h2>
          </div>
          
          {isUrgentCrisis && (
            <button
              id={`rescue-btn-${task.id}`}
              onClick={() => onLaunchRescue(task.id)}
              className="flex items-center gap-1.5 bg-rose-600 hover:bg-white hover:text-black text-white font-black text-[10px] px-3 py-2 transition-all cursor-pointer animate-pulse uppercase tracking-widest"
            >
              <Flame className="w-3.5 h-3.5" />
              RESCUE MODE
            </button>
          )}
        </div>
        
        {task.description && (
          <p className="text-[10px] text-white/60 bg-white/5 p-3 border border-white/5 italic font-mono uppercase tracking-wide leading-relaxed">
            "{task.description}"
          </p>
        )}
      </div>

      {/* Cognitive Scores */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-rose-500/10 border border-rose-500/20 p-3 text-center">
          <span className="block text-[9px] font-bold text-rose-400 uppercase tracking-widest">URGENCY</span>
          <span className="text-lg font-black text-rose-300 font-display">{task.urgencyScore}</span>
          <span className="block text-[8px] text-rose-500/80 font-mono uppercase">TIME LIMIT</span>
        </div>
        
        <div className="bg-neon/10 border border-neon/20 p-3 text-center">
          <span className="block text-[9px] font-bold text-neon uppercase tracking-widest">IMPORTANCE</span>
          <span className="text-lg font-black text-neon font-display">{task.importanceScore}</span>
          <span className="block text-[8px] text-neon/60 font-mono uppercase">IMPACT</span>
        </div>

        <div className="bg-white/5 border border-white/10 p-3 text-center">
          <span className="block text-[9px] font-bold text-white/40 uppercase tracking-widest">EFFORT</span>
          <span className="text-lg font-black text-white/80 font-display">{task.effortScore}</span>
          <span className="block text-[8px] text-white/40 font-mono uppercase">STRAIN</span>
        </div>
      </div>

      {/* Action Plan steps */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-neon" />
            AI MICRO-STEP ROADMAP
          </h3>
          <span className="text-[10px] font-mono font-medium text-white/40">
            {completedSubtasks}/{totalSubtasks} DONE ({progressPercent}%)
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-white/10 h-1.5">
          <div
            className="bg-neon h-1.5 transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>

        <div className="space-y-2 pt-1">
          {task.actionPlan.map((sub: Subtask, idx) => (
            <div
              key={sub.id}
              id={`subtask-item-${task.id}-${sub.id}`}
              onClick={() => onToggleSubtask(task.id, sub.id)}
              className={`flex items-start gap-3 p-3 border transition-all cursor-pointer ${
                sub.completed
                  ? 'bg-neon/5 border-neon/10 text-white/40 opacity-60'
                  : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/95'
              }`}
            >
              <button className="mt-0.5 shrink-0 transition-colors">
                {sub.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-neon fill-neon/10" />
                ) : (
                  <Circle className="w-4 h-4 text-white/20 hover:text-neon" />
                )
                }
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-mono tracking-wide ${sub.completed ? 'line-through text-white/30' : 'text-white/90'}`}>
                  {idx + 1}. {sub.text.toUpperCase()}
                </p>
                <span className="inline-flex items-center gap-1 text-[9px] text-white/40 font-mono mt-1">
                  <Clock className="w-2.5 h-2.5" />
                  {sub.durationMinutes} MINS
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mental Roadblocks & Tips */}
      {task.roadblocks && task.roadblocks.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/20 p-4 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            AI CRISIS ROADBLOCKS
          </h4>
          <ul className="space-y-1.5">
            {task.roadblocks.map((block, idx) => (
              <li key={idx} className="text-[10px] font-mono text-white/85 flex items-start gap-1.5 leading-relaxed uppercase">
                <span className="text-amber-500 select-none mt-0.5">•</span>
                <span>{block}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Calendar Lock-In */}
      <div className="border-t border-white/10 pt-4 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[10px] text-white/40 font-mono uppercase tracking-widest">
          <span>Schedule Blockout</span>
          <span>Commitment over intentions</span>
        </div>
        {task.timeAllocated ? (
          <div className="bg-neon/10 text-neon border border-neon/20 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono">
              <CalendarRange className="w-4 h-4 text-neon" />
              <div className="text-[10px] uppercase tracking-wide">
                <span className="font-bold">LOCKED:</span> {task.timeAllocated.date} @ {task.timeAllocated.startTime} - {task.timeAllocated.endTime}
              </div>
            </div>
            <button
              id={`re-schedule-${task.id}`}
              onClick={() => onAllocateTime(task.id)}
              className="text-[9px] font-black uppercase text-white hover:text-neon underline"
            >
              RESCHEDULE
            </button>
          </div>
        ) : (
          <button
            id={`allocate-btn-${task.id}`}
            onClick={() => onAllocateTime(task.id)}
            className="w-full flex items-center justify-center gap-1.5 border border-white/10 hover:border-neon hover:bg-neon/5 text-white font-black py-3 px-4 text-xs transition-colors cursor-pointer uppercase tracking-widest"
          >
            <CalendarRange className="w-4 h-4 text-white/40" />
            Lock focus slot on Calendar
          </button>
        )}
      </div>

    </div>
  );
}
