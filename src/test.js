(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const data = JSON.parse($("demo-data").textContent);
  const example = $("example");
  const upload = $("upload");
  const choosePhoto = $("choose-photo");
  const runExample = $("test-example");
  const runSuite = $("run-suite");
  const controls = [example, choosePhoto, runExample, runSuite];
  const status = $("status");
  const suiteStatus = $("suite-status");
  const labels = ["Ingen Mat", "Liten Mat", "Mycket Mat"];
  const formatter = new Intl.NumberFormat("sv-SE", { style: "percent", maximumFractionDigits: 1 });
  let busy = false;
  let readyModels;

  function toBuffer(encoded) {
    return Uint8Array.from(atob(encoded), character => character.charCodeAt(0)).buffer;
  }

  async function loadModels() {
    const urls = {};
    for (const [filename, encoded] of Object.entries(data.wasm)) {
      urls[filename] = URL.createObjectURL(new Blob([toBuffer(encoded)], {type: "application/wasm"}));
    }
    try {
      tf.wasm.setThreadsCount(1);
      tf.wasm.setWasmPaths(urls);
      if (!await tf.setBackend("wasm")) throw new Error("WebAssembly är inte tillgängligt.");
    } catch {
      await tf.setBackend("cpu");
    } finally {
      Object.values(urls).forEach(url => URL.revokeObjectURL(url));
    }
    await tf.ready();
    const loaded = [];
    try {
      for (const model of data.models) {
        const network = await tf.loadLayersModel(tf.io.fromMemory({
          modelTopology: model.topology,
          weightSpecs: model.specs,
          weightData: toBuffer(model.weights),
        }));
        loaded.push({network, labels: model.labels});
      }
      return loaded;
    } catch (error) {
      loaded.forEach(model => model.network.dispose());
      throw error;
    }
  }

  function getModels() {
    if (!readyModels) {
      readyModels = loadModels().catch(error => {
        readyModels = undefined;
        throw error;
      });
    }
    return readyModels;
  }

  async function preparePicture(src) {
    const image = new Image();
    image.src = src;
    try {
      await image.decode();
    } catch {
      throw new Error("Bilden kunde inte öppnas. Prova en annan JPG-, PNG- eller WebP-fil.");
    }
    const canvas = document.createElement("canvas");
    const size = 224;
    canvas.width = canvas.height = size;
    const { naturalWidth, naturalHeight } = image;
    const scale = size / Math.min(naturalWidth, naturalHeight);
    const width = Math.ceil(naturalWidth * scale);
    const height = Math.ceil(naturalHeight * scale);
    const context = canvas.getContext("2d", {willReadFrequently: true, alpha: false});
    context.fillStyle = "#fff";
    context.fillRect(0, 0, size, size);
    context.drawImage(image, -Math.floor((width - size) / 2), -Math.floor((height - size) / 2), width, height);
    return canvas;
  }

  function classify(canvas, models) {
    return tf.tidy(() => {
      const pixels = tf.browser.fromPixels(canvas).toFloat().div(127).sub(1).expandDims(0);
      return models.map(({network, labels: modelLabels}) => {
        const probabilities = Array.from(network.predict(pixels).dataSync());
        const confidence = Math.max(...probabilities);
        const label = modelLabels[probabilities.indexOf(confidence)];
        return {label, scores: Object.fromEntries(modelLabels.map((className, index) => [className, probabilities[index]]))};
      });
    });
  }

  function cell(text, tag = "td") {
    const entry = document.createElement(tag);
    entry.textContent = text;
    if (tag === "th") entry.scope = "row";
    return entry;
  }

  function showResult(canvas, row, predictions) {
    const photo = new Image(224, 224);
    photo.src = canvas.toDataURL("image/png");
    photo.alt = row ? row.description : "Det kvadratiska utsnittet av ditt foto som modellen använde.";
    $("picture").replaceChildren(photo);
    $("photo-caption").textContent = row ? `${row.case}: ${row.description}` : "Ditt foto · modellens utsnitt";

    const body = $("scores").tBodies[0];
    body.replaceChildren(...labels.map(className => {
      const tr = document.createElement("tr");
      tr.append(cell(className, "th"));
      for (const prediction of predictions) {
        const score = cell(formatter.format(prediction.scores[className]));
        if (prediction.label === className) score.className = "winner";
        tr.append(score);
      }
      return tr;
    }));

    const results = predictions.map(prediction => prediction.label);
    const facit = $("top-result");
    facit.hidden = !row;
    facit.textContent = row ? `Facit: ${row.label} (${row.grams} g)` : "";
    $("output").hidden = false;
    status.textContent = `Version B: ${results[0]}. Version C: ${results[1]}.`;
  }

  async function run(target, task) {
    if (busy) return;
    busy = true;
    controls.forEach(control => { control.disabled = true; });
    const region = target === status ? $("result") : $("suite-table").closest("section");
    region.setAttribute("aria-busy", "true");
    target.classList.remove("error");
    try {
      target.textContent = readyModels ? "Testet körs …" : "Läser in modellerna …";
      await task(await getModels());
    } catch (error) {
      target.classList.add("error");
      const userErrors = ["Bilden kunde inte", "Filen är för stor", "Välj en"];
      target.textContent = userErrors.some(prefix => error.message?.startsWith(prefix))
        ? error.message
        : "Modellerna kunde inte testas. Öppna filen i en uppdaterad version av Chrome eller Edge och försök igen.";
    } finally {
      controls.forEach(control => { control.disabled = false; });
      region.setAttribute("aria-busy", "false");
      busy = false;
    }
  }

  for (const className of labels) {
    const group = document.createElement("optgroup");
    group.label = className;
    for (const row of data.cases.filter(candidate => candidate.label === className)) {
      group.append(new Option(`${row.case} – ${row.description}`, row.case));
    }
    example.append(group);
  }
  example.value = "G06";
  controls.forEach(control => { control.disabled = false; });

  runExample.addEventListener("click", () => {
    const row = data.cases.find(candidate => candidate.case === example.value);
    $("output").hidden = true;
    void run(status, async models => {
      const canvas = await preparePicture(row.image);
      showResult(canvas, row, classify(canvas, models));
    });
  });

  choosePhoto.addEventListener("click", () => upload.click());
  upload.addEventListener("change", () => {
    const [file] = upload.files;
    if (!file) return;
    upload.value = "";
    $("output").hidden = true;
    void run(status, async models => {
      if (file.size > 24 * 1024 * 1024) throw new Error("Filen är för stor. Välj ett foto under 24 MB.");
      if (!/\.(?:jpe?g|png|webp)$/i.test(file.name)) throw new Error("Välj en JPG-, PNG- eller WebP-bild.");
      const url = URL.createObjectURL(file);
      try {
        const canvas = await preparePicture(url);
        showResult(canvas, null, classify(canvas, models));
      } finally {
        URL.revokeObjectURL(url);
      }
    });
  });

  runSuite.addEventListener("click", () => {
    const wrapper = $("suite-table");
    wrapper.hidden = true;
    void run(suiteStatus, async models => {
      const tableRows = [];
      const correct = [0, 0];
      for (const row of data.cases) {
        const results = classify(await preparePicture(row.image), models);
        const tr = document.createElement("tr");
        tr.append(cell(row.case, "th"), cell(row.label));
        results.forEach((result, index) => {
          const entry = cell(result.label);
          if (result.label === row.label) {
            correct[index] += 1;
          } else {
            entry.className = "bad";
            entry.setAttribute("aria-label", `${result.label}, fel`);
          }
          tr.append(entry);
        });
        tableRows.push(tr);
      }
      wrapper.querySelector("tbody").replaceChildren(...tableRows);
      wrapper.hidden = false;
      suiteStatus.classList.add("summary");
      suiteStatus.textContent = `Version B: ${correct[0]} av ${data.cases.length} rätt. Version C: ${correct[1]} av ${data.cases.length} rätt.`;
    });
  });
})();
