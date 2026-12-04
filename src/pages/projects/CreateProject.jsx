import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import ProjectForm from '../../components/projects/ProjectForm';
import SendProjectMailModal from '../../components/projects/SendProjectMailModal';
import { addProject, updateProject } from '../../store/slices/projectSlice';
import { projectService } from '../../services/projectService';

export const CreateProject = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [createdProject, setCreatedProject] = useState(null);
  const [isMailModalOpen, setIsMailModalOpen] = useState(false);

  const handleSubmit = async (data) => {
    try {
      let result;
      if (createdProject) {
        const targetId = createdProject.rawId || createdProject.id || data.id;
        result = await projectService.updateProject(targetId, data);
        dispatch(updateProject(result));
      } else {
        result = await projectService.createProject(data);
        dispatch(addProject(result));
      }
      setCreatedProject(result);
      setIsMailModalOpen(true);
    } catch (error) {
      console.error('Failed to save project:', error);
      alert(error.message || 'Failed to save project');
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 animate-fade-in pb-12">
      <div>
        <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          {createdProject ? 'Edit Project Specification' : 'Launch New Project Initiative'}
        </h1>
      </div>

      <ProjectForm
        initialData={createdProject}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/projects')}
      />

      <SendProjectMailModal
        isOpen={isMailModalOpen}
        onClose={() => {
          setIsMailModalOpen(false);
          navigate('/projects');
        }}
        project={createdProject}
        onComplete={() => navigate('/projects')}
        onBack={() => {
          setIsMailModalOpen(false);
        }}
      />
    </div>
  );
};

export default CreateProject;
