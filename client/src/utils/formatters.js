export const formatDurationSeconds = (seconds = 0) => {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const formatDateTime = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const getDifficultyVariant = (difficulty) => {
  if (difficulty === 'Easy') return 'success';
  if (difficulty === 'Hard') return 'danger';
  return 'warning';
};

export const getStatusVariant = (status) => {
  if (status === 'Excellent') return 'success';
  if (status === 'Good') return 'primary';
  if (status === 'Average') return 'warning';
  return 'danger';
};

export const getRoleLabel = (role) => {
  if (role === 'host') return 'Quiz Creator / Host';
  if (role === 'admin') return 'Administrator';
  return 'Student';
};

export const getHomeRouteForRole = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'host') return '/host/dashboard';
  return '/dashboard';
};

export const POLICY_LABELS = {
  unlimited_guest: 'Unlimited Guest Participation',
  one_attempt: '1 Attempt Per Participant (Sign-In Required)',
  two_attempts: '2 Attempts Per Participant (Sign-In Required)'
};

export const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
