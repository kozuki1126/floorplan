const path = require('node:path');
const sharp = require('sharp');

const directory = path.join(process.cwd(), 'evidence', 'round8');
const inputs = ['round8-complex-ground', 'round8-complex-upper'];

// The SVG declares its physical A3 size so print text height is deterministic.
// 85 dpi keeps review PNGs near 3K wide instead of allocating a redundant 5K raster.
Promise.all(inputs.map((stem) => sharp(path.join(directory, `${stem}.svg`), { density: 85 })
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(path.join(directory, `${stem}.png`))))
  .then((results) => results.forEach((result, index) => {
    process.stdout.write(`${path.join(directory, `${inputs[index]}.png`)} ${result.width}x${result.height}\n`);
  }))
  .catch((error) => {
    process.stderr.write(`${error.stack ?? error}\n`);
    process.exitCode = 1;
  });
