import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new HttpError(500, `Supabase secret ${name} is not configured.`);
  return value;
}

async function sha1Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Cloudinary authentication signatures include every signed request parameter,
// sorted alphabetically, followed immediately by the API secret.
async function cloudinaryAuthSignature(
  params: Record<string, string>,
  apiSecret: string,
): Promise<string> {
  const serialized = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== "")
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return await sha1Hex(`${serialized}${apiSecret}`);
}

function getCloudinaryConfig() {
  return {
    cloudName: requiredEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: requiredEnv("CLOUDINARY_API_KEY"),
    apiSecret: requiredEnv("CLOUDINARY_API_SECRET"),
  };
}

async function requireAdmin(req: Request) {
  const authorization = req.headers.get("Authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) {
    throw new HttpError(401, "Please sign in with an Admin account.");
  }

  const supabaseUrl = requiredEnv("SUPABASE_URL");
  const supabaseAnonKey = requiredEnv("SUPABASE_ANON_KEY");
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) {
    throw new HttpError(401, "Your login session is invalid or expired. Please sign in again.");
  }

  const { data: isAdmin, error: roleError } = await supabase.rpc("lexsword_is_admin");
  if (roleError) {
    throw new HttpError(500, `Admin permission check failed: ${roleError.message}`);
  }
  if (isAdmin !== true) {
    throw new HttpError(403, "Access denied. Only LexSword Admin accounts can manage case files.");
  }

  return supabase;
}

function safeSlug(value: string): string {
  return String(value || "misc")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "misc";
}

function safeBaseName(fileName: string): string {
  const withoutExtension = String(fileName || "case-document").replace(/\.[^.]+$/, "");
  return withoutExtension
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "case-document";
}

function allowedResourceType(value: string): "image" | "raw" {
  if (value === "image" || value === "raw") return value;
  throw new HttpError(400, "Unsupported Cloudinary resource type.");
}

async function getDocument(supabase: ReturnType<typeof createClient>, documentId: string) {
  if (!documentId) throw new HttpError(400, "Document ID is required.");
  const { data, error } = await supabase
    .from("documents")
    .select("id, case_id, doc_name, drive_link, storage_provider, cloudinary_public_id, cloudinary_resource_type, cloudinary_format, cloudinary_delivery_type, cloudinary_original_name, cloudinary_mime_type")
    .eq("id", documentId)
    .single();

  if (error || !data) {
    throw new HttpError(404, error?.message || "Case document was not found.");
  }
  return data;
}

async function createPrivateDownloadUrl(
  document: Record<string, any>,
  cloudName: string,
  apiKey: string,
  apiSecret: string,
): Promise<string> {
  const resourceType = allowedResourceType(String(document.cloudinary_resource_type || ""));
  const publicId = String(document.cloudinary_public_id || "");
  if (!publicId.startsWith("lexsword/cases/")) {
    throw new HttpError(400, "This file is not a LexSword Cloudinary case document.");
  }

  const originalName = String(document.cloudinary_original_name || document.doc_name || "");
  const inferredFormat = originalName.includes(".")
    ? originalName.split(".").pop()?.toLowerCase()
    : "";
  const format = String(document.cloudinary_format || inferredFormat || (resourceType === "raw" ? "pdf" : "jpg"));
  const timestamp = String(Math.floor(Date.now() / 1000));
  const expiresAt = String(Number(timestamp) + 600); // signed Cloudinary URL is used server-side for 10 minutes

  const params = {
    expires_at: expiresAt,
    format,
    public_id: publicId,
    timestamp,
    type: String(document.cloudinary_delivery_type || "authenticated"),
  };
  const signature = await cloudinaryAuthSignature(params, apiSecret);
  const query = new URLSearchParams({
    ...params,
    api_key: apiKey,
    signature,
  });

  return `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/download?${query.toString()}`;
}

async function destroyCloudinaryAsset(
  publicId: string,
  resourceTypeValue: string,
  cloudName: string,
  apiKey: string,
  apiSecret: string,
) {
  if (!publicId.startsWith("lexsword/cases/")) {
    throw new HttpError(400, "The requested file is outside the LexSword case-file folder.");
  }
  const resourceType = allowedResourceType(resourceTypeValue);
  const params = {
    invalidate: "true",
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000)),
    type: "authenticated",
  };
  const signature = await cloudinaryAuthSignature(params, apiSecret);
  const form = new FormData();
  Object.entries(params).forEach(([key, value]) => form.append(key, value));
  form.append("api_key", apiKey);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
    { method: "POST", body: form },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !["ok", "not found"].includes(String(result?.result || ""))) {
    throw new HttpError(502, result?.error?.message || "Cloudinary could not delete the file.");
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Only POST requests are supported." }, 405);
  }

  try {
    const supabase = await requireAdmin(req);
    const body = await req.json();
    const action = String(body?.action || "");
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();

    if (action === "sign-upload") {
      const caseId = String(body?.caseId || "");
      if (!/^[a-zA-Z0-9_-]{1,80}$/.test(caseId)) {
        throw new HttpError(400, "Invalid case ID.");
      }

      const { data: caseRecord, error: caseError } = await supabase
        .from("cases")
        .select("id")
        .eq("id", caseId)
        .maybeSingle();
      if (caseError) throw new HttpError(500, caseError.message);
      if (!caseRecord) throw new HttpError(404, "The selected case does not exist.");

      const fileName = String(body?.fileName || "case-document");
      const mimeType = String(body?.mimeType || "").toLowerCase();
      const fileSize = Number(body?.fileSize || 0);
      const allowedTypes = new Set([
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
      ]);
      if (!allowedTypes.has(mimeType)) {
        throw new HttpError(400, "Only PDF, JPG, PNG, WEBP and GIF files are allowed.");
      }
      if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > 200 * 1024 * 1024) {
        throw new HttpError(400, "Each file must be larger than zero and no bigger than 200 MB.");
      }

      const isPdf = mimeType === "application/pdf";
      const resourceType = isPdf ? "raw" : "image";
      const folderSlug = safeSlug(String(body?.folderType || "misc"));
      const baseName = safeBaseName(fileName);
      const extension = fileName.includes(".") ? fileName.split(".").pop()?.toLowerCase() : "pdf";
      const uniqueName = `${baseName}-${crypto.randomUUID()}`;
      const publicId = `lexsword/cases/${caseId}/${folderSlug}/${uniqueName}${isPdf ? `.${extension || "pdf"}` : ""}`;
      const timestamp = String(Math.floor(Date.now() / 1000));
      const params = {
        overwrite: "false",
        public_id: publicId,
        timestamp,
        type: "authenticated",
      };
      const signature = await cloudinaryAuthSignature(params, apiSecret);

      return jsonResponse({
        uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
        apiKey,
        signature,
        params,
        resourceType,
      });
    }

    if (action === "view") {
      const document = await getDocument(supabase, String(body?.documentId || ""));
      if (!document.cloudinary_public_id) {
        throw new HttpError(400, "This document is not stored in Cloudinary.");
      }

      const privateUrl = await createPrivateDownloadUrl(document, cloudName, apiKey, apiSecret);
      const mediaResponse = await fetch(privateUrl);
      if (!mediaResponse.ok || !mediaResponse.body) {
        const cloudinaryMessage = await mediaResponse.text().catch(() => "");
        throw new HttpError(502, `Cloudinary file retrieval failed (${mediaResponse.status}). ${cloudinaryMessage.slice(0, 300)}`);
      }

      const safeFileName = String(document.cloudinary_original_name || document.doc_name || "case-document")
        .replace(/[\r\n"]/g, "_");
      const headers = new Headers(corsHeaders);
      headers.set("Content-Type", mediaResponse.headers.get("content-type") || document.cloudinary_mime_type || "application/octet-stream");
      headers.set("Content-Disposition", `inline; filename="${safeFileName}"`);
      headers.set("Cache-Control", "private, no-store, max-age=0");
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(mediaResponse.body, { status: 200, headers });
    }

    if (action === "delete-document") {
      const document = await getDocument(supabase, String(body?.documentId || ""));
      if (document.cloudinary_public_id) {
        await destroyCloudinaryAsset(
          String(document.cloudinary_public_id),
          String(document.cloudinary_resource_type || ""),
          cloudName,
          apiKey,
          apiSecret,
        );
      }
      return jsonResponse({ success: true });
    }

    if (action === "delete-upload") {
      await destroyCloudinaryAsset(
        String(body?.publicId || ""),
        String(body?.resourceType || ""),
        cloudName,
        apiKey,
        apiSecret,
      );
      return jsonResponse({ success: true });
    }

    throw new HttpError(400, "Unknown Cloudinary action.");
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof Error ? error.message : "Unexpected Cloudinary integration error.";
    return jsonResponse({ error: message }, status);
  }
});
