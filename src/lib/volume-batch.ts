// Take the accumulated steps only once the receiver is available.
export function createVolumeBatch(schedule: (take: () => number) => void) {
  let steps = 0;
  let queued = false;
  let timer: ReturnType<typeof setTimeout>;
  function take() {
    const delta = steps;
    steps = 0;
    queued = false;
    return delta;
  }
  return {
    press(delta: 1 | -1) {
      steps += delta;
      if (queued) return;
      clearTimeout(timer);
      if (steps)
        timer = setTimeout(() => {
          queued = true;
          schedule(take);
        }, 180);
    },
    cancel() {
      clearTimeout(timer);
      steps = 0;
    },
  };
}

export function createReceiverQueue() {
  let tail = Promise.resolve();
  return (work: () => Promise<void>) => {
    const result = tail.then(work);
    tail = result.catch(() => {});
    return result;
  };
}
