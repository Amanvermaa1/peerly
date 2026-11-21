import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import SheetCard from "./SheetCard";
import axios from "axios";
import { Link } from "react-router-dom";
import { Input } from "../ui/input";

const Explore = () => {
    const [search, setSearch] = useState("");
    const [sheets, setSheets] = useState([]);

    // Function to fetch sheets
    const fetchSheets = async () => {
        try {
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/sheets`);
            setSheets(Array.isArray(response.data?.data) ? response.data.data : []);
        } catch (error) {
            console.error("Error fetching sheets:", error);
            setSheets([]);
        }
    };

    useEffect(() => {
        fetchSheets();
    }, []);

    const filteredSheets = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return sheets;
        return sheets.filter((sheet) =>
            [sheet.title, sheet.description].some((field) =>
                typeof field === "string" && field.toLowerCase().includes(query)
            )
        );
    }, [sheets, search]);

    return (
        <div className="flex flex-col m-4 w-full h-full gap-8 no-scrollbar relative">
            <div className="flex flex-col">
                <h3 className="text-2xl font-semibold text-stone-900 dark:text-darkText-300">
                    Track Coding Sheets in One Place
                </h3>
                <p className="text-sm text-stone-600 dark:text-darkText-400">
                    Choose from 30+ structured coding paths
                </p>
            </div>

            <div className="relative w-full max-w-[26rem]">
                <Search className="absolute w-5 h-5 text-stone-700 right-3 top-1/2 -translate-y-1/2" />
                <Input
                    type="text"
                    placeholder="Search any coding sheet"
                    aria-label="Search coding sheets"
                    className="w-full p-2 pr-10 text-stone-900 bg-beige-50 border shadow-sm dark:border-darkBorder-700 dark:bg-dark-900 dark:text-white"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* All Sheets Section */}
            <div className="flex flex-col gap-2">
                <h2 className="text-lg font-medium text-stone-600 dark:text-darkText-400">
                    All Sheets {search && `(${filteredSheets.length})`}
                </h2>
                {filteredSheets.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                        {filteredSheets.map((sheet) => {
                            const sheetId = sheet.id || sheet._id;
                            return (
                                <Link key={sheetId} to={`/question-tracker/explore/sheet/${sheetId}`}>
                                    <SheetCard
                                        id={sheetId}
                                        title={sheet.title}
                                        description={sheet.description}
                                        questions={Array.isArray(sheet.questions) ? sheet.questions.length : 0}
                                    />
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-sm text-stone-600">No sheets found{search ? " for your search." : "."}</p>
                )}
            </div>
        </div>
    );
};

export default Explore;
