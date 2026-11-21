import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Loader2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Clock,
  Calendar as CalendarIcon,
} from 'lucide-react';

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../ui/tooltip';
import { Button } from '../ui/button';

/* ================= UTILITIES (UNCHANGED) ================= */
const getDaysInMonth = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const days = [];
  const lastDay = new Date(year, month + 1, 0);
  for (let day = 1; day <= lastDay.getDate(); day++) {
    days.push(new Date(year, month, day));
  }
  return days;
};

const isCurrentDay = (day) => {
  const today = new Date();
  return (
    day.getDate() === today.getDate() &&
    day.getMonth() === today.getMonth() &&
    day.getFullYear() === today.getFullYear()
  );
};

const getEventsForDay = (day, events) =>
  events.filter((event) => {
    const eventDate = new Date(event.startTime);
    return (
      eventDate.getDate() === day.getDate() &&
      eventDate.getMonth() === day.getMonth() &&
      eventDate.getFullYear() === day.getFullYear()
    );
  });

const formatMonthYear = (date) =>
  date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

const formatTimeRange = (start, end) =>
  `${start.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })} - ${end.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

const formatDuration = (start, end) => {
  const diff = end - start;
  const h = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

/* ================= HEADER ================= */
const CalendarHeader = ({ currentMonth, prevMonth, nextMonth }) => (
  <div className="flex items-center justify-between mb-6">
    <h2 className="text-2xl font-bold text-stone-700">
      {formatMonthYear(currentMonth)}
    </h2>
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="icon"
        onClick={prevMonth}
        className="border-stone-200 bg-beige-50/60 hover:bg-beige-50"
      >
        <ChevronLeft className="h-5 w-5 text-stone-700" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        onClick={nextMonth}
        className="border-stone-200 bg-beige-50/60 hover:bg-beige-50"
      >
        <ChevronRight className="h-5 w-5 text-stone-700" />
      </Button>
    </div>
  </div>
);

/* ================= EVENT ITEM ================= */
const EventItem = ({ event }) => {
  const colors = {
    leetcode: '#FFA116',
    codeforces: '#047857',
    codechef: '#5B4638',
    atcoder: '#222222',
    hackerrank: '#00EA64',
    geeksforgeeks: '#2F8D46',
    gfg: '#2F8D46',
  };

  const addToCalendar = () => {
    const start = event.startTime.toISOString().replace(/-|:|\.\d+/g, '');
    const end = event.endTime.toISOString().replace(/-|:|\.\d+/g, '');
    window.open(
      `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
        event.title
      )}&dates=${start}/${end}`,
      '_blank'
    );
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className="p-2 rounded-md bg-beige-50/70 border-l-4 cursor-pointer hover:bg-beige-50 transition truncate"
            style={{ borderLeftColor: colors[event.platform] || '#047857' }}
          >
            <h4 className="text-xs font-medium text-stone-700 truncate">
              {event.title}
            </h4>
            <div className="flex items-center text-xs text-stone-700 mt-0.5">
              <Clock className="h-3 w-3 mr-1" />
              {formatTimeRange(
                new Date(event.startTime),
                new Date(event.endTime)
              )}
            </div>
          </div>
        </TooltipTrigger>

        <TooltipContent className="w-64 p-4 bg-beige-50 border border-stone-200 rounded-xl">
          <h3 className="font-semibold text-stone-700 mb-1">{event.title}</h3>
          <p className="text-xs text-stone-700 mb-2">
            Duration: {formatDuration(new Date(event.startTime), new Date(event.endTime))}
          </p>
          <div className="flex justify-between">
            <button
              onClick={addToCalendar}
              className="text-xs text-emerald-700 hover:underline flex items-center"
            >
              <CalendarIcon className="h-3 w-3 mr-1" />
              Add to Calendar
            </button>
            <a
              href={event.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-emerald-700 hover:underline flex items-center"
            >
              Visit <ExternalLink className="h-3 w-3 ml-1" />
            </a>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

/* ================= MAIN ================= */
export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  useEffect(() => {
    const loadEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        const res = await axios.get(
          `https://node.codolio.com/api/contest-calendar/v1/all/get-contests?startDate=${start.toISOString().split('T')[0]}&endDate=${end.toISOString().split('T')[0]}`,
          // The app sets a global JWT Authorization header; never send it to a third party.
          { headers: { Authorization: null } }
        );

        const contests = res?.data?.data;
        if (!Array.isArray(contests)) throw new Error('Unexpected response');

        setEvents(
          contests
            .filter((c) => c && c.contestStartDate && c.contestEndDate)
            .map((c) => ({
              id: c._id || c.contestUrl,
              title: c.contestName || 'Contest',
              platform: c.platform,
              startTime: new Date(c.contestStartDate),
              endTime: new Date(c.contestEndDate),
              url: c.contestUrl,
            }))
            .filter((e) => !Number.isNaN(e.startTime.getTime()) && !Number.isNaN(e.endTime.getTime()))
        );
      } catch {
        setError('Failed to load contests');
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, [currentMonth]);

  const days = getDaysInMonth(currentMonth);
  const empty = Array(days[0].getDay()).fill(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] p-6">
      <div className="max-w-6xl mx-auto bg-beige-50/70 backdrop-blur border border-stone-200 rounded-2xl p-6">
        <CalendarHeader
          currentMonth={currentMonth}
          prevMonth={() =>
            setCurrentMonth((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1))
          }
          nextMonth={() =>
            setCurrentMonth((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1))
          }
        />

        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-stone-700" />
            <p className="text-stone-700 mt-3">Loading contests…</p>
          </div>
        ) : error ? (
          <div className="text-center text-rose-600">{error}</div>
        ) : (
          <div className="grid grid-cols-7 gap-1 bg-beige-50 rounded-lg p-1">
            {daysOfWeek.map((d) => (
              <div key={d} className="text-center text-sm text-stone-700 py-2">
                {d}
              </div>
            ))}

            {empty.map((_, i) => (
              <div key={i} className="min-h-[110px] bg-beige-50 rounded" />
            ))}

            {days.map((day) => {
              const dayEvents = getEventsForDay(day, events);
              const today = isCurrentDay(day);

              return (
                <div
                  key={day}
                  className={`min-h-[110px] p-2 rounded bg-beige-50 border ${
                    today ? 'border-emerald-600' : 'border-stone-200'
                  }`}
                >
                  <div
                    className={`text-right text-sm mb-1 ${
                      today ? 'text-emerald-700 font-bold' : 'text-stone-700'
                    }`}
                  >
                    {day.getDate()}
                  </div>

                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {dayEvents.slice(0, 3).map((e) => (
                      <EventItem key={e.id} event={e} />
                    ))}
                    {dayEvents.length > 3 && (
                      <p className="text-[11px] text-emerald-700 pl-1">+{dayEvents.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
