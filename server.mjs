import express from "express";
import multer from "multer";
import OpenAI, { toFile } from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Envie uma imagem JPG, PNG ou WEBP."));
    }
    cb(null, true);
  }
});

const presetDescriptions = {
  "flash-night": "FLASH NIGHT: estética de fotografia noturna com flash direto de câmera compacta, sujeito bem iluminado, ambiente noturno preservado, contraste moderado e cores naturais.",
  "warm": "WARM: balanço de branco levemente quente, tons acolhedores, pele natural, luz suave e contraste elegante.",
  "natural": "NATURAL: exposição equilibrada, cores fiéis, sombras preservadas, textura realista e aparência de fotografia premium sem filtro evidente.",
  "influencer": "INFLUENCER: estética de câmera compacta premium com flash frontal direto, contraste marcante porém controlado, cores vivas sem saturação excessiva e aparência editorial de rede social.",
  "vintage": "VINTAGE: aparência nostálgica discreta, contraste suave, leve granulação fotográfica e cores delicadamente envelhecidas, sem aparência artificial.",
  "party": "PARTY: fotografia de festa com flash direto, sujeito destacado, luz ambiente preservada e cores animadas sem exagero.",
  "daylight": "DAYLIGHT: luz do dia equilibrada, detalhes claros, cores limpas, sombras naturais e boa reprodução de tons de pele.",
  "mirror-selfie": "MIRROR SELFIE: estética de selfie no espelho feita com câmera compacta premium, flash frontal plausível, reflexos coerentes e preservação fiel do ambiente."
};

function buildPrompt(preset, style, flash) {
  const look = presetDescriptions[preset] || presetDescriptions.natural;
  const styleText = style === "influencer"
    ? "Priorize uma estética influencer com flash direto e contraste visual, mas mantenha aparência fotográfica plausível."
    : "Priorize realismo: cores naturais, pele verdadeira, iluminação equilibrada e retoque discreto.";
  const flashText = flash === "auto"
    ? "Escolha automaticamente a intensidade e a presença do flash simulado conforme a iluminação original; não force flash se a cena não pedir."
    : flash === "strong"
      ? "Simule flash direto mais evidente, sem estourar a pele nem destruir os detalhes do fundo."
      : "Simule flash suave e discreto, apenas se combinar com a cena.";
  return `Edite a fotografia enviada com estética inspirada em câmeras compactas premium Canon PowerShot G7 X Mark II e Mark III. ${look} ${styleText} ${flashText}

REGRAS CRÍTICAS:
- Preserve a identidade da pessoa, rosto, expressão, idade aparente, cabelo, corpo, pose, roupa e características individuais.
- Não embeleze, redesenhe ou altere traços faciais ou corporais.
- Preserve o enquadramento, os objetos e o cenário original sempre que possível.
- Faça ajustes fotográficos realistas de exposição, balanço de branco, contraste, cor, sombras e nitidez.
- Evite pele plástica, suavização excessiva, saturação exagerada, halos e desfoque artificial.
- Não adicione elementos, textos, marcas d'água ou acessórios.
- O resultado deve parecer uma fotografia editada, não uma ilustração.
Se não for possível garantir a preservação exata de algum detalhe, priorize manter a imagem original em vez de inventar ou modificar esse detalhe.`;
}

app.post("/api/edit", upload.single("photo"), async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({
        error: "A chave da API ainda não foi configurada no servidor. Consulte o README."
      });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Selecione uma fotografia para editar." });
    }

    const preset = String(req.body.preset || "natural");
    const style = req.body.style === "influencer" ? "influencer" : "realista";
    const flash = ["auto", "soft", "strong"].includes(req.body.flash) ? req.body.flash : "auto";

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const imageFile = await toFile(req.file.buffer, req.file.originalname || "photo.jpg", {
      type: req.file.mimetype
    });

    const result = await client.images.edit({
      model: "gpt-image-2.6-flare",
      image: imageFile,
      prompt: buildPrompt(preset, style, flash),
      size: "auto",
      quality: "high",
      output_format: "jpeg"
    });

    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) {
      throw new Error("A API não retornou uma imagem. Tente novamente.");
    }

    res.json({ image: `data:image/jpeg;base64,${encoded}` });
  } catch (error) {
    console.error("Falha na edição:", error?.message || error);
    const message = error?.message || "Não foi possível editar a imagem.";
    const status = error?.status && Number.isInteger(error.status) ? error.status : 500;
    res.status(status).json({ error: message });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "G7X PRO Studio" });
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "Não foi possível processar o arquivo." });
});

app.listen(port, () => {
  console.log(`G7X PRO Studio disponível em http://localhost:${port}`);
});
