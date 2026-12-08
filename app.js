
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

// Cria o botão Premium automaticamente
const premiumButton = document.createElement("button");
premiumButton.type = "button";
premiumButton.textContent = "✦ Editar com IA Premium";
premiumButton.className = "g7x-premium-button";
premiumButton.disabled = true;

editButton.insertAdjacentElement("afterend", premiumButton);

// Aparência do botão Premium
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
  cursor: not-allowed;
}
.g7x-premium-button:active {
  transform: scale(.99);
}
`;
document.head.appendChild(style);

// Seleção da fotografia
photoInput.addEventListener("change", () => {
  const file = photoInput.files?.[0];
  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showError("Formato não suportado. Use JPG, PNG ou WEBP.");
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
  hideError();
});

// Remover fotografia
document.querySelector("#removePhoto").addEventListener("click", () => {
  selectedFile = null;
  photoInput.value = "";

  originalWrap.classList.add("hidden");
  editButton.disabled = true;
  premiumButton.disabled = true;

  fileName.textContent = "Nenhum arquivo selecionado";

  if (originalUrl) URL.revokeObjectURL(originalUrl);
  originalUrl = null;
});

// Seleção de presets
document.querySelectorAll(".preset").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".preset").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    selectedPreset = button.dataset.preset;
  });
});

// Configurações dos presets gratuitos
const filters = {
  natural: {
    filter: "brightness(1.03) contrast(1.05) saturate(1.04)"
  },
  influencer: {
    filter: "brightness(1.05) contrast(1.16) saturate(1.16)"
  },
  "flash-night": {
    filter: "brightness(1.12) contrast(1.14) saturate(1.10)"
  },
  warm: {
    filter: "brightness(1.04) contrast(1.04) sepia(0.13) saturate(1.10)"
  },
  vintage: {
    filter: "brightness(1.02) contrast(0.96) sepia(0.22) saturate(0.84)"
  },
  party: {
    filter: "brightness(1.07) contrast(1.14) saturate(1.22)"
  },
  daylight: {
    filter: "brightness(1.09) contrast(1.04) saturate(1.05)"
  },
  "mirror-selfie": {
    filter: "brightness(1.06) contrast(1.12) saturate(1.09)"
  }
};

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

// Edição gratuita com Canvas
async function editFree() {
  if (!selectedFile) return;

  const image = await loadImage(selectedFile);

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

  const preset = filters[selectedPreset] || filters.natural;

  const flash = document.querySelector("#flash").value;

  let brightness = 1;

  if (flash === "soft") brightness = 1.025;
  if (flash === "strong") brightness = 1.07;

  if (flash === "auto") {
    brightness = ["flash-night", "party", "influencer", "mirror-selfie"]
      .includes(selectedPreset) ? 1.045 : 1;
  }

  context.filter = preset.filter + ` brightness(${brightness})`;

  context.drawImage(
    image,
    0,
    0,
    canvas.width,
    canvas.height
  );

  context.filter = "none";

  const output = canvas.toDataURL("image/jpeg", 0.92);

  showResult(output);
}

// Edição Premium com OpenAI
async function editPremium() {
  if (!selectedFile) return;

  const body = new FormData();

  body.append("photo", selectedFile, "g7x-photo.jpg");
  body.append("preset", selectedPreset);
  body.append("style", document.querySelector("#style").value);
  body.append("flash", document.querySelector("#flash").value);

  const response = await fetch("/api/edit", {
    method: "POST",
    body
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Falha na edição Premium.");
  }

  const image = data.image || data.imageUrl || data.result;

  if (!image) {
    throw new Error("A IA não retornou uma fotografia.");
  }

  showResult(image);
}

// Mostrar resultado

let downloadObjectUrl = null;

function showResult(image) {
  resultImage.src = image;

  downloadButton.href = image;
  downloadButton.download = "g7x-pro-edit.jpg";

  resultCard.classList.remove("hidden");

  resultCard.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// Download compatível com Safari
downloadButton.addEventListener("click", async (event) => {
  event.preventDefault();

  try {
    const imageUrl = resultImage.currentSrc || resultImage.src;

    const response = await fetch(imageUrl);

    if (!response.ok) {
      throw new Error("Não foi possível preparar a imagem.");
    }

    const blob = await response.blob();

    if (downloadObjectUrl) {
      URL.revokeObjectURL(downloadObjectUrl);
    }

    downloadObjectUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadObjectUrl;
    link.download = "g7x-pro-edit.jpg";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      if (downloadObjectUrl) {
        URL.revokeObjectURL(downloadObjectUrl);
        downloadObjectUrl = null;
      }
    }, 60000);

  } catch (error) {
    showError(
      "Não foi possível baixar automaticamente. Toque e segure a imagem para salvá-la."
    );
  }
});


// Executar edição gratuita
editButton.addEventListener("click", async () => {
  if (!selectedFile) return;

  await runEditing(editFree, "Aplicando edição gratuita...");
});

// Executar edição Premium
premiumButton.addEventListener("click", async () => {
  if (!selectedFile) return;

  await runEditing(editPremium, "Aplicando edição com inteligência artificial...");
});

// Controle geral da edição
async function runEditing(callback, message) {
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

// Editar outra fotografia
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
