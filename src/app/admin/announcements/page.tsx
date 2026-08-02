"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import {
  getAnnouncementsList,
  addAnnouncementItem,
  deleteAnnouncementItem,
  Announcement
} from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import Modal from "../../../components/Modal";
import { Plus, Search, Trash2, Megaphone, Calendar, RefreshCw } from "lucide-react";

export default function AdminAnnouncements() {
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Form Fields
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const list = await getAnnouncementsList();
      setAnnouncements(list);
    } catch (e: any) {
      console.error(e);
      showToast("Failed to fetch announcements.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast("Title and Description are required.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await addAnnouncementItem(title.trim(), content.trim());
      showToast("Announcement published successfully.", "success");
      setIsAddOpen(false);
      setTitle("");
      setContent("");
      fetchAnnouncements();
    } catch (e: any) {
      showToast(e.message || "Failed to publish announcement.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm("Are you sure you want to delete this announcement update?")) return;
    try {
      await deleteAnnouncementItem(id);
      showToast("Announcement deleted.", "success");
      fetchAnnouncements();
    } catch (e: any) {
      showToast("Failed to delete announcement.", "error");
    }
  };

  const filtered = announcements.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Announcements Feed
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Publish schedules, bookings confirmations, payment deadlines, and general updates.
            </p>
          </div>
          <div>
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Post Announcement
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search announcements by title or content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
            />
          </div>
          <button
            onClick={fetchAnnouncements}
            className="p-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            title="Refresh feed"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-sm">Loading announcement updates...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.length > 0 ? (
              filtered.map((ann) => (
                <div
                  key={ann.id}
                  className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/85 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                      <Megaphone className="w-4 h-4 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Announcement Update</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white line-clamp-1">
                      {ann.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                      {ann.content}
                    </p>
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-slate-50 dark:border-slate-800/80 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {ann.createdAt && typeof ann.createdAt === "object" && ann.createdAt.seconds
                        ? new Date(ann.createdAt.seconds * 1000).toLocaleDateString()
                        : ann.createdAt && typeof ann.createdAt === "string"
                        ? new Date(ann.createdAt).toLocaleDateString()
                        : "Just now"}
                    </span>
                    <button
                      onClick={() => handleDeleteAnnouncement(ann.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="Delete Update"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-16 text-center text-slate-400 font-medium">
                No announcement postings matching search criteria.
              </div>
            )}
          </div>
        )}

        {/* Modal: Add Announcement */}
        <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Publish Announcement Update">
          <form onSubmit={handlePostAnnouncement} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Flight schedules booked"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Description / Body *</label>
              <textarea
                required
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter complete description or itinerary details..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all dark:text-white"
              />
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Publishing Update..." : "Publish Update"}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </AdminGuard>
  );
}
