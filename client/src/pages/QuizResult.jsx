import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Award,
  Calendar,
  ArrowLeft,
  RotateCcw,
  Lock
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import api from '../services/api';
import { formatDateTime, formatDurationSeconds, getStatusVariant, OPTION_LETTERS } from '../utils/formatters';

const QuizResult = () => {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadResult = async () => {
      try {
        const res = await api.get(`/attempts/${id}`);
        setResult(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load attempt result');
      } finally {
        setLoading(false);
      }
    };
    loadResult();
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !result) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm">
            {error || 'Result not found'}
          </div>
          <Link to="/performance">
            <Button variant="outline" size="sm">Back to Performance</Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/performance" className="inline-flex items-center space-x-1.5 text-sm text-slate-400 hover:text-indigo-400">
            <ArrowLeft size={16} />
            <span>Back to Performance History</span>
          </Link>
          {result.quizId && (
            <Link to={`/quizzes/${result.quizId}/attempt`}>
              <Button variant="secondary" size="sm" className="space-x-1.5">
                <RotateCcw size={15} />
                <span>Retake Quiz</span>
              </Button>
            </Link>
          )}
        </div>

        {/* Summary Banner */}
        <Card>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={getStatusVariant(result.performanceStatus)}>
                  {result.performanceStatus}
                </Badge>
                <Badge variant="secondary">Attempt #{result.attemptNumber}</Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">{result.quizTitle}</h1>
              <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                <span>Student: <strong className="text-slate-200">{result.studentName}</strong></span>
                <span className="flex items-center gap-1">
                  <Calendar size={13} />
                  {formatDateTime(result.completedAt)}
                </span>
                <span>Time Taken: <strong className="text-slate-200">{formatDurationSeconds(result.timeTakenSeconds)}</strong></span>
              </div>
            </div>

            <div className="flex items-center space-x-4 bg-slate-900/70 border border-indigo-500/30 rounded-2xl px-6 py-4">
              <div className="h-14 w-14 rounded-2xl bg-indigo-500/15 flex items-center justify-center text-indigo-300">
                <Award size={28} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Final Score</p>
                <p className="text-3xl font-extrabold text-slate-100">{result.percentage}%</p>
                <p className="text-xs text-indigo-300 font-semibold">
                  {result.score} / {result.totalMarks} Marks
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800">
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
              <p className="text-xs text-slate-400">Total Questions</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{result.totalQuestions}</p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-xs text-emerald-300 flex items-center gap-1">
                <CheckCircle2 size={14} /> Correct Answers
              </p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{result.correctAnswers}</p>
            </div>
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20">
              <p className="text-xs text-red-300 flex items-center gap-1">
                <XCircle size={14} /> Incorrect Answers
              </p>
              <p className="text-2xl font-bold text-red-400 mt-1">{result.incorrectAnswers}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <MinusCircle size={14} /> Unanswered
              </p>
              <p className="text-2xl font-bold text-slate-200 mt-1">{result.unansweredQuestions}</p>
            </div>
          </div>
        </Card>

        {/* Answer Review Section */}
        {result.allowReview && result.reviewQuestions?.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-100">Answer Review</h2>
            {result.reviewQuestions.map((q) => (
              <Card key={q.questionId}>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                        Question {q.index} • {q.marksAwarded}/{q.marks} Marks
                      </span>
                      <h3 className="text-base font-bold text-slate-100 mt-1">{q.questionText}</h3>
                    </div>
                    <Badge variant={q.isCorrect ? 'success' : q.selectedOption === null ? 'secondary' : 'danger'}>
                      {q.isCorrect ? 'Correct' : q.selectedOption === null ? 'Unanswered' : 'Incorrect'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, idx) => {
                      const isCorrectOption = idx === q.correctAnswer;
                      const isUserSelection = idx === q.selectedOption;

                      let boxStyle = 'bg-slate-900/50 border-slate-800 text-slate-300';
                      if (isCorrectOption) {
                        boxStyle = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200';
                      } else if (isUserSelection && !isCorrectOption) {
                        boxStyle = 'bg-red-500/15 border-red-500/40 text-red-200';
                      }

                      return (
                        <div key={idx} className={`p-3 rounded-xl border text-sm flex items-center justify-between gap-2 ${boxStyle}`}>
                          <span>
                            <strong className="mr-2">{OPTION_LETTERS[idx]}.</strong>
                            {opt}
                          </span>
                          {isCorrectOption && <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />}
                          {isUserSelection && !isCorrectOption && <XCircle size={16} className="text-red-400 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200">
                      <strong className="uppercase tracking-wider mr-1.5">Explanation:</strong>
                      {q.explanation}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <div className="flex items-center space-x-3 text-sm text-slate-400 py-2">
              <Lock size={18} className="text-amber-400 shrink-0" />
              <span>Detailed question & answer review is disabled by the quiz creator for this assessment.</span>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default QuizResult;
