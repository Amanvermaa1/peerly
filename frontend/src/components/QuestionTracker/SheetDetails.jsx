import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { PiBookmarkFill } from "react-icons/pi";
import { Button } from "../ui/button";
import DropdownTable from "./DropdownTable";
import axios from "axios";
import { PieChart, Pie, Cell } from "recharts";
import { useSelector } from "react-redux";

const COLORS = ["#16a34a", "#e5e7eb"]; // Green (Completed), Gray (Remaining)

const getId = (value) => value?.id || value?._id || value?.sheet_id?._id || value?.sheet_id || value;

const SheetDetails = () => {
    const { id: sheetId } = useParams();
    const { user } = useSelector((state) => state.auth);
    const [isFollowing, setIsFollowing] = useState(false);
    const [sheetQuestions, setSheetQuestions] = useState([]);
    const [completed, setCompleted] = useState(0);
    const [total, setTotal] = useState(0);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(true);

    // Follow state comes from the user's sheets in Redux when available.
    useEffect(() => {
        const followed = (Array.isArray(user?.sheets) ? user.sheets : []).some(
            (entry) => String(getId(entry)) === String(sheetId)
        );
        setIsFollowing(followed);
    }, [user, sheetId]);

    const fetchSheetQuestions = useCallback(async () => {
        if (!sheetId) {
            setLoading(false);
            return;
        }
        try {
            const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/sheets/details`, {
                sheetId,
            });
            const data = response.data || {};
            setTotal(Number(data.totalquestion) || 0);
            setCompleted(Number(data.totalsolved) || 0);
            setDescription(data.description || "");
            setTitle(data.title || "Coding sheet");
            setSheetQuestions(Array.isArray(data.data) ? data.data : []);
            if (typeof data.isFollowing === "boolean") setIsFollowing(data.isFollowing);
        } catch (error) {
            console.error("Error fetching data:", error);
            setSheetQuestions([]);
        } finally {
            setLoading(false);
        }
    }, [sheetId]);

    useEffect(() => {
        fetchSheetQuestions();
    }, [fetchSheetQuestions]);

    const handleFollow = async () => {
        try {
            const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/sheets/follow`, {
                sheetId,
            });
            // Only flip the UI after a successful request; use the returned user when possible.
            const returnedUser = response.data?.user;
            if (Array.isArray(returnedUser?.sheets)) {
                setIsFollowing(
                    returnedUser.sheets.some((entry) => String(getId(entry)) === String(sheetId))
                );
            } else {
                setIsFollowing((prev) => !prev);
            }
        } catch (error) {
            console.error("Error following sheet:", error);
        }
    };

    const remaining = Math.max(total - completed, 0);
    const data = [
        { name: "Completed", value: completed },
        { name: "Remaining", value: remaining },
    ];

    if (loading) {
        return <p className="p-4 text-sm text-stone-600">Loading sheet…</p>;
    }

    return (
        <div>
            <header className="w-full flex flex-col md:flex-row justify-between px-4 py-4 bg-beige-50 border md:rounded-t-md shadow-sm">
                <div className="w-full md:w-3/4 flex flex-col gap-2">
                    <h2 className="text-2xl md:text-4xl font-semibold text-stone-900">{title}</h2>
                    <p className="text-stone-600 text-sm">{description}</p>

                    <Button
                        variant="outline"
                        className={`flex items-center gap-2 text-sm font-medium mt-2 ${isFollowing ? "border-green-500 text-green-600" : ""}`}
                        onClick={handleFollow}
                    >
                        <PiBookmarkFill className="text-orange-500" size={18} />
                        {isFollowing ? "Following" : "Follow"}
                    </Button>
                </div>

                <div className="w-full md:w-1/4 flex justify-center md:justify-end">
                    <div className="relative w-[120px] md:w-[160px] flex flex-col items-center">
                        <PieChart width={120} height={120}>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={50}
                                fill="#047857"
                                paddingAngle={2}
                                dataKey="value"
                                stroke="none"
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                        </PieChart>

                        <div className="absolute top-[40%] transform -translate-y-1/2 w-fit text-lg font-bold text-stone-900">
                            <div className="flex flex-col text-center">
                                <span className="text-2xl">{completed}</span>
                                <hr className="w-10 border-stone-300 mx-auto" />
                                <span className="text-xl text-stone-600">{total}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <div className="p-4">
                <DropdownTable topics={sheetQuestions} sheetId={sheetId} />
            </div>
        </div>
    );
};

export default SheetDetails;
