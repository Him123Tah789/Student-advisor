'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function CalendarPage() {
    const [events, setEvents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getCalendar().then(d => setEvents(d.events || [])).catch(console.error).finally(() => setLoading(false));
    }, []);

    const moduleColor: Record<string, string> = { planner: 'badge-primary', project: 'badge-success' };
    const typeIcon: Record<string, string> = { exam: '🔴', assignment: '🟡', quiz: '🟠', study: '📘', revision: '📗', project_task: '🟢' };

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-2xl font-bold text-white">Unified Calendar</h1>
                <p className="text-surface-200/50 mt-1">All your deadlines, exams, and tasks in one place</p>
            </div>
            {loading ? (
                <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="glass-card p-6 h-16 animate-pulse-glow" />)}</div>
            ) : events.length === 0 ? (
                <div className="glass-card p-12 text-center text-surface-200/40">No calendar events yet. Add courses or projects to see events here.</div>
            ) : (
                <div className="space-y-2 stagger-children">
                    {events.map((ev, i) => (
                        <div key={i} className="glass-card p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="text-lg">{typeIcon[ev.type] || '📌'}</span>
                                <div>
                                    <p className={`text-sm font-medium ${ev.is_completed ? 'text-surface-200/40 line-through' : 'text-white'}`}>{ev.title}</p>
                                    <p className="text-xs text-surface-200/40">{ev.type}{ev.course_name ? ` · ${ev.course_name}` : ''}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={`badge ${moduleColor[ev.module] || 'badge-primary'}`}>{ev.module}</span>
                                <span className="text-xs text-surface-200/50">{ev.date}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
