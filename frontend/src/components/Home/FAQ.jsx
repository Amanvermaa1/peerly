import { useState } from "react";

const faqs = [
  {
    question: "How can I change my profile name?",
    answer:
      "Open the Edit Profile page from your account menu, update your name in the form, and click Save Changes. Your display name is updated across Peerly.",
  },
  {
    question: "Why am I seeing a warning and unable to fetch my profile handle?",
    answer:
      "This usually means one of the following:\n- The username you entered is incorrect.\n- The platform is temporarily unavailable.\n- Your profile data (for example, LeetCode submission history) is set to private.\nDouble-check the handle and try again in a few minutes.",
  },
  {
    question: "Which coding platforms are supported?",
    answer:
      "Peerly currently supports LeetCode, Codeforces, and GitHub. GeeksforGeeks support is coming soon.",
  },
  {
    question: "How do I connect my coding profiles from different platforms?",
    answer:
      "After signing up, go to Edit Profile and add your usernames for the platforms you use. Then open Profile Tracker to view stats for each connected platform.",
  },
  {
    question: "What should I do if my LeetCode profile fails to load?",
    answer:
      "Make sure your LeetCode submission history is public: open LeetCode → Edit Profile → Privacy → Display my submission history → Yes → Save. Then use the Refresh button on your Peerly profile page.",
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <div className="max-w-4xl mx-auto px-4 py-20">
      <h2 className="text-3xl font-bold leading-10 tracking-tight text-center text-stone-900 dark:text-white md:text-4xl lg:text-5xl">
        Frequently Asked Questions
      </h2>
      <div className="mt-10 space-y-4">
        {faqs.map((faq, index) => (
          <div key={index} className="pb-4 border-b border-stone-300">
            <div
              className="flex items-center justify-between p-2 font-medium cursor-pointer sm:text-lg"
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
            >
              <span className="font-[500] dark:text-darkText-400">{faq.question}</span>
              <span className="text-stone-900 dark:text-darkText-500">
                {openIndex === index ? "−" : "+"}
              </span>
            </div>
            <div
              className={`px-2 overflow-hidden dark:text-darkText-500 transition-all duration-300 ${
                openIndex === index ? "h-auto opacity-100" : "h-0 opacity-0"
              }`}
            >
              <p className="p-2 text-stone-800 dark:text-darkText-500 whitespace-pre-line">
                {faq.answer}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
