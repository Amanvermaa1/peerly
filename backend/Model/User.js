import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    fcmTokens: {
      type: [String],
      default: [],
    },
    profilePic: {
      type: Object,
      default: {
        public_id: "",
        url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSqf0Wx4wmsKfLYsiLdBx6H4D8bwQBurWhx5g&s",
      },
    },
    platforms: {
      github: { type: String, default: "" },
      leetcode: { type: String, default: "" },
      geeksforgeeks: { type: String, default: "" },
      codeforces: { type: String, default: "" },
    },
    sheets: [
      {
        sheet_id: { type: mongoose.Schema.Types.ObjectId, ref: "Sheet" },
        solved_questions: [
          {
            question_id: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "Question",
            },
          },
        ],
      },
    ],
    roadmaps: [
      {
        goal: { type: String, default: "" },
        skillLevel: { type: String, default: "" },
        availableTimePerWeek: { type: String, default: "" },
        learningStyle: { type: String, default: "" },
        roadmap: { type: mongoose.Schema.Types.Mixed, default: [] },
        completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
