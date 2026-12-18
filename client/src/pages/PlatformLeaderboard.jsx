import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import LeaderboardTable from '../components/LeaderboardTable';
import Loader from '../components/Loader';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const PlatformLeaderboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const res = await api.get('/leaderboard');
        setData(res.data.data);
      } catch (err) {
        console.error('Failed to load platform leaderboard:', err);
      } finally {
        setLoading(false);
      }
    };
    loadLeaderboard();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center gap-2.5">
              <Trophy className="text-amber-400" size={28} />
              <span>Overall Platform Leaderboard</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Ranked by total points, average percentage, accuracy, and completion speed.
            </p>
          </div>
          {data?.currentUserRank && (
            <div className="glass rounded-2xl px-5 py-3 border border-indigo-500/30">
              <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Your Ranking</p>
              <p className="text-xl font-extrabold text-indigo-300">
                #{data.currentUserRank.rank}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({data.currentUserRank.totalScore} pts • {data.currentUserRank.accuracy}% acc)
                </span>
              </p>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader size="lg" />
          </div>
        ) : (
          <Card>
            <LeaderboardTable
              entries={data?.leaderboard || []}
              mode="platform"
              currentUserId={user?._id}
            />
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PlatformLeaderboard;
