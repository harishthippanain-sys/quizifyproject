import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Trophy, Medal, ArrowLeft, Radio } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import LeaderboardTable from '../components/LeaderboardTable';
import Loader from '../components/Loader';
import api from '../services/api';
import { connectSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../utils/formatters';

const LiveLeaderboard = () => {
  const { pin } = useParams();
  const { user } = useAuth();
  const participantId = sessionStorage.getItem(`live_participant_${pin}`);

  const [game, setGame] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadGame = async () => {
      try {
        const res = await api.get(`/live/${pin}`);
        setGame(res.data.data);
        setLeaderboard(res.data.data.leaderboard || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load live leaderboard');
      } finally {
        setLoading(false);
      }
    };
    loadGame();
  }, [pin]);

  useEffect(() => {
    if (!game || game.status === 'finished') return;
    const socket = connectSocket();
    const onLeaderboardUpdated = (payload) => {
      if (payload.pin === pin) setLeaderboard(payload.leaderboard || []);
    };
    const onGameFinished = (payload) => {
      if (payload.pin === pin) {
        setGame((prev) => (prev ? { ...prev, status: 'finished' } : prev));
        setLeaderboard(payload.leaderboard || []);
      }
    };
    socket.on('leaderboard_updated', onLeaderboardUpdated);
    socket.on('game_finished', onGameFinished);
    return () => {
      socket.off('leaderboard_updated', onLeaderboardUpdated);
      socket.off('game_finished', onGameFinished);
    };
  }, [game, pin]);

  if (loading) {
    return (
      <DashboardLayout hideSidebar={!user}>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const topThree = leaderboard.slice(0, 3);

  return (
    <DashboardLayout hideSidebar={!user}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              <Badge variant="primary">PIN {pin}</Badge>
              <Badge variant={game?.status === 'finished' ? 'success' : 'warning'}>
                {game?.status === 'finished' ? 'Final Results' : 'Live In Progress'}
              </Badge>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-100 flex items-center gap-2.5">
              <Trophy className="text-amber-400" size={28} />
              <span>{game?.title || 'Live Quiz Leaderboard'}</span>
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/live">
              <Button variant="outline" size="sm" className="space-x-1.5">
                <Radio size={15} />
                <span>Live Arena</span>
              </Button>
            </Link>
            <Link to={user ? getHomeRouteForRole(user.role) : '/'}>
              <Button size="sm" className="space-x-1.5">
                <ArrowLeft size={15} />
                <span>{user ? 'Dashboard' : 'Home'}</span>
              </Button>
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* Top 3 Podium */}
        {topThree.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((player) => (
              <Card
                key={player.participantId}
                className={
                  player.rank === 1
                    ? 'border-amber-500/40 bg-amber-500/5'
                    : player.rank === 2
                    ? 'border-slate-400/30'
                    : 'border-amber-700/30'
                }
              >
                <div className="text-center space-y-2">
                  <div className="inline-flex h-12 w-12 rounded-2xl bg-slate-900 border border-slate-800 items-center justify-center">
                    {player.rank === 1 ? (
                      <Trophy size={24} className="text-amber-400" />
                    ) : (
                      <Medal size={24} className={player.rank === 2 ? 'text-slate-200' : 'text-amber-600'} />
                    )}
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Rank #{player.rank}
                  </p>
                  <h3 className="text-xl font-extrabold text-slate-100 truncate">{player.displayName}</h3>
                  <p className="text-2xl font-extrabold text-indigo-300">{player.score} pts</p>
                  <p className="text-xs text-slate-400">
                    {player.correctCount} correct • {player.accuracy}% accuracy
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Card title="Full Competition Standings">
          <LeaderboardTable
            entries={leaderboard}
            mode="live"
            currentParticipantId={participantId}
            currentUserId={user?._id}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default LiveLeaderboard;
