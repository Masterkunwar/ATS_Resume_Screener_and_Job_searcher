"use client"

import React, { useState } from 'react'
import { ResumeUploader } from '@/components/ResumeUploader'
import { ResultsDashboard } from '@/components/ResultsDashboard'
import { analyzeResume, ATSResult } from '@/lib/gemini'
import { FileSearch } from 'lucide-react'

export interface FileData {
  base64: string;
  mimeType: string;
  jobDescription?: string;
}

export default function Home() {
  const [result, setResult] = useState<ATSResult | null>(null)
  const [fileData, setFileData] = useState<FileData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleUpload = async (file: File, jobDescription?: string) => {
    setIsLoading(true)
    setError(null)
    
    try {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("File size exceeds 5MB limit.")
      }

      // Read file as base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.readAsDataURL(file)
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
            const base64Data = reader.result.split(',')[1]
            resolve(base64Data)
          } else {
            reject(new Error("Failed to read file."))
          }
        }
        reader.onerror = error => reject(error)
      })

      setFileData({ base64, mimeType: file.type, jobDescription })
      const res = await analyzeResume(base64, file.type, jobDescription)
      setResult(res)
    } catch (err: any) {
      console.error(err)
      setError(err.message || "An error occurred while analyzing the resume. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleReAnalyze = async (newJobDescription: string) => {
    if (!fileData) return;
    setIsLoading(true)
    setError(null)
    setResult(null)
    setFileData(prev => prev ? { ...prev, jobDescription: newJobDescription } : null)
    try {
      const res = await analyzeResume(fileData.base64, fileData.mimeType, newJobDescription)
      setResult(res)
    } catch (err: any) {
      console.error(err)
      setError(err.message || "An error occurred while analyzing the resume. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleReset = () => {
    setResult(null)
    setFileData(null)
  }

  return (
    <main className="min-h-screen bg-gray-50/50 flex flex-col items-center justify-center p-6 md:p-12 font-sans">
      <div className="w-full max-w-5xl mx-auto space-y-12">
        
        {/* Hero Section */}
        <div className="text-center space-y-4 pt-12">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-100 rounded-2xl mb-4">
            <FileSearch className="w-8 h-8 text-indigo-600" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900">
            ATS Resume Screener
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Upload your resume to get an instant ATS compatibility score, AI-generation detection, and actionable feedback to improve your chances of landing an interview.
          </p>
        </div>

        {/* Main Content Area */}
        {!result || !fileData ? (
          <div className="py-8">
            <ResumeUploader onUpload={handleUpload} isLoading={isLoading} error={error} />
          </div>
        ) : (
          <ResultsDashboard result={result} fileData={fileData} onReset={handleReset} onReAnalyze={handleReAnalyze} />
        )}

      </div>
    </main>
  )
}
