import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { Calendar, AlertTriangle, CheckCircle2, ShieldAlert, Sparkles, RefreshCw, BookmarkCheck } from 'lucide-react';

interface AISchedulerProps {
  tasks: Task[];
  onLockTimeBlock: (taskId: string, date: string, startTime: string, endTime: string) => void;
  onClearTimeBlock: (taskId: string) => void;
}

interface Conflict {
  taskId: string;
  taskTitle: string;
  type: string; // 'Overlap' | 'After Deadline' | 'Tight Margin' | 'Suboptimal'
  severity: 'critical' | 'warning';
  message: string;
}

interface Suggestion {
  taskId: string;
  taskTitle: string;
  suggestedDate: string; // YYYY-MM-DD
  suggestedStartTime: string; // HH:MM
  suggestedEndTime: string; // HH:MM
  reasoning: string;
}

export default function AISchedulerAudit({ tasks, onLockTimeBlock, onClearTimeBlock }: AISchedulerProps) {
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAudit = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/schedule-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks,
          currentLocalTime: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error('Schedule audit service failed.');
      }

      const data = await response.json();
      setConflicts(data.conflicts || []);
      setSuggestions(data.suggestions || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to analyze schedule. Verify network connectivity.');
    } finally {
      setIsLoading(false);
    }
  };

  // Run audit whenever tasks change state
  useEffect(() => {
    runAudit();
  }, [tasks]);

  const handleApplySuggestion = (sug: Suggestion) => {
    onLockTimeBlock(sug.taskId, sug.suggestedDate, sug.suggestedStartTime, sug.suggestedEndTime);
  };

  // Count scheduled and unscheduled tasks
  const scheduledCount = tasks.filter((t) => t.timeAllocated && t.status !== 'completed').length;
  const unscheduledCount = tasks.filter((t) => !t.timeAllocated && t.status !== 'completed').length;

  return (
    <div id="ai-schedule-audit-container" className="bg-dark-card border border-white/10 p-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/5 text-neon border border-white/10">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black font-display text-white uppercase tracking-widest">AI CALENDAR AUDIT & BLOCKED SUGGESTIONS</h2>
            <p className="text-[10px] text-white/40 uppercase tracking-wider">Identifies conflicts, checks timeline margins, and proposes lockable sessions.</p>
          </div>
        </div>

        <button
          id="btn-re-audit-schedule"
          onClick={runAudit}
          disabled={isLoading || tasks.length === 0}
          className="flex items-center justify-center gap-1.5 bg-neon hover:bg-white text-black disabled:opacity-40 transition-all font-black text-xs px-4 py-2 cursor-pointer uppercase tracking-wider"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Audit Schedule
        </button>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 p-4 text-xs font-mono text-rose-400 flex items-start gap-2 uppercase tracking-wide">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="relative flex items-center justify-center">
            <div className="absolute w-12 h-12 rounded-full border border-neon/30 animate-ping"></div>
            <div className="p-4 bg-white/5 text-neon border border-white/10 animate-pulse">
              <Sparkles className="w-6 h-6" />
            </div>
          </div>
          <div className="space-y-1 max-w-sm">
            <p className="text-xs font-black uppercase text-white tracking-widest">PULSE AI AUDITING TIMEBLOCKS</p>
            <p className="text-[10px] font-mono uppercase text-white/40 tracking-wider">Scanning weekly matrix for deadline hazards and slot overlaps...</p>
          </div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white/5 border border-white/5 p-8 text-center">
          <p className="text-[10px] font-mono uppercase text-white/40 tracking-widest">
            Weekly roster empty. Insert your target commitments above to audit scheduling paths.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Timeline Health Status Panel */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-black/30 border border-white/10 p-3.5">
              <span className="block text-[8px] font-mono uppercase text-white/40 tracking-widest">CALENDAR HEALTH</span>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-xs font-black">
                {conflicts.filter(c => c.severity === 'critical').length > 0 ? (
                  <>
                    <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>
                    <span className="text-rose-400 uppercase tracking-widest">CRITICAL ATTENTION REQUIRED</span>
                  </>
                ) : conflicts.length > 0 ? (
                  <>
                    <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
                    <span className="text-amber-400 uppercase tracking-widest">WARNINGS DETECTED</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 bg-neon rounded-full"></span>
                    <span className="text-neon uppercase tracking-widest">OPTIMAL & HARMONIOUS</span>
                  </>
                )}
              </div>
            </div>

            <div className="bg-black/30 border border-white/10 p-3.5">
              <span className="block text-[8px] font-mono uppercase text-white/40 tracking-widest">COMMITTED SLOTS</span>
              <div className="mt-1 font-mono text-lg font-black text-white">
                {scheduledCount} <span className="text-xs text-white/40 uppercase font-bold">Blocks Lock-in</span>
              </div>
            </div>

            <div className="bg-black/30 border border-white/10 p-3.5">
              <span className="block text-[8px] font-mono uppercase text-white/40 tracking-widest">UNSCHEDULED DRIFT</span>
              <div className="mt-1 font-mono text-lg font-black text-white">
                {unscheduledCount} <span className="text-xs text-white/40 uppercase font-bold">Unallocated Tasks</span>
              </div>
            </div>
          </div>

          {/* Conflict Section */}
          {conflicts.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-[10px] font-black uppercase text-rose-500 font-mono tracking-widest flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                SCHEDULING ANOMALIES ({conflicts.length})
              </h4>
              <div className="space-y-2">
                {conflicts.map((c, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 border text-xs flex gap-3 ${
                      c.severity === 'critical'
                        ? 'bg-rose-950/15 border-rose-500/30 text-rose-300'
                        : 'bg-amber-950/15 border-amber-500/30 text-amber-300'
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold uppercase tracking-wider text-[10px]">
                        [{c.type.toUpperCase()}] FOR: {c.taskTitle}
                      </p>
                      <p className="mt-1 opacity-80 leading-relaxed text-[11px] font-mono">
                        {c.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Suggestions Section */}
          <div className="space-y-3.5">
            <h4 className="text-[10px] font-black uppercase text-neon font-mono tracking-widest flex items-center gap-1.5">
              <BookmarkCheck className="w-4 h-4 text-neon" />
              PULSE RECOMMENDED FOCUS BLOCKS ({suggestions.length})
            </h4>

            {suggestions.length === 0 ? (
              <div className="bg-[#121212] border border-white/5 p-4 text-center">
                <p className="text-[10px] font-mono uppercase text-white/40 tracking-widest">
                  No proactive recommendations. All tasks scheduled efficiently!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {suggestions.map((sug, idx) => (
                  <div
                    key={idx}
                    className="bg-[#121212] border border-white/10 hover:border-white/20 p-4 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2">
                        <span className="text-[9px] font-mono font-black text-neon uppercase tracking-wider">
                          SUGGESTED SESSION
                        </span>
                        <span className="text-[9px] font-mono text-white/40">
                          {sug.suggestedDate} ({sug.suggestedStartTime} - {sug.suggestedEndTime})
                        </span>
                      </div>

                      <h5 className="text-xs font-black uppercase text-white tracking-wide">
                        {sug.taskTitle}
                      </h5>

                      <p className="text-[10.5px] leading-relaxed text-white/50 font-mono">
                        {sug.reasoning}
                      </p>
                    </div>

                    <div className="pt-2">
                      <button
                        id={`btn-apply-suggestion-${idx}`}
                        onClick={() => handleApplySuggestion(sug)}
                        className="w-full text-center font-mono font-black text-[9px] uppercase bg-white/5 hover:bg-neon hover:text-black text-white px-3.5 py-2 border border-white/10 hover:border-neon transition-all cursor-pointer tracking-widest"
                      >
                        LOCK IN FOCUS BLOCK
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
