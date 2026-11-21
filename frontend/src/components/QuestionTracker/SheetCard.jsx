import { FiCheckSquare } from "react-icons/fi";
import { Card, CardContent } from "../ui/card";

// Presentational only: call sites wrap this in a <Link> built from `id`.
const SheetCard = ({ id, title, description, questions }) => {
    return (
        <Card
            data-sheet-id={id}
            className="group relative flex flex-col justify-between border border-stone-300 rounded-2xl p-4 shadow-sm transition-transform duration-200 hover:scale-[1.02] md:h-[200px]"
        >
            <CardContent className="p-0 flex flex-col h-full justify-between">
                <div className="flex items-start justify-between mb-3">
                    <h4 className="text-xl font-semibold text-stone-900 group-hover:text-orange-500 transition-colors truncate">
                        {title}
                    </h4>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                    {description}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-stone-300 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <FiCheckSquare className="text-stone-600" />
                        <span>{questions ?? 0} Questions</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default SheetCard;
