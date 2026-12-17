import React from 'react';
import { Calendar, Clock, Sparkles } from 'lucide-react';
import { TimeWindow, ParkingSlot, Reservation } from '../types/parking';
import { calculateDurationHours, getHourlyOccupancyTimeline } from '../utils/collisionEngine';

interface TimeWindowSelectorProps {
  window: TimeWindow;
  onChangeWindow: (newWindow: TimeWindow) => void;
  slots: ParkingSlot[];
  reservations: Reservation[];
}

export const TimeWindowSelector: React.FC<TimeWindowSelectorProps> = ({
  window,
  onChangeWindow,
  slots,
  reservations,
}) => {
  const duration = calculateDurationHours(window.startTime, window.endTime);
  const isValidTime = duration > 0;

  // Quick preset handlers
  const handleQuickDuration = (hours: number) => {
    const [sh, sm] = window.startTime.split(':').map(Number);
    let eh = sh + hours;
    let em = sm;
    if (eh >= 24) {
      eh = 23;
      em = 59;
    }
    const endStr = `${eh.toString().padStart(2, '0')}:${em.toString().padStart(2, '0')}`;
    onChangeWindow({
      ...window,
      endTime: endStr,
    });
  };

  const handleApplyPreset = (start: string, end: string) => {
    onChangeWindow({
      ...window,
      startTime: start,
      endTime: end,
    });
  };

  // Hourly occupancy stats for the 24-hr mini scrub bar
  const hourlyData = getHourlyOccupancyTimeline(slots, window.date, reservations);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
      {/* Upper row: Inputs & Duration summary */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        {/* Date picker */}
        <div className="md:col-span-3">
          <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            <span>Reservation Date</span>
          </label>
          <input
            type="date"
            value={window.date}
            onChange={(e) => onChangeWindow({ ...window, date: e.target.value })}
            className="w-full bg-slate-800/90 border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono-numbers"
          />
        </div>

        {/* Start time */}
        <div className="md:col-span-3">
          <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mb-1.5">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Start Time</span>
          </label>
          <input
            type="time"
            value={window.startTime}
            onChange={(e) => onChangeWindow({ ...window, startTime: e.target.value })}
            className="w-full bg-slate-800/90 border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono-numbers"
          />
        </div>

        {/* End time */}
        <div className="md:col-span-3">
          <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mb-1.5">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>End Time</span>
          </label>
          <input
            type="time"
            value={window.endTime}
            onChange={(e) => onChangeWindow({ ...window, endTime: e.target.value })}
            className={`w-full bg-slate-800/90 border rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 font-mono-numbers ${
              !isValidTime
                ? 'border-rose-500 focus:ring-rose-500'
                : 'border-slate-700/80 focus:ring-indigo-500'
            }`}
          />
        </div>

        {/* Duration indicator */}
        <div className="md:col-span-3 flex flex-col justify-end">
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl px-3.5 py-2 flex items-center justify-between">
            <span className="text-xs text-slate-400">Duration</span>
            {isValidTime ? (
              <span className="text-sm font-bold text-indigo-300 font-mono-numbers">
                {duration} {duration === 1 ? 'hour' : 'hours'}
              </span>
            ) : (
              <span className="text-xs font-medium text-rose-400">Invalid window</span>
            )}
          </div>
        </div>
      </div>

      {/* Preset Pills row (functional filter controls) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/70 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-slate-500 mr-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-indigo-400" /> Presets:
          </span>
          <button
            onClick={() => handleApplyPreset('09:00', '12:00')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          >
            Morning (9am-12pm)
          </button>
          <button
            onClick={() => handleApplyPreset('13:00', '17:00')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          >
            Afternoon (1pm-5pm)
          </button>
          <button
            onClick={() => handleApplyPreset('18:00', '22:00')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          >
            Evening (6pm-10pm)
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 mr-1">Extend:</span>
          <button
            onClick={() => handleQuickDuration(1)}
            className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-800/50 hover:bg-indigo-900/60 text-indigo-300 font-medium transition"
          >
            +1 hr
          </button>
          <button
            onClick={() => handleQuickDuration(2)}
            className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-800/50 hover:bg-indigo-900/60 text-indigo-300 font-medium transition"
          >
            +2 hrs
          </button>
          <button
            onClick={() => handleQuickDuration(4)}
            className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-800/50 hover:bg-indigo-900/60 text-indigo-300 font-medium transition"
          >
            +4 hrs
          </button>
        </div>
      </div>

      {/* Hourly Occupancy Timeline Visualization */}
      <div className="pt-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
          <span>Day Occupancy Trend (6:00 AM – 11:00 PM)</span>
          <span className="text-slate-500">Click any hour to shift window</span>
        </div>
        <div className="grid grid-cols-9 sm:grid-cols-18 gap-1 p-2 bg-slate-950/50 rounded-xl border border-slate-800/80">
          {hourlyData.map((item) => {
            const startH = parseInt(window.startTime.split(':')[0], 10);
            const endH = parseInt(window.endTime.split(':')[0], 10);
            const isInsideSelectedWindow = item.hour >= startH && item.hour < endH;

            // Height based on percentage occupied
            const barHeight = Math.max(12, Math.round((item.pct / 100) * 36));

            return (
              <button
                key={item.hour}
                title={`${item.label}: ${item.occupiedSlots} of ${item.totalSlots} slots occupied (${item.pct}%)`}
                onClick={() => {
                  const newStart = `${item.hour.toString().padStart(2, '0')}:00`;
                  const newEnd = `${Math.min(23, item.hour + 2).toString().padStart(2, '0')}:00`;
                  onChangeWindow({ ...window, startTime: newStart, endTime: newEnd });
                }}
                className={`group flex flex-col items-center justify-end rounded p-1 transition relative ${
                  isInsideSelectedWindow
                    ? 'bg-indigo-600/20 border border-indigo-500/50 ring-1 ring-indigo-500/30'
                    : 'hover:bg-slate-800'
                }`}
              >
                <div
                  className={`w-full rounded-sm transition-all ${
                    item.pct >= 70
                      ? 'bg-rose-500/80'
                      : item.pct >= 30
                      ? 'bg-amber-500/80'
                      : 'bg-emerald-500/80'
                  }`}
                  style={{ height: `${barHeight}px` }}
                />
                <span className="text-[10px] text-slate-400 group-hover:text-white mt-1 font-mono-numbers">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
