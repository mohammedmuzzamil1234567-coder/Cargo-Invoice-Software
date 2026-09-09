import { Router, type IRouter } from "express";
import multer from "multer";

const whatsappRouter: IRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    callback(null, file.mimetype === "application/pdf");
  },
});

function normalizeNumber(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const compact = value.replace(/[\s()+-]/g, "");

  if (/^05\d{8}$/.test(compact)) return `966${compact.slice(1)}`;
  if (/^9665\d{8}$/.test(compact)) return compact;
  if (/^\d{8,15}$/.test(compact)) return compact;
  return null;
}

function getConfig() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v21.0";
  return {
    accessToken,
    phoneNumberId,
    apiVersion,
    configured: Boolean(accessToken && phoneNumberId),
  };
}

whatsappRouter.get("/whatsapp/status", (_request, response) => {
  response.json({ configured: getConfig().configured });
});

whatsappRouter.post(
  "/whatsapp/send",
  upload.single("document"),
  async (request, response) => {
    const config = getConfig();
    if (!config.configured) {
      response.status(503).json({
        code: "WHATSAPP_NOT_CONFIGURED",
        message: "WhatsApp Business API is not configured.",
      });
      return;
    }

    const number = normalizeNumber(request.body.number);
    if (!number) {
      response.status(400).json({ message: "Invalid WhatsApp number." });
      return;
    }

    if (!request.file) {
      response.status(400).json({ message: "A PDF document is required." });
      return;
    }

    const message =
      typeof request.body.message === "string" && request.body.message.trim()
        ? request.body.message.trim().slice(0, 1024)
        : "Dear Customer, please find your invoice attached. Thank you.";

    try {
      const mediaForm = new FormData();
      mediaForm.append("messaging_product", "whatsapp");
      const pdfBytes = new ArrayBuffer(request.file.buffer.byteLength);
      new Uint8Array(pdfBytes).set(request.file.buffer);
      mediaForm.append(
        "file",
        new Blob([pdfBytes], { type: "application/pdf" }),
        request.file.originalname || "invoice.pdf",
      );

      const mediaResponse = await fetch(
        `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/media`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${config.accessToken}` },
          body: mediaForm,
        },
      );
      const mediaResult = (await mediaResponse.json()) as {
        id?: string;
        error?: { message?: string };
      };

      if (!mediaResponse.ok || !mediaResult.id) {
        throw new Error(mediaResult.error?.message || "Document upload failed.");
      }

      const sendResponse = await fetch(
        `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: number,
            type: "document",
            document: {
              id: mediaResult.id,
              filename: request.file.originalname || "invoice.pdf",
              caption: message,
            },
          }),
        },
      );
      const sendResult = (await sendResponse.json()) as {
        messages?: Array<{ id: string }>;
        error?: { message?: string };
      };

      if (!sendResponse.ok || !sendResult.messages?.[0]?.id) {
        throw new Error(sendResult.error?.message || "Document send failed.");
      }

      response.json({ sent: true });
    } catch (error) {
      request.log.error(
        { error: error instanceof Error ? error.message : "Unknown error" },
        "WhatsApp document send failed",
      );
      response.status(502).json({
        message: "WhatsApp sending failed. The downloaded PDF was not affected.",
      });
    }
  },
);

export default whatsappRouter;