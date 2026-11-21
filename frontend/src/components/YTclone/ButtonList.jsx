import { useDispatch, useSelector } from "react-redux";
import { setcategory } from "../../Features/Auth/storeSlices";

const ButtonList = () => {
  const active = useSelector((store) => store.app.category);
  const dispatch = useDispatch();

  const buttonlist = [
    "All",
    "JavaScript",
    "Java",
    "ReactJS",
    "Coder",
    "DSA",
    "Hacking",
    "MERN",
    "Internship",
  ];

  const videoByTag = (tag) => {
    if (active !== tag) dispatch(setcategory(tag));
  };

  return (
    <div className="flex gap-2 overflow-x-auto py-3 px-1 scrollbar-hide">
      {buttonlist.map((name) => (
        <button
          key={name}
          onClick={() => videoByTag(name)}
          aria-pressed={active === name}
          className={`
            whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition
            ${active === name ? "bg-emerald-700 text-white shadow" : "bg-beige-50 text-stone-700 hover:bg-beige-50"}
          `}
        >
          {name}
        </button>
      ))}
    </div>
  );
};

export default ButtonList;
