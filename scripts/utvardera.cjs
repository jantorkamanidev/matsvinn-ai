const fs = require("node:fs");
const path = require("node:path");
const tf = require("@tensorflow/tfjs");
const wasm = require("@tensorflow/tfjs-backend-wasm");
const jpeg = require("jpeg-js");

const root = path.resolve(__dirname, "..");
const examples = path.join(root, "examples");
const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

async function loadModel(version) {
  const folder = path.join(root, "models", version);
  const metadata = readJson(path.join(folder, "metadata.json"));
  const {modelTopology, weightsManifest} = readJson(path.join(folder, "model.json"));
  const weights = Buffer.concat(weightsManifest.flatMap(group =>
    group.paths.map(file => fs.readFileSync(path.join(folder, file)))
  ));
  const network = await tf.loadLayersModel(tf.io.fromMemory({
    modelTopology,
    weightSpecs: weightsManifest.flatMap(group => group.weights),
    weightData: weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.byteLength),
  }));
  return {network, metadata};
}

async function evaluate(version) {
  const {network, metadata: {labels, imageSize}} = await loadModel(version);
  try {
    return readJson(path.join(examples, "testfall.json")).map(sample => {
      const {data, width, height} = jpeg.decode(fs.readFileSync(path.join(examples, sample.file)), {formatAsRGBA: false});
      if (width !== imageSize || height !== imageSize) throw new Error(`Oväntad bildstorlek: ${sample.file}`);
      const scores = tf.tidy(() => {
        const pixels = tf.tensor4d(Float32Array.from(data, sample => sample / 127 - 1), [1, height, width, 3]);
        return Array.from(network.predict(pixels).dataSync());
      });
      return {fall: sample.case, facit: sample.label, svar: labels[scores.indexOf(Math.max(...scores))]};
    });
  } finally {
    network.dispose();
  }
}

async function main() {
  const versions = process.argv.slice(2);
  if (!versions.length) versions.push("b", "c", "d");
  if (versions.some(version => !["b", "c", "d"].includes(version))) {
    throw new Error("Ange en eller flera modellversioner: b, c eller d.");
  }
  const wasmDist = path.join(path.dirname(require.resolve("@tensorflow/tfjs-backend-wasm/package.json")), "dist");
  wasm.setWasmPaths(wasmDist + path.sep);
  wasm.setThreadsCount(1);
  await tf.setBackend("wasm");
  for (const version of versions) {
    const results = await evaluate(version);
    const correct = results.filter(row => row.facit === row.svar).length;
    console.log(`Version ${version.toUpperCase()}: ${correct} av ${results.length} rätt.`);
    console.table(results);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
