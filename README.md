# Multan Home Store (sample e-commerce site)

A static storefront built from the *Multan home products business guide*: 25 products in 6 categories, combo packs, cart, checkout (cash on delivery, JazzCash, Easypaisa, bank transfer as demo options), order history, wishlist, English/Urdu switch, and **search by photo**.

No build step and no backend: it is plain HTML, CSS and JavaScript, so Vercel serves it as-is.

## Deploy to Vercel

**Option A, Vercel CLI (about 1 minute)**

```bash
npm i -g vercel
cd multan-home-store
vercel          # first run: log in, accept the defaults (framework: Other, no build command)
vercel --prod   # publish to your production URL
```

**Option B, GitHub + Vercel dashboard**

1. Create a new GitHub repository and push this folder to it.
2. In Vercel, choose **Add New → Project**, import the repository.
3. Framework preset: **Other**. Leave the build command and output directory empty. Click **Deploy**.

Every later `git push` redeploys automatically.

## How search by photo works

* `model/centernet.json` + `centernet-weights.txt` (the 4 MB weights stored as base64 text so any static host serves them) is a MobileNetV3 network (from the open-source `@vladmandic/human-models` package; MobileNetV3-CenterNet, trained on COCO). The store uses its backbone layers as an image fingerprint.
* `embeddings.json` holds the precomputed fingerprint of every product photo.
* When a shopper uploads, drops or pastes a photo, `lib/tf.min.js` (TensorFlow.js 4.22.0) runs the model **in the shopper's browser**, on the full photo and on a zoomed centre crop, and ranks products by cosine similarity. The photo never leaves the device and there is no server cost.
* Tested on 175 altered photos (crops, rotation, blur, lighting, new backgrounds): the right product came first in 174.

The model and library load only when someone opens photo search, so the home page stays light.

### Adding or changing products

1. Add the photo as `img/pNN.jpg` (square, 480 × 480 works well) and add the product to the `P` array in `index.html`.
2. Regenerate `embeddings.json` so the new photo is searchable. The fingerprint is: resize to 224 × 224 (centre crop), feed raw 0–255 RGB to the model, take the spatial mean of `tower_0/MobilenetV3/expanded_conv_14/expand/hard_swish/mul_1` and `tower_0/MobilenetV3/expanded_conv_11/add`, apply signed square root and L2-normalise each, concatenate, L2-normalise again. The products are stored in `P` order.

## Things to change before going live

* Prices are sample prices picked inside the guide's ranges, and the product photos are the guide's AI-generated illustrations. Replace both with your own.
* Checkout stores orders only in the shopper's browser (`localStorage`). To receive real orders, send the order object in the `ckForm` submit handler to a form service, a Google Sheet, WhatsApp or your own API.
* Delivery fees (Rs 150 Multan, Rs 250 elsewhere, free over Rs 3,000) and the sample promo code `MULTAN10` are set near the top of the script (`FREE`, `PROMO`, and `cartTotals()`).
