export const getStreamResult = async (content: any, streamResult: string[], errorHandler: (error: any) => void, done: () => void) => {
  const reader = content.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const streamData = decoder.decode(value);
    const events = streamData.split('\n\n');

    events.forEach(event => {
      const data = event.replace(/data: /g, '');
      if (data) {
        let parsedData;
        try {
          parsedData = JSON.parse(data);
        } catch {
          parsedData = data;
        }
        if (parsedData.error && errorHandler) {
          errorHandler(parsedData.error.message || parsedData.error);
          return;
        }
        streamResult.push(data);
      }
    });
  }
  if (done) {
    done();
  }
}
