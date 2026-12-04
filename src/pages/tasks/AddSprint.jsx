import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { AddSprintPlanView } from '../../components/tasks/AddSprintPlanView';
import { taskService } from '../../services/taskService';
import { setTasks } from '../../store/slices/taskSlice';

export const AddSprint = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const tasks = useSelector((state) => state.tasks?.tasks || []);
  const fetchedRef = React.useRef(false);

  useEffect(() => {
    if (fetchedRef.current) return;
    if (!tasks || tasks.length === 0) {
      fetchedRef.current = true;
      taskService.getTasks({}, { forceRefresh: true }).then((data) => {
        if (data) dispatch(setTasks(data));
      }).catch(console.error);
    }
  }, [dispatch, tasks]);

  return (
    <div className="w-full space-y-4 animate-fade-in">
      <AddSprintPlanView
        onBack={() => navigate('/tasks/sprint')}
        onSuccess={() => navigate('/tasks/sprint')}
        existingTasks={tasks}
      />
    </div>
  );
};

export default AddSprint;
