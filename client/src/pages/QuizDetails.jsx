import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  HelpCircle,
  Award,
  User,
  Calendar,
  FileText,
  Play,
  ArrowLeft,
  CheckCircle
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, getDifficultyVariant } from '../utils/formatters';

const QuizDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        const res = await api.get(`/quizzes/${id}`);
        setQuiz(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load quiz details');
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [id]);

  const handleStartQuiz = () => {
    if (!user) {
      navigate('/login', { state: { from: `/quizzes/${id}/attempt` } });
      return;
    }
    navigate(`/quizzes/${id}/attempt`);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !quiz) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm">
            {error || 'Quiz not found'}
          </div>
          <Link to="/quizzes">
            <Button variant="outline" size="sm" className="space-x-2">
              <ArrowLeft size={15} />
              <span>Back to Quiz Library</span>
            </Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <Link to="/quizzes" className="inline-flex items-center space-x-1.5 text-sm text-slate-400 hover:text-indigo-400">
          <ArrowLeft size={16} />
          <span>Back to Quiz Library</span>
        </Link>

        <Card>
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant="primary">{quiz.subject}</Badge>
                <Badge variant="secondary">{quiz.category}</Badge>
                <Badge variant={getDifficultyVariant(quiz.difficulty)}>{quiz.difficulty}</Badge>
              </div>
              <Badge variant={quiz.allowReview ? 'success' : 'warning'}>
                {quiz.allowReview ? 'Answer Review Enabled' : 'Review Hidden'}
              </Badge>
            </div>

            <div>
              <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">{quiz.title}</h1>
              <p className="text-slate-300 mt-3 leading-relaxed">{quiz.description}</p>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                  <HelpCircle size={14} className="text-indigo-400" />
                  <span>Questions</span>
                </div>
                <p className="text-xl font-bold text-slate-100">{quiz.totalQuestions}</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                  <Award size={14} className="text-violet-400" />
                  <span>Total Marks</span>
                </div>
                <p className="text-xl font-bold text-slate-100">{quiz.totalMarks}</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                  <Clock size={14} className="text-sky-400" />
                  <span>Duration</span>
                </div>
                <p className="text-xl font-bold text-slate-100">{quiz.duration} mins</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                  <CheckCircle size={14} className="text-emerald-400" />
                  <span>Total Attempts</span>
                </div>
                <p className="text-xl font-bold text-slate-100">{quiz.attemptCount || 0}</p>
              </div>
            </div>

            {/* Creator & Date */}
            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400 border-t border-b border-slate-800 py-3.5">
              <span className="flex items-center space-x-1.5">
                <User size={14} className="text-indigo-400" />
                <span>Created by <strong className="text-slate-200">{quiz.createdBy?.name || 'Host'}</strong></span>
              </span>
              <span className="flex items-center space-x-1.5">
                <Calendar size={14} className="text-indigo-400" />
                <span>Published {formatDate(quiz.createdAt)}</span>
              </span>
              {quiz.questionTimeLimit > 0 && (
                <span className="flex items-center space-x-1.5 text-amber-400">
                  <Clock size={14} />
                  <span>{quiz.questionTimeLimit}s per-question timer configured</span>
                </span>
              )}
            </div>

            {/* Instructions */}
            <div className="p-5 rounded-xl bg-indigo-500/5 border border-indigo-500/20 space-y-2">
              <h3 className="text-sm font-bold text-indigo-300 flex items-center space-x-2">
                <FileText size={16} />
                <span>Quiz Instructions</span>
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                {quiz.instructions || 'Read each question carefully and select the best answer.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-xs text-slate-400">
                {user
                  ? 'Your answers will be evaluated automatically upon submission.'
                  : 'Sign in as a student to start and save your attempt history.'}
              </p>
              <Button size="lg" onClick={handleStartQuiz} className="space-x-2">
                <Play size={18} />
                <span>{user ? 'Start Quiz Now' : 'Sign In & Start Quiz'}</span>
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default QuizDetails;
