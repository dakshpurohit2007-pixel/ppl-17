import { useEffect, useState } from 'react';
import { Calendar, MapPin, Clock } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/formatters';

export default function SchedulePage() {
  const { settings } = useTournament();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase
      .from('schedule_events')
      .select('*')
      .order('event_time', { ascending: true })
      .then(({ data }) => {
        if (data) setEvents(data);
        setLoading(false);
      });
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Official Calendar
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">
            Auction Schedule
          </h1>
          <p className="text-sm text-gray-400 flex items-center gap-2 mt-2">
            <Calendar className="h-4 w-4 text-[#D4AF37]" />
            Main Auction Date: {formatDateTime(settings.auction_date)} • {settings.auction_venue}
          </p>
        </div>

        {loading ? (
          <LoadingScreen label="Loading schedule..." />
        ) : events.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-8 space-y-3">
            <div className="text-xs uppercase tracking-wider text-[#D4AF37] font-bold">
              Main Event
            </div>
            <h2 className="font-heading text-2xl font-bold text-white">
              {settings.season_title}
            </h2>
            <p className="text-sm text-gray-300">
              Scheduled for {formatDateTime(settings.auction_date)} at {settings.auction_venue}.
              Detailed sub-session milestones added by Admin will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl bg-[#111827] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#D4AF37]/15 text-[#F3D778]">
                    {ev.phase}
                  </span>
                  <h3 className="font-heading text-xl font-bold text-white">{ev.title}</h3>
                  {ev.description && <p className="text-sm text-gray-400">{ev.description}</p>}
                </div>
                <div className="text-xs text-gray-300 space-y-1 shrink-0 sm:text-right">
                  <div className="flex sm:justify-end items-center gap-1.5 font-semibold text-white">
                    <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
                    {formatDateTime(ev.event_time)}
                  </div>
                  {ev.venue && (
                    <div className="flex sm:justify-end items-center gap-1.5 text-gray-400">
                      <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {ev.venue}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
