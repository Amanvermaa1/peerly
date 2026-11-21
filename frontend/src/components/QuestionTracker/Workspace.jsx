import WorkspaceTable from "./WorkspaceTable";


const Workspace = () => {
    return (
        <section className="w-full md:mb-10 md:p-4">
            <div className="flex flex-col h-full text-stone-900">
                {/* Title Section */}
                <div className="flex flex-col">
                    <h3 className="text-2xl font-semibold">My Workspace</h3>
                    <p className="text-sm text-stone-600">Keep track of all your questions here</p>
                </div>

              

                

                <WorkspaceTable/>
            </div>

        </section>
    );
};

export default Workspace;