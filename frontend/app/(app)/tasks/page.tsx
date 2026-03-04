'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function TasksPage() {
    const [tasks, setTasks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getAllTasks().then(d => setTasks(d.tasks || [])).catch(console.error).finally(() => setLoading(false));
    }, []);

    const moduleColor: Record<string, string> = { planner: 'badge-primary', project: 'badge-success' };

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-2xl font-bold text-white">All Tasks</h1>
                <p className="text-surface-200/50 mt-1">Merged task list from all modules</p>
            </div>
            {loading ? (
                <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="glass-card p-6 h-16 animate-pulse-glow" />)}</div>
            ) : tasks.length === 0 ? (
                <div className="glass-card p-12 text-center text-surface-200/40">No pending tasks. Great job! 🎉</div>
            ) : (
                <div className="space-y-2 stagger-children">
                    {tasks.map((t, i) => (
                        <div key={i} className="glass-card p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className={`w-2 h-2 rounded-full ${t.module === 'planner' ? 'bg-primary-400' : 'bg-accent-400'}`} />
                                <div>
                                    <p className="text-sm font-medium text-white">{t.title}</p>
                                    <p className="text-xs text-surface-200/40">{t.type}{t.date ? ` · ${t.date}` : ''}</p>
                                </div>
                            </div>
                            <span className={`badge ${moduleColor[t.module] || 'badge-primary'}`}>{t.module}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
