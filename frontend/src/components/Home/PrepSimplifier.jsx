import { Link } from "react-router-dom";
import { LayoutDashboard, BookOpenCheck, StickyNote } from "lucide-react";

const PrepSimplifier = () => {
    const features = [
        {
            title: "My Workspace",
            description: "Tag & filter questions for easy organization",
            icon: <LayoutDashboard className="w-10 h-10 text-emerald-700" />,
            link: "/question-tracker/workspace",
        },
        {
            title: "Sheet Tracker",
            description: "Track all coding sheets in one place",
            icon: <BookOpenCheck className="w-10 h-10 text-orange-400" />,
            link: "/question-tracker/mySheets",
        },
        {
            title: "Enhanced Notes",
            description: "Add detailed notes to questions easily.",
            icon: <StickyNote className="w-10 h-10 text-amber-700" />,
            link: "/question-tracker/notes",
        },
    ];

    return (
        <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="text-center md:text-left">
                <h3 className="text-4xl md:text-5xl font-bold text-stone-900 leading-tight">
                    Simplify Your Prep
                </h3>
                <p className="mt-4 text-lg text-stone-600 dark:text-stone-700 max-w-2xl mx-auto md:mx-0">
                    Say goodbye to last-minute stress. Track all your questions and notes in one place for easy review and revision.
                </p>
                <Link to="/question-tracker" className="mt-4 inline-block text-lg font-semibold text-emerald-700 hover:underline">
                    Try Question Tracker →
                </Link>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-8">
                {features.map((feature) => (
                    <Link key={feature.link} to={feature.link}>
                        <div className="flex flex-col items-center bg-beige-50 text-stone-900 p-6 rounded-xl shadow-lg dark:shadow-stone-200 transition-transform transform hover:scale-105 cursor-pointer">
                            {feature.icon}
                            <h4 className="text-lg font-semibold text-stone-900 mt-4">{feature.title}</h4>
                            <p className="text-sm text-stone-700 text-center mt-2">
                                {feature.description}
                            </p>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default PrepSimplifier;
