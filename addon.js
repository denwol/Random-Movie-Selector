const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");

// The list to pick from. Default: Discover > Movies > Popular (Cinemeta).
// To use another list, set CATALOG_URL to its address without ".json".
const SOURCE =
  process.env.CATALOG_URL || "https://v3-cinemeta.strem.io/catalog/movie/top";

const GENRES = [
  "Action", "Adventure", "Animation", "Biography", "Comedy", "Crime",
  "Documentary", "Drama", "Family", "Fantasy", "History", "Horror",
  "Mystery", "Romance", "Sci-Fi", "Sport", "Thriller", "War", "Western",
];

const builder = new addonBuilder({
  id: "community.randommovie",
  version: "1.0.0",
  name: "Random Movie Night",
  description: "Picks one random movie for you to watch.",
  resources: ["catalog"],
  types: ["movie"],
  idPrefixes: ["tt"],
  catalogs: [
    {
      type: "movie",
      id: "random-pick",
      name: "Tonight's Random Pick",
      extra: [{ name: "genre", options: GENRES }],
    },
  ],
});

async function fetchList(genre, skip) {
  const extras = [];
  if (genre) extras.push(`genre=${encodeURIComponent(genre)}`);
  if (skip) extras.push(`skip=${skip}`);
  const path = extras.length ? `/${extras.join("&")}` : "";

  const res = await fetch(`${SOURCE}${path}.json`);
  if (!res.ok) throw new Error(`List request failed: ${res.status}`);
  return (await res.json()).metas || [];
}

builder.defineCatalogHandler(async ({ extra = {} }) => {
  // Start at a random depth so you don't only get the top titles.
  const skip = Math.floor(Math.random() * 300);
  let movies = await fetchList(extra.genre, skip).catch(() => []);
  if (!movies.length) movies = await fetchList(extra.genre, 0);

  const pick = movies[Math.floor(Math.random() * movies.length)];

  // No caching, so Stremio can ask for a fresh pick.
  return { metas: pick ? [pick] : [], cacheMaxAge: 0 };
});

serveHTTP(builder.getInterface(), { port: process.env.PORT || 7001 });
