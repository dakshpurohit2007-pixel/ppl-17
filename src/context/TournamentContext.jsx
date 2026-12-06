import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const TournamentContext = createContext(null);

const DEFAULT_SETTINGS = {
  id: 1,
  tournament_name: 'Premier Cricket League',
  season_title: 'Season 17 Mega Auction',
  tagline: 'Where Talent Meets Franchise Glory',
  logo_url: '',
  registration_fee: 1000,
  registration_open: true,
  upi_id: 'pplauction@upi',
  qr_code_url: '',
  auction_date: new Date(Date.now() + 14 * 86400000).toISOString(),
  auction_venue: 'Grand Pavilion Convention Arena',
  initial_team_budget: 10000000,
  default_base_price: 2000,
  default_bid_increment: 25000,
  min_squad_size: 11,
  max_squad_size: 15,
  auction_timer_seconds: 30,
  contact_email: 'support@pplauction.in',
  contact_phone: '+91 98765 43210',
  contact_address: 'Cricket Operations HQ, Stadium Road, Mumbai',
  about_description:
    'The Premier Cricket League brings together verified players and competitive franchises on a live, transparent digital auction platform.',
  rules_json: [],
  faqs_json: [],
};

const DEFAULT_STATS = {
  total_registered: 0,
  total_approved: 0,
  total_teams: 0,
  total_sold: 0,
  total_unsold: 0,
  total_spend: 0,
};

export function TournamentProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshTournamentData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    try {
      const [settingsRes, statsRes] = await Promise.all([
        supabase.from('tournament_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.rpc('get_tournament_public_stats'),
      ]);

      if (settingsRes.error) throw settingsRes.error;
      if (settingsRes.data) {
        const merged = { ...DEFAULT_SETTINGS, ...settingsRes.data };
        merged.min_squad_size =
          Number(settingsRes.data.min_squad_size) > 0 ? Number(settingsRes.data.min_squad_size) : 11;
        merged.max_squad_size =
          Number(settingsRes.data.max_squad_size) > 0 ? Number(settingsRes.data.max_squad_size) : 15;
        merged.default_base_price =
          Number(settingsRes.data.default_base_price) > 0
            ? Number(settingsRes.data.default_base_price)
            : 2000;
        setSettings(merged);
      }
      if (!statsRes.error && statsRes.data) {
        setStats({ ...DEFAULT_STATS, ...statsRes.data });
      }
      setError(null);
    } catch (err) {
      console.error('Failed to load tournament data:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshTournamentData();
    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel('tournament-global-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tournament_settings' },
        () => refreshTournamentData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teams' },
        () => refreshTournamentData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'auction_players' },
        () => refreshTournamentData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshTournamentData]);

  return (
    <TournamentContext.Provider
      value={{
        settings,
        stats,
        loading,
        error,
        refreshTournamentData,
      }}
    >
      {children}
    </TournamentContext.Provider>
  );
}

export function useTournament() {
  const ctx = useContext(TournamentContext);
  if (!ctx) throw new Error('useTournament must be used inside TournamentProvider');
  return ctx;
}
