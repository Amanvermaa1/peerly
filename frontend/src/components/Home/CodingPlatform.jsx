import { Link } from "react-router-dom";
import { SiLeetcode, SiGithub, SiCodeforces } from "react-icons/si";

const platforms = [
  { name: "LeetCode", icon: <SiLeetcode className="w-10 h-10 text-yellow-400" />, route: "/profile/leetcode" },
  { name: "GitHub", icon: <SiGithub className="w-10 h-10 text-stone-700" />, route: "/profile/github" },
  { name: "Codeforces", icon: <SiCodeforces className="w-10 h-10 text-emerald-700" />, route: "/profile/codeforces" },
];

const CodingPlatform = () => {
  return (
    <section className="relative z-0 flex flex-col items-center justify-center w-full gap-8 md:mt-10 px-4">
      <div className="hidden dark:block absolute z-[-10] left-0 lg:w-72 top-10 w-0 lg:h-72 h-0 bg-orange-500 rounded-full opacity-10 blur-[120px]" />
      <div className="hidden dark:block absolute z-[-10] right-0 lg:w-72 top-40 w-0 lg:h-72 h-0 bg-orange-500 rounded-full opacity-10 blur-[120px]" />

      <div className="flex flex-col gap-2 text-center">
        <h3 className="text-3xl font-semibold dark:text-white sm:text-5xl">
          Your Favourite Coding Platforms
        </h3>
        <p className="text-center font-[550] text-darkText-400 sm:text-xl md:text-3xl">
          Brought together in Peerly to simplify your coding journey
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-4 md:gap-8">
        {platforms.map(({ name, icon, route }) => (
          <Link
            key={name}
            to={route}
            className="flex flex-col items-center gap-3 w-36 p-6 rounded-2xl bg-beige-50/90 border border-stone-200 hover:border-orange-500/60 transition"
          >
            {icon}
            <span className="text-sm font-medium text-stone-700">{name}</span>
          </Link>
        ))}
      </div>

      <Link to="/profile" className="text-orange-500 font-semibold hover:underline">
        Track your profiles →
      </Link>
    </section>
  );
};

export default CodingPlatform;
