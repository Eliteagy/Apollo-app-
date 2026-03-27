import Jimp from 'jimp';

Jimp.read('C:\\Users\\Goldrajch\\.gemini\\antigravity\\brain\\d7085ed3-16dc-47e9-ab52-4d5a06a77137\\apollo_golden_sun_1774403779990.png').then(image => {
  image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
    const r = this.bitmap.data[idx];
    const g = this.bitmap.data[idx + 1];
    const b = this.bitmap.data[idx + 2];
    
    // Calculate brightness to use as alpha mask
    let max = Math.max(r, g, b);
    
    if (max < 5) max = 0;
    
    // Set alpha channel
    this.bitmap.data[idx + 3] = max;
    
    // Un-premultiply colors so the anti-aliasing doesn't look dark against the new background
    if (max > 0 && max < 255) {
      let factor = 255 / max;
      this.bitmap.data[idx] = Math.min(255, r * factor);
      this.bitmap.data[idx + 1] = Math.min(255, g * factor);
      this.bitmap.data[idx + 2] = Math.min(255, b * factor);
    }
  });
  image.write('public/logo.png', () => {
    console.log("Successfully created transparent PNG logo.");
  });
}).catch(err => {
  console.error("Error processing image:", err);
});
