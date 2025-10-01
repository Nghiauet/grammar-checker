'use client';

import React, { useState, useEffect } from 'react';
import { Check, Copy, BookOpen, Lightbulb, Sparkles, CheckCircle2, AlertCircle, History, Trash2 } from 'lucide-react';

interface Correction {
  original: string;
  corrected: string;
  explanation: string;
  type: 'grammar' | 'spelling' | 'punctuation';
}

interface HistoryItem {
  id: string;
  timestamp: Date;
  originalText: string;
  correctedText: string;
  corrections: Correction[];
  tips: string[];
  versions: {
    text: string;
    label: string;
    timestamp: Date;
  }[];
}

export default function GrammarChecker() {
  const [mounted, setMounted] = useState(false);
  const [originalText, setOriginalText] = useState('');
  const [correctedText, setCorrectedText] = useState('');
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [tips, setTips] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Load history from localStorage
    const savedHistory = localStorage.getItem('grammarCheckerHistory');
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory);
        setHistory(parsed.map((item: HistoryItem) => ({
          ...item,
          timestamp: new Date(item.timestamp),
          versions: item.versions.map(v => ({
            ...v,
            timestamp: new Date(v.timestamp)
          }))
        })));
      } catch (e) {
        console.error('Failed to load history', e);
      }
    }
  }, []);

  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('grammarCheckerHistory', JSON.stringify(history));
    }
  }, [history]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const checkGrammar = async () => {
    if (!originalText.trim()) return;

    setIsChecking(true);
    setShowResults(false);

    try {
      const response = await fetch('/api/check-grammar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: originalText }),
      });

      if (!response.ok) {
        throw new Error('Failed to check grammar');
      }

      const result = await response.json();

      setCorrectedText(result.correctedText);
      setCorrections(result.corrections || []);
      setTips(result.tips || []);
      setShowResults(true);

      // Add to history
      const historyId = Date.now().toString();
      const newHistoryItem: HistoryItem = {
        id: historyId,
        timestamp: new Date(),
        originalText,
        correctedText: result.correctedText,
        corrections: result.corrections || [],
        tips: result.tips || [],
        versions: [
          {
            text: result.correctedText,
            label: 'Corrected',
            timestamp: new Date()
          }
        ]
      };
      setHistory(prev => [newHistoryItem, ...prev].slice(0, 50)); // Keep last 50
      setCurrentHistoryId(historyId);

      if (result.correctedText === originalText) {
        showNotification('Perfect! No errors found.', 'success');
      } else {
        showNotification(`Found ${result.corrections?.length || 0} correction(s)`, 'success');
      }
    } catch (error) {
      console.error('Error checking grammar:', error);
      showNotification('Failed to check grammar. Please try again.', 'error');
    } finally {
      setIsChecking(false);
    }
  };

  const adjustTone = async (tone: string) => {
    if (!correctedText || !currentHistoryId) return;

    setIsAdjusting(true);

    try {
      const response = await fetch('/api/adjust-tone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: correctedText, tone }),
      });

      if (!response.ok) {
        throw new Error('Failed to adjust tone');
      }

      const result = await response.json();
      setCorrectedText(result.rewrittenText);

      // Add tone version to history
      setHistory(prev => prev.map(item => {
        if (item.id === currentHistoryId) {
          return {
            ...item,
            versions: [
              ...item.versions,
              {
                text: result.rewrittenText,
                label: tone,
                timestamp: new Date()
              }
            ]
          };
        }
        return item;
      }));

      showNotification(`Adjusted to ${tone.toLowerCase()} tone`, 'success');
    } catch (error) {
      console.error('Error adjusting tone:', error);
      showNotification('Failed to adjust tone. Please try again.', 'error');
    } finally {
      setIsAdjusting(false);
    }
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setOriginalText(item.originalText);
    setCorrectedText(item.correctedText);
    setCorrections(item.corrections);
    setTips(item.tips);
    setCurrentHistoryId(item.id);
    setShowResults(true);
    setShowHistory(false);
    showNotification('History loaded', 'success');
  };

  const loadVersion = (version: { text: string; label: string }) => {
    setCorrectedText(version.text);
    showNotification(`Loaded ${version.label} version`, 'success');
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
    if (currentHistoryId === id) {
      setCurrentHistoryId(null);
      setShowResults(false);
    }
    showNotification('History item deleted', 'success');
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('grammarCheckerHistory');
    setShowHistory(false);
    showNotification('History cleared', 'success');
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(correctedText);
    showNotification('Copied to clipboard!', 'success');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      checkGrammar();
    }
  };

  const renderDiff = () => {
    if (!originalText || !correctedText) return null;

    if (originalText === correctedText) {
      return (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 animate-fadeIn">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-emerald-900 font-semibold text-lg">Perfect!</h3>
              <p className="text-emerald-700 mt-1">Your text is grammatically correct.</p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 transition-all hover:shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-1 h-1 bg-rose-500 rounded-full"></div>
            <p className="text-[10px] font-bold text-rose-900 uppercase tracking-wide">Original</p>
          </div>
          <p className="text-gray-800 leading-relaxed text-sm">{originalText}</p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 transition-all hover:shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-1 h-1 bg-emerald-500 rounded-full"></div>
            <p className="text-[10px] font-bold text-emerald-900 uppercase tracking-wide">Corrected</p>
          </div>
          <p className="text-gray-800 leading-relaxed font-medium text-sm">{correctedText}</p>
        </div>
      </div>
    );
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="h-screen overflow-hidden bg-white flex flex-col">
      {/* Toast Notification */}
      <div
        className={`fixed top-4 right-4 z-50 transition-all duration-300 transform ${
          showToast ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0 pointer-events-none'
        }`}
      >
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg shadow-lg ${
            toastType === 'success'
              ? 'bg-emerald-500 text-white'
              : 'bg-rose-500 text-white'
          }`}
        >
          {toastType === 'success' ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      </div>

      {/* Compact Header */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-white">
        <div className="max-w-full px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-semibold text-gray-900">Grammar Checker</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-all flex items-center gap-1.5 text-sm relative"
            >
              <History className="w-3.5 h-3.5" />
              History
              {history.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white text-[10px] rounded-full flex items-center justify-center">
                  {history.length}
                </span>
              )}
            </button>
            <span className="text-xs text-gray-500">{originalText.length} chars</span>
            <button
              onClick={checkGrammar}
              disabled={isChecking || !originalText.trim()}
              className="px-4 py-1.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-1.5 text-sm"
            >
              {isChecking ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Checking...
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Check
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* History Panel */}
      {showHistory && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                <h2 className="text-lg font-semibold text-gray-900">History</h2>
                <span className="text-sm text-gray-500">({history.length} items)</span>
              </div>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={() => setShowHistory(false)}
                  className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                  <History className="w-12 h-12 mb-3 opacity-30" />
                  <p className="text-sm">No history yet</p>
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-all border border-gray-200"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="text-xs text-gray-500 mb-1">
                          {item.timestamp.toLocaleString()}
                        </p>
                        <p className="text-sm text-gray-800 line-clamp-2 mb-2">
                          {item.originalText}
                        </p>
                        {item.versions.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {item.versions.map((version, idx) => (
                              <button
                                key={idx}
                                onClick={() => {
                                  loadHistoryItem(item);
                                  loadVersion(version);
                                }}
                                className="px-2 py-1 text-[10px] font-medium bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded transition-all"
                              >
                                {version.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 ml-4">
                        <button
                          onClick={() => loadHistoryItem(item)}
                          className="px-3 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded transition-all"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => deleteHistoryItem(item.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 h-full divide-x divide-gray-200">
          {/* Left Column - Input */}
          <div className="flex flex-col h-full">
            <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-700">Your Text</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-gray-300 rounded text-[10px] text-gray-600 font-mono">
                  Ctrl+Enter
                </kbd>
              </div>
            </div>
            <textarea
              value={originalText}
              onChange={(e) => setOriginalText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste or type your text here..."
              className="flex-1 w-full px-4 py-3 resize-none text-gray-800 text-base leading-relaxed focus:outline-none placeholder:text-gray-400 overflow-y-auto custom-scrollbar"
              disabled={isChecking}
            />
          </div>

          {/* Right Column - Results */}
          <div className="h-full bg-gray-50 overflow-y-auto custom-scrollbar">
            {!showResults ? (
              <div className="flex flex-col items-center justify-center p-6 h-full">
                <div className="p-3 bg-indigo-50 rounded-xl mb-3">
                  <Check className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1">Results appear here</h3>
                <p className="text-xs text-gray-500 text-center max-w-xs">
                  Enter text and click "Check" to see corrections
                </p>
              </div>
            ) : (
              <div className="pb-6">
                {/* Corrected Text */}
                <div className="bg-white border-b border-gray-200 px-4 py-3">
                  {originalText === correctedText ? (
                    <div className="flex items-center gap-2 bg-emerald-50 rounded-lg p-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-emerald-900">Perfect!</p>
                        <p className="text-xs text-emerald-700">No errors found</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2 mb-3">
                        <div className="bg-rose-50 rounded-lg p-2.5">
                          <p className="text-[10px] font-bold text-rose-900 uppercase mb-1">Original</p>
                          <p className="text-sm text-gray-800 leading-relaxed">{originalText}</p>
                        </div>
                        <div className="bg-emerald-50 rounded-lg p-2.5">
                          <p className="text-[10px] font-bold text-emerald-900 uppercase mb-1">Corrected</p>
                          <p className="text-sm text-gray-800 font-medium leading-relaxed">{correctedText}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <button
                          onClick={copyToClipboard}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium rounded-md transition-all flex items-center gap-1.5 text-xs"
                        >
                          <Copy className="w-3 h-3" />
                          Copy
                        </button>
                        <span className="text-[10px] text-gray-500">Tone:</span>
                        {['Formal', 'Casual', 'Brief'].map((tone) => (
                          <button
                            key={tone}
                            onClick={() => adjustTone(tone)}
                            disabled={isAdjusting}
                            className="px-2.5 py-1 text-[10px] font-medium bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md transition-all disabled:opacity-50"
                          >
                            {tone}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Explanations */}
                {corrections.length > 0 && (
                  <div className="px-4 py-3">
                    <div className="flex items-center gap-2 mb-3">
                      <BookOpen className="w-4 h-4 text-indigo-600" />
                      <h2 className="text-sm font-semibold text-gray-900">Explanations</h2>
                    </div>

                    <div className="space-y-2">
                      {corrections.map((correction, index) => (
                        <div
                          key={index}
                          className="bg-white rounded-lg p-3 border border-gray-200 hover:border-indigo-300 transition-all"
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="inline-block px-2 py-0.5 text-[9px] font-bold bg-rose-100 text-rose-700 rounded uppercase">
                              {correction.type}
                            </span>
                          </div>
                          <p className="text-sm text-gray-900 mb-1.5">
                            <span className="line-through text-rose-600 bg-rose-50 px-1 py-0.5 rounded">{correction.original}</span>
                            <span className="mx-1.5 text-gray-400">→</span>
                            <span className="font-semibold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded">{correction.corrected}</span>
                          </p>
                          <p className="text-sm text-gray-600 leading-relaxed">{correction.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tips */}
                {tips.length > 0 && (
                  <div className="px-4 py-3 border-t border-gray-200 bg-amber-50/30">
                    <div className="flex items-center gap-2 mb-3">
                      <Lightbulb className="w-4 h-4 text-amber-600" />
                      <h2 className="text-sm font-semibold text-gray-900">Tips</h2>
                    </div>

                    <div className="space-y-2">
                      {tips.map((tip, index) => (
                        <div key={index} className="flex items-start gap-2 bg-white rounded-lg p-2.5 border border-amber-200">
                          <span className="flex-shrink-0 w-5 h-5 bg-amber-400 text-white rounded flex items-center justify-center text-[10px] font-bold">
                            {index + 1}
                          </span>
                          <p className="text-sm text-gray-700 leading-relaxed pt-0.5">{tip}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out forwards;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
}
