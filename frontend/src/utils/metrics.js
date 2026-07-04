export const formatDuration = (milliseconds = 0) => {
  const totalSeconds = Math.max(Math.round(milliseconds / 1000), 0);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes === 0) {
    return `${seconds}s`;
  }

  return `${minutes}m ${seconds}s`;
};

export const formatRate = (value = 0) => `${Number(value).toFixed(1)}%`;

export const formatFrequency = (value = 0) => `${Number(value).toFixed(2)}/day`;

export const formatDateTime = (value) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));

