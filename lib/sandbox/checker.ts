/** Same idea as Blender's UV Grid / Color Grid test images. */
export function checker() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 46px sans-serif";
  for (let i = 0; i < 64; i++) {
    const [x, y] = [i % 8, i >> 3];
    const odd = (x + y) % 2;
    g.fillStyle = `hsl(${x * 40 + y * 9} ${odd ? 62 : 48}% ${odd ? 66 : 38}%)`;
    g.fillRect(x * 128, y * 128, 128, 128);
    g.fillStyle = odd ? "#12151c" : "#fff";
    g.fillText("ABCDEFGH"[x] + (8 - y), x * 128 + 64, y * 128 + 68);
  }
  return c;
}
