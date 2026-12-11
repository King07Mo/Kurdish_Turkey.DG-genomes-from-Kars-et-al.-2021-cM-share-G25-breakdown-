# Kurdish (Turkey) ancestry, G25 calculator and shared cM

Made by **King Mo** (Discord: portgas_d_mo).

A static website: no server code. Everything (G25 fits, shared cM matching) runs in the visitor's browser,
and uploaded DNA files and pasted coordinates are never sent anywhere.

## Host it for free

**GitHub Pages**
1. Create a new public repository on github.com.
2. Upload every file and the `data` folder from this zip (Add file > Upload files).
3. Settings > Pages > Source: "Deploy from a branch", branch `main`, folder `/ (root)`. Save.
4. Your site appears at `https://<your-username>.github.io/<repo-name>/` after a minute or two.

**Netlify** (no account setup beyond sign-in): go to app.netlify.com/drop and drag this whole folder onto the page.

**Cloudflare Pages**: Workers & Pages > Create > Pages > Upload assets, then drop the folder.

Opening `index.html` by double-clicking it will not work (browsers block loading the data files from disk);
it has to be served by one of the hosts above, or locally with `python -m http.server`.

## Files
- `index.html`, `style.css`, `kd.css`, `app.js`, `dash.js`, `d3.min.js` — the page
- `data/` — period results (CSV), the four G25 calculator source lists, the samples' G25 coordinates,
  and the compressed reference genotypes used for shared cM (about 23 MB)

Sample data: Kurdish_Turkey.DG genomes from Kars et al. 2021. Relationship ranges: Shared cM Project v4.
