(() => {
  "use strict";

  const data = JSON.parse(document.getElementById("model-data").textContent);
  const choosePhoto = document.getElementById("choose-photo");
  const upload = document.getElementById("upload");
  const status = document.getElementById("status");
  const output = document.getElementById("output");
  const result = document.getElementById("result");
  const classes = ["Ingen Mat", "Liten Mat", "Mycket Mat"];
  const percent = new Intl.NumberFormat("sv-SE", {style: "percent", maximumFractionDigits: 1});
  let modelPromise;

  function toBuffer(encoded) {
    return Uint8Array.from(atob(encoded), character => character.charCodeAt(0)).buffer;
  }

  async function loadModel() {
    const urls = Object.fromEntries(Object.entries(data.wasm).map(([name, encoded]) => [
      name, URL.createObjectURL(new Blob([toBuffer(encoded)], {type: "application/wasm"})),
    ]));
    try {
      tf.wasm.setThreadsCount(1);
      tf.wasm.setWasmPaths(urls);
      if (!await tf.setBackend("wasm")) throw new Error("WebAssembly saknas.");
    } catch {
      await tf.setBackend("cpu");
    } finally {
      Object.values(urls).forEach(url => URL.revokeObjectURL(url));
    }
    await tf.ready();
    return tf.loadLayersModel(tf.io.fromMemory({
      modelTopology: data.model.topology,
      weightSpecs: data.model.specs,
      weightData: toBuffer(data.model.weights),
    }));
  }

  function getModel() {
    modelPromise ??= loadModel().catch(error => {
      modelPromise = undefined;
      throw error;
    });
    return modelPromise;
  }

  async function preparePicture(file) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();

      const {naturalWidth, naturalHeight} = image;
      const size = Math.min(naturalWidth, naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = data.model.imageSize;
      const context = canvas.getContext("2d", {alpha: false});
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        image, (naturalWidth - size) / 2, (naturalHeight - size) / 2, size, size,
        0, 0, canvas.width, canvas.height,
      );
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function classify(canvas, model) {
    return tf.tidy(() => {
      const pixels = tf.browser.fromPixels(canvas).toFloat().div(127).sub(1).expandDims(0);
      const scores = Array.from(model.predict(pixels).dataSync());
      const labels = data.model.labels;
      return {
        label: labels[scores.indexOf(Math.max(...scores))],
        scores: new Map(labels.map((label, index) => [label, scores[index]])),
      };
    });
  }

  function showResult(canvas, prediction) {
    const photo = new Image(canvas.width, canvas.height);
    photo.src = canvas.toDataURL("image/png");
    photo.alt = "Det kvadratiska utsnittet av ditt foto som modellen använde.";
    document.getElementById("picture").replaceChildren(photo);
    const rows = classes.map(label => {
      const row = document.createElement("tr");
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = label;
      const score = document.createElement("td");
      score.textContent = percent.format(prediction.scores.get(label));
      if (label === prediction.label) score.className = "winner";
      row.append(name, score);
      return row;
    });
    document.getElementById("scores").tBodies[0].replaceChildren(...rows);
    status.textContent = `Bedömning: ${prediction.label}.`;
    output.hidden = false;
  }

  function showError(text) {
    status.classList.add("error");
    status.textContent = text;
  }

  choosePhoto.disabled = false;
  choosePhoto.addEventListener("click", () => upload.click());
  upload.addEventListener("change", async () => {
    const [file] = upload.files;
    upload.value = "";
    if (!file || choosePhoto.disabled) return;
    output.hidden = true;
    status.classList.remove("error");
    if (file.size > 24 * 1024 * 1024) {
      showError("Filen är för stor. Välj ett foto under 24 MB.");
      return;
    }
    if (!/\.(?:jpe?g|png|webp)$/i.test(file.name)) {
      showError("Välj en JPG-, PNG- eller WebP-bild.");
      return;
    }

    choosePhoto.disabled = true;
    result.setAttribute("aria-busy", "true");
    status.textContent = "Läser bilden …";
    try {
      let canvas;
      try {
        canvas = await preparePicture(file);
      } catch {
        showError("Bilden kunde inte öppnas. Prova en annan JPG-, PNG- eller WebP-fil.");
        return;
      }
      status.textContent = "Modellen läser bilden …";
      showResult(canvas, classify(canvas, await getModel()));
    } catch {
      showError("Modellen kunde inte köras. Ladda om sidan eller öppna den i en uppdaterad webbläsare.");
    } finally {
      choosePhoto.disabled = false;
      result.setAttribute("aria-busy", "false");
    }
  });
})();
