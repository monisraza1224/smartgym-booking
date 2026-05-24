"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useLanguage } from "@/context/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

interface Booking {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  appointment_time: string;
  created_at: string;
  booking_date: string;
  reminder_sent: boolean;
  status: string;
}

export default function AdminDashboard() {
  const { language, t } = useLanguage();
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [futureBookings, setFutureBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
    fetchAllBookings();
  }, []);

  const checkAuth = async () => {
    const res = await fetch("/api/auth/check");
    if (!res.ok) {
      router.push("/admin/login");
    }
  };

  // Get today's date in Saudi timezone (YYYY-MM-DD format)
  const getTodayDate = () => {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
  };

  const fetchAllBookings = async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("booking_date", { ascending: true })
      .order("appointment_time", { ascending: true });

    if (error) {
      console.error("Error fetching bookings:", error);
    } else {
      setAllBookings(data || []);
      
      // Filter future bookings (today and future)
      const today = getTodayDate();
      const future = (data || []).filter(booking => booking.booking_date >= today);
      setFutureBookings(future);
    }
    setLoading(false);
  };

  const sendReminder = async (booking: Booking) => {
    setSendingId(booking.id);
    try {
      const res = await fetch("/api/send-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(booking),
      });
      const data = await res.json();
      
      if (res.ok) {
        alert(`✅ Reminder sent to ${booking.email}`);
        fetchAllBookings();
      } else {
        alert(`❌ Failed: ${data.error || "Unknown error"}`);
      }
    } catch (error) {
      alert("❌ Network error");
    }
    setSendingId(null);
  };

  const markVisited = async (id: number) => {
    if (confirm("Mark this client as visited?")) {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "visited" })
        .eq("id", id);

      if (error) {
        alert("❌ Failed to update status");
      } else {
        alert("✅ Client marked as visited");
        fetchAllBookings();
      }
    }
  };

  const markNoShow = async (id: number, name: string) => {
    if (confirm(`Mark "${name}" as No Show? (Client did not attend)`)) {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "noshow" })
        .eq("id", id);

      if (error) {
        alert("❌ Failed to mark as No Show");
      } else {
        alert("✅ Marked as No Show");
        fetchAllBookings();
      }
    }
  };

  const cancelBooking = async (id: number, name: string) => {
    if (confirm(`Cancel booking for ${name}?`)) {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", id);

      if (error) {
        alert("❌ Failed to cancel booking");
      } else {
        alert("✅ Booking cancelled");
        fetchAllBookings();
      }
    }
  };

  const restoreBooking = async (id: number, name: string) => {
    if (confirm(`Restore booking for ${name}?`)) {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "pending" })
        .eq("id", id);

      if (error) {
        alert("❌ Failed to restore booking");
      } else {
        alert("✅ Booking restored");
        fetchAllBookings();
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "visited":
        return <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700">✅ Visited</span>;
      case "noshow":
        return <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-700">❌ No Show</span>;
      case "cancelled":
        return <span className="px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-500">🚫 Cancelled</span>;
      default:
        return <span className="px-2 py-1 rounded-full text-xs bg-amber-100 text-amber-700">⏳ Pending</span>;
    }
  };

  const getReminderBadge = (reminderSent: boolean) => {
    if (reminderSent) {
      return <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700">✅ Sent</span>;
    }
    return <span className="px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-500">⏳ Not sent</span>;
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  // Calculate stats from ALL bookings (including past)
  const totalBookings = allBookings.length;
  const pendingCount = allBookings.filter(b => b.status === "pending").length;
  const visitedCount = allBookings.filter(b => b.status === "visited").length;
  const noshowCount = allBookings.filter(b => b.status === "noshow").length;
  const cancelledCount = allBookings.filter(b => b.status === "cancelled").length;

  // Filter future bookings for display
  const displayBookings = showCancelled 
    ? futureBookings 
    : futureBookings.filter(b => b.status !== "cancelled");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-600 text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gray-50 ${language === "ar" ? "rtl" : "ltr"}`}>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-green-800">Admin Dashboard</h1>
            <p className="text-gray-600 mt-1">Manage Gym Appointments</p>
          </div>
          <div className="flex gap-3">
            <LanguageSwitcher />
            <button
              onClick={logout}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white transition"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Stats - From ALL bookings */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="text-gray-500 text-sm">Total Bookings</div>
            <div className="text-3xl font-bold text-gray-800 mt-2">{totalBookings}</div>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="text-gray-500 text-sm">Pending</div>
            <div className="text-3xl font-bold text-amber-600 mt-2">{pendingCount}</div>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="text-gray-500 text-sm">Visited</div>
            <div className="text-3xl font-bold text-green-700 mt-2">{visitedCount}</div>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="text-gray-500 text-sm">No Show</div>
            <div className="text-3xl font-bold text-red-600 mt-2">{noshowCount}</div>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <div className="text-gray-500 text-sm">Cancelled</div>
            <div className="text-3xl font-bold text-gray-500 mt-2">{cancelledCount}</div>
          </div>
        </div>

        {/* Show/Hide Cancelled Toggle */}
        <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-gray-500">
            Showing <span className="font-semibold">{displayBookings.length}</span> future bookings
          </p>
          <button
            onClick={() => setShowCancelled(!showCancelled)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              showCancelled 
                ? "bg-green-700 text-white" 
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            {showCancelled ? "✓ Showing Cancelled" : "✗ Hide Cancelled"}
          </button>
        </div>

        {/* Bookings Table - Only shows future bookings */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b border-gray-200">
                <tr>
                  <th className="p-4 text-gray-600 font-semibold text-left">Name</th>
                  <th className="p-4 text-gray-600 font-semibold text-left">Phone</th>
                  <th className="p-4 text-gray-600 font-semibold text-left">Email</th>
                  <th className="p-4 text-gray-600 font-semibold text-left">Time Slot</th>
                  <th className="p-4 text-gray-600 font-semibold text-left">Booking Date</th>
                  <th className="p-4 text-gray-600 font-semibold text-left">Reminder</th>
                  <th className="p-4 text-gray-600 font-semibold text-left">Status</th>
                  <th className="p-4 text-gray-600 font-semibold text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayBookings.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-500">
                      No future bookings found.
                     </td>
                  </tr>
                ) : (
                  displayBookings.map((booking) => (
                    <tr key={booking.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="p-4 text-gray-800">{booking.full_name}</td>
                      <td className="p-4 text-gray-600">{booking.phone}</td>
                      <td className="p-4 text-gray-600">{booking.email}</td>
                      <td className="p-4 text-green-700 font-medium">{booking.appointment_time}</td>
                      <td className="p-4 text-gray-500">{booking.booking_date}</td>
                      <td className="p-4">{getReminderBadge(booking.reminder_sent)}</td>
                      <td className="p-4">{getStatusBadge(booking.status)}</td>
                      <td className="p-4">
                        <div className="flex gap-2 flex-wrap">
                          {/* Reminder Button - Only for pending bookings */}
                          {booking.status === "pending" && (
                            <button
                              onClick={() => sendReminder(booking)}
                              disabled={sendingId === booking.id}
                              className="px-3 py-1 rounded-lg text-sm bg-green-700 hover:bg-green-800 text-white disabled:opacity-50"
                            >
                              {sendingId === booking.id ? "..." : "Reminder"}
                            </button>
                          )}
                          
                          {/* Pending status actions */}
                          {booking.status === "pending" && (
                            <>
                              <button
                                onClick={() => markVisited(booking.id)}
                                className="px-3 py-1 rounded-lg text-sm bg-blue-600 hover:bg-blue-700 text-white"
                              >
                                Visited
                              </button>
                              <button
                                onClick={() => markNoShow(booking.id, booking.full_name)}
                                className="px-3 py-1 rounded-lg text-sm bg-orange-500 hover:bg-orange-600 text-white"
                              >
                                No Show
                              </button>
                              <button
                                onClick={() => cancelBooking(booking.id, booking.full_name)}
                                className="px-3 py-1 rounded-lg text-sm bg-red-500 hover:bg-red-600 text-white"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          
                          {/* Restore button for cancelled and noshow */}
                          {(booking.status === "cancelled" || booking.status === "noshow") && (
                            <button
                              onClick={() => restoreBooking(booking.id, booking.full_name)}
                              className="px-3 py-1 rounded-lg text-sm bg-amber-500 hover:bg-amber-600 text-white"
                            >
                              Restore
                            </button>
                          )}
                        </div>
                       </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}