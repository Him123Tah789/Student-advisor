'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import Link from 'next/link';

interface Evidence {
    id: string;
    paragraph_id: string;
    claim_text: string;
    source_id: string | null;
    is_supported: boolean;
    notes: string | null;
}

export default function WritingSessionPage() {
    const { sessionId } = useParams() as { sessionId: string };
    const [sources, setSources] = useState<any[]>([]);
    const [paragraphs, setParagraphs] = useState<any[]>([]);
    const [evidenceItems, setEvidenceItems] = useState<Evidence[]>([]);
    const [tab, setTab] = useState<'write' | 'sources' | 'evidence'>('write');
    const [text, setText] = useState('');
    const [srcForm, setSrcForm] = useState({ source_type: 'manual', title: '', authors: '', year: '', url: '' });
    const [selectedSrc, setSelectedSrc] = useState('');
    const [citeStyle, setCiteStyle] = useState('apa');
    const [citation, setCitation] = useState('');
    const [processing, setProcessing] = useState(false);
    const [loading, setLoading] = useState(true);

    // Evidence Map state
    const [claimForm, setClaimForm] = useState({ paragraph_id: '', claim_text: '', source_id: '', notes: '' });
    const [addingClaim, setAddingClaim] = useState(false);
    const [showClaimForm, setShowClaimForm] = useState(false);

    useEffect(() => {
        Promise.all([
            api.getSources(sessionId),
            api.getParagraphs(sessionId),
            api.getEvidenceMap(sessionId),
        ])
            .then(([s, p, e]) => { setSources(s); setParagraphs(p); setEvidenceItems(e || []); })
            .catch(console.error).finally(() => setLoading(false));
    }, [sessionId]);

    const addSource = async (e: React.FormEvent) => {
        e.preventDefault();
        const s = await api.addSource(sessionId, srcForm);
        setSources(prev => [...prev, s]);
        setSrcForm({ source_type: 'manual', title: '', authors: '', year: '', url: '' });
    };

    const paraphrase = async () => {
        if (!text.trim()) return;
        setProcessing(true);
        try {
            const p = await api.paraphrase(sessionId, { original_text: text, source_id: selectedSrc || null });
            setParagraphs(prev => [...prev, p]);
            setText('');
        } catch (err: any) { alert(err.message); }
        finally { setProcessing(false); }
    };

    const genCite = async (srcId: string) => {
        const c = await api.generateCitation(sessionId, { source_id: srcId, style: citeStyle });
        setCitation(c.formatted_citation);
    };

    const addClaim = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!claimForm.paragraph_id || !claimForm.claim_text.trim()) return;
        setAddingClaim(true);
        try {
            const evidence = await api.addEvidence(sessionId, {
                paragraph_id: claimForm.paragraph_id,
                claim_text: claimForm.claim_text,
                source_id: claimForm.source_id || null,
                notes: claimForm.notes || null,
            });
            setEvidenceItems(prev => [...prev, evidence]);
            setClaimForm({ paragraph_id: claimForm.paragraph_id, claim_text: '', source_id: '', notes: '' });
            setShowClaimForm(false);
        } catch (err: any) { alert(err.message); }
        finally { setAddingClaim(false); }
    };

    const riskColor = (r: string) => r === 'high' ? 'badge-danger' : r === 'medium' ? 'badge-warning' : 'badge-success';

    const getSourceTitle = (sourceId: string | null) => {
        if (!sourceId) return null;
        const src = sources.find(s => s.id === sourceId);
        return src ? (src.title || src.url || 'Untitled') : 'Unknown';
    };

    const getEvidenceForParagraph = (paragraphId: string) => {
        return evidenceItems.filter(e => e.paragraph_id === paragraphId);
    };

    const supportedCount = evidenceItems.filter(e => e.is_supported).length;
    const unsupportedCount = evidenceItems.filter(e => !e.is_supported).length;

    if (loading) return <div className="glass-card p-8 animate-pulse-glow h-40" />;

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center gap-3">
                <Link href="/writing" className="p-2 rounded-lg hover:bg-primary-500/10 text-surface-200/50 hover:text-primary-400 transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                </Link>
                <h1 className="text-2xl font-bold text-white">Writing Session</h1>
            </div>

            <div className="flex gap-1 bg-surface-900/50 rounded-xl p-1 w-fit">
                {(['write', 'sources', 'evidence'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-primary-500/20 text-primary-300' : 'text-surface-200/50'}`}>
                        {t === 'write' ? 'Paraphrase' : t === 'sources' ? 'Sources & Cite' : 'Evidence Map'}
                    </button>
                ))}
            </div>

            {tab === 'write' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <div className="glass-card p-6">
                            <h3 className="text-sm font-semibold text-white mb-3">Original Paragraph</h3>
                            <textarea className="input-field h-40 resize-none" placeholder="Paste the paragraph you want to paraphrase..." value={text} onChange={e => setText(e.target.value)} />
                            {sources.length > 0 && (
                                <select className="input-field mt-3" value={selectedSrc} onChange={e => setSelectedSrc(e.target.value)}>
                                    <option value="">Select source (optional)</option>
                                    {sources.map(s => <option key={s.id} value={s.id}>{s.title || s.url || 'Untitled'}</option>)}
                                </select>
                            )}
                            <button onClick={paraphrase} className="btn-primary mt-3 w-full" disabled={processing}>
                                {processing ? '✨ AI Processing...' : '✨ Paraphrase & Cite'}
                            </button>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-white">Results</h3>
                        {paragraphs.length === 0 ? (
                            <div className="glass-card p-8 text-center text-surface-200/40 text-sm">Paraphrased results will appear here</div>
                        ) : (
                            paragraphs.map((p: any) => (
                                <div key={p.id} className="glass-card p-5 space-y-3">
                                    <div className="flex items-center gap-2">
                                        <span className={`badge ${riskColor(p.risk_level)}`}>Risk: {p.risk_level}</span>
                                        <span className="badge badge-primary">Score: {(p.similarity_score * 100).toFixed(0)}%</span>
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium text-surface-200/50 mb-1">Paraphrased</p>
                                        <p className="text-sm text-surface-200/80 leading-relaxed">{p.paraphrased}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium text-surface-200/50 mb-1">Original</p>
                                        <p className="text-xs text-surface-200/40 leading-relaxed">{p.original_text}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {tab === 'sources' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-3">Add Source</h3>
                        <form onSubmit={addSource} className="space-y-3">
                            <input className="input-field" placeholder="Title" value={srcForm.title} onChange={e => setSrcForm({ ...srcForm, title: e.target.value })} required />
                            <input className="input-field" placeholder="Authors" value={srcForm.authors} onChange={e => setSrcForm({ ...srcForm, authors: e.target.value })} />
                            <div className="grid grid-cols-2 gap-3">
                                <input className="input-field" placeholder="Year" value={srcForm.year} onChange={e => setSrcForm({ ...srcForm, year: e.target.value })} />
                                <select className="input-field" value={srcForm.source_type} onChange={e => setSrcForm({ ...srcForm, source_type: e.target.value })}>
                                    <option value="manual">Manual</option><option value="url">URL</option><option value="doi">DOI</option>
                                </select>
                            </div>
                            <input className="input-field" placeholder="URL (optional)" value={srcForm.url} onChange={e => setSrcForm({ ...srcForm, url: e.target.value })} />
                            <button type="submit" className="btn-primary w-full">Add Source</button>
                        </form>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-sm font-semibold text-white">Citation Generator</h3>
                            <select className="input-field w-28" value={citeStyle} onChange={e => setCiteStyle(e.target.value)}>
                                <option value="apa">APA</option><option value="ieee">IEEE</option><option value="mla">MLA</option>
                            </select>
                        </div>
                        {sources.map((s: any) => (
                            <div key={s.id} className="glass-card p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm font-medium text-white">{s.title || 'Untitled'}</p>
                                    <button onClick={() => genCite(s.id)} className="btn-secondary text-xs !py-1 !px-3">Cite</button>
                                </div>
                                <p className="text-xs text-surface-200/40">{[s.authors, s.year].filter(Boolean).join(', ')}</p>
                            </div>
                        ))}
                        {citation && (
                            <div className="glass-card p-4 border-l-4 border-primary-500">
                                <p className="text-xs font-medium text-surface-200/50 mb-1">Formatted Citation ({citeStyle.toUpperCase()})</p>
                                <p className="text-sm text-white font-mono">{citation}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {tab === 'evidence' && (
                <div className="space-y-6">
                    {/* Summary stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="glass-card p-5 text-center">
                            <p className="text-3xl font-bold text-white">{evidenceItems.length}</p>
                            <p className="text-xs text-surface-200/40 mt-1">Total Claims</p>
                        </div>
                        <div className="glass-card p-5 text-center">
                            <p className="text-3xl font-bold text-accent-400">{supportedCount}</p>
                            <p className="text-xs text-surface-200/40 mt-1">Supported</p>
                        </div>
                        <div className="glass-card p-5 text-center">
                            <p className="text-3xl font-bold text-danger-400">{unsupportedCount}</p>
                            <p className="text-xs text-surface-200/40 mt-1">Unsupported</p>
                        </div>
                    </div>

                    {/* Add Claim Button */}
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">Claims by Paragraph</h3>
                        <button onClick={() => setShowClaimForm(true)} className="btn-primary flex items-center gap-2 text-sm" disabled={paragraphs.length === 0}>
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                            Add Claim
                        </button>
                    </div>

                    {/* Add Claim Modal */}
                    {showClaimForm && (
                        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowClaimForm(false)}>
                            <div className="glass-card p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                                <h2 className="text-xl font-semibold text-white mb-6">Add Evidence Claim</h2>
                                <form onSubmit={addClaim} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Paragraph *</label>
                                        <select className="input-field" value={claimForm.paragraph_id} onChange={e => setClaimForm({ ...claimForm, paragraph_id: e.target.value })} required>
                                            <option value="">Select a paragraph...</option>
                                            {paragraphs.map((p, i) => (
                                                <option key={p.id} value={p.id}>
                                                    Paragraph {i + 1}: {(p.paraphrased || p.original_text || '').slice(0, 60)}...
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Claim Text *</label>
                                        <textarea className="input-field h-24 resize-none" placeholder="Enter the specific claim that needs a source..." value={claimForm.claim_text} onChange={e => setClaimForm({ ...claimForm, claim_text: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Link to Source</label>
                                        <select className="input-field" value={claimForm.source_id} onChange={e => setClaimForm({ ...claimForm, source_id: e.target.value })}>
                                            <option value="">No source (unsupported)</option>
                                            {sources.map(s => (
                                                <option key={s.id} value={s.id}>{s.title || s.url || 'Untitled'} {s.authors ? `(${s.authors})` : ''}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-200/70 mb-1.5">Notes (optional)</label>
                                        <input className="input-field" placeholder="e.g. See page 42, Figure 3..." value={claimForm.notes} onChange={e => setClaimForm({ ...claimForm, notes: e.target.value })} />
                                    </div>
                                    <div className="flex gap-3 pt-2">
                                        <button type="button" onClick={() => setShowClaimForm(false)} className="btn-secondary flex-1">Cancel</button>
                                        <button type="submit" className="btn-primary flex-1" disabled={addingClaim}>
                                            {addingClaim ? 'Adding...' : 'Add Claim'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* Evidence by Paragraph */}
                    {paragraphs.length === 0 ? (
                        <div className="glass-card p-12 text-center">
                            <svg className="w-16 h-16 text-warning-400/30 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            <h3 className="text-lg font-semibold text-white mb-2">No paragraphs yet</h3>
                            <p className="text-surface-200/40 text-sm">Go to the Paraphrase tab to add paragraphs first, then map your evidence claims here.</p>
                        </div>
                    ) : (
                        <div className="space-y-4 stagger-children">
                            {paragraphs.map((p, idx) => {
                                const claims = getEvidenceForParagraph(p.id);
                                return (
                                    <div key={p.id} className="glass-card p-6">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="badge badge-primary">Paragraph {idx + 1}</span>
                                                    {claims.length > 0 && (
                                                        <span className="text-xs text-surface-200/40">{claims.filter(c => c.is_supported).length}/{claims.length} claims supported</span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-surface-200/70 leading-relaxed line-clamp-3">{p.paraphrased || p.original_text}</p>
                                            </div>
                                            <button
                                                onClick={() => { setClaimForm({ ...claimForm, paragraph_id: p.id }); setShowClaimForm(true); }}
                                                className="ml-4 p-2 rounded-lg hover:bg-primary-500/10 text-surface-200/40 hover:text-primary-400 transition-colors flex-shrink-0"
                                                title="Add claim to this paragraph"
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                                            </button>
                                        </div>

                                        {/* Claims list */}
                                        {claims.length > 0 ? (
                                            <div className="space-y-2 mt-3 pt-3 border-t border-primary-500/10">
                                                {claims.map(claim => (
                                                    <div key={claim.id} className={`flex items-start gap-3 p-3 rounded-xl ${claim.is_supported ? 'bg-accent-500/5 border border-accent-500/15' : 'bg-danger-500/5 border border-danger-500/15'}`}>
                                                        <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${claim.is_supported ? 'bg-accent-500/20' : 'bg-danger-500/20'}`}>
                                                            {claim.is_supported ? (
                                                                <svg className="w-3 h-3 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                                            ) : (
                                                                <svg className="w-3 h-3 text-danger-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm text-surface-200/80">{claim.claim_text}</p>
                                                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                                {claim.is_supported ? (
                                                                    <span className="badge badge-success text-[10px]">
                                                                        ✓ {getSourceTitle(claim.source_id)}
                                                                    </span>
                                                                ) : (
                                                                    <span className="badge badge-danger text-[10px]">⚠ No source linked</span>
                                                                )}
                                                                {claim.notes && (
                                                                    <span className="text-[10px] text-surface-200/30 italic">{claim.notes}</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-surface-200/30 mt-3 pt-3 border-t border-primary-500/10">No claims mapped yet — click + to add one</p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
