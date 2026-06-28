import React, { useState, useEffect } from 'react';
import { Task, Shortcut } from '../types';
import { Play, Pause, RotateCcw, AlertTriangle, Copy, Check, Flame, ChevronRight, Sparkles, Zap, ShieldAlert, FileText, CheckCircle2 } from 'lucide-react';

interface TaskRescueProps {
  task: Task;
  onCloseRescue: () => void;
  onUpdateTaskRescueData: (taskId: string, shortcuts: Shortcut[], microSprints: { text: string; durationMinutes: number }[]) => void;
}

export default function TaskRescue({ task, onCloseRescue, onUpdateTaskRescueData }: TaskRescueProps) {
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isLoadingShortcuts, setIsLoadingShortcuts] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [currentSprintIndex, setCurrentSprintIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Load or fetch rescue shortcuts from server
  useEffect(() => {
    if (task.crisisShortcuts && task.crisisShortcuts.length > 0) return;

    const fetchRescueShortcuts = async () => {
      setIsLoadingShortcuts(true);
      setError(null);
      try {
        const response = await fetch('/api/rescue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: task.title,
            description: task.description,
            category: task.category,
            deadline: task.deadline,
            currentLocalTime: new Date().toISOString(),
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to generate rescue tools');
        }

        const data = await response.json();
        const formattedShortcuts: Shortcut[] = data.shortcuts.map((item: any, idx: number) => ({
          id: `shortcut-${idx}`,
          title: item.title,
          type: item.type,
          content: item.content,
        }));
        onUpdateTaskRescueData(task.id, formattedShortcuts, data.microSprints);
        
        // Set the timer to the first micro sprint duration if available
        if (data.microSprints && data.microSprints.length > 0) {
          setMinutes(data.microSprints[0].durationMinutes);
          setSeconds(0);
        }
      } catch (err: any) {
        console.error(err);
        setError('Could not establish a rescue connection. Using default sprint timer.');
      } finally {
        setIsLoadingShortcuts(false);
      }
    };

    fetchRescueShortcuts();
  }, [task.id]);

  // Timer Effect
  useEffect(() => {
    let interval: any = null;
    if (isActive) {
      interval = setInterval(() => {
        if (seconds === 0) {
          if (minutes === 0) {
            setIsActive(false);
            clearInterval(interval);
            // Alert on complete
            const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-500.wav');
            audio.play().catch(() => {});
          } else {
            setMinutes((m) => m - 1);
            setSeconds(59);
          }
        } else {
          setSeconds((s) => s - 1);
        }
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive, minutes, seconds]);

  const handleToggleTimer = () => {
    setIsActive(!isActive);
  };

  const handleResetTimer = () => {
    setIsActive(false);
    const defaultMin = task.crisisShortcuts && task.crisisShortcuts.length > 0 && task.actionPlan[currentSprintIndex] 
      ? task.actionPlan[currentSprintIndex].durationMinutes 
      : 25;
    setMinutes(defaultMin);
    setSeconds(0);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSelectSprint = (index: number, duration: number) => {
    setCurrentSprintIndex(index);
    setIsActive(false);
    setMinutes(duration);
    setSeconds(0);
  };

  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div id={`rescue-panel-${task.id}`} className="bg-[#0c0c0c] text-white border border-rose-500/20 p-6 shadow-xl space-y-6 relative overflow-hidden">
      
      {/* Visual Ambient Background Layer */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-rose-600/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full blur-3xl"></div>

      {/* Header Warning */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black font-display text-rose-500 uppercase tracking-widest">EMERGENCY RESCUE ACTIVE</h2>
            <p className="text-[9px] text-white/40 uppercase tracking-wider font-mono">Hyper-focus dashboard to beat anxiety and freeze</p>
          </div>
        </div>
        <button
          id="btn-close-rescue"
          onClick={onCloseRescue}
          className="text-[10px] font-black uppercase px-3.5 py-1.5 border border-white/10 hover:border-white text-white/60 hover:text-white transition-colors cursor-pointer"
        >
          Exit Rescue
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
        
        {/* Left Column: Focused Sprinter Timer & Sprint Checklist (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* SPRINT POMODORO CAROUSEL */}
          <div className="bg-black/40 border border-white/10 p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
            <span className="text-[8px] font-mono font-black tracking-widest text-white/30 uppercase">Current Sprint Focus Slot</span>
            <div className="text-5xl font-black font-mono text-white mt-2 tracking-widest select-none">
              {formattedTime}
            </div>
            
            <div className="flex items-center gap-2.5 mt-4">
              <button
                id="btn-timer-toggle"
                onClick={handleToggleTimer}
                className={`flex items-center gap-1.5 font-black text-xs px-4 py-2.5 transition-all cursor-pointer uppercase tracking-widest ${
                  isActive
                    ? 'bg-amber-500 hover:bg-white text-black'
                    : 'bg-rose-600 hover:bg-white hover:text-black text-white shadow-[0_0_10px_rgba(239,68,68,0.2)]'
                }`}
              >
                {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                {isActive ? 'Pause Sprint' : 'Initiate Sprint'}
              </button>
              
              <button
                id="btn-timer-reset"
                onClick={handleResetTimer}
                className="p-2.5 border border-white/10 hover:border-white text-white/40 hover:text-white transition-all cursor-pointer"
                title="Reset Sprint"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[9px] text-white/50 italic max-w-xs mt-4 uppercase font-mono tracking-wide leading-relaxed">
              "Pulse AI: Don't think about the whole project. Just keep moving for this session."
            </p>
          </div>

          {/* SPRINT PATH */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-white/70 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              PROGRESSIVE SPRINTS
            </h3>
            
            {isLoadingShortcuts ? (
              <div className="space-y-2">
                <div className="h-10 bg-white/5 animate-pulse border border-white/5"></div>
                <div className="h-10 bg-white/5 animate-pulse border border-white/5"></div>
              </div>
            ) : task.actionPlan && task.actionPlan.length > 0 ? (
              <div className="space-y-2">
                {task.actionPlan.slice(0, 3).map((plan, idx) => (
                  <button
                    key={idx}
                    id={`btn-select-sprint-${idx}`}
                    onClick={() => handleSelectSprint(idx, plan.durationMinutes)}
                    className={`w-full flex items-center justify-between p-3 border text-left transition-all cursor-pointer ${
                      currentSprintIndex === idx
                        ? 'bg-rose-500/20 border-rose-500/60 text-white'
                        : 'bg-white/5 border-white/10 text-white/60 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-bold font-mono border ${
                        currentSprintIndex === idx 
                          ? 'bg-rose-600 text-white border-rose-500' 
                          : 'bg-white/5 text-white/40 border-white/10'
                      }`}>
                        {idx + 1}
                      </span>
                      <span className="text-xs font-mono font-bold uppercase tracking-wider truncate max-w-[200px]">{plan.text}</span>
                    </div>
                    <span className="text-[9px] font-mono text-neon/80 bg-black/40 border border-white/5 px-1.5 py-0.5">
                      {plan.durationMinutes}M
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="bg-white/5 p-4 border border-white/10 text-center text-[10px] font-mono uppercase tracking-wider text-white/40">
                Default 25-minute Pomodoro focus.
              </div>
            )}
          </div>

        </div>

        {/* Right Column: AI Crisis Shortcuts (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-white/70 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-rose-500" />
            AI CRISIS SHORTCUTS
          </h3>

          {error && (
            <div className="bg-white/5 border border-white/10 p-3 text-xs text-white/60 flex items-start gap-2 uppercase tracking-wide font-mono">
              <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {isLoadingShortcuts ? (
            <div className="space-y-4">
              <div className="bg-[#121212] border border-white/10 p-4 space-y-2">
                <div className="w-1/2 h-4 bg-white/5 animate-pulse"></div>
                <div className="w-full h-12 bg-white/5 animate-pulse"></div>
              </div>
              <div className="bg-[#121212] border border-white/10 p-4 space-y-2">
                <div className="w-1/3 h-4 bg-white/5 animate-pulse"></div>
                <div className="w-full h-12 bg-white/5 animate-pulse"></div>
              </div>
            </div>
          ) : task.crisisShortcuts && task.crisisShortcuts.length > 0 ? (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {task.crisisShortcuts.map((shortcut) => (
                <div key={shortcut.id} id={`shortcut-card-${shortcut.id}`} className="bg-[#121212] border border-white/10 hover:border-white/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-rose-400 uppercase tracking-widest">
                      <FileText className="w-3.5 h-3.5 text-rose-500" />
                      {shortcut.title}
                    </span>
                    <button
                      id={`btn-copy-${shortcut.id}`}
                      onClick={() => handleCopy(shortcut.id, shortcut.content)}
                      className="p-1.5 bg-black/40 border border-white/10 hover:border-white text-white/40 hover:text-white transition-all cursor-pointer"
                      title="Copy content"
                    >
                      {copiedId === shortcut.id ? (
                        <Check className="w-3.5 h-3.5 text-neon" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <pre className="text-[10px] text-white/75 font-mono bg-black/60 p-2.5 border border-white/10 max-h-[140px] overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {shortcut.content}
                  </pre>
                  {copiedId === shortcut.id && (
                    <p className="text-[9px] text-neon font-bold font-mono text-right uppercase tracking-wider">Copied to clipboard!</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white/5 p-8 border border-white/10 text-center text-[10px] font-mono uppercase tracking-wider text-white/40">
              No specific shortcuts required. Focus on checking off subtasks!
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
