"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLanguage } from "@/context/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

// Helper: Get current date in Saudi timezone
const getCurrentKsaDate = () => {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
};

// Helper: Format date nicely
const formatDateNicely = (dateStr: string, language: string): string => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const options: Intl.DateTimeFormatOptions = { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric',
    timeZone: 'Asia/Riyadh'
  };
  return date.toLocaleDateString(language === "en" ? "en-US" : "ar-SA", options);
};

// Helper: Get next 2 available dates for a specific day (only 2 weeks ahead)
const getNextTwoAvailableDates = (dayName: string): string[] => {
  const days: Record<string, number> = {
    "Tuesday at 4pm": 2,
    "Saturday at 6pm": 6,
    "Sunday at 6pm": 0
  };
  
  const targetDay = days[dayName];
  if (targetDay === undefined) return [];
  
  const dates: string[] = [];
  const today = new Date();
  
  for (let week = 1; week <= 2; week++) {
    const targetDate = new Date(today);
    const currentDay = targetDate.getDay();
    let daysToAdd = targetDay - currentDay;
    
    if (daysToAdd <= 0) {
      daysToAdd += 7 * week;
    } else {
      daysToAdd += 7 * (week - 1);
    }
    
    targetDate.setDate(today.getDate() + daysToAdd);
    dates.push(targetDate.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }));
  }
  
  return dates;
};

// Helper: Check if a date is in the past
const isDatePassed = (dateStr: string): boolean => {
  const today = getCurrentKsaDate();
  return dateStr < today;
};

export default function Home() {
  const { language, t } = useLanguage();
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    appointment_time: "",
    agreeToTerms: false
  });
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [availableSlots, setAvailableSlots] = useState<Array<{time: string, date: string, display: string, sortDate: string}>>([]);
  
  const timeSlots = ["Tuesday at 4pm", "Saturday at 6pm", "Sunday at 6pm"];

  useEffect(() => {
    checkAvailability();
  }, [language]);

  const checkAvailability = async () => {
    console.log("=== Checking Availability ===");
    
    // Get next 2 available dates for each time slot
    const allPotentialSlots: Array<{time: string, date: string, sortDate: string}> = [];
    
    for (const slot of timeSlots) {
      const dates = getNextTwoAvailableDates(slot);
      for (const date of dates) {
        if (!isDatePassed(date)) {
          allPotentialSlots.push({
            time: slot,
            date: date,
            sortDate: date
          });
        }
      }
    }
    
    // Sort by date (nearest first)
    allPotentialSlots.sort((a, b) => a.sortDate.localeCompare(b.sortDate));
    
    // Check which slots are already booked
    const available: typeof availableSlots = [];
    
    for (const slot of allPotentialSlots) {
      const { data: existingBookings, error } = await supabase
        .from("bookings")
        .select("id, status")
        .eq("appointment_time", slot.time)
        .eq("booking_date", slot.date)
        .not("status", "eq", "cancelled");
      
      if (error) {
        console.error("Error checking availability:", error);
        continue;
      }
      
      if (!existingBookings || existingBookings.length === 0) {
        const niceDate = formatDateNicely(slot.date, language);
        available.push({
          time: slot.time,
          date: slot.date,
          display: `${slot.time} - ${niceDate}`,
          sortDate: slot.sortDate
        });
      }
    }
    
    console.log("Available slots (nearest first):", available.length);
    setAvailableSlots(available);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const target = e.target;
    const name = target.name;
    const value = target.type === 'checkbox' ? (target as HTMLInputElement).checked : target.value;
    setFormData({ ...formData, [name]: value });
  };

  const validateSaudiPhone = (phone: string) => {
    const saPhoneRegex = /^(05|\+9665|9665)\d{8}$/;
    return saPhoneRegex.test(phone.replace(/\s/g, ''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: "", type: "" });

    if (!formData.full_name || !formData.phone || !formData.email || !formData.appointment_time) {
      setMessage({ text: t("error.fill_fields"), type: "error" });
      setLoading(false);
      return;
    }

    if (!formData.agreeToTerms) {
      setMessage({ text: language === "en" ? "Please agree to the terms and conditions" : "يرجى الموافقة على الشروط والأحكام", type: "error" });
      setLoading(false);
      return;
    }

    if (!validateSaudiPhone(formData.phone)) {
      setMessage({ text: t("error.invalid_phone"), type: "error" });
      setLoading(false);
      return;
    }

    const selectedSlot = availableSlots.find(s => s.display === formData.appointment_time);
    if (!selectedSlot) {
      setMessage({ text: "Selected time is no longer available", type: "error" });
      setLoading(false);
      return;
    }

    const bookingDate = selectedSlot.date;

    // Check if client has ANY pending booking
    const { data: existingPendingBookings } = await supabase
      .from("bookings")
      .select("id, appointment_time, booking_date, status")
      .eq("email", formData.email)
      .eq("status", "pending");

    if (existingPendingBookings && existingPendingBookings.length > 0) {
      const existing = existingPendingBookings[0];
      const existingDate = formatDateNicely(existing.booking_date, language);
      setMessage({ 
        text: language === "en" 
          ? `❌ You already have a pending booking on ${existingDate} at ${existing.appointment_time}. You can only have ONE active booking at a time.`
          : `❌ لديك حجز قيد الانتظار في ${existingDate} الساعة ${existing.appointment_time}. يمكنك فقط حجز موعد نشط واحد في كل مرة.`,
        type: "error" 
      });
      setLoading(false);
      return;
    }

    // Check if slot is still available
    const { data: slotBooked } = await supabase
      .from("bookings")
      .select("id")
      .eq("appointment_time", selectedSlot.time)
      .eq("booking_date", bookingDate)
      .not("status", "eq", "cancelled");

    if (slotBooked && slotBooked.length > 0) {
      setMessage({ text: language === "en" ? "Sorry, this time slot was just booked." : "عذراً، هذا الموعد تم حجزه للتو.", type: "error" });
      checkAvailability();
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("bookings").insert([
      {
        full_name: formData.full_name,
        phone: formData.phone,
        email: formData.email,
        appointment_time: selectedSlot.time,
        booking_date: bookingDate,
        status: "pending",
      },
    ]);

    if (error) {
      if (error.code === "23505") {
        setMessage({ 
          text: language === "en" 
            ? "❌ You already have an active booking. Only one booking allowed at a time."
            : "❌ لديك حجز نشط بالفعل. يُسمح بحجز واحد فقط في كل مرة.",
          type: "error" 
        });
      } else {
        setMessage({ text: t("error.booking_failed"), type: "error" });
      }
      console.error(error);
    } else {
      setShowSuccessModal(true);
      setFormData({ full_name: "", phone: "", email: "", appointment_time: "", agreeToTerms: false });
      checkAvailability();
    }
    setLoading(false);
  };

  const SuccessModal = () => {
    if (!showSuccessModal) return null;
    
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8 max-w-md mx-4 shadow-2xl">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
              {language === "en" ? "Booking Confirmed!" : "تم تأكيد الحجز!"}
            </h3>
            <p className="text-gray-600 mb-6">
              {language === "en" 
                ? "Your appointment has been successfully scheduled." 
                : "تم جدولة موعدك بنجاح."}
            </p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="px-6 py-2 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-lg"
            >
              {language === "en" ? "Continue" : "متابعة"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen bg-gray-50 ${language === "ar" ? "rtl" : "ltr"}`}>
      <div className="container mx-auto px-4 py-16">
        <div className="flex justify-end mb-4">
          <LanguageSwitcher />
        </div>

        <div className="text-center mb-12">
          <h1 className="text-5xl md:text-6xl font-bold text-green-800 mb-4">
            {t("gym.title")}
          </h1>
          <p className="text-gray-600 text-lg">{t("gym.subtitle")}</p>
        </div>

        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">{t("form.title")}</h2>

            <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200 text-center">
              <p className="text-green-700 text-sm">
                {availableSlots.length > 0 
                  ? (language === "en" ? "Available Time Slots (Nearest First)" : "المواعيد المتاحة (الأقرب أولاً)")
                  : (language === "en" ? "No slots available." : "لا توجد مواعيد متاحة.")}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2">{t("form.full_name")}</label>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:border-green-600"
                  placeholder={t("form.full_name_placeholder")}
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2">{t("form.phone")}</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:border-green-600"
                  placeholder={t("form.phone_placeholder")}
                />
                <p className="text-gray-500 text-xs mt-1">{t("form.phone_hint")}</p>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2">{t("form.email")}</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:border-green-600"
                  placeholder={t("form.email_placeholder")}
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2">{t("form.select_time")}</label>
                <select
                  name="appointment_time"
                  value={formData.appointment_time}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:border-green-600"
                >
                  <option value="">{t("form.select_placeholder")}</option>
                  {availableSlots.map((slot, index) => (
                    <option key={index} value={slot.display}>
                      {slot.display}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="agreeToTerms"
                  checked={formData.agreeToTerms}
                  onChange={handleChange}
                  className="mt-1 w-5 h-5 text-green-700 border-gray-300 rounded"
                />
                <label className="text-gray-600 text-sm">
                  {language === "en" 
                    ? "I agree to share my information with SmartGym for appointment confirmation and reminders." 
                    : "أوافق على مشاركة معلوماتي مع سمارت جيم لتأكيد المواعيد والتذكيرات."}
                </label>
              </div>

              <button
                type="submit"
                disabled={loading || availableSlots.length === 0}
                className="w-full py-3 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-lg transition-all disabled:opacity-50"
              >
                {loading ? t("form.submitting") : t("form.submit")}
              </button>
            </form>

            {message.text && (
              <div
                className={`mt-4 p-3 rounded-lg text-center text-sm ${
                  message.type === "success"
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-red-50 text-red-600 border border-red-200"
                }`}
              >
                {message.text}
              </div>
            )}
          </div>
        </div>

        <div className="max-w-md mx-auto mt-8 text-center">
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-md">
            <p className="text-gray-600 text-sm">
              {language === "en" ? (
                <>
                  ❌ Need to cancel or reschedule? 
                  Send us an email at <a href="mailto:automationx1224@gmail.com" className="text-green-700 underline">automationx1224@gmail.com</a>
                </>
              ) : (
                <>
                  ❌ بحاجة إلى إلغاء أو تغيير الموعد؟
                  أرسل لنا بريداً إلكترونياً على <a href="mailto:automationx1224@gmail.com" className="text-green-700 underline">automationx1224@gmail.com</a>
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      <SuccessModal />
    </div>
  );
}