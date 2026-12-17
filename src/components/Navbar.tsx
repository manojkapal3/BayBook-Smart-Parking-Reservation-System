import React from 'react';
import { Car } from 'lucide-react';

interface NavbarProps {
  currentTab: 'grid' | 'demo' | 'history' | 'admin' | 'api';
  onSelectTab: (tab: 'grid' | 'demo' | 'history' | 'admin' | 'api') => void;
  onQuickBookClick: () => void;
  bookingCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onQuickBookClick,
  bookingCount,
}) => {
  return (
    <header className="border-b border-slate-800/80 bg-slate-900/95 backdrop-blur-md px-6 py-3.5 sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          onClick={() => onSelectTab('grid')}
          className="flex items-center gap-2.5 text-left text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
            <Car className="w-4 h-4" />
          </div>
          <span className="tracking-tight">ParkPulse</span>
        </button>

        {/* Zone 2: 4-5 single-line clean nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            onClick={() => onSelectTab('grid')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative ${
              currentTab === 'grid'
                ? 'text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Parking Lot
            {currentTab === 'grid' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => onSelectTab('demo')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative ${
              currentTab === 'demo'
                ? 'text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Live Overlap Demo
            {currentTab === 'demo' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => onSelectTab('history')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative flex items-center gap-1.5 ${
              currentTab === 'history'
                ? 'text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>My Bookings</span>
            {bookingCount > 0 && (
              <span className="px-1.5 py-0.2 text-[11px] font-mono-numbers rounded bg-slate-800 text-slate-300 border border-slate-700">
                {bookingCount}
              </span>
            )}
            {currentTab === 'history' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => onSelectTab('admin')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative ${
              currentTab === 'admin'
                ? 'text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Admin Controls
            {currentTab === 'admin' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => onSelectTab('api')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative ${
              currentTab === 'api'
                ? 'text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Spring Boot & REST
            {currentTab === 'api' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full" />
            )}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Mobile menu fallback for narrow screens */}
          <div className="flex md:hidden items-center bg-slate-800/80 rounded-lg p-1 border border-slate-700 text-xs">
            <button
              onClick={() => onSelectTab('grid')}
              className={`px-2 py-1 rounded ${currentTab === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              Lot
            </button>
            <button
              onClick={() => onSelectTab('demo')}
              className={`px-2 py-1 rounded ${currentTab === 'demo' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              Demo
            </button>
            <button
              onClick={() => onSelectTab('history')}
              className={`px-2 py-1 rounded ${currentTab === 'history' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              Bookings
            </button>
            <button
              onClick={() => onSelectTab('admin')}
              className={`px-2 py-1 rounded ${currentTab === 'admin' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              Admin
            </button>
          </div>

          <button
            onClick={onQuickBookClick}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            + Reserve Slot
          </button>
        </div>
      </div>
    </header>
  );
};
