import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Presentation, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';
import Card from '../components/Card';
import Navbar from '../components/Navbar';
import { getHomeRouteForRole } from '../utils/formatters';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    institution: ''
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate(getHomeRouteForRole(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, email, password, confirmPassword, role, institution } = formData;

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all required fields.');
      return;
    }

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const result = await register({
      name: name.trim(),
      email: email.trim(),
      password,
      confirmPassword,
      role,
      institution: institution.trim()
    });
    setIsSubmitting(false);

    if (result.success) {
      navigate(getHomeRouteForRole(result.user.role), { replace: true });
    } else {
      setError(result.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar showSidebarToggle={false} />
      <div className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-lg">
          <div className="text-center mb-7">
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              Create Your Quizify Account
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              Join as a Student or Quiz Creator / Host
            </p>
          </div>

          <Card>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Select Account Role <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, role: 'student' }))}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      formData.role === 'student'
                        ? 'bg-indigo-600/20 border-indigo-500 text-slate-100'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <GraduationCap size={20} className="text-indigo-400 mb-1.5" />
                    <p className="text-sm font-bold">Student</p>
                    <p className="text-[11px] text-slate-400">Attempt quizzes & track progress</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, role: 'host' }))}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      formData.role === 'host'
                        ? 'bg-violet-600/20 border-violet-500 text-slate-100'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Presentation size={20} className="text-violet-400 mb-1.5" />
                    <p className="text-sm font-bold">Quiz Creator / Host</p>
                    <p className="text-[11px] text-slate-400">Build quizzes & host live battles</p>
                  </button>
                </div>
                <p className="flex items-center space-x-1.5 text-[11px] text-slate-500 mt-2">
                  <ShieldAlert size={13} />
                  <span>Administrator accounts are provisioned securely by platform CLI initialization only.</span>
                </p>
              </div>

              <Input
                label="Full Name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Alex Rivera"
                required
              />

              <Input
                label="Email Address"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="alex@university.edu"
                required
              />

              <Input
                label="Institution / Organization (Optional)"
                type="text"
                name="institution"
                value={formData.institution}
                onChange={handleChange}
                placeholder="State University"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Min. 6 characters"
                  required
                />

                <Input
                  label="Confirm Password"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  required
                />
              </div>

              <Button type="submit" className="w-full py-2.5 mt-2" disabled={isSubmitting}>
                {isSubmitting ? 'Creating Account...' : 'Create Account'}
              </Button>
            </form>
          </Card>

          <p className="text-center text-sm text-slate-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
