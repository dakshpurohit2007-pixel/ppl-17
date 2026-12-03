import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function useLiveAuctionData() {
  const [auction, setAuction] = useState(null);
  const [currentAuctionPlayer, setCurrentAuctionPlayer] = useState(null);
  const [teams, setTeams] = useState([]);
  const [bids, setBids] = useState([]);
  const [auctionPlayers, setAuctionPlayers] = useState([]);
  const [teamSquads, setTeamSquads] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const { data: auctionsList } = await supabase
      .from('auctions')
      .select('*')
      .order('created_at', { ascending: false });

    const active =
      auctionsList?.find((a) => a.status === 'live') ||
      auctionsList?.find((a) => a.status === 'paused') ||
      auctionsList?.[0] ||
      null;

    setAuction(active);

    const [teamsRes, apRes, squadsRes] = await Promise.all([
      supabase.from('teams').select('*').order('name'),
      active
        ? supabase
            .from('auction_players')
            .select(
              '*, player:public_players_view(*), highest_team:teams!auction_players_highest_bidder_team_id_fkey(*), winning_team:teams!auction_players_winning_team_id_fkey(*)'
            )
            .eq('auction_id', active.id)
        : Promise.resolve({ data: [] }),
      active
        ? supabase
            .from('team_squads')
            .select('*, player:public_players_view(*)')
            .eq('auction_id', active.id)
            .order('purchase_price', { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    if (teamsRes.data) setTeams(teamsRes.data);
    if (apRes.data) setAuctionPlayers(apRes.data);
    if (squadsRes.data) setTeamSquads(squadsRes.data);

    if (active?.current_auction_player_id && apRes.data) {
      const current = apRes.data.find((x) => x.id === active.current_auction_player_id) || null;
      setCurrentAuctionPlayer(current);

      const { data: bidRows } = await supabase
        .from('bids')
        .select('*, team:teams(id, name, short_name, logo_url)')
        .eq('auction_player_id', active.current_auction_player_id)
        .order('created_at', { ascending: false })
        .limit(12);
      setBids(bidRows || []);
    } else {
      setCurrentAuctionPlayer(null);
      setBids([]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel('live-auction-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auctions' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auction_players' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bids' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_squads' }, () => fetchAll())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAll]);

  // Countdown tick based on server timer_ends_at
  useEffect(() => {
    function updateTimer() {
      if (!auction) {
        setSecondsLeft(0);
        return;
      }
      if (auction.status === 'paused' || currentAuctionPlayer?.status === 'paused') {
        setSecondsLeft(auction.timer_paused_remaining ?? 0);
        return;
      }
      if (!auction.timer_ends_at || auction.status !== 'live') {
        setSecondsLeft(0);
        return;
      }
      const diff = Math.max(0, Math.ceil((new Date(auction.timer_ends_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    }
    updateTimer();
    const id = setInterval(updateTimer, 500);
    return () => clearInterval(id);
  }, [auction, currentAuctionPlayer]);

  return {
    auction,
    currentAuctionPlayer,
    teams,
    bids,
    auctionPlayers,
    teamSquads,
    secondsLeft,
    loading,
    refresh: fetchAll,
  };
}
