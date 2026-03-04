'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Link from 'next/link';

interface Project { id: string; name: string; description: string | null; invite_code: string; due_date: string | null; created_at: string; }

export default function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [form, setForm] = useState({ name: '', description: '', due_date: '' });
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        api.getProjects().then(setProjects).catch(console.error).finally(() => setLoading(false));
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        try {
            const project = await api.createProject({
                name: form.name,
                description: form.description || null,
                due_date: form.due_date || null,
            });
            setProjects(prev => [project, ...prev]);
            setShowCreate(false);
            setForm({ name: '', description: '', due_date: '' });
        } catch (err: any) {
            alert(err.message);
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">Group Projects</h1>
                    <p className="text-surface-200/50 mt-1">Manage your team projects and tasks</p>
                </div>
                <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    New Project
                </button>
            </div>

            {showCreate && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowCreate(false)}>
                    <div className="glass-card p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <h2 className="text-xl font-semibold text-white mb-6">Create New Project</h2>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Project Name *</label>
                                <input className="input-field" placeholder="e.g. CS301 Group Assignment" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Description</label>
                                <textarea className="input-field h-20 resize-none" placeholder="Brief description..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Due Date</label>
                                <input type="date" className="input-field" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1">Cancel</button>
                                <button type="submit" className="btn-primary flex-1" disabled={creating}>{creating ? 'Creating...' : 'Create Project'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[1, 2].map(i => <div key={i} className="glass-card p-6 h-40 animate-pulse-glow" />)}</div>
            ) : projects.length === 0 ? (
                <div className="glass-card p-12 text-center">
                    <svg className="w-16 h-16 text-accent-400/30 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    <h3 className="text-lg font-semibold text-white mb-2">No projects yet</h3>
                    <p className="text-surface-200/40 mb-4">Create a project and invite your team members</p>
                    <button onClick={() => setShowCreate(true)} className="btn-primary">Create First Project</button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
                    {projects.map(p => (
                        <Link key={p.id} href={`/projects/${p.id}`} className="glass-card p-6 group cursor-pointer">
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <h3 className="text-lg font-semibold text-white group-hover:text-accent-300 transition-colors">{p.name}</h3>
                                    {p.description && <p className="text-sm text-surface-200/40 mt-1">{p.description}</p>}
                                </div>
                            </div>
                            <div className="flex items-center gap-4 mt-4">
                                {p.due_date && (
                                    <div className="flex items-center gap-1.5 text-xs text-surface-200/40">
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                        Due {p.due_date}
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 text-xs text-primary-400/60">
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                                    {p.invite_code}
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
