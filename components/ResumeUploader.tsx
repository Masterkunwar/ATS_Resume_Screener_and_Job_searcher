"use client"

import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { UploadCloud, FileText, Loader2, AlertCircle, Briefcase } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ResumeUploaderProps {
  onUpload: (file: File, jobDescription?: string) => void;
  isLoading: boolean;
  error?: string | null;
}

export function ResumeUploader({ onUpload, isLoading, error }: ResumeUploaderProps) {
  const [jobDescription, setJobDescription] = useState("")

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onUpload(acceptedFiles[0], jobDescription.trim() || undefined);
    }
  }, [onUpload, jobDescription]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt']
    },
    maxFiles: 1,
    disabled: isLoading
  });

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-gray-700">
          <Briefcase className="w-5 h-5 text-indigo-500" />
          <h3 className="font-medium">Job Description (Optional)</h3>
        </div>
        <p className="text-sm text-gray-500">
          Paste the job description you are applying for to get tailored feedback and keyword analysis.
        </p>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          disabled={isLoading}
          placeholder="Paste job description here..."
          className="w-full h-32 p-3 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none transition-all disabled:opacity-50 disabled:bg-gray-50"
        />
      </div>

      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200 ease-in-out",
          isDragActive ? "border-indigo-500 bg-indigo-50/50" : "border-gray-200 hover:border-indigo-400 hover:bg-gray-50",
          isDragReject ? "border-red-500 bg-red-50" : "",
          isLoading ? "opacity-50 cursor-not-allowed" : ""
        )}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center justify-center space-y-4">
          {isLoading ? (
            <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
          ) : isDragActive ? (
            <UploadCloud className="w-12 h-12 text-indigo-500 animate-bounce" />
          ) : (
            <FileText className="w-12 h-12 text-gray-400" />
          )}
          
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-gray-900">
              {isLoading ? "Analyzing your resume..." : "Upload your resume"}
            </h3>
            <p className="text-sm text-gray-500">
              {isLoading 
                ? "Our ATS algorithm is scanning your document."
                : "Drag & drop your PDF or TXT file here, or click to browse."}
            </p>
          </div>
          
          {!isLoading && (
            <div className="text-xs text-gray-400 font-medium bg-white px-3 py-1 rounded-full border border-gray-100 shadow-sm">
              Max file size: 5MB
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start space-x-3 text-red-600">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm">{error}</p>
        </div>
      )}
    </div>
  )
}
