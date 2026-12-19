# Homecast

A sample online home-goods store for Pakistan, built from the *Multan home products business guide*: 25 products in 6 categories, combo packs, cart, checkout (cash on delivery, with JazzCash, Easypaisa and bank transfer as demo options), order history, wishlist, English/Urdu switch, and **search by photo**.

No build step and no backend: plain HTML, CSS and JavaScript that Vercel serves as-is.

## CI/CD

`.github/workflows/ci-cd.yml` runs on every push and pull request to `main`:

1. **Check site**: `node scripts/check.mjs` compiles the page script, confirms every image, model and data file the page loads is present, that every product has a photo-search fingerprint, and that the model weights are complete. Run it locally before pushing.
2. **Deploy to Vercel (production)**: runs only on pushes to `main`, and only after the checks pass, so a broken commit never goes live.

Turn on deploys in one of two ways (pick one, not both, or every push deploys twice):

* **Vercel's GitHub integration (simplest):** in Vercel choose **Add New → Project**, import this repository, name the project `homecast`, framework **Other**, no build command. Vercel then deploys every push itself; the Actions deploy step stays skipped.
* **GitHub Actions:** create the Vercel project once, then add three repository secrets under **Settings → Secrets and variables → Actions**: `VERCEL_TOKEN` (from vercel.com/account/tokens), `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (from the project's **Settings → General**, or from `.vercel/project.json` after `npx vercel link`).

## Repository protection

* The **Protect main** ruleset blocks deleting `main` and force-pushing over its history. Its definition is in `.github/rulesets/protect-main.json` (to recreate it: **Settings → Rules → Rulesets → New ruleset → Import a ruleset**).
* `.github/CODEOWNERS` makes `@awaishassanaim-ui` the owner of every file.
* Dependabot (`.github/dependabot.yml`) opens weekly updates for the workflow's actions.
* `vercel.json` adds security headers (no MIME sniffing, no framing by other sites, strict referrer, camera/mic/location off).

For a stricter setup, edit the ruleset to add **Require a pull request before merging** and **Require status checks to pass** (choose *Check site*). Direct pushes to `main` are then refused and every change goes through a reviewed pull request.

## How search by photo works

* `model/centernet.json` + `model/centernet-weights.txt` is a 4 MB MobileNetV3 network (from the open-source `@vladmandic/human-models` package; MobileNetV3-CenterNet trained on COCO), with weights stored as base64 text so any static host serves them. The store uses its backbone layers as an image fingerprint.
* `embeddings.json` holds the precomputed fingerprint of every product photo.
* When a shopper uploads, drops or pastes a photo, `lib/tf.min.js` (TensorFlow.js 4.22.0) runs the model **in the shopper's browser**, on the full photo and on a zoomed centre crop, and ranks products by cosine similarity. The photo never leaves the device and there is no server cost.
* Tested on 175 altered photos (crops, rotation, blur, lighting, new backgrounds): the right product came first in 174.

### Adding or changing products

1. Add the photo as `img/pNN.jpg` (square, 480 × 480 works well) and add the product to the `P` array in `index.html`.
2. Regenerate `embeddings.json` so the new photo is searchable: resize to 224 × 224 (centre crop), feed raw 0–255 RGB to the model, take the spatial mean of `tower_0/MobilenetV3/expanded_conv_14/expand/hard_swish/mul_1` and `tower_0/MobilenetV3/expanded_conv_11/add`, apply signed square root and L2-normalise each, concatenate, L2-normalise again, in `P` order. The CI check fails if a product has no fingerprint.

## Brand

Colours and fonts are CSS variables at the top of `index.html`: `--co` (orange), `--pr` (price), `--fh` and `--fb` (heading and body fonts). To use another font, change those two variables and the Google Fonts link in `<head>`.

## Before going live

* Prices are sample prices inside the guide's ranges, and the product photos are the guide's AI-generated illustrations. Replace both with your own.
* Checkout stores orders only in the shopper's browser (`localStorage`). To receive real orders, send the order object in the `ckForm` submit handler to a form service, a Google Sheet, WhatsApp or your own API.
* Delivery fees (Rs 150 Multan, Rs 250 elsewhere, free over Rs 3,000) and the sample promo code `MULTAN10` are near the top of the script (`FREE`, `PROMO`, `cartTotals()`).
