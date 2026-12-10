"use client";

import React, { useState } from "react";
import { X, Sparkles, BookOpen, Calculator, Layers, Filter, CheckCircle2, AlertCircle } from "lucide-react";
import { STKISearchOutput } from "@/lib/stki/types";

interface STKIInspectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    searchOutput: STKISearchOutput | null;
}

export default function STKIInspectionModal({
    isOpen,
    onClose,
    searchOutput,
}: STKIInspectionModalProps) {
    const [activeTab, setActiveTab] = useState<"preprocessing" | "tfidf" | "vsm" | "theory">("preprocessing");

    if (!isOpen || !searchOutput) return null;

    const { queryAnalysis, topCosineBreakdowns, totalCorpusCount, executionTimeMs, results } = searchOutput;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div
                className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-surface border border-border shadow-2xl overflow-hidden animate-scale-in"
                role="dialog"
                aria-modal="true"
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-alt/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                            <Sparkles size={20} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-text-primary text-lg font-bold">
                                    Inspeksi Algoritma STKI & TF-IDF
                                </h2>
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                    {executionTimeMs} ms
                                </span>
                            </div>
                            <p className="text-gray-400 text-xs">
                                Sistem Temu Kembali Informasi • Vector Space Model (Cosine Similarity)
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-gray-400 hover:text-text-primary hover:bg-surface-alt transition-colors"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-1 px-6 pt-3 border-b border-border bg-surface overflow-x-auto">
                    <button
                        onClick={() => setActiveTab("preprocessing")}
                        className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
                            activeTab === "preprocessing"
                                ? "border-primary text-primary bg-primary/5"
                                : "border-transparent text-gray-400 hover:text-text-primary hover:bg-surface-alt/50"
                        }`}
                    >
                        <Filter size={14} />
                        1. Preprocessing Teks
                    </button>
                    <button
                        onClick={() => setActiveTab("tfidf")}
                        className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
                            activeTab === "tfidf"
                                ? "border-primary text-primary bg-primary/5"
                                : "border-transparent text-gray-400 hover:text-text-primary hover:bg-surface-alt/50"
                        }`}
                    >
                        <Calculator size={14} />
                        2. Pembobotan TF-IDF
                    </button>
                    <button
                        onClick={() => setActiveTab("vsm")}
                        className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
                            activeTab === "vsm"
                                ? "border-primary text-primary bg-primary/5"
                                : "border-transparent text-gray-400 hover:text-text-primary hover:bg-surface-alt/50"
                        }`}
                    >
                        <Layers size={14} />
                        3. Vector Space & Cosine Sim
                    </button>
                    <button
                        onClick={() => setActiveTab("theory")}
                        className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
                            activeTab === "theory"
                                ? "border-primary text-primary bg-primary/5"
                                : "border-transparent text-gray-400 hover:text-text-primary hover:bg-surface-alt/50"
                        }`}
                    >
                        <BookOpen size={14} />
                        Konsep & Formula STKI
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {activeTab === "preprocessing" && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-xl bg-surface-alt/40 border border-border">
                                <h3 className="text-text-primary text-sm font-semibold mb-1">
                                    Query Pengguna (Input)
                                </h3>
                                <p className="text-base font-mono text-primary bg-background px-3 py-2 rounded-lg border border-border">
                                    &ldquo;{queryAnalysis.rawQuery}&rdquo;
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Case Folding & Tokenizing */}
                                <div className="p-4 rounded-xl bg-surface-alt/30 border border-border space-y-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs font-bold">
                                            A
                                        </div>
                                        <h4 className="text-text-primary text-xs font-semibold uppercase tracking-wider">
                                            Case Folding & Tokenizing
                                        </h4>
                                    </div>
                                    <p className="text-xs text-gray-400">
                                        Mengubah teks ke lowercase dan memisahkan simbol/tanda baca menjadi kata individu:
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {queryAnalysis.tokens.length > 0 ? (
                                            queryAnalysis.tokens.map((token, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2 py-1 text-xs rounded-md bg-surface border border-border text-text-primary font-mono"
                                                >
                                                    {token}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-xs text-gray-500 italic">Tidak ada token</span>
                                        )}
                                    </div>
                                </div>

                                {/* Stopwords Filtering */}
                                <div className="p-4 rounded-xl bg-surface-alt/30 border border-border space-y-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-md bg-red-500/10 text-red-500 flex items-center justify-center text-xs font-bold">
                                            B
                                        </div>
                                        <h4 className="text-text-primary text-xs font-semibold uppercase tracking-wider">
                                            Stopword Removal (Filtering)
                                        </h4>
                                    </div>
                                    <p className="text-xs text-gray-400">
                                        Menyaring kata-kata tidak penting (bilingual ID/EN):
                                    </p>
                                    {queryAnalysis.stopwordsRemoved.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {queryAnalysis.stopwordsRemoved.map((sw, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2 py-0.5 text-xs rounded-md bg-red-500/10 border border-red-500/20 text-red-400 font-mono line-through"
                                                    title="Kata ini diabaikan karena tergolong stopword"
                                                >
                                                    {sw}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                                            <CheckCircle2 size={13} />
                                            Tidak ada stopword terdeteksi, semua kata dipertahankan.
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Stemming Result */}
                            <div className="p-4 rounded-xl bg-surface-alt/30 border border-border space-y-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xs font-bold">
                                        C
                                    </div>
                                    <h4 className="text-text-primary text-xs font-semibold uppercase tracking-wider">
                                        Porter Stemming (Morfologi Dasar)
                                    </h4>
                                </div>
                                <p className="text-xs text-gray-400">
                                    Mereduksi kata ke bentuk akar/dasar untuk memadukan variasi kata (misal: <em>traveler</em> &rarr; <em>travel</em>):
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {queryAnalysis.stemmedTokens.map((stem, idx) => {
                                        const original = queryAnalysis.filteredTokens[idx] || stem;
                                        const changed = original !== stem;
                                        return (
                                            <div
                                                key={idx}
                                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background border border-border text-xs"
                                            >
                                                <span className="text-gray-400">{original}</span>
                                                {changed && <span className="text-primary">&rarr;</span>}
                                                <span className="font-semibold text-emerald-400 font-mono">
                                                    {stem}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "tfidf" && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-xl bg-surface-alt/40 border border-border">
                                <h3 className="text-text-primary text-sm font-semibold mb-1">
                                    Tabel Pembobotan Term TF-IDF untuk Query
                                </h3>
                                <p className="text-xs text-gray-400 mb-4">
                                    Formula: <code>IDF = ln((N + 1) / (DF + 1)) + 1</code> | <code>Weight = (1 + ln(TF)) &times; IDF</code>
                                </p>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs border-collapse">
                                        <thead>
                                            <tr className="border-b border-border text-gray-400 bg-surface">
                                                <th className="py-2.5 px-3 font-semibold">Term (Akar Kata)</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">TF (Query)</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">DF (Dokumen)</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">Bobot IDF</th>
                                                <th className="py-2.5 px-3 font-semibold text-right text-primary">Bobot Query (W_Q)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/50">
                                            {Object.entries(queryAnalysis.queryVector).map(([term, weight], idx) => {
                                                return (
                                                    <tr key={idx} className="hover:bg-surface-alt/50 transition-colors">
                                                        <td className="py-2.5 px-3 font-mono font-bold text-text-primary">
                                                            {term}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right text-gray-300">1</td>
                                                        <td className="py-2.5 px-3 text-right text-gray-300">
                                                            {/* Estimated DF */}
                                                            {totalCorpusCount > 0 ? "Tersedia di Indeks" : "0"}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right font-mono text-gray-300">
                                                            {weight.toFixed(4)}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right font-mono font-bold text-primary">
                                                            {weight.toFixed(4)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-gray-400">
                                    <span>Panjang Vektor Query ||Q|| (Norma Euclidean):</span>
                                    <span className="font-mono font-bold text-text-primary">
                                        {queryAnalysis.queryMagnitude.toFixed(4)}
                                    </span>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200">
                                <h4 className="font-semibold mb-1 flex items-center gap-1.5">
                                    <AlertCircle size={14} className="text-blue-400" />
                                    Prinsip Multi-Field Weighting
                                </h4>
                                <p>
                                    Pada korpus dokumen, kemunculan kata pada <strong>Judul (Title)</strong> diberikan bobot pengali <strong>3.0&times;</strong>, kata pada <strong>Genre & Tema</strong> diberi bobot <strong>2.0&times;</strong>, dan kata pada <strong>Sinopsis</strong> diberi bobot <strong>1.0&times;</strong>. Hal ini memastikan anime yang memuat kata kunci di judul tetap diprioritaskan tanpa menghilangkan kemampuan pencarian makna sinopsis.
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === "vsm" && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-xl bg-surface-alt/40 border border-border">
                                <h3 className="text-text-primary text-sm font-semibold mb-1">
                                    Perhitungan Cosine Similarity Top Dokumen
                                </h3>
                                <p className="text-xs text-gray-400 mb-4">
                                    Derajat kemiripan sudut ruang vektor antara Query (Q) dan Dokumen (D):
                                    <code className="ml-1 text-primary">Sim(Q, D) = (Q &bull; D) / (||Q|| &times; ||D||)</code>
                                </p>

                                {topCosineBreakdowns.length > 0 ? (
                                    <div className="space-y-3">
                                        {topCosineBreakdowns.map((item, idx) => (
                                            <div
                                                key={item.docId}
                                                className="p-3.5 rounded-xl bg-surface border border-border space-y-2 hover:border-primary/40 transition-colors"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-[11px] font-bold flex items-center justify-center">
                                                            #{idx + 1}
                                                        </span>
                                                        <span className="text-text-primary text-xs font-bold truncate max-w-[280px] sm:max-w-md">
                                                            {item.title}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[11px] font-mono text-gray-400">
                                                            Cos: {item.cosineSimilarity}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                            {Math.min(100, Math.round(item.cosineSimilarity * 100))}% Match
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-3 gap-2 text-[11px] bg-surface-alt/40 p-2 rounded-lg font-mono">
                                                    <div>
                                                        <span className="text-gray-400">Dot Product (Q&bull;D):</span>
                                                        <div className="text-text-primary font-bold">{item.dotProduct}</div>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-400">Norma Dokumen ||D||:</span>
                                                        <div className="text-text-primary font-bold">{item.docMagnitude}</div>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-400">Norma Query ||Q||:</span>
                                                        <div className="text-text-primary font-bold">{item.queryMagnitude}</div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                                    <span>Term cocok:</span>
                                                    <div className="flex flex-wrap gap-1">
                                                        {item.matchedTerms.map((t, tidx) => (
                                                            <span
                                                                key={tidx}
                                                                className="px-1.5 py-0.2 bg-primary/10 text-primary rounded text-[11px] font-mono"
                                                            >
                                                                {t}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-gray-400 italic">
                                        Tidak ada dokumen yang memenuhi ambang batas similarity.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === "theory" && (
                        <div className="space-y-4 text-xs leading-relaxed text-gray-300">
                            <div className="p-4 rounded-xl bg-surface-alt/40 border border-border space-y-2">
                                <h3 className="text-text-primary text-sm font-bold flex items-center gap-2">
                                    <BookOpen size={16} className="text-primary" />
                                    Apa itu Sistem Temu Kembali Informasi (STKI)?
                                </h3>
                                <p>
                                    <strong>STKI (Information Retrieval / IR)</strong> adalah disiplin ilmu komputer yang berfokus pada penemuan dokumen (dokumen teks, multimedia) yang relevan terhadap kebutuhan informasi pengguna yang dinyatakan dalam bentuk kueri (query).
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
                                    <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider text-primary">
                                        1. TF (Term Frequency)
                                    </h4>
                                    <p className="text-gray-400">
                                        Mengukur seberapa sering sebuah istilah/kata muncul di dalam dokumen. Semakin sering kata muncul di dokumen, semakin tinggi bobot kata tersebut di dokumen tersebut.
                                    </p>
                                    <code className="block bg-surface-alt p-2 rounded text-emerald-400 font-mono text-[11px]">
                                        TF(t, d) = 1 + ln(f_t,d)
                                    </code>
                                </div>

                                <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
                                    <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider text-primary">
                                        2. IDF (Inverse Document Frequency)
                                    </h4>
                                    <p className="text-gray-400">
                                        Mengukur seberapa langka atau pentingnya suatu kata di seluruh koleksi dokumen. Kata yang muncul di hampir semua dokumen (seperti kata umum) memiliki nilai IDF rendah, sedangkan kata unik memiliki IDF tinggi.
                                    </p>
                                    <code className="block bg-surface-alt p-2 rounded text-emerald-400 font-mono text-[11px]">
                                        IDF(t) = ln((N + 1) / (DF(t) + 1)) + 1
                                    </code>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
                                <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider text-primary">
                                    3. Vector Space Model (VSM) & Cosine Similarity
                                </h4>
                                <p className="text-gray-400">
                                    Setiap dokumen dan kueri direpresentasikan sebagai vektor dalam ruang berdimensi <em>n</em> (sejumlah kata unik dalam korpus). Derajat relevansi dihitung menggunakan sudut kosinus antar kedua vektor:
                                </p>
                                <code className="block bg-surface-alt p-2 rounded text-emerald-400 font-mono text-[11px]">
                                    Cosine Similarity(Q, D) = &Sigma;(W_Q,t &times; W_D,t) / (||Q|| &times; ||D||)
                                </code>
                                <p className="text-gray-400 text-[11px]">
                                    Nilai Cosine Similarity berkisar antara 0 (tidak ada kesamaan) hingga 1 (vektor identik / sangat relevan).
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-3.5 border-t border-border bg-surface-alt/50 text-xs text-gray-400">
                    <div>
                        Korpus Terindeks: <span className="font-bold text-text-primary">{totalCorpusCount} Anime</span> &bull; Hasil Ditemukan: <span className="font-bold text-emerald-400">{results.length}</span>
                    </div>
                    <button
                        onClick={onClose}
                        className="px-4 py-1.5 rounded-xl text-white bg-primary hover:bg-primary-hover font-medium transition-colors"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}
