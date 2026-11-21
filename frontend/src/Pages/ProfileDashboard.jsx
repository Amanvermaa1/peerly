import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Avatar } from "../components/ui/avatar";

const ProfileDashboard = () => {
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return (
      <div className="p-6 max-w-4xl mx-auto bg-stone-50 rounded-xl">
        <p className="text-stone-800">
          Please <Link to="/login" className="text-emerald-800 underline">sign in</Link> to view your profile.
        </p>
      </div>
    );
  }

  const platforms = Object.entries(user.platforms || {}).filter(
    ([, handle]) => typeof handle === "string" && handle.trim()
  );

  return (
    <div className="p-6 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 bg-stone-50 rounded-xl shadow-xl">
      <Card className="col-span-1 md:col-span-2 bg-gradient-to-r from-amber-500 to-amber-500 text-white shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16 border-2 border-white" />
            <div>
              <CardTitle className="text-xl font-bold">{user.name}</CardTitle>
              <p className="text-sm">{user.email}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Link to="/profile/edit" className="text-yellow-200 hover:underline">
            Edit profile
          </Link>
        </CardContent>
      </Card>

      <Card className="bg-beige-50 shadow-lg border border-stone-300 rounded-xl">
        <CardHeader>
          <CardTitle>Connected platforms</CardTitle>
        </CardHeader>
        <CardContent>
          {platforms.length === 0 ? (
            <p className="text-stone-600">No platform handles saved yet.</p>
          ) : (
            <ul className="space-y-2 text-stone-800">
              {platforms.map(([name, handle]) => (
                <li key={name}>
                  <span className="font-semibold capitalize">{name}:</span> {handle}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="bg-beige-50 shadow-lg border border-stone-300 rounded-xl">
        <CardHeader>
          <CardTitle>Your progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-stone-800">
          <Link to="/question-tracker" className="block text-emerald-800 hover:underline">
            Open question tracker
          </Link>
          <Link to="/roadmap" className="block text-emerald-800 hover:underline">
            View learning roadmaps
          </Link>
          <Link to="/resume" className="block text-emerald-800 hover:underline">
            Analyze your resume
          </Link>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileDashboard;
