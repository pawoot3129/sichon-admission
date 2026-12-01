"use client";

import React, { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/firebase";
import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import {
  User,
  Phone,
  School,
  Camera,
  CheckCircle2,
  FileText,
  AlertCircle,
  Loader2,
  Printer,
  Search,
  ShieldCheck,
} from "lucide-react";

const MAX_ENROLLMENT_DATE = "2027-06-10"; // 10 มิถุนายน 2570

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

const getTodayInputDate = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export default function AdmissionFormPage() {
  const [loading, setLoading] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");

  const [formData, setFormData] = useState({
    academicYear: "2570",
    level: "ปวช. 1",
    major: "สาขาวิชาการบัญชี",
    enrollmentDate: "",
    prefix: "นาย",
    firstName: "",
    lastName: "",
    idCard: "",
    birthDate: "",
    phone: "",
    lineId: "",
    address: "",
    prevSchool: "",
    prevProvince: "นครศรีธรรมราช",
    gpax: "",
    parentName: "",
    parentRelation: "บิดา/มารดา",
    parentPhone: "",
    photoBase64: "",
  });

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 300;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.75);
        setPhotoPreview(compressedBase64);
        setFormData((prev) => ({ ...prev, photoBase64: compressedBase64 }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (formData.idCard.length !== 13 || isNaN(formData.idCard)) {
      setErrorMsg("กรุณากรอกเลขประจำตัวประชาชน 13 หลักให้ถูกต้อง");
      return;
    }

    if (formData.enrollmentDate && formData.enrollmentDate > MAX_ENROLLMENT_DATE) {
      setErrorMsg("กรุณาเลือกวันนัดมอบตัวไม่เกินวันที่ 10 มิถุนายน 2570");
      return;
    }

    setLoading(true);
    try {
      const counterRef = doc(db, "counters", `admission_${formData.academicYear}`);
      const newApplicantRef = doc(collection(db, "applicants"));

      const savedPayload = await runTransaction(db, async (transaction) => {
        const counterSnap = await transaction.get(counterRef);
        const currentCount = counterSnap.exists()
          ? counterSnap.data().lastNumber || 0
          : 0;
        const nextNumber = currentCount + 1;

        const paddedNumber = String(nextNumber).padStart(4, "0");
        const applicationNo = `STC-${formData.academicYear}-${paddedNumber}`;

        const payload = {
          ...formData,
          applicationNo,
          sequenceNumber: nextNumber,
          status: "รอตรวจสอบเอกสาร",
          isViewed: false,
          createdAt: serverTimestamp(),
        };

        transaction.set(
          counterRef,
          { lastNumber: nextNumber, updatedAt: serverTimestamp() },
          { merge: true }
        );
        transaction.set(newApplicantRef, payload);

        return { id: newApplicantRef.id, ...payload };
      });

      setSubmittedData(savedPayload);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Error submitting admission:", err);
      setErrorMsg(
        "เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือสิทธิ์การเขียนข้อมูลใน Firebase"
      );
    } finally {
      setLoading(false);
    }
  };

  if (submittedData) {
    const formattedEnrollment = formatThaiDate(submittedData.enrollmentDate);

    return (
      <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg p-6 md:p-10 border border-slate-200 print:shadow-none print:border-none">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6 flex items-center gap-3 print:hidden">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
            <div>
              <h2 className="font-bold text-emerald-900 text-lg">
                ส่งใบสมัครเรียนออนไลน์เรียบร้อยแล้ว!
              </h2>
              <p className="text-sm text-emerald-700">
                กรุณาบันทึกหน้าจอ หรือกดปุ่ม &quot;พิมพ์ใบสมัคร&quot; พร้อมเตรียมหลักฐานมาติดต่อครูเวรในวันนัดมอบตัว
              </p>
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
                  ใบสมัครเข้าศึกษาต่อ ประจำปีการศึกษา {submittedData.academicYear}
                </h1>
                <p className="text-sm md:text-base font-semibold text-blue-800">
                  วิทยาลัยเทคโนโลยีพณิชยการสิชล อำเภอสิชล จังหวัดนครศรีธรรมราช
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  เลขที่ใบสมัคร:{" "}
                  <span className="font-mono font-bold text-slate-900">
                    {submittedData.applicationNo}
                  </span>
                </p>
              </div>
            </div>

            {submittedData.photoBase64 ? (
              <img
                src={submittedData.photoBase64}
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
                <strong className="text-blue-900">{submittedData.level}</strong>
              </div>
              <div>
                <span className="text-slate-500">สาขาวิชา:</span>{" "}
                <strong className="text-blue-900">{submittedData.major}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">ชื่อ - นามสกุล:</span>{" "}
                <strong>
                  {submittedData.prefix}
                  {submittedData.firstName} {submittedData.lastName}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">เลขประจำตัวประชาชน:</span>{" "}
                <strong className="font-mono">{submittedData.idCard}</strong>
              </div>
              <div>
                <span className="text-slate-500">วัน/เดือน/ปีเกิด:</span>{" "}
                <strong>{submittedData.birthDate || "-"}</strong>
              </div>
              <div>
                <span className="text-slate-500">เบอร์โทรศัพท์ผู้สมัคร:</span>{" "}
                <strong>{submittedData.phone}</strong>
              </div>
              <div>
                <span className="text-slate-500">ID Line:</span>{" "}
                <strong>{submittedData.lineId || "-"}</strong>
              </div>
            </div>

            <div>
              <span className="text-slate-500">ที่อยู่ปัจจุบัน:</span>{" "}
              <strong>{submittedData.address}</strong>
            </div>

            <hr className="border-slate-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">จบจากสถานศึกษา:</span>{" "}
                <strong>{submittedData.prevSchool}</strong>
              </div>
              <div>
                <span className="text-slate-500">จังหวัด:</span>{" "}
                <strong>{submittedData.prevProvince}</strong>
              </div>
              <div>
                <span className="text-slate-500">เกรดเฉลี่ยสะสม (GPAX):</span>{" "}
                <strong>{submittedData.gpax || "-"}</strong>
              </div>
            </div>

            <hr className="border-slate-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500">ชื่อผู้ปกครอง:</span>{" "}
                <strong>
                  {submittedData.parentName} ({submittedData.parentRelation})
                </strong>
              </div>
              <div>
                <span className="text-slate-500">เบอร์โทรผู้ปกครอง:</span>{" "}
                <strong>{submittedData.parentPhone}</strong>
              </div>
            </div>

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
                  ({submittedData.prefix}
                  {submittedData.firstName} {submittedData.lastName})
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

          <div className="mt-8 flex flex-wrap gap-3 justify-center print:hidden">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-6 py-3 rounded-xl shadow transition"
            >
              <Printer className="w-5 h-5" />
              พิมพ์ใบสมัคร (A4)
            </button>
            <button
              onClick={() => {
                setSubmittedData(null);
                setPhotoPreview("");
              }}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold px-6 py-3 rounded-xl transition"
            >
              สมัครรายการใหม่
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-end gap-2 mb-4">
          <Link
            href="/status"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 text-sm font-semibold px-4 py-2 rounded-xl shadow-sm transition"
          >
            <Search className="w-4 h-4" />
            ตรวจสอบสถานะการสมัคร
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-sm transition"
          >
            <ShieldCheck className="w-4 h-4" />
            สำหรับเจ้าหน้าที่
          </Link>
        </div>

        <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white rounded-t-2xl p-6 md:p-8 shadow-md">
          <div className="flex items-center gap-4">
            <img
              src="/logo-sichon.png"
              alt="โลโก้วิทยาลัยเทคโนโลยีพณิชยการสิชล"
              className="w-16 h-16 md:w-20 md:h-20 object-contain bg-transparent shrink-0"
            />
            <div>
              <h1 className="text-xl md:text-2xl font-bold leading-snug">
                ระบบรับสมัครนักเรียน นักศึกษาใหม่ ออนไลน์
              </h1>
              <p className="text-blue-100 text-sm md:text-base mt-0.5">
                วิทยาลัยเทคโนโลยีพณิชยการสิชล • ประจำปีการศึกษา {formData.academicYear}
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-b-2xl shadow-lg p-6 md:p-8 space-y-8 border border-slate-200"
        >
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-700" />
              1. ระดับชั้น สาขาวิชา และวันนัดมอบตัว
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ระดับชั้น <span className="text-red-500">*</span>
                </label>
                <select
                  name="level"
                  value={formData.level}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="ปวช. 1">ระดับ ปวช. 1 (จบ ม.3 หรือเทียบเท่า)</option>
                  <option value="ปวส. 1">ระดับ ปวส. 1 (จบ ปวช. หรือ ม.6)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  สาขาวิชา <span className="text-red-500">*</span>
                </label>
                <select
                  name="major"
                  value={formData.major}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="สาขาวิชาการบัญชี">สาขาวิชาการบัญชี</option>
                  <option value="สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล (คอมพิวเตอร์)">
                    สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล (คอมพิวเตอร์)
                  </option>
                  <option value="สาขาวิชาการโรงแรม">สาขาวิชาการโรงแรม</option>
                  <option value="สาขาวิชาช่างยนต์">สาขาวิชาช่างยนต์</option>
                </select>
              </div>

              <div className="md:col-span-2 bg-blue-50/60 border border-blue-200 rounded-xl p-4">
                <label className="block text-sm font-semibold text-blue-950 mb-1">
                  วันที่สะดวกเข้ามามอบตัวที่วิทยาลัย <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="enrollmentDate"
                  required
                  min={getTodayInputDate()}
                  max={MAX_ENROLLMENT_DATE}
                  value={formData.enrollmentDate}
                  onChange={handleChange}
                  className="w-full md:w-1/2 rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
                <p className="text-xs text-blue-800 mt-1.5">
                  * วิทยาลัยเปิดรับมอบตัวทุกวัน (มีครูเวรให้บริการ) เลือกได้ไม่เกินวันที่ 10 มิถุนายน 2570
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-700" />
              2. ข้อมูลส่วนตัวผู้สมัคร
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  คำนำหน้า <span className="text-red-500">*</span>
                </label>
                <select
                  name="prefix"
                  value={formData.prefix}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="นาย">นาย</option>
                  <option value="นางสาว">นางสาว</option>
                  <option value="เด็กชาย">เด็กชาย</option>
                  <option value="เด็กหญิง">เด็กหญิง</option>
                </select>
              </div>

              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ชื่อจริง <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    required
                    placeholder="ไม่ต้องใส่คำนำหน้า"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    นามสกุล <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    required
                    placeholder="กรอกนามสกุล"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  เลขประจำตัวประชาชน (13 หลัก) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="idCard"
                  required
                  maxLength={13}
                  placeholder="กรอกตัวเลข 13 หลักติดกัน"
                  value={formData.idCard}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  วัน/เดือน/ปีเกิด
                </label>
                <input
                  type="date"
                  name="birthDate"
                  value={formData.birthDate}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  เบอร์โทรศัพท์ผู้สมัคร <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  placeholder="เช่น 0812345678"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ID Line (ถ้ามี)
                </label>
                <input
                  type="text"
                  name="lineId"
                  placeholder="ระบุไอดีไลน์เพื่อติดต่อแจ้งข่าวสาร"
                  value={formData.lineId}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                ที่อยู่ปัจจุบัน (ที่สามารถติดต่อได้) <span className="text-red-500">*</span>
              </label>
              <textarea
                name="address"
                required
                rows={2}
                placeholder="บ้านเลขที่ หมู่ที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์"
                value={formData.address}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
              <div className="w-24 h-28 bg-white border border-slate-300 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-8 h-8 text-slate-400" />
                )}
              </div>
              <div className="flex-1 text-center sm:text-left">
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  รูปถ่ายหน้าตรง (สำหรับติดใบสมัครและทำบัตรนักศึกษา)
                </label>
                <p className="text-xs text-slate-500 mb-2">
                  รองรับไฟล์รูปภาพจากมือถือหรือคอมพิวเตอร์ ระบบจะย่อขนาดให้อัตโนมัติ
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
              <School className="w-5 h-5 text-blue-700" />
              3. ข้อมูลการศึกษาเดิม
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ชื่อโรงเรียน / สถานศึกษาเดิม <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="prevSchool"
                  required
                  placeholder="เช่น โรงเรียนสิชลคุณาธารวิทยา"
                  value={formData.prevSchool}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  เกรดเฉลี่ยสะสม (GPAX)
                </label>
                <input
                  type="text"
                  name="gpax"
                  placeholder="เช่น 3.25"
                  value={formData.gpax}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
              <Phone className="w-5 h-5 text-blue-700" />
              4. ข้อมูลผู้ปกครอง
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ชื่อ - นามสกุล ผู้ปกครอง <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="parentName"
                  required
                  placeholder="ระบุชื่อผู้ปกครอง"
                  value={formData.parentName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ความเกี่ยวข้อง
                </label>
                <input
                  type="text"
                  name="parentRelation"
                  placeholder="เช่น บิดา / มารดา / ป้า"
                  value={formData.parentRelation}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  เบอร์โทรศัพท์ผู้ปกครอง <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="parentPhone"
                  required
                  placeholder="เช่น 0891234567"
                  value={formData.parentPhone}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </section>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-bold text-lg py-3.5 rounded-xl shadow-md transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  กำลังบันทึกข้อมูลใบสมัคร...
                </>
              ) : (
                "ยืนยันการส่งใบสมัครเรียน"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}