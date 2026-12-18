import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../utils/formatters';

const NotFound = () => {
  const { user } = useAuth();
  const target = user ? getHomeRouteForRole(user.role) : '/';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
      <div className="p-4 bg-slate-900/60 rounded-full text-indigo-400 mb-6 ring-8 ring-slate-900/30 border border-slate-800">
        <AlertCircle size={48} />
      </div>
      <h1 className="text-4xl font-extrabold text-slate-100 tracking-tight mb-2">
        404 — Page Not Found
      </h1>
      <p className="text-slate-400 text-sm max-w-sm mb-8 leading-relaxed">
        The Quizify page you are looking for does not exist or has been moved.
      </p>
      <Link to={target}>
        <Button>{user ? 'Back to Dashboard' : 'Back to Home'}</Button>
      </Link>
    </div>
  );
};

export default NotFound;
