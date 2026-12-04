import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { setSearchQuery } from '../../store/slices/sprintSlice';
import SprintMatrix from '../../components/tasks/SprintMatrix';
import SprintClosingReview from '../../components/tasks/SprintClosingReview';
import { isSprintTask } from '../../utils/helpers';

export const SprintClose = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const reduxTasks = useSelector((state) => state.tasks?.tasks || []);
  const sprintTasks = useMemo(() => (reduxTasks || []).filter(isSprintTask), [reduxTasks]);
  const dispatch = useDispatch();
  const [closingSprintGroup, setClosingSprintGroup] = useState(() => location.state?.sprintGroup || null);

  React.useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const sprintName = searchParams.get('sprint_name') || searchParams.get('sprint_duration') || searchParams.get('search');
    if (sprintName) {
      dispatch(setSearchQuery(sprintName));
    }
  }, [location.search, dispatch]);

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* Top Header - Hidden when viewing sprint closing review */}
      {!closingSprintGroup && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Closed Sprints
            </h1>
          </div>
        </div>
      )}

      {/* When editing a closed sprint, render SprintClosingReview */}
      {closingSprintGroup ? (
        <SprintClosingReview
          sprintGroup={closingSprintGroup}
          onBack={() => setClosingSprintGroup(null)}
          onClosed={() => setClosingSprintGroup(null)}
        />
      ) : (
        /* Unified Enterprise Spreadsheet View for All Closed Sprints */
        <SprintMatrix
          isClosedView={true}
          tasks={sprintTasks}
          onOpenSprintClosing={(sprintGroup) => setClosingSprintGroup(sprintGroup)}
        />
      )}
    </div>
  );
};

export default SprintClose;
