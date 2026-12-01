"use client";

import React, { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import {
  Search,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileWarning,
  Printer,
  Loader2,
  AlertCircle,
} from "lucide-react";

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

export default function CheckStatusPage() {
  const [idCard, setIdCard] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [applicant, setApplicant] = useState(null);
  const [printMode, setPrintMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSearched(false);
    setApplicant(null);

    const cleanId = idCard.trim();
    if (cleanId.length !== 13 || isNaN(cleanId)) {
      setErrorMsg("กรุณากรอกเลขประจำตัวประชาชน 13 หลักให้ถูกต้อง");
      return;
    }

    setLoading(true);
    try {
      const q = query(collection(db, "applicants"), where("idCard", "==", cleanId));
      const snap = await getDocs(q);
      setSearched(true);
      if (!snap.empty) {
        const docSnap = snap.docs[0];
        setApplicant({ id: docSnap.id, ...docSnap.data() });
      }
    } catch (err) {
      console.error("Error searching status:", err);
      setErrorMsg("เกิดข้อผิดพลาดในการค้นหาข้อมูล กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  const renderStatusBadge = (status) => {
    if (status === "ผ่านการคัดเลือก" || status === "เอกสารครบถ้วน") {
      return (
        <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 font-semibold px-3.5 py-1.5 rounded-full text-sm">
          <CheckCircle2 className="w-4 h-4" />
          {status}
        </span>
      );
    }
    if (status === "แก้ไขเอกสาร") {
      return (
        <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 font-semibold px-3.5 py-1.5 rounded-full text-sm">
          <FileWarning className="w-4 h-4" />
          {status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-800 font-semibold px-3.5 py-1.5 rounded-full text-sm">
        <Clock className="w-4 h-4" />
        {status || "รอตรวจสอบเอกสาร"}
      </span>
    );
  };

  if (applicant && printMode) {
    const formattedEnrollment = formatThaiDate(applicant.enrollmentDate);

    return (
      <div className="min-h-screen bg-white py-8 px-4 print:p-0">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6 flex gap-3 print:hidden">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-5 py-2.5 rounded-xl"
            >
              <Printer className="w-4 h-4" />
              พิมพ์ใบสมัคร (A4)
            </button>
            <button
              onClick={() => setPrintMode(false)}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold px-5 py-2.5 rounded-xl"
            >
              กลับหน้าตรวจสอบสถานะ
            </button>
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
                  ใบสมัครเข้าศึกษาต่อ ประจำปีการศึกษา {applicant.academicYear}
                </h1>
                <p className="text-sm md:text-base font-semibold text-blue-800">
                  วิทยาลัยเทคโนโลยีพณิชยการสิชล อำเภอสิชล จังหวัดนครศรีธรรมราช
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  เลขที่ใบสมัคร:{" "}
                  <span className="font-mono font-bold text-slate-900">
                    {applicant.applicationNo}
                  </span>
                </p>
              </div>
            </div>

            {applicant.photoBase64 ? (
              <img
                src={applicant.photoBase64}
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
                <strong className="text-blue-900">{applicant.level}</strong>
              </div>
              <div>
                <span className="text-slate-500">สาขาวิชา:</span>{" "}
                <strong className="text-blue-900">{applicant.major}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">ชื่อ - นามสกุล:</span>{" "}
                <strong>
                  {applicant.prefix}
                  {applicant.firstName} {applicant.lastName}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">เลขประจำตัวประชาชน:</span>{" "}
                <strong className="font-mono">{applicant.idCard}</strong>
              </div>
              <div>
                <span className="text-slate-500">วัน/เดือน/ปีเกิด:</span>{" "}
                <strong>{applicant.birthDate || "-"}</strong>
              </div>
              <div>
                <span className="text-slate-500">เบอร์โทรศัพท์ผู้สมัคร:</span>{" "}
                <strong>{applicant.phone}</strong>
              </div>
              <div>
                <span className="text-slate-500">ID Line:</span>{" "}
                <strong>{applicant.lineId || "-"}</strong>
              </div>
            </div>

            <div>
              <span className="text-slate-500">ที่อยู่ปัจจุบัน:</span>{" "}
              <strong>{applicant.address}</strong>
            </div>

            <hr className="border-slate-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">จบจากสถานศึกษา:</span>{" "}
                <strong>{applicant.prevSchool}</strong>
              </div>
              <div>
                <span className="text-slate-500">จังหวัด:</span>{" "}
                <strong>{applicant.prevProvince}</strong>
              </div>
              <div>
                <span className="text-slate-500">เกรดเฉลี่ยสะสม (GPAX):</span>{" "}
                <strong>{applicant.gpax || "-"}</strong>
              </div>
            </div>

            <hr className="border-slate-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">ชื่อผู้ปกครอง:</span>{" "}
                <strong>
                  {applicant.parentName} ({applicant.parentRelation})
                </strong>
              </div>
              <div>
                <span className="text-slate-500">เบอร์โทรผู้ปกครอง:</span>{" "}
                <strong>{applicant.parentPhone}</strong>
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
                  ({applicant.prefix}
                  {applicant.firstName} {applicant.lastName})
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

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950"
          >
            <ArrowLeft className="w-4 h-4" />
            กลับไปหน้ากรอกใบสมัคร
          </Link>
        </div>

        <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-t-2xl p-6 shadow-md">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo-sichon.png"
              alt="โลโก้วิทยาลัยเทคโนโลยีพณิชยการสิชล"
              className="w-14 h-14 object-contain bg-transparent shrink-0"
            />
            <div>
              <h1 className="text-lg md:text-2xl font-bold">
                ตรวจสอบสถานะการสมัครเรียน
              </h1>
              <p className="text-blue-100 text-xs md:text-sm">
                วิทยาลัยเทคโนโลยีพณิชยการสิชล
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-b-2xl shadow-lg p-6 md:p-8 border border-slate-200 space-y-6">
          <form onSubmit={handleSearch} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                กรอกเลขประจำตัวประชาชน 13 หลัก
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  maxLength={13}
                  value={idCard}
                  onChange={(e) => setIdCard(e.target.value)}
                  placeholder="เช่น 1809900123456"
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold px-6 py-2.5 rounded-xl shadow transition"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Search className="w-5 h-5" />
                  )}
                  ตรวจสอบ
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2 text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>

          {searched && !applicant && !errorMsg && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center text-slate-600 text-sm">
              ไม่พบข้อมูลใบสมัครสำหรับเลขประจำตัวประชาชนนี้
            </div>
          )}

          {applicant && (
            <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <p className="text-xs text-slate-500">เลขที่ใบสมัคร</p>
                  <p className="font-mono font-bold text-slate-900 text-lg">
                    {applicant.applicationNo}
                  </p>
                </div>
                {renderStatusBadge(applicant.status)}
              </div>

              <div className="flex items-center gap-4">
                {applicant.photoBase64 && (
                  <img
                    src={applicant.photoBase64}
                    alt="รูปถ่ายผู้สมัคร"
                    className="w-16 h-20 object-cover rounded-lg border border-slate-300 shrink-0"
                  />
                )}
                <div className="text-sm space-y-1">
                  <p className="font-bold text-slate-900 text-base">
                    {applicant.prefix}
                    {applicant.firstName} {applicant.lastName}
                  </p>
                  <p className="text-slate-700">
                    <strong>{applicant.level}</strong> • {applicant.major}
                  </p>
                  <p className="text-slate-500">สถานศึกษาเดิม: {applicant.prevSchool}</p>
                  {applicant.enrollmentDate && (
                    <p className="text-blue-800 font-semibold">
                      วันนัดมอบตัว: {formatThaiDate(applicant.enrollmentDate)}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setPrintMode(true)}
                  className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition"
                >
                  <Printer className="w-4 h-4" />
                  เปิดหน้าพิมพ์ใบสมัคร (A4)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}