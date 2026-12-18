import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Award, Target, TrendingUp, History } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import api from '../services/api';
import { formatDateTime, formatDurationSeconds, getStatusVariant } from '../utils/formatters';

const StudentPerformance = () => {
  const [perfData, setPerfData] = useState(null);
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [perfRes, histRes] = await Promise.all([
        api.get('/attempts/performance'),
        api.get('/attempts/history', { params: { page, limit: 8 } })
      ]);
      setPerfData(perfRes.data.data);
      setHistory(histRes.data.data.attempts);
      setPagination(histRes.data.data.pagination);
    } catch (err) {
      console.error('Failed to load performance:', err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && !perfData) {
    return (
      <DashboardLayout>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const summary = perfData?.summary || {};
  const scoreTrend = perfData?.scoreTrend || [];
  const subjectPerformance = perfData?.subjectPerformance || [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">My Performance & Progress</h1>
          <p className="text-sm text-slate-400 mt-1">
            Visualize your score history, subject-wise mastery, and quiz attempts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Attempts"
            value={summary.totalAttempts ?? 0}
            subtitle={`${summary.quizzesAttempted ?? 0} unique quizzes`}
            icon={History}
            accent="indigo"
          />
          <StatCard
            title="Average Score"
            value={`${summary.averageScore ?? 0}%`}
            subtitle="Across all attempts"
            icon={TrendingUp}
            accent="violet"
          />
          <StatCard
            title="Highest Score"
            value={`${summary.highestScore ?? 0}%`}
            subtitle="Personal best percentage"
            icon={Award}
            accent="amber"
          />
          <StatCard
            title="Accuracy"
            value={`${summary.overallAccuracy ?? 0}%`}
            subtitle="Correct questions ratio"
            icon={Target}
            accent="emerald"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Score Progression" subtitle="Percentage achieved across chronological attempts">
            {scoreTrend.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreTrend}>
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
                    <Line
                      type="monotone"
                      dataKey="percentage"
                      name="Score %"
                      stroke="#818cf8"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#6366f1' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-16 text-center">No score trend data available yet.</p>
            )}
          </Card>

          <Card title="Subject-Wise Performance" subtitle="Average percentage & accuracy per subject">
            {subjectPerformance.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="subject" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#f1f5f9'
                      }}
                    />
                    <Bar dataKey="averagePercentage" name="Avg Score %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="accuracy" name="Accuracy %" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-16 text-center">Attempt quizzes across subjects to compare performance.</p>
            )}
          </Card>
        </div>

        {/* Attempt History Table */}
        <Card title="Quiz Attempt History" subtitle="Click any attempt to inspect your evaluation breakdown">
          <Table
            headers={['Quiz', 'Attempt', 'Score', 'Percentage', 'Time', 'Status', 'Completed', 'Action']}
            data={history}
            emptyMessage="You have not attempted any quizzes yet."
            renderRow={(attempt) => (
              <tr key={attempt._id} className="hover:bg-slate-800/30 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-sm font-semibold text-slate-100">{attempt.quizId?.title || 'Quiz'}</p>
                  <p className="text-xs text-slate-400">{attempt.quizId?.subject || '-'}</p>
                </td>
                <td className="px-6 py-4 text-sm text-slate-300">#{attempt.attemptNumber}</td>
                <td className="px-6 py-4 text-sm font-semibold text-slate-200">
                  {attempt.score} / {attempt.totalMarks}
                </td>
                <td className="px-6 py-4 text-sm font-bold text-indigo-300">{attempt.percentage}%</td>
                <td className="px-6 py-4 text-sm font-mono text-slate-400">
                  {formatDurationSeconds(attempt.timeTakenSeconds)}
                </td>
                <td className="px-6 py-4">
                  <Badge variant={getStatusVariant(attempt.performanceStatus)}>
                    {attempt.performanceStatus}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-xs text-slate-400">{formatDateTime(attempt.completedAt)}</td>
                <td className="px-6 py-4">
                  <Link to={`/attempts/${attempt._id}`}>
                    <Button variant="outline" size="sm">View</Button>
                  </Link>
                </td>
              </tr>
            )}
          />
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(p) => setPage(p)}
            className="mt-4"
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default StudentPerformance;
