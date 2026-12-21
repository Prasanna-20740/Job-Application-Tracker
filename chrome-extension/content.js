(() => {
  const instanceKey = '__jobTrackContentScriptActive';
  if (window[instanceKey]) {
    return;
  }

  console.log('JobTrack content script loaded:', window.location.href);

  let debounceTimer;
  let lastDetectedKey = '';

  function cleanText(value) {
    return (value || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function clearDetectedJob(message) {
    lastDetectedKey = '';
    console.log(`JobTrack: ${message}`);
    chrome.runtime.sendMessage({
      type: 'JOB_CLEARED'
    }).catch(error => {
      console.warn('JobTrack: Could not clear stale job details.', error);
    });
  }

  function detectJob() {
    const pageUrl = new URL(window.location.href);
    const currentJobId =
      pageUrl.searchParams.get('currentJobId') ||
      pageUrl.pathname.match(/\/jobs\/view\/(\d+)/)?.[1];

    const links = [
      ...document.querySelectorAll('a[href*="/jobs/view/"]')
    ];

    let selectedLink = null;

    if (currentJobId) {
      selectedLink = links.find(link => {
        const jobId = new URL(link.href).pathname
          .match(/\/jobs\/view\/(\d+)/)?.[1];
        return jobId === currentJobId;
      });
    }

    // On a selected-job page, do not substitute a different job card.
    if (!selectedLink && !currentJobId) {
      selectedLink = links[0];
    }

    if (!selectedLink) {
      clearDetectedJob('No link found for the current LinkedIn job.');
      return null;
    }

    const parsedJobUrl = new URL(selectedLink.href);
    const jobId = parsedJobUrl.pathname.match(/\/jobs\/view\/(\d+)/)?.[1];

    if (
      parsedJobUrl.hostname !== 'www.linkedin.com' ||
      !jobId ||
      (currentJobId && jobId !== currentJobId)
    ) {
      clearDetectedJob('Ignoring a link that is not the selected job.');
      return null;
    }

    const jobUrl = parsedJobUrl.href;

    const lines = selectedLink.innerText
      .split('\n')
      .map(cleanText)
      .filter(Boolean);

    const ignored = [
      'Verified job',
      'You’d be a top applicant',
      'Posted',
      'Easy Apply',
      'Viewed'
    ];

    const usefulLines = lines.filter(line =>
      !ignored.some(word => line.includes(word))
    );

    const role = usefulLines[0] || '';
    const company = usefulLines.find((line, index) =>
      index > 0 &&
      !/Chennai|Hybrid|Remote|On-site/i.test(line)
    ) || '';

    if (!role && !company) {
      clearDetectedJob(
        'Current job title and company were not found.'
      );
      return null;
    }

    const jobData = {
      role,
      company,
      jobUrl,
      jobId: jobId || '',
      source: 'linkedin',
      detectedAt: Date.now()
    };

    const key = `${jobData.jobId}|${role}|${company}`;

    if (key === lastDetectedKey) return jobData;
    lastDetectedKey = key;

    console.log('JobTrack detected job:', jobData);

    chrome.runtime.sendMessage({
      type: 'JOB_DETECTED',
      payload: jobData
    }).catch(error => {
      console.warn('JobTrack: Could not send detected job details.', error);
    });

    return jobData;
  }

  function scheduleDetection() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(detectJob, 700);
  }

  scheduleDetection();

  const observer = new MutationObserver(scheduleDetection);

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  window.addEventListener('popstate', scheduleDetection);

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== 'GET_CURRENT_JOB') {
      return false;
    }

    const job = detectJob();
    sendResponse({ success: true, job });
    return false;
  });

  window[instanceKey] = true;
})();
