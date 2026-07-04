export const extractApiErrorMessages = (error, fallbackMessage = "Something went wrong") => {
  const responseData = error?.response?.data;
  const details = responseData?.details;

  if (Array.isArray(details) && details.length > 0) {
    const messages = details
      .map((detail) => {
        if (typeof detail === "string") {
          return detail;
        }

        if (typeof detail?.msg === "string") {
          return detail.msg;
        }

        return null;
      })
      .filter(Boolean);

    if (messages.length > 0) {
      return [...new Set(messages)];
    }
  }

  if (responseData?.message) {
    return [responseData.message];
  }

  return [fallbackMessage];
};

