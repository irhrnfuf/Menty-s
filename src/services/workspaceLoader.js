function loadClassicScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Unable to load ${src}`));
    document.body.appendChild(script);
  });
}

let workspacePromise;

export function initializeWorkspace() {
  if (!workspacePromise) {
    workspacePromise = loadClassicScript('/src/messages_mock.js')
      .then(() => loadClassicScript('/src/rtc/meetingClient.js'))
      .then(() => loadClassicScript('/src/app.js'))
      .catch((error) => {
        workspacePromise = undefined;
        throw error;
      });
  }
  return workspacePromise;
}
