export function roundTime(hours: number, minutes: number) {
  if (minutes === 0) {
    return { hours, minutes };
  } else if (minutes <= 30) {
    return { hours, minutes: 30 };
  } else {
    return { hours: hours + 1, minutes: 0 };
  }
}
