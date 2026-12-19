import React from 'react';
import { Clock, MapPin, Users, Trash2 } from '@/icons/pageIcons';
import Badge from '../common/Badge';
export const EventCard = ({ event, onDelete, onClick }) => {
  if (!event) return null;
  return (
    <div
      onClick={onClick}
      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm hover:shadow-md transition-all duration-200 space-y-3.5 cursor-pointer group"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant={event.type === 'meeting' ? 'primary' : 'success'} size="sm">
              {event.type}
            </Badge>
          
          </div>
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-cyan-400 transition-colors">
            {event.title}
          </h4>
        </div>

        {onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(event.id);
            }}
            title="Delete Event"
            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{event.time} ({event.date})</span>
        </div>
        {event.location && (
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{event.location}</span>
          </div>
        )}
        {event.attendees && event.attendees.length > 0 && (
          <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="flex items-center gap-1 flex-wrap">
              {event.attendees.slice(0, 3).map((person, idx) => (
                <span
                  key={idx}
                  className="px-1.5 py-0.5 rounded-md text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                >
                  {person}
                </span>
              ))}
              {event.attendees.length > 3 && (
                <span className="text-[10px] text-slate-400">
                  +{event.attendees.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default EventCard;
