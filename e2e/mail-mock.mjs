// Simulador local do envio de e-mails (API do Resend): guarda as mensagens em memoria e nunca envia nada para fora.
import http from "node:http";

const port = Number(process.env.E2E_MAIL_PORT || 3910);
const mails = [];
const gemini = [];

// Simulador do Gemini: responde pela pergunta, sem chamar o Google.
function geminiReply(body) {
  const prompt = body.contents?.[0]?.parts?.[0]?.text ?? "";
  gemini.push({ prompt, system: body.systemInstruction?.parts?.[0]?.text ?? "" });
  const q = prompt.split("PERGUNTA:\n").pop().toLowerCase();
  const out = q.includes("mentoria")
    ? { found: true, answer: "Abra Mentores, escolha a pessoa e clique em Solicitar mentoria.", sources: ["como-usar", "sou-mentorado"] }
    : q.includes("inventa")
      ? { found: true, answer: "Resposta sem fonte valida.", sources: ["site-falso"] }
      : { found: false, answer: "", sources: [] };
  return { candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(out) }] } }] };
}

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      if (req.method === "POST" && req.url?.includes(":generateContent")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(geminiReply(JSON.parse(body))));
        return;
      }
      if (req.method === "GET" && req.url?.startsWith("/gemini")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(gemini));
        return;
      }
      if (req.method === "POST") {
        try {
          mails.push(JSON.parse(body));
        } catch {
          mails.push({ raw: body });
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end('{"id":"e2e"}');
        return;
      }
      if (req.method === "GET" && req.url?.startsWith("/mails")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(mails));
        return;
      }
      res.writeHead(404);
      res.end();
    });
  })
  .listen(port, "127.0.0.1");
