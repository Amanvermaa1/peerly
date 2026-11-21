const Sidebar = ({
  groups = [],
  activeGroupId,
  setActiveGroupId,
  onToggleJoin,
  busyGroupId,
}) => {
  return (
    <div className="bg-beige-50 rounded-lg text-secondary w-1/4 p-4 border-r border-muted font-bold">
      <h2 className="text-stone-900 text-xl font-semibold mb-4">Groups</h2>
      <ul>
        {groups.map((group) => {
          const isActive = group.id === activeGroupId;
          return (
            <li
              key={group.id}
              className={`mb-2 p-2 rounded border-b border-b-stone-300 ${
                isActive
                  ? "bg-amber-600 text-white ring-1 ring-amber-600"
                  : "text-stone-700 hover:bg-primary hover:text-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="flex-1 text-left cursor-pointer"
                  onClick={() => setActiveGroupId(group.id)}
                >
                  <span className="mr-1">{group.icon}</span>
                  {group.name}
                </button>
                <button
                  type="button"
                  disabled={busyGroupId === group.id}
                  onClick={() => onToggleJoin(group)}
                  className={`rounded px-2 py-1 text-xs font-medium disabled:opacity-50 ${
                    group.joined
                      ? "bg-stone-200 text-stone-800"
                      : "bg-emerald-700 text-white"
                  }`}
                >
                  {group.joined ? "Joined" : "Join"}
                </button>
              </div>
              {group.joined && (
                <p className="mt-1 text-xs font-normal opacity-80">
                  {group.memberCount || 0} members
                </p>
              )}
            </li>
          );
        })}
        {groups.length === 0 && (
          <li className="text-sm font-normal text-stone-600">No groups available.</li>
        )}
      </ul>
    </div>
  );
};

export default Sidebar;
