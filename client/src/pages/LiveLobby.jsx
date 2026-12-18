import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Radio, Users, Copy, Check, Play, ArrowRight, ShieldAlert } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { connectSocket } from '../services/socket';
import { POLICY_LABELS } from '../utils/formatters';

const getClientId = () => {
  let cid = localStorage.getItem('quizify_client_id');
  if (!cid) {
    cid = `guest_${Math.random().toString(36).slice(2, 11)}`;
    localStorage.setItem('quizify_client_id', cid);
  }
  return cid;
};

const LiveLobby = () => {
  const { pin: routePin } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [pinInput, setPinInput] = useState(routePin || '');
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [game, setGame] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loadingGame, setLoadingGame] = useState(Boolean(routePin));
  const [joining, setJoining] = useState(false);
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  // Track stored participantId for this pin
  const storedParticipantId = routePin
    ? sessionStorage.getItem(`live_participant_${routePin}`)
    : null;

  const isHost = Boolean(
    user && game && (String(game.host?._id || game.host) === String(user._id) || user.role === 'admin')
  );

  // Load game metadata if routePin is present
  useEffect(() => {
    if (!routePin) return;
    let active = true;
    const fetchGame = async () => {
      setLoadingGame(true);
      setError('');
      try {
        const res = await api.get(`/live/${routePin}`);
        if (!active) return;
        const gData = res.data.data;
        setGame(gData);
        setParticipants(gData.leaderboard || []);

        if (gData.status === 'finished') {
          navigate(`/live/leaderboard/${routePin}`, { replace: true });
          return;
        }
        if (
          (gData.status === 'question_active' || gData.status === 'question_ended') &&
          (storedParticipantId || (user && String(gData.host?._id) === String(user._id)))
        ) {
          navigate(`/live/play/${routePin}`, { replace: true });
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Unable to find live competition');
      } finally {
        if (active) setLoadingGame(false);
      }
    };
    fetchGame();
    return () => {
      active = false;
    };
  }, [routePin, storedParticipantId, user, navigate]);

  // Connect Socket.IO when inside lobby for a specific PIN
  useEffect(() => {
    if (!routePin || !game) return;
    if (!isHost && !storedParticipantId) return;

    const socket = connectSocket();

    const onLeaderboardUpdated = (payload) => {
      if (payload.pin === routePin) {
        setParticipants(payload.leaderboard || []);
      }
    };

    const onNewQuestion = (payload) => {
      if (payload.pin === routePin) {
        navigate(`/live/play/${routePin}`);
      }
    };

    const onGameFinished = (payload) => {
      if (payload.pin === routePin) {
        navigate(`/live/leaderboard/${routePin}`);
      }
    };

    socket.on('leaderboard_updated', onLeaderboardUpdated);
    socket.on('new_question', onNewQuestion);
    socket.on('game_finished', onGameFinished);

    if (isHost) {
      socket.emit('create_game', { pin: routePin }, (res) => {
        if (res?.success && res.leaderboard) {
          setParticipants(res.leaderboard);
        }
      });
    } else if (storedParticipantId) {
      socket.emit('join_game', { pin: routePin, participantId: storedParticipantId }, (res) => {
        if (res?.success) {
          setParticipants(res.leaderboard || []);
          if (res.status === 'question_active' || res.status === 'question_ended') {
            navigate(`/live/play/${routePin}`);
          }
        }
      });
    }

    return () => {
      socket.off('leaderboard_updated', onLeaderboardUpdated);
      socket.off('new_question', onNewQuestion);
      socket.off('game_finished', onGameFinished);
    };
  }, [routePin, game, isHost, storedParticipantId, navigate]);

  const handlePinLookup = (e) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setError('Please enter a valid 6-digit numeric PIN.');
      return;
    }
    navigate(`/live/join/${cleaned}`);
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setJoining(true);
    try {
      const res = await api.post('/live/join', {
        pin: routePin,
        displayName: displayName.trim() || user?.name || '',
        clientId: getClientId()
      });
      const participant = res.data.data.participant;
      sessionStorage.setItem(`live_participant_${routePin}`, participant._id);
      sessionStorage.setItem(`live_participant_name_${routePin}`, participant.displayName);

      if (res.data.data.game.status === 'question_active' || res.data.data.game.status === 'question_ended') {
        navigate(`/live/play/${routePin}`);
      } else {
        navigate(`/live/lobby/${routePin}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to join competition');
    } finally {
      setJoining(false);
    }
  };

  const handleStartCompetition = () => {
    setStarting(true);
    setError('');
    const socket = connectSocket();
    socket.emit('start_game', { pin: routePin }, (res) => {
      setStarting(false);
      if (res?.success) {
        navigate(`/live/play/${routePin}`);
      } else {
        setError(res?.message || 'Failed to start competition');
      }
    });
  };

  const inviteUrl = routePin ? `${window.location.origin}/live/join/${routePin}` : '';

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loadingGame) {
    return (
      <DashboardLayout hideSidebar={!user}>
        <div className="flex h-80 items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  // Case 1: No PIN in URL -> Enter 6-digit PIN screen
  if (!routePin) {
    return (
      <DashboardLayout hideSidebar={!user}>
        <div className="max-w-xl mx-auto py-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex h-14 w-14 rounded-2xl bg-violet-500/15 border border-violet-500/30 items-center justify-center text-violet-300 mb-2">
              <Radio size={28} />
            </div>
            <h1 className="text-3xl font-extrabold text-slate-100">Live Quiz Arena</h1>
            <p className="text-sm text-slate-400">
              Enter a 6-digit competition PIN shared by your host to join in real time.
            </p>
          </div>

          <Card>
            <form onSubmit={handlePinLookup} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  6-Digit Game PIN
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, ''));
                    if (error) setError('');
                  }}
                  placeholder="123456"
                  className="w-full bg-slate-900 border border-slate-700 focus:ring-2 focus:ring-indigo-500 rounded-xl px-4 py-4 text-center text-3xl font-mono font-extrabold tracking-[0.35em] text-slate-100 placeholder-slate-600 focus:outline-none"
                />
              </div>

              <Button type="submit" size="lg" className="w-full space-x-2">
                <span>Find Competition</span>
                <ArrowRight size={18} />
              </Button>
            </form>
          </Card>

          {(user?.role === 'host' || user?.role === 'admin') && (
            <div className="text-center">
              <Link to="/host/quizzes" className="text-sm font-semibold text-indigo-400 hover:text-indigo-300">
                Or launch a new live competition from your quizzes →
              </Link>
            </div>
          )}
        </div>
      </DashboardLayout>
    );
  }

  // Case 2: Join confirmation screen (participant hasn't joined this PIN yet & isn't the host)
  if (game && !isHost && !storedParticipantId) {
    const requiresSignIn = game.participationPolicy !== 'unlimited_guest' && !user;

    return (
      <DashboardLayout hideSidebar={!user}>
        <div className="max-w-lg mx-auto py-8 space-y-6">
          <Card>
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <Badge variant="primary">PIN {game.pin}</Badge>
                <h1 className="text-2xl font-extrabold text-slate-100">{game.title}</h1>
                <p className="text-xs text-slate-400">
                  Hosted by {game.host?.name || 'Quizify Host'} • {game.totalQuestions} Questions •{' '}
                  {game.questionTimeLimit}s per question
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-300">
                <strong>Participation Policy:</strong>{' '}
                {POLICY_LABELS[game.participationPolicy] || game.participationPolicy}
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              {requiresSignIn ? (
                <div className="space-y-3 text-center">
                  <div className="flex items-center justify-center space-x-2 text-amber-400 text-xs bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl">
                    <ShieldAlert size={16} />
                    <span>Sign-in is required to enforce attempt limits for this competition.</span>
                  </div>
                  <Link to="/login" state={{ from: `/live/join/${game.pin}` }}>
                    <Button className="w-full">Sign In to Join</Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleJoinSubmit} className="space-y-4">
                  <Input
                    label="Display Name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your display name"
                    required
                  />
                  <Button type="submit" size="lg" className="w-full" disabled={joining}>
                    {joining ? 'Joining Room...' : 'Join Waiting Room'}
                  </Button>
                </form>
              )}
            </div>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Case 3: Active Waiting Room (Host OR Joined Participant)
  return (
    <DashboardLayout hideSidebar={!user}>
      <div className="max-w-4xl mx-auto space-y-6">
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {game ? (
          <>
            <Card>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Badge variant="success">Lobby Open</Badge>
                    <Badge variant="secondary">{game.totalQuestions} Questions</Badge>
                    <Badge variant="info">{game.questionTimeLimit}s / question</Badge>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">{game.title}</h1>
                  <p className="text-xs text-slate-400">
                    {POLICY_LABELS[game.participationPolicy]}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-center min-w-[190px]">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-300">
                    Game PIN
                  </p>
                  <p className="text-4xl font-mono font-extrabold text-white tracking-[0.2em] mt-1">
                    {game.pin}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-2 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2 flex-1 min-w-0">
                  <span className="text-xs text-slate-400 truncate flex-1 font-mono">{inviteUrl}</span>
                  <Button variant="outline" size="sm" onClick={copyInviteLink} className="shrink-0 space-x-1">
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy Invite'}</span>
                  </Button>
                </div>

                {isHost && (
                  <Button
                    size="lg"
                    variant="success"
                    onClick={handleStartCompetition}
                    disabled={starting}
                    className="space-x-2 shrink-0"
                  >
                    <Play size={18} />
                    <span>{starting ? 'Starting...' : 'Start Competition'}</span>
                  </Button>
                )}
              </div>
            </Card>

            <Card
              title={`Waiting Room (${participants.length} Participant${participants.length !== 1 ? 's' : ''})`}
              subtitle={
                isHost
                  ? 'Participants appear here in real time as they join with the PIN.'
                  : 'Waiting for the host to start the competition...'
              }
            >
              {participants.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {participants.map((p) => (
                    <div
                      key={p.participantId}
                      className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center space-x-2.5"
                    >
                      <div className="h-8 w-8 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                        {p.displayName?.[0]?.toUpperCase() || 'P'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-100 truncate">{p.displayName}</p>
                        <p className="text-[11px] text-emerald-400">
                          {p.isConnected ? 'Ready' : 'Reconnecting'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-slate-400 space-y-2">
                  <Users size={30} className="mx-auto text-slate-600" />
                  <p className="text-sm">No participants have joined yet. Share the 6-digit PIN or invite link!</p>
                </div>
              )}
            </Card>
          </>
        ) : (
          <Card>
            <div className="text-center py-8 space-y-3">
              <p className="text-slate-300">Could not load this live competition.</p>
              <Link to="/live">
                <Button>Return to Live Arena</Button>
              </Link>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default LiveLobby;
