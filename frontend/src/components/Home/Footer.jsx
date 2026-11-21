import { Link } from "react-router-dom";
import { Compass, Github, Linkedin, Twitter } from "lucide-react";

const linkGroups = [
  {
    title: "Product",
    links: [
      ["Features", "/"],
      ["Events", "/event-tracker"],
      ["Community", "/community"],
    ],
  },
  {
    title: "Career",
    links: [
      ["Question Tracker", "/question-tracker"],
      ["Roadmap", "/roadmap"],
      ["AI Interview", "/ainterview"],
    ],
  },
  {
    title: "Resources",
    links: [
      ["Learn", "/ytcontent"],
      ["Guide", "/chat"],
      ["Contribute", "/opensource"],
    ],
  },
];

const Footer = () => (
  <footer className="border-t border-beige-200 bg-beige-100">
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-leaf-600 text-white">
              <Compass size={20} />
            </span>
            <span className="text-lg font-bold text-stone-900">
              Campus<span className="text-leaf-700">Compass</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-600">
            Navigate your future — track progress, find opportunities, and grow
            your career with confidence.
          </p>
          <div className="mt-5 flex gap-3">
            {[
              ["GitHub", Github, "https://github.com"],
              ["Twitter", Twitter, "https://twitter.com"],
              ["LinkedIn", Linkedin, "https://linkedin.com"],
            ].map(([label, Icon, href]) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="grid h-9 w-9 place-items-center rounded-lg border border-beige-200 text-stone-500 transition hover:border-leaf-600 hover:bg-leaf-100 hover:text-leaf-700"
              >
                <Icon size={17} />
              </a>
            ))}
          </div>
        </div>

        {linkGroups.map((group) => (
          <div key={group.title}>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-stone-900">
              {group.title}
            </h3>
            <ul className="space-y-2.5">
              {group.links.map(([label, to]) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="text-sm text-stone-600 transition hover:text-leaf-700"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-beige-200 pt-8 text-sm text-stone-500 md:flex-row">
        <p>© {new Date().getFullYear()} Peerly. All rights reserved.</p>
        <p className="flex items-center gap-2">
          Built for students, with <span className="text-rose-600">♥</span>
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
