import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ContributionCalendarProps {
  activityMap: Record<string, number>;
  streak: number;
}

export const ContributionCalendar: React.FC<ContributionCalendarProps> = ({ activityMap, streak }) => {
  // Generate data for the last 15 weeks (105 days)
  const heatmapData = [];
  const today = new Date();
  
  for (let i = 105; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    heatmapData.push({
      date: d,
      count: activityMap[dateStr] || 0
    });
  }

  // Group into weeks
  const weeks: { date: Date, count: number }[][] = [];
  
  for (let i = 0; i < heatmapData.length; i += 7) {
    weeks.push(heatmapData.slice(i, i + 7));
  }

  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-8 shadow-sm mt-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold">Contribution Activity</h3>
          <p className="text-xs text-gray-500 mt-1">{streak} days active streak</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span>Less</span>
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4].map(level => (
              <div 
                key={level} 
                className={cn(
                  "w-3 h-3 rounded-sm",
                  level === 0 ? "bg-gray-100" :
                  level === 1 ? "bg-green-200" :
                  level === 2 ? "bg-green-400" :
                  level === 3 ? "bg-green-500" :
                  "bg-green-600"
                )}
              />
            ))}
          </div>
          <span>More</span>
        </div>
      </div>
      
      <div className="flex gap-2 overflow-x-auto pb-2">
        <div className="flex flex-col gap-2 pt-6 pr-2 text-xs text-gray-400 h-full justify-between shrink-0">
          <span>Mon</span>
          <span>Wed</span>
          <span>Fri</span>
        </div>
        
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="flex flex-col gap-1.5 shrink-0">
            {/* Show month label on first week of month approx */}
            <div className="h-4 text-[10px] text-gray-400 font-medium">
              {week[0].date.getDate() <= 7 ? week[0].date.toLocaleString('default', { month: 'short' }) : ''}
            </div>
            {week.map((day, dIdx) => {
              const level = day.count === 0 ? 0 :
                            day.count === 1 ? 1 :
                            day.count === 2 ? 2 :
                            day.count === 3 ? 3 : 4;
              
              return (
                <div 
                  key={dIdx}
                  className={cn(
                    "w-3.5 h-3.5 rounded-sm transition-all hover:ring-2 hover:ring-gray-300 hover:ring-offset-1 cursor-pointer",
                    level === 0 ? "bg-gray-100" :
                    level === 1 ? "bg-green-200/80" :
                    level === 2 ? "bg-green-400/80" :
                    level === 3 ? "bg-green-500" :
                    "bg-green-600"
                  )}
                  title={`${day.count} contributions on ${day.date.toDateString()}`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
