/** Pure request validators shared by controllers and offline tests. */
export const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

export const roadmapRequestError = (body = {}) => {
  const { goal, skillLevel, availableTimePerWeek, learningStyle } = body;
  if (
    !isNonEmptyString(goal) ||
    !isNonEmptyString(skillLevel) ||
    !isNonEmptyString(availableTimePerWeek) ||
    !isNonEmptyString(learningStyle)
  ) {
    return "Missing required fields.";
  }
  return null;
};

export const progressUpdateError = (body = {}) => {
  const { completionPercentage, completedStages } = body;

  if (
    (completionPercentage === undefined || completionPercentage === null) &&
    (completedStages === undefined || completedStages === null)
  ) {
    return "completionPercentage or completedStages is required";
  }

  if (completionPercentage !== undefined && completionPercentage !== null) {
    if (!Number.isFinite(Number(completionPercentage))) {
      return "Invalid completionPercentage";
    }
  }

  if (completedStages !== undefined && completedStages !== null) {
    const completed = Array.isArray(completedStages)
      ? completedStages.length
      : Number(completedStages);
    if (!Number.isFinite(completed) || completed < 0) {
      return "Invalid completedStages";
    }
  }

  return null;
};

export const getInterviewId = (req = {}) =>
  req.params?.interviewId || req.body?.interviewId || null;

export const isOwnedInterview = (interview, uid) =>
  Boolean(uid && interview && interview.ownerUid === uid);
