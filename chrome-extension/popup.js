const roleInput = document.getElementById('role');
const companyInput = document.getElementById('company');
const statusText = document.getElementById('statusText');
const jobUrlElement = document.getElementById('jobUrl');
const messageElement = document.getElementById('message');
const openAppButton = document.getElementById('openApp');

const JOBTRACK_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];
const DEFAULT_JOBTRACK_ORIGIN = JOBTRACK_ORIGINS[0];

let currentJobUrl = '';

function normalizeJob(job) {
  if (!job || typeof job !== 'object') return null;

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

  return {
    role: String(job.role || '').trim(),
    company: String(job.company || '').trim(),
    jobUrl
  };
}

function matchesJobId(job, tabUrl) {
  try {
    const pageUrl = new URL(tabUrl);
    const pageJobId =
      pageUrl.searchParams.get('currentJobId') ||
      pageUrl.pathname.match(/\/jobs\/view\/(\d+)/)?.[1];
    const savedJobId = job.jobUrl.match(/\/jobs\/view\/(\d+)/)?.[1];
    return Boolean(pageJobId && savedJobId && pageJobId === savedJobId);
  } catch {
    return false;
  }
}

async function getLatestDetectedJob() {
  const result = await chrome.storage.local.get('latestDetectedJob');
  const storedJob = normalizeJob(result.latestDetectedJob);
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (activeTab?.id && activeTab.url?.startsWith('https://www.linkedin.com/')) {
    let response;
    try {
      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        files: ['content.js']
      });
      response = await chrome.tabs.sendMessage(activeTab.id, {
        type: 'GET_CURRENT_JOB'
      });
    } catch (error) {
      console.warn(
        'JobTrack: Could not refresh the active LinkedIn job; checking stored details.',
        error.message
      );
    }

    if (response?.success) {
      return normalizeJob(response.job);
    }

    if (
      storedJob &&
      result.latestDetectedJob.tabId === activeTab.id &&
      matchesJobId(storedJob, activeTab.url)
    ) {
      return storedJob;
    }

    return null;
  }

  return storedJob;
}

async function loadDetectedJob() {
  openAppButton.disabled = true;
  roleInput.value = '';
  companyInput.value = '';
  currentJobUrl = '';
  jobUrlElement.textContent = '';
  messageElement.textContent = '';

  try {
    const job = await getLatestDetectedJob();

    if (!job || (!job.role && !job.company && !job.jobUrl)) {
      statusText.textContent = 'No current job detected';
      messageElement.textContent =
        'Open a LinkedIn job posting and try again.';
      return;
    }

    roleInput.value = job.role;
    companyInput.value = job.company;
    currentJobUrl = job.jobUrl;
    jobUrlElement.textContent =
      currentJobUrl || 'LinkedIn job URL unavailable';

    if (job.role || job.company) {
      statusText.textContent = 'LinkedIn job detected';
      openAppButton.disabled = false;
      if (!job.role || !job.company) {
        messageElement.textContent =
          `Job ${job.role ? 'company' : 'title'} not detected; enter it manually.`;
      }
    } else {
      statusText.textContent = 'Job details not detected';
      messageElement.textContent =
        'Enter the job title or company manually.';
    }
  } catch (error) {
    console.error('JobTrack: Failed to load detected job details.', error);
    statusText.textContent = 'Unable to load job details';
    messageElement.textContent =
      error.message || 'Check the extension and try again.';
  }
}

openAppButton.addEventListener('click', async () => {
  const role = roleInput.value.trim();
  const company = companyInput.value.trim();

  if (!role && !company) {
    messageElement.textContent =
      'Enter a job title or company name.';
    return;
  }

  const params = new URLSearchParams();
  params.set('role', role);
  params.set('company', company);
  if (currentJobUrl) {
    params.set('job_url', currentJobUrl);
  }

  try {
    const tabGroups = await Promise.all(
      JOBTRACK_ORIGINS.map((origin) =>
        chrome.tabs.query({ url: `${origin}/*` })
      )
    );
    const existingTabs = tabGroups.flat();
    const appTab =
      existingTabs.find((tab) =>
        new URL(tab.url).pathname.startsWith('/applications')
      ) || existingTabs[0];
    const appOrigin = appTab
      ? new URL(appTab.url).origin
      : DEFAULT_JOBTRACK_ORIGIN;
    const appUrl =
      `${appOrigin}/applications?${params.toString()}`;

    if (appTab?.id) {
      await chrome.tabs.update(appTab.id, {
        url: appUrl,
        active: true
      });
    } else {
      await chrome.tabs.create({ url: appUrl });
    }

    window.close();
  } catch (error) {
    console.error('JobTrack: Could not open the Applications page.', error);
    messageElement.textContent =
      `Could not open JobTrack: ${error.message}`;
  }
});

function updateButtonState() {
  openAppButton.disabled =
    !roleInput.value.trim() && !companyInput.value.trim();
}

roleInput.addEventListener('input', updateButtonState);
companyInput.addEventListener('input', updateButtonState);

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.latestDetectedJob) {
    loadDetectedJob();
  }
});

loadDetectedJob();
