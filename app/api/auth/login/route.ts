import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Default admin account - we'll create this first time
const DEFAULT_ADMIN = {
  email: "admin@gym.com",
  password: "Admin123",
};

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }

    // Check if admin exists in database
    let { data: admin, error } = await supabase
      .from("admins")
      .select("*")
      .eq("email", email)
      .single();

    // If no admin exists, create default admin
    if (!admin && email === DEFAULT_ADMIN.email) {
      const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, 10);
      const { data: newAdmin, error: createError } = await supabase
        .from("admins")
        .insert([{ email: DEFAULT_ADMIN.email, password_hash: hashedPassword }])
        .select()
        .single();

      if (createError) {
        console.error("Create admin error:", createError);
        return NextResponse.json(
          { error: "Failed to create admin account" },
          { status: 500 }
        );
      }
      admin = newAdmin;
    }

    // Verify admin exists
    if (!admin) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Verify password
    const isValid = await bcrypt.compare(password, admin.password_hash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Create JWT token
    const token = jwt.sign(
      { id: admin.id, email: admin.email },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );

    const response = NextResponse.json({ success: true });
    response.cookies.set("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}