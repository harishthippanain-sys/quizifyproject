import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  TrendingUp,
  Target,
  Trophy,
  ArrowRight,
  Radio,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import QuizCard from '../components/QuizCard';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatDateTime, getDifficultyVariant, getStatusVariant } from '../utils/formatters';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.get('/attempts/performance');
        setData(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load student dashboard');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const summary = data?.summary || {};
  const recentActivity = data?.recentActivity || [];
  const availableQuizzes = data?.availableQuizzes || [];
  const subjects = data?.subjects || [];
  const difficultyBreakdown = data?.difficultyBreakdown || [];
  const scoreTrend = data?.scoreTrend || [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Track your assessment progress, explore new quizzes, or jump into a live competition.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/live">
              <Button variant="secondary" className="space-x-2">
                <Radio size={16} className="text-violet-400" />
                <span>Join Live Quiz</span>
              </Button>
            </Link>
            <Link to="/quizzes">
              <Button className="space-x-2">
                <BookOpen size={16} />
                <span>Browse Library</span>
              </Button>
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            title="Quizzes Available"
            value={summary.totalQuizzesAvailable ?? 0}
            subtitle="Published & active"
            icon={BookOpen}
            accent="indigo"
          />
          <StatCard
            title="Quizzes Attempted"
            value={summary.quizzesAttempted ?? 0}
            subtitle={`${summary.totalAttempts ?? 0} total attempts`}
            icon={CheckCircle2}
            accent="sky"
          />
          <StatCard
            title="Average Score"
            value={`${summary.averageScore ?? 0}%`}
            subtitle={`Best: ${summary.highestScore ?? 0}%`}
            icon={TrendingUp}
            accent="violet"
          />
          <StatCard
            title="Overall Accuracy"
            value={`${summary.overallAccuracy ?? 0}%`}
            subtitle="Correct answer ratio"
            icon={Target}
            accent="emerald"
          />
          <StatCard
            title="Leaderboard Rank"
            value={summary.personalRank ? `#${summary.personalRank}` : 'Unranked'}
            subtitle={
              summary.totalLeaderboardParticipants
                ? `of ${summary.totalLeaderboardParticipants} learners`
                : 'Attempt a quiz to rank'
            }
            icon={Trophy}
            accent="amber"
          />
        </div>

        {/* Performance Overview + Categories/Difficulties */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card
            title="Performance Overview"
            subtitle="Your score progression across recent attempts"
            className="lg:col-span-2"
          >
            {scoreTrend.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={scoreTrend}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="attemptLabel" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#f1f5f9'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      name="Score %"
                      stroke="#818cf8"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#scoreGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400">
                <TrendingUp size={32} className="text-slate-600 mb-2" />
                <p className="text-sm">Complete your first quiz to see your score progression chart.</p>
                <Link to="/quizzes" className="mt-3">
                  <Button size="sm">Start a Quiz</Button>
                </Link>
              </div>
            )}
          </Card>

          <Card title="Explore Topics & Levels" subtitle="Filter library by subject or difficulty">
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <Layers size={14} className="text-indigo-400" />
                  <span>Subject Categories</span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  {subjects.length > 0 ? (
                    subjects.map((sub) => (
                      <Link
                        key={sub}
                        to={`/quizzes?subject=${encodeURIComponent(sub)}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-indigo-600/20 border border-slate-700 hover:border-indigo-500/40 text-xs font-medium text-slate-200 transition-colors"
                      >
                        {sub}
                      </Link>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">No subjects available yet</span>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Difficulty Levels
                </h4>
                <div className="space-y-2">
                  {['Easy', 'Medium', 'Hard'].map((level) => {
                    const found = difficultyBreakdown.find((d) => d.difficulty === level);
                    return (
                      <Link
                        key={level}
                        to={`/quizzes?difficulty=${level}`}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500/40 transition-colors"
                      >
                        <Badge variant={getDifficultyVariant(level)}>{level}</Badge>
                        <span className="text-xs text-slate-400">{found?.count || 0} quizzes</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Recent Quiz Activity */}
        <Card
          title="Recent Quiz Activity"
          subtitle="Your latest evaluated submissions"
          footer={
            <div className="flex justify-end">
              <Link to="/performance" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                <span>View Full Performance History</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          }
        >
          {recentActivity.length > 0 ? (
            <div className="divide-y divide-slate-800/80">
              {recentActivity.map((attempt) => (
                <div
                  key={attempt._id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <Link
                      to={`/attempts/${attempt._id}`}
                      className="text-sm font-bold text-slate-100 hover:text-indigo-400 transition-colors"
                    >
                      {attempt.quizId?.title || 'Quiz'}
                    </Link>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Attempt #{attempt.attemptNumber} • {attempt.quizId?.subject || 'General'} •{' '}
                      {formatDateTime(attempt.completedAt)}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-bold text-slate-200">
                      {attempt.score}/{attempt.totalMarks} ({attempt.percentage}%)
                    </span>
                    <Badge variant={getStatusVariant(attempt.performanceStatus)}>
                      {attempt.performanceStatus}
                    </Badge>
                    <Link to={`/attempts/${attempt._id}`}>
                      <Button variant="outline" size="sm">Result</Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-4 text-center">
              No quiz attempts recorded yet. Choose a quiz below to begin!
            </p>
          )}
        </Card>

        {/* Available Quizzes */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-100">Available Quizzes</h2>
              <p className="text-xs text-slate-400">Recently published quizzes ready to attempt</p>
            </div>
            <Link to="/quizzes" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              <span>View All</span>
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {availableQuizzes.map((quiz) => (
              <QuizCard key={quiz._id} quiz={quiz} />
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
