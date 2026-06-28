import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { Sparkles, ArrowDownAZ, ArrowUpDown, ChevronRight, HelpCircle, AlertCircle, RefreshCw, Layers } from 'lucide-react';

interface AIPrioritizerProps {
  tasks: Task[];
  onSelectTask: (taskId: string) => void;
  selectedTaskId: string | null;
}

interface PrioritizedTask {
  taskId: string;
  title: string;
  rank: number;
  rationale: string;
}

export default function AIPrioritizer({ tasks, onSelectTask, selectedTaskId }: AIPrioritizerProps) {
  const [prioritizedTasks, setPrioritizedTasks] = useState<PrioritizedTask[]>([]);
  const [overallStrategy, setOverallStrategy] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPrioritization = async () => {
    if (tasks.length === 0) {
      setPrioritizedTasks([]);
      setOverallStrategy('No tasks available. Add some tasks above to begin.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/prioritize-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks,
          currentLocalTime: new Date().toISOString()
        })
      });

      if (!response.ok) {
        throw new Error('Prioritization service failed to evaluate.');
      }

      const data = await response.json();
      setPrioritizedTasks(data.prioritizedTasks || []);
      setOverallStrategy(data.overallStrategy || '');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to prioritize tasks. Please check your network or API key.');
    } finally {
      setIsLoading(false);
    }
  };

  // Re-fetch on mounts, or when the tasks count/status changes significantly
  useEffect(() => {
    fetchPrioritization();
  }, [tasks.length]);

  const activePendingTasks = tasks.filter(t => t.status !== 'completed');

  return (
    <div id="ai-prioritizer-container" className="bg-dark-card border border-white/10 p-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/5 text-neon border border-white/10">
            <ArrowUpDown className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black font-display text-white uppercase tracking-widest">AI-DRIVEN PRIORITIZER</h2>
            <p className="text-[10px] text-white/40 uppercase tracking-wider">Algorithmic sorting comparing deadlines, weight, & effort to present clear rationales.</p>
          </div>
        </div>

        <button
          id="btn-re-prioritize"
          onClick={fetchPrioritization}
          disabled={isLoading || tasks.length === 0}
          className="flex items-center justify-center gap-1.5 bg-neon hover:bg-white text-black disabled:opacity-40 transition-all font-black text-xs px-4 py-2 cursor-pointer uppercase tracking-wider"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Run Prioritizer
        </button>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 p-4 text-xs font-mono text-rose-400 flex items-start gap-2 uppercase tracking-wide">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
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
            <p className="text-xs font-black uppercase text-white tracking-widest">PULSE AI ANALYZING TRADEOFFS</p>
            <p className="text-[10px] font-mono uppercase text-white/40 tracking-wider">Evaluating deadline margins, effort estimates, and friction scores...</p>
          </div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white/5 border border-white/5 p-8 text-center">
          <p className="text-[10px] font-mono uppercase text-white/40 tracking-widest">
            No active tasks to prioritize. Insert a new task to engage the priority engine.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Tactical Overall Strategy */}
          {overallStrategy && (
            <div className="bg-neon/5 border border-neon/20 p-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 text-[8px] font-mono font-bold bg-neon text-black px-1.5 py-0.5 uppercase tracking-widest">
                AI EXECUTIVE SUMMARY
              </div>
              <p className="text-xs leading-relaxed text-[#F5F5F5] font-sans pr-16">
                {overallStrategy}
              </p>
            </div>
          )}

          {/* List of Prioritized Tasks */}
          <div className="space-y-3">
            {prioritizedTasks.map((pt, index) => {
              // Match up with full task info if available
              const fullTask = tasks.find(t => t.id === pt.taskId);
              const isSelected = selectedTaskId === pt.taskId;
              const isCompleted = fullTask?.status === 'completed';

              return (
                <div
                  key={pt.taskId || index}
                  id={`prioritized-item-${pt.taskId}`}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 border transition-all ${
                    isSelected
                      ? 'bg-neon/10 border-neon'
                      : 'bg-black/20 border-white/10 hover:border-white/20'
                  } ${isCompleted ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-start gap-4 flex-1">
                    {/* Rank Visual block */}
                    <div className="font-mono text-xs font-black text-neon bg-white/5 px-2.5 py-1 border border-white/10">
                      RANK #{String(pt.rank).padStart(2, '0')}
                    </div>

                    <div className="space-y-1.5 flex-1 pr-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-xs font-black text-white uppercase tracking-wider">
                          {pt.title}
                        </h4>
                        
                        {/* Task badges */}
                        {fullTask && (
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[8px] font-mono font-bold uppercase px-1.5 border ${
                              fullTask.priority === 'high' 
                                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' 
                                : fullTask.priority === 'medium'
                                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                : 'bg-white/5 text-white/40 border-white/10'
                            }`}>
                              {fullTask.priority}
                            </span>
                            {fullTask.timeAllocated && (
                              <span className="text-[8px] font-mono bg-neon/15 text-neon border border-neon/20 px-1.5 uppercase">
                                Scheduled
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Rationale explanation text */}
                      <p className="text-[11px] text-white/60 leading-relaxed">
                        {pt.rationale}
                      </p>
                    </div>
                  </div>

                  {/* Actions Block */}
                  <div className="mt-3 sm:mt-0 flex items-center gap-2 shrink-0">
                    <button
                      id={`btn-prioritizer-focus-${pt.taskId}`}
                      onClick={() => onSelectTask(pt.taskId)}
                      disabled={isCompleted}
                      className={`font-mono font-black text-[9px] uppercase px-3 py-1.5 border tracking-widest transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-neon text-black border-neon'
                          : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white'
                      } disabled:opacity-30 disabled:cursor-not-allowed`}
                    >
                      {isSelected ? 'ACTIVE FOCUS' : 'SELECT TASK'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
