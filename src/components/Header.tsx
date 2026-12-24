'use client';

import { useEffect, useState } from 'react';
import { logoutUser } from '@/app/actions/auth';
import {
  Store,
  LogOut,
  CalendarDays,
  Clock3,
  UserRound,
} from 'lucide-react';

export default function Header({
  currentUser,
}: {
  currentUser?: any;
}) {
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Live date and time
  useEffect(() => {
    setCurrentTime(new Date());

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Format user role
  const formattedRole = (currentUser?.role || 'USER')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char: string) => char.toUpperCase());

  // User initials
  const initials = currentUser?.name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word: string) => word.charAt(0))
    .join('')
    .toUpperCase();

  // Pakistan date
  const formattedDate = currentTime?.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  });

  // Pakistan time
  const formattedTime = currentTime?.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  });

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logoutUser();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200">

      <div className="flex items-center justify-between h-[72px] px-4 sm:px-6 lg:px-8 gap-3">

        {/* Left Section */}
        <div className="flex items-center gap-3 min-w-0">

          <div className="w-10 h-10 shrink-0 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <Store
              className="w-5 h-5 text-indigo-600"
              strokeWidth={1.8}
            />
          </div>

          <div className="min-w-0">
            <h1 className="text-[15px] font-bold text-slate-900 tracking-tight truncate">
              POS Store
            </h1>

            <p className="hidden sm:block text-xs text-slate-500 mt-0.5">
              Store Management System
            </p>
          </div>

        </div>

        {/* Right Section */}
        <div className="flex items-center gap-3 sm:gap-5 lg:gap-6">

          {/* Date & Time */}
          <div className="hidden lg:flex items-center gap-5">

            <div className="flex items-center gap-2">
              <CalendarDays
                className="w-4 h-4 text-slate-400"
                strokeWidth={1.8}
              />

              <span className="text-[13px] font-medium text-slate-600 whitespace-nowrap">
                {formattedDate || 'Loading...'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Clock3
                className="w-4 h-4 text-slate-400"
                strokeWidth={1.8}
              />

              <span className="text-[13px] font-semibold text-slate-700 tabular-nums min-w-[86px] whitespace-nowrap">
                {formattedTime || '--:--:--'}
              </span>
            </div>

          </div>

          {/* Divider */}
          <div className="hidden lg:block w-px h-8 bg-slate-200" />

          {/* User Profile */}
          <div className="flex items-center gap-3">

            <div className="w-10 h-10 shrink-0 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-semibold">
              {initials || (
                <UserRound className="w-5 h-5" />
              )}
            </div>

            <div className="hidden sm:block leading-tight">

              <p className="text-[13px] font-semibold text-slate-900 max-w-[150px] truncate">
                {currentUser?.name || 'User'}
              </p>

              <p className="text-[11px] font-medium text-slate-500 mt-1">
                {formattedRole}
              </p>

            </div>

          </div>

          {/* Divider */}
          <div className="hidden sm:block w-px h-8 bg-slate-200" />

          {/* Logout */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="
              group
              inline-flex items-center justify-center gap-2
              h-10 px-3 sm:px-4
              rounded-xl
              border border-slate-200
              bg-white
              text-slate-600
              text-[13px] font-medium
              hover:bg-rose-50
              hover:text-rose-600
              hover:border-rose-200
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-rose-200
              disabled:opacity-50
              disabled:cursor-not-allowed
              transition-colors duration-200
              cursor-pointer
            "
          >
            <LogOut
              className="w-4 h-4"
              strokeWidth={1.8}
            />

            <span className="hidden md:inline">
              {isLoggingOut ? 'Signing out...' : 'Logout'}
            </span>
          </button>

        </div>

      </div>

    </header>
  );
}