import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const api = axios.create({ baseURL: API });

// Projects
export const createProject = (data) => api.post("/projects", data);
export const listProjects = () => api.get("/projects");
export const getProject = (id) => api.get(`/projects/${id}`);
export const updateProject = (id, data) => api.put(`/projects/${id}`, data);
export const deleteProject = (id) => api.delete(`/projects/${id}`);
export const uploadFile = (id, formData) =>
  api.post(`/projects/${id}/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const getDependencies = (id) => api.get(`/projects/${id}/dependencies`);
export const getReports = (id) => api.get(`/projects/${id}/reports`);
export const getActivity = (id) => api.get(`/projects/${id}/activity`);

// Workspace
export const getWorkspaceFiles = (id, source = "repo") =>
  api.get(`/workspace/${id}/files`, { params: { source } });
export const getFileContent = (id, path, source = "repo") =>
  api.get(`/workspace/${id}/files/${path}`, { params: { source } });
export const getWorkspaceOverview = (id) => api.get(`/workspace/${id}/overview`);
export const cleanWorkspace = (id, data) =>
  api.delete(`/workspace/${id}/clean`, { data });

// Repos
export const cloneRepo = (data) => api.post("/repos/clone", data);
export const pullRepo = (data) => api.post("/repos/pull", data);
export const getRepoStatus = (id) => api.get(`/repos/status/${id}`);

// QA Tools
export const getCodeStats = (id) => api.get(`/projects/${id}/code-stats`);
export const getTodoScan = (id) => api.get(`/projects/${id}/todo-scan`);
export const getSecretScan = (id) => api.get(`/projects/${id}/secret-scan`);
export const searchCode = (id, query) => api.get(`/projects/${id}/search`, { params: { q: query } });
export const getTestCoverage = (id) => api.get(`/projects/${id}/test-coverage`);

// QA Notes
export const listNotes = (id) => api.get(`/projects/${id}/notes`);
export const createNote = (id, data) => api.post(`/projects/${id}/notes`, data);
export const updateNote = (id, noteId, data) => api.put(`/projects/${id}/notes/${noteId}`, data);
export const deleteNote = (id, noteId) => api.delete(`/projects/${id}/notes/${noteId}`);
