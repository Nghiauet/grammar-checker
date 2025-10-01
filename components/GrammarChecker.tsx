'use client';

import React, { useState } from 'react';
import { Check, Copy, Loader2, BookOpen, Lightbulb, Sparkles } from 'lucide-react';

interface Correction {
  original: string;
  corrected: string;
  explanation: string;
  type: 'grammar' | 'spelling' | 'punctuation';
}

export default function GrammarChecker() {
  const [originalText, setOriginalText] = useState('');
  const [correctedText, setCorrectedText] = useState('');
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [tips, setTips] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [copied, setCopied] = useState(false);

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
    } catch (error) {
      console.error('Error checking grammar:', error);
      alert('Sorry, there was an error checking your text. Please try again.');
    } finally {
      setIsChecking(false);
    }
  };

  const adjustTone = async (tone: string) => {
    if (!correctedText) return;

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
    } catch (error) {
      console.error('Error adjusting tone:', error);
      alert('Sorry, there was an error adjusting the tone. Please try again.');
    } finally {
      setIsAdjusting(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(correctedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-green-800 font-medium">Perfect! No corrections needed.</p>
              <p className="text-green-700 text-sm mt-1">Your text is grammatically correct!</p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm font-medium text-red-800 mb-2">Original (with errors):</p>
          <p className="text-gray-800 leading-relaxed">{originalText}</p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-sm font-medium text-green-800 mb-2">Corrected:</p>
          <p className="text-gray-800 leading-relaxed font-medium">{correctedText}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sparkles className="w-8 h-8 text-indigo-600" />
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Grammar Checker</h1>
          </div>
          <p className="text-gray-600">Perfect your English with instant corrections and helpful tips</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Paste or type your text here:
            <span className="text-gray-500 font-normal ml-2">(Ctrl+Enter or Cmd+Enter to check)</span>
          </label>
          <textarea
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Example: I goes to the store yesterday and buyed some apple..."
            className="w-full h-48 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-gray-800"
          />

          <button
            onClick={checkGrammar}
            disabled={isChecking || !originalText.trim()}
            className="mt-4 w-full md:w-auto px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isChecking ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <Check className="w-5 h-5" />
                Check Grammar
              </>
            )}
          </button>
        </div>

        {showResults && (
          <>
            <div className="bg-white rounded-xl shadow-lg p-6 md:p-8 mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Results</h2>
              {renderDiff()}

              {correctedText !== originalText && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={copyToClipboard}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    {copied ? 'Copied!' : 'Copy Corrected Text'}
                  </button>

                  <div className="flex gap-2 flex-wrap">
                    <span className="text-sm text-gray-600 flex items-center">Adjust tone:</span>
                    {['Formal', 'Casual', 'Concise', 'Friendly'].map((tone) => (
                      <button
                        key={tone}
                        onClick={() => adjustTone(tone)}
                        disabled={isAdjusting}
                        className="px-3 py-1 text-sm bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-md transition-colors disabled:opacity-50"
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {corrections.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6 md:p-8 mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-6 h-6 text-indigo-600" />
                  <h2 className="text-xl font-bold text-gray-900">Explanations</h2>
                </div>

                <div className="space-y-4">
                  {corrections.map((correction, index) => (
                    <div key={index} className="border-l-4 border-indigo-500 pl-4 py-2">
                      <div className="flex items-start gap-2 mb-2">
                        <span className="inline-block px-2 py-1 text-xs font-medium bg-red-100 text-red-700 rounded">
                          {correction.type}
                        </span>
                      </div>
                      <p className="text-gray-800 mb-2">
                        <span className="line-through text-red-600">{correction.original}</span>
                        {' → '}
                        <span className="font-medium text-green-600">{correction.corrected}</span>
                      </p>
                      <p className="text-gray-600 text-sm">{correction.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tips.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-6 h-6 text-yellow-500" />
                  <h2 className="text-xl font-bold text-gray-900">Tips to Improve</h2>
                </div>

                <div className="space-y-3">
                  {tips.map((tip, index) => (
                    <div key={index} className="flex items-start gap-3 bg-yellow-50 rounded-lg p-4">
                      <span className="flex-shrink-0 w-6 h-6 bg-yellow-400 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                      <p className="text-gray-700">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
