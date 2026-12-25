import sharp from "sharp";

/** Drawn overhead scenes, so tests need no real or licensed images. */
export function scene(withNewBuilding: boolean, width = 800, height = 600) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="${width}" height="${height}">
    <rect width="800" height="600" fill="#7f9a5b"/>
    <rect y="270" width="800" height="50" fill="#8b8b88"/>
    <rect x="380" width="44" height="600" fill="#8b8b88"/>
    <rect x="70" y="370" width="150" height="110" fill="#b9684a"/>
    <rect x="500" y="80" width="130" height="120" fill="#c9c2b4"/>
    ${withNewBuilding ? '<rect x="480" y="370" width="200" height="140" fill="#d9d9d6"/>' : ""}
  </svg>`;
  return sharp(Buffer.from(svg));
}
