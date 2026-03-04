'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Link from 'next/link';

interface Course {
    id: string;
    name: string;
    code: string | null;
    semester: string | null;
    syllabus_json: any;
    created_at: string;
}

export default function PlannerPage() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [form, setForm] = useState({ name: '', code: '', semester: '', syllabus_text: '' });
    const [file, setFile] = useState<File | null>(null);
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        api.getCourses().then(setCourses).catch(console.error).finally(() => setLoading(false));
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        try {
            const fd = new FormData();
            fd.append('name', form.name);
            if (form.code) fd.append('code', form.code);
            if (form.semester) fd.append('semester', form.semester);
            if (form.syllabus_text) fd.append('syllabus_text', form.syllabus_text);
            if (file) fd.append('syllabus_file', file);

            const course = await api.createCourse(fd);
            setCourses(prev => [course, ...prev]);
            setShowCreate(false);
            setForm({ name: '', code: '', semester: '', syllabus_text: '' });
            setFile(null);

            // Auto-extract if syllabus provided
            if (form.syllabus_text || file) {
                await api.extractSyllabus(course.id);
                const updated = await api.getCourse(course.id);
                setCourses(prev => prev.map(c => c.id === updated.id ? updated : c));
            }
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
                    <h1 className="text-2xl font-bold text-white">Study Planner</h1>
                    <p className="text-surface-200/50 mt-1">Manage your courses and study schedule</p>
                </div>
                <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    Add Course
                </button>
            </div>

            {/* Create Course Modal */}
            {showCreate && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowCreate(false)}>
                    <div className="glass-card p-8 w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-semibold text-white mb-6">Add New Course</h2>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Course Name *</label>
                                <input className="input-field" placeholder="e.g. Data Structures & Algorithms" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Course Code</label>
                                    <input className="input-field" placeholder="e.g. CS201" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Semester</label>
                                    <input className="input-field" placeholder="e.g. Spring 2026" value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Upload Syllabus PDF</label>
                                <div className="border-2 border-dashed border-primary-500/20 rounded-xl p-4 text-center hover:border-primary-500/40 transition-colors cursor-pointer">
                                    <input type="file" accept=".pdf" className="hidden" id="pdf-upload" onChange={e => setFile(e.target.files?.[0] || null)} />
                                    <label htmlFor="pdf-upload" className="cursor-pointer">
                                        <svg className="w-8 h-8 text-primary-400/50 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                                        <p className="text-sm text-surface-200/50">{file ? file.name : 'Click to upload PDF'}</p>
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Or Paste Syllabus Text</label>
                                <textarea className="input-field h-28 resize-none" placeholder="Paste syllabus content here..." value={form.syllabus_text} onChange={e => setForm({ ...form, syllabus_text: e.target.value })} />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1">Cancel</button>
                                <button type="submit" className="btn-primary flex-1" disabled={creating}>
                                    {creating ? 'Creating & Extracting...' : 'Create Course'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Course List */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2].map(i => <div key={i} className="glass-card p-6 h-40 animate-pulse-glow" />)}
                </div>
            ) : courses.length === 0 ? (
                <div className="glass-card p-12 text-center">
                    <svg className="w-16 h-16 text-primary-400/30 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                    <h3 className="text-lg font-semibold text-white mb-2">No courses yet</h3>
                    <p className="text-surface-200/40 mb-4">Upload a syllabus PDF to get started with your study plan</p>
                    <button onClick={() => setShowCreate(true)} className="btn-primary">Add Your First Course</button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
                    {courses.map(course => (
                        <Link key={course.id} href={`/planner/${course.id}`} className="glass-card p-6 group cursor-pointer">
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <h3 className="text-lg font-semibold text-white group-hover:text-primary-300 transition-colors">{course.name}</h3>
                                    <p className="text-sm text-surface-200/40">{[course.code, course.semester].filter(Boolean).join(' · ')}</p>
                                </div>
                                <span className={`badge ${course.syllabus_json ? 'badge-success' : 'badge-warning'}`}>
                                    {course.syllabus_json ? 'Extracted' : 'Pending'}
                                </span>
                            </div>
                            {course.syllabus_json && (
                                <div className="flex gap-4 mt-4">
                                    <div className="text-center">
                                        <p className="text-lg font-bold text-white">{course.syllabus_json.topics?.length || 0}</p>
                                        <p className="text-xs text-surface-200/40">Topics</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-lg font-bold text-white">{course.syllabus_json.deadlines?.length || 0}</p>
                                        <p className="text-xs text-surface-200/40">Deadlines</p>
                                    </div>
                                </div>
                            )}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
