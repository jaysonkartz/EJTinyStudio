import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/app/utils/supabase/util";
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await context.params;
    const { password } = await request.json();

    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { error: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    // Verify the currently logged-in user.
    const supabase = await createServerClient();

    const {
      data: { user: currentUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !currentUser) {
      return NextResponse.json(
        { error: "You must be logged in." },
        { status: 401 }
      );
    }

    // Verify that the requester is an admin.
    const { data: adminProfile, error: profileError } = await supabase
      .from("users")
      .select("role")
      .eq("id", currentUser.id)
      .single();

    if (
      profileError ||
      adminProfile?.role?.toUpperCase() !== "ADMIN"
    ) {
      return NextResponse.json(
        { error: "Only administrators can reset passwords." },
        { status: 403 }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { error: updateError } =
      await supabaseAdmin.auth.admin.updateUserById(userId, {
        password,
      });

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password reset successfully.",
    });
} catch (error) {
    console.error("Reset password error:", error);
  
    const message =
      error instanceof Error ? error.message : "An unexpected error occurred.";
  
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}