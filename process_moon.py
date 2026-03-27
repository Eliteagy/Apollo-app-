import os
from PIL import Image

image_path_1 = r"C:\Users\Goldrajch\.gemini\antigravity\brain\d7085ed3-16dc-47e9-ab52-4d5a06a77137\media__1774405379297.png"
out_path = r"C:\Users\Goldrajch\Documents\Apollo AI local\public\moon.png"

try:
    img = Image.open(image_path_1).convert("RGBA")
    width, height = img.size
    
    # The image has text at the bottom. We'll crop the top 65% to isolate the moon.
    # The image is 318x352 approx.
    box = (0, 0, width, int(height * 0.65))
    img = img.crop(box)

    datas = img.getdata()
    newData = []
    
    for item in datas:
        r, g, b, a = item
        # Calculate luminance
        lum = (0.299 * r + 0.587 * g + 0.114 * b)
        
        # We want the glow to be preserved. 
        # The background is mostly black. We'll set alpha based on max color channel to keep the red glow.
        # We can also clean up pure black.
        alpha = max(r, g, b)
        
        # Non-linear alpha scaling to make dark parts fully transparent and bright parts fully opaque
        if alpha < 20:
            alpha = 0
        else:
            alpha = min(255, int(alpha * 1.5))
            
        newData.append((r, g, b, alpha))

    img.putdata(newData)
    
    # We will find the bounding box of non-transparent pixels to crop appropriately
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
        
    img.save(out_path)
    print("Successfully processed and saved to", out_path)
except Exception as e:
    print("Error:", e)
