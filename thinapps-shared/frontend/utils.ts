import { scroll } from 'quasar';

const { getScrollTarget, getVerticalScrollPosition, setVerticalScrollPosition } = scroll;

export const scrollToAuthSection = () => {
  const el = document.getElementById('authComponent');
  const {y} = el?.getBoundingClientRect() ?? {y: 0};
  if (el) {
    const target = getScrollTarget(el);
    const offset = y - 30;
    const scrollHeight = getVerticalScrollPosition(target);

    const maxDuration = 1000; // Maximum duration in milliseconds
    const minDuration = 300;  // Minimum duration in milliseconds
    const maxScrollDistance = 2000; // Adjust this based on your content

    // Calculate the duration using a linear mapping
    const duration = Math.max(
      minDuration,
      Math.min(maxDuration, (scrollHeight / maxScrollDistance) * (maxDuration - minDuration) + minDuration)
    );

    setVerticalScrollPosition(window, offset, duration);
  }
}
