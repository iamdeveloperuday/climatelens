const BASE = "https://api.worldbank.org/v2";
const TTL = 6 * 60 * 60 * 1000;

const cache = new Map();
const pending = new Map();

export const INDICATORS = {
  population: "SP.POP.TOTL",
  growth: "SP.POP.GROW",
  density: "EN.POP.DNST",
  urban: "SP.URB.TOTL.IN.ZS",
};

async function request(url) {
  const response = await fetch(url);

  if (response.status === 429) {
    throw new Error("Population data is temporarily rate limited.");
  }

  if (!response.ok) {
    throw new Error("Unable to load population data.");
  }

  const json = await response.json();

  if (!Array.isArray(json)) {
    throw new Error("World Bank returned an unexpected response.");
  }

  return json[1] || [];
}

async function cached(key, loader, force = false) {
  if (pending.has(key)) return pending.get(key);

  const old = cache.get(key);

  if (!force && old && Date.now() - old.time < TTL) {
    return old.data;
  }

  const task = loader()
    .then((data) => {
      cache.set(key, {
        data,
        time: Date.now(),
      });

      return data;
    })
    .finally(() => pending.delete(key));

  pending.set(key, task);
  return task;
}

export function getCountries() {
  return cached("countries", async () => {
    const rows = await request(
      `${BASE}/country?format=json&per_page=400`
    );

    return rows
      .filter((c) => c.region?.id !== "NA")
      .map((c) => ({
        code: c.id,
        name: c.name,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
}

export function getPopulation(code, force = false) {
  return cached(
    `population-${code}`,
    async () => {
      const results = await Promise.all(
        Object.entries(INDICATORS).map(
          async ([name, indicator]) => {
            const rows = await request(
              `${BASE}/country/${code}/indicator/${indicator}?format=json&date=2015:2025&per_page=100`
            );

            return [name, rows];
          }
        )
      );

      const years = {};

      for (const [name, rows] of results) {
        for (const row of rows) {
          if (row.value == null) continue;

          const year = Number(row.date);

          years[year] ||= { year };
          years[year][name] = row.value;
        }
      }

      return Object.values(years).sort(
        (a, b) => a.year - b.year
      );
    },
    force
  );
}

export function getPopulationRanking(force = false) {
  return cached(
    "population-ranking",
    async () => {
      const rows = await request(
        `${BASE}/country/all/indicator/${INDICATORS.population}?format=json&date=2023&per_page=1000`
      );

      return rows
        .filter(
          (r) =>
            r.countryiso3code &&
            r.value != null &&
            r.country?.id &&
            r.country.id.length === 2
        )
        .map((r) => ({
          name: r.country.value,
          value: r.value,
          year: Number(r.date),
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
    },
    force
  );
}

export const formatPopulation = (value) => {
  if (!Number.isFinite(value)) return "N/A";

  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
};