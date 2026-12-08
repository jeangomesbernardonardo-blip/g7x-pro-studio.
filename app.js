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
  resultCard.classList.add("hidden");
  hideError();
});

document.querySelector("#removePhoto").addEventListener("click", () => {
  selectedFile = null;
  photoInput.value = "";
  originalWrap.classList.add("hidden");
  editButton.disabled = true;
  fileName.textContent = "Nenhum arquivo selecionado";
  if (originalUrl) URL.revokeObjectURL(originalUrl);
  originalUrl = null;
});

document.querySelectorAll(".preset").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".preset").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    selectedPreset = button.dataset.preset;
  });
});

editButton.addEventListener("click", async () => {
  if (!selectedFile) return;
  hideError();
  resultCard.classList.add("hidden");
  progress.classList.remove("hidden");
  editButton.disabled = true;

  const body = new FormData();
  body.append("photo", selectedFile, "g7x-photo.jpg");
  body.append("preset", selectedPreset);
  body.append("style", document.querySelector("#style").value);
  body.append("flash", document.querySelector("#flash").value);

  try {
    const response = await fetch("/api/edit", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Falha ao editar a imagem.");
    resultImage.src = data.image;
    downloadButton.href = data.image;
    resultCard.classList.remove("hidden");
    resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showError(error.message || "Não foi possível concluir a edição.");
  } finally {
    progress.classList.add("hidden");
    editButton.disabled = !selectedFile;
  }
});

document.querySelector("#editAgain").addEventListener("click", () => {
  resultCard.classList.add("hidden");
  document.querySelector(".editor-card").scrollIntoView({ behavior: "smooth" });
});

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}
function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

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

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
