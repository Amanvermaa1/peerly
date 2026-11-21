import { Link } from "react-router-dom";
import {
  ListChecks,
  Flame,
  Target,
  PieChart,
  TrendingUp,
  Award,
} from "lucide-react";

const features = [
  {
    title: "See cumulative questions solved",
    icon: <ListChecks className="w-10 h-10 text-emerald-700" />,
  },
  {
    title: "Track your streak across platforms",
    icon: <Flame className="w-10 h-10 text-orange-400" />,
  },
  {
    title: "Identify strengths and areas to improve",
    icon: <Target className="w-10 h-10 text-amber-700" />,
  },
  {
    title: "Get a classification of problems solved",
    icon: <PieChart className="w-10 h-10 text-green-400" />,
  },
  {
    title: "Monitor your contest ratings over time",
    icon: <TrendingUp className="w-10 h-10 text-emerald-700" />,
  },
  {
    title: "Showcase your achievements",
    icon: <Award className="w-10 h-10 text-yellow-400" />,
  },
];

const CodingPortfolio = () => {
  return (
    <section className="mt-4 flex flex-col items-center justify-center w-full px-4 md:px-10 lg:px-16 gap-6">
      <div className="flex flex-col items-center w-full text-center md:text-left md:items-start gap-4">
        <h3 className="text-3xl font-semibold text-center md:text-start md:text-5xl dark:text-white">
          Your <span className="text-orange-500">All-in-One </span>Coding Portfolio
        </h3>

        <div className="flex flex-wrap gap-4">
          <Link to="/profile" className="font-semibold text-emerald-700 hover:underline">
            Try Profile Tracker →
          </Link>
          <Link to="/question-tracker" className="font-semibold text-orange-500 hover:underline">
            Try Question Tracker →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {features.map(({ title, icon }) => (
          <div
            key={title}
            className="flex flex-col items-center gap-4 p-6 text-center bg-stone-100 border dark:bg-darkBox-800 dark:border-darkBorder-700 rounded-lg shadow-md overflow-hidden"
          >
            {icon}
            <h4 className="text-lg font-medium dark:text-white">{title}</h4>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CodingPortfolio;
