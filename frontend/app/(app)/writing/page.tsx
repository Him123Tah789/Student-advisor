'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Link from 'next/link';

export default function WritingPage() {
    const [sessions, setSessions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState('');

    useEffect(() => {
        api.getWritingSessions().then(setSessions).catch(console.error).finally(() => setLoading(false));
    }, []);

    const create = async () => {
        const s = await api.createWritingSession({ title: title || 'Untitled Session' });
        setSessions(prev => [s, ...prev]);
        setTitle('');
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-2xl font-bold text-white">Writing Helper</h1>
                <p className="text-surface-200/50 mt-1">Academic integrity writing assistance</p>
            </div>
            <div className="glass-card p-6 flex items-center gap-4">
                <input className="input-field flex-1" placeholder="Session title..." value={title} onChange={e => setTitle(e.target.value)} />
                <button onClick={create} className="btn-primary">+ New Session</button>
            </div>
            {loading ? (
                <div className="space-y-3">{[1, 2].map(i => <div key={i} className="glass-card p-6 h-20 animate-pulse-glow" />)}</div>
            ) : sessions.length === 0 ? (
                <div className="glass-card p-12 text-center">
                    <h3 className="text-lg font-semibold text-white mb-2">No writing sessions</h3>
                    <p className="text-surface-200/40">Create a session to start paraphrasing and citing</p>
                </div>
            ) : (
                <div className="space-y-2 stagger-children">
                    {sessions.map((s: any) => (
                        <Link key={s.id} href={`/writing/${s.id}`} className="glass-card p-5 flex items-center justify-between group cursor-pointer block">
                            <div>
                                <h3 className="text-sm font-semibold text-white group-hover:text-warning-300 transition-colors">{s.title || 'Untitled'}</h3>
                                <p className="text-xs text-surface-200/40 mt-1">{new Date(s.created_at).toLocaleDateString()}</p>
                            </div>
                            <svg className="w-5 h-5 text-surface-200/30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
