import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  SkipForward,
  StopCircle,
  Flag,
  Users,
  Trophy
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import TimerBadge from '../components/TimerBadge';
import LeaderboardTable from '../components/LeaderboardTable';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { connectSocket } from '../services/socket';
import { OPTION_LETTERS } from '../utils/formatters';

const LiveCompetition = () => {
  const { pin } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const participantId = sessionStorage.getItem(`live_participant_${pin}`);

  const [gameState, setGameState] = useState(null);
  const [question, setQuestion] = useState(null);
  const [status, setStatus] = useState('waiting');
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [answeredCount, setAnsweredCount] = useState(0);

  const [selectedOption, setSelectedOption] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [questionResult, setQuestionResult] = useState(null);
  const [myScore, setMyScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isHost = Boolean(
    user &&
      gameState &&
      (String(gameState.host?._id || gameState.host) === String(user._id) || user.role === 'admin')
  );

  // Initial REST snapshot
  useEffect(() => {
    let active = true;
    const loadSnapshot = async () => {
      try {
        const res = await api.get(`/live/${pin}`);
        if (!active) return;
        const data = res.data.data;
        setGameState(data);
        setStatus(data.status);
        setLeaderboard(data.leaderboard || []);
        setRemainingSeconds(data.remainingSeconds || 0);
        if (data.currentQuestion) {
          setQuestion(data.currentQuestion);
          if (data.status === 'question_ended' && data.currentQuestion.correctAnswer !== undefined) {
            setQuestionResult({
              correctAnswer: data.currentQuestion.correctAnswer,
              explanation: data.currentQuestion.explanation
            });
          }
        }
        if (data.status === 'finished') {
          navigate(`/live/leaderboard/${pin}`, { replace: true });
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load live game');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadSnapshot();
    return () => {
      active = false;
    };
  }, [pin, navigate]);

  // Socket.IO Real-time lifecycle
  useEffect(() => {
    if (!gameState) return;
    if (!isHost && !participantId) {
      navigate(`/live/join/${pin}`, { replace: true });
      return;
    }

    const socket = connectSocket();

    if (isHost) {
      socket.emit('create_game', { pin });
    } else {
      socket.emit('join_game', { pin, participantId }, (res) => {
        if (res?.success) {
          setStatus(res.status);
          if (res.currentQuestion) setQuestion(res.currentQuestion);
          setRemainingSeconds(res.remainingSeconds || 0);
          setLeaderboard(res.leaderboard || []);
          const me = (res.leaderboard || []).find((p) => p.participantId === participantId);
          if (me) setMyScore(me.score);
        }
      });
    }

    const onNewQuestion = (payload) => {
      if (payload.pin !== pin) return;
      setStatus('question_active');
      setQuestion(payload.question);
      setRemainingSeconds(payload.remainingSeconds);
      setSelectedOption(null);
      setSubmissionResult(null);
      setQuestionResult(null);
      setAnsweredCount(0);
    };

    const onTimerUpdate = (payload) => {
      if (payload.pin !== pin) return;
      setRemainingSeconds(payload.remainingSeconds);
    };

    const onAnswerSubmitted = (payload) => {
      if (payload.pin !== pin) return;
      setSubmissionResult(payload);
      setMyScore(payload.totalScore);
    };

    const onScoreUpdated = (payload) => {
      if (payload.pin !== pin) return;
      if (typeof payload.answeredCurrentCount === 'number') {
        setAnsweredCount(payload.answeredCurrentCount);
      }
    };

    const onQuestionEnded = (payload) => {
      if (payload.pin !== pin) return;
      setStatus('question_ended');
      setRemainingSeconds(0);
      setQuestionResult(payload);
      if (payload.leaderboard) setLeaderboard(payload.leaderboard);
    };

    const onLeaderboardUpdated = (payload) => {
      if (payload.pin !== pin) return;
      setLeaderboard(payload.leaderboard || []);
      if (participantId) {
        const me = (payload.leaderboard || []).find((p) => p.participantId === participantId);
        if (me) setMyScore(me.score);
      }
    };

    const onGameFinished = (payload) => {
      if (payload.pin !== pin) return;
      navigate(`/live/leaderboard/${pin}`, { replace: true });
    };

    socket.on('new_question', onNewQuestion);
    socket.on('timer_update', onTimerUpdate);
    socket.on('answer_submitted', onAnswerSubmitted);
    socket.on('score_updated', onScoreUpdated);
    socket.on('question_ended', onQuestionEnded);
    socket.on('leaderboard_updated', onLeaderboardUpdated);
    socket.on('game_finished', onGameFinished);

    return () => {
      socket.off('new_question', onNewQuestion);
      socket.off('timer_update', onTimerUpdate);
      socket.off('answer_submitted', onAnswerSubmitted);
      socket.off('score_updated', onScoreUpdated);
      socket.off('question_ended', onQuestionEnded);
      socket.off('leaderboard_updated', onLeaderboardUpdated);
      socket.off('game_finished', onGameFinished);
    };
  }, [gameState, isHost, participantId, pin, navigate]);

  const handleSubmitAnswer = (optIdx) => {
    if (status !== 'question_active' || selectedOption !== null || isHost) return;
    setSelectedOption(optIdx);
    const socket = connectSocket();
    socket.emit(
      'submit_answer',
      {
        pin,
        participantId,
        questionIndex: question.index,
        selectedOption: optIdx
      },
      (res) => {
        if (!res?.success) {
          setError(res?.message || 'Submission failed');
        }
      }
    );
  };

  const emitHostAction = (eventName) => {
    setError('');
    const socket = connectSocket();
    socket.emit(eventName, { pin }, (res) => {
      if (!res?.success) {
        setError(res?.message || `Action ${eventName} failed`);
      }
    });
  };

  if (loading) {
    return (
      <DashboardLayout hideSidebar={!user}>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const totalQuestions = question?.totalQuestions || gameState?.totalQuestions || 0;
  const isLastQuestion = question && question.index + 1 >= totalQuestions;

  return (
    <DashboardLayout hideSidebar={!user}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Live Header */}
        <div className="glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Badge variant="primary">PIN {pin}</Badge>
              <Badge variant={status === 'question_active' ? 'success' : 'warning'}>
                {status === 'question_active'
                  ? 'Live Question'
                  : status === 'question_ended'
                  ? 'Question Ended'
                  : 'Waiting'}
              </Badge>
            </div>
            <h1 className="text-xl font-bold text-slate-100 mt-1">{gameState?.title}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isHost && (
              <div className="px-4 py-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-sm font-bold text-indigo-300 flex items-center space-x-2">
                <Trophy size={16} className="text-amber-400" />
                <span>Score: {myScore} pts</span>
              </div>
            )}
            <TimerBadge seconds={remainingSeconds} label="Timer" />
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Question Stage */}
          <div className="lg:col-span-7 space-y-5">
            {question ? (
              <Card>
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                      Question {question.index + 1} of {totalQuestions}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Users size={14} />
                      <span>
                        {answeredCount} / {leaderboard.length} answered
                      </span>
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-slate-100 leading-snug">
                    {question.questionText}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {question.options.map((opt, idx) => {
                      const isMyChoice = selectedOption === idx;
                      const isCorrect =
                        questionResult && questionResult.correctAnswer === idx;
                      const isWrongChoice =
                        questionResult && isMyChoice && questionResult.correctAnswer !== idx;

                      let btnClass =
                        'bg-slate-900/70 border-slate-800 text-slate-200 hover:border-indigo-500/60 hover:bg-slate-800/70';

                      if (questionResult) {
                        if (isCorrect) {
                          btnClass = 'bg-emerald-500/20 border-emerald-500 text-emerald-200';
                        } else if (isWrongChoice) {
                          btnClass = 'bg-red-500/20 border-red-500 text-red-200';
                        } else {
                          btnClass = 'bg-slate-900/40 border-slate-800/60 text-slate-500';
                        }
                      } else if (isMyChoice) {
                        btnClass = 'bg-indigo-600/25 border-indigo-500 text-white ring-2 ring-indigo-500/30';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isHost || status !== 'question_active' || selectedOption !== null}
                          onClick={() => handleSubmitAnswer(idx)}
                          className={`p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-2 disabled:cursor-default ${btnClass}`}
                        >
                          <div className="flex items-center space-x-3">
                            <span className="h-8 w-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold shrink-0">
                              {OPTION_LETTERS[idx]}
                            </span>
                            <span className="text-sm font-medium">{opt}</span>
                          </div>
                          {questionResult && isCorrect && <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />}
                          {questionResult && isWrongChoice && <XCircle size={18} className="text-red-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Participant Instant Feedback */}
                  {!isHost && submissionResult && (
                    <div
                      className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
                        submissionResult.isCorrect
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-red-500/10 border-red-500/30 text-red-300'
                      }`}
                    >
                      <span>
                        {submissionResult.isCorrect
                          ? `Correct! +${submissionResult.marksAwarded} points`
                          : 'Incorrect answer — 0 points'}
                      </span>
                      <span className="font-bold">Total: {submissionResult.totalScore} pts</span>
                    </div>
                  )}

                  {questionResult?.explanation && (
                    <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200">
                      <strong>Explanation:</strong> {questionResult.explanation}
                    </div>
                  )}
                </div>
              </Card>
            ) : (
              <Card>
                <div className="text-center py-10 space-y-3">
                  <p className="text-slate-300">Waiting for question broadcast...</p>
                  {isHost && (
                    <Button variant="success" onClick={() => emitHostAction('start_game')}>
                      Start First Question
                    </Button>
                  )}
                </div>
              </Card>
            )}

            {/* Host Controls */}
            {isHost && (
              <Card title="Host Competition Controls" subtitle="Manage live pacing and question progression">
                <div className="flex flex-wrap gap-3">
                  {status === 'waiting' && (
                    <Button variant="success" onClick={() => emitHostAction('start_game')}>
                      Start Question 1
                    </Button>
                  )}
                  {status === 'question_active' && (
                    <Button
                      variant="secondary"
                      onClick={() => emitHostAction('end_question')}
                      className="space-x-2"
                    >
                      <StopCircle size={16} />
                      <span>End Question Early</span>
                    </Button>
                  )}
                  {status === 'question_ended' && !isLastQuestion && (
                    <Button
                      variant="primary"
                      onClick={() => emitHostAction('next_question')}
                      className="space-x-2"
                    >
                      <SkipForward size={16} />
                      <span>Next Question</span>
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    onClick={() => emitHostAction('end_game')}
                    className="space-x-2 ml-auto"
                  >
                    <Flag size={16} />
                    <span>End Competition</span>
                  </Button>
                </div>
              </Card>
            )}
          </div>

          {/* Live Leaderboard Panel */}
          <div className="lg:col-span-5">
            <Card
              title="Live Standings"
              subtitle="Updates automatically as participants answer"
              footer={
                <div className="flex justify-end">
                  <Link to={`/live/leaderboard/${pin}`} className="text-xs font-semibold text-indigo-400 hover:text-indigo-300">
                    Open Fullscreen Leaderboard →
                  </Link>
                </div>
              }
            >
              <LeaderboardTable
                entries={leaderboard}
                mode="live"
                currentParticipantId={participantId}
                currentUserId={user?._id}
              />
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default LiveCompetition;
