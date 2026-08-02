"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import {
  getStudentsList,
  addStudentProfile,
  updateStudentProfile,
  deleteStudentProfile,
  Student
} from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import Modal from "../../../components/Modal";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Download,
  Upload,
  UserPlus,
  FileSpreadsheet,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import * as XLSX from "xlsx";

export default function AdminStudents() {
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Form Fields
  const [rollNumber, setRollNumber] = useState("");
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("Computer Science");
  const [phone, setPhone] = useState("");
  const [totalFee, setTotalFee] = useState(7500);
  const [paidAmount, setPaidAmount] = useState(0);
  const [pendingAmount, setPendingAmount] = useState(0);

  // Import State
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const list = await getStudentsList();
      setStudents(list);
    } catch (e: any) {
      console.error(e);
      showToast("Failed to fetch students list.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollNumber.trim() || !name.trim()) {
      showToast("Roll Number and Name are required.", "error");
      return;
    }

    // Check duplicate roll number
    if (students.some((s) => s.rollNumber.toLowerCase() === rollNumber.trim().toLowerCase())) {
      showToast("A student with this Roll Number already exists.", "error");
      return;
    }

    try {
      await addStudentProfile(
        rollNumber.trim().toUpperCase(),
        name.trim(),
        department.trim(),
        phone.trim(),
        Number(totalFee)
      );
      showToast("Student profile created successfully.", "success");
      setIsAddOpen(false);
      resetForm();
      fetchStudents();
    } catch (e: any) {
      showToast(e.message || "Failed to create student.", "error");
    }
  };

  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    if (!name.trim()) {
      showToast("Name is required.", "error");
      return;
    }

    try {
      await updateStudentProfile(
        selectedStudent.id,
        rollNumber.trim().toUpperCase(),
        name.trim(),
        department.trim(),
        phone.trim(),
        Number(totalFee),
        Number(paidAmount),
        Number(pendingAmount)
      );

      showToast("Student profile updated.", "success");
      setIsEditOpen(false);
      setSelectedStudent(null);
      resetForm();
      fetchStudents();
    } catch (e: any) {
      showToast("Failed to update student profile.", "error");
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!confirm("Are you sure you want to delete this student? All payment history will be permanently wiped.")) return;
    try {
      await deleteStudentProfile(id);
      showToast("Student profile deleted.", "success");
      fetchStudents();
    } catch (e: any) {
      showToast("Failed to delete student.", "error");
    }
  };

  const resetForm = () => {
    setRollNumber("");
    setName("");
    setDepartment("Computer Science");
    setPhone("");
    setTotalFee(7500);
    setPaidAmount(0);
    setPendingAmount(7500);
  };

  const openEditModal = (student: Student) => {
    setSelectedStudent(student);
    setRollNumber(student.rollNumber);
    setName(student.name);
    setDepartment(student.department);
    setPhone(student.phone);
    setTotalFee(student.totalFee);
    setPaidAmount(student.paidAmount);
    setPendingAmount(student.pendingAmount);
    setIsEditOpen(true);
  };

  // EXPORT EXCEL
  const handleExport = () => {
    if (students.length === 0) {
      showToast("No data to export.", "info");
      return;
    }

    const exportData = students.map((s) => ({
      "Roll Number": s.rollNumber,
      Name: s.name,
      Department: s.department,
      Phone: s.phone,
      "Total Fee (₹)": s.totalFee,
      "Paid Amount (₹)": s.paidAmount,
      "Pending Amount (₹)": s.pendingAmount,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");

    XLSX.writeFile(workbook, "Goa_IV_Students_List.xlsx");
    showToast("Students database exported to Excel.", "success");
  };

  // IMPORT EXCEL
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const formatted = rawData.map((row: any) => {
          const rNumber = row["Roll Number"] || row["rollNumber"] || row["Roll No"] || "";
          const sName = row["Name"] || row["name"] || row["Student Name"] || "";
          const sDept = row["Department"] || row["department"] || row["Dept"] || "Computer Science";
          const sPhone = row["Phone"] || row["phone"] || row["Mobile"] || row["Phone Number"] || "";
          const sFee = Number(row["Total Fee"] || row["totalFee"] || row["Fee"] || 7500);

          return {
            rollNumber: String(rNumber).trim().toUpperCase(),
            name: String(sName).trim(),
            department: String(sDept).trim(),
            phone: String(sPhone).trim(),
            totalFee: sFee,
          };
        }).filter((row) => row.rollNumber && row.name);

        setImportPreview(formatted);
      } catch (err) {
        showToast("Error reading spreadsheet. Make sure format is correct.", "error");
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleImportSubmit = async () => {
    if (importPreview.length === 0) {
      showToast("No valid rows to import.", "error");
      return;
    }

    setImporting(true);
    let successCount = 0;
    try {
      for (const row of importPreview) {
        // Skip duplicate roll numbers in local state to prevent runtime crash
        if (students.some(s => s.rollNumber === row.rollNumber)) {
          continue;
        }
        await addStudentProfile(row.rollNumber, row.name, row.department, row.phone, row.totalFee);
        successCount++;
      }

      showToast(`Imported ${successCount} students successfully.`, "success");
      setIsImportOpen(false);
      setImportPreview([]);
      fetchStudents();
    } catch (e: any) {
      console.error(e);
      showToast("Bulk import encountered an issue.", "error");
    } finally {
      setImporting(false);
    }
  };

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Student Records
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Add, edit, delete, or import student configurations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setIsImportOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Import Excel
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Add Student
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search roll number or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-sm">Fetching student roster...</p>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/85 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800/60 uppercase tracking-wider text-xs">
                    <th className="px-6 py-4">Roll</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Department</th>

                    <th className="px-6 py-4 text-right">Total Fee</th>
                    <th className="px-6 py-4 text-right">Paid</th>
                    <th className="px-6 py-4 text-right">Pending</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-700 dark:text-slate-200">
                  {filtered.length > 0 ? (
                    filtered.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="px-6 py-4 font-bold text-slate-950 dark:text-white">{s.rollNumber}</td>
                        <td className="px-6 py-4 font-semibold">{s.name}</td>
                        <td className="px-6 py-4 font-medium text-slate-500">{s.department || "—"}</td>

                        <td className="px-6 py-4 text-right font-bold">₹{s.totalFee.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-extrabold text-emerald-600 dark:text-emerald-400">
                          ₹{s.paidAmount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-slate-900 dark:text-white">
                          ₹{s.pendingAmount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openEditModal(s)}
                              className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Edit Profile"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(s.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Delete Profile"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-slate-400 font-medium">
                        No students found matching your query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal: Add Student */}
        <Modal isOpen={isAddOpen} onClose={() => { setIsAddOpen(false); resetForm(); }} title="Register Student Profile">
          <form onSubmit={handleAddStudent} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Roll Number *</label>
              <input
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 35"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Student Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. JOYAL JESTIN"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Computer Science"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Total Fee (₹)</label>
              <input
                type="number"
                value={totalFee}
                onChange={(e) => setTotalFee(Number(e.target.value))}
                placeholder="7500"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-500/10 cursor-pointer"
              >
                Create Student
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal: Edit Student */}
        <Modal isOpen={isEditOpen} onClose={() => { setIsEditOpen(false); resetForm(); }} title="Modify Student Profile">
          <form onSubmit={handleEditStudent} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Roll Number (Read-only)</label>
              <input
                type="text"
                disabled
                value={rollNumber}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 text-slate-400 outline-none text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Student Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Total Fee (₹)</label>
              <input
                type="number"
                value={totalFee}
                onChange={(e) => {
                  const fee = Number(e.target.value);
                  setTotalFee(fee);
                  setPendingAmount(fee - paidAmount);
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Total Paid (₹)</label>
                <input
                  type="number"
                  value={paidAmount}
                  onChange={(e) => {
                    const paid = Number(e.target.value);
                    setPaidAmount(paid);
                    setPendingAmount(totalFee - paid);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Pending (₹)</label>
                <input
                  type="number"
                  value={pendingAmount}
                  onChange={(e) => {
                    const pending = Number(e.target.value);
                    setPendingAmount(pending);
                    setPaidAmount(totalFee - pending);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
                />
              </div>
            </div>
            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-500/10 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal: Import Excel */}
        <Modal isOpen={isImportOpen} onClose={() => { setIsImportOpen(false); setImportPreview([]); }} title="Excel Batch Student Import">
          <div className="space-y-4 pt-2">
            <div className="flex items-start gap-2.5 p-3.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-xs leading-relaxed font-semibold">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                Import spreadsheets with headers: <strong>Roll Number</strong>, <strong>Name</strong>, <strong>Department</strong>, <strong>Phone</strong>, <strong>Total Fee</strong>. Duplicate Roll Numbers will be skipped.
              </div>
            </div>

            <div className="border-2 border-dashed border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 text-center cursor-pointer hover:border-blue-500 transition-colors relative">
              <input
                type="file"
                accept=".xlsx, .xls"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-400 mb-2" />
              <p className="text-xs text-slate-500 font-bold">Click to upload or drag spreadsheet file</p>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">Supports .xlsx and .xls formats</p>
            </div>

            {importPreview.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-400">IMPORT PREVIEW ({importPreview.length} rows)</span>
                </div>
                <div className="max-h-48 overflow-y-auto border border-slate-100 dark:border-slate-800/60 rounded-xl text-xs divide-y divide-slate-50 dark:divide-slate-800/50 bg-slate-50/20 dark:bg-slate-950/20">
                  {importPreview.map((row, idx) => (
                    <div key={idx} className="p-3 flex justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">Roll {row.rollNumber} - {row.name}</span>
                      <span className="text-slate-400">{row.department} (₹{row.totalFee.toLocaleString()})</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleImportSubmit}
                  disabled={importing}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {importing ? "Importing Roster..." : "Commit Batch Roster"}
                </button>
              </div>
            )}
          </div>
        </Modal>
      </div>
    </AdminGuard>
  );
}
