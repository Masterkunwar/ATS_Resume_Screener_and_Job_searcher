"use client"

import React, { useState } from 'react'
import { ATSResult, generateImprovedResume, JobMatch, findMatchingJobs, extractJobDescription } from '@/lib/gemini'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { CheckCircle2, XCircle, AlertTriangle, Lightbulb, Bot, FileCheck, Target, LayoutTemplate, SearchX, Download, Copy, Loader2, CheckSquare, Briefcase, Search, IndianRupee, FileText, Wand2 } from 'lucide-react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { FileData } from '@/app/page'

interface ResultsDashboardProps {
  result: ATSResult;
  fileData: FileData;
  onReset: () => void;
  onReAnalyze: (newJobDescription: string) => void;
}

export function ResultsDashboard({ result, fileData, onReset, onReAnalyze }: ResultsDashboardProps) {
  const [selectedTips, setSelectedTips] = useState<Set<number>>(new Set())
  const [selectedKeywords, setSelectedKeywords] = useState<Set<number>>(new Set())
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedLatex, setGeneratedLatex] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  
  const [providedLinks, setProvidedLinks] = useState<Record<string, string>>({})
  
  const [jobPrefs, setJobPrefs] = useState({
    expectedCtc: '',
    minCtc: '',
    yoe: '',
    role: result.detectedRole || ''
  })
  const [isSearchingJobs, setIsSearchingJobs] = useState(false)
  const [jobMatches, setJobMatches] = useState<JobMatch[] | null>(null)
  const [tailoringJobUrl, setTailoringJobUrl] = useState<string | null>(null)

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-500";
    if (score >= 60) return "text-amber-500";
    return "text-red-500";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 60) return "bg-amber-500";
    return "bg-red-500";
  };

  const toggleTip = (index: number) => {
    const newTips = new Set(selectedTips)
    if (newTips.has(index)) {
      newTips.delete(index)
    } else {
      newTips.add(index)
    }
    setSelectedTips(newTips)
  }

  const toggleKeyword = (index: number) => {
    const newKeywords = new Set(selectedKeywords)
    if (newKeywords.has(index)) {
      newKeywords.delete(index)
    } else {
      newKeywords.add(index)
    }
    setSelectedKeywords(newKeywords)
  }

  const handleLinkChange = (linkName: string, value: string) => {
    setProvidedLinks(prev => ({ ...prev, [linkName]: value }))
  }

  const handleGenerateLatex = async () => {
    if (selectedTips.size === 0 && selectedKeywords.size === 0) {
      alert("Please select at least one actionable tip or keyword to apply.")
      return
    }

    setIsGenerating(true)
    try {
      const tipsToApply = Array.from(selectedTips).map(i => result.actionableTips[i])
      const keywordsToApply = Array.from(selectedKeywords).map(i => result.missingKeywords[i])
      const latex = await generateImprovedResume(
        fileData.base64,
        fileData.mimeType,
        tipsToApply,
        fileData.jobDescription,
        providedLinks,
        keywordsToApply
      )
      setGeneratedLatex(latex)
    } catch (error) {
      console.error(error)
      alert("Failed to generate resume. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopy = () => {
    if (generatedLatex) {
      navigator.clipboard.writeText(generatedLatex)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownloadLatex = () => {
    if (generatedLatex) {
      const blob = new Blob([generatedLatex], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'improved_resume.tex'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  const handleSearchJobs = async () => {
    if (!jobPrefs.expectedCtc || !jobPrefs.minCtc || !jobPrefs.yoe || !jobPrefs.role) {
      alert("Please fill in all job preference fields.")
      return
    }
    setIsSearchingJobs(true)
    try {
      const matches = await findMatchingJobs(
        fileData.base64,
        fileData.mimeType,
        jobPrefs
      )
      setJobMatches(matches)
    } catch (error) {
      console.error(error)
      alert("Failed to search for jobs. Please try again.")
    } finally {
      setIsSearchingJobs(false)
    }
  }

  const handleTailorJob = async (job: JobMatch) => {
    setTailoringJobUrl(job.url)
    try {
      const jd = await extractJobDescription(job.url, job.title, job.company)
      if (!jd) {
        throw new Error("Could not extract job description.")
      }
      onReAnalyze(jd)
    } catch (error) {
      console.error(error)
      alert("Failed to extract job description. Please try again.")
    } finally {
      setTailoringJobUrl(null)
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header / Main Score */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-none shadow-md bg-gradient-to-br from-indigo-900 to-slate-900 text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <FileCheck className="w-48 h-48" />
          </div>
          <CardHeader>
            <CardTitle className="text-indigo-100">Overall ATS Score</CardTitle>
            <CardDescription className="text-indigo-200/70">
              Likelihood of passing automated screening
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-end space-x-6">
            <div className="text-7xl font-bold tracking-tighter">
              {result.overallScore}<span className="text-3xl text-indigo-300">/100</span>
            </div>
            <div className="pb-2">
              {result.overallScore >= 80 ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-sm font-medium">
                  <CheckCircle2 className="w-4 h-4 mr-2" /> Excellent
                </span>
              ) : result.overallScore >= 60 ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-sm font-medium">
                  <AlertTriangle className="w-4 h-4 mr-2" /> Needs Work
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-500/20 text-red-300 text-sm font-medium">
                  <XCircle className="w-4 h-4 mr-2" /> Poor
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Bot className="w-32 h-32" />
          </div>
          <CardHeader>
            <CardTitle className="flex items-center text-gray-800">
              <Bot className="w-5 h-5 mr-2 text-indigo-500" />
              AI Detection
            </CardTitle>
            <CardDescription>Probability of AI generation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-gray-900 mb-4">
              {result.aiGeneratedProbability}%
            </div>
            <Progress 
              value={result.aiGeneratedProbability} 
              indicatorClassName={
                result.aiGeneratedProbability > 70 ? "bg-red-500" : 
                result.aiGeneratedProbability > 40 ? "bg-amber-500" : "bg-emerald-500"
              } 
            />
            <p className="text-xs text-gray-500 mt-3">
              {result.aiGeneratedProbability > 70 
                ? "High risk. Tone is robotic or uses common AI buzzwords." 
                : "Low risk. Tone appears natural and human-written."}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Metrics Breakdown */}
      <h3 className="text-xl font-semibold text-gray-900 pt-4">Detailed Metrics</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          title="Formatting" 
          icon={<LayoutTemplate className="w-5 h-5" />}
          score={result.metrics.formatting} 
          description="Parsability and structure"
        />
        <MetricCard 
          title="Keyword Match" 
          icon={<Target className="w-5 h-5" />}
          score={result.metrics.keywordOptimization} 
          description="Industry terms and skills"
        />
        <MetricCard 
          title="Quantifiable Impact" 
          icon={<CheckCircle2 className="w-5 h-5" />}
          score={result.metrics.quantifiableImpact} 
          description="Use of numbers and metrics"
        />
      </div>

      {/* Detailed Feedback Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <Card className="shadow-sm border-gray-100">
          <CardHeader>
            <CardTitle className="text-lg flex items-center text-gray-800">
              <LayoutTemplate className="w-5 h-5 mr-2 text-indigo-500" />
              Formatting Feedback
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 leading-relaxed">{result.formattingFeedback}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-gray-100">
          <CardHeader>
            <CardTitle className="text-lg flex items-center text-gray-800">
              <Bot className="w-5 h-5 mr-2 text-indigo-500" />
              AI Generation Feedback
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 leading-relaxed">{result.aiGenerationFeedback}</p>
          </CardContent>
        </Card>
      </div>

      {/* Missing Keywords (if any) */}
      {result.missingKeywords && result.missingKeywords.length > 0 && (
        <Card className="shadow-sm border-amber-100 bg-amber-50/30">
          <CardHeader>
            <CardTitle className="text-lg flex items-center text-amber-900">
              <SearchX className="w-5 h-5 mr-2 text-amber-500" />
              Missing Keywords from Job Description
            </CardTitle>
            <CardDescription className="text-amber-700/70">
              Select the keywords you want our AI to naturally incorporate into your resume.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {result.missingKeywords.map((keyword, i) => (
                <button
                  key={i}
                  onClick={() => toggleKeyword(i)}
                  className={cn(
                    "px-3 py-1.5 border rounded-full text-sm shadow-sm flex items-center transition-colors",
                    selectedKeywords.has(i) 
                      ? "bg-amber-500 border-amber-600 text-white" 
                      : "bg-white border-amber-200 text-amber-800 hover:bg-amber-50"
                  )}
                >
                  {selectedKeywords.has(i) && <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />}
                  {keyword}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <Card className="shadow-sm border-gray-100">
          <CardHeader>
            <CardTitle className="text-lg flex items-center text-gray-800">
              <CheckCircle2 className="w-5 h-5 mr-2 text-emerald-500" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {result.feedback.strengths.map((strength, i) => (
                <li key={i} className="flex items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 mr-3 shrink-0" />
                  <span className="text-gray-600 text-sm">{strength}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-gray-100">
          <CardHeader>
            <CardTitle className="text-lg flex items-center text-gray-800">
              <AlertTriangle className="w-5 h-5 mr-2 text-amber-500" />
              Weaknesses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {result.feedback.weaknesses.map((weakness, i) => (
                <li key={i} className="flex items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 mr-3 shrink-0" />
                  <span className="text-gray-600 text-sm">{weakness}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Missing Links */}
      {result.missingLinks && result.missingLinks.length > 0 && (
        <Card className="shadow-sm border-red-100 bg-red-50/30">
          <CardHeader>
            <CardTitle className="text-lg flex items-center text-red-900">
              <AlertTriangle className="w-5 h-5 mr-2 text-red-500" />
              Missing Essential Links
            </CardTitle>
            <CardDescription className="text-red-700/70">
              Based on your role ({result.detectedRole}), these links are highly recommended. Provide them below to include them in your generated resume.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {result.missingLinks.map((linkName, i) => (
                <div key={i} className="flex flex-col space-y-1.5">
                  <label className="text-sm font-medium text-red-900">{linkName} URL</label>
                  <input
                    type="url"
                    placeholder={`https://${linkName.toLowerCase()}.com/in/yourprofile`}
                    className="flex h-10 w-full rounded-md border border-red-200 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    value={providedLinks[linkName] || ''}
                    onChange={(e) => handleLinkChange(linkName, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actionable Tips & LaTeX Generation */}
      <Card className="shadow-sm border-indigo-100 bg-indigo-50/30">
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between text-indigo-900">
            <span className="flex items-center">
              <Lightbulb className="w-5 h-5 mr-2 text-indigo-500" />
              Actionable Tips to Improve
            </span>
            <button
              onClick={handleGenerateLatex}
              disabled={isGenerating || (selectedTips.size === 0 && selectedKeywords.size === 0)}
              className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isGenerating ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
              ) : (
                <><CheckSquare className="w-4 h-4 mr-2" /> Apply Selected & Generate Resume</>
              )}
            </button>
          </CardTitle>
          <CardDescription className="text-indigo-700/70">
            Select the tips you want to apply, and our AI will rewrite your resume into an ATS-friendly LaTeX template.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-1 gap-4">
            {result.actionableTips.map((tip, i) => (
              <li 
                key={i} 
                className={cn(
                  "flex items-start bg-white p-4 rounded-lg border shadow-sm cursor-pointer transition-all",
                  selectedTips.has(i) ? "border-indigo-500 ring-1 ring-indigo-500" : "border-indigo-50 hover:border-indigo-200"
                )}
                onClick={() => toggleTip(i)}
              >
                <div className="flex-shrink-0 mr-3 mt-0.5">
                  <div className={cn(
                    "w-5 h-5 rounded border flex items-center justify-center transition-colors",
                    selectedTips.has(i) ? "bg-indigo-500 border-indigo-500" : "border-gray-300"
                  )}>
                    {selectedTips.has(i) && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                  </div>
                </div>
                <span className="text-gray-700 text-sm leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Generated LaTeX Result & PDF Preview */}
      {generatedLatex && (
        <Card className="shadow-sm border-emerald-100 bg-emerald-50/30 animate-in fade-in slide-in-from-top-4">
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between text-emerald-900">
              <span className="flex items-center">
                <FileCheck className="w-5 h-5 mr-2 text-emerald-500" />
                Your Improved Resume
              </span>
              <div className="flex space-x-2">
                <form action="https://www.overleaf.com/docs" method="post" target="_blank" className="inline-block">
                  <input type="hidden" name="snip" value={generatedLatex} />
                  <button
                    type="submit"
                    className="flex items-center px-3 py-1.5 bg-white border border-emerald-200 text-emerald-700 text-sm font-medium rounded-md hover:bg-emerald-50 transition-colors"
                  >
                    <FileText className="w-4 h-4 mr-2" /> Open in Overleaf
                  </button>
                </form>
                <button
                  onClick={handleCopy}
                  className="flex items-center px-3 py-1.5 bg-white border border-emerald-200 text-emerald-700 text-sm font-medium rounded-md hover:bg-emerald-50 transition-colors"
                >
                  {copied ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                  {copied ? "Copied!" : "Copy LaTeX"}
                </button>
                <button
                  onClick={handleDownloadLatex}
                  className="flex items-center px-3 py-1.5 bg-emerald-600 text-white text-sm font-medium rounded-md hover:bg-emerald-700 transition-colors"
                >
                  <Download className="w-4 h-4 mr-2" /> Download .tex
                </button>
              </div>
            </CardTitle>
            <CardDescription className="text-emerald-700/70">
              You can preview and edit the PDF directly in Overleaf, or copy the LaTeX code to compile it locally.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto max-h-[400px]">
              <pre className="text-slate-50 text-xs font-mono whitespace-pre-wrap">
                {generatedLatex}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Job Matcher Section */}
      <Card className="shadow-sm border-blue-100 bg-blue-50/30">
        <CardHeader>
          <CardTitle className="text-lg flex items-center text-blue-900">
            <Briefcase className="w-5 h-5 mr-2 text-blue-500" />
            Job Matcher (India)
          </CardTitle>
          <CardDescription className="text-blue-700/70">
            Find the best matching jobs based on your resume and preferences.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-blue-900">Target Roles (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. Frontend Engineer, Fullstack Developer"
                className="flex h-10 w-full rounded-md border border-blue-200 bg-white px-3 py-2 text-sm"
                value={jobPrefs.role}
                onChange={(e) => setJobPrefs(prev => ({ ...prev, role: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-blue-900">Years of Experience</label>
              <input
                type="number"
                min="0"
                step="0.5"
                className="flex h-10 w-full rounded-md border border-blue-200 bg-white px-3 py-2 text-sm"
                value={jobPrefs.yoe}
                onChange={(e) => setJobPrefs(prev => ({ ...prev, yoe: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-blue-900">Expected CTC (₹)</label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
                <input
                  type="number"
                  placeholder="e.g. 1500000"
                  className="flex h-10 w-full rounded-md border border-blue-200 bg-white pl-9 pr-3 py-2 text-sm"
                  value={jobPrefs.expectedCtc}
                  onChange={(e) => setJobPrefs(prev => ({ ...prev, expectedCtc: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-blue-900">Minimum CTC (₹)</label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
                <input
                  type="number"
                  placeholder="e.g. 1200000"
                  className="flex h-10 w-full rounded-md border border-blue-200 bg-white pl-9 pr-3 py-2 text-sm"
                  value={jobPrefs.minCtc}
                  onChange={(e) => setJobPrefs(prev => ({ ...prev, minCtc: e.target.value }))}
                />
              </div>
            </div>
          </div>
          
          <button
            onClick={handleSearchJobs}
            disabled={isSearchingJobs}
            className="w-full flex justify-center items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {isSearchingJobs ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Searching Jobs...</>
            ) : (
              <><Search className="w-4 h-4 mr-2" /> Find Matching Jobs</>
            )}
          </button>

          {jobMatches && (
            <div className="mt-8 space-y-4">
              <h4 className="font-semibold text-blue-900">Top Matches</h4>
              {jobMatches.length === 0 ? (
                <p className="text-sm text-gray-500">No matching jobs found. Try adjusting your preferences.</p>
              ) : (
                jobMatches.map((job, i) => (
                  <div key={i} className="bg-white p-4 rounded-lg border border-blue-100 shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-blue-700 hover:underline">
                          {job.title}
                        </a>
                        <div className="text-sm text-gray-600">{job.company} • {job.location}</div>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className={cn("text-lg font-bold", getScoreColor(job.matchScore))}>
                          {job.matchScore}% Match
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 mt-2 mb-4">{job.matchReason}</p>
                    <button
                      onClick={() => handleTailorJob(job)}
                      disabled={tailoringJobUrl === job.url}
                      className="flex items-center px-3 py-1.5 bg-blue-50 text-blue-700 text-sm font-medium rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors"
                    >
                      {tailoringJobUrl === job.url ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Tailoring...</>
                      ) : (
                        <><Wand2 className="w-4 h-4 mr-2" /> Tailor Resume for this Job</>
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-center pt-8 pb-12">
        <button 
          onClick={onReset}
          className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-full font-medium shadow-sm hover:bg-gray-50 hover:text-gray-900 transition-colors"
        >
          Scan Another Resume
        </button>
      </div>
    </div>
  )
}

function MetricCard({ title, icon, score, description }: { title: string, icon: React.ReactNode, score: number, description: string }) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-500";
    if (score >= 60) return "text-amber-500";
    return "text-red-500";
  };
  
  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 60) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <Card className="shadow-sm border-gray-100">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-gray-500 flex items-center justify-between">
          <span className="flex items-center">
            <span className="mr-2 text-gray-400">{icon}</span>
            {title}
          </span>
          <span className={cn("font-bold text-lg", getScoreColor(score))}>{score}%</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Progress value={score} indicatorClassName={getScoreBg(score)} className="h-1.5 mb-2" />
        <p className="text-xs text-gray-400">{description}</p>
      </CardContent>
    </Card>
  )
}
