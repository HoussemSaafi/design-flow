export const handleCtrlEnter = (event: KeyboardEvent, callback: () => void) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    callback();
  } else if (event.key === 'Enter') {
    return 13;
  }
}
