import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import TimerBadge from '../components/TimerBadge';
import Loader from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';
import api from '../services/api';
import { OPTION_LETTERS } from '../utils/formatters';

const QuizAttempt = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [overallSecondsLeft, setOverallSecondsLeft] = useState(0);
  const [questionSecondsLeft, setQuestionSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');

  const startedAtRef = useRef(Date.now());
  const submittedRef = useRef(false);

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        const res = await api.get(`/quizzes/${id}`);
        const qData = res.data.data;
        setQuiz(qData);
        setOverallSecondsLeft((qData.duration || 15) * 60);
        const firstQ = qData.questions?.[0];
        const firstLimit = firstQ?.timeLimit > 0 ? firstQ.timeLimit : qData.questionTimeLimit || 0;
        setQuestionSecondsLeft(firstLimit);
        startedAtRef.current = Date.now();
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load quiz');
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [id]);

  const handleSubmitQuiz = useCallback(async () => {
    if (submittedRef.current || !quiz) return;
    submittedRef.current = true;
    setConfirmOpen(false);
    setSubmitting(true);

    try {
      const timeTakenSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const answersPayload = quiz.questions.map((q) => ({
        questionId: q._id,
        selectedOption: selectedAnswers[q._id] !== undefined ? selectedAnswers[q._id] : null
      }));

      const res = await api.post('/attempts/submit', {
        quizId: quiz._id,
        answers: answersPayload,
        timeTakenSeconds
      });

      navigate(`/attempts/${res.data.data.attemptId}`, { replace: true });
    } catch (err) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(err.response?.data?.message || 'Failed to submit quiz');
    }
  }, [quiz, selectedAnswers, navigate]);

  // Overall quiz timer
  useEffect(() => {
    if (!quiz || loading || submitting) return;
    const timer = setInterval(() => {
      setOverallSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [quiz, loading, submitting, handleSubmitQuiz]);

  // Per-question timer if configured
  useEffect(() => {
    if (!quiz || loading || submitting) return;
    const currentQ = quiz.questions?.[currentIdx];
    const limit = currentQ?.timeLimit > 0 ? currentQ.timeLimit : quiz.questionTimeLimit || 0;
    if (!limit) {
      setQuestionSecondsLeft(0);
      return;
    }

    setQuestionSecondsLeft(limit);
    const qTimer = setInterval(() => {
      setQuestionSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(qTimer);
          if (currentIdx + 1 < quiz.questions.length) {
            setCurrentIdx((i) => i + 1);
          } else {
            handleSubmitQuiz();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(qTimer);
  }, [quiz, currentIdx, loading, submitting, handleSubmitQuiz]);

  const handleSelectOption = (questionId, optIdx) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optIdx
    }));
  };

  if (loading) {
    return (
      <DashboardLayout hideSidebar>
        <div className="flex h-96 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error && !quiz) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto bg-red-500/10 border border-red-500/30 text-red-400 p-5 rounded-xl text-sm">
          {error}
        </div>
      </DashboardLayout>
    );
  }

  const questions = quiz?.questions || [];
  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(selectedAnswers).length;
  const hasPerQuestionTimer =
    (currentQ?.timeLimit > 0 || quiz?.questionTimeLimit > 0) && questionSecondsLeft > 0;

  return (
    <DashboardLayout hideSidebar>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-100">{quiz.title}</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Question {currentIdx + 1} of {questions.length} • {answeredCount} answered
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {hasPerQuestionTimer && (
              <TimerBadge seconds={questionSecondsLeft} label="Question" />
            )}
            <TimerBadge seconds={overallSecondsLeft} label="Quiz Time" />
            <Button
              variant="success"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="space-x-1.5"
            >
              <Send size={15} />
              <span>{submitting ? 'Submitting...' : 'Submit Quiz'}</span>
            </Button>
          </div>
        </div>

        {error && (
          <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Question Card */}
          <div className="lg:col-span-8">
            {currentQ && (
              <Card>
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                      Question {currentIdx + 1} of {questions.length}
                    </span>
                    <span className="text-xs font-semibold text-slate-300 bg-slate-800 px-3 py-1 rounded-full">
                      {currentQ.marks} Mark{currentQ.marks !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-bold text-slate-100 leading-relaxed">
                    {currentQ.questionText}
                  </h2>

                  <div className="space-y-3">
                    {currentQ.options.map((optionText, optIdx) => {
                      const isSelected = selectedAnswers[currentQ._id] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectOption(currentQ._id, optIdx)}
                          className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'bg-indigo-600/20 border-indigo-500 text-slate-100 shadow-lg shadow-indigo-500/10'
                              : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-600 hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="flex items-center space-x-3.5">
                            <span
                              className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                                isSelected
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                              }`}
                            >
                              {OPTION_LETTERS[optIdx]}
                            </span>
                            <span className="text-sm sm:text-base">{optionText}</span>
                          </div>
                          {isSelected && <CheckCircle2 size={18} className="text-indigo-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                      disabled={currentIdx === 0}
                      className="space-x-1.5"
                    >
                      <ChevronLeft size={16} />
                      <span>Previous</span>
                    </Button>

                    {currentIdx < questions.length - 1 ? (
                      <Button
                        onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                        className="space-x-1.5"
                      >
                        <span>Next Question</span>
                        <ChevronRight size={16} />
                      </Button>
                    ) : (
                      <Button variant="success" onClick={() => setConfirmOpen(true)} className="space-x-1.5">
                        <Send size={16} />
                        <span>Finish & Submit</span>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Question Navigator */}
          <div className="lg:col-span-4">
            <Card title="Question Navigator" subtitle="Jump directly to any question">
              <div className="grid grid-cols-5 gap-2.5">
                {questions.map((q, idx) => {
                  const isAnswered = selectedAnswers[q._id] !== undefined;
                  const isCurrent = idx === currentIdx;
                  return (
                    <button
                      key={q._id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-10 rounded-xl text-xs font-bold transition-all border ${
                        isCurrent
                          ? 'bg-indigo-600 border-indigo-400 text-white ring-2 ring-indigo-500/30'
                          : isAnswered
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span className="flex items-center space-x-2">
                    <span className="h-3 w-3 rounded bg-emerald-500/40 border border-emerald-500 inline-block" />
                    <span>Answered</span>
                  </span>
                  <span className="font-semibold text-slate-200">{answeredCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center space-x-2">
                    <span className="h-3 w-3 rounded bg-slate-800 border border-slate-700 inline-block" />
                    <span>Unanswered</span>
                  </span>
                  <span className="font-semibold text-slate-200">{questions.length - answeredCount}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Submit Quiz Attempt?"
        message={`You have answered ${answeredCount} out of ${questions.length} questions. Once submitted, your answers will be automatically evaluated.`}
        confirmText={submitting ? 'Submitting...' : 'Submit Answers'}
        variant="success"
        onConfirm={handleSubmitQuiz}
        onCancel={() => setConfirmOpen(false)}
      />
    </DashboardLayout>
  );
};

export default QuizAttempt;
