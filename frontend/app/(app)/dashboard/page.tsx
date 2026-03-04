'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Link from 'next/link';

interface DashboardData {
    planner: { courses: number; study_tasks_total: number; study_tasks_completed: number };
    projects: { count: number; tasks_pending: number };
    writing: { sessions: number };
    upcoming_deadlines: Array<{ title: string; type: string; due_date: string; course_id: string }>;
    unread_notifications: number;
}

export default function DashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getDashboard()
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="space-y-6 animate-fade-in">
                <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="glass-card p-6 h-36 animate-pulse-glow" />
                    ))}
                </div>
            </div>
        );
    }

    const studyProgress = data?.planner.study_tasks_total
        ? Math.round((data.planner.study_tasks_completed / data.planner.study_tasks_total) * 100)
        : 0;

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                <p className="text-surface-200/50 mt-1">Your academic overview at a glance</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
                {/* Courses */}
                <Link href="/planner" className="glass-card p-6 group cursor-pointer">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-primary-500/15 flex items-center justify-center group-hover:bg-primary-500/25 transition-colors">
                            <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <span className="badge badge-primary">Planner</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.planner.courses || 0}</p>
                    <p className="text-sm text-surface-200/50 mt-1">Active Courses</p>
                    <div className="mt-3">
                        <div className="progress-bar">
                            <div className="progress-fill" style={{ width: `${studyProgress}%` }} />
                        </div>
                        <p className="text-xs text-surface-200/40 mt-1">{studyProgress}% study tasks completed</p>
                    </div>
                </Link>

                {/* Projects */}
                <Link href="/projects" className="glass-card p-6 group cursor-pointer">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-accent-500/15 flex items-center justify-center group-hover:bg-accent-500/25 transition-colors">
                            <svg className="w-5 h-5 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </div>
                        <span className="badge badge-success">Projects</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.projects.count || 0}</p>
                    <p className="text-sm text-surface-200/50 mt-1">Active Projects</p>
                    <p className="text-xs text-warning-400 mt-3 font-medium">
                        {data?.projects.tasks_pending || 0} tasks pending
                    </p>
                </Link>

                {/* Writing */}
                <Link href="/writing" className="glass-card p-6 group cursor-pointer">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-warning-500/15 flex items-center justify-center group-hover:bg-warning-500/25 transition-colors">
                            <svg className="w-5 h-5 text-warning-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                        </div>
                        <span className="badge badge-warning">Writing</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.writing.sessions || 0}</p>
                    <p className="text-sm text-surface-200/50 mt-1">Writing Sessions</p>
                </Link>

                {/* Notifications */}
                <div className="glass-card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-danger-500/15 flex items-center justify-center">
                            <svg className="w-5 h-5 text-danger-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-white">{data?.unread_notifications || 0}</p>
                    <p className="text-sm text-surface-200/50 mt-1">Unread Notifications</p>
                </div>
            </div>

            {/* Upcoming Deadlines */}
            <div>
                <h2 className="text-lg font-semibold text-white mb-4">Upcoming Deadlines</h2>
                {data?.upcoming_deadlines.length ? (
                    <div className="space-y-2 stagger-children">
                        {data.upcoming_deadlines.map((dl, i) => (
                            <div key={i} className="glass-card p-4 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`w-2 h-2 rounded-full ${dl.type === 'exam' ? 'bg-danger-400' : 'bg-warning-400'}`} />
                                    <div>
                                        <p className="text-sm font-medium text-white">{dl.title}</p>
                                        <p className="text-xs text-surface-200/40">{dl.type}</p>
                                    </div>
                                </div>
                                <span className={`badge ${dl.type === 'exam' ? 'badge-danger' : 'badge-warning'}`}>
                                    {dl.due_date}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="glass-card p-8 text-center">
                        <p className="text-surface-200/40">No upcoming deadlines this week 🎉</p>
                    </div>
                )}
            </div>

            {/* Quick Actions */}
            <div>
                <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-children">
                    <Link href="/planner" className="glass-card p-5 flex items-center gap-4 group cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center group-hover:from-primary-500/30 group-hover:to-primary-600/30 transition-all">
                            <svg className="w-6 h-6 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-white group-hover:text-primary-300 transition-colors">Add Course</p>
                            <p className="text-xs text-surface-200/40">Upload syllabus PDF</p>
                        </div>
                    </Link>

                    <Link href="/projects" className="glass-card p-5 flex items-center gap-4 group cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-500/20 to-accent-600/20 flex items-center justify-center group-hover:from-accent-500/30 group-hover:to-accent-600/30 transition-all">
                            <svg className="w-6 h-6 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-white group-hover:text-accent-300 transition-colors">New Project</p>
                            <p className="text-xs text-surface-200/40">Start a group project</p>
                        </div>
                    </Link>

                    <Link href="/writing" className="glass-card p-5 flex items-center gap-4 group cursor-pointer">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-warning-500/20 to-warning-400/20 flex items-center justify-center group-hover:from-warning-500/30 group-hover:to-warning-400/30 transition-all">
                            <svg className="w-6 h-6 text-warning-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-white group-hover:text-warning-300 transition-colors">Writing Session</p>
                            <p className="text-xs text-surface-200/40">Start academic writing</p>
                        </div>
                    </Link>
                </div>
            </div>
        </div>
    );
}
