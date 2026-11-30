/* Everything you are likely to tweak lives here. */
const CONFIG = {
  text: {
    mountain: "[I WILL PROVIDE THE TEXT LATER]",        // shown when the mountains fill the screen
    final: "[I WILL PROVIDE THE FINAL TEXT LATER]"      // rises from the desert horizon
  },
  mobile: /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent) || innerWidth < 700,
  grass: 26000, flowers: 5200,                          // desktop counts (mobile uses 40%)
  flowerColors: ['#e0245e', '#ff6b9a', '#f7d046', '#fff4e6', '#9b5de5', '#ff8c42', '#d62839', '#f4a6c0'],
  // pos = camera position, look = camera target, top/hor = sky colours, sun = sun position,
  // tint = light colour multiplier, glow = strength of the sun rays
  views: {
    field:  { pos: [0, 1.7, 60],     look: [0, 9, -300],     top: '#5683c0', hor: '#f2cfae', sun: [0, 90, -2300],    tint: [.82, .9, 1],     glow: .35 },
    girl:   { pos: [0, 2.6, 13],     look: [0, 62, -700],    top: '#3f7bc8', hor: '#ffd59a', sun: [0, 520, -2300],   tint: [1.15, 1.02, .84], glow: 1 },
    desert: { pos: [0, 3.4, -1240],  look: [0, 4.5, -1330],  top: '#5f92cf', hor: '#f1c48e', sun: [-600, 330, -2300], tint: [1.12, .97, .82],  glow: .9 }
  }
};
