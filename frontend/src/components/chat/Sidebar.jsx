const Sidebar = ({ setActiveGroup, activeGroup }) => {
  const groups = [
    "Web Development",
    "App Development",
    "AR VR",
    "React JS",
    "MERN Stack",
    "Block Chain",
    "AI ML Technology",
  ];

  return (
    <div className="bg-beige-50 rounded-lg text-secondary w-1/4 p-4 border-r border-muted font-bold">
      <h2 className="text-stone-900 text-xl font-semibold mb-4">Groups</h2>
      <ul>
        {groups.map((group) => {
          const name = group.trim();
          const isActive = name === activeGroup;
          return (
            <li
              key={name}
              aria-current={isActive ? "true" : undefined}
              className={`mb-2 p-2 rounded cursor-pointer transition duration-200 border-b border-b-stone-300 ${
                isActive
                  ? "bg-amber-600 text-white ring-1 ring-amber-600"
                  : "text-stone-700 hover:bg-primary hover:text-white"
              }`}
              onClick={() => setActiveGroup(name)}
            >
              {name}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default Sidebar;
