import { Link } from 'react-router-dom';
import Calendar from '../components/QuestionTracker/Calendar';

function EventTracker() {
    return (
        <div className="flex flex-col pt-20 justify-center bg-stone-50 min-h-screen">
            <div className="w-full max-w-6xl mx-auto px-4">
                <div className="flex justify-end mb-2">
                    <Link
                        to="/events/new"
                        className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                        Add event
                    </Link>
                </div>
                <Calendar />
            </div>
        </div>
    );
}

export default EventTracker;
