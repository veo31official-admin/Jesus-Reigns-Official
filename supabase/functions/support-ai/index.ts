import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const reply = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: cors });
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) return reply({ error: "Sign in required" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return reply({ error: "Invalid session" }, 401);
  const { conversation_id } = await req.json().catch(() => ({}));
  if (!conversation_id) return reply({ error: "Conversation is required" }, 400);
  const admin = createClient(url, service);
  const { data: conversation, error: conversationError } = await admin.from("support_conversations").select("id,user_id,status").eq("id", conversation_id).eq("user_id", userData.user.id).maybeSingle();
  if (conversationError || !conversation || conversation.status === "closed") return reply({ error: "Conversation not found" }, 404);
  const { data: settings } = await admin.from("support_settings").select("csr_available").eq("id", true).single();
  if (settings?.csr_available) return reply({ skipped: true, reason: "CSR is available" });
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return reply({ error: "AI assistant is not configured. Add OPENAI_API_KEY to Supabase Edge Function secrets." }, 503);
  const { data: messages, error: messageError } = await admin.from("support_messages").select("sender_role,body,attachment_name").eq("conversation_id", conversation_id).order("created_at", { ascending: false }).limit(14);
  if (messageError) return reply({ error: "Could not load conversation" }, 500);
  const context = (messages || []).reverse().map((m) => `${m.sender_role}: ${m.body || (m.attachment_name ? "[attached file: " + m.attachment_name + "]" : "")}`).join("\n");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      instructions: "You are the Jesus Reigns website customer support AI. Be warm, concise, respectful, and helpful. Answer questions about using the website, Bible reading, bookmarks, devotion, journal, prayer network, Summit information, registration and giving only when supported by the conversation context. Do not invent payment confirmations, schedules, policies, or personal details. Never ask for passwords, OTPs, full card numbers, or bank login information. For account-specific issues, payment disputes, urgent matters, or anything you cannot verify, say that a human CSR should review it and invite the user to wait for the team. You are an AI assistant, not a human representative.",
      input: context,
      max_output_tokens: 350
    })
  });
  if (!response.ok) return reply({ error: "AI service temporarily unavailable" }, 502);
  const result = await response.json();
  const answer = (result.output || []).flatMap((item: any) => item.content || []).filter((part: any) => part.type === "output_text").map((part: any) => part.text).join("\n").trim();
  if (!answer) return reply({ error: "AI did not return a message" }, 502);
  const { error: insertError } = await admin.from("support_messages").insert({ conversation_id, sender_role: "ai", sender_id: null, body: answer });
  if (insertError) return reply({ error: "Could not save AI response" }, 500);
  await admin.from("support_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversation_id);
  return reply({ ok: true, answer });
});