import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
import SheetCard from "./SheetCard";
import axios from "axios";

const MySheets = () => {
    const user = useSelector((state) => state.auth.user);
    const navigate = useNavigate();
    const userId = user?._id || user?.id;
    const [sheets, setSheets] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) {
            setSheets([]);
            setLoading(false);
            return;
        }

        let cancelled = false;
        axios.get(`${import.meta.env.VITE_API_URL}/api/sheets/followed/list`)
            .then(({ data }) => {
                if (!cancelled) {
                    setSheets(Array.isArray(data?.data) ? data.data : []);
                }
            })
            .catch(() => {
                if (!cancelled) setSheets([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => { cancelled = true; };
    }, [userId]);

    if (!user || !userId) {
        return <h3 className="text-2xl font-semibold text-center">Please log in to view your sheets.</h3>;
    }

    return (
        <section className="w-full md:mb-10 md:p-4">
            <h3 className="text-2xl font-semibold text-stone-900">My Sheets</h3>
            <p className="text-sm text-stone-600">Based on your personal and followed sheets</p>

            <h4 className="text-xl font-medium text-stone-600 mt-4">Followed Sheets</h4>

            {loading ? (
                <p className="text-stone-600">Loading sheets...</p>
            ) : sheets.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {sheets.map((sheet) => {
                        const sheetId = sheet.id || sheet._id;
                        return (
                            <Link key={sheetId} to={`/question-tracker/explore/sheet/${sheetId}`}>
                                <SheetCard
                                    id={sheetId}
                                    title={sheet.title}
                                    description={sheet.description}
                                    questions={sheet.totalQuestions ?? (Array.isArray(sheet.questions) ? sheet.questions.length : 0)}
                                />
                            </Link>
                        );
                    })}
                </div>
            ) : (
                <div className="p-4 font-semibold text-stone-900 bg-beige-50 border rounded-lg shadow">
                    <h3>No Sheets Followed</h3>
                    <p className="text-sm text-stone-600">Get started by following a sheet</p>
                    <Button className="mt-4" onClick={() => navigate("/question-tracker/explore")}>
                        Explore
                    </Button>
                </div>
            )}
        </section>
    );
};

export default MySheets;
