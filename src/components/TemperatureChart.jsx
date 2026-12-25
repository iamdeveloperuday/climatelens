import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from "chart.js";

import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler
);

export default function TemperatureChart({ history = [] }) {
  if (!history.length) {
    return (
      <div className="h-64 flex items-center justify-center text-zinc-500">
        Temperature data unavailable
      </div>
    );
  }

  const chartData = {
    labels: history.map((item) => item.time.slice(11, 16)),

    datasets: [
      {
        label: "Temperature",
        data: history.map((item) => item.temperature),

        borderColor: "#89E900",

        backgroundColor: (context) => {
          const { chart } = context;
          const { ctx, chartArea } = chart;

          if (!chartArea) return "transparent";

          const gradient = ctx.createLinearGradient(
            0,
            chartArea.top,
            0,
            chartArea.bottom
          );

          gradient.addColorStop(0, "rgba(137,233,0,0.25)");
          gradient.addColorStop(1, "rgba(137,233,0,0)");

          return gradient;
        },

        fill: true,
        tension: 0.4,
        borderWidth: 2,

        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: "#89E900",
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,

    interaction: {
      mode: "index",
      intersect: false,
    },

    plugins: {
      legend: {
        display: false,
      },

      tooltip: {
        backgroundColor: "#18181b",
        titleColor: "#ffffff",
        bodyColor: "#89E900",
        padding: 12,

        callbacks: {
          label: (context) =>
            `${context.parsed.y}°C`,
        },
      },
    },

    scales: {
      x: {
        grid: {
          display: false,
        },

        ticks: {
          color: "#71717a",
          maxTicksLimit: 7,
        },
      },

      y: {
        grid: {
          color: "rgba(255,255,255,0.05)",
        },

        ticks: {
          color: "#71717a",

          callback: (value) => `${value}°`,
        },
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Line data={chartData} options={options} />
    </div>
  );
}