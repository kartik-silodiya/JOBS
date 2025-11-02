"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
} from "@tanstack/react-table";
import {
  Search,
  Filter,
  Briefcase,
  MapPin,
  Building,
  Calendar,
  ExternalLink,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

export default function JobsPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    jobType: "",
    company: "",
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);

  // Fetch jobs with filters
  const {
    data: jobsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["jobs", currentPage, appliedFilters],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: "20",
        ...Object.fromEntries(
          Object.entries(appliedFilters).filter(([_, value]) => value),
        ),
      });

      const response = await fetch(`/api/jobs?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch jobs");
      }
      return response.json();
    },
  });

  // Table column helper
  const columnHelper = createColumnHelper();

  const columns = [
    columnHelper.accessor("title", {
      header: "Job Title",
      cell: (info) => (
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-gray-900 truncate">
            {info.getValue()}
          </div>
          <div className="flex items-center mt-1 text-xs text-gray-500">
            <Building className="w-3 h-3 mr-1 flex-shrink-0" />
            <span className="truncate">
              {info.row.original.company || "N/A"}
            </span>
          </div>
        </div>
      ),
    }),
    columnHelper.accessor("location", {
      header: "Location",
      cell: (info) => (
        <div className="text-sm text-gray-900 flex items-center">
          <MapPin className="w-3 h-3 mr-1 text-gray-400 flex-shrink-0" />
          <span className="truncate">{info.getValue() || "Remote"}</span>
        </div>
      ),
    }),
    columnHelper.accessor("job_type", {
      header: "Type",
      cell: (info) => {
        const type = info.getValue();
        if (!type) return <span className="text-gray-400">N/A</span>;

        const typeColors = {
          "full-time": "bg-green-100 text-green-800",
          "part-time": "bg-blue-100 text-blue-800",
          contract: "bg-purple-100 text-purple-800",
          freelance: "bg-orange-100 text-orange-800",
          internship: "bg-pink-100 text-pink-800",
        };

        const colorClass =
          typeColors[type.toLowerCase()] || "bg-gray-100 text-gray-800";

        return (
          <span
            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${colorClass}`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </span>
        );
      },
    }),
    columnHelper.accessor("category", {
      header: "Category",
      cell: (info) => {
        const category = info.getValue();
        return category ? (
          <span className="text-sm text-gray-900 capitalize">{category}</span>
        ) : (
          <span className="text-gray-400">N/A</span>
        );
      },
    }),
    columnHelper.accessor("posted_date", {
      header: "Posted",
      cell: (info) => {
        const date = info.getValue();
        return date ? (
          <div className="text-sm text-gray-900 flex items-center">
            <Calendar className="w-3 h-3 mr-1 text-gray-400 flex-shrink-0" />
            {new Date(date).toLocaleDateString()}
          </div>
        ) : (
          <span className="text-gray-400">N/A</span>
        );
      },
    }),
    columnHelper.accessor("url", {
      header: "Actions",
      cell: (info) => {
        const url = info.getValue();
        return url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-500"
          >
            <ExternalLink className="w-3 h-3 mr-1" />
            View
          </a>
        ) : (
          <span className="text-gray-400">N/A</span>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: jobsData?.jobs || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const handleApplyFilters = () => {
    setAppliedFilters(filters);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      search: "",
      category: "",
      jobType: "",
      company: "",
    });
    setAppliedFilters({
      search: "",
      category: "",
      jobType: "",
      company: "",
    });
    setCurrentPage(1);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-lg text-gray-600">Loading jobs...</span>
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
            Error Loading Jobs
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
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <Briefcase className="w-8 h-8 mr-3 text-blue-600" />
            Job Listings
          </h1>
          <p className="mt-2 text-gray-600">
            Browse and search through imported job opportunities
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter Jobs
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Job title or description..."
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, search: e.target.value }))
                  }
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, category: e.target.value }))
                }
                className="border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
              >
                <option value="">All Categories</option>
                <option value="smm">Social Media Marketing</option>
                <option value="design-multimedia">Design & Multimedia</option>
                <option value="data-science">Data Science</option>
                <option value="copywriting">Copywriting</option>
                <option value="business">Business</option>
                <option value="management">Management</option>
                <option value="seller">Sales</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job Type
              </label>
              <select
                value={filters.jobType}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, jobType: e.target.value }))
                }
                className="border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
              >
                <option value="">All Types</option>
                <option value="full-time">Full Time</option>
                <option value="part-time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="freelance">Freelance</option>
                <option value="internship">Internship</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company
              </label>
              <input
                type="text"
                placeholder="Company name..."
                value={filters.company}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, company: e.target.value }))
                }
                className="border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
              />
            </div>
          </div>

          <div className="flex space-x-3 mt-6">
            <button
              onClick={handleApplyFilters}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Apply Filters
            </button>
            <button
              onClick={handleClearFilters}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Jobs Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">
                Job Listings ({jobsData?.pagination?.totalCount || 0})
              </h3>
            </div>
          </div>

          {jobsData?.jobs && jobsData.jobs.length > 0 ? (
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
                        <td key={cell.id} className="px-6 py-4">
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
              <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No jobs found
              </h3>
              <p className="text-gray-600">
                {Object.values(appliedFilters).some(Boolean)
                  ? "Try adjusting your filters to see more results"
                  : "No jobs have been imported yet"}
              </p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {jobsData?.pagination && jobsData.pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing page {jobsData.pagination.currentPage} of{" "}
              {jobsData.pagination.totalPages}({jobsData.pagination.totalCount}{" "}
              total jobs)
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
                    Math.min(prev + 1, jobsData.pagination.totalPages),
                  )
                }
                disabled={currentPage === jobsData.pagination.totalPages}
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
