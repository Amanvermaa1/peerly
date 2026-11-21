// DEPRECATED: legacy/unreachable component. The active difficulty view is
// ProfileTracker/Stats.jsx; active GitHub stats come from /api/profile/github.
// This is now a purely presentational summary and makes no network requests.
const DSAStats = ({ easy = 0, medium = 0, hard = 0 }) => {
    const items = [
        { label: "Easy", value: easy, color: "text-green-600" },
        { label: "Medium", value: medium, color: "text-yellow-600" },
        { label: "Hard", value: hard, color: "text-red-600" },
    ];

    return (
        <div className="p-4 bg-beige-50 border rounded-lg shadow-sm">
            <h2 className="text-stone-600 font-semibold text-center mb-4">Problems Solved</h2>
            <div className="grid grid-cols-3 gap-4">
                {items.map(({ label, value, color }) => (
                    <div key={label} className="text-center">
                        <p className="text-sm text-stone-600">{label}</p>
                        <p className={`text-4xl font-extrabold ${color}`}>{value || 0}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default DSAStats;
