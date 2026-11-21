import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import Webcam from "react-webcam";
import { io } from "socket.io-client";
import { RiSpeakAiFill } from "react-icons/ri";
import { setSingleInterview } from "../../Features/Auth/interviewSlice";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";
import SpeechRecognition, {
    useSpeechRecognition,
} from "react-speech-recognition";
import { Progress } from "../ui/progress";
import { Button } from "../ui/button";
import { Card, CardHeader, CardContent, CardFooter } from "../ui/card";
import { Badge } from "../ui/badge";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const MAX_HISTORY_POINTS = 15;
const MAX_METRIC_SAMPLES = 500;
const VIOLATION_COOLDOWN_MS = 5000;
const WARNING_THRESHOLD = 3;
const TERMINATION_THRESHOLD = 5;

const EMPTY_QUESTION = {
    _id: "",
    questionText: "Loading question...",
    category: "General",
    userAnswer: "",
};

const toFiniteNumber = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const AIInterviewPage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { interviewId } = useParams();

    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [userAnswer, setUserAnswer] = useState("");
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [warningCount, setWarningCount] = useState(0);
    const [showWarningModal, setShowWarningModal] = useState(false);

    const [allMetricsData, setAllMetricsData] = useState([]);
    const [metricsHistory, setMetricsHistory] = useState([]);
    const [averageMetrics, setAverageMetrics] = useState({
        confidence: 0,
        eyeContact: 0,
        posture: 0,
    });
    const [totalFaces, setTotalFaces] = useState(0);
    const [warnings, setWarnings] = useState([]);
    const [violationWarnings, setViolationWarnings] = useState([]);

    const webcamRef = useRef(null);
    const canvasRef = useRef(null);
    const socketRef = useRef(null);
    const frameIntervalRef = useRef(null);
    const postureSamplesRef = useRef([]);
    const ttsTimeoutRef = useRef(null);
    const lastViolationRef = useRef({});
    const terminationHandledRef = useRef(false);

    const { transcript, resetTranscript, listening } = useSpeechRecognition();
    const interview = useSelector((state) => state.interview.singleInterview);
    const questions = Array.isArray(interview?.questions)
        ? interview.questions
        : [];
    const currentQuestion = questions[currentIndex] || EMPTY_QUESTION;

    const speakText = useCallback((text) => {
        const synth = window.speechSynthesis;
        if (!synth || !text) return;
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1;
        synth.speak(utterance);
    }, []);

    // Load saved answer when the question changes.
    useEffect(() => {
        setUserAnswer(currentQuestion.userAnswer || "");
    }, [currentIndex, currentQuestion.userAnswer]);

    // Text-to-speech for questions; keep track of the timeout so it can be cleared.
    useEffect(() => {
        if (!currentQuestion.questionText) return undefined;
        if (ttsTimeoutRef.current) clearTimeout(ttsTimeoutRef.current);
        ttsTimeoutRef.current = setTimeout(() => {
            speakText(currentQuestion.questionText);
        }, 1000);
        return () => {
            if (ttsTimeoutRef.current) {
                clearTimeout(ttsTimeoutRef.current);
                ttsTimeoutRef.current = null;
            }
        };
    }, [currentIndex, currentQuestion.questionText, speakText]);

    useEffect(
        () => () => {
            if (ttsTimeoutRef.current) clearTimeout(ttsTimeoutRef.current);
            if (window.speechSynthesis) window.speechSynthesis.cancel();
            SpeechRecognition.stopListening();
        },
        []
    );

    // Fetch interview data
    useEffect(() => {
        const fetchInterview = async () => {
            try {
                const response = await axios.get(
                    `${import.meta.env.VITE_API_URL}/api/aiinterview/get/${interviewId}`
                );
                dispatch(setSingleInterview(response.data));
                toast.success("Interview loaded successfully", {
                    position: "top-right",
                    autoClose: 2000,
                });
            } catch (error) {
                toast.error(
                    error.response?.data?.message || "Failed to load interview",
                    { position: "top-right", autoClose: 3000 }
                );
            } finally {
                setLoading(false);
            }
        };
        fetchInterview();
    }, [dispatch, interviewId]);

    // Violations are counted with a cooldown so one incident cannot end the
    // interview in a single burst of webcam frames.
    const registerViolation = useCallback((reason, message) => {
        const now = Date.now();
        if (now - (lastViolationRef.current[reason] || 0) < VIOLATION_COOLDOWN_MS) {
            return;
        }
        lastViolationRef.current[reason] = now;
        setWarningCount((prev) => prev + 1);
        setViolationWarnings((prev) => [...prev.slice(-9), message]);
        toast.error(message, { position: "top-center", autoClose: 2000 });
    }, []);

    // Tab switching / focus loss detection
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                registerViolation(
                    "tab-switch",
                    "Tab switching detected!"
                );
            }
        };
        const handleBlur = () => {
            registerViolation("focus-loss", "Window focus lost!");
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("blur", handleBlur);
        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("blur", handleBlur);
        };
    }, [registerViolation]);

    // Keep fullscreen state in sync when the user enters/exits by any means.
    useEffect(() => {
        const syncFullscreenState = () => {
            const fullscreenElement =
                document.fullscreenElement ||
                document.webkitFullscreenElement ||
                document.msFullscreenElement;
            setIsFullscreen(Boolean(fullscreenElement));
        };

        document.addEventListener("fullscreenchange", syncFullscreenState);
        document.addEventListener("webkitfullscreenchange", syncFullscreenState);
        document.addEventListener("msfullscreenchange", syncFullscreenState);
        return () => {
            document.removeEventListener("fullscreenchange", syncFullscreenState);
            document.removeEventListener(
                "webkitfullscreenchange",
                syncFullscreenState
            );
            document.removeEventListener("msfullscreenchange", syncFullscreenState);
        };
    }, []);

    const enterFullscreen = useCallback(() => {
        const elem = document.documentElement;
        const request =
            elem.requestFullscreen ||
            elem.webkitRequestFullscreen ||
            elem.msRequestFullscreen;
        if (!request) {
            toast.error("Fullscreen is not supported by this browser.", {
                position: "top-center",
                autoClose: 3000,
            });
            return;
        }
        Promise.resolve(request.call(elem))
            .then(() => setIsFullscreen(true))
            .catch(() => {
                toast.error("Could not enter fullscreen. Please try again.", {
                    position: "top-center",
                    autoClose: 3000,
                });
            });
    }, []);

    // Persist averaged session metrics. Used by both normal finish and the
    // automatic termination path so neither leaves the score page empty.
    const persistMetrics = useCallback(async () => {
        const validMetrics = allMetricsData.filter(
            (metric) =>
                Number.isFinite(metric.confidence) &&
                Number.isFinite(metric.eyeContact)
        );
        const average = (key) =>
            validMetrics.length
                ? validMetrics.reduce((sum, metric) => sum + metric[key], 0) /
                  validMetrics.length
                : 0;
        const samples = postureSamplesRef.current;
        const posture = samples.length
            ? samples.reduce((sum, value) => sum + value, 0) / samples.length
            : 0;

        try {
            const response = await axios.post(
                `${import.meta.env.VITE_API_URL}/api/aiinterview/expression`,
                {
                    interviewId,
                    confidence: average("confidence").toFixed(2),
                    eyecontact: average("eyeContact").toFixed(2),
                    posture: posture.toFixed(2),
                }
            );
            toast.success(
                response?.data?.message || "Interview completed successfully!",
                { position: "top-center", autoClose: 3000 }
            );
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to save interview metrics",
                { position: "top-center", autoClose: 3000 }
            );
        }
    }, [allMetricsData, interviewId]);

    // Warnings and automatic termination
    useEffect(() => {
        if (warningCount >= WARNING_THRESHOLD) setShowWarningModal(true);
        if (
            warningCount >= TERMINATION_THRESHOLD &&
            !terminationHandledRef.current
        ) {
            terminationHandledRef.current = true;
            toast.error("Interview terminated due to violations", {
                position: "top-center",
                autoClose: 3000,
            });
            persistMetrics().finally(() => {
                navigate(`/AI-Interivew/${interviewId}/score`);
            });
        }
    }, [warningCount, interviewId, navigate, persistMetrics]);

    // Save answer to backend. Reused by the Save button and by Finish.
    const saveAnswer = useCallback(
        async (answerToSave = userAnswer) => {
            const answer =
                typeof answerToSave === "string" ? answerToSave : userAnswer;
            if (!answer.trim()) {
                speakText("Please provide an answer before submitting");
                toast.warn("Please provide an answer before submitting", {
                    position: "top-right",
                    autoClose: 3000,
                });
                return false;
            }
            if (!currentQuestion._id) {
                toast.error("Question is not available yet.", {
                    position: "top-right",
                    autoClose: 3000,
                });
                return false;
            }

            setSaving(true);
            try {
                const response = await axios.post(
                    `${import.meta.env.VITE_API_URL}/api/aiinterview/${interviewId}/submitAns`,
                    { questionId: currentQuestion._id, userAnswer: answer }
                );
                toast.success(
                    response?.data?.message || "Answer saved successfully!",
                    { position: "top-right", autoClose: 3000 }
                );
                return true;
            } catch (error) {
                toast.error(
                    error.response?.data?.message ||
                        error.response?.data?.error ||
                        "Failed to save answer. Please try again.",
                    { position: "top-right", autoClose: 3000 }
                );
                return false;
            } finally {
                setSaving(false);
            }
        },
        [userAnswer, currentQuestion._id, interviewId, speakText]
    );

    const handleStartRecording = () => {
        SpeechRecognition.startListening({
            continuous: true,
            language: "en-IN",
            interimResults: true,
        });
        toast.info("Recording started", {
            position: "top-right",
            autoClose: 2000,
        });
    };

    const handleStopRecording = () => {
        SpeechRecognition.stopListening();
        if (transcript.trim()) setUserAnswer(transcript);
        resetTranscript();
    };

    const navigateToScore = async () => {
        await persistMetrics();
        speakText("Interview completed. Now showing your results.");
        navigate(`/AI-Interivew/${interviewId}/score`);
    };

    const handleFinish = async () => {
        await saveAnswer(userAnswer);
        await navigateToScore();
    };

    const drawBoundingBoxes = useCallback((faces) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!ctx || !canvas) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        faces.forEach((face) => {
            const x = toFiniteNumber(face?.x);
            const y = toFiniteNumber(face?.y);
            const width = toFiniteNumber(face?.width);
            const height = toFiniteNumber(face?.height);
            ctx.beginPath();
            ctx.lineWidth = 3;
            ctx.strokeStyle = "rgba(74, 222, 128, 0.8)";
            ctx.rect(x, y, width, height);
            ctx.stroke();

            ctx.fillStyle = "rgba(74, 222, 128, 0.8)";
            ctx.font = "bold 14px Arial";
            ctx.fillText(
                `${(toFiniteNumber(face?.confidence) * 100).toFixed(1)}% ${
                    face?.eye_contact ? "👀" : "👁️"
                }`,
                x,
                y > 20 ? y - 5 : 15
            );
        });
    }, []);

    // Single socket connection for the whole interview. Listeners and the frame
    // interval are always cleaned up, including on reconnect/unmount.
    useEffect(() => {
        const socket = io(import.meta.env.VITE_API_FLASK_URL, {
            transports: ["websocket"],
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });
        socketRef.current = socket;

        const stopFrameInterval = () => {
            if (frameIntervalRef.current !== null) {
                clearInterval(frameIntervalRef.current);
                frameIntervalRef.current = null;
            }
        };

        const startFrameInterval = () => {
            stopFrameInterval();
            frameIntervalRef.current = setInterval(() => {
                const webcam = webcamRef.current;
                const canvas = canvasRef.current;
                if (!webcam?.video || !canvas) return;

                if (webcam.video.videoWidth && webcam.video.videoHeight) {
                    canvas.width = webcam.video.videoWidth;
                    canvas.height = webcam.video.videoHeight;
                }
                const imageSrc = webcam.getScreenshot();
                if (imageSrc && socket.connected) {
                    socket.emit("video_frame", { image: imageSrc });
                }
            }, 1000);
        };

        const handleConnect = () => {
            socket.emit("join_interview", { interviewId });
            startFrameInterval();
        };
        const handleDisconnect = () => stopFrameInterval();

        const handleFaceData = (data) => {
            const faces = Array.isArray(data?.faces) ? data.faces : [];
            const serverWarnings = Array.isArray(data?.warnings)
                ? data.warnings.filter((warning) => typeof warning === "string")
                : [];
            setWarnings(serverWarnings);
            setTotalFaces(toFiniteNumber(data?.total_faces));
            drawBoundingBoxes(faces);

            if (faces.length === 0) {
                registerViolation(
                    "no-face",
                    "No face detected. Please stay in front of the camera."
                );
            } else if (faces.length > 1) {
                registerViolation(
                    "multiple-faces",
                    "Multiple people detected. Only one person is allowed."
                );
            }

            const timestamp = new Date().toISOString();
            const postureScore = data?.posture_score;
            let postureAverage = 0;
            if (Number.isFinite(postureScore)) {
                postureSamplesRef.current = [
                    ...postureSamplesRef.current,
                    postureScore,
                ].slice(-MAX_METRIC_SAMPLES);
                const samples = postureSamplesRef.current;
                postureAverage =
                    samples.reduce((sum, value) => sum + value, 0) / samples.length;
            }

            const detailedMetrics = faces
                .map((face) => ({
                    confidence: toFiniteNumber(face?.confidence) * 100,
                    eyeContact: toFiniteNumber(face?.eye_contact_percentage),
                    timestamp,
                }))
                .filter(
                    (metric) =>
                        Number.isFinite(metric.confidence) &&
                        Number.isFinite(metric.eyeContact)
                );

            setAllMetricsData((prev) =>
                [...prev, ...detailedMetrics].slice(-MAX_METRIC_SAMPLES)
            );

            const average = (key) =>
                detailedMetrics.length
                    ? detailedMetrics.reduce(
                          (sum, metric) => sum + metric[key],
                          0
                      ) / detailedMetrics.length
                    : 0;
            const confidence = average("confidence");
            const eyeContact = average("eyeContact");
            setAverageMetrics({ confidence, eyeContact, posture: postureAverage });
            setMetricsHistory((prev) =>
                [
                    ...prev.slice(-(MAX_HISTORY_POINTS - 1)),
                    { confidence, eyeContact, posture: postureAverage, timestamp },
                ].slice(-MAX_HISTORY_POINTS)
            );
        };

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("face_data", handleFaceData);
        if (socket.connected) startFrameInterval();

        return () => {
            socket.emit("leave_interview", { interviewId });
            stopFrameInterval();
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("face_data", handleFaceData);
            socket.disconnect();
            if (socketRef.current === socket) socketRef.current = null;
        };
    }, [drawBoundingBoxes, interviewId, registerViolation]);

    if (loading || !interview) {
        return (
            <div className="flex justify-center items-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600"></div>
            </div>
        );
    }

    const allAlerts = [...new Set([...warnings, ...violationWarnings])].slice(-8);

    return (
        <div className="mx-auto md:pt-[80px] md:p-6 min-h-screen bg-stone-50 text-stone-700">
            {/* Warning Modal */}
            {showWarningModal && (
                <div className="fixed inset-0 bg-stone-900/40 flex items-center justify-center z-[60] p-4">
                    <div className="bg-beige-50 border border-rose-300 rounded-xl p-6 max-w-md w-full">
                        <h2 className="text-xl font-bold text-rose-600 mb-3">
                            ⚠️ Warning
                        </h2>
                        <p className="text-stone-700 mb-2">
                            You have {warningCount} violation
                            {warningCount === 1 ? "" : "s"}. The interview ends
                            automatically after {TERMINATION_THRESHOLD}.
                        </p>
                        <p className="text-stone-700 text-sm mb-4">
                            Continued violations may terminate your session.
                        </p>
                        <div className="flex justify-end">
                            <Button
                                onClick={() => setShowWarningModal(false)}
                                className="bg-red-600 hover:bg-red-700 text-white"
                            >
                                I Understand
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Fullscreen Required */}
            {!isFullscreen && (
                <div className="fixed inset-0 bg-stone-900/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-beige-50 border border-stone-200 rounded-xl p-6 max-w-md w-full">
                        <h2 className="text-xl font-bold text-emerald-700 mb-3">
                            Fullscreen Required
                        </h2>
                        <p className="text-stone-700 mb-4">
                            The interview must be conducted in fullscreen mode.
                        </p>
                        <div className="flex justify-end">
                            <Button
                                onClick={enterFullscreen}
                                className="bg-emerald-700 hover:bg-emerald-700 text-white"
                            >
                                Enter Fullscreen
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-beige-50/60 p-4 rounded-2xl">
                {/* QUESTION PANEL */}
                <Card className="bg-beige-50/90 border border-stone-200 rounded-2xl shadow-lg">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-bold text-stone-700">
                                Question {currentIndex + 1} / {questions.length}
                            </h2>
                            <Badge className="bg-emerald-700/10 text-emerald-700 border border-emerald-600/30">
                                {currentQuestion?.category || "General"}
                            </Badge>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="bg-beige-50 border border-stone-200 rounded-xl p-4">
                            <p className="text-stone-700 leading-relaxed">
                                {currentQuestion?.questionText}
                            </p>
                            <button
                                onClick={() => speakText(currentQuestion?.questionText)}
                                className="mt-2 text-emerald-700 hover:text-emerald-700 flex items-center text-sm"
                            >
                                <RiSpeakAiFill className="mr-2" />
                                Hear Question Again
                            </button>
                        </div>

                        <textarea
                            value={listening ? transcript : userAnswer}
                            onChange={(e) => !listening && setUserAnswer(e.target.value)}
                            className="w-full min-h-[160px] bg-beige-50 border border-stone-200 rounded-xl p-4 text-stone-700 focus:ring-2 focus:ring-emerald-600 outline-none"
                            placeholder="Type or speak your answer..."
                        />

                        <div className="flex gap-2">
                            <Button
                                onClick={listening ? handleStopRecording : handleStartRecording}
                                className={`flex-1 ${
                                    listening
                                        ? "bg-red-600 hover:bg-red-700 text-white"
                                        : "bg-emerald-700 hover:bg-emerald-700 text-white"
                                }`}
                            >
                                {listening ? "Recording..." : "Record Answer"}
                            </Button>

                            <Button
                                variant="outline"
                                className="border-stone-200 text-red-900 hover:bg-red-400"
                                onClick={() => {
                                    if (listening) handleStopRecording();
                                    setUserAnswer("");
                                }}
                            >
                                Clear
                            </Button>
                        </div>
                    </CardContent>

                    <CardFooter className="flex justify-between border-t border-stone-200 pt-4">
                        <Button
                            variant="outline"
                            className="border-stone-200 text-stone-900 bg-beige-50"
                            disabled={currentIndex === 0}
                            onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
                        >
                            Previous
                        </Button>

                        <Button
                            onClick={() => saveAnswer()}
                            disabled={!userAnswer.trim() || saving}
                            className="bg-green-600 hover:bg-green-700 text-white"
                        >
                            {saving ? "Saving..." : "Save Answer"}
                        </Button>

                        {currentIndex < questions.length - 1 ? (
                            <Button
                                onClick={() => setCurrentIndex((prev) => prev + 1)}
                                className="bg-emerald-700 hover:bg-emerald-700 text-white"
                            >
                                Next
                            </Button>
                        ) : (
                            <Button
                                onClick={handleFinish}
                                className="bg-amber-600 hover:bg-amber-600 text-white"
                            >
                                Finish
                            </Button>
                        )}
                    </CardFooter>
                </Card>

                {/* MONITORING PANEL */}
                <Card className="bg-beige-50/90 border border-stone-200 rounded-2xl shadow-lg">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-bold text-stone-700">
                                Performance Monitoring
                            </h2>
                            <Badge className="bg-emerald-50 text-emerald-700 border border-green-500/30">
                                ● Active
                            </Badge>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-beige-50">
                            <Webcam
                                ref={webcamRef}
                                audio={false}
                                screenshotFormat="image/jpeg"
                                className="w-full h-full object-cover"
                            />
                            <canvas
                                ref={canvasRef}
                                className="absolute top-0 left-0 w-full h-full pointer-events-none"
                            />
                        </div>

                        {/* METRICS */}
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <div className="bg-beige-50 border border-stone-200 rounded-lg p-3">
                                <p className="text-xs text-stone-900">Faces</p>
                                <p className="text-2xl font-bold text-stone-900">{totalFaces}</p>
                            </div>

                            <div className="bg-beige-50 border border-stone-200 rounded-lg p-3">
                                <p className="text-xs text-stone-700">Confidence</p>
                                <p className="text-2xl font-bold text-emerald-700">
                                    {toFiniteNumber(averageMetrics.confidence).toFixed(1)}%
                                </p>
                                <Progress value={toFiniteNumber(averageMetrics.confidence)} />
                            </div>

                            <div className="bg-beige-50 border border-stone-200 rounded-lg p-3">
                                <p className="text-xs text-stone-700">Eye Contact</p>
                                <p className="text-2xl font-bold text-amber-400">
                                    {toFiniteNumber(averageMetrics.eyeContact).toFixed(1)}%
                                </p>
                                <Progress value={toFiniteNumber(averageMetrics.eyeContact)} />
                            </div>

                            <div className="bg-beige-50 border border-stone-200 rounded-lg p-3">
                                <p className="text-xs text-stone-700">Posture</p>
                                <p className="text-2xl font-bold text-amber-700">
                                    {toFiniteNumber(averageMetrics.posture).toFixed(1)}%
                                </p>
                                <Progress value={toFiniteNumber(averageMetrics.posture)} />
                            </div>
                        </div>

                        {/* SERVER / MONITORING WARNINGS */}
                        {allAlerts.length > 0 && (
                            <div className="bg-rose-50 border border-rose-300 rounded-lg p-3">
                                <p className="text-sm font-semibold text-rose-700 mb-2">
                                    Monitoring alerts ({warningCount} strikes)
                                </p>
                                <ul className="list-disc list-inside text-xs text-red-200 space-y-1">
                                    {allAlerts.map((warning, index) => (
                                        <li key={`${warning}-${index}`}>{warning}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* CHART */}
                        <div className="h-[200px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={metricsHistory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#faf8f4" />
                                    <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} />
                                    <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                                    <Tooltip />
                                    <Legend />
                                    <Line dataKey="confidence" stroke="#047857" strokeWidth={2} />
                                    <Line dataKey="eyeContact" stroke="#f59e0b" strokeWidth={2} />
                                    <Line dataKey="posture" stroke="#a16207" strokeWidth={2} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default AIInterviewPage;
