# EcoCheck

EcoCheck scores a product using the answers submitted in its Greenwashing Checker. The result includes a grade, score, and explanation; users can optionally save the original answers and result to the Product Database.

## Data and privacy

This project is a static GitHub Pages site and does not have a server-side database or user accounts. Saved assessments are stored in the current browser's `localStorage`; they are not sent to EcoCheck or shared with other visitors. Users can export their saved records as JSON. Clearing browser storage removes them.

The score is a checklist-based estimate, not independent research or verification of a product's claims. The starter product catalog is retained in `data.js` for reference but is not loaded by the current application.

## Run locally

Serve this directory with any static web server and open `index.html`. For example:

```sh
python3 -m http.server 8000
```
