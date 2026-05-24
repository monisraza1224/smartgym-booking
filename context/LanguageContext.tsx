"use client";

import React, { createContext, useState, useContext, ReactNode } from "react";

type Language = "en" | "ar";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    "gym.title": "SmartGym",
    "gym.subtitle": "Book your appointment and transform your life",
    "form.title": "Book Appointment",
    "form.full_name": "Full Name *",
    "form.full_name_placeholder": "e.g., Ahmed Mohammed",
    "form.phone": "Phone Number *",
    "form.phone_placeholder": "05xxxxxxxx",
    "form.phone_hint": "Enter a valid Saudi number (e.g., 05xxxxxxxx)",
    "form.email": "Email Address *",
    "form.email_placeholder": "example@domain.com",
    "form.select_time": "Select Time Slot *",
    "form.select_placeholder": "Choose a time",
    "form.submit": "Confirm Booking",
    "form.submitting": "Booking...",
    "availability.this_week": "This Week",
    "availability.next_week": "Next Week",
    "availability.date": "Date",
    "availability.available": "Available slots",
    "availability.no_slots": "No available slots",
    "availability.next_week_button": "📅 Show Next Week Slots",
    "availability.back_button": "← Back to This Week",
    "success.booking": "Booking successful! We will contact you soon.",
    "error.fill_fields": "Please fill in all fields",
    "error.invalid_phone": "Please enter a valid Saudi mobile number",
    "error.slot_booked": "This time slot is already booked. Please choose another time.",
    "error.booking_failed": "Booking failed. Please try again.",
    "admin.title": "Admin Dashboard",
    "admin.subtitle": "Manage Gym Appointments",
    "admin.logout": "Logout",
    "admin.total": "Total Active Bookings",
    "admin.pending": "Pending",
    "admin.visited": "Visited",
    "admin.cancelled": "Cancelled (Hidden)",
    "admin.loading": "Loading...",
    "table.name": "Name",
    "table.phone": "Phone",
    "table.email": "Email",
    "table.time": "Time Slot",
    "table.date": "Booking Date",
    "table.reminder": "Reminder",
    "table.status": "Status",
    "table.actions": "Actions",
    "btn.reminder": "Reminder",
    "btn.visited": "Visited",
    "btn.cancel": "Cancel",
    "btn.delete": "Delete",
    "btn.confirm_delete": "Are you sure you want to cancel booking for",
    "status.pending": "Pending",
    "status.visited": "Visited",
    "status.cancelled": "Cancelled",
    "status.sent": "Sent",
    "status.not_sent": "Not sent",
    "alert.reminder_sent": "Reminder sent to",
    "alert.reminder_failed": "Failed to send",
    "alert.visited_success": "Client attendance recorded",
    "alert.visited_failed": "Failed to update status",
    "alert.deleted_success": "Booking cancelled",
    "alert.deleted_failed": "Failed to cancel",
  },
  ar: {
    "gym.title": "سمارت جيم",
    "gym.subtitle": "احجز موعدك وحول حياتك",
    "form.title": "حجز موعد",
    "form.full_name": "الاسم الكامل *",
    "form.full_name_placeholder": "مثال: أحمد محمد",
    "form.phone": "رقم الجوال *",
    "form.phone_placeholder": "05xxxxxxxx",
    "form.phone_hint": "أدخل رقم سعودي صحيح (مثال: 05xxxxxxxx)",
    "form.email": "البريد الإلكتروني *",
    "form.email_placeholder": "example@domain.com",
    "form.select_time": "اختر الموعد *",
    "form.select_placeholder": "اختر موعداً",
    "form.submit": "تأكيد الحجز",
    "form.submitting": "جاري الحجز...",
    "availability.this_week": "هذا الأسبوع",
    "availability.next_week": "الأسبوع القادم",
    "availability.date": "التاريخ",
    "availability.available": "المواعيد المتاحة",
    "availability.no_slots": "لا توجد مواعيد متاحة",
    "availability.next_week_button": "📅 عرض مواعيد الأسبوع القادم",
    "availability.back_button": "← العودة لهذا الأسبوع",
    "success.booking": "تم الحجز بنجاح! سنتصل بك قريباً",
    "error.fill_fields": "الرجاء ملء جميع الحقول",
    "error.invalid_phone": "الرجاء إدخال رقم جوال سعودي صحيح",
    "error.slot_booked": "هذا الموعد محجوز بالفعل. الرجاء اختيار موعد آخر",
    "error.booking_failed": "فشل الحجز. الرجاء المحاولة مرة أخرى",
    "admin.title": "لوحة التحكم",
    "admin.subtitle": "إدارة مواعيد النادي الرياضي",
    "admin.logout": "تسجيل الخروج",
    "admin.total": "إجمالي الحجوزات النشطة",
    "admin.pending": "قادم",
    "admin.visited": "تم الحضور",
    "admin.cancelled": "ملغي (مخفي)",
    "admin.loading": "جاري التحميل...",
    "table.name": "الاسم",
    "table.phone": "الجوال",
    "table.email": "البريد",
    "table.time": "الموعد",
    "table.date": "تاريخ الحجز",
    "table.reminder": "تذكير",
    "table.status": "الحالة",
    "table.actions": "إجراءات",
    "btn.reminder": "تذكير",
    "btn.visited": "حضور",
    "btn.cancel": "إلغاء",
    "btn.delete": "حذف",
    "btn.confirm_delete": "هل أنت متأكد من إلغاء حجز",
    "status.pending": "قادم",
    "status.visited": "تم الحضور",
    "status.cancelled": "ملغي",
    "status.sent": "تم الإرسال",
    "status.not_sent": "لم يرسل",
    "alert.reminder_sent": "تم إرسال التذكير إلى",
    "alert.reminder_failed": "فشل الإرسال",
    "alert.visited_success": "تم تسجيل حضور العميل",
    "alert.visited_failed": "فشل تحديث الحالة",
    "alert.deleted_success": "تم إلغاء الحجز",
    "alert.deleted_failed": "فشل الإلغاء",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}