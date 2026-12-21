# Setup

Use Node 22.13+ LTS and npm. Run npm ci, then npm run dev. Use HTTPS or localhost for camera access. To validate run npm run lint, npm test, npm run build and npx playwright test (Microsoft Edge required). The build checks the JavaScript source policy and outputs dist. Run npm run preview:java with JDK 21 to serve the build at http://127.0.0.1:4173. Set JAVA_PREVIEW=1 when running npm run e2e to test the production build with the Java server. Keep browser code in JavaScript or JSX and server code in Java.

## Catalogue maintenance

Only a trusted repository maintainer should run node import.mjs file.csv or node import.mjs file.json. Use template.csv headers or a JSON array with the same string fields. Keep leading zeros and use #RRGGBB. Verify names, codes, digital values, redistribution permission and each Berger India source URL before import. Validation checks structure, unique codes and source hostname, not authenticity. A successful import replaces src/data.json. Review git diff, test and redeploy. Demo swatches remain uncoded. Edit business in src/store.js with verified details only. Use digits with country code for WhatsApp.

## Deploy

Import arpandutta05/ColorWorld into Vercel, framework Vite, project duttacolourworld, production branch main. Alternatively run npx vercel --prod from this directory after authentication and choose duttacolourworld. Confirm the domain in project settings and update public/sitemap.xml and robots.txt if changed. Verify direct navigation to /visualizer, HTTPS camera permissions, exports, and offline reload of a previously visited catalogue.

