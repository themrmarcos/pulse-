import React, { useState } from 'react';
import { Task } from '../types';
import { CalendarRange, CalendarDays, Lock, X, Clock, HelpCircle, AlertCircle, Plus, CheckCircle2 } from 'lucide-react';

interface SchedulerProps {
  tasks: Task[];
  onLockTimeBlock: (taskId: string, date: string, startTime: string, endTime: string) => void;
  onClearTimeBlock: (taskId: string) => void;
}

export default function Scheduler({ tasks, onLockTimeBlock, onClearTimeBlock }: SchedulerProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [showForm, setShowForm] = useState(false);

  // Generate 7 days starting from today (2026-06-28)
  const baseDate = new Date('2026-06-28T04:03:00');
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    return {
      isoString: d.toISOString().split('T')[0], // YYYY-MM-DD
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }), // e.g. Sun
      dayNum: d.getDate(), // e.g. 28
      monthName: d.toLocaleDateString('en-US', { month: 'short' }), // e.g. Jun
    };
  });

  const slots = [
    { id: 'morning', label: 'Morning', timeRange: '09:00 - 12:00', defaultStart: '09:00', defaultEnd: '11:00' },
    { id: 'afternoon', label: 'Afternoon', timeRange: '13:00 - 17:00', defaultStart: '14:00', defaultEnd: '16:00' },
    { id: 'evening', label: 'Evening', timeRange: '18:00 - 21:00', defaultStart: '19:00', defaultEnd: '21:00' },
  ] as const;

  const handleSlotClick = (dateStr: string, slotId: 'morning' | 'afternoon' | 'evening') => {
    setSelectedDate(dateStr);
    setSelectedSlot(slotId);
    const slotObj = slots.find((s) => s.id === slotId);
    if (slotObj) {
      setStartTime(slotObj.defaultStart);
      setEndTime(slotObj.defaultEnd);
    }
    setShowForm(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskId || !selectedDate || !startTime || !endTime) return;
    onLockTimeBlock(selectedTaskId, selectedDate, startTime, endTime);
    setSelectedTaskId('');
    setShowForm(false);
  };

  const getTaskInSlot = (dateStr: string, slotId: 'morning' | 'afternoon' | 'evening') => {
    return tasks.find((t) => {
      if (!t.timeAllocated) return false;
      if (t.timeAllocated.date !== dateStr) return false;
      
      const hour = parseInt(t.timeAllocated.startTime.split(':')[0], 10);
      if (slotId === 'morning' && hour >= 6 && hour < 12) return true;
      if (slotId === 'afternoon' && hour >= 12 && hour < 18) return true;
      if (slotId === 'evening' && hour >= 18 && hour < 24) return true;
      return false;
    });
  };

  // List of unscheduled pending tasks
  const unscheduledTasks = tasks.filter((t) => !t.timeAllocated && t.status !== 'completed');

  return (
    <div id="scheduler-calendar-container" className="bg-dark-card border border-white/10 p-6 space-y-6">
      
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/5 text-neon border border-white/10">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black font-display text-white uppercase tracking-widest">SMART CALENDAR BLOCKER</h2>
            <p className="text-[10px] text-white/40 uppercase tracking-wider">Commit to execution. Block off focus slots on your weekly timeline.</p>
          </div>
        </div>
        
        <button
          id="btn-show-schedule-drawer"
          onClick={() => {
            setSelectedDate(days[0].isoString);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 bg-white/5 hover:bg-neon hover:text-black text-white border border-white/10 font-black text-xs px-3.5 py-2 transition-all cursor-pointer uppercase tracking-wider"
        >
          <Plus className="w-3.5 h-3.5" />
          Schedule Slot
        </button>
      </div>

      {/* Grid Weekly View */}
      <div className="overflow-x-auto">
        <div className="min-w-[650px] grid grid-cols-8 gap-3 pb-1">
          
          {/* Hour Slot Column labels */}
          <div className="flex flex-col justify-end pb-2 space-y-12 pr-2 text-right">
            {slots.map((s) => (
              <div key={s.id} className="text-[10px] font-black text-white/40 uppercase tracking-widest leading-none">
                {s.label}
                <span className="block text-[8px] font-mono font-bold text-neon/60 mt-1">{s.timeRange.split(' - ')[0]}</span>
              </div>
            ))}
          </div>

          {/* 7 Columns for Days */}
          {days.map((day) => (
            <div key={day.isoString} className="space-y-3">
              {/* Day Header */}
              <div className="text-center p-2.5 bg-white/5 border border-white/10">
                <span className="block text-[9px] font-mono font-black text-white/30 tracking-widest uppercase">{day.dayName}</span>
                <span className="block text-lg font-black text-white font-display leading-none mt-1">{day.dayNum}</span>
                <span className="block text-[8px] text-neon/60 font-mono mt-1 uppercase tracking-wider">{day.monthName}</span>
              </div>

              {/* Slots */}
              {slots.map((slot) => {
                const scheduledTask = getTaskInSlot(day.isoString, slot.id);
                return (
                  <div key={slot.id} className="h-20 relative">
                    {scheduledTask ? (
                      <div
                        id={`locked-slot-${scheduledTask.id}`}
                        className={`absolute inset-0 p-2.5 border text-left flex flex-col justify-between overflow-hidden group transition-all ${
                          scheduledTask.priority === 'high'
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                            : 'bg-white/5 border-white/15 text-white/90'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-mono font-black uppercase tracking-widest text-neon flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5 shrink-0 text-neon" />
                              {scheduledTask.timeAllocated?.startTime}
                            </span>
                            <button
                              id={`btn-clear-slot-${scheduledTask.id}`}
                              onClick={() => onClearTimeBlock(scheduledTask.id)}
                              className="opacity-0 group-hover:opacity-100 p-0.5 bg-white/10 hover:bg-white text-white hover:text-black transition-all"
                              title="Remove block"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                          <h4 className="text-[10px] font-bold uppercase tracking-wider truncate mt-1 leading-tight">
                            {scheduledTask.title}
                          </h4>
                        </div>
                        
                        <div className="flex items-center justify-between text-[8px] font-mono text-white/40">
                          <span>{scheduledTask.category}</span>
                          <span className="bg-white/5 px-1 rounded-none border border-white/5">E:{scheduledTask.effortScore}</span>
                        </div>
                      </div>
                    ) : (
                      <button
                        id={`empty-slot-${day.isoString}-${slot.id}`}
                        onClick={() => handleSlotClick(day.isoString, slot.id)}
                        className="w-full h-full border border-dashed border-white/10 hover:border-neon hover:bg-neon/5 flex items-center justify-center group transition-colors cursor-pointer text-white/20 hover:text-neon"
                        title="Book focus slot"
                      >
                        <Plus className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

        </div>
      </div>

      {/* Inline schedule allocation form */}
      {showForm && (
        <div className="bg-[#181818] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-xs font-black font-display uppercase tracking-widest text-white flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-neon" />
              LOCK FOCUS SLOT: {selectedDate} ({selectedSlot})
            </h3>
            <button
              id="btn-close-schedule"
              onClick={() => setShowForm(false)}
              className="text-white/40 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-[9px] font-mono font-bold text-white/40 uppercase tracking-widest mb-2">Select Task to Execute</label>
              <select
                id="select-task-for-slot"
                required
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-none border border-white/10 focus:outline-none focus:ring-1 focus:ring-neon focus:border-neon bg-black/40 text-white font-mono"
              >
                <option value="" className="bg-[#181818]">-- Choose unscheduled task --</option>
                {unscheduledTasks.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[#181818]">
                    {t.title.toUpperCase()} ({t.priority.toUpperCase()} PRIORITY, E:{t.effortScore})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-mono font-bold text-white/40 uppercase tracking-widest mb-2">Start Time</label>
              <div className="relative">
                <input
                  id="input-slot-start"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full pl-7 pr-2 py-2.5 text-xs rounded-none border border-white/10 bg-black/40 text-white font-mono focus:outline-none focus:ring-1 focus:ring-neon focus:border-neon"
                />
                <Clock className="w-3.5 h-3.5 text-white/30 absolute left-2 top-3" />
              </div>
            </div>

            <button
              id="btn-submit-slot"
              type="submit"
              disabled={!selectedTaskId}
              className="w-full bg-neon hover:bg-white text-black font-black py-2.5 px-3 text-xs transition-colors cursor-pointer uppercase tracking-wider"
            >
              Lock in Focus Block
            </button>
          </form>

          {unscheduledTasks.length === 0 && (
            <p className="text-[10px] text-white/40 italic uppercase tracking-wider font-mono">
              All active tasks are already scheduled on the calendar or completed. Good job!
            </p>
          )}
        </div>
      )}

    </div>
  );
}
