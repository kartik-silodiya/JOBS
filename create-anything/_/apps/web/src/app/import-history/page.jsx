"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
} from "@tanstack/react-table";
import {
  Play,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  Database,
  Plus,
  TrendingUp,
  TrendingDown,
  Activity,
} from "lucide-react";

export default function ImportHistoryPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const queryClient = useQueryClient();

  // Fetch import logs
  const {
    data: logsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["import-logs", currentPage],
    queryFn: async () => {
      const response = await fetch(
        `/api/import-logs?page=${currentPage}&limit=20`,
      );
      if (!response.ok) {
        throw new Error("Failed to fetch import logs");
      }
      return response.json();
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch job feed URLs
  const { data: feedsData } = useQuery({
    queryKey: ["job-feeds"],
    queryFn: async () => {
      const response = await fetch("/api/import-jobs");
      if (!response.ok) {
        throw new Error("Failed to fetch job feeds");
      }
      return response.json();
    },
  });

  // Start import mutation
  const startImportMutation = useMutation({
    mutationFn: async (options = {}) => {
      const response = await fetch("/api/import-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options),
      });
      if (!response.ok) {
        throw new Error("Failed to start import");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["import-logs"] });
    },
  });

  // Table column helper
  const columnHelper = createColumnHelper();

  const columns = [
    columnHelper.accessor("source_url", {
      header: "File Name (Source URL)",
      cell: (info) => (
        <div className="max-w-xs">
          <div className="text-sm font-medium text-gray-900 truncate">
            {new URL(info.getValue()).hostname}
          </div>
          <div className="text-xs text-gray-500 truncate">
            {info.getValue()}
          </div>
        </div>
      ),
    }),
    columnHelper.accessor("started_at", {
      header: "Started",
      cell: (info) => (
        <div className="text-sm text-gray-900">
          {new Date(info.getValue()).toLocaleString()}
        </div>
      ),
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: (info) => {
        const status = info.getValue();
        const statusConfig = {
          completed: {
            icon: CheckCircle,
            color: "text-green-600",
            bg: "bg-green-100",
          },
          processing: {
            icon: Clock,
            color: "text-yellow-600",
            bg: "bg-yellow-100",
          },
          failed: {
            icon: AlertCircle,
            color: "text-red-600",
            bg: "bg-red-100",
          },
        };
        const config = statusConfig[status] || statusConfig.processing;
        const Icon = config.icon;

        return (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.color}`}
          >
            <Icon className="w-3 h-3 mr-1" />
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        );
      },
    }),
    columnHelper.accessor("total_imported", {
      header: "Total",
      cell: (info) => (
        <div className="text-sm font-semibold text-gray-900">
          {info.getValue() || 0}
        </div>
      ),
    }),
    columnHelper.accessor("new_jobs", {
      header: "New",
      cell: (info) => (
        <div className="text-sm text-green-600 font-medium">
          <div className="flex items-center">
            <TrendingUp className="w-3 h-3 mr-1" />
            {info.getValue() || 0}
          </div>
        </div>
      ),
    }),
    columnHelper.accessor("updated_jobs", {
      header: "Updated",
      cell: (info) => (
        <div className="text-sm text-blue-600 font-medium">
          <div className="flex items-center">
            <Activity className="w-3 h-3 mr-1" />
            {info.getValue() || 0}
          </div>
        </div>
      ),
    }),
    columnHelper.accessor("failed_jobs", {
      header: "Failed",
      cell: (info) => {
        const value = info.getValue() || 0;
        return (
          <div
            className={`text-sm font-medium ${value > 0 ? "text-red-600" : "text-gray-400"}`}
          >
            <div className="flex items-center">
              <TrendingDown className="w-3 h-3 mr-1" />
              {value}
            </div>
          </div>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: logsData?.logs || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const handleStartImport = (runAll = false) => {
    startImportMutation.mutate({ run_all: runAll });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-lg text-gray-600">
            Loading import history...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-gray-900 mb-2">
            Error Loading Data
          </h1>
          <p className="text-gray-600">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <Database className="w-8 h-8 mr-3 text-blue-600" />
                Job Import History
              </h1>
              <p className="mt-2 text-gray-600">
                Track and monitor job import processes from external feeds
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <button
                onClick={() => handleStartImport(false)}
                disabled={startImportMutation.isLoading}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                <Plus className="w-4 h-4 mr-2" />
                Custom Import
              </button>

              <button
                onClick={() => handleStartImport(true)}
                disabled={startImportMutation.isLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {startImportMutation.isLoading ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 mr-2" />
                )}
                Run All Feeds ({feedsData?.total_feeds || 0})
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        {logsData?.logs && logsData.logs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Activity className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">
                    Total Imports
                  </p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {logsData.logs.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">
                    Successful
                  </p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {
                      logsData.logs.filter((log) => log.status === "completed")
                        .length
                    }
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Clock className="h-8 w-8 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">
                    Processing
                  </p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {
                      logsData.logs.filter((log) => log.status === "processing")
                        .length
                    }
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <AlertCircle className="h-8 w-8 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Failed</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {
                      logsData.logs.filter((log) => log.status === "failed")
                        .length
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Import History Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Import History
            </h3>
          </div>

          {logsData?.logs && logsData.logs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50">
                      {row.getVisibleCells().map((cell) => (
                        <td
                          key={cell.id}
                          className="px-6 py-4 whitespace-nowrap"
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Database className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No imports yet
              </h3>
              <p className="text-gray-600 mb-6">
                Start by running your first job import from external feeds
              </p>
              <button
                onClick={() => handleStartImport(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm bg-blue-600 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Play className="w-4 h-4 mr-2" />
                Start First Import
              </button>
            </div>
          )}
        </div>

        {/* Pagination */}
        {logsData?.pagination && logsData.pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing page {logsData.pagination.currentPage} of{" "}
              {logsData.pagination.totalPages}({logsData.pagination.totalCount}{" "}
              total imports)
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.min(prev + 1, logsData.pagination.totalPages),
                  )
                }
                disabled={currentPage === logsData.pagination.totalPages}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
