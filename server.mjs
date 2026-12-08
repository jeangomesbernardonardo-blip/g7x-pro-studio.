
import express from "express";
import multer from "multer";
import OpenAI, { toFile } from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Arquivos que podem ser acessados publicamente.
// Os arquivos do projeto estão na raiz do repositório.
const publicFiles = new Set([
  "app.js",
  "styles.css",
  "icon.svg",
  "manifest.webmanifest",
  "sw.js"
]);

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/:file", (req, res, next) => {
  const file = req.params.file;

  if (!publicFiles.has(file)) {
    return next();
  }

  res.sendFile(path.join(__dirname, file));
});

// Upload de fotografias
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowed.includes(file.mimetype)) {
      return callback(
        new Error("Formato inválido. Envie JPG, PNG ou WEBP.")
      );
    }

    callback(null, true);
  }
});

// Presets fotográficos
const presets = {
  natural: "Natural: cores equilibradas, pele verdadeira, luz suave e aparência fotográfica realista.",
  influencer: "Influencer: flash direto de câmera compacta premium, contraste elegante e cores marcantes sem exagero.",
  "flash-night": "Flash Night: fotografia noturna com flash direto, iluminação frontal equilibrada e fundo naturalmente mais escuro.",
  warm: "Warm: tons levemente quentes, pele natural e atmosfera acolhedora.",
  vintage: "Vintage: estética de câmera compacta dos anos 2000, contraste suave e cores nostálgicas discretas.",
  party: "Party: fotografia de festa com flash direto, cores vivas e iluminação ambiente preservada.",
  daylight: "Daylight: luz natural, exposição equilibrada, cores limpas e sombras suaves.",
  "mirror-selfie": "Mirror Selfie: estética de selfie no espelho com flash de câmera compacta, mantendo o ambiente original."
};

// Verificação do servidor
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "G7X PRO Studio"
  });
});

// Edição de fotografia
app.post("/api/edit", upload.any(), async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: "A chave da API da OpenAI não foi configurada no Render."
      });
    }

    const photo = req.files?.find(file =>
      ["photo", "image", "file"].includes(file.fieldname)
    ) || req.files?.[0];

    if (!photo) {
      return res.status(400).json({
        error: "Envie uma fotografia para editar."
      });
    }

    const preset = presets[req.body.preset] || presets.natural;

    const style = req.body.style === "influencer"
      ? "INFLUENCER"
      : "REALISTA";

    const flash = req.body.flash || "auto";

    const flashDescription = {
      auto: "Escolha automaticamente a intensidade de flash mais adequada à iluminação original.",
      soft: "Utilize aparência de flash suave e equilibrado.",
      strong: "Utilize flash direto mais intenso, mantendo detalhes naturais."
    }[flash] || "Escolha automaticamente a intensidade de flash.";

    const prompt = `
Você é um editor fotográfico profissional especializado
na estética de câmeras compactas premium Canon PowerShot
G7X Mark II e G7X Mark III.

Edite a fotografia enviada preservando rigorosamente:

- Identidade da pessoa.
- Formato e características do rosto.
- Olhos, nariz, boca e expressão.
- Corpo, proporções e características naturais.
- Cenário, objetos e composição original.

PRESET:
${preset}

ESTILO:
${style}

FLASH:
${flashDescription}

REGRAS:
- Não substitua a pessoa.
- Não invente características faciais.
- Não altere idade ou aparência corporal.
- Não aplique pele artificial.
- Não exagere na saturação.
- Não transforme a fotografia em ilustração.
- Preserve a aparência de uma fotografia real.
- Ajuste exposição, contraste, sombras, balanço de branco
  e iluminação de maneira profissional.
- Mantenha a composição original.

O resultado deve parecer uma fotografia feita com
uma câmera compacta premium, sem afirmar que foi
capturada originalmente por uma Canon.
`;

    
     const imageFile = await toFile(
       photo.buffer,
       "g7x-photo.jpg",
      { type: photo.mimetype }
);

    const result = await client.images.edit({
      model: "gpt-image-2.6-flare",
      image: imageFile,
      prompt,
      quality: "high",
      output_format: "jpeg"
    });

    const imageBase64 = result.data?.[0]?.b64_json;

    if (!imageBase64) {
      throw new Error("A IA não retornou uma imagem.");
    }

    const imageUrl = `data:image/jpeg;base64,${imageBase64}`;

    return res.json({
      ok: true,
      image: imageUrl,
      imageUrl,
      result: imageUrl
    });

  } catch (error) {
    console.error("Erro na edição:", error);

    return res.status(500).json({
      error: error.message || "Não foi possível editar a fotografia."
    });
  }
});

// Tratamento de erros
app.use((error, req, res, next) => {
  console.error("Erro no servidor:", error);

  res.status(error.status || 500).json({
    error: error.message || "Erro interno do servidor."
  });
});

// Inicialização
app.listen(PORT, "0.0.0.0", () => {
  console.log(`G7X PRO Studio funcionando na porta ${PORT}`);
});
