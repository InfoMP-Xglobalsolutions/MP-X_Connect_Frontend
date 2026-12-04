import React from 'react';
import { useNavigate } from 'react-router-dom';
import SprintClosingReview from '../../components/tasks/SprintClosingReview';

export const SprintClosingPage = () => {
  const navigate = useNavigate();

  return (
    <SprintClosingReview
      onBack={() => navigate('/tasks/sprint')}
      onClosed={() => navigate('/tasks/sprint-close')}
    />
  );
};

export default SprintClosingPage;
