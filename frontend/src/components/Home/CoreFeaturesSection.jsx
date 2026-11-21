import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Brain, Trophy, FileText, Users, BarChart3, Rocket } from "lucide-react";

const features = [
  {
    icon: <Brain size={28} />,
    title: "AI Career Mentor",
    description: "Personalized guidance powered by your coding profiles and resume data.",
    to: "/chat",
  },
  {
    icon: <Trophy size={28} />,
    title: "AI Interview Simulator",
    description: "Practice realistic interview scenarios with instant performance feedback.",
    to: "/ainterview",
  },
  {
    icon: <FileText size={28} />,
    title: "Resume Analyzer",
    description: "Get ATS score, improvement suggestions, and optimization tips.",
    to: "/resume",
  },
  {
    icon: <BarChart3 size={28} />,
    title: "Progress Tracker",
    description: "Monitor your LeetCode, GitHub, and coding growth in one dashboard.",
    to: "/profile",
  },
  {
    icon: <Users size={28} />,
    title: "Community Hub",
    description: "Connect with peers, share activities, and grow together.",
    to: "/community",
  },
  {
    icon: <Rocket size={28} />,
    title: "Leaderboard",
    description: "Compete with others and stay motivated through rankings.",
    to: "/leaderboard",
  },
];

const CoreFeaturesSection = () => {
  return (
    <section className="relative py-24 px-6">
      <div className="max-w-6xl mx-auto text-center mb-16">
        <h2 className="text-4xl md:text-5xl font-bold text-stone-900">
          Everything You Need To{" "}
          <span className="text-amber-700">Crack Placements</span>
        </h2>
        <p className="text-stone-700 mt-4 max-w-2xl mx-auto">
          Peerly is your all-in-one career command center —
          track progress, optimize resume, practice interviews, and
          grow smarter with AI.
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {features.map((feature) => (
          <Link key={feature.to} to={feature.to} className="block">
            <motion.div
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.3 }}
              className="group relative h-full bg-beige-50/80 backdrop-blur-xl border border-stone-200 rounded-2xl p-8 shadow-lg hover:border-amber-600/50 transition-all"
            >
              <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-amber-600/20 text-amber-700 mb-6 group-hover:bg-amber-600/20 transition">
                {feature.icon}
              </div>

              <h3 className="text-xl font-semibold text-stone-900 mb-3">{feature.title}</h3>
              <p className="text-stone-700 text-sm leading-relaxed">{feature.description}</p>

              <div className="absolute inset-0 rounded-2xl bg-amber-600/10 opacity-0 group-hover:opacity-100 transition-all" />
            </motion.div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default CoreFeaturesSection;
