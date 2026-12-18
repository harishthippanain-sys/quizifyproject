import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Zap,
  Radio,
  BarChart3,
  ShieldCheck,
  Award,
  ArrowRight,
  BookOpen,
  Users
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../utils/formatters';

const Landing = () => {
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleQuickJoin = (e) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setPinError('Enter a valid 6-digit game PIN');
      return;
    }
    navigate(`/live/join/${cleaned}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar showSidebarToggle={false} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 md:pt-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                <Zap size={14} />
                <span>Full-Stack MERN Learning & Real-Time Competition Platform</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-100 leading-[1.1]">
                Master Concepts with{' '}
                <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-sky-400 bg-clip-text text-transparent">
                  Interactive Quizzes
                </span>{' '}
                & Live Battles
              </h1>

              <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed">
                Quizify empowers students, educators, and institutions with automated quiz grading,
                deep performance analytics, role-based studios, and Socket.IO multiplayer competitions.
              </p>

              <div className="flex flex-wrap gap-3.5 pt-2">
                {user ? (
                  <Link to={getHomeRouteForRole(user.role)}>
                    <Button size="lg" className="space-x-2">
                      <span>Go to Dashboard</span>
                      <ArrowRight size={18} />
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/register">
                      <Button size="lg" className="space-x-2">
                        <span>Create Free Account</span>
                        <ArrowRight size={18} />
                      </Button>
                    </Link>
                    <Link to="/quizzes">
                      <Button variant="outline" size="lg" className="space-x-2">
                        <BookOpen size={18} />
                        <span>Browse Quiz Library</span>
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Live PIN Quick Join Card */}
            <div className="lg:col-span-5">
              <div className="glass rounded-3xl p-6 sm:p-8 shadow-2xl border border-indigo-500/20 relative overflow-hidden">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="h-11 w-11 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                    <Radio size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-100">Join a Live Quiz</h2>
                    <p className="text-xs text-slate-400">Enter your host’s 6-digit competition PIN</p>
                  </div>
                </div>

                <form onSubmit={handleQuickJoin} className="space-y-4 mt-5">
                  <div>
                    <input
                      type="text"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => {
                        setPin(e.target.value.replace(/\D/g, ''));
                        if (pinError) setPinError('');
                      }}
                      placeholder="e.g. 482910"
                      className="w-full bg-slate-900/80 border border-slate-700 focus:ring-2 focus:ring-indigo-500 rounded-xl px-4 py-3.5 text-center text-2xl font-mono font-bold tracking-[0.35em] text-slate-100 placeholder-slate-600 focus:outline-none"
                    />
                    {pinError && <p className="text-xs text-red-400 mt-1.5">{pinError}</p>}
                  </div>
                  <Button type="submit" size="lg" className="w-full space-x-2">
                    <span>Enter Live Arena</span>
                    <ArrowRight size={17} />
                  </Button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                  <span>Server-authoritative timers</span>
                  <span>•</span>
                  <span>Live Socket.IO rankings</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Award,
                title: 'Automated Evaluation',
                desc: 'Secure server-side answer verification, instant scoring, percentage breakdown, and optional review.'
              },
              {
                icon: Radio,
                title: 'Real-Time Live Games',
                desc: 'Host live 6-digit PIN competitions with Socket.IO, synchronized timers, and attempt policies.'
              },
              {
                icon: BarChart3,
                title: 'Performance Analytics',
                desc: 'Track score trends, subject-wise accuracy, attempt history, and personal leaderboard rank.'
              },
              {
                icon: ShieldCheck,
                title: 'Role-Based Studio',
                desc: 'Dedicated workspaces for Students, Quiz Creators / Hosts, and Platform Administrators.'
              }
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="glass rounded-2xl p-6 space-y-3 hover:border-indigo-500/30 transition-all">
                  <div className="h-11 w-11 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-300">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-100">{feat.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Quizify — Interactive Quiz & Learning Management Platform</span>
          <div className="flex items-center space-x-4">
            <Link to="/quizzes" className="hover:text-slate-300">Quiz Library</Link>
            <Link to="/leaderboard" className="hover:text-slate-300">Leaderboard</Link>
            <Link to="/live" className="hover:text-slate-300">Live Arena</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
