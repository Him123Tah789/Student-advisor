'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import Link from 'next/link';

interface Topic { id: string; week_number: number; title: string; description: string; is_completed: boolean; }
interface Deadline { id: string; title: string; type: string; due_date: string; weight_pct: number | null; is_completed: boolean; }
interface Readiness { course_name: string; total_topics: number; completed_topics: number; progress_pct: number; readiness_score: number; behind_schedule: boolean; warnings: string[]; upcoming_exams: any[]; }

export default function CourseDetailPage() {
    const params = useParams();
    const courseId = params.courseId as string;
    const [topics, setTopics] = useState<Topic[]>([]);
    const [deadlines, setDeadlines] = useState<Deadline[]>([]);
    const [readiness, setReadiness] = useState<Readiness | null>(null);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<'topics' | 'deadlines' | 'readiness'>('topics');

    useEffect(() => {
        Promise.all([
            api.getTopics(courseId),
            api.getDeadlines(courseId),
            api.getReadiness(courseId),
        ]).then(([t, d, r]) => {
            setTopics(t);
            setDeadlines(d);
            setReadiness(r);
        }).catch(console.error).finally(() => setLoading(false));
    }, [courseId]);

    const toggleTopic = async (topic: Topic) => {
        const updated = await api.updateTopic(courseId, topic.id, { is_completed: !topic.is_completed });
        setTopics(prev => prev.map(t => t.id === topic.id ? updated : t));
        // Refresh readiness
        const r = await api.getReadiness(courseId);
        setReadiness(r);
    };

    if (loading) return <div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="glass-card p-6 h-20 animate-pulse-glow" />)}</div>;

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center gap-3">
                <Link href="/planner" className="p-2 rounded-lg hover:bg-primary-500/10 text-surface-200/50 hover:text-primary-400 transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-white">{readiness?.course_name || 'Course'}</h1>
                    <p className="text-surface-200/50 text-sm">{readiness ? `${readiness.completed_topics}/${readiness.total_topics} topics completed` : ''}</p>
                </div>
            </div>

            {/* Readiness Score Card */}
            {readiness && (
                <div className="glass-card p-6 gradient-border">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="text-sm text-surface-200/50">Exam Readiness Score</p>
                            <p className="text-4xl font-bold gradient-text">{readiness.readiness_score}%</p>
                        </div>
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${readiness.behind_schedule ? 'bg-danger-500/15' : 'bg-accent-500/15'}`}>
                            {readiness.behind_schedule ? (
                                <svg className="w-8 h-8 text-danger-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                            ) : (
                                <svg className="w-8 h-8 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            )}
                        </div>
                    </div>
                    <div className="progress-bar mb-3">
                        <div className="progress-fill" style={{ width: `${readiness.progress_pct}%` }} />
                    </div>
                    <p className="text-xs text-surface-200/40">{readiness.progress_pct}% of topics completed</p>
                    {readiness.warnings.length > 0 && (
                        <div className="mt-4 space-y-2">
                            {readiness.warnings.map((w, i) => (
                                <div key={i} className="p-3 rounded-lg bg-danger-500/10 border border-danger-500/20 text-danger-400 text-sm flex items-center gap-2">
                                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01" /></svg>
                                    {w}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Tabs */}
            <div className="flex gap-1 bg-surface-900/50 rounded-xl p-1 w-fit">
                {(['topics', 'deadlines', 'readiness'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-primary-500/20 text-primary-300' : 'text-surface-200/50 hover:text-surface-200/80'}`}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                ))}
            </div>

            {/* Topics Tab */}
            {tab === 'topics' && (
                <div className="space-y-2 stagger-children">
                    {topics.map(topic => (
                        <div key={topic.id} className="glass-card p-4 flex items-center gap-4">
                            <button onClick={() => toggleTopic(topic)} className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${topic.is_completed ? 'bg-accent-500 border-accent-500' : 'border-surface-200/20 hover:border-primary-400'}`}>
                                {topic.is_completed && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                            </button>
                            <div className="flex-1">
                                <p className={`text-sm font-medium ${topic.is_completed ? 'text-surface-200/40 line-through' : 'text-white'}`}>{topic.title}</p>
                                <p className="text-xs text-surface-200/30">Week {topic.week_number}{topic.description ? ` · ${topic.description}` : ''}</p>
                            </div>
                            <span className="badge badge-primary">Week {topic.week_number}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Deadlines Tab */}
            {tab === 'deadlines' && (
                <div className="space-y-2 stagger-children">
                    {deadlines.map(dl => (
                        <div key={dl.id} className="glass-card p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${dl.type === 'exam' ? 'bg-danger-400' : dl.type === 'quiz' ? 'bg-warning-400' : 'bg-primary-400'}`} />
                                <div>
                                    <p className="text-sm font-medium text-white">{dl.title}</p>
                                    <p className="text-xs text-surface-200/40">{dl.type}{dl.weight_pct ? ` · ${dl.weight_pct}%` : ''}</p>
                                </div>
                            </div>
                            <span className={`badge ${dl.type === 'exam' ? 'badge-danger' : 'badge-warning'}`}>{dl.due_date}</span>
                        </div>
                    ))}
                    {deadlines.length === 0 && <div className="glass-card p-8 text-center text-surface-200/40">No deadlines extracted yet</div>}
                </div>
            )}

            {/* Readiness Tab */}
            {tab === 'readiness' && readiness && (
                <div className="space-y-4">
                    <div className="glass-card p-6">
                        <h3 className="text-lg font-semibold text-white mb-4">Upcoming Exams</h3>
                        {readiness.upcoming_exams.length > 0 ? (
                            <div className="space-y-3">
                                {readiness.upcoming_exams.map((exam: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-surface-900/50">
                                        <div>
                                            <p className="text-sm font-medium text-white">{exam.title}</p>
                                            <p className="text-xs text-surface-200/40">{exam.due_date}</p>
                                        </div>
                                        <span className={`badge ${exam.days_left <= 7 ? 'badge-danger' : exam.days_left <= 14 ? 'badge-warning' : 'badge-primary'}`}>
                                            {exam.days_left} days left
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-surface-200/40">No upcoming exams</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
