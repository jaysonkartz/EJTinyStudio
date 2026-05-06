import { NextResponse } from "next/server";
import twilio from "twilio";

export async function POST(req: Request) {
  try {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      return NextResponse.json(
        {
          error: "Missing Twilio env variables",
          hasAccountSid: !!accountSid,
          hasAuthToken: !!authToken,
          hasFromNumber: !!fromNumber,
        },
        { status: 500 }
      );
    }

    const { phone, message } = await req.json();

    if (!phone || !message) {
      return NextResponse.json(
        { error: "Missing phone or message" },
        { status: 400 }
      );
    }

    const cleanPhone = String(phone).replace(/\D/g, "");
    const finalPhone = cleanPhone.startsWith("65")
      ? cleanPhone
      : `65${cleanPhone}`;

    const to = `whatsapp:+${finalPhone}`;

    const client = twilio(accountSid, authToken);

    const msg = await client.messages.create({
      from: fromNumber, // must be whatsapp:+14155238886
      to,
      body: message,
    });

    return NextResponse.json({
      success: true,
      sid: msg.sid,
      status: msg.status,
      to,
      from: fromNumber,
    });
  } catch (err: any) {
    console.error("Twilio error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to send WhatsApp" },
      { status: 500 }
    );
  }
}