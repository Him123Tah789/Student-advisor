const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

class ApiClient {
    private token: string | null = null;

    setToken(token: string | null) {
        this.token = token;
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
    }

    getToken(): string | null {
        if (!this.token && typeof window !== 'undefined') {
            this.token = localStorage.getItem('token');
        }
        return this.token;
    }

    private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
        const headers: Record<string, string> = {
            ...(options.headers as Record<string, string> || {}),
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        // Don't set Content-Type for FormData
        if (!(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        const res = await fetch(`${API_URL}${path}`, {
            ...options,
            headers,
        });

        if (!res.ok) {
            const error = await res.json().catch(() => ({ detail: 'Request failed' }));
            throw new Error(error.detail || `HTTP ${res.status}`);
        }

        if (res.status === 204) return {} as T;
        return res.json();
    }

    // Auth
    register(data: { email: string; password: string; full_name: string }) {
        return this.request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) });
    }

    login(data: { email: string; password: string }) {
        return this.request<{ access_token: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
    }

    getMe() {
        return this.request<{ id: string; email: string; full_name: string }>('/api/auth/me');
    }

    // Dashboard
    getDashboard() {
        return this.request<any>('/api/dashboard');
    }

    // Calendar
    getCalendar(start?: string, end?: string) {
        const params = new URLSearchParams();
        if (start) params.set('start', start);
        if (end) params.set('end', end);
        return this.request<any>(`/api/calendar?${params}`);
    }

    // Tasks
    getAllTasks() {
        return this.request<any>('/api/tasks');
    }

    // Notifications
    getNotifications() {
        return this.request<any[]>('/api/notifications');
    }

    markNotificationRead(id: string) {
        return this.request(`/api/notifications/${id}/read`, { method: 'PATCH' });
    }

    // Courses (Planner)
    createCourse(formData: FormData) {
        return this.request<any>('/api/courses', { method: 'POST', body: formData });
    }

    getCourses() {
        return this.request<any[]>('/api/courses');
    }

    getCourse(id: string) {
        return this.request<any>(`/api/courses/${id}`);
    }

    extractSyllabus(courseId: string) {
        return this.request<any>(`/api/courses/${courseId}/extract`, { method: 'POST' });
    }

    getTopics(courseId: string) {
        return this.request<any[]>(`/api/courses/${courseId}/topics`);
    }

    updateTopic(courseId: string, topicId: string, data: any) {
        return this.request<any>(`/api/courses/${courseId}/topics/${topicId}`, { method: 'PATCH', body: JSON.stringify(data) });
    }

    getDeadlines(courseId: string) {
        return this.request<any[]>(`/api/courses/${courseId}/deadlines`);
    }

    getStudyTasks(courseId: string, date?: string) {
        const params = date ? `?date_filter=${date}` : '';
        return this.request<any[]>(`/api/courses/${courseId}/study-tasks${params}`);
    }

    updateStudyTask(taskId: string, data: any) {
        return this.request<any>(`/api/courses/study-tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(data) });
    }

    getReadiness(courseId: string) {
        return this.request<any>(`/api/courses/${courseId}/readiness`);
    }

    getWarnings(courseId: string) {
        return this.request<any>(`/api/courses/${courseId}/warnings`);
    }

    createRevisionPlan(courseId: string) {
        return this.request<any[]>(`/api/courses/${courseId}/revision-plan`, { method: 'POST' });
    }

    // Projects
    createProject(data: any) {
        return this.request<any>('/api/projects', { method: 'POST', body: JSON.stringify(data) });
    }

    getProjects() {
        return this.request<any[]>('/api/projects');
    }

    getProject(id: string) {
        return this.request<any>(`/api/projects/${id}`);
    }

    joinProject(projectId: string, inviteCode: string) {
        return this.request(`/api/projects/${projectId}/join?invite_code=${inviteCode}`, { method: 'POST' });
    }

    getMembers(projectId: string) {
        return this.request<any[]>(`/api/projects/${projectId}/members`);
    }

    getProjectTasks(projectId: string, status?: string) {
        const params = status ? `?status=${status}` : '';
        return this.request<any[]>(`/api/projects/${projectId}/tasks${params}`);
    }

    createProjectTask(projectId: string, data: any) {
        return this.request<any>(`/api/projects/${projectId}/tasks`, { method: 'POST', body: JSON.stringify(data) });
    }

    updateProjectTask(projectId: string, taskId: string, data: any) {
        return this.request<any>(`/api/projects/${projectId}/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(data) });
    }

    getChecklist(projectId: string) {
        return this.request<any[]>(`/api/projects/${projectId}/checklist`);
    }

    updateChecklist(projectId: string, itemId: string, data: any) {
        return this.request<any>(`/api/projects/${projectId}/checklist/${itemId}`, { method: 'PATCH', body: JSON.stringify(data) });
    }

    addVersionLink(projectId: string, data: any) {
        return this.request<any>(`/api/projects/${projectId}/version-links`, { method: 'POST', body: JSON.stringify(data) });
    }

    getVersionLinks(projectId: string) {
        return this.request<any[]>(`/api/projects/${projectId}/version-links`);
    }

    createMeeting(projectId: string, data: any) {
        return this.request<any>(`/api/projects/${projectId}/meetings`, { method: 'POST', body: JSON.stringify(data) });
    }

    getMeetings(projectId: string) {
        return this.request<any[]>(`/api/projects/${projectId}/meetings`);
    }

    getContributions(projectId: string) {
        return this.request<any[]>(`/api/projects/${projectId}/contributions`);
    }

    // Writing
    createWritingSession(data: any) {
        return this.request<any>('/api/writing/sessions', { method: 'POST', body: JSON.stringify(data) });
    }

    getWritingSessions() {
        return this.request<any[]>('/api/writing/sessions');
    }

    addSource(sessionId: string, data: any) {
        return this.request<any>(`/api/writing/sessions/${sessionId}/sources`, { method: 'POST', body: JSON.stringify(data) });
    }

    getSources(sessionId: string) {
        return this.request<any[]>(`/api/writing/sessions/${sessionId}/sources`);
    }

    paraphrase(sessionId: string, data: any) {
        return this.request<any>(`/api/writing/sessions/${sessionId}/paraphrase`, { method: 'POST', body: JSON.stringify(data) });
    }

    getParagraphs(sessionId: string) {
        return this.request<any[]>(`/api/writing/sessions/${sessionId}/paragraphs`);
    }

    generateCitation(sessionId: string, data: any) {
        return this.request<any>(`/api/writing/sessions/${sessionId}/cite`, { method: 'POST', body: JSON.stringify(data) });
    }

    checkSimilarity(sessionId: string, data: any) {
        return this.request<any>(`/api/writing/sessions/${sessionId}/similarity`, { method: 'POST', body: JSON.stringify(data) });
    }

    getEvidenceMap(sessionId: string) {
        return this.request<any[]>(`/api/writing/sessions/${sessionId}/evidence-map`);
    }

    addEvidence(sessionId: string, data: any) {
        return this.request<any>(`/api/writing/sessions/${sessionId}/evidence-map`, { method: 'POST', body: JSON.stringify(data) });
    }
}

export const api = new ApiClient();
