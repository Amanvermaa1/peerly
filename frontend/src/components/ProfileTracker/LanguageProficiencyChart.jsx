import {
  ResponsiveContainer,
  BarChart,
  XAxis,
  YAxis,
  Bar,
  Tooltip,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

// Color mapping for different languages
const colorMap = {
  JavaScript: "#facc15", // Yellow
  Java: "#047857",       // Blue
  Python: "#34d399",     // Green
  CSS: "#10b981",
  HTML: "#ef4444",
};

export default function LanguageProficiencyChart({ data }) {
  const formattedData = (Array.isArray(data) ? data : [])
    .map((item) => ({
      language: item?.language,
      value: Number(item?.percentage) || 0,
      color: colorMap[item?.language] || "#d97706",
    }))
    .filter((item) => item.language && item.value > 0);

  return (
    <Card className="bg-beige-50 border border-stone-200 rounded-2xl shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold text-stone-700">
          Language Proficiency
        </CardTitle>
        <p className="text-sm text-stone-700">
          Based on GitHub activity
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* BAR */}
        <div className="bg-beige-50 border border-stone-200 rounded-xl p-3">
          <ResponsiveContainer width="100%" height={60}>
            <BarChart
              layout="vertical"
              data={[
                {
                  name: "Languages",
                  ...formattedData.reduce(
                    (acc, cur) => ({ ...acc, [cur.language]: cur.value }),
                    {}
                  ),
                },
              ]}
            >
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
                contentStyle={{
                  backgroundColor: "#faf8f4",
                  border: "1px solid #faf8f4",
                  borderRadius: "8px",
                  color: "#e5e7eb",
                  fontSize: "12px",
                }}
              />
              {formattedData.map((entry, index) => (
                <Bar
                  key={index}
                  dataKey={entry.language}
                  stackId="1"
                  barSize={18}
                  radius={[6, 6, 6, 6]}
                >
                  <Cell fill={entry.color} />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* LEGEND */}
        <div className="flex flex-wrap gap-4">
          {formattedData.map((item, index) => (
            <div
              key={index}
              className="flex items-center gap-2 bg-beige-50 border border-stone-200 rounded-lg px-3 py-1.5"
            >
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm text-stone-700 font-medium">
                {item.language}
              </span>
              <span className="text-sm text-stone-700">
                {item.value}%
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
