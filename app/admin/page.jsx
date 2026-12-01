"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import {
  Lock,
  Download,
  RefreshCw,
  Search,
  Trash2,
  ArrowLeft,
  Eye,
  X,
  Loader2,
  LogOut,
  Printer,
  Calendar,
  CheckCircle,
  CircleDot,
} from "lucide-react";

const ADMIN_PASSCODE = "sichon2570";

const formatThaiDate = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const yearNum = parseInt(y, 10);
  const thaiYear = yearNum < 2400 ? yearNum + 543 : yearNum;
  const months = [
    "มกราคม",
    "กุมภาพันธ์",
    "มีนาคม",
    "เมษายน",
    "พฤษภาคม",
    "มิถุนายน",
    "กรกฎาคม",
    "สิงหาคม",
    "กันยายน",
    "ตุลาคม",
    "พฤศจิกายน",
    "ธันวาคม",
  ];
  const monthName = months[parseInt(m, 10) - 1] || m;
  return `${parseInt(d, 10)} ${monthName} ${thaiYear}`;
};

export default function AdminDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterLevel, setFilterLevel] = useState("ALL");
  const [filterMajor, setFilterMajor] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterReadState, setFilterReadState] = useState("ALL");

  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [printApplicant, setPrintApplicant] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const savedAuth = sessionStorage.getItem("sichon_admin_auth");
    if (savedAuth === "true") {
      setIsAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchApplicants();
    }
  }, [isAuthenticated]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (passcodeInput === ADMIN_PASSCODE) {
      setIsAuthenticated(true);
      sessionStorage.setItem("sichon_admin_auth", "true");
      setAuthError("");
    } else {
      setAuthError("รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("sichon_admin_auth");
    setPasscodeInput("");
  };

  const getLocalDateString = (createdAt) => {
    if (!createdAt) return "";
    const dateObj = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    if (isNaN(dateObj.getTime())) return "";
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatThaiDateTime = (createdAt) => {
    if (!createdAt) return "-";
    const dateObj = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    if (isNaN(dateObj.getTime())) return "-";
    return dateObj.toLocaleString("th-TH", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const fetchApplicants = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "applicants"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setApplicants(list);
    } catch (err) {
      console.error("Error fetching applicants:", err);
      alert("ไม่สามารถโหลดข้อมูลได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือโควตา Firebase");
    } finally {
      setLoading(false);
    }
  };

  const markAsViewed = async (item, viewedValue = true) => {
    if (Boolean(item.isViewed) === viewedValue) return;
    try {
      await updateDoc(doc(db, "applicants", item.id), { isViewed: viewedValue });
      setApplicants((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, isViewed: viewedValue } : a))
      );
      if (selectedApplicant && selectedApplicant.id === item.id) {
        setSelectedApplicant((prev) => ({ ...prev, isViewed: viewedValue }));
      }
    } catch (err) {
      console.error("Error updating viewed state:", err);
    }
  };

  const handleOpenDetail = (item) => {
    setSelectedApplicant({ ...item, isViewed: true });
    markAsViewed(item, true);
  };

  const handleOpenPrint = (item) => {
    setPrintApplicant({ ...item, isViewed: true });
    markAsViewed(item, true);
  };

  const handleStatusChange = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      await updateDoc(doc(db, "applicants", id), {
        status: newStatus,
        isViewed: true,
      });
      setApplicants((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: newStatus, isViewed: true } : item
        )
      );
      if (selectedApplicant && selectedApplicant.id === id) {
        setSelectedApplicant((prev) => ({
          ...prev,
          status: newStatus,
          isViewed: true,
        }));
      }
    } catch (err) {
      console.error("Error updating status:", err);
      alert("อัปเดตสถานะไม่สำเร็จ");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleEnrollmentDateChange = async (id, newDate) => {
    setUpdatingId(id);
    try {
      await updateDoc(doc(db, "applicants", id), {
        enrollmentDate: newDate,
        isViewed: true,
      });
      setApplicants((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, enrollmentDate: newDate, isViewed: true }
            : item
        )
      );
      if (selectedApplicant && selectedApplicant.id === id) {
        setSelectedApplicant((prev) => ({
          ...prev,
          enrollmentDate: newDate,
          isViewed: true,
        }));
      }
    } catch (err) {
      console.error("Error updating enrollment date:", err);
      alert("บันทึกวันนัดมอบตัวไม่สำเร็จ");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id, fullName) => {
    const confirmDelete = window.confirm(
      `ยืนยันการลบข้อมูลใบสมัครของ "${fullName}" ใช่หรือไม่? (ลบแล้วไม่สามารถกู้คืนได้)`
    );
    if (!confirmDelete) return;

    try {
      await deleteDoc(doc(db, "applicants", id));
      setApplicants((prev) => prev.filter((item) => item.id !== id));
      if (selectedApplicant && selectedApplicant.id === id) {
        setSelectedApplicant(null);
      }
    } catch (err) {
      console.error("Error deleting applicant:", err);
      alert("ลบข้อมูลไม่สำเร็จ");
    }
  };

  const getTodayString = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const filteredApplicants = applicants.filter((item) => {
    const keyword = searchTerm.toLowerCase().trim();
    const fullName = `${item.prefix || ""}${item.firstName || ""} ${
      item.lastName || ""
    }`.toLowerCase();

    const matchKeyword =
      !keyword ||
      fullName.includes(keyword) ||
      (item.idCard || "").includes(keyword) ||
      (item.applicationNo || "").toLowerCase().includes(keyword) ||
      (item.prevSchool || "").toLowerCase().includes(keyword);

    const itemDate = getLocalDateString(item.createdAt);
    const matchDate = !filterDate || itemDate === filterDate;
    const matchLevel = filterLevel === "ALL" || item.level === filterLevel;
    const matchMajor = filterMajor === "ALL" || item.major === filterMajor;
    const matchStatus = filterStatus === "ALL" || item.status === filterStatus;

    const isViewed = Boolean(item.isViewed);
    const matchReadState =
      filterReadState === "ALL" ||
      (filterReadState === "UNREAD" && !isViewed) ||
      (filterReadState === "READ" && isViewed);

    return (
      matchKeyword &&
      matchDate &&
      matchLevel &&
      matchMajor &&
      matchStatus &&
      matchReadState
    );
  });

  const handleExportCSV = () => {
    if (filteredApplicants.length === 0) {
      alert("ไม่มีข้อมูลสำหรับส่งออก");
      return;
    }

    const headers = [
      "เลขที่ใบสมัคร",
      "วันที่สมัคร",
      "วันนัดมอบตัว",
      "ปีการศึกษา",
      "ระดับชั้น",
      "สาขาวิชา",
      "คำนำหน้า",
      "ชื่อ",
      "นามสกุล",
      "เลขประจำตัวประชาชน",
      "วันเกิด",
      "เบอร์โทรผู้สมัคร",
      "ID Line",
      "ที่อยู่",
      "โรงเรียนเดิม",
      "จังหวัด",
      "เกรดเฉลี่ย",
      "ชื่อผู้ปกครอง",
      "ความเกี่ยวข้อง",
      "เบอร์โทรผู้ปกครอง",
      "สถานะการสมัคร",
      "การตรวจสอบของแอดมิน",
    ];

    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = filteredApplicants.map((item) => [
      escapeCSV(item.applicationNo),
      escapeCSV(formatThaiDateTime(item.createdAt)),
      escapeCSV(formatThaiDate(item.enrollmentDate) || ""),
      escapeCSV(item.academicYear),
      escapeCSV(item.level),
      escapeCSV(item.major),
      escapeCSV(item.prefix),
      escapeCSV(item.firstName),
      escapeCSV(item.lastName),
      escapeCSV(`'${item.idCard}`),
      escapeCSV(item.birthDate),
      escapeCSV(`'${item.phone}`),
      escapeCSV(item.lineId),
      escapeCSV(item.address),
      escapeCSV(item.prevSchool),
      escapeCSV(item.prevProvince),
      escapeCSV(item.gpax),
      escapeCSV(item.parentName),
      escapeCSV(item.parentRelation),
      escapeCSV(`'${item.parentPhone}`),
      escapeCSV(item.status),
      escapeCSV(item.isViewed ? "ดูแล้ว" : "ยังไม่ดู"),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.map(escapeCSV).join(","), ...rows.map((r) => r.join(","))].join(
        "\n"
      );

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const fileDate = filterDate || getTodayString();
    link.href = url;
    link.setAttribute("download", `รายชื่อผู้สมัครเรียน_พณิชยการสิชล_${fileDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (printApplicant) {
    const formattedEnrollment = formatThaiDate(printApplicant.enrollmentDate);

    return (
      <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg p-6 md:p-10 border border-slate-200 print:shadow-none print:border-none">
          <div className="mb-6 flex flex-wrap gap-3 justify-between items-center bg-blue-50 border border-blue-200 p-4 rounded-xl print:hidden">
            <span className="text-sm font-semibold text-blue-900">
              ตัวอย่างก่อนพิมพ์ใบสมัคร ({printApplicant.applicationNo})
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow transition"
              >
                <Printer className="w-4 h-4" />
                สั่งพิมพ์ใบสมัคร (A4)
              </button>
              <button
                onClick={() => setPrintApplicant(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm font-semibold px-5 py-2.5 rounded-xl transition"
              >
                กลับหน้าแอดมิน
              </button>
            </div>
          </div>

          <div className="border-b-2 border-slate-800 pb-4 mb-6 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <img
                src="/logo-sichon.png"
                alt="โลโก้วิทยาลัยเทคโนโลยีพณิชยการสิชล"
                className="w-16 h-16 object-contain bg-transparent shrink-0 mt-0.5"
              />
              <div>
                <h1 className="text-lg md:text-2xl font-bold text-slate-900">
                  ใบสมัครเข้าศึกษาต่อ ประจำปีการศึกษา {printApplicant.academicYear}
                </h1>
                <p className="text-sm md:text-base font-semibold text-blue-800">
                  วิทยาลัยเทคโนโลยีพณิชยการสิชล อำเภอสิชล จังหวัดนครศรีธรรมราช
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  เลขที่ใบสมัคร:{" "}
                  <span className="font-mono font-bold text-slate-900">
                    {printApplicant.applicationNo}
                  </span>
                </p>
              </div>
            </div>

            {printApplicant.photoBase64 ? (
              <img
                src={printApplicant.photoBase64}
                alt="รูปถ่ายผู้สมัคร"
                className="w-24 h-32 object-cover border border-slate-400 rounded shrink-0"
              />
            ) : (
              <div className="w-24 h-32 border border-dashed border-slate-400 flex items-center justify-center text-xs text-slate-500 text-center p-1 shrink-0">
                ติดรูปถ่าย
                <br />
                1 หรือ 1.5 นิ้ว
              </div>
            )}
          </div>

          <div className="space-y-4 text-sm md:text-base text-slate-800">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div>
                <span className="text-slate-500">ระดับชั้นที่สมัคร:</span>{" "}
                <strong className="text-blue-900">{printApplicant.level}</strong>
              </div>
              <div>
                <span className="text-slate-500">สาขาวิชา:</span>{" "}
                <strong className="text-blue-900">{printApplicant.major}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">ชื่อ - นามสกุล:</span>{" "}
                <strong>
                  {printApplicant.prefix}
                  {printApplicant.firstName} {printApplicant.lastName}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">เลขประจำตัวประชาชน:</span>{" "}
                <strong className="font-mono">{printApplicant.idCard}</strong>
              </div>
              <div>
                <span className="text-slate-500">วัน/เดือน/ปีเกิด:</span>{" "}
                <strong>{printApplicant.birthDate || "-"}</strong>
              </div>
              <div>
                <span className="text-slate-500">เบอร์โทรศัพท์ผู้สมัคร:</span>{" "}
                <strong>{printApplicant.phone}</strong>
              </div>
              <div>
                <span className="text-slate-500">ID Line:</span>{" "}
                <strong>{printApplicant.lineId || "-"}</strong>
              </div>
            </div>

            <div>
              <span className="text-slate-500">ที่อยู่ปัจจุบัน:</span>{" "}
              <strong>{printApplicant.address}</strong>
            </div>

            <hr className="border-slate-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">จบจากสถานศึกษา:</span>{" "}
                <strong>{printApplicant.prevSchool}</strong>
              </div>
              <div>
                <span className="text-slate-500">จังหวัด:</span>{" "}
                <strong>{printApplicant.prevProvince}</strong>
              </div>
              <div>
                <span className="text-slate-500">เกรดเฉลี่ยสะสม (GPAX):</span>{" "}
                <strong>{printApplicant.gpax || "-"}</strong>
              </div>
            </div>

            <hr className="border-slate-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">ชื่อผู้ปกครอง:</span>{" "}
                <strong>
                  {printApplicant.parentName} ({printApplicant.parentRelation})
                </strong>
              </div>
              <div>
                <span className="text-slate-500">เบอร์โทรผู้ปกครอง:</span>{" "}
                <strong>{printApplicant.parentPhone}</strong>
              </div>
            </div>

            {/* วันนัดมอบตัวและหลักฐานการสมัครที่ต้องเตรียมมา */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-300 space-y-2 text-sm">
              <p className="font-bold text-slate-900">
                วันนัดมอบตัว:{" "}
                {formattedEnrollment ? (
                  <span className="text-blue-900 underline">{formattedEnrollment}</span>
                ) : (
                  <span className="font-normal">
                    ........................................................................
                  </span>
                )}
              </p>
              <p className="font-semibold text-slate-800 pt-1">
                หลักฐานการสมัครที่ต้องเตรียมมาด้วยในวันมอบตัว
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-800 pl-1">
                <li>วุฒิ ม.3, วุฒิ ม.6/ปวช จำนวน 1 ฉบับ</li>
                <li>สำเนาบัตรประชาชน นักเรียน จำนวน 1 ฉบับ</li>
                <li>สำเนาบัตรประชาชน บิดา จำนวน 1 ฉบับ</li>
                <li>สำเนาบัตรประชาชน มารดา จำนวน 1 ฉบับ</li>
                <li>รูปถ่าย ขนาด 1 นิ้ว จำนวน 2 รูป</li>
              </ol>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 pt-8 text-center text-sm">
              <div>
                <p className="whitespace-nowrap">
                  ลงชื่อ.............................................ผู้สมัคร
                </p>
                <p className="mt-1">
                  ({printApplicant.prefix}
                  {printApplicant.firstName} {printApplicant.lastName})
                </p>
              </div>
              <div>
                <p className="whitespace-nowrap">
                  ลงชื่อ.......................................เจ้าหน้าที่รับสมัคร
                </p>
                <p className="mt-1">(.............................................)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 border border-slate-200 space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/logo-sichon.png"
              alt="โลโก้วิทยาลัยเทคโนโลยีพณิชยการสิชล"
              className="w-20 h-20 object-contain mx-auto"
            />
            <h1 className="text-xl font-bold text-slate-900">
              ระบบหลังบ้านสำหรับแอดมิน
            </h1>
            <p className="text-sm text-slate-500">
              วิทยาลัยเทคโนโลยีพณิชยการสิชล
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                รหัสผ่านเจ้าหน้าที่
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="กรอกรหัสผ่านเพื่อเข้าสู่ระบบ"
                  className="w-full rounded-xl border border-slate-300 pl-11 pr-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              {authError && (
                <p className="text-red-600 text-xs mt-1.5">{authError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-blue-800 hover:bg-blue-900 text-white font-semibold py-2.5 rounded-xl shadow transition"
            >
              เข้าสู่ระบบหลังบ้าน
            </button>
          </form>

          <div className="text-center pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-700"
            >
              <ArrowLeft className="w-4 h-4" />
              กลับหน้าสำหรับสมัครเรียน
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const todayStr = getTodayString();
  const totalCount = applicants.length;
  const todayCount = applicants.filter(
    (a) => getLocalDateString(a.createdAt) === todayStr
  ).length;
  const unreadCount = applicants.filter((a) => !a.isViewed).length;
  const pvcCount = applicants.filter((a) => a.level === "ปวช. 1").length;
  const pvsCount = applicants.filter((a) => a.level === "ปวส. 1").length;

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-2xl p-5 md:p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo-sichon.png"
              alt="โลโก้วิทยาลัยเทคโนโลยีพณิชยการสิชล"
              className="w-14 h-14 object-contain shrink-0"
            />
            <div>
              <h1 className="text-lg md:text-2xl font-bold">
                ระบบหลังบ้าน • จัดการใบสมัครเรียนออนไลน์
              </h1>
              <p className="text-blue-100 text-xs md:text-sm">
                วิทยาลัยเทคโนโลยีพณิชยการสิชล (เรียงใบสมัครล่าสุดไว้บนสุด)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className="bg-white/15 hover:bg-white/25 text-white text-sm font-medium px-4 py-2 rounded-xl transition"
            >
              ไปหน้าสมัครเรียน
            </Link>
            <button
              onClick={fetchApplicants}
              disabled={loading}
              className="inline-flex items-center gap-1.5 bg-white text-blue-900 hover:bg-blue-50 text-sm font-semibold px-4 py-2 rounded-xl shadow transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              รีเฟรชข้อมูล
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-3.5 py-2 rounded-xl transition"
            >
              <LogOut className="w-4 h-4" />
              ออก
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <p className="text-xs font-medium text-slate-500">ผู้สมัครทั้งหมด</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {totalCount} <span className="text-xs font-normal text-slate-500">คน</span>
            </p>
          </div>
          <div
            onClick={() => setFilterDate(todayStr)}
            className="bg-white rounded-2xl p-4 border border-blue-200 shadow-sm cursor-pointer hover:bg-blue-50/50 transition"
            title="คลิกเพื่อดูเฉพาะผู้สมัครวันนี้"
          >
            <p className="text-xs font-medium text-blue-700">สมัครเข้ามาวันนี้</p>
            <p className="text-2xl font-bold text-blue-800 mt-1">
              {todayCount} <span className="text-xs font-normal text-slate-500">คน</span>
            </p>
          </div>
          <div
            onClick={() => setFilterReadState("UNREAD")}
            className="bg-white rounded-2xl p-4 border border-amber-200 shadow-sm cursor-pointer hover:bg-amber-50/50 transition"
            title="คลิกเพื่อดูเฉพาะรายการที่ยังไม่เปิดดู"
          >
            <p className="text-xs font-medium text-amber-700">ใบสมัครใหม่ (ยังไม่ดู)</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {unreadCount} <span className="text-xs font-normal text-slate-500">คน</span>
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <p className="text-xs font-medium text-slate-500">ระดับ ปวช. 1</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {pvcCount} <span className="text-xs font-normal text-slate-500">คน</span>
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <p className="text-xs font-medium text-slate-500">ระดับ ปวส. 1</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {pvsCount} <span className="text-xs font-normal text-slate-500">คน</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row gap-3 justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5">
                <Calendar className="w-4 h-4 text-blue-700" />
                <span className="text-xs font-semibold text-slate-600">วันที่สมัคร:</span>
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="text-sm text-slate-800 bg-transparent focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setFilterDate(todayStr)}
                className={`text-xs font-semibold px-3 py-2 rounded-xl border transition ${
                  filterDate === todayStr
                    ? "bg-blue-700 text-white border-blue-700"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                เฉพาะวันนี้
              </button>
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate("")}
                  className="text-xs font-semibold px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 transition"
                >
                  ดูทุกวัน
                </button>
              )}
            </div>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหาชื่อ, เลขบัตร 13 หลัก, เลขใบสมัคร, โรงเรียน..."
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-2">
              <select
                value={filterReadState}
                onChange={(e) => setFilterReadState(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 bg-white font-medium"
              >
                <option value="ALL">การเปิดดู: ทั้งหมด</option>
                <option value="UNREAD">ยังไม่เปิดดู (ใหม่)</option>
                <option value="READ">เปิดดูแล้ว</option>
              </select>

              <select
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 bg-white"
              >
                <option value="ALL">ทุกระดับชั้น</option>
                <option value="ปวช. 1">ปวช. 1</option>
                <option value="ปวส. 1">ปวส. 1</option>
              </select>

              <select
                value={filterMajor}
                onChange={(e) => setFilterMajor(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 bg-white"
              >
                <option value="ALL">ทุกสาขาวิชา</option>
                <option value="สาขาวิชาการบัญชี">การบัญชี</option>
                <option value="สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล (คอมพิวเตอร์)">
                  เทคโนโลยีธุรกิจดิจิทัล
                </option>
                <option value="สาขาวิชาการโรงแรม">การโรงแรม</option>
                <option value="สาขาวิชาช่างยนต์">ช่างยนต์</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 bg-white"
              >
                <option value="ALL">ทุกสถานะเอกสาร</option>
                <option value="รอตรวจสอบเอกสาร">รอตรวจสอบเอกสาร</option>
                <option value="เอกสารครบถ้วน">เอกสารครบถ้วน</option>
                <option value="แก้ไขเอกสาร">แก้ไขเอกสาร</option>
                <option value="ผ่านการคัดเลือก">ผ่านการคัดเลือก</option>
              </select>
            </div>

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              ส่งออก Excel ({filteredApplicants.length})
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <th className="py-3 px-3 font-semibold">สถานะการดู</th>
                  <th className="py-3 px-3 font-semibold">วัน-เวลาสมัคร</th>
                  <th className="py-3 px-3 font-semibold">รูปถ่าย</th>
                  <th className="py-3 px-3 font-semibold">ชื่อ - นามสกุล / เลขใบสมัคร</th>
                  <th className="py-3 px-3 font-semibold">ระดับ / สาขาวิชา</th>
                  <th className="py-3 px-3 font-semibold">วันนัดมอบตัว</th>
                  <th className="py-3 px-3 font-semibold">สถานะเอกสาร</th>
                  <th className="py-3 px-3 font-semibold text-center">ดู / ปริ้น / ลบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                      กำลังโหลดรายชื่อผู้สมัครล่าสุด...
                    </td>
                  </tr>
                ) : filteredApplicants.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      ไม่พบข้อมูลใบสมัครตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  filteredApplicants.map((item) => {
                    const isViewed = Boolean(item.isViewed);
                    return (
                      <tr
                        key={item.id}
                        className={`transition ${
                          isViewed
                            ? "bg-white hover:bg-slate-50"
                            : "bg-blue-50/70 hover:bg-blue-100/60"
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          {isViewed ? (
                            <button
                              type="button"
                              onClick={() => markAsViewed(item, false)}
                              title="คลิกเพื่อเปลี่ยนกลับเป็นยังไม่ดู"
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-full transition"
                            >
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              ดูแล้ว
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => markAsViewed(item, true)}
                              title="คลิกเพื่อทำเครื่องหมายว่าดูแล้ว"
                              className="inline-flex items-center gap-1 text-xs font-bold text-blue-800 bg-blue-200/80 hover:bg-blue-300 px-2.5 py-1 rounded-full transition"
                            >
                              <CircleDot className="w-3.5 h-3.5 text-blue-700" />
                              ใหม่ (ยังไม่ดู)
                            </button>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {formatThaiDateTime(item.createdAt)}
                        </td>

                        <td className="py-2.5 px-3">
                          {item.photoBase64 ? (
                            <img
                              src={item.photoBase64}
                              alt="รูปผู้สมัคร"
                              className="w-10 h-12 object-cover rounded border border-slate-300"
                            />
                          ) : (
                            <div className="w-10 h-12 bg-slate-100 rounded border border-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                              ไม่มีรูป
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-3">
                          <p
                            className={`text-slate-900 ${
                              isViewed ? "font-medium" : "font-bold"
                            }`}
                          >
                            {item.prefix}
                            {item.firstName} {item.lastName}
                          </p>
                          <p className="text-xs font-mono text-slate-500">
                            {item.applicationNo} • {item.idCard}
                          </p>
                        </td>

                        <td className="py-2.5 px-3">
                          <span className="inline-block bg-blue-100 text-blue-900 text-xs font-semibold px-2 py-0.5 rounded">
                            {item.level}
                          </span>
                          <p className="text-xs text-slate-700 mt-0.5">{item.major}</p>
                        </td>

                        <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                          {item.enrollmentDate ? (
                            <span className="font-semibold text-blue-900">
                              {formatThaiDate(item.enrollmentDate)}
                            </span>
                          ) : (
                            <span className="text-slate-400">ยังไม่กำหนด</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3">
                          <select
                            value={item.status || "รอตรวจสอบเอกสาร"}
                            disabled={updatingId === item.id}
                            onChange={(e) =>
                              handleStatusChange(item.id, e.target.value)
                            }
                            className={`text-xs font-semibold rounded-lg px-2.5 py-1.5 border focus:outline-none ${
                              item.status === "ผ่านการคัดเลือก" ||
                              item.status === "เอกสารครบถ้วน"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : item.status === "แก้ไขเอกสาร"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-white text-slate-700 border-slate-300"
                            }`}
                          >
                            <option value="รอตรวจสอบเอกสาร">รอตรวจสอบเอกสาร</option>
                            <option value="เอกสารครบถ้วน">เอกสารครบถ้วน</option>
                            <option value="แก้ไขเอกสาร">แก้ไขเอกสาร</option>
                            <option value="ผ่านการคัดเลือก">ผ่านการคัดเลือก</option>
                          </select>
                        </td>

                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleOpenDetail(item)}
                              title="ดูรายละเอียดและตั้งวันนัดมอบตัว"
                              className="p-1.5 text-blue-700 hover:bg-blue-100 rounded-lg transition"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleOpenPrint(item)}
                              title="ปริ้นใบสมัคร (A4)"
                              className="p-1.5 text-emerald-700 hover:bg-emerald-100 rounded-lg transition"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleDelete(
                                  item.id,
                                  `${item.prefix}${item.firstName} ${item.lastName}`
                                )
                              }
                              title="ลบรายการ"
                              className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedApplicant && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  รายละเอียดใบสมัคร ({selectedApplicant.applicationNo})
                </h3>
                <p className="text-xs text-slate-500">
                  สมัครเมื่อ: {formatThaiDateTime(selectedApplicant.createdAt)} • สถานะ:{" "}
                  {selectedApplicant.status}
                </p>
              </div>
              <button
                onClick={() => setSelectedApplicant(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-start gap-4">
              {selectedApplicant.photoBase64 && (
                <img
                  src={selectedApplicant.photoBase64}
                  alt="รูปถ่าย"
                  className="w-24 h-32 object-cover rounded-lg border border-slate-300 shrink-0"
                />
              )}
              <div className="text-sm space-y-1.5 text-slate-700">
                <p className="font-bold text-base text-slate-900">
                  {selectedApplicant.prefix}
                  {selectedApplicant.firstName} {selectedApplicant.lastName}
                </p>
                <p>
                  <strong>เลขบัตรประชาชน:</strong>{" "}
                  <span className="font-mono">{selectedApplicant.idCard}</span>
                </p>
                <p>
                  <strong>ระดับชั้น:</strong> {selectedApplicant.level}
                </p>
                <p>
                  <strong>สาขาวิชา:</strong> {selectedApplicant.major}
                </p>
                <p>
                  <strong>วันเกิด:</strong> {selectedApplicant.birthDate || "-"}
                </p>
                <p>
                  <strong>เบอร์โทร:</strong> {selectedApplicant.phone} (Line:{" "}
                  {selectedApplicant.lineId || "-"})
                </p>
              </div>
            </div>

            <div className="text-sm space-y-1.5 text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p>
                <strong>ที่อยู่:</strong> {selectedApplicant.address}
              </p>
              <p>
                <strong>โรงเรียนเดิม:</strong> {selectedApplicant.prevSchool} (
                {selectedApplicant.prevProvince}) • <strong>GPAX:</strong>{" "}
                {selectedApplicant.gpax || "-"}
              </p>
              <p>
                <strong>ผู้ปกครอง:</strong> {selectedApplicant.parentName} (
                {selectedApplicant.parentRelation}) • <strong>โทร:</strong>{" "}
                {selectedApplicant.parentPhone}
              </p>
            </div>

            {/* ช่องกำหนดวันนัดมอบตัว */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-2">
              <label className="block text-sm font-bold text-blue-950">
                กำหนดวันนัดมอบตัว
              </label>
              <input
                type="date"
                value={selectedApplicant.enrollmentDate || ""}
                disabled={updatingId === selectedApplicant.id}
                onChange={(e) =>
                  handleEnrollmentDateChange(selectedApplicant.id, e.target.value)
                }
                className="w-full rounded-xl border border-blue-300 bg-white px-4 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
              {selectedApplicant.enrollmentDate && (
                <p className="text-xs text-blue-800 font-medium">
                  วันที่นัดหมาย: {formatThaiDate(selectedApplicant.enrollmentDate)}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
              <button
                onClick={() => {
                  const itemToPrint = selectedApplicant;
                  setSelectedApplicant(null);
                  handleOpenPrint(itemToPrint);
                }}
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition"
              >
                <Printer className="w-4 h-4" />
                ปริ้นใบสมัคร (A4)
              </button>

              <button
                onClick={() => setSelectedApplicant(null)}
                className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}