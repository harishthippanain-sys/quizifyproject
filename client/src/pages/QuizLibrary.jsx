import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Filter } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Button from '../components/Button';
import QuizCard from '../components/QuizCard';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

const QuizLibrary = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [subject, setSubject] = useState(searchParams.get('subject') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || '');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [quizzes, setQuizzes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filtersMeta, setFiltersMeta] = useState({ subjects: [], categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/quizzes', {
        params: {
          search: search.trim(),
          subject,
          category,
          difficulty,
          page,
          limit: 9
        }
      });
      setQuizzes(res.data.data.quizzes);
      setPagination(res.data.data.pagination);
      setFiltersMeta(res.data.data.filters);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load quiz library');
    } finally {
      setLoading(false);
    }
  }, [search, subject, category, difficulty, page]);

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  const resetFilters = () => {
    setSearch('');
    setSubject('');
    setCategory('');
    setDifficulty('');
    setPage(1);
    setSearchParams({});
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Quiz Library</h1>
            <p className="text-sm text-slate-400 mt-1">
              Explore {pagination.total} published assessments across subjects and difficulty levels.
            </p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="glass rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Search Quizzes
              </label>
              <SearchBar
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, topic, or description..."
              />
            </div>

            <div className="md:col-span-2">
              <Select
                label="Subject"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setPage(1);
                }}
                placeholder="All Subjects"
                options={(filtersMeta.subjects || []).map((s) => ({ value: s, label: s }))}
              />
            </div>

            <div className="md:col-span-3">
              <Select
                label="Category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                placeholder="All Categories"
                options={(filtersMeta.categories || []).map((c) => ({ value: c, label: c }))}
              />
            </div>

            <div className="md:col-span-2">
              <Select
                label="Difficulty"
                value={difficulty}
                onChange={(e) => {
                  setDifficulty(e.target.value);
                  setPage(1);
                }}
                placeholder="All Levels"
                options={[
                  { value: 'Easy', label: 'Easy' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'Hard', label: 'Hard' }
                ]}
              />
            </div>

            <div className="md:col-span-1 flex justify-end">
              <Button variant="outline" size="md" onClick={resetFilters} className="w-full">
                <Filter size={15} />
              </Button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader size="lg" />
          </div>
        ) : quizzes.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {quizzes.map((quiz) => (
                <QuizCard key={quiz._id} quiz={quiz} />
              ))}
            </div>

            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(newPage) => setPage(newPage)}
            />
          </>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No quizzes match your filters"
            description="Try clearing your search or selecting a different subject or difficulty level."
            actionText="Reset Filters"
            onAction={resetFilters}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default QuizLibrary;
