import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { loginUser } from "../Features/Auth/AuthSlice";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Label } from "../components/ui/label";

const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL;
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD;
const hasDemoAccount = Boolean(DEMO_EMAIL && DEMO_PASSWORD);

const SignIn = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, error, loading } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  const from = location.state?.from?.pathname || "/";

  const onSubmit = (data) => {
    dispatch(loginUser(data));
  };

  const handleDemoLogin = () => {
    if (!hasDemoAccount) return;
    const credentials = { email: DEMO_EMAIL, password: DEMO_PASSWORD };
    setValue("email", DEMO_EMAIL);
    setValue("password", DEMO_PASSWORD);
    dispatch(loginUser(credentials));
  };

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, navigate, from]);

  return (
    <main className="flex items-center justify-center min-h-screen bg-gradient-to-br from-stone-50 via-beige-50 to-stone-50 px-4">
      <Card className="w-full max-w-md bg-beige-50/90 backdrop-blur-xl border border-stone-200 shadow-2xl rounded-2xl p-6">
        <CardHeader>
          <CardTitle className="text-center text-3xl font-bold text-stone-900">
            Peer<span className="text-emerald-700">ly</span>
          </CardTitle>
          <p className="text-center text-stone-700 mt-2">
            Sign in to continue your journey
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {hasDemoAccount && (
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full cursor-pointer rounded-xl p-4 bg-gradient-to-r from-amber-500/20 to-amber-500/20 border border-amber-600/40 hover:border-amber-600 transition-all"
            >
              <p className="text-stone-900 font-medium text-center">🚀 Try demo account</p>
              <p className="text-sm text-stone-700 text-center mt-1">
                Explore every feature without signing up
              </p>
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-beige-50" />
            <span className="text-stone-600 text-sm">
              {hasDemoAccount ? "or sign in manually" : "sign in"}
            </span>
            <div className="flex-1 h-px bg-beige-50" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label htmlFor="email" className="text-stone-700">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                {...register("email", { required: "Email is required" })}
                placeholder="Enter your email"
                className="mt-1 bg-beige-50 border-stone-200 text-stone-900 focus:ring-2 focus:ring-emerald-600"
              />
              {errors.email && (
                <p className="text-rose-600 text-sm mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="password" className="text-stone-700">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                {...register("password", {
                  required: "Password is required",
                  minLength: 6,
                })}
                placeholder="Enter your password"
                className="mt-1 bg-beige-50 border-stone-200 text-stone-900 focus:ring-2 focus:ring-emerald-600"
              />
              {errors.password && (
                <p className="text-rose-600 text-sm mt-1">
                  Password must be at least 6 characters
                </p>
              )}
            </div>

            {error && <p className="text-rose-600 text-sm text-center">{error}</p>}

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-700 hover:bg-emerald-700 text-white py-2 rounded-lg transition-all"
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>

            <p className="text-sm text-center text-stone-700 mt-4">
              Don&apos;t have an account?{" "}
              <Link to="/signup" className="text-emerald-700 hover:underline">
                Sign up here
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
};

export default SignIn;
