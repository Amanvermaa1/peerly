import { useState } from "react";
import { TailSpin } from "react-loader-spinner";
import axios from "axios";
import swal from "sweetalert";
import { useNavigate, Link } from "react-router-dom";
import { imageDb } from "../../firebase/firebase";
import { v4 as v4 } from "uuid";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { Button } from "../ui/button";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

const describeError = (error, fallback) =>
    error?.message || (typeof error === "string" ? error : fallback);

const Addactivities = () => {
    const [loadingImg, setLoadingImg] = useState(false);
    const [loadingVideo, setLoadingVideo] = useState(false);
    const [loading, setLoading] = useState(false);
    const [img, setImg] = useState(null);
    const [video, setVideo] = useState(null);
    const navigate = useNavigate();

    const [form, setForm] = useState({
        title: "",
        Author: "",
        category: "",
        description: "",
        image: "",
        video: "",
        rating: 0,
        rated: 0,
        likeCount: 0,
        isLiked: false,
        comments: [],
    });

    const validateFile = (file, maxSize, label) => {
        if (!file) return false;
        if (file.size > maxSize) {
            swal({
                title: `${label} is too large. Maximum size is ${
                    maxSize / (1024 * 1024)
                }MB.`,
                icon: "error",
                buttons: false,
                timer: 3000,
            });
            return false;
        }
        return true;
    };

    // Upload Image
    const handleClick = async () => {
        if (!img || loadingImg || !validateFile(img, MAX_IMAGE_SIZE, "Image")) {
            return;
        }
        setLoadingImg(true);
        try {
            const imgRef = ref(imageDb, `files/${v4()}`);
            const uploaded = await uploadBytes(imgRef, img);
            const url = await getDownloadURL(uploaded.ref);
            setForm((prev) => ({ ...prev, image: url }));
            setImg(null);
            swal({
                title: "Image uploaded successfully",
                icon: "success",
                buttons: false,
                timer: 3000,
            });
        } catch (error) {
            swal({
                title: describeError(error, "Image upload failed"),
                icon: "error",
                buttons: false,
                timer: 3000,
            });
        } finally {
            setLoadingImg(false);
        }
    };

    // Upload Video
    const handleClickvideo = async () => {
        if (!video || loadingVideo || !validateFile(video, MAX_VIDEO_SIZE, "Video")) {
            return;
        }
        setLoadingVideo(true);
        try {
            const videoRef = ref(imageDb, `videos/${v4()}`);
            const uploaded = await uploadBytes(videoRef, video);
            const url = await getDownloadURL(uploaded.ref);
            setForm((prev) => ({ ...prev, video: url }));
            setVideo(null);
            swal({
                title: "Video uploaded successfully",
                icon: "success",
                buttons: false,
                timer: 3000,
            });
        } catch (error) {
            swal({
                title: describeError(error, "Video upload failed"),
                icon: "error",
                buttons: false,
                timer: 3000,
            });
        } finally {
            setLoadingVideo(false);
        }
    };

    const formValidation = async () => {
        if (
            !form.Author.trim() ||
            !form.title.trim() ||
            !form.description.trim() ||
            !form.category ||
            !form.image ||
            !form.video
        ) {
            swal({
                title: "Fill all the fields and select a category 😉",
                icon: "info",
                buttons: false,
                timer: 3000,
            });
            return;
        }

        const added = await addMovie();
        if (added) {
            setTimeout(() => navigate("/activities"), 3000);
        }
    };

    const addMovie = async () => {
        setLoading(true);
        try {
            await axios.post(
                `${import.meta.env.VITE_API_URL}/api/activities`,
                form
            );
            swal({
                title: "Successfully Added",
                icon: "success",
                buttons: false,
                timer: 3000,
            });
            setForm({
                title: "",
                Author: "",
                description: "",
                image: "",
                video: "",
                category: "",
                rating: 0,
                rated: 0,
                likeCount: 0,
                isLiked: false,
                comments: [],
            });
            return true;
        } catch (error) {
            swal({
                title: describeError(error, "Failed to add activity"),
                icon: "error",
                buttons: false,
                timer: 3000,
            });
            return false;
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen pt-[90px] px-4 bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] text-stone-700">
            <div className="max-w-4xl mx-auto mb-4">
                <Link to="/activities">
                    <Button className="bg-beige-50 border border-stone-200 hover:bg-beige-50 text-stone-700">
                        ← Back
                    </Button>
                </Link>
            </div>

            <div className="max-w-4xl mx-auto bg-beige-50/80 backdrop-blur border border-stone-200 rounded-2xl p-6">
                <h1 className="text-3xl font-bold text-center mb-8 text-stone-700">
                    Add Activity
                </h1>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Title */}
                    <div>
                        <label className="text-sm font-medium text-stone-700">
                            Title
                        </label>
                        <input
                            value={form.title}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    title: e.target.value,
                                }))
                            }
                            className="w-full mt-1 bg-beige-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-700 focus:ring-2 focus:ring-emerald-600 outline-none"
                        />
                    </div>

                    {/* Author */}
                    <div>
                        <label className="text-sm font-medium text-stone-700">
                            Your Name
                        </label>
                        <input
                            value={form.Author}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    Author: e.target.value,
                                }))
                            }
                            className="w-full mt-1 bg-beige-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-700 focus:ring-2 focus:ring-emerald-600 outline-none"
                        />
                    </div>

                    {/* Category */}
                    <div className="md:col-span-2">
                        <label className="text-sm font-medium text-stone-700">
                            Category
                        </label>
                        <select
                            value={form.category}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    category: e.target.value,
                                }))
                            }
                            className="w-full mt-1 bg-beige-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-700 focus:ring-2 focus:ring-emerald-600 outline-none"
                        >
                            <option value="">Select Category</option>
                            <option value="Academics & Research">
                                Academics & Research
                            </option>
                            <option value="Projects & Hackathons">
                                Projects & Hackathons
                            </option>
                            <option value="Events & Fests">Events & Fests</option>
                            <option value="Clubs & Communities">
                                Clubs & Communities
                            </option>
                            <option value="Social Impact / Volunteering">
                                Social Impact / Volunteering
                            </option>
                            <option value="Startups & Innovation">
                                Startups & Innovation
                            </option>
                            <option value="Creativity & Design">
                                Creativity & Design
                            </option>
                            <option value="Achievements & Awards">
                                Achievements & Awards
                            </option>
                            <option value="Sports & Fitness">Sports & Fitness</option>
                            <option value="Others">Others</option>
                        </select>
                    </div>

                    {/* Image Upload */}
                    <div className="bg-stone-100/80 border border-dashed border-stone-200 rounded-xl p-4">
                        <label className="text-sm font-medium text-stone-700 block mb-2">
                            Upload Image (max 5MB)
                        </label>

                        <div className="flex items-center justify-between gap-4">
                            <label className="flex-1 cursor-pointer">
                                <div className="px-4 py-3 rounded-lg bg-beige-50 hover:bg-beige-50 border border-stone-200 text-stone-700 text-sm text-center">
                                    {img ? "📸 Image selected" : "Click to select image"}
                                </div>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setImg(e.target.files?.[0] || null)}
                                    className="hidden"
                                />
                            </label>

                            <button
                                onClick={handleClick}
                                disabled={!img || loadingImg}
                                className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition ${
                                    img
                                        ? "bg-emerald-700 hover:bg-emerald-700"
                                        : "bg-beige-50 cursor-not-allowed"
                                }`}
                            >
                                {loadingImg ? <TailSpin height={18} color="white" /> : "Upload"}
                            </button>
                        </div>

                        {form.image && (
                            <p className="mt-2 text-xs text-green-400">
                                ✅ Image uploaded
                            </p>
                        )}
                    </div>

                    {/* Video Upload */}
                    <div className="bg-stone-100/80 border border-dashed border-stone-200 rounded-xl p-4">
                        <label className="text-sm font-medium text-stone-700 block mb-2">
                            Upload Video (max 50MB)
                        </label>

                        <div className="flex items-center justify-between gap-4">
                            <label className="flex-1 cursor-pointer">
                                <div className="px-4 py-3 rounded-lg bg-beige-50 hover:bg-beige-50 border border-stone-200 text-stone-700 text-sm text-center">
                                    {video ? "🎥 Video selected" : "Click to select video"}
                                </div>
                                <input
                                    type="file"
                                    accept="video/*"
                                    onChange={(e) => setVideo(e.target.files?.[0] || null)}
                                    className="hidden"
                                />
                            </label>

                            <button
                                onClick={handleClickvideo}
                                disabled={!video || loadingVideo}
                                className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition ${
                                    video
                                        ? "bg-emerald-700 hover:bg-emerald-700"
                                        : "bg-beige-50 cursor-not-allowed"
                                }`}
                            >
                                {loadingVideo ? <TailSpin height={18} color="white" /> : "Upload"}
                            </button>
                        </div>

                        {form.video && (
                            <p className="mt-2 text-xs text-green-400">
                                ✅ Video uploaded
                            </p>
                        )}
                    </div>

                    {/* Description */}
                    <div className="md:col-span-2">
                        <label className="text-sm font-medium text-stone-700">
                            Description
                        </label>
                        <textarea
                            value={form.description}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    description: e.target.value,
                                }))
                            }
                            className="w-full mt-1 h-32 bg-beige-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-700 focus:ring-2 focus:ring-emerald-600 outline-none resize-none"
                        />
                    </div>

                    {/* Submit */}
                    <div className="md:col-span-2 flex justify-center mt-4">
                        <button
                            onClick={formValidation}
                            disabled={loading}
                            className="px-8 py-2 bg-green-600 hover:bg-green-700 rounded-xl text-white font-semibold disabled:opacity-60"
                        >
                            {loading ? <TailSpin height={22} color="white" /> : "Submit"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Addactivities;
