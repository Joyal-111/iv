"use client";

import { useEffect, useState } from "react";

import { getAnnouncementsList, Announcement } from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import {
  Megaphone,
  Search,
  RefreshCw,
  Calendar,
} from "lucide-react";

export default function StudentUpdates() {
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const list = await getAnnouncementsList();
      setAnnouncements(list);
    } catch (e: any) {
      console.error(e);
      showToast("Failed to fetch campaign updates.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const filtered = announcements.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-slide-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Announcements Feed
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Latest news, bookings status, schedules and travel instructions.
            </p>
          </div>
          <button
            onClick={fetchAnnouncements}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search updates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-sm">Syncing updates timeline...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.length > 0 ? (
              filtered.map((ann) => (
                <div
                  key={ann.id}
                  className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                        <Megaphone className="w-5 h-5 shrink-0" />
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {ann.title}
                        </h3>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {ann.createdAt && typeof ann.createdAt === "object" && ann.createdAt.seconds
                          ? new Date(ann.createdAt.seconds * 1000).toLocaleDateString()
                          : ann.createdAt && typeof ann.createdAt === "string"
                          ? new Date(ann.createdAt).toLocaleDateString()
                          : "Just now"}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-350 leading-relaxed font-medium">
                      {ann.content}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/80 text-slate-400 font-medium">
                No announcement postings matching search criteria.
              </div>
            )}
          </div>
        )}
      </div>
  );
}
