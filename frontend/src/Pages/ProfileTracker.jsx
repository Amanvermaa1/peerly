import  { useState } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { Card } from "../components/ui/card";
import { FaChevronUp, FaExternalLinkAlt } from "react-icons/fa";
import { SiLeetcode, SiGithub, SiCodeforces } from "react-icons/si";

/* Platform Icons — GeeksforGeeks is coming soon and has no route yet. */
const platformIcons = {
  leetcode: <SiLeetcode className="w-5 h-5 text-yellow-400" />,
  github: <SiGithub className="w-5 h-5 text-stone-700" />,
  codeforces: <SiCodeforces className="w-5 h-5 text-emerald-700" />,
};

const SUPPORTED_PLATFORMS = Object.keys(platformIcons);

const ProfileTracker = () => {
  const [isOpen, setIsOpen] = useState(true);
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const handlePlatformClick = (platform, username) => {
    if (username?.trim()) {
      navigate(`/profile/${platform}`);
    }
  };

  return (
    <div className="min-h-screen pt-20 bg-stone-50 text-stone-700 p-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

        {/* SIDEBAR */}
        <div className="flex flex-col gap-6">

          {/* PROFILE CARD */}
          <Card className="bg-gradient-to-br from-emerald-800 to-emerald-700 border-none rounded-2xl p-6 flex flex-col items-center gap-3 shadow-lg">
            <img
              src={"/dev.png"}
              alt="Profile"
              className="w-20 h-20 rounded-full border-4 border-white/70 object-cover"
            />
            <h2 className="text-lg font-semibold text-stone-900">
              {user?.name || "User"}
            </h2>
            <p className="text-xs text-stone-900/70">
              Competitive Profile Tracker
            </p>
          </Card>

          {/* PLATFORMS */}
          <Card className="bg-beige-50 border border-stone-200 rounded-2xl p-4 shadow-md">
            <div
              className="flex items-center justify-between cursor-pointer bg-beige-50 hover:bg-beige-50 p-3 rounded-xl transition"
              onClick={() => setIsOpen((prev) => !prev)}
            >
              <span className="font-semibold text-stone-700">
                Platforms
              </span>
              <FaChevronUp
                className={`text-stone-700 transition-transform duration-300 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </div>

            {isOpen && (
              <div className="mt-4 flex flex-col gap-2">
                {Object.entries(user?.platforms || {})
                  .filter(([platform, username]) => SUPPORTED_PLATFORMS.includes(platform) && username?.trim())
                  .map(([platform, username]) => (
                    <div
                      key={platform}
                      onClick={() =>
                        handlePlatformClick(platform, username)
                      }
                      className="text-stone-900 flex items-center justify-between p-3 rounded-xl bg-beige-50 hover:bg-beige-50 cursor-pointer transition border border-stone-200"
                    >
                      <div className="flex items-center gap-3">
                        {platformIcons[platform]}
                        <span className="capitalize text-sm font-medium">
                          {platform}
                        </span>
                      </div>
                      <FaExternalLinkAlt className="w-4 h-4 text-stone-700" />
                    </div>
                  ))}
              </div>
            )}
          </Card>
        </div>

        {/* MAIN CONTENT */}
        <div className="md:col-span-3 bg-beige-50 border border-stone-200 rounded-2xl p-6 shadow-lg">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default ProfileTracker;
