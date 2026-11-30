import { contactLimits } from "./contact-limits.ts";
import { developer } from "./developer.ts";

type Sender = { name: string; email: string; message: string };
const windowMs = 10 * 60 * 1000;
let windowEnds = 0;
let total = 0;
const fromAddress = new Map<string, number>();

function contactFields(body: unknown): Sender | null {
  if (!body || typeof body !== "object") return null;
  const { name, email, message } = body as Partial<Record<keyof Sender, unknown>>;
  if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string") return null;
  const sender = { name: name.trim(), email: email.trim(), message: message.trim() };
  if (!sender.name || sender.name.length > contactLimits.name || /[\u0000-\u001f\u007f]/.test(sender.name)) return null;
  if (sender.email.length > contactLimits.email || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(sender.email)) return null;
  if (!sender.message || sender.message.length > contactLimits.message || sender.message.includes("\u0000")) return null;
  return sender;
}

function allowSend(email: string) {
  const now = Date.now();
  if (now >= windowEnds) {
    windowEnds = now + windowMs;
    total = 0;
    fromAddress.clear();
  }

  const address = email.toLowerCase();
  const count = fromAddress.get(address) ?? 0;
  if (count >= 3 || total >= 25) return false;
  fromAddress.set(address, count + 1);
  total += 1;
  return true;
}

function failure(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function submitContact(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return failure("Send the message from the developer page.", 403);
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim();
  if (contentType !== "application/json") return failure("Send the message using the contact form.", 415);

  try {
    const reader = request.body?.getReader();
    if (!reader) return failure("Enter your name, email, and message.", 400);
    const decoder = new TextDecoder();
    let size = 0;
    let raw = "";
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        return failure("Your message is too long.", 413);
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(raw + decoder.decode());
    if (body && typeof body === "object" && "website" in body && body.website) return Response.json({ success: true });
    const sender = contactFields(body);
    if (!sender) return failure("Enter a valid name, email address, and message.", 400);
    if (!allowSend(sender.email)) return failure("Too many messages. Try again in a few minutes.", 429);

    try {
      const response = await fetch(`https://formsubmit.co/ajax/${developer.email}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sender,
          _subject: "New message from E-Progress Tracker",
          _captcha: "false",
          _url: new URL("/about", request.url).href,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
      const payload = await response.json() as { success?: boolean | string };
      if (response.ok && (payload.success === true || payload.success === "true")) return Response.json({ success: true });
    } catch {
      // The form can retain a draft and offer a direct email when the provider is unreachable.
    }
    return failure("Your message couldn’t be sent. Try again or email me directly.", 502);
  } catch {
    return failure("Enter a valid name, email address, and message.", 400);
  }
}
