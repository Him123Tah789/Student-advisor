'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import Link from 'next/link';

interface Task { id: string; title: string; description: string | null; status: string; assigned_to: string | null; due_date: string | null; }
interface Member { id: string; user_id: string; full_name: string; role: string; }
interface ChecklistItem { id: string; item_type: string; label: string; is_completed: boolean; }

export default function ProjectDetailPage() {
    const params = useParams();
    const projectId = params.projectId as string;
    const [project, setProject] = useState<any>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [members, setMembers] = useState<Member[]>([]);
    const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<'board' | 'checklist' | 'meetings'>('board');
    const [showAddTask, setShowAddTask] = useState(false);
    const [taskForm, setTaskForm] = useState({ title: '', description: '', status: 'todo' });
    const [meetingText, setMeetingText] = useState('');
    const [meetings, setMeetings] = useState<any[]>([]);
    const [processingMeeting, setProcessingMeeting] = useState(false);

    useEffect(() => {
        Promise.all([
            api.getProject(projectId),
            api.getProjectTasks(projectId),
            api.getMembers(projectId),
            api.getChecklist(projectId),
            api.getMeetings(projectId),
        ]).then(([p, t, m, c, mt]) => {
            setProject(p);
            setTasks(t);
            setMembers(m);
            setChecklist(c);
            setMeetings(mt);
        }).catch(console.error).finally(() => setLoading(false));
    }, [projectId]);

    const createTask = async (e: React.FormEvent) => {
        e.preventDefault();
        const task = await api.createProjectTask(projectId, taskForm);
        setTasks(prev => [...prev, task]);
        setShowAddTask(false);
        setTaskForm({ title: '', description: '', status: 'todo' });
    };

    const moveTask = async (task: Task, newStatus: string) => {
        const updated = await api.updateProjectTask(projectId, task.id, { status: newStatus });
        setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    };

    const toggleChecklist = async (item: ChecklistItem) => {
        const updated = await api.updateChecklist(projectId, item.id, { is_completed: !item.is_completed });
        setChecklist(prev => prev.map(c => c.id === item.id ? updated : c));
    };

    const submitMeeting = async () => {
        if (!meetingText.trim()) return;
        setProcessingMeeting(true);
        try {
            const meeting = await api.createMeeting(projectId, { raw_text: meetingText, meeting_date: new Date().toISOString().split('T')[0] });
            setMeetings(prev => [meeting, ...prev]);
            setMeetingText('');
        } catch (err: any) { alert(err.message); }
        finally { setProcessingMeeting(false); }
    };

    if (loading) return <div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="glass-card p-6 h-24 animate-pulse-glow" />)}</div>;

    const columns = ['todo', 'doing', 'done'];
    const columnLabels: Record<string, string> = { todo: 'To Do', doing: 'In Progress', done: 'Done' };
    const columnColors: Record<string, string> = { todo: 'text-surface-200/60', doing: 'text-warning-400', done: 'text-accent-400' };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center gap-3">
                <Link href="/projects" className="p-2 rounded-lg hover:bg-primary-500/10 text-surface-200/50 hover:text-primary-400 transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                </Link>
                <div className="flex-1">
                    <h1 className="text-2xl font-bold text-white">{project?.name}</h1>
                    <p className="text-surface-200/50 text-sm flex items-center gap-2">
                        {members.length} members · Invite: <code className="text-primary-400 bg-primary-500/10 px-2 py-0.5 rounded text-xs">{project?.invite_code}</code>
                    </p>
                </div>
                <button onClick={() => setShowAddTask(true)} className="btn-primary flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    Add Task
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-surface-900/50 rounded-xl p-1 w-fit">
                {(['board', 'checklist', 'meetings'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-primary-500/20 text-primary-300' : 'text-surface-200/50 hover:text-surface-200/80'}`}>
                        {t === 'board' ? 'Task Board' : t === 'checklist' ? 'Submission' : 'Meetings'}
                    </button>
                ))}
            </div>

            {/* Add Task Modal */}
            {showAddTask && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddTask(false)}>
                    <div className="glass-card p-8 w-full max-w-md" onClick={e => e.stopPropagation()}>
                        <h2 className="text-xl font-semibold text-white mb-6">Add Task</h2>
                        <form onSubmit={createTask} className="space-y-4">
                            <input className="input-field" placeholder="Task title" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required />
                            <textarea className="input-field h-20 resize-none" placeholder="Description (optional)" value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowAddTask(false)} className="btn-secondary flex-1">Cancel</button>
                                <button type="submit" className="btn-primary flex-1">Add Task</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Kanban Board */}
            {tab === 'board' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {columns.map(col => (
                        <div key={col} className="kanban-column p-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className={`text-sm font-semibold ${columnColors[col]}`}>{columnLabels[col]}</h3>
                                <span className="badge badge-primary">{tasks.filter(t => t.status === col).length}</span>
                            </div>
                            <div className="space-y-2">
                                {tasks.filter(t => t.status === col).map(task => (
                                    <div key={task.id} className="glass-card p-4 !rounded-xl">
                                        <p className="text-sm font-medium text-white mb-2">{task.title}</p>
                                        {task.description && <p className="text-xs text-surface-200/40 mb-3">{task.description}</p>}
                                        <div className="flex gap-1">
                                            {columns.filter(c => c !== col).map(target => (
                                                <button key={target} onClick={() => moveTask(task, target)} className="text-xs px-2 py-1 rounded-lg bg-surface-900/50 text-surface-200/50 hover:text-primary-300 hover:bg-primary-500/10 transition-colors">
                                                    → {columnLabels[target]}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Submission Checklist */}
            {tab === 'checklist' && (
                <div className="space-y-2 stagger-children">
                    {checklist.map(item => (
                        <div key={item.id} className="glass-card p-4 flex items-center gap-4">
                            <button onClick={() => toggleChecklist(item)} className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${item.is_completed ? 'bg-accent-500 border-accent-500' : 'border-surface-200/20 hover:border-primary-400'}`}>
                                {item.is_completed && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                            </button>
                            <div className="flex-1">
                                <p className={`text-sm font-medium ${item.is_completed ? 'text-surface-200/40 line-through' : 'text-white'}`}>{item.label}</p>
                                <p className="text-xs text-surface-200/30">{item.item_type}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Meetings */}
            {tab === 'meetings' && (
                <div className="space-y-4">
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-3">Paste Meeting Notes</h3>
                        <textarea className="input-field h-32 resize-none mb-3" placeholder="Paste your raw meeting notes here... The AI will generate structured minutes and action items." value={meetingText} onChange={e => setMeetingText(e.target.value)} />
                        <button onClick={submitMeeting} className="btn-primary" disabled={processingMeeting}>
                            {processingMeeting ? '✨ Processing with AI...' : '✨ Generate Minutes'}
                        </button>
                    </div>

                    {meetings.map(m => (
                        <div key={m.id} className="glass-card p-6">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-sm font-semibold text-white">Meeting — {m.meeting_date}</h3>
                                <span className="badge badge-primary">Auto-generated</span>
                            </div>
                            {m.minutes_json && (
                                <div className="space-y-3">
                                    {m.minutes_json.summary && <p className="text-sm text-surface-200/70">{m.minutes_json.summary}</p>}
                                    {m.minutes_json.key_decisions?.length > 0 && (
                                        <div>
                                            <p className="text-xs font-semibold text-surface-200/50 mb-1">Key Decisions</p>
                                            <ul className="list-disc list-inside text-sm text-surface-200/60 space-y-1">
                                                {m.minutes_json.key_decisions.map((d: string, i: number) => <li key={i}>{d}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {m.action_items?.length > 0 && (
                                        <div>
                                            <p className="text-xs font-semibold text-surface-200/50 mb-1">Action Items</p>
                                            <div className="space-y-1">
                                                {m.action_items.map((a: any, i: number) => (
                                                    <div key={i} className="flex items-center gap-2 text-sm text-surface-200/60">
                                                        <span className="badge badge-warning">{a.assignee}</span>
                                                        <span>{a.task}</span>
                                                        {a.deadline && <span className="text-xs text-surface-200/30">by {a.deadline}</span>}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
