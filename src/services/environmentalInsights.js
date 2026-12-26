const rules = {
  temperature: {
    label: "Temperature trend",
    unit: "°C / decade",
    analyze(value) {
      if (value >= 0.5) {
        return {
          level: "high",
          title: "Strong warming signal",
          description:
            "The entered temperature trend indicates substantial warming over time.",
          action:
            "Explore heat awareness, urban shade and local adaptation planning.",
        };
      }

      if (value > 0.1) {
        return {
          level: "moderate",
          title: "Warming signal detected",
          description:
            "Temperatures show an upward trend in the selected data.",
          action:
            "Monitor long-term temperature changes and seasonal heat patterns.",
        };
      }

      if (value < -0.1) {
        return {
          level: "low",
          title: "Cooling signal detected",
          description:
            "The selected temperature data shows a cooling trend.",
          action:
            "Compare longer historical periods before drawing conclusions.",
        };
      }

      return {
        level: "low",
        title: "Relatively stable trend",
        description:
          "The entered trend shows limited temperature change.",
        action:
          "Continue monitoring long-term climate observations.",
      };
    },
  },

  aqi: {
    label: "Air quality index",
    unit: "US AQI",
    analyze(value) {
      if (value > 150) {
        return {
          level: "high",
          title: "Poor air quality",
          description:
            "The entered AQI indicates elevated air pollution.",
          action:
            "Follow local health advisories and monitor pollution updates.",
        };
      }

      if (value > 50) {
        return {
          level: "moderate",
          title: "Elevated air pollution",
          description:
            "Air quality may require additional attention.",
          action:
            "Check pollutant levels and local air quality guidance.",
        };
      }

      return {
        level: "low",
        title: "Lower pollution signal",
        description:
          "The entered AQI falls within the good range.",
        action:
          "Continue monitoring daily air quality.",
      };
    },
  },

  population: {
    label: "Population growth",
    unit: "% / year",
    analyze(value) {
      if (value >= 2) {
        return {
          level: "high",
          title: "Rapid population growth",
          description:
            "The entered growth rate indicates increasing demographic pressure.",
          action:
            "Explore sustainable infrastructure and resource planning.",
        };
      }

      if (value >= 1) {
        return {
          level: "moderate",
          title: "Growing population",
          description:
            "The population is increasing at a moderate rate.",
          action:
            "Monitor demand for water, housing and public services.",
        };
      }

      if (value < 0) {
        return {
          level: "low",
          title: "Population decline",
          description:
            "The entered data indicates a declining population.",
          action:
            "Explore demographic changes alongside resource demand.",
        };
      }

      return {
        level: "low",
        title: "Slower population growth",
        description:
          "The entered growth rate is relatively low.",
        action:
          "Continue tracking demographic trends.",
      };
    },
  },

  urban: {
    label: "Urban population",
    unit: "%",
    analyze(value) {
      if (value >= 70) {
        return {
          level: "moderate",
          title: "Highly urbanized population",
          description:
            "A large share of the population lives in urban areas.",
          action:
            "Explore urban green spaces, transport and heat adaptation.",
        };
      }

      if (value >= 40) {
        return {
          level: "moderate",
          title: "Mixed urban and rural population",
          description:
            "The entered data indicates a substantial urban population.",
          action:
            "Consider environmental planning across both urban and rural areas.",
        };
      }

      return {
        level: "low",
        title: "Lower urban population share",
        description:
          "A smaller share of the population lives in urban areas.",
        action:
          "Explore rural environmental and infrastructure challenges.",
      };
    },
  },
};

const weights = {
  temperature: 0.35,
  aqi: 0.35,
  population: 0.15,
  urban: 0.15,
};

const levelValues = {
  low: 1,
  moderate: 2,
  high: 3,
};

function isValidMetric(key, value) {
  if (!Number.isFinite(value)) return false;

  if (key === "aqi") return value >= 0 && value <= 500;
  if (key === "urban") return value >= 0 && value <= 100;
  if (key === "temperature") {
    return value >= -10 && value <= 10;
  }

  if (key === "population") {
    return value >= -20 && value <= 20;
  }

  return false;
}

export function analyzeEnvironment(metrics) {
  const insights = [];
  const recommendations = new Set();

  let weightedTotal = 0;
  let availableWeight = 0;

  Object.entries(rules).forEach(([key, rule]) => {
    const raw = metrics[key];

    if (raw === "" || raw == null) return;

    const value = Number(raw);

    if (!isValidMetric(key, value)) return;

    const result = rule.analyze(value);

    insights.push({
      id: key,
      label: rule.label,
      unit: rule.unit,
      value,
      ...result,
    });

    recommendations.add(result.action);

    weightedTotal +=
      levelValues[result.level] * weights[key];

    availableWeight += weights[key];
  });

  const hasCompleteData = insights.length === 4;

  let overall = {
    label: "Insufficient data",
    level: "unknown",
    description:
      "Enter all four metrics to generate a combined environmental signal.",
  };

  if (hasCompleteData) {
    const average = weightedTotal / availableWeight;

    if (average >= 2.3) {
      overall = {
        label: "Elevated attention",
        level: "high",
        description:
          "Several entered indicators suggest environmental challenges worth exploring.",
      };
    } else if (average >= 1.6) {
      overall = {
        label: "Mixed environmental signals",
        level: "moderate",
        description:
          "The entered indicators show a mixture of environmental signals.",
      };
    } else {
      overall = {
        label: "Lower combined signal",
        level: "low",
        description:
          "The entered indicators currently produce a lower combined educational signal.",
      };
    }
  }

  return {
    overall,
    insights,
    recommendations: [...recommendations],
    availableMetrics: insights.length,
    totalMetrics: 4,
  };
}

export const EMPTY_METRICS = {
  temperature: "",
  aqi: "",
  population: "",
  urban: "",
};

export const DEMO_METRICS = {
  temperature: "0.35",
  aqi: "120",
  population: "1.4",
  urban: "48",
};