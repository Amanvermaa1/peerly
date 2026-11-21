import VideoContainer from "./VideoContainer";
import ButtonList from "./ButtonList";
import NavbarYT from "./NavbarYT";

const HomepageYT = () => {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-700 px-4">
      
      {/* Search */}
      <div className="pt-[90px] mb-6">
        <NavbarYT />
      </div>

      {/* Filters */}
      <div className="mb-6">
        <ButtonList />
      </div>

      {/* Videos */}
      <VideoContainer />
    </div>
  );
};

export default HomepageYT;
