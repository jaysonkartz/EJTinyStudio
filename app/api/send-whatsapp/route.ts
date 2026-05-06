import { NextResponse } from "next/server";
import twilio from "twilio";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID!,
  process.env.TWILIO_AUTH_TOKEN!
);

export async function POST(req: Request) {
  try {
    const { phone, message } = await req.json();

    // 🔥 FIX START HERE
    const cleanPhone = String(phone).replace(/\D/g, "");
    const finalPhone = cleanPhone.startsWith("65")
      ? cleanPhone
      : `65${cleanPhone}`;
    const to = `whatsapp:+${finalPhone}`;
    // 🔥 FIX END HERE

    const msg = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER!,
      to,
      body: message,
    });

    console.log("Twilio sent:", { to, sid: msg.sid });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Twilio error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}