import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import jwt from "jsonwebtoken";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

function verifyAdmin(req: NextRequest) {
  const token = req.cookies.get("admin_token")?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET!);
  } catch {
    return null;
  }
}

function getEmailTemplate(name: string, time: string, date: string) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Appointment Reminder</title>
      <style>
        body {
          font-family: 'Segoe UI', Arial, sans-serif;
          background-color: #f5f5f5;
          margin: 0;
          padding: 20px;
        }
        .container {
          max-width: 550px;
          margin: 0 auto;
          background: #ffffff;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          border: 1px solid #e5e7eb;
        }
        .header {
          background: linear-gradient(135deg, #166534 0%, #14532d 100%);
          padding: 35px 30px;
          text-align: center;
        }
        .header h1 {
          margin: 0;
          font-size: 28px;
          color: #ffffff;
          font-weight: 700;
        }
        .header p {
          margin: 8px 0 0;
          color: #bbf7d0;
          font-size: 14px;
        }
        .content {
          padding: 35px 30px;
          background: #ffffff;
        }
        .greeting {
          font-size: 22px;
          font-weight: 600;
          color: #1f2937;
          margin: 0 0 15px 0;
        }
        .message {
          color: #4b5563;
          font-size: 16px;
          line-height: 1.5;
          margin: 0 0 25px 0;
        }
        .time-box {
          background: #f0fdf4;
          border: 2px solid #166534;
          border-radius: 16px;
          padding: 25px;
          text-align: center;
          margin: 25px 0;
        }
        .time-box .label {
          font-size: 13px;
          color: #166534;
          font-weight: 600;
          margin: 0 0 8px 0;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .time-box .time {
          font-size: 26px;
          font-weight: 800;
          color: #166534;
          margin: 0;
        }
        .time-box .date {
          font-size: 14px;
          color: #4b5563;
          margin-top: 8px;
        }
        .info-text {
          color: #6b7280;
          font-size: 14px;
          line-height: 1.6;
          margin: 20px 0 0 0;
          text-align: center;
        }
        .divider {
          height: 1px;
          background: #e5e7eb;
          margin: 25px 0 20px 0;
        }
        .footer {
          background: #f9fafb;
          padding: 25px 30px;
          text-align: center;
          border-top: 1px solid #e5e7eb;
        }
        .footer p {
          margin: 0;
          font-size: 12px;
          color: #9ca3af;
        }
        .footer .brand {
          color: #166534;
          font-weight: 700;
          margin-bottom: 8px;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>💪 SmartGym</h1>
          <p>Your journey to a better you</p>
        </div>
        <div class="content">
          <div class="greeting">Hello ${name}!</div>
          <div class="message">
            This is a friendly reminder about your upcoming gym appointment.
          </div>
          <div class="time-box">
            <div class="label">Your Appointment</div>
            <div class="time">📅 ${time}</div>
            <div class="date">${date}</div>
          </div>
          <div class="info-text">
            <strong>Please arrive 10 minutes early</strong><br>
            Bring your gym clothes, water bottle, and positive energy!
          </div>
          <div class="divider"></div>
          <div class="info-text" style="font-size: 12px;">
            ❄️ Air-conditioned facility<br>
            🚿 Free towels and locker room<br>
            💧 Complimentary water
          </div>
        </div>
        <div class="footer">
          <p class="brand">SmartGym</p>
          <p>Get Stronger Every Day 💪</p>
          <p style="font-size: 10px; margin-top: 12px;">
            This is an automated reminder. Please do not reply.<br>
            To reschedule or cancel, please contact us 2 hours before your appointment.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function POST(req: NextRequest) {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const booking = await req.json();
    const { id, email, full_name, appointment_time, booking_date } = booking;

    if (!process.env.RESEND_API_KEY) {
      console.error("RESEND_API_KEY not configured");
      return NextResponse.json(
        { error: "Email service not configured. Please add RESEND_API_KEY to environment variables." },
        { status: 500 }
      );
    }

    console.log("Sending reminder to:", email);
    console.log("Using from email: SmartGym <info@aihumany.com>");

    const { data, error } = await resend.emails.send({
      from: "SmartGym <info@aihumany.com>",  // ← Using your verified domain
      to: [email],
      subject: "Appointment Reminder - SmartGym",
      html: getEmailTemplate(full_name, appointment_time, booking_date),
    });

    if (error) {
      console.error("Resend error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { error: updateError } = await supabase
      .from("bookings")
      .update({ reminder_sent: true })
      .eq("id", id);

    if (updateError) {
      console.error("Failed to update reminder_sent status:", updateError);
    }

    console.log("Email sent successfully:", data?.id);
    return NextResponse.json({ 
      success: true, 
      message: "Reminder sent successfully",
      messageId: data?.id 
    });
  } catch (error: any) {
    console.error("Email error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send email. Please check email configuration." },
      { status: 500 }
    );
  }
}