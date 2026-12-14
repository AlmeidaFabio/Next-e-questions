export const formatTime = (elapsed: number): string => {
  const minutes = Math.floor(elapsed / 60000);
  const seconds = Math.floor((elapsed % 60000) / 1000);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}; 

export const formatDuration = (elapsed: number): string => {
  const totalMinutes = Math.floor(elapsed / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}h ${minutes.toString().padStart(2, '0')}min`;
  }

  if (totalMinutes > 0) {
    return `${totalMinutes}min`;
  }

  return `${Math.floor(elapsed / 1000)}s`;
};
