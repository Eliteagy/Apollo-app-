import jimp from 'jimp';

async function createIcons() {
  const image = await jimp.read('c:/Users/Goldrajch/Documents/Apollo AI local/public/logo.png');
  
  // 192x192
  const img192 = image.clone();
  img192.resize(192, 192);
  await img192.writeAsync('c:/Users/Goldrajch/Documents/Apollo AI local/public/pwa-192x192.png');
  
  // 512x512
  const img512 = image.clone();
  img512.resize(512, 512);
  await img512.writeAsync('c:/Users/Goldrajch/Documents/Apollo AI local/public/pwa-512x512.png');
  
  // favicon (64x64)
  const favicon = image.clone();
  favicon.resize(64, 64);
  await favicon.writeAsync('c:/Users/Goldrajch/Documents/Apollo AI local/public/favicon.ico');
  
  // apple-touch-icon (180x180)
  const appleTouch = image.clone();
  appleTouch.resize(180, 180);
  await appleTouch.writeAsync('c:/Users/Goldrajch/Documents/Apollo AI local/public/apple-touch-icon.png');
  
  console.log('Icons generated successfully.');
}

createIcons().catch(console.error);
