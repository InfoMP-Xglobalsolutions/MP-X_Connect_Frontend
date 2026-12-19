import React from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';



import { ArrowLeft, Archive, CalendarDays, FileText, MessageSquare, Send, Upload, UserRound, ShieldCheck, Wallet, IndianRupee, Download, Calculator, UserPlus, Plus, Eye, FolderKanban, AlertTriangle, Trash2, MoreVertical, X, XCircle, RefreshCw } from '@/icons/pageIcons';



import ProjectTeam from '../../components/projects/ProjectTeam';



import AssignTeamModal from '../../components/projects/AssignTeamModal';



import SendTeamMailModal from '../../components/projects/SendTeamMailModal';



import Badge from '../../components/common/Badge';



import Button from '../../components/common/Button';



import Modal from '../../components/common/Modal';



import ConfirmDialog from '../../components/common/ConfirmDialog';



import Dropdown from '../../components/common/Dropdown';



import Input from '../../components/common/Input';



import Select from '../../components/common/Select';



import { formatCurrency } from '../../utils/formatCurrency';



import { setProjects, updateProject, deleteProject } from '../../store/slices/projectSlice';



import { setTasks, deleteTasksByProject } from '../../store/slices/taskSlice';



import { addNotification } from '../../store/slices/notificationSlice';







import { projectService, normalizeProjectFromBackend, isSameProjectId } from '../../services/projectService';



import { taskService, toFrontendStatus } from '../../services/taskService';



import { employeeService } from '../../services/employeeService';



import { exportProjectPDF } from '../../utils/exportProjectPDF';



import MPXLetterheadPad from '../../components/reports/MPXLetterheadPad';



import { isDesignatedProjectLead, isProjectTeamMember, getPriorityBadgeProps, isUserAssignedToProject, ensureValidDownloadUrl, deduplicateComments, parseCommentData, resolveCommentImageUrl, calculateProjectOverallProgress, isTaskMatchingMember, getTaskProgressPercentage, getKanbanBoardColumns, normalizeTaskStatusId, getKanbanColumnCardStyle, deduplicateTasks, canUserCommentOnProject } from '../../utils/helpers';



import ReviewerSearchSelect from '../../components/projects/ReviewerSearchSelect';



import ProjectCommentSection from '../../components/projects/ProjectCommentSection';



import PageSkeleton from '../../components/common/PageSkeleton';



import ProjectAnalyticsCharts from '../../components/projects/ProjectAnalyticsCharts';

const DocxViewer = React.lazy(() => import('../../components/common/DocxViewer'));
const ExcelViewer = React.lazy(() => import('../../components/common/ExcelViewer'));



import { useAuth } from '../../hooks/useAuth';



import { usePermissions } from '../../context/PermissionContext';







const TextDocumentViewer = ({ targetUrl, docName }) => {



  const [content, setContent] = React.useState('');



  const [loading, setLoading] = React.useState(true);







  React.useEffect(() => {



    let isCancelled = false;



    setLoading(true);



    fetch(targetUrl)



      .then((res) => res.text())



      .then((text) => {



        if (!isCancelled) {



          setContent(text);



          setLoading(false);



        }



      })



      .catch((err) => {



        if (!isCancelled) {



          setContent('Unable to load document text content.');



          setLoading(false);



        }



      });



    return () => { isCancelled = true; };



  }, [targetUrl]);







  if (loading) {



    return (



      <div className="py-12 text-center text-slate-400 space-y-2">



        <FileText className="w-8 h-8 animate-pulse mx-auto text-primary-500" />



        <p className="text-xs font-semibold">Loading document content...</p>



      </div>



    );



  }







  return (



    <div className="p-4 bg-slate-950 rounded-xl overflow-auto max-h-[400px]">



      <pre className="text-xs font-mono text-emerald-400 whitespace-pre-wrap leading-relaxed">



        {content || '(Empty Document)'}



      </pre>



    </div>



  );



};







const ZipArchiveViewer = ({ targetUrl, docName = 'ZIP Archive', docSize = '', onDownloadFull }) => {



  const [zipFiles, setZipFiles] = React.useState([]);



  const [selectedFile, setSelectedFile] = React.useState(null);



  const [fileContent, setFileContent] = React.useState(null);



  const [isLoading, setIsLoading] = React.useState(true);



  const [error, setError] = React.useState(null);







  React.useEffect(() => {



    let isCancelled = false;



    setIsLoading(true);



    setError(null);







    const loadZip = async () => {



      try {



        if (!targetUrl || targetUrl === '#') throw new Error('Invalid archive URL');



        let buffer;



        if (targetUrl.startsWith('data:') || targetUrl.startsWith('blob:')) {



          const res = await fetch(targetUrl);



          buffer = await res.arrayBuffer();



        } else {



          const res = await fetch(targetUrl);



          if (!res.ok) throw new Error(`HTTP ${res.status} when fetching ZIP file`);



          buffer = await res.arrayBuffer();



        }







        const { default: JSZip } = await import('jszip');
        const zip = await JSZip.loadAsync(buffer);



        const entries = [];



        zip.forEach((relativePath, entry) => {



          entries.push({



            path: relativePath,



            name: relativePath.split('/').filter(Boolean).pop() || relativePath,



            isDir: entry.dir,



            entry,



          });



        });







        if (!isCancelled) {



          setZipFiles(entries);



          const firstNonDir = entries.find((e) => !e.isDir);



          if (firstNonDir) {



            handleSelectEntry(firstNonDir);



          }



          setIsLoading(false);



        }



      } catch (err) {



        if (!isCancelled) {



          console.error('ZIP inspection notice:', err);



          setError('Archive inspector available for full download');



          setIsLoading(false);



        }



      }



    };







    loadZip();



    return () => { isCancelled = true; };



  }, [targetUrl]);







  const handleSelectEntry = async (item) => {



    setSelectedFile(item);



    if (item.isDir) {



      setFileContent(null);



      return;



    }







    try {



      const ext = item.name.split('.').pop()?.toLowerCase() || '';



      const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];



      const textExts = ['txt', 'py', 'js', 'jsx', 'ts', 'tsx', 'json', 'md', 'html', 'css', 'sql', 'csv', 'log', 'xml', 'yaml', 'yml', 'env', 'sh', 'bat', 'h', 'c', 'cpp', 'java', 'cs', 'php', 'rb'];







      if (ext === 'docx' || ext === 'doc') {



        const arrayBuf = await item.entry.async('arraybuffer');



        setFileContent({ type: 'docx', buffer: arrayBuf });



      } else if (['xlsx', 'xls'].includes(ext)) {



        const arrayBuf = await item.entry.async('arraybuffer');



        setFileContent({ type: 'excel', buffer: arrayBuf });



      } else if (imageExts.includes(ext)) {



        const b64 = await item.entry.async('base64');



        const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;



        setFileContent({ type: 'image', data: `data:${mime};base64,${b64}` });



      } else if (textExts.includes(ext) || ext === '') {



        const str = await item.entry.async('string');



        setFileContent({ type: 'text', text: str });



      } else if (ext === 'pdf') {



        const blob = await item.entry.async('blob');



        const url = URL.createObjectURL(blob);



        setFileContent({ type: 'pdf', data: url });



      } else {



        try {



          const str = await item.entry.async('string');



          if (str && !/[\x00-\x08\x0E-\x1F]/.test(str.slice(0, 500))) {



            setFileContent({ type: 'text', text: str });



          } else {



            setFileContent({ type: 'binary' });



          }



        } catch {



          setFileContent({ type: 'binary' });



        }



      }



    } catch (err) {



      console.error('Error reading ZIP entry content:', err);



      setFileContent({ type: 'error', text: 'Error reading file content.' });



    }



  };







  const handleDownloadSingleFile = async () => {



    if (!selectedFile || selectedFile.isDir) return;



    try {



      const blob = await selectedFile.entry.async('blob');



      const url = URL.createObjectURL(blob);



      const link = document.createElement('a');



      link.href = url;



      link.download = selectedFile.name;



      document.body.appendChild(link);



      link.click();



      document.body.removeChild(link);



      URL.revokeObjectURL(url);



    } catch (err) {



      alert('Failed to download selected file');



    }



  };







  if (isLoading) {



    return (



      <div className="py-16 text-center text-slate-400 space-y-2">



        <FileText className="w-9 h-9 animate-pulse mx-auto text-primary-500" />



        <p className="text-xs font-semibold">Extracting and reading ZIP archive contents...</p>



      </div>



    );



  }







  if (error || zipFiles.length === 0) {



    return (



      <div className="p-8 text-center bg-slate-900 text-slate-200 rounded-xl space-y-4 border border-slate-800">



        <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center text-cyan-400">



          <Archive className="w-8 h-8" />



        </div>



        <div className="space-y-1.5 max-w-md mx-auto">



          <h3 className="text-sm font-medium text-white">{docName}</h3>



          <p className="text-xs text-slate-400 font-medium">



            {docSize ? `File Size: ${docSize} • ` : ''}Compressed ZIP Archive Document



          </p>



          <p className="text-xs text-slate-400 pt-1">



            This archive file is stored and ready for complete access. Click the button below to download the full archive file.



          </p>



        </div>



        <div className="pt-2">



          <Button variant="primary" size="md" icon={Download} onClick={onDownloadFull}>



            Download Full ZIP Archive



          </Button>



        </div>



      </div>



    );



  }







  return (



    <div className="space-y-3">



      {/* Archive Header Banner */}



      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">



        <div className="flex items-center gap-2 text-slate-300">



          <Archive className="w-4 h-4 text-amber-400 shrink-0" />



          <span className="font-bold text-white">ZIP Archive Explorer</span>



          <span className="text-slate-500">•</span>



          <span className="text-slate-400">{zipFiles.filter((f) => !f.isDir).length} files included</span>



        </div>



        {onDownloadFull && (



          <Button variant="outline" size="sm" icon={Download} onClick={onDownloadFull}>



            Download Entire ZIP



          </Button>



        )}



      </div>







      <div className="grid grid-cols-1 md:grid-cols-12 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden min-h-[500px] max-h-[640px]">



        {/* Directory / Files List (4 cols) */}



        <div className="md:col-span-4 bg-slate-50 dark:bg-slate-900/90 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-3 space-y-2 overflow-y-auto max-h-[640px]">



          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">



            <span>Archive Contents ({zipFiles.length})</span>



          </div>



          <div className="space-y-1">



            {zipFiles.map((item, i) => {



              const itemExt = item.name.split('.').pop()?.toLowerCase() || '';



              const isSelected = selectedFile?.path === item.path;







              return (



                <button



                  key={i}



                  type="button"



                  onClick={() => handleSelectEntry(item)}



                  className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl text-xs text-left transition-all ${isSelected



                      ? 'bg-primary-600 text-white font-bold shadow-xs'



                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800/80'



                    }`}



                >



                  <div className="flex items-center gap-2 min-w-0">



                    <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />



                    <span className="truncate">{item.path}</span>



                  </div>



                  {item.isDir && <span className="text-[10px] opacity-70 shrink-0">[Folder]</span>}



                </button>



              );



            })}



          </div>



        </div>







        {/* Selected File Content Viewer (8 cols) */}



        <div className="md:col-span-8 bg-slate-950 p-4 flex flex-col justify-between overflow-y-auto max-h-[640px]">



          {selectedFile ? (



            <div className="space-y-3 flex-1 flex flex-col min-h-0">



              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">



                <span className="font-mono font-bold text-cyan-400 truncate">{selectedFile.path}</span>



                {!selectedFile.isDir && (



                  <button



                    type="button"



                    onClick={handleDownloadSingleFile}



                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-white flex items-center gap-1.5 shrink-0 transition-colors shadow-2xs"



                  >



                    <Download className="w-3 h-3 text-cyan-400" /> Save File



                  </button>



                )}



              </div>







              <div className="flex-1 overflow-auto pt-1">



                {fileContent?.type === 'docx' ? (
                  <React.Suspense fallback={<div className="p-6 text-center text-sm text-slate-400">Loading document preview...</div>}>
                    <DocxViewer
                      arrayBuffer={fileContent.buffer}
                      docName={selectedFile.name}
                      onDownload={handleDownloadSingleFile}
                      isCompact={true}
                    />
                  </React.Suspense>
                ) : fileContent?.type === 'excel' ? (
                  <React.Suspense fallback={<div className="p-6 text-center text-sm text-slate-400">Loading spreadsheet preview...</div>}>
                    <ExcelViewer
                      arrayBuffer={fileContent.buffer}
                      docName={selectedFile.name}
                      onDownload={handleDownloadSingleFile}
                    />
                  </React.Suspense>



                ) : fileContent?.type === 'text' ? (



                  <pre className="text-xs font-mono text-emerald-400 whitespace-pre-wrap leading-relaxed p-4 bg-slate-900 rounded-xl max-h-[480px] overflow-auto border border-slate-800">



                    {fileContent.text || '(Empty file)'}



                  </pre>



                ) : fileContent?.type === 'image' ? (



                  <div className="flex flex-col items-center justify-center p-4 bg-slate-900 rounded-xl min-h-[300px] border border-slate-800">



                    <img src={fileContent.data} alt={selectedFile.name} className="max-h-[440px] max-w-full object-contain rounded-lg shadow-md" />



                  </div>



                ) : fileContent?.type === 'pdf' ? (



                  <iframe src={fileContent.data} title={selectedFile.name} className="w-full h-[500px] rounded-xl bg-white border-0" />



                ) : (



                  <div className="py-16 text-center text-slate-400 space-y-3">



                    <FileText className="w-10 h-10 mx-auto text-slate-500" />



                    <p className="text-xs">Compressed file: <strong className="text-white">{selectedFile.name}</strong></p>



                    <div className="pt-2">



                      <Button variant="primary" size="sm" icon={Download} onClick={handleDownloadSingleFile}>



                        Download {selectedFile.name}



                      </Button>



                    </div>



                  </div>



                )}



              </div>



            </div>



          ) : (



            <div className="py-20 text-center text-slate-500 text-xs">Select a file from the list to view its contents.</div>



          )}



        </div>



      </div>



    </div>



  );



};







const parseDate = (value) => {



  if (!value) return null;



  const date = new Date(value);



  return Number.isNaN(date.getTime()) ? null : date;



};







const defaultTimeTaken = (startDate) => {



  const start = parseDate(startDate);



  if (!start) return '';



  const days = Math.max(0, Math.round((Date.now() - start.getTime()) / 86400000));



  return `${days} day${days === 1 ? '' : 's'}`;



};







const findMatchingProject = (projList, targetId) => {



  if (!Array.isArray(projList) || !targetId) return null;



  const cleanTarget = String(targetId).trim().toLowerCase();



  const digitsOnly = cleanTarget.replace(/\D/g, '');







  return projList.find((p) => {



    if (!p) return false;



    const pId = String(p.project_id || p.id || p.rawId || '').trim().toLowerCase();



    const pTitle = String(p.title || p.project_title || '').trim().toLowerCase();



    const pDigits = pId.replace(/\D/g, '');







    if (pId === cleanTarget) return true;



    if (pTitle === cleanTarget) return true;



    if (digitsOnly && pDigits && parseInt(digitsOnly, 10) === parseInt(pDigits, 10)) return true;



    if (cleanTarget.length > 2 && (pTitle.includes(cleanTarget) || cleanTarget.includes(pTitle))) return true;



    return false;



  });



};







const isTaskDeleted = (taskId) => {
  if (!taskId) return false;
  try {
    const deletedStr = localStorage.getItem('mpx_deleted_task_ids');
    if (!deletedStr) return false;
    const deletedList = JSON.parse(deletedStr);
    if (!Array.isArray(deletedList)) return false;
    const sId = String(taskId).trim().toLowerCase();
    return deletedList.some((d) => String(d).trim().toLowerCase() === sId);
  } catch {
    return false;
  }
};

const getTasksStorageKey = (projId) => {
  if (!projId) return null;
  const digits = String(projId).replace(/[^0-9]/g, '');
  return digits ? `mpx_project_tasks_prj_${digits}` : `mpx_project_tasks_${String(projId).toLowerCase()}`;
};

const getCachedProjectTasks = (projId) => {
  try {
    const key = getTasksStorageKey(projId);
    if (!key) return [];
    const stored = localStorage.getItem(key);
    const list = stored ? JSON.parse(stored) : [];
    return deduplicateTasks(list.filter((t) => !isTaskDeleted(t.id || t.task_id || t.rawId)));
  } catch (e) {
    return [];
  }
};

const saveCachedProjectTasks = (projId, tasksList) => {
  try {
    const key = getTasksStorageKey(projId);
    if (key && Array.isArray(tasksList)) {
      const nonDeleted = deduplicateTasks(tasksList.filter((t) => !isTaskDeleted(t.id || t.task_id || t.rawId)));
      localStorage.setItem(key, JSON.stringify(nonDeleted));
    }
  } catch (e) { }
};

const mergeProjectTasks = (remoteList, cachedList) => {
  const map = new Map();
  const sigMap = new Map();

  const add = (t) => {
    if (!t) return;
    const key = t.id || t.task_id || t.rawId;
    if (key && isTaskDeleted(key)) return;

    const title = String(t.title || t.task_title || '').trim().toLowerCase();
    const proj = String(t.projectName || t.project_association || t.projectId || t.project_id || '').trim().toLowerCase();
    const assignee = String(t.assignee || t.assigned_employee || t.employee || '').trim().toLowerCase();
    const sig = title ? `${title}::${proj}::${assignee}` : null;

    if (key && map.has(String(key))) {
      const existing = map.get(String(key));
      map.set(String(key), { ...existing, ...t });
      return;
    }
    if (sig && sigMap.has(sig)) {
      const existing = sigMap.get(sig);
      sigMap.set(sig, { ...existing, ...t });
      return;
    }

    if (key) map.set(String(key), t);
    if (sig) sigMap.set(sig, t);
  };

  for (const t of (remoteList || [])) add(t);
  for (const t of (cachedList || [])) add(t);

  const seen = new Set();
  const result = [];
  for (const t of map.values()) {
    if (!seen.has(t)) {
      seen.add(t);
      result.push(t);
    }
  }
  for (const t of sigMap.values()) {
    if (!seen.has(t)) {
      seen.add(t);
      result.push(t);
    }
  }
  return deduplicateTasks(result);
};

const isTaskForProject = (task, activeProj, rawId) => {
  if (!task) return false;
  const tId = task.id || task.task_id || task.rawId;
  if (tId && isTaskDeleted(tId)) return false;

  const validTitles = [
    activeProj?.title,
    activeProj?.project_title,
    activeProj?.name,
  ].filter(Boolean).map((s) => String(s).toLowerCase().trim());

  const validIds = [
    activeProj?.id,
    activeProj?.project_id,
    activeProj?.rawId,
    rawId,
  ].filter(Boolean).map((s) => String(s).toLowerCase().trim());

  // 1. Check task_id prefix (e.g. PRJ-002-TSK-01 matches PRJ-002, MPX-PRJ-002, or 2)
  const rawTaskId = String(task.task_id || task.id || '').toLowerCase().trim();
  const idPrefixMatch = rawTaskId.match(/^(?:mpx-)?prj-(\d+)/i);
  if (idPrefixMatch) {
    const taskProjDigits = idPrefixMatch[1].replace(/^0+/, '');
    for (const pid of validIds) {
      const pidDigits = pid.replace(/[^0-9]/g, '').replace(/^0+/, '');
      if (pidDigits && taskProjDigits && pidDigits === taskProjDigits) return true;
    }
  }

  // 2. Check task's explicit project fields
  const tProject = String(
    task.projectName ||
    task.project_association ||
    task.projectId ||
    task.project_id ||
    task.project ||
    ''
  ).toLowerCase().trim();

  if (!tProject) return false;

  for (const pid of validIds) {
    if (tProject === pid) return true;
    const isIdLike = /^(?:mpx-)?(?:prj-)?\d+$/i.test(tProject);
    const pidDigits = pid.replace(/[^0-9]/g, '').replace(/^0+/, '');
    const tDigits = tProject.replace(/[^0-9]/g, '').replace(/^0+/, '');
    if (isIdLike && pidDigits && tDigits && pidDigits === tDigits) return true;
  }

  for (const pt of validTitles) {
    if (tProject === pt) return true;
    const tClean = tProject.replace(/[^a-z0-9]/g, '');
    const ptClean = pt.replace(/[^a-z0-9]/g, '');
    if (tClean && ptClean) {
      if (tClean === ptClean) return true;
      if (ptClean.length >= 4 && (tClean.includes(ptClean) || ptClean.includes(tClean))) return true;
    }
  }

  return false;
};

export const ProjectDetails = () => {



  const { id } = useParams();



  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const isTeamTab = searchParams.get('tab') === 'team' || location.hash === '#team';
    if (isTeamTab) {
      setTimeout(() => {
        const teamEl = document.getElementById('project-team-section');
        if (teamEl) {
          teamEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 350);
    }
  }, [location.search, location.hash]);
  const dispatch = useDispatch();



  const projects = useSelector((state) => state.projects.projects);



  const reduxExisting = React.useMemo(() => findMatchingProject(projects, id), [projects, id]);



  const [projectData, setProjectData] = React.useState(() => reduxExisting || null);



  const rawProject = projectData || reduxExisting || findMatchingProject(projects, id);



  const project = React.useMemo(() => (rawProject ? normalizeProjectFromBackend(rawProject) : null), [rawProject]);



  const projectId = project?.project_id || project?.rawId || project?.id || id;



  const { user } = useAuth();



  const { hasPermission } = usePermissions();



  const [comments, setComments] = React.useState([]);



  const [documents, setDocuments] = React.useState([]);



  const [activeDocTab, setActiveDocTab] = React.useState('client'); // 'client' | 'team'



  const [commentType, setCommentType] = React.useState('status');



  const [commentMessage, setCommentMessage] = React.useState('');



  const [isPostingComment, setIsPostingComment] = React.useState(false);



  const [isUploading, setIsUploading] = React.useState(false);



  const [isCloseModalOpen, setIsCloseModalOpen] = React.useState(false);



  const [isClosing, setIsClosing] = React.useState(false);



  const [closeForm, setCloseForm] = React.useState({



    spent: '',



    timeTaken: '',



    progress: 100,



    comments: '',



  });



  const [isBudgetModalOpen, setIsBudgetModalOpen] = React.useState(false);



  const [isUpdatingBudget, setIsUpdatingBudget] = React.useState(false);



  const [budgetForm, setBudgetForm] = React.useState({



    weeklyBudget: '',



    budgetPeriod: 'Weekly',



    budgetReason: '',



  });



  const [employeesList, setEmployeesList] = React.useState([]);



  const reduxTasks = useSelector((state) => state.tasks?.tasks || []);



  const initialProjectTasks = React.useMemo(() => {
    const active = reduxExisting || projectData;
    const cached = getCachedProjectTasks(id);
    const reduxFiltered = (reduxTasks || []).filter((t) => isTaskForProject(t, active, id));
    const merged = mergeProjectTasks(reduxFiltered, cached);
    return deduplicateTasks(merged.filter((t) => !isTaskDeleted(t.id || t.task_id || t.rawId)));
  }, [reduxExisting, projectData, id, reduxTasks]);

  const [projectTasks, setProjectTasks] = React.useState(initialProjectTasks);



  const [isAssignTeamModalOpen, setIsAssignTeamModalOpen] = React.useState(false);



  const [teamMailData, setTeamMailData] = React.useState(null);



  const [viewingDoc, setViewingDoc] = React.useState(null);



  const [isLoadingProject, setIsLoadingProject] = React.useState(!reduxExisting);



  const [isReportModalOpen, setIsReportModalOpen] = React.useState(false);



  const [reportTimePeriod, setReportTimePeriod] = React.useState('all');



  const [commentPreviewImage, setCommentPreviewImage] = React.useState(null);



  const [confirmDialog, setConfirmDialog] = React.useState(null);







  const reduxEmployees = useSelector((state) => state.employees?.employees || []);
  React.useEffect(() => {
    if (reduxEmployees && reduxEmployees.length > 0) {
      setEmployeesList(reduxEmployees);
      return;
    }
    employeeService.getEmployees()
      .then((data) => setEmployeesList(data || []))
      .catch((err) => console.error('Failed to load employees:', err));
  }, [reduxEmployees]);







  const updateProjectTasksState = (newTasks, projId) => {
    const pId = projId || projectId || id;
    const cached = getCachedProjectTasks(pId);
    const merged = mergeProjectTasks(newTasks, mergeProjectTasks(projectTasks, cached));
    const valid = deduplicateTasks(merged.filter((t) => !isTaskDeleted(t.id || t.task_id || t.rawId)));
    setProjectTasks(valid);
    saveCachedProjectTasks(pId, valid);
    if (id && pId !== id) saveCachedProjectTasks(id, valid);
    if (projectId && pId !== projectId) saveCachedProjectTasks(projectId, valid);
  };

  const lastFetchedTasksProjRef = React.useRef(null);
  React.useEffect(() => {
    if (!id) return;
    const active = project || projectData || findMatchingProject(projects, id);

    // If reduxTasks is already populated, filter directly without making redundant network requests
    if (reduxTasks && reduxTasks.length > 0) {
      const filtered = reduxTasks.filter((t) => isTaskForProject(t, active, id));
      updateProjectTasksState(filtered, id);
      return;
    }

    if (lastFetchedTasksProjRef.current === id) return;
    lastFetchedTasksProjRef.current = id;

    taskService.getTasks()
      .then((allTasks) => {
        if (allTasks && allTasks.length > 0) {
          dispatch(setTasks(allTasks));
        }
        const filtered = (allTasks || []).filter((t) => isTaskForProject(t, active, id));
        updateProjectTasksState(filtered, id);
      })
      .catch((err) => {
        console.error('Failed to load project tasks:', err);
        const cached = getCachedProjectTasks(id);
        if (cached && cached.length > 0) setProjectTasks(cached);
      });
  }, [id]);







  React.useEffect(() => {



    const active = project || projectData || findMatchingProject(projects, id);



    if (reduxTasks && Array.isArray(reduxTasks)) {



      const filtered = reduxTasks.filter((t) => isTaskForProject(t, active, id));



      updateProjectTasksState(filtered, id);



    }



  }, [reduxTasks, projectData?.title, projectData?.project_id, projectData?.id, id, project?.title]);







  const [kanbanColumns, setKanbanColumns] = React.useState(getKanbanBoardColumns);



  React.useEffect(() => {

    const handleSyncColumns = () => {

      setKanbanColumns(getKanbanBoardColumns());

    };

    window.addEventListener('mpx_kanban_columns_updated', handleSyncColumns);

    const handleStorage = (e) => {

      if (e.key === 'mpx_kanban_all_columns' || e.key === 'mpx_kanban_custom_columns') {

        handleSyncColumns();

      }

    };

    window.addEventListener('storage', handleStorage);

    return () => {

      window.removeEventListener('mpx_kanban_columns_updated', handleSyncColumns);

      window.removeEventListener('storage', handleStorage);

    };

  }, []);







  // Real-time Kanban board status synchronization



  React.useEffect(() => {



    let timer = null;



    const handleSyncTasks = () => {



      if (timer) clearTimeout(timer);



      timer = setTimeout(async () => {



        try {



          const allTasks = await taskService.getTasks();



          if (allTasks && Array.isArray(allTasks)) {



            dispatch(setTasks(allTasks));



            const active = project || projectData || findMatchingProject(projects, id);



            const filtered = allTasks.filter((t) => isTaskForProject(t, active, id));



            updateProjectTasksState(filtered, id);



          }



        } catch (err) {



          console.warn('Failed to sync project tasks:', err);



        }



      }, 50);



    };







    window.addEventListener('mpx_tasks_updated', handleSyncTasks);



    window.addEventListener('focus', handleSyncTasks);



    const handleStorage = (e) => {



      if (e.key === 'mpx_tasks_last_updated') handleSyncTasks();



    };



    window.addEventListener('storage', handleStorage);







    return () => {



      if (timer) clearTimeout(timer);



      window.removeEventListener('mpx_tasks_updated', handleSyncTasks);



      window.removeEventListener('focus', handleSyncTasks);



      window.removeEventListener('storage', handleStorage);



    };



  }, [id, project, projectData, dispatch]);







  // Safety guard: if id is a reserved keyword (not a numeric/string project id),



  // redirect safely so ProjectDetails never loops.



  const RESERVED_IDS = ['completed', 'create', 'reports'];



  React.useEffect(() => {



    if (id && RESERVED_IDS.includes(id)) {



      navigate('/projects', { replace: true });



    }



  }, [id, navigate]);







  // Seamless state update when navigating to project id - only clear comments on real id change



  const prevIdRef = React.useRef(id);



  React.useEffect(() => {



    if (prevIdRef.current !== id) {



      prevIdRef.current = id;



      setComments([]);



      setDocuments([]);



      const existing = findMatchingProject(projects, id);



      if (existing) {



        setProjectData(existing);



        setIsLoadingProject(false);



      } else {



        setProjectData(null);



        setIsLoadingProject(true);



      }



    } else if (!projectData) {



      const existing = findMatchingProject(projects, id);



      if (existing) {



        setProjectData(existing);



        setIsLoadingProject(false);



      }



    }



  }, [id, projects, projectData]);







  React.useEffect(() => {



    if (!id) return;







    let isMounted = true;







    const existing = findMatchingProject(projects, id);



    if (existing) {



      setProjectData(existing);



      setIsLoadingProject(false);



    }







    const loadData = async () => {



      try {



        const res = await projectService.getProject(id);



        if (res && isMounted) {



          setProjectData(res);



          dispatch(updateProject(res));



          setIsLoadingProject(false);



          return;



        }



      } catch (err) {



        console.error('Failed to get project:', err);



      }







      // If direct fetch didn't return a project or store was empty, fetch all projects list



      try {



        const allList = await projectService.getProjects();



        if (Array.isArray(allList) && isMounted) {



          dispatch(setProjects(allList));



          const match = findMatchingProject(allList, id);



          if (match) {



            setProjectData(match);



          }



        }



      } catch (err) {



        console.error('Failed to get all projects:', err);



      } finally {



        if (isMounted) setIsLoadingProject(false);



      }



    };







    loadData();







    return () => {
      isMounted = false;
    };



  }, [id, dispatch]);







  // Normalized project and id defined at top of component







  const loadedProjectIdRef = React.useRef(null);



  React.useEffect(() => {



    if (!projectId || loadedProjectIdRef.current === projectId) return;



    loadedProjectIdRef.current = projectId;







    Promise.all([



      projectService.getProjectComments(projectId, project),



      projectService.getProjectDocuments(projectId, project),



    ]).then(([commentData, documentData]) => {



      const filtered = Array.isArray(commentData)



        ? commentData.filter(c => !c.project_id || isSameProjectId(c.project_id, projectId))



        : [];



      setComments(deduplicateComments(filtered));



      setDocuments(Array.isArray(documentData) ? documentData : []);



    }).catch((error) => console.error('Failed to load project collaboration data:', error));



  }, [projectId]);







  const parseAssignedTeam = (teamRaw, teamMembersRaw) => {



    let list = [];



    if (Array.isArray(teamRaw) && teamRaw.length > 0) {



      list = teamRaw;



    } else {



      const candidate = typeof teamRaw === 'string' && teamRaw.trim() ? teamRaw : teamMembersRaw;



      if (typeof candidate === 'string' && candidate.trim()) {



        const rawStr = candidate.trim();



        if (rawStr.startsWith('[') && rawStr.endsWith(']')) {



          try {



            const parsed = JSON.parse(rawStr);



            if (Array.isArray(parsed)) list = parsed;



          } catch {



            list = rawStr.slice(1, -1).split(',').map((s) => s.trim());



          }



        } else {



          list = rawStr.split(',').map((s) => s.trim());



        }



      } else if (Array.isArray(teamMembersRaw)) {



        list = teamMembersRaw;



      }



    }







    return list



      .map((member) => {



        if (!member) return null;



        if (typeof member === 'string') {



          const cleanName = member.trim();



          if (!cleanName || ['[]', '""', 'null', 'none', 'unassigned'].includes(cleanName.toLowerCase())) return null;



          return { name: cleanName, role: 'Team Member', progress: 0 };



        }



        if (typeof member === 'object' && member.name) {



          const cleanName = String(member.name).trim();



          if (!cleanName || ['[]', '""', 'null', 'none', 'unassigned'].includes(cleanName.toLowerCase())) return null;



          return { ...member, name: cleanName, role: member.role || 'Team Member', progress: Number(member.progress) || 0 };



        }



        return null;



      })



      .filter(Boolean);



  };







  const assignedTeam = React.useMemo(() => {



    const rawTeam = parseAssignedTeam(project?.team, project?.teamMembers || project?.team_members);



    return (rawTeam || []).map((m) => {



      const mName = typeof m === 'string' ? m : m?.name || 'Member';



      const rawMemberTasks = (projectTasks || []).filter((tsk) => isTaskMatchingMember(tsk, mName));



      const calculatedFromTasks = rawMemberTasks.length > 0



        ? Math.round(rawMemberTasks.reduce((acc, t) => acc + getTaskProgressPercentage(t), 0) / rawMemberTasks.length)



        : 0;



      return {



        ...(typeof m === 'object' ? m : {}),



        name: mName,



        role: typeof m === 'object' ? m.role || 'Team Member' : 'Team Member',



        progress: calculatedFromTasks,



      };



    });



  }, [project?.team, project?.teamMembers, project?.team_members, projectTasks]);







  const teamMemberList = (assignedTeam || []).map((member) => ({



    name: typeof member === 'string' ? member : (member?.name || 'Member'),



    role: typeof member === 'object' ? (member?.role || 'Team Member') : 'Team Member',



    progress: typeof member === 'object' && member?.progress !== undefined ? Number(member.progress) || 0 : 0,



  }));







  const calculatedTeamAverage = React.useMemo(() => {



    return calculateProjectOverallProgress(project, projectTasks);



  }, [project, projectTasks]);







  React.useEffect(() => {



    if (project && projectId && calculatedTeamAverage !== undefined && Number(project.progress) !== calculatedTeamAverage) {



      projectService.updateProject(projectId, {



        progress: calculatedTeamAverage,



        team: assignedTeam,



        teamMembers: JSON.stringify(assignedTeam),



        lead: project.lead,



        manager: project.manager,



        budget: project.budget,



      }).then((updated) => {



        if (updated) {



          dispatch(updateProject(updated));



        }



      }).catch((e) => console.warn('Silent sync of calculated project progress:', e));



    }



  }, [calculatedTeamAverage, projectId, project?.progress, project?.lead, project?.manager, project?.budget]);







  if (!project) {



    if (isLoadingProject) {



      return <PageSkeleton type="generic" />;



    }







    return (



      <div className="p-8 text-center text-slate-500 dark:text-slate-400 max-w-md mx-auto my-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">



        <FolderKanban className="w-10 h-10 text-slate-400 mx-auto" />



        <div>



          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">Project Not Found</h3>



          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">



            The project with identifier <strong className="font-mono text-primary-600 dark:text-primary-400">{id}</strong> could not be found or has been removed.



          </p>



        </div>



        <div className="flex items-center justify-center gap-3 pt-2">



          <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/projects')}>



            Back



          </Button>



          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>



            Refresh Page



          </Button>



        </div>



      </div>



    );



  }







  const matchedEmp = (employeesList || []).find((e) => {



    const eEmail = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase().trim();



    const uEmail = String(user?.email || user?.username || '').toLowerCase().trim();



    const eId = String(e.id || e.empId || e.employee_id || '').toLowerCase().trim();



    const uId = String(user?.id || user?.employee_id || user?.empId || '').toLowerCase().trim();



    return (eEmail && uEmail && eEmail === uEmail) || (eId && uId && eId === uId);



  });







  const fullUser = matchedEmp



    ? { ...user, ...matchedEmp, name: matchedEmp.name || matchedEmp.full_name || user?.name }



    : user;







  const normVal = (v) => String(v || '').toLowerCase().trim();







  const isClosed =



    project?.status === 'closed' ||



    project?.status === 'completed' ||



    Boolean(project?.isClosed);



  const userRole = (user?.role || '').toUpperCase();



  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);



  const isManagerOrAbove = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'MANAGER', 'HR', 'LEADERSHIP', 'EXECUTIVE'].includes(userRole);



  const isLeadOrManager = ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'MANAGER', 'LEAD', 'ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);



  const isProjectLead = isDesignatedProjectLead(project, fullUser);



  const isEmployee = userRole === 'EMPLOYEE' || !isLeadOrManager;



  const isLeadOrEmployeeRestricted = isEmployee || ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD'].includes(userRole);



  const isAssignedMember = isProjectTeamMember(project, fullUser);







  // Document upload permissions:



  // 1. Client Documents: Only Project Lead, Admin, or Manager can add documents.



  // 2. Team Documents: All Team Members and Project Lead (and Admin/Manager) can add documents.



  const canAddClientDoc = (isProjectLead || isAdmin) && !isClosed;



  const canAddTeamDoc = (isProjectLead || isAdmin || isAssignedMember) && !isClosed;



  const canUpdateBudget = (isProjectLead || isAdmin) && !isClosed;















  const canUserEditProjectProgress = !isClosed && (isProjectLead || isAdmin || isAssignedMember);







  const handlePostComment = async (event) => {



    event.preventDefault();



    if (!commentMessage.trim()) return;



    setIsPostingComment(true);



    try {



      const created = await projectService.createProjectComment(projectId, {



        comment_type: commentType,



        message: commentMessage,



        author_name: user?.name || user?.email || 'System',



      });



      setComments((current) => [created, ...current]);



      setCommentMessage('');



    } catch (error) {



      alert(error.message || 'Failed to add project comment');



    } finally {



      setIsPostingComment(false);



    }



  };







  const handleUpload = async (event, docType = activeDocTab) => {



    const file = event.target.files?.[0];



    if (!file) return;



    const chosenDocType = String(docType || activeDocTab || 'client').toLowerCase().trim() === 'team' ? 'team' : 'client';



    const fileName = file.name.toLowerCase();



    const validExts = ['.zip', '.docx', '.doc', '.pdf', '.xlsx', '.xls', '.csv', '.txt', '.png', '.jpg', '.jpeg', '.webp', '.svg'];



    const hasValidExt = validExts.some((ext) => fileName.endsWith(ext));







    if (!hasValidExt) {



      alert('Supported document formats: .zip, .docx, .doc, .pdf, .xlsx, .xls, .csv, .txt, .png, .jpg');



      event.target.value = '';



      return;



    }







    if (chosenDocType === 'client' && !canAddClientDoc) {



      alert('Permission Denied: Only Project Lead, Admin, or Manager can add Client Documents.');



      event.target.value = '';



      return;



    }







    if (chosenDocType === 'team' && !canAddTeamDoc) {



      alert('Permission Denied: Only Team Members, Project Lead, Admin, or Manager can add Team Documents.');



      event.target.value = '';



      return;



    }







    setIsUploading(true);



    try {



      const uploaded = await projectService.uploadProjectDocument(



        projectId,



        file,



        user?.name || user?.email || 'System',



        chosenDocType,



        project



      );



      const safeUploaded = {



        ...uploaded,



        doc_type: chosenDocType,



        category: chosenDocType,



      };



      setDocuments((current) => [



        safeUploaded,



        ...(current || []).filter((d) => String(d.id || d.file_name) !== String(safeUploaded.id || safeUploaded.file_name))



      ]);



      dispatch(addNotification({



        title: `📄 New Document Added: ${file.name}`,



        message: `${user?.name || user?.email || 'A user'} added document '${file.name}' to project '${project?.title || project?.project_title || projectId}'.`,



        type: 'info',



        recipientRole: 'ALL',



        creatorName: user?.name || user?.email || 'System',



        link: '/projects',



      }));



    } catch (error) {



      alert(error.message || 'Failed to upload document');



    } finally {



      setIsUploading(false);



      event.target.value = '';



    }



  };







  const handleDeleteComment = (commentId) => {



    setConfirmDialog({



      title: 'Delete Comment',



      message: 'Are you sure you want to delete this comment?',



      confirmText: 'Yes, Delete',



      onConfirm: async () => {



        setConfirmDialog(null);



        try {



          await projectService.deleteProjectComment(projectId, commentId);



          setComments((prev) => prev.filter(



            (c) => String(c.id || c.created_at || `${c.author_name || c.author}-${c.created_at || c.message}`) !== String(commentId)



          ));



        } catch (err) {



          console.error('Failed to delete comment:', err);



          alert('Failed to delete comment');



        }



      }



    });



  };







  const handleEditComment = async (commentId, updatedData) => {



    try {



      const nowIso = new Date().toISOString();



      const payload = {



        ...(typeof updatedData === 'string' ? { message: updatedData } : updatedData),



        is_edited: true,



        updated_at: (updatedData && updatedData.updated_at) || nowIso,



      };



      const res = await projectService.updateProjectComment(projectId, commentId, payload, project);



      setComments((prev) =>



        prev.map((c) => {



          const match = String(c.id || c.created_at || `${c.author_name || c.author}-${c.created_at || c.message}`) === String(commentId);



          if (match) {



            return {



              ...c,



              ...payload,



              ...(res && typeof res === 'object' ? res : {}),



              updated_at: res?.updated_at || payload.updated_at,



              is_edited: true,



            };



          }



          return c;



        })



      );



    } catch (err) {



      console.error('Failed to update comment:', err);



      alert('Failed to update comment');



      throw err;



    }



  };







  const handleDeleteDocument = (docId, docName) => {



    setConfirmDialog({



      title: 'Delete Document',



      message: `Are you sure you want to delete document '${docName}'?`,



      confirmText: 'Yes, Delete',



      onConfirm: async () => {



        setConfirmDialog(null);



        try {



          const targetId = docId || docName;



          await projectService.deleteProjectDocument(projectId, targetId);



          setDocuments((prev) => prev.filter((d) => String(d.id || d.file_name || d.name) !== String(targetId)));



        } catch (err) {



          console.error('Failed to delete document:', err);



          alert('Failed to delete document');



        }



      }



    });



  };







  const openCloseModal = () => {



    setCloseForm({



      spent: project?.spent ?? '',



      timeTaken: project?.timeTaken || defaultTimeTaken(project?.startDate),



      progress: project?.progress ?? 0,



      comments: project?.closeComments || '',



    });



    setIsCloseModalOpen(true);



  };







  const handleReviewerChange = async (newReviewer) => {



    try {



      const updated = await projectService.updateProject(projectId, {



        ...project,



        reviewer: newReviewer,



        reviewerName: newReviewer,



      });



      dispatch(updateProject(updated));



      setProjectData(updated);



    } catch (err) {



      console.error('Failed to update reviewer:', err);



      alert('Failed to update reviewer');



    }



  };







  const handleProgressSave = async (progress) => {



    const updated = await projectService.updateProject(projectId, {



      ...project,



      progress: Math.min(100, Math.max(0, Number(progress) || 0)),



    });



    dispatch(updateProject(updated));



    setProjectData(updated);



  };







  const handleMemberProgressUpdate = async (memberName, newMemberProgress) => {



    const currentTeam = Array.isArray(project?.team) && project.team.length > 0



      ? project.team



      : String(project?.teamMembers || '')



        .split(',')



        .map((m) => ({ name: m.trim(), role: 'Team Member', progress: 0 }))



        .filter((m) => m.name);







    const updatedTeam = currentTeam.map((m) => {



      const mName = typeof m === 'string' ? m : m.name;



      if (mName && mName.toLowerCase().trim() === memberName.toLowerCase().trim()) {



        return {



          name: mName,



          role: typeof m === 'object' ? m.role || 'Team Member' : 'Team Member',



          progress: Number(newMemberProgress) || 0,



        };



      }



      return typeof m === 'string' ? { name: m, role: 'Team Member', progress: 0 } : m;



    });







    const totalProgressSum = updatedTeam.reduce((acc, m) => acc + (Number(m.progress) || 0), 0);



    const calculatedAverage = updatedTeam.length > 0 ? Math.round(totalProgressSum / updatedTeam.length) : 0;







    const updated = await projectService.updateProject(projectId, {



      ...project,



      team: updatedTeam,



      teamMembers: JSON.stringify(updatedTeam),



      progress: calculatedAverage,



    });



    dispatch(updateProject(updated));



    setProjectData(updated);







    try {



      await projectService.createProjectComment(projectId, {



        author_name: user?.name || user?.full_name || memberName,



        message: `📈 Task Progress Update: Member '${memberName}' updated task progress to ${newMemberProgress}%. Overall project progress updated to ${calculatedAverage}%.`,



        comment_type: 'status',



      }, project);



      const fresh = await projectService.getProjectComments(projectId, project);



      setComments(Array.isArray(fresh) ? deduplicateComments(fresh) : []);



    } catch (e) {



      console.warn('Progress notice comment error:', e);



    }



  };







  const handleApplyCalculatedProgress = async (calculatedAverage) => {



    const updated = await projectService.updateProject(projectId, {



      ...project,



      progress: Math.min(100, Math.max(0, Number(calculatedAverage) || 0)),



    });



    dispatch(updateProject(updated));



    setProjectData(updated);



  };







  const handleCloseProject = async (event) => {



    event.preventDefault();







    const incompleteTasks = (projectTasks || []).filter((t) => {



      const s = String(t.status || '').toLowerCase().trim();



      return s !== 'done' && s !== 'completed';



    });







    if (incompleteTasks.length > 0) {



      alert(`Project Closure Restricted: Project "${project?.title || ''}" cannot be closed because ${incompleteTasks.length} associated task(s) are not yet Completed. All project tasks must reach Completed status before project closure.`);



      return;



    }







    const canCloseProject =



      isAdmin ||



      isManagerOrAbove ||



      isProjectLead ||



      isLeadOrManager;







    if (!canCloseProject) {



      alert(`Only Project Lead (${project?.lead || 'Unassigned'}), Manager, or Admin can close this project.`);



      return;



    }







    const commentsText = (closeForm.comments || '').trim();



    const closedProgress = Number(project?.progress) || 0;







    if (closedProgress < 100 && !commentsText) {



      alert(`Closing comments explaining the rationale for closing an incomplete project (${closedProgress}%) are required.`);



      return;



    }







    setIsClosing(true);



    try {



      const updated = await projectService.updateProject(projectId, {



        ...project,



        spent: Number(closeForm.spent) || 0,



        timeTaken: closeForm.timeTaken.trim() || 'Completed',



        closeComments: commentsText,



        status: 'closed',



        isClosed: true,



        progress: closedProgress,
        budgetUpdatedBy: user?.name || user?.full_name || user?.username || 'Admin',
      });



      dispatch(updateProject(updated));



      setProjectData(updated);



      try {



        const created = await projectService.createProjectComment(projectId, {



          comment_type: 'status',



          message: `Project closed (${closedProgress}% progress). Capital spent: ${formatCurrency(Number(closeForm.spent) || 0)}. Time taken: ${closeForm.timeTaken.trim() || 'Completed'}.${commentsText ? ` Closing Comments: ${commentsText}` : ''}`,



          author_name: user?.name || user?.email || 'System',



        });



        setComments((current) => [created, ...current]);



      } catch (commentError) {



        console.error('Failed to post close comment:', commentError);



      }



      setIsCloseModalOpen(false);



      navigate('/projects/completed');



    } catch (error) {



      alert(error.message || 'Failed to close project');



    } finally {



      setIsClosing(false);



    }



  };







  const calcProjectDays = (startStr, dueStr) => {



    if (!startStr || !dueStr) return null;



    const start = new Date(startStr);



    const due = new Date(dueStr);



    if (isNaN(start.getTime()) || isNaN(due.getTime())) return null;



    const diff = Math.round((due.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));



    return diff > 0 ? diff : 1;



  };







  const getCalendarPeriodDetails = (periodType) => {



    const now = new Date();



    const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];



    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];







    if (periodType === 'Daily') {



      const day = String(now.getDate()).padStart(2, '0');



      const month = shortMonths[now.getMonth()];



      const year = now.getFullYear();



      const formattedToday = `${day} ${month} ${year}`;



      return {



        periodText: `Daily (${formattedToday})`,



        displayText: `Daily (${formattedToday})`,



      };



    }







    if (periodType === 'Weekly') {



      const currentDay = now.getDay();



      const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;



      const monday = new Date(now);



      monday.setDate(now.getDate() + diffToMonday);



      const sunday = new Date(monday);



      sunday.setDate(monday.getDate() + 6);







      const formatWeekDate = (d) => `${d.getDate()} ${shortMonths[d.getMonth()]}`;



      const weekRange = `${formatWeekDate(monday)} - ${formatWeekDate(sunday)} ${sunday.getFullYear()}`;



      return {



        periodText: `Weekly (${weekRange})`,



        displayText: `Weekly (${weekRange})`,



      };



    }







    if (periodType === 'Monthly') {



      const monthName = monthNames[now.getMonth()];



      const year = now.getFullYear();



      const daysInMonth = new Date(year, now.getMonth() + 1, 0).getDate();



      return {



        periodText: `Monthly (${monthName} ${year} - ${daysInMonth} Days)`,



        displayText: `Monthly (${monthName} ${year})`,



      };



    }







    return null;



  };







  const openBudgetModal = () => {



    const totalDays = calcProjectDays(project?.startDate, project?.dueDate);



    const initialPeriod = String(project?.budgetPeriod || (totalDays ? `${totalDays} Days` : 'Weekly'));



    let initType = 'days';



    let initDays = totalDays ? String(totalDays) : '7';







    if (initialPeriod.includes('Days')) {



      const match = initialPeriod.match(/(\d+)/);



      if (match) initDays = match[1];



      initType = 'days';



    } else if (['Weekly', 'Daily', 'Monthly'].some((p) => initialPeriod.includes(p))) {



      const found = ['Weekly', 'Daily', 'Monthly'].find((p) => initialPeriod.includes(p));



      initType = found || 'Weekly';



    }







    setBudgetForm({



      weeklyBudget: project?.weeklyBudget || '',



      periodType: initType,



      daysCount: initDays,



      customPeriod: initialPeriod,



      budgetReason: project?.budgetReason || '',



    });



    setIsBudgetModalOpen(true);



  };







  const handleBudgetUpdate = async (event) => {



    event.preventDefault();



    if (!isProjectLead && !isAdmin) {



      alert('Permission Denied: Only the assigned Project Lead or Project Manager can update project budgets');



      return;



    }



    setIsUpdatingBudget(true);



    try {



      const totalDays = calcProjectDays(project?.startDate, project?.dueDate);



      let finalPeriod = budgetForm.customPeriod || 'Weekly';







      if (budgetForm.periodType === 'days' && budgetForm.daysCount) {



        finalPeriod = `${budgetForm.daysCount} Days`;



      } else if (['Weekly', 'Daily', 'Monthly'].includes(budgetForm.periodType)) {



        const calDetails = getCalendarPeriodDetails(budgetForm.periodType);



        finalPeriod = calDetails ? calDetails.periodText : budgetForm.periodType;



      }







      const newBudgetVal = Number(budgetForm.weeklyBudget) || 0;







      const updated = await projectService.updateProject(projectId, {



        ...project,



        weeklyBudget: newBudgetVal,



        weekly_budget: newBudgetVal,



        spent: newBudgetVal,



        capital_spent: newBudgetVal,



        budgetPeriod: finalPeriod,



        budget_period: finalPeriod,



        budgetReason: budgetForm.budgetReason.trim(),



        budget_reason: budgetForm.budgetReason.trim(),



        budgetUpdatedBy: user?.name || user?.email || 'Project Lead',



        budget_updated_by: user?.name || user?.email || 'Project Lead',



        budgetUpdatedAt: new Date().toISOString(),



        budget_updated_at: new Date().toISOString(),



      });



      setProjectData(updated);



      dispatch(updateProject(updated));







      try {



        const updaterName = user?.name || user?.username || user?.email || 'Super Administrator';



        const reasonStr = budgetForm.budgetReason.trim() ? ` Reason: ${budgetForm.budgetReason.trim()}.` : '';



        const commentMsg = `Budget Update: New budget set to INR ${newBudgetVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${finalPeriod}) by ${updaterName}.${reasonStr}`;



        const createdComment = await projectService.createProjectComment(projectId, {



          message: commentMsg,



          author_name: updaterName,



          comment_type: 'update',



        }, updated);







        if (createdComment) {



          setComments((prev) => deduplicateComments([createdComment, ...prev]));



        }







        const fresh = await projectService.getProjectComments(projectId, updated);



        const filtered = Array.isArray(fresh)



          ? fresh.filter(c => !c.project_id || isSameProjectId(c.project_id, projectId))



          : [];



        setComments(deduplicateComments([...(createdComment ? [createdComment] : []), ...filtered]));



      } catch (e) {



        console.warn('Budget notice comment error:', e);



      }







      setIsBudgetModalOpen(false);



    } catch (error) {



      alert(error.message || 'Failed to update budget');



    } finally {



      setIsUpdatingBudget(false);



    }



  };







  const hasProjectsPermission = hasPermission ? hasPermission(userRole, 'projects') : true;







  const hasAccess =



    isAdmin ||



    hasProjectsPermission ||



    isProjectLead ||



    isAssignedMember ||



    (projectTasks || []).some((t) => isTaskMatchingMember(t, fullUser)) ||



    isUserAssignedToProject(project, fullUser, projectTasks);



  if (!hasAccess) {



    return (



      <div className="p-8 text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-900 max-w-xl mx-auto my-12 shadow-sm">



        <h2 className="text-lg font-medium">Access Restricted</h2>



        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">



          You are not assigned to this project. Team leads and team members can only view and access projects assigned to them.



        </p>



        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/projects')} className="mt-4">



          Back



        </Button>



      </div>



    );



  }







  return (



    <div className="space-y-6 sm:space-y-8 animate-fade-in max-w-[1600px] mx-auto">



      <div className="flex items-center justify-between gap-3">



        <Button



          variant="ghost"



          size="sm"



          icon={ArrowLeft}



          onClick={() => {



            navigate(isClosed ? '/projects/completed' : '/projects');



          }}



        >



          Back



        </Button>



        <div className="flex items-center gap-2">



          {(isProjectLead || isAdmin) && !isClosed && (



            <Button



              variant="secondary"



              size="sm"



              icon={UserPlus}



              onClick={() => setIsAssignTeamModalOpen(true)}



              className="bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-800/80 font-bold rounded-full shadow-2xs transition-colors"



            >



              Assign Team



            </Button>



          )}



          {(isProjectLead || isAdmin) && (



            <Dropdown



              trigger={



                <button



                  type="button"



                  className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"



                  title="Project Actions"



                >



                  <MoreVertical className="w-4 h-4" />



                </button>



              }



              items={[



                {



                  label: 'Project Report',



                  icon: FileText,



                  onClick: () => setIsReportModalOpen(true),



                },



                {



                  label: 'Download PDF',



                  icon: Download,



                  onClick: () => exportProjectPDF(project, comments, documents),



                },



                ...((isProjectLead || isAdmin) && !isClosed ? [{



                  label: 'Assign Team',



                  icon: UserPlus,



                  onClick: () => setIsAssignTeamModalOpen(true),



                }] : []),



                ...(!isClosed && project.status !== 'cancelled' && project.status !== 'canceled' && isAdmin ? [{



                  divider: true,



                }, {



                  label: 'Cancel Project',



                  icon: XCircle,



                  className: 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30',



                  onClick: () => {



                    setConfirmDialog({



                      title: 'Cancel Project',



                      message: `Are you sure you want to cancel project '${project.title}' (${project.id})? This will mark the project as Cancelled, but it will NOT be deleted.`,



                      confirmText: 'Yes, Cancel',



                      variant: 'warning',



                      onConfirm: async () => {



                        setConfirmDialog(null);



                        try {



                          const targetPid = project.project_id || project.rawId || project.id || projectId;



                          const updated = await projectService.updateProject(targetPid, {



                            ...project,



                            status: 'cancelled',



                            project_status: 'cancelled',



                          });



                          const finalProj = updated || { ...project, status: 'cancelled', project_status: 'cancelled' };



                          dispatch(updateProject(finalProj));



                          setProjectData(finalProj);



                        } catch (err) {



                          console.error('Failed to cancel project:', err);



                          dispatch(updateProject({ ...project, status: 'cancelled', project_status: 'cancelled' }));



                          setProjectData((prev) => ({ ...prev, status: 'cancelled', project_status: 'cancelled' }));



                        }



                      }



                    });



                  },



                }] : []),



                ...((project.status === 'cancelled' || project.status === 'canceled') && isAdmin ? [{



                  divider: true,



                }, {



                  label: 'Resume Project',



                  icon: RefreshCw,



                  className: 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30',



                  onClick: () => {



                    setConfirmDialog({



                      title: 'Resume Project',



                      message: `Are you sure you want to resume project '${project.title}' (${project.id})? This will set its status back to In Progress.`,



                      confirmText: 'Yes, Resume',



                      variant: 'primary',



                      onConfirm: async () => {



                        setConfirmDialog(null);



                        try {



                          const targetPid = project.project_id || project.rawId || project.id || projectId;



                          const updated = await projectService.updateProject(targetPid, {



                            ...project,



                            status: 'in_progress',



                            project_status: 'in_progress',



                          });



                          const finalProj = updated || { ...project, status: 'in_progress', project_status: 'in_progress' };



                          dispatch(updateProject(finalProj));



                          setProjectData(finalProj);



                        } catch (err) {



                          console.error('Failed to resume project:', err);



                          dispatch(updateProject({ ...project, status: 'in_progress', project_status: 'in_progress' }));



                          setProjectData((prev) => ({ ...prev, status: 'in_progress', project_status: 'in_progress' }));



                        }



                      }



                    });



                  },



                }] : []),



                ...(isAdmin ? [



                  { divider: true },



                  {



                    label: 'Delete Project',



                    icon: Trash2,



                    danger: true,



                    onClick: () => {



                      setConfirmDialog({



                        title: 'Archive Project',



                        message: 'Are you sure you want to delete this project? All associated tasks, milestones, and reports will be removed.',



                        confirmText: 'Yes, Delete',



                        onConfirm: async () => {



                          setConfirmDialog(null);



                          try {
                            await projectService.deleteProject(projectId, project);
                            dispatch(deleteProject(projectId));
                            if (project?.title) dispatch(deleteTasksByProject(project.title));
                            dispatch(deleteTasksByProject(projectId));
                            if (project?.rawId) dispatch(deleteProject(project.rawId));
                            navigate(isClosed ? '/projects/completed' : '/projects');
                          } catch (err) {
                            console.error('Failed to delete project:', err);
                            dispatch(deleteProject(projectId));
                            if (project?.title) dispatch(deleteTasksByProject(project.title));
                            dispatch(deleteTasksByProject(projectId));
                            if (project?.rawId) dispatch(deleteProject(project.rawId));
                            navigate('/projects');
                          }



                        }



                      });



                    },



                  }



                ] : []),



              ]}



            />



          )}



        </div>



      </div>







      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">



        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">



          {/* Left Column: ID, Title, Description, and Calculated Team Average pushed to bottom */}



          <div className="flex flex-col justify-between max-w-xl self-stretch space-y-3">



            <div className="space-y-2">



              <div className="flex items-center gap-2">



                <span className="px-2.5 py-1 rounded-md bg-primary-50 dark:bg-primary-950/50 border border-primary-200 dark:border-primary-800 font-mono text-xs font-bold text-primary-700 dark:text-primary-300">



                  {project.id}



                </span>



                {(project.projectType || project.project_type) && (



                  <span className="text-sm font-bold text-black dark:text-white">



                    {project.projectType || project.project_type}



                  </span>



                )}



              </div>







              <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight capitalize">



                {project.title}



              </h1>







              {project.description && (



                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">



                  {project.description}



                </p>



              )}



            </div>



          </div>







          {/* Right Side Corner: Badges + Client, Lead, Reviewer, Budget, Dates */}



          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">



            <div className="flex items-center gap-2">



              <Badge



                variant={project.status === 'completed' ? 'success' : project.status === 'in_progress' ? 'primary' : 'warning'}



                size="md"



              >



                {String(project.status || 'in_progress').replace('_', ' ')}



              </Badge>



              {(() => {



                const pProps = getPriorityBadgeProps(project.priority);



                return (



                  <Badge variant={pProps.variant} size="md" className={pProps.className}>



                    {pProps.label}



                  </Badge>



                );



              })()}



            </div>







            <div className="flex flex-col gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 lg:text-right pt-1">



              <div>



                <span className="text-slate-400 font-medium">Client: </span>



                <span className="font-bold text-slate-800 dark:text-slate-200">{project.client || 'General'}</span>



              </div>







              <div className="flex items-center lg:justify-end gap-1.5">



                <UserRound className="w-3.5 h-3.5 text-primary-500" />



                <span className="text-slate-400 font-medium">Project Lead: </span>



                <span className="font-bold text-slate-800 dark:text-slate-200">{project.lead || 'Unassigned'}</span>



              </div>







              {(project.manager || project.project_manager) && (project.manager !== 'Unassigned' && project.project_manager !== 'Unassigned') && (



                <div className="flex items-center lg:justify-end gap-1.5">



                  <UserRound className="w-3.5 h-3.5 text-cyan-500" />



                  <span className="text-slate-400 font-medium">Project Manager: </span>



                  <span className="font-bold text-slate-800 dark:text-slate-200">{project.manager || project.project_manager}</span>



                </div>



              )}







              {!isEmployee && (



                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-1.5 lg:items-end">



                  <div>



                    <span className="text-slate-400 font-medium">Total Budget: </span>



                    <span className="font-extrabold text-slate-900 dark:text-slate-100">{formatCurrency(project.budget)}</span>



                  </div>







                  <div>
                    <span className="text-slate-400 font-medium">Capital Spent: </span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{formatCurrency(project.spent)}</span>
                  </div>
                </div>



              )}







              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-1 lg:items-end">



                <div>



                  <span className="text-slate-400 font-medium">Start Date: </span>



                  <span className="font-bold text-slate-800 dark:text-slate-200">{project.startDate || '—'}</span>



                </div>



                <div>



                  <span className="text-slate-400 font-medium">Target Due Date: </span>



                  <span className="font-bold text-slate-800 dark:text-slate-200">{project.dueDate || '—'}</span>



                </div>



              </div>



            </div>



          </div>



        </div>



      </div>







      {/* Horizontal Main Content Grid */}



      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">



        {/* Left Column: Assigned Team Members & Comments */}
        <div id="project-team-section" className="lg:col-span-7 xl:col-span-7 space-y-6">
          <ProjectTeam



            project={project}



            team={assignedTeam}



            lead={project.lead || 'Unassigned'}



            manager={project.manager || project.project_manager || project.projectManager || 'Unassigned'}



            reviewer={project.reviewerName || project.reviewer || 'Unassigned'}



            currentUser={user}



            projectTasks={projectTasks}



            projectId={project.project_id || project.id || id}



            projectTitle={project.title}



            projectDueDate={project.dueDate || project.due_date || project.deadline}



            onRefreshTasks={(newlyCreated) => {
              if (newlyCreated) {
                updateProjectTasksState([newlyCreated], projectId);
              }



              const active = project || projectData || findMatchingProject(projects, id);



              taskService.getTasks()



                .then((allTasks) => {



                  if (allTasks) dispatch(setTasks(allTasks));



                  const filtered = (allTasks || []).filter((t) => isTaskForProject(t, active, id));



                  updateProjectTasksState(filtered, projectId);



                })



                .catch((err) => console.error('Failed to refresh project tasks:', err));



            }}



            showAssignButton={(isProjectLead || isAdmin) && !isClosed}



            onAddMember={() => setIsAssignTeamModalOpen(true)}



            onMemberProgressUpdate={handleMemberProgressUpdate}



            onApplyCalculatedProgress={handleApplyCalculatedProgress}



            canEditProgress={!isClosed && (isAssignedMember || isProjectLead || isAdmin)}



            isLeadOrAdmin={isProjectLead || isAdmin}



          />

          {(isAdmin || isProjectLead || isManagerOrAbove || isAssignedMember || canUserCommentOnProject(project, fullUser)) && (
            <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm">



              <ProjectCommentSection



                project={project}



                currentUser={user}
                canComment={isAdmin || isProjectLead || isManagerOrAbove || isAssignedMember || canUserCommentOnProject(project, fullUser)}
                comments={deduplicateComments(comments)}



                onDeleteComment={handleDeleteComment}



                onEditComment={handleEditComment}



                onPostComment={async ({ message, type, author, image_url }) => {



                  setIsPostingComment(true);



                  try {



                    const created = await projectService.createProjectComment(projectId, {



                      author_name: author,



                      message,



                      comment_type: type,



                      image_url,



                    }, project);



                    if (created) {



                      setComments((prev) => deduplicateComments([created, ...prev]));



                    }



                    const fresh = await projectService.getProjectComments(projectId, project);



                    const filtered = Array.isArray(fresh)



                      ? fresh.filter(c => !c.project_id || isSameProjectId(c.project_id, projectId))



                      : [];



                    setComments(deduplicateComments([...(created ? [created] : []), ...filtered]));



                  } catch (error) {



                    console.error('Failed to post comment:', error);



                  } finally {



                    setIsPostingComment(false);



                  }



                }}



                isPosting={isPostingComment}



              />



            </section>



          )}



        </div>







        {/* Right Column: Project Documents & Close Project Actions */}



        <div className="lg:col-span-5 xl:col-span-5 space-y-6">



          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm">



            {(() => {



              const isTeamDoc = (d) => {
                const t = String(d?.doc_type || d?.category || '').toLowerCase().trim();
                return t === 'team';
              };
              const clientDocs = (documents || []).filter((d) => !isTeamDoc(d));
              const teamDocs = (documents || []).filter((d) => isTeamDoc(d));



              const displayedDocs = activeDocTab === 'client' ? clientDocs : teamDocs;



              const canUploadCurrent = activeDocTab === 'client' ? canAddClientDoc : canAddTeamDoc;







              return (



                <>



                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">



                    <div>



                      <h2 className="text-base font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">



                        <FileText className="w-4 h-4 text-primary-600" /> Project Documents ({documents.length})



                      </h2>







                    </div>







                    <div className="flex items-center gap-3">



                      <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">



                        <button



                          type="button"



                          onClick={() => setActiveDocTab('client')}



                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeDocTab === 'client'



                              ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'



                              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'



                            }`}



                        >



                          Client Documents ({clientDocs.length})



                        </button>



                        <button



                          type="button"



                          onClick={() => setActiveDocTab('team')}



                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeDocTab === 'team'



                              ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'



                              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'



                            }`}



                        >



                          Team Documents ({teamDocs.length})



                        </button>



                      </div>







                      {canUploadCurrent && (



                        <label



                          title={`Upload ${activeDocTab === 'client' ? 'Client' : 'Team'} Document`}



                          className="p-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white cursor-pointer transition-colors shadow-xs flex items-center justify-center"



                        >



                          <Plus className="w-4 h-4" />



                          <input



                            type="file"



                            accept=".zip,.docx,.doc,.pdf,.xlsx,.xls,.csv,.txt,.png,.jpg,.jpeg,.webp,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf"



                            className="hidden"



                            onChange={(e) => handleUpload(e, activeDocTab)}



                            disabled={isUploading}



                          />



                        </label>



                      )}



                    </div>



                  </div>







                  <div className="space-y-2">



                    {displayedDocs.length === 0 ? (



                      <div className="py-6 text-center rounded-xl bg-slate-50/50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800">



                        <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-1" />



                        <p className="text-xs text-slate-400 font-medium">



                          No {activeDocTab === 'client' ? 'Client' : 'Team'} documents uploaded yet.



                        </p>



                        {canUploadCurrent && (



                          <p className="text-[11px] text-slate-400 mt-0.5">



                            Click the "+" button above to upload project documents.



                          </p>



                        )}



                      </div>



                    ) : (



                      displayedDocs.map((doc) => {



                        const docName = doc.file_name || doc.name || 'Document';



                        const docSize = doc.file_size || doc.size || '';



                        const uploadedBy = doc.uploaded_by || doc.uploadedBy || 'System';



                        const uploadedAt = doc.uploaded_at || doc.uploadedAt || '';



                        const targetUrl = ensureValidDownloadUrl(doc);







                        const handleDownloadClick = (e) => {



                          e.stopPropagation();



                          if (!targetUrl || targetUrl === '#') {



                            alert('Document URL not available.');



                            return;



                          }







                          if (targetUrl.startsWith('data:') || targetUrl.startsWith('blob:')) {



                            const link = document.createElement('a');



                            link.href = targetUrl;



                            link.download = docName;



                            document.body.appendChild(link);



                            link.click();



                            document.body.removeChild(link);



                          } else {



                            window.open(targetUrl, '_blank');



                          }



                        };







                        return (



                          <div



                            key={doc.id || docName}



                            onClick={() => setViewingDoc(doc)}



                            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 hover:border-primary-300 dark:hover:border-primary-700 transition-all group cursor-pointer"



                            title="Click to view document in dashboard"



                          >



                            <div className="flex items-center gap-3 min-w-0 flex-1">



                              <div



                                className="p-2 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-cyan-400 shrink-0 group-hover:bg-primary-100 dark:group-hover:bg-primary-900/50 transition-colors"



                              >



                                <FileText className="w-4 h-4" />



                              </div>



                              <div className="min-w-0 flex-1">



                                <button



                                  type="button"



                                  onClick={(e) => {



                                    e.stopPropagation();



                                    setViewingDoc(doc);



                                  }}



                                  className="text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-primary-600 dark:hover:text-cyan-400 hover:underline truncate text-left block cursor-pointer transition-colors"



                                  title="Click to view file in this page without download"



                                >



                                  {docName}



                                </button>



                                <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">



                                  {docSize && <span>{docSize}</span>}



                                  {docSize && <span>•</span>}



                                  <span>Uploaded by {uploadedBy}</span>



                                  {uploadedAt && <span>• {uploadedAt}</span>}



                                </div>



                              </div>



                            </div>







                            <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>



                              <button



                                type="button"



                                onClick={(e) => {



                                  e.stopPropagation();



                                  handleDownloadClick();



                                }}



                                className="p-2 rounded-xl bg-slate-100 hover:bg-primary-50 dark:bg-slate-700/80 dark:hover:bg-primary-950/60 text-slate-600 hover:text-primary-600 dark:text-slate-300 dark:hover:text-cyan-400 border border-slate-200 dark:border-slate-600 shadow-2xs transition-colors cursor-pointer"



                                title="Download Document"



                              >



                                <Download className="w-4 h-4" />



                              </button>



                              <button



                                type="button"



                                onClick={(e) => {



                                  e.stopPropagation();



                                  handleDeleteDocument(doc.id || docName, docName);



                                }}



                                className="p-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"



                                title="Delete Document"



                              >



                                <Trash2 className="w-4 h-4" />



                              </button>



                            </div>



                          </div>



                        );



                      })



                    )}



                  </div>



                </>



              );



            })()}



          </section>







          {!isEmployee && (



            <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">



              {isClosed ? (



                <div>



                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">



                    <div>



                      <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">



                        Project Closure Record



                      </h2>



                      <p className="text-xs text-slate-500 mt-1">



                        This project has been completed.



                      </p>



                    </div>



                    <div className="flex items-center gap-2">



                      <Badge variant="success" size="sm">Completed & Closed</Badge>



                      <Button



                        variant="outline"



                        size="sm"



                        icon={FileText}



                        onClick={() => setIsReportModalOpen(true)}



                      >



                        View Project Report



                      </Button>



                    </div>



                  </div>







                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-4">



                    <div>



                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Progress Percentage</span>



                      <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1">{calculatedTeamAverage}%</p>



                    </div>



                    <div>



                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Capital Spent</span>



                      <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1">{formatCurrency(project.spent)}</p>



                    </div>



                    <div>



                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Time Taken to Complete</span>



                      <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1">{project.timeTaken || '—'}</p>



                    </div>



                    <div>



                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Closing Comments</span>



                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 whitespace-pre-wrap">{project.closeComments || '—'}</p>



                    </div>



                  </div>



                </div>



              ) : (



                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">



                  <div>



                    <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">



                      Close Project



                    </h2>







                  </div>



                  <Button variant="danger" size="sm" icon={Archive} onClick={openCloseModal} className="whitespace-nowrap shrink-0">



                    Close Project



                  </Button>



                </div>



              )}



            </section>



          )}







          {/* Dynamic Project Analytics Charts */}



          <ProjectAnalyticsCharts project={project} projectTasks={projectTasks} team={assignedTeam} />



        </div>



      </div>







      {!isEmployee && (



        <Modal



          isOpen={isCloseModalOpen}



          onClose={() => setIsCloseModalOpen(false)}



          title="Close Project"



          subtitle="Capture spend, duration, and closing details."



        >



          <form onSubmit={handleCloseProject} className="space-y-4">



            <Input



              label="Progress Percentage (%)"



              name="progress"



              type="text"



              value={`${calculatedTeamAverage}%`}



              disabled



              readOnly



              helperText="Current project progress automatically calculated from team tasks."



            />







            {calculatedTeamAverage < 100 && (



              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">



                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />



                <div>



                  <span className="font-bold block">Closing Project Below 100% Progress ({calculatedTeamAverage}%)</span>



                  <span>Closing notes explaining the rationale for closing an incomplete project are required.</span>



                </div>



              </div>



            )}







            <Input



              label="Capital Spent"



              name="spent"



              type="number"



              min="0"



              value={closeForm.spent}



              onChange={(event) => setCloseForm((current) => ({ ...current, spent: event.target.value }))}



              required



            />



            <Input



              label="Time Taken to Complete"



              name="timeTaken"



              value={closeForm.timeTaken}



              onChange={(event) => setCloseForm((current) => ({ ...current, timeTaken: event.target.value }))}



              placeholder="e.g. 42 days"



              required



            />



            <div className="space-y-1.5">



              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">



                Closing Comments {calculatedTeamAverage < 100 ? <span className="text-rose-500 font-bold">*</span> : <span className="text-slate-400 font-normal">(Optional)</span>}



              </label>



              <textarea



                name="comments"



                rows={4}



                value={closeForm.comments}



                onChange={(event) => setCloseForm((current) => ({ ...current, comments: event.target.value }))}



                placeholder={Number(project?.progress || 0) < 100 ? "Closing notes or rationale for closing incomplete project..." : "Closing notes, handover rationale, or optional comments..."}



                required={Number(project?.progress || 0) < 100}



                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/30"



              />



            </div>



            <div className="flex items-center justify-end gap-3 pt-2">



              <Button type="button" variant="secondary" size="md" onClick={() => setIsCloseModalOpen(false)}>



                Cancel



              </Button>



              <Button type="submit" variant="danger" size="md" isLoading={isClosing}>



                Confirm Close



              </Button>



            </div>



          </form>



        </Modal>



      )}







      {/* Inline Document Viewer Modal */}



      {viewingDoc && (



        <Modal



          isOpen={Boolean(viewingDoc)}



          onClose={() => setViewingDoc(null)}



          maxWidth="max-w-6xl"



          title={`Document Viewer: ${viewingDoc.file_name || viewingDoc.name || 'Document'}`}



          subtitle={`Type: ${(viewingDoc.doc_type || viewingDoc.category || 'client').toUpperCase()} Document • Uploaded by ${viewingDoc.uploaded_by || viewingDoc.uploadedBy || 'System'} ${viewingDoc.uploaded_at || viewingDoc.uploadedAt ? `on ${viewingDoc.uploaded_at || viewingDoc.uploadedAt}` : ''}`}



        >



          {(() => {



            const docName = viewingDoc.file_name || viewingDoc.name || 'Document';



            const docSize = viewingDoc.file_size || viewingDoc.size || '';



            const targetUrl = ensureValidDownloadUrl(viewingDoc);







            const handleDownloadFromModal = () => {



              if (!targetUrl || targetUrl === '#') {



                alert('Document URL not available.');



                return;



              }



              if (targetUrl.startsWith('data:') || targetUrl.startsWith('blob:')) {



                const link = document.createElement('a');



                link.href = targetUrl;



                link.download = docName;



                document.body.appendChild(link);



                link.click();



                document.body.removeChild(link);



              } else {



                window.open(targetUrl, '_blank');



              }



            };







            const ext = docName.split('.').pop()?.toLowerCase() || '';



            const isImage = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext);



            const isPdf = ext === 'pdf';



            const isZip = ext === 'zip';



            const isDocx = ext === 'docx' || ext === 'doc';



            const isExcel = ['xlsx', 'xls', 'csv'].includes(ext);



            const isText = ['txt', 'json', 'md', 'log', 'js', 'html', 'css', 'py', 'sql', 'xml', 'yaml', 'yml'].includes(ext);







            return (



              <div className="space-y-4">



                {/* Document Metadata Banner */}



                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">



                  <div className="flex items-center gap-3">



                    <div className="p-2 rounded-lg bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400">



                      <FileText className="w-5 h-5" />



                    </div>



                    <div>



                      <h4 className="font-medium text-slate-800 dark:text-slate-100">{docName}</h4>



                      <p className="text-[11px] text-slate-400 mt-0.5">



                        {docSize && `${docSize} • `}



                        Category: {(viewingDoc.doc_type || viewingDoc.category || 'client').toUpperCase()} Document



                      </p>



                    </div>



                  </div>



                  <div className="flex items-center gap-2">



                    <Button variant="primary" size="sm" icon={Download} onClick={handleDownloadFromModal}>



                      Download



                    </Button>



                    <button



                      type="button"



                      onClick={() => {



                        handleDeleteDocument(viewingDoc.id || docName, docName);



                        setViewingDoc(null);



                      }}



                      className="p-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 transition-colors"



                      title="Delete Document"



                    >



                      <Trash2 className="w-4 h-4" />



                    </button>



                  </div>



                </div>







                {/* Main Inline Document Preview / Reader Box */}



                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 overflow-hidden shadow-inner min-h-[380px] relative">



                  {targetUrl !== '#' && isDocx ? (
                    <React.Suspense fallback={<div className="p-6 text-center text-sm text-slate-400">Loading document preview...</div>}>
                      <DocxViewer
                        targetUrl={targetUrl}
                        docName={docName}
                        onDownload={handleDownloadFromModal}
                      />
                    </React.Suspense>
                  ) : targetUrl !== '#' && isExcel ? (
                    <React.Suspense fallback={<div className="p-6 text-center text-sm text-slate-400">Loading spreadsheet preview...</div>}>
                      <ExcelViewer
                        targetUrl={targetUrl}
                        docName={docName}
                        onDownload={handleDownloadFromModal}
                      />
                    </React.Suspense>



                  ) : targetUrl !== '#' && isImage ? (



                    <div className="flex items-center justify-center p-4 bg-slate-950 min-h-[440px] rounded-xl">



                      <img src={targetUrl} alt={docName} className="max-h-[480px] max-w-full object-contain rounded-lg shadow-md" />



                    </div>



                  ) : targetUrl !== '#' && isPdf ? (



                    <iframe



                      src={targetUrl}



                      title={docName}



                      className="w-full h-[540px] border-0 rounded-xl bg-white"



                    />



                  ) : targetUrl !== '#' && isText ? (



                    <TextDocumentViewer targetUrl={targetUrl} docName={docName} />



                  ) : isZip ? (



                    <ZipArchiveViewer targetUrl={targetUrl} docName={docName} docSize={docSize} onDownloadFull={handleDownloadFromModal} />



                  ) : (



                    <div className="p-8 text-center bg-slate-900 text-slate-200 rounded-xl space-y-4 border border-slate-800 min-h-[380px] flex flex-col justify-center items-center">



                      <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center text-cyan-400">



                        <FileText className="w-7 h-7" />



                      </div>



                      <div className="space-y-1.5 max-w-md mx-auto">



                        <h3 className="text-sm font-medium text-white">{docName}</h3>



                        <p className="text-xs text-slate-400 font-medium">



                          {docSize ? `File Size: ${docSize} • ` : ''}Project Document File



                        </p>



                        <p className="text-xs text-slate-400 pt-1">



                          This document file is stored and ready for access. Click below to download the file.



                        </p>



                      </div>



                      <div className="pt-2">



                        <Button variant="primary" size="md" icon={Download} onClick={handleDownloadFromModal}>



                          Download Document



                        </Button>



                      </div>



                    </div>



                  )}



                </div>







                <div className="flex items-center justify-end gap-2 pt-2">



                  <Button variant="secondary" size="md" onClick={() => setViewingDoc(null)}>



                    Close



                  </Button>



                </div>



              </div>



            );



          })()}



        </Modal>



      )}















      {/* Assign Team & Tasks Modal */}



      <AssignTeamModal



        isOpen={isAssignTeamModalOpen}



        onClose={() => setIsAssignTeamModalOpen(false)}



        project={project}



        onSave={async (updated, notificationAssignments) => {



          dispatch(updateProject(updated));



          setProjectData(updated);



          if (notificationAssignments && notificationAssignments.length > 0) {



            setTeamMailData({ project: updated, assignments: notificationAssignments });



          }



          try {



            const allTasks = await taskService.getTasks();



            if (allTasks) dispatch(setTasks(allTasks));



            const active = updated || projectData || findMatchingProject(projects, id);



            const filtered = (allTasks || []).filter((t) => isTaskForProject(t, active, id));



            updateProjectTasksState(filtered, id);



          } catch (err) {



            console.error('Failed to reload tasks after assign:', err);



          }



          try {



            const freshComments = await projectService.getProjectComments(projectId, updated);



            const filtered = Array.isArray(freshComments)



              ? freshComments.filter(c => !c.project_id || isSameProjectId(c.project_id, projectId))



              : [];



            setComments(deduplicateComments(filtered));



          } catch (cErr) {



            console.warn('Failed to refresh comments after team assignment:', cErr);



          }



        }}



      />







      <SendTeamMailModal



        isOpen={!!teamMailData}



        onClose={() => setTeamMailData(null)}



        project={teamMailData?.project}



        assignments={teamMailData?.assignments}



      />







      {/* Single Project Report Modal */}



      {isReportModalOpen && (



        <Modal



          isOpen={isReportModalOpen}



          onClose={() => setIsReportModalOpen(false)}



          maxWidth="max-w-4xl"



        >



          <div className="max-h-[80vh] overflow-y-auto pr-1">



            <MPXLetterheadPad



              title={`SINGLE PROJECT AUDIT REPORT: ${project.title}`}



              subtitle={`Project Code: ${project.id || 'PRJ'}`}



            >



              {/* 1. PROJECT OVERVIEW */}



              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">



                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">



                  <span className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-cyan-400">1. Project Overview</span>



                  <Badge variant={isClosed ? 'success' : project.status === 'in_progress' ? 'primary' : 'warning'} size="sm">



                    {isClosed ? 'Completed & Closed' : String(project.status || 'in_progress').replace('_', ' ').toUpperCase()}



                  </Badge>



                </div>



                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">



                  <div>



                    <span className="text-[10px] text-slate-400 font-semibold block">Project ID / Code</span>



                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{project.id}</span>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-semibold block">Client / Account</span>



                    <span className="font-extrabold text-slate-900 dark:text-slate-100 truncate block">{project.client || 'General'}</span>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-semibold block">Project Lead</span>



                    <span className="font-extrabold text-slate-900 dark:text-slate-100 truncate block">{project.lead || 'Unassigned'}</span>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-semibold block">Overall Progress</span>



                    <span className="font-extrabold text-primary-600 dark:text-cyan-400">{calculatedTeamAverage > 0 ? calculatedTeamAverage : (Number(project.progress) || 0)}%</span>



                  </div>



                </div>



                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">



                  <strong>Executive Statement:</strong> Project <strong className="font-mono">{project.id}</strong> ({project.title}) is managed under the leadership of <strong>{project.lead || 'Unassigned'}</strong> for client account <strong>{project.client || 'General'}</strong>. Overall delivery completion is currently standing at <strong>{calculatedTeamAverage > 0 ? calculatedTeamAverage : (Number(project.progress) || 0)}%</strong>.



                </p>



              </div>







              {/* 2. DELIVERY & CAPITAL BURN */}



              <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">



                <h4 className="text-xs font-medium text-primary-600 dark:text-cyan-400 uppercase tracking-wider">



                  2. Delivery & Capital Burn



                </h4>



                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Budget</span>



                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">



                      {project.budget !== null && project.budget !== undefined && Number(project.budget) > 0



                        ? formatCurrency(project.budget)



                        : 'No Budget'}



                    </p>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Capital Spent</span>



                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{formatCurrency(project.spent || 0)}</p>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Remaining Budget</span>



                    <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">



                      {project.budget !== null && project.budget !== undefined && Number(project.budget) > 0



                        ? formatCurrency(Math.max(0, (Number(project.budget) || 0) - (Number(project.spent) || 0)))



                        : 'N/A'}



                    </p>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Capital Burn Rate</span>



                    <p className="text-sm font-extrabold text-amber-600 dark:text-amber-400">



                      {project.budget !== null && project.budget !== undefined && Number(project.budget) > 0



                        ? `${((Number(project.spent) / Number(project.budget)) * 100).toFixed(1)}%`



                        : '0%'}



                    </p>



                  </div>



                </div>



              </div>







              {/* 3. TASK PERFORMANCE */}



              <div className="space-y-2 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">



                <h4 className="text-xs font-medium text-primary-600 dark:text-cyan-400 uppercase tracking-wider">



                  3. Task Performance ({projectTasks.length} Total Tasks)



                </h4>



                {(() => {



                  const currentKanbanCols = kanbanColumns && kanbanColumns.length > 0 ? kanbanColumns : getKanbanBoardColumns();



                  const columnCounts = currentKanbanCols.map((col) => {



                    const count = (projectTasks || []).filter((t) => normalizeTaskStatusId(t, currentKanbanCols) === col.id).length;



                    const style = getKanbanColumnCardStyle(col);



                    return {



                      ...col,



                      count,



                      style,



                    };



                  });







                  return (



                    <div className="flex flex-wrap gap-2 text-center">



                      {columnCounts.map((col) => (



                        <div



                          key={col.id}



                          className={`p-2.5 rounded-xl ${col.style.bg} flex-1 min-w-[95px] border ${col.style.border || 'border-transparent'}`}



                        >



                          <span className={`text-[10px] ${col.style.labelColor} font-bold block truncate`} title={col.title}>



                            {col.style.label}



                          </span>



                          <span className={`text-sm font-extrabold ${col.style.countColor}`}>



                            {col.count}



                          </span>



                        </div>



                      ))}



                    </div>



                  );



                })()}



              </div>



              {/* 4. RESOURCE ALLOCATION */}



              <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">



                <h4 className="text-xs font-medium text-primary-600 dark:text-cyan-400 uppercase tracking-wider">



                  4. Resource Allocation ({teamMemberList.length} Assigned Members)



                </h4>



                {teamMemberList.length === 0 ? (



                  <p className="text-xs text-slate-400 italic">No team members assigned.</p>



                ) : (



                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">



                    {teamMemberList.map((m, idx) => (



                      <div key={idx} className="p-2.5 flex items-center justify-between bg-white dark:bg-slate-900">



                        <span className="font-semibold text-slate-800 dark:text-slate-200">{m.name}</span>



                        {m.role && (



                          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{m.role}</span>



                        )}



                      </div>



                    ))}



                  </div>



                )}



              </div>







              {/* 5. RISK & ISSUES */}



              <div className="space-y-2 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">



                <h4 className="text-xs font-medium text-primary-600 dark:text-cyan-400 uppercase tracking-wider">



                  5. Risk & Issues



                </h4>



                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">



                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">



                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Budget Overrun Risk</span>



                    <p className="font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">



                      {Number(project.spent) > Number(project.budget) && Number(project.budget) > 0 ? (



                        <span className="text-rose-600 font-bold">YES — Capital spent exceeds initial budget</span>



                      ) : (



                        <span className="text-emerald-600 font-bold">LOW — Capital spent within budget limits</span>



                      )}



                    </p>



                  </div>



                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">



                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Schedule Adherence</span>



                    <p className="font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">



                      {!isClosed && project?.dueDate && !isNaN(new Date(project.dueDate).getTime()) && new Date(project.dueDate) < new Date() ? (



                        <span className="text-rose-600 font-bold">DELAY RISK — Past due date ({project.dueDate})</span>



                      ) : (



                        <span className="text-emerald-600 font-bold">ON SCHEDULE — Within target timeframe</span>



                      )}



                    </p>



                  </div>



                </div>



              </div>







              {/* 6. DOCUMENTS & COMMENTS */}



              <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">



                <h4 className="text-xs font-medium text-primary-600 dark:text-cyan-400 uppercase tracking-wider">



                  6. Documents & Comments



                </h4>



                <div className="space-y-3">



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">



                      Attached Documents ({documents.length})



                    </span>



                    {documents.length === 0 ? (



                      <p className="text-slate-500 italic text-[11px]">No attached files uploaded for this project.</p>



                    ) : (



                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">



                        {documents.map((doc, idx) => (



                          <div key={idx} className="flex items-center justify-between p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]">



                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">



                              {doc.file_name || doc.name || doc.filename || `Document_${idx + 1}`}



                            </span>



                            <span className="text-slate-500 text-[10px]">



                              {doc.category || doc.type || 'Attachment'} • {doc.uploaded_by || doc.author || 'Lead'}



                            </span>



                          </div>



                        ))}



                      </div>



                    )}



                  </div>



                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700">



                    {(() => {



                      const displayComments = deduplicateComments(comments);



                      return (



                        <>



                          <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">



                            Project Comments & Activity Logs ({displayComments.length})



                          </span>



                          {displayComments.length === 0 ? (



                            <p className="text-slate-500 italic text-[11px]">No activity comments recorded.</p>



                          ) : (



                            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">



                              {displayComments.map((comment, idx) => {



                                const { cleanText, imageUrl } = parseCommentData(comment);



                                const lines = cleanText ? cleanText.split(/\r?\n/) : [];







                                return (



                                  <div key={idx} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1">



                                    <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200 text-[10px]">



                                      <span>{comment.author_name || comment.author || 'Team Member'}</span>



                                      <span className="text-slate-400 font-mono">



                                        {comment.updated_at || comment.created_at || comment.date ? (() => {



                                          const d = new Date(comment.updated_at || comment.created_at || comment.date);



                                          return isNaN(d.getTime()) ? String(comment.updated_at || comment.created_at || comment.date).slice(0, 10) : d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });



                                        })() : '—'}



                                        {(comment.is_edited || comment.edited) ? ' (edited)' : ''}



                                      </span>



                                    </div>



                                    {cleanText ? (



                                      <div className="text-slate-600 dark:text-slate-300 break-words break-all text-[11px] leading-relaxed">



                                        {lines.map((line, lIdx) => {



                                          if (/^[ \t]*[-=_~]{3,}[ \t]*$/.test(line)) {



                                            return <hr key={lIdx} className="my-1 border-t border-slate-200 dark:border-slate-700 w-full" />;



                                          }



                                          return (



                                            <React.Fragment key={lIdx}>



                                              {line}



                                              {lIdx < lines.length - 1 && <br />}



                                            </React.Fragment>



                                          );



                                        })}



                                      </div>



                                    ) : null}



                                    {imageUrl && (



                                      <div className="pt-1">



                                        <button



                                          type="button"



                                          onClick={() => setCommentPreviewImage(imageUrl)}



                                          className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-primary-400 transition-colors group text-[10px]"



                                          title="View attached image"



                                        >



                                          <img



                                            src={imageUrl}



                                            alt="Attachment"



                                            loading="lazy"



                                            onError={(e) => { e.currentTarget.style.display = 'none'; }}



                                            className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700"



                                          />



                                          <span className="text-primary-600 dark:text-cyan-400 font-semibold group-hover:underline">



                                            View Attached Image



                                          </span>



                                        </button>



                                      </div>



                                    )}



                                  </div>



                                );



                              })}



                            </div>



                          )}



                        </>



                      );



                    })()}



                  </div>



                </div>



              </div>







              {/* 7. PROJECT CLOSURE */}



              <div className="space-y-2 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">



                <h4 className="text-xs font-medium text-primary-600 dark:text-cyan-400 uppercase tracking-wider">



                  7. Project Closure



                </h4>



                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Closure Status</span>



                    <p className="font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">



                      {isClosed ? 'Closed & Completed' : 'Active / In-Progress'}



                    </p>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Time Taken to Complete</span>



                    <p className="font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">



                      {project.timeTaken || defaultTimeTaken(project.startDate) || '—'}



                    </p>



                  </div>



                  <div>



                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Final Capital Spent</span>



                    <p className="font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">



                      {formatCurrency(project.spent || 0)}



                    </p>



                  </div>



                  {project.closeComments && (



                    <div className="sm:col-span-3 pt-2 border-t border-slate-200 dark:border-slate-700">



                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Closing Comments</span>



                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-wrap">{project.closeComments}</p>



                    </div>



                  )}



                </div>



              </div>







              {/* Modal Action Buttons */}



              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">



                <Button



                  variant="primary"



                  size="md"



                  icon={Download}



                  onClick={() => exportProjectPDF(project, deduplicateComments(comments), documents, projectTasks)}



                >



                  Download PDF Report



                </Button>



                <Button variant="secondary" size="md" onClick={() => setIsReportModalOpen(false)}>



                  Close Report



                </Button>



              </div>



            </MPXLetterheadPad>



          </div>



        </Modal>



      )}







      {/* Lightbox for Comment Image Preview */}



      {commentPreviewImage && (



        <div



          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"



          onClick={() => setCommentPreviewImage(null)}



        >



          <div



            className="relative max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-2 space-y-2 flex flex-col items-center"



            onClick={(e) => e.stopPropagation()}



          >



            <div className="w-full flex items-center justify-between px-3 py-1.5 border-b border-slate-800">



              <span className="text-xs font-bold text-slate-200">Attached Image View</span>



              <button



                type="button"



                onClick={() => setCommentPreviewImage(null)}



                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"



              >



                <X className="w-5 h-5" />



              </button>



            </div>



            <div className="max-h-[75vh] overflow-auto flex items-center justify-center w-full p-2">



              <img



                src={commentPreviewImage}



                alt="Comment attachment"



                className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-lg"



              />



            </div>



          </div>



        </div>



      )}







      {/* Dynamic ConfirmDialog */}



      <ConfirmDialog



        isOpen={!!confirmDialog}



        onClose={() => setConfirmDialog(null)}



        onConfirm={confirmDialog?.onConfirm}



        title={confirmDialog?.title}



        message={confirmDialog?.message}



        confirmText={confirmDialog?.confirmText}



        cancelText={confirmDialog?.cancelText}



        variant={confirmDialog?.variant || 'danger'}



        isLoading={confirmDialog?.isLoading || false}



      />



    </div>



  );



};







export default ProjectDetails;