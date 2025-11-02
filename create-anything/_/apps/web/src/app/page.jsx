"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Database,
  Briefcase,
  Download,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Play,
  Activity,
  Server,
} from "lucide-react";

export default function HomePage() {
  // Fetch recent import stats
  const { data: importStats } = useQuery({
    queryKey: ["import-stats"],
    queryFn: async () => {
      const response = await fetch("/api/import-logs?limit=10");
      if (!response.ok) return null;
      return response.json();
    },
  });

  // Fetch job stats
  const { data: jobStats } = useQuery({
    queryKey: ["job-stats"],
    queryFn: async () => {
      const response = await fetch("/api/jobs?limit=1");
      if (!response.ok) return null;
      return response.json();
    },
  });

  const recentImports = importStats?.logs || [];
  const totalJobs = jobStats?.pagination?.totalCount || 0;
  const completedImports = recentImports.filter(
    (log) => log.status === "completed",
  ).length;
  const processingImports = recentImports.filter(
    (log) => log.status === "processing",
  ).length;
  const failedImports = recentImports.filter(
    (log) => log.status === "failed",
  ).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              <span className="flex items-center justify-center">
                <Server className="w-12 h-12 md:w-16 md:h-16 text-blue-600 mr-4" />
                Job Importer
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Scalable job import system with queue processing and history
              tracking. Import jobs from external APIs, process them
              efficiently, and monitor all activity.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/import-history"
                className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <Database className="w-6 h-6 mr-2" />
                View Import History
                <ArrowRight className="w-5 h-5 ml-2" />
              </a>

              <a
                href="/jobs"
                className="inline-flex items-center px-8 py-4 border border-gray-300 text-lg font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                <Briefcase className="w-6 h-6 mr-2" />
                Browse Jobs
                <ArrowRight className="w-5 h-5 ml-2" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Total Jobs */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Briefcase className="h-12 w-12 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Jobs</p>
                <p className="text-3xl font-bold text-gray-900">
                  {totalJobs.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Completed Imports */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-12 w-12 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">
                  Completed Imports
                </p>
                <p className="text-3xl font-bold text-gray-900">
                  {completedImports}
                </p>
              </div>
            </div>
          </div>

          {/* Processing */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-12 w-12 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Processing</p>
                <p className="text-3xl font-bold text-gray-900">
                  {processingImports}
                </p>
              </div>
            </div>
          </div>

          {/* Failed Imports */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertCircle className="h-12 w-12 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">
                  Failed Imports
                </p>
                <p className="text-3xl font-bold text-gray-900">
                  {failedImports}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            System Features
          </h2>
          <p className="text-lg text-gray-600">
            Built for scalability, reliability, and ease of monitoring
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Job Source Integration */}
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-100 hover:shadow-xl transition-shadow">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-6">
                <Download className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                API Integration
              </h3>
              <p className="text-gray-600">
                Fetches job data from multiple external XML APIs including
                Jobicy and HigherEdJobs. Automatically converts XML to
                structured JSON data.
              </p>
            </div>
          </div>

          {/* Queue Processing */}
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-100 hover:shadow-xl transition-shadow">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6">
                <Activity className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Queue Processing
              </h3>
              <p className="text-gray-600">
                Database-backed job queue system for background processing.
                Handles failures gracefully with retry logic and error tracking.
              </p>
            </div>
          </div>

          {/* History Tracking */}
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-100 hover:shadow-xl transition-shadow">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-6">
                <TrendingUp className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Import History
              </h3>
              <p className="text-gray-600">
                Complete tracking of all import runs with detailed statistics:
                total fetched, new jobs, updated jobs, and failure reasons.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      {recentImports.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-white rounded-xl shadow-lg border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900 flex items-center">
                  <Activity className="w-5 h-5 mr-2" />
                  Recent Import Activity
                </h3>
                <a
                  href="/import-history"
                  className="text-blue-600 hover:text-blue-500 text-sm font-medium"
                >
                  View All
                </a>
              </div>
            </div>

            <div className="divide-y divide-gray-200">
              {recentImports.slice(0, 5).map((importLog) => (
                <div key={importLog.id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          {importLog.status === "completed" && (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          )}
                          {importLog.status === "processing" && (
                            <Clock className="w-5 h-5 text-yellow-500" />
                          )}
                          {importLog.status === "failed" && (
                            <AlertCircle className="w-5 h-5 text-red-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {new URL(importLog.source_url).hostname}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(importLog.started_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>Total: {importLog.total_imported || 0}</span>
                      <span className="text-green-600">
                        New: {importLog.new_jobs || 0}
                      </span>
                      <span className="text-blue-600">
                        Updated: {importLog.updated_jobs || 0}
                      </span>
                      {importLog.failed_jobs > 0 && (
                        <span className="text-red-600">
                          Failed: {importLog.failed_jobs}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Getting Started Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl shadow-2xl">
          <div className="px-8 py-12 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to Import Jobs?
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              Start importing jobs from multiple external feeds with just one
              click
            </p>
            <a
              href="/import-history"
              className="inline-flex items-center px-8 py-4 border-2 border-white text-lg font-medium rounded-md text-white hover:bg-white hover:text-blue-600 transition-colors"
            >
              <Play className="w-6 h-6 mr-2" />
              Start Import Process
            </a>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-600">
            <p>
              Job Importer System - Built with scalability and reliability in
              mind
            </p>
            <div className="mt-4 flex justify-center space-x-6">
              <a href="/jobs" className="text-blue-600 hover:text-blue-500">
                Browse Jobs
              </a>
              <a
                href="/import-history"
                className="text-blue-600 hover:text-blue-500"
              >
                Import History
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
