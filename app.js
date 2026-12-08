
const photoInput = document.querySelector("#photoInput");
const dropZone = document.querySelector("#dropZone");
const originalWrap = document.querySelector("#originalWrap");
const originalPreview = document.querySelector("#originalPreview");
const fileName = document.querySelector("#fileName");
const editButton = document.querySelector("#editButton");
const progress = document.querySelector("#progress");
const errorBox = document.querySelector("#error");
const resultCard = document.querySelector("#resultCard");
const resultImage = document.querySelector("#resultImage");
const downloadButton = document.querySelector("#downloadButton");

let selectedFile = null;
let selectedPreset = "natural";
let originalUrl = null;
let resultBlob = null;
let downloadObjectUrl = null;

// Botão Premium
const premiumButton = document.createElement("button");
premiumButton.type = "button";
premiumButton.textContent = "✦ Editar com IA Premium";
premiumButton.className = "g7x-premium-button";
premiumButton.disabled = true;

editButton.insertAdjacentElement("afterend", premiumButton);

const style = document.createElement("style");
style.textContent = `
.g7x-premium-button {
  width: 100%;
  margin-top: 12px;
  padding: 17px;
  border: 1px solid #b99a62;
  border-radius: 12px;
  background: #24211c;
  color: #f0d6a4;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.g7x-premium-button:disabled {
  opacity: .45;
}
`;
document.head.appendChild(style);

// Presets fotográficos
const filters = {
  natural: {
    brightness: 1.025,
    contrast: 1.045,
    saturation: 1.04,
    warmth: 0
  },
  influencer: {
    brightness: 1.045,
    contrast: 1.13,
    saturation: 1.12,
    warmth: 0
  },
  "flash-night": {
    brightness: 1.09,
    contrast: 1.12,
    saturation: 1.08,
    warmth: 0
  },
  warm: {
    brightness: 1.035,
    contrast: 1.04,
    saturation: 1.08,
    warmth: 0.10
  },
  vintage: {
    brightness: 1.025,
    contrast: 0.96,
    saturation: 0.86,
    warmth: 0.13
  },
  party: {
    brightness: 1.06,
    contrast: 1.13,
    saturation: 1.16,
    warmth: 0
  },
  daylight: {
    brightness: 1.07,
    contrast: 1.04,
    saturation: 1.045,
    warmth: 0
  },
  "mirror-selfie": {
    brightness: 1.04,
    contrast: 1.09,
    saturation: 1.07,
    warmth: 0
  }
};

// Seleção da foto
photoInput.addEventListener("change", () => {
  const file = photoInput.files?.[0];
  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showError("Use uma imagem JPG, PNG ou WEBP.");
    return;
  }

  if (file.size > 12 * 1024 * 1024) {
    showError("A imagem deve ter no máximo 12 MB.");
    return;
  }

  selectedFile = file;

  if (originalUrl) URL.revokeObjectURL(originalUrl);

  originalUrl = URL.createObjectURL(file);
  originalPreview.src = originalUrl;
  fileName.textContent = file.name;

  originalWrap.classList.remove("hidden");
  editButton.disabled = false;
  premiumButton.disabled = false;

  resultCard.classList.add("hidden");
  resultBlob = null;

  hideError();
});

// Remover foto
document.querySelector("#removePhoto").addEventListener("click", () => {
  selectedFile = null;
  photoInput.value = "";

  originalWrap.classList.add("hidden");
  resultCard.classList.add("hidden");

  editButton.disabled = true;
  premiumButton.disabled = true;

  fileName.textContent = "Nenhum arquivo selecionado";

  if (originalUrl) URL.revokeObjectURL(originalUrl);
  originalUrl = null;
  resultBlob = null;
});

// Seleção do preset
document.querySelectorAll(".preset").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".preset").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    selectedPreset = button.dataset.preset;
  });
});

// Carregar imagem
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir a fotografia."));
    };

    image.src = url;
  });
}

// Converter Canvas em JPEG
function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("Não foi possível gerar a fotografia."));
    }, "image/jpeg", 0.94);
  });
}

// Flash automático
function getFlashAdjustment() {
  const flash = document.querySelector("#flash")?.value || "auto";

  if (flash === "soft") return 1.025;
  if (flash === "strong") return 1.065;

  if (flash === "auto") {
    if (selectedPreset === "flash-night") return 1.055;
    if (selectedPreset === "party") return 1.045;
    return 1.015;
  }

  return 1;
}

// Edição gratuita
async function editFree() {
  if (!selectedFile) return;

  const image = await loadImage(selectedFile);
  const preset = filters[selectedPreset] || filters.natural;

  const maxSize = 2400;
  const scale = Math.min(
    1,
    maxSize / Math.max(image.width, image.height)
  );

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Não foi possível iniciar o editor.");
  }

  context.filter = `
    brightness(${preset.brightness * getFlashAdjustment()})
    contrast(${preset.contrast})
    saturate(${preset.saturation})
    sepia(${preset.warmth})
  `;

  context.drawImage(
    image,
    0,
    0,
    canvas.width,
    canvas.height
  );

  context.filter = "none";

  const blob = await canvasToBlob(canvas);
  showResult(blob);
}

// Edição Premium com IA
async function editPremium() {
  if (!selectedFile) return;

  const body = new FormData();

  body.append("photo", selectedFile, "g7x-photo.jpg");
  body.append("preset", selectedPreset);
  body.append("style", document.querySelector("#style")?.value || "realista");
  body.append("flash", document.querySelector("#flash")?.value || "auto");

  const response = await fetch("/api/edit", {
    method: "POST",
    body
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("O servidor retornou uma resposta inválida.");
  }

  if (!response.ok) {
    throw new Error(data.error || "Falha na edição Premium.");
  }

  const image = data.image || data.imageUrl || data.result;

  if (!image) {
    throw new Error("A IA não retornou uma fotografia.");
  }

  let blob;

  if (image.startsWith("data:")) {
    const response = await fetch(image);
    blob = await response.blob();
  } else {
    const response = await fetch(image);

    if (!response.ok) {
      throw new Error("Não foi possível carregar a imagem editada.");
    }

    blob = await response.blob();
  }

  showResult(blob);
}

// Mostrar uma única foto editada
function showResult(blob) {
  resultBlob = blob;

  if (downloadObjectUrl) {
    URL.revokeObjectURL(downloadObjectUrl);
  }

  downloadObjectUrl = URL.createObjectURL(blob);

  resultImage.src = downloadObjectUrl;

  downloadButton.href = downloadObjectUrl;
  downloadButton.download = "g7x-pro-edit.jpg";

  resultCard.classList.remove("hidden");

  resultCard.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// Download da fotografia
downloadButton.addEventListener("click", async event => {
  event.preventDefault();

  if (!resultBlob) {
    showError("Primeiro faça a edição da fotografia.");
    return;
  }

  try {
    const file = new File(
      [resultBlob],
      "g7x-pro-edit.jpg",
      { type: "image/jpeg" }
    );

    // Compartilhamento nativo, quando disponível
    if (navigator.share && navigator.canShare) {
      try {
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "G7X PRO Studio",
            text: "Fotografia editada"
          });
          return;
        }
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    // Alternativa de download
    const link = document.createElement("a");
    link.href = downloadObjectUrl;
    link.download = "g7x-pro-edit.jpg";
    link.target = "_blank";

    document.body.appendChild(link);
    link.click();
    link.remove();

  } catch (error) {
    showError("Não foi possível salvar. Toque e segure a imagem editada para salvá-la.");
  }
});

// Executar edição
editButton.addEventListener("click", async () => {
  await runEditing(editFree, "Aplicando ajustes fotográficos...");
});

premiumButton.addEventListener("click", async () => {
  await runEditing(editPremium, "Editando com inteligência artificial...");
});

// Controle geral
async function runEditing(callback, message) {
  if (!selectedFile) return;

  hideError();
  resultCard.classList.add("hidden");
  progress.classList.remove("hidden");

  progress.querySelector("span:last-child").textContent = message;

  editButton.disabled = true;
  premiumButton.disabled = true;

  try {
    await callback();
  } catch (error) {
    showError(error.message || "Não foi possível concluir a edição.");
  } finally {
    progress.classList.add("hidden");

    editButton.disabled = !selectedFile;
    premiumButton.disabled = !selectedFile;
  }
}

// Editar outra foto
document.querySelector("#editAgain").addEventListener("click", () => {
  resultCard.classList.add("hidden");

  document.querySelector(".editor-card").scrollIntoView({
    behavior: "smooth"
  });
});

// Mensagens
function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

// Arrastar fotografia
for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, event => {
    event.preventDefault();
    dropZone.classList.add("dragging");
  });
}

for (const eventName of ["dragleave", "drop"]) {
  dropZone.addEventListener(eventName, event => {
    event.preventDefault();
    dropZone.classList.remove("dragging");
  });
}

dropZone.addEventListener("drop", event => {
  const file = event.dataTransfer.files?.[0];
  if (!file) return;

  const transfer = new DataTransfer();
  transfer.items.add(file);

  photoInput.files = transfer.files;
  photoInput.dispatchEvent(new Event("change"));
});

// Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
