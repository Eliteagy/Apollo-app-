import os
from PIL import Image

# The newly uploaded image
image_path = r"C:\Users\Goldrajch\.gemini\antigravity\brain\d7085ed3-16dc-47e9-ab52-4d5a06a77137\media__1774405349079.png"
out_path = r"C:\Users\Goldrajch\Documents\Apollo AI local\public\moon.png"

try:
    img = Image.open(image_path).convert("RGBA")
    datas = img.getdata()
    newData = []
    
    for item in datas:
        r, g, b, a = item
        # Calculate luminance
        lum = (0.299 * r + 0.587 * g + 0.114 * b)
        
        # The image is black drawing on a white background
        if lum > 200:
            # White background -> transparent
            newData.append((255, 255, 255, 0))
        else:
            # Black drawing -> Red color for the dark theme
            # Let's make it a nice Apollo red: #ff0033 (255, 0, 51)
            # We can map the darkness to opacity for anti-aliasing
            opacity = int(255 - lum)
            newData.append((255, 0, 51, opacity))

    img.putdata(newData)
    
    # Crop to bounding box of the non-transparent pixels
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
        
    img.save(out_path)
    print("Successfully processed tribal moon and saved to", out_path)
except Exception as e:
    print("Error:", e)
