chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'JOB_CLEARED') {
    chrome.storage.local.get('latestDetectedJob')
      .then((result) => {
        const job = result.latestDetectedJob;
        if (job?.tabId !== sender.tab?.id) {
          sendResponse({ success: true, cleared: false });
          return;
        }

        return chrome.storage.local.remove('latestDetectedJob')
          .then(() => {
            sendResponse({ success: true, cleared: true });
          });
      })
      .catch((error) => {
        console.error('JobTrack: Could not clear stale job details.', error);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message?.type !== 'JOB_DETECTED') {
    return false;
  }

  const job = message.payload;

  if (!job || typeof job !== 'object') {
    sendResponse({
      success: false,
      error: 'Invalid job details'
    });
    return false;
  }

  let jobUrl = '';
  try {
    const parsedUrl = new URL(job.jobUrl);
    if (
      parsedUrl.hostname === 'www.linkedin.com' &&
      /^\/jobs\/view\/\d+\/?$/.test(parsedUrl.pathname)
    ) {
      jobUrl = parsedUrl.href;
    }
  } catch {
    console.warn('JobTrack: Detected job has an invalid LinkedIn URL.');
  }

  const jobData = {
    role: String(job.role || '').trim(),
    company: String(job.company || '').trim(),
    jobUrl,
    source: 'linkedin',
    detectedAt: Date.now(),
    tabId: sender.tab?.id ?? null
  };

  chrome.storage.local.set({ latestDetectedJob: jobData })
    .then(() => {
      sendResponse({ success: true });
    })
    .catch((error) => {
      sendResponse({
        success: false,
        error: error.message
      });
    });

  return true;
});
