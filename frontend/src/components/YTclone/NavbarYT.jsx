import { useState } from "react";
import { IoSearchSharp } from "react-icons/io5";
import { useDispatch } from "react-redux";
import { setcategory } from "../../Features/Auth/storeSlices";

const NavbarYT = () => {
  const [input, setInput] = useState("");
  const dispatch = useDispatch();

  const searchbtn = () => {
    if (!input.trim()) return;
    dispatch(setcategory(input));
    setInput("");
  };

  return (
    <div className="w-full flex justify-center">
      <div className="flex w-full max-w-2xl gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && searchbtn()}
          type="text"
          placeholder="Search videos..."
          className="
            flex-1 px-4 py-2 rounded-xl
            bg-beige-50 border border-stone-200
            text-stone-700 placeholder-stone-700
            outline-none focus:ring-2 focus:ring-emerald-600
          "
        />
        <button
          onClick={searchbtn}
          className="
            px-4 rounded-xl
            bg-emerald-700 hover:bg-emerald-700
            flex items-center justify-center
            transition
          "
        >
          <IoSearchSharp size={20} className="text-white" />
        </button>
      </div>
    </div>
  );
};

export default NavbarYT;
