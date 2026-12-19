import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2 } from '@/icons/pageIcons';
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
  const [selectedDepartment, setSelectedDepartment] = useState(null);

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
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Closed Sprints
            </h1>
            {selectedDepartment && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-cyan-300 border border-primary-200 dark:border-primary-800 text-xs font-bold">
                <Building2 className="w-3.5 h-3.5" />
                {selectedDepartment}
              </span>
            )}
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
          selectedDepartment={selectedDepartment}
          onSelectDepartment={setSelectedDepartment}
        />
      )}
    </div>
  );
};

export default SprintClose;
