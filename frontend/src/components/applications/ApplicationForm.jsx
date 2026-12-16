
import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { applicationSchema } from '../../schemas/applicationSchema';
import { useApplicationStore } from '../../store/applicationStore';
import { uploadResume } from '../../services/applicationService';
import { Button } from '@/components/ui/button';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatFileSize(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30';

const labelClass = 'mb-1.5 block text-sm font-medium text-foreground';

export default function ApplicationForm({ onSuccess, initialData }) {
  const [company, setCompany] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedResume, setSelectedResume] = useState(null);
  const [fileError, setFileError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);

  const addApplication = useApplicationStore(
    (state) => state.addApplication,
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      company: '',
      role: '',
      status: 'APPLIED',
      date: getLocalDate(),
      notes: '',
    },
  });

  const companyRegistration = register('company');

  // Pre-fill form when tracking a job from Job Search
  useEffect(() => {
    if (!initialData) return;

    const formValues = {
      company: initialData.company || '',
      role: initialData.role || '',
      status: initialData.status || 'APPLIED',
      date: initialData.date || getLocalDate(),
      notes: initialData.notes || '',
    };

    reset(formValues);
    const timer = setTimeout(() => {
      setCompany(formValues.company);
      setSelectedResume(null);
      setFileError('');
      setSubmitError('');
      setSuccessMessage('');
    }, 0);
    return () => clearTimeout(timer);
  }, [initialData, reset]);

  function handleResumeChange(event) {
    const file = event.target.files?.[0];

    setFileError('');
    setSelectedResume(null);
    setUploadProgress(0);

    if (!file) return;

    if (
      file.type !== 'application/pdf' ||
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      setFileError('Only PDF files are allowed');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFileError('File size must be below 5 MB');
      event.target.value = '';
      return;
    }

    setSelectedResume(file);
  }

  function removeSelectedResume() {
    setSelectedResume(null);
    setFileError('');
    setUploadProgress(0);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function onSubmit(formData) {
    setSubmitError('');
    setSuccessMessage('');
    setUploadProgress(0);

    try {
      const applicationData = {
        company: formData.company,
        role: formData.role,
        status: formData.status,
        applied_date: formData.date,
        notes: formData.notes,
      };

      // First create the application
      const result = await addApplication(applicationData);
      const createdApplication = result.application;

      let resumeUploaded = false;

      // Upload resume only when a PDF is selected
      if (selectedResume) {
        try {
          await uploadResume(
            createdApplication.id,
            selectedResume,
            (event) => {
              if (event.total) {
                setUploadProgress(
                  Math.round((event.loaded * 100) / event.total),
                );
              }
            },
          );

          resumeUploaded = true;
        } catch {
          setSubmitError(
            'Application created, but resume upload failed. You can upload it from the Applications table.',
          );
        }
      }

      reset({
        company: '',
        role: '',
        status: 'APPLIED',
        date: getLocalDate(),
        notes: '',
      });

      setCompany('');
      removeSelectedResume();

      if (onSuccess) {
        onSuccess(result);
      }

      if (!selectedResume || resumeUploaded) {
        setSuccessMessage(
          selectedResume
            ? 'Application and resume created successfully!'
            : 'Application created successfully!',
        );
      }
    } catch (error) {
      setSubmitError(
        error.response?.data?.error ||
          error.message ||
          'Failed to create application',
      );
    }
  }

  return (
    <section className="w-full">
      <form
        onSubmit={(event) => handleSubmit(onSubmit)(event)}
        noValidate
        className="space-y-5"
      >
        <div>
          <label htmlFor="company" className={labelClass}>
            Company Name
          </label>
          <input
            id="company"
            type="text"
            placeholder="Enter company name"
            className={inputClass}
            {...companyRegistration}
            value={company}
            onChange={(event) => {
              setCompany(event.target.value);
              companyRegistration.onChange(event);
            }}
          />
          {errors.company && (
            <p className="mt-1 text-sm text-destructive">
              {errors.company.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="role" className={labelClass}>
            Job Role
          </label>
          <input
            id="role"
            type="text"
            placeholder="e.g. React Developer"
            className={inputClass}
            {...register('role')}
          />
          {errors.role && (
            <p className="mt-1 text-sm text-destructive">
              {errors.role.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="status" className={labelClass}>
            Application Status
          </label>
          <select
            id="status"
            className={inputClass}
            {...register('status')}
          >
            <option value="APPLIED">Applied</option>
            <option value="PHONE_SCREEN">Phone Screen</option>
            <option value="INTERVIEW">Interview</option>
            <option value="OFFER">Offer</option>
            <option value="REJECTED">Rejected</option>
          </select>
          {errors.status && (
            <p className="mt-1 text-sm text-destructive">
              {errors.status.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="date" className={labelClass}>
            Application Date
          </label>
          <input
            id="date"
            type="date"
            className={inputClass}
            {...register('date')}
          />
          {errors.date && (
            <p className="mt-1 text-sm text-destructive">
              {errors.date.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="notes" className={labelClass}>
            Notes
          </label>
          <textarea
            id="notes"
            rows={3}
            placeholder="Enter additional notes (optional)"
            className={`${inputClass} resize-y`}
            {...register('notes')}
          />
          {errors.notes && (
            <p className="mt-1 text-sm text-destructive">
              {errors.notes.message}
            </p>
          )}
        </div>

        {/* Optional Resume Upload */}
        <div>
          <label htmlFor="resume" className={labelClass}>
            Resume <span className="text-muted-foreground">(Optional)</span>
          </label>

          <input
            ref={fileInputRef}
            id="resume"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleResumeChange}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input bg-background p-3 text-sm"
          />

          <p className="mt-1 text-xs text-muted-foreground">
            PDF only · Maximum 5 MB
          </p>

          {fileError && (
            <p className="mt-2 text-sm text-destructive" role="alert">
              {fileError}
            </p>
          )}

          {selectedResume && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border bg-muted/30 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {selectedResume.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(selectedResume.size)}
                </p>
              </div>

              <button
                type="button"
                onClick={removeSelectedResume}
                disabled={isSubmitting}
                className="text-sm text-destructive"
              >
                Remove
              </button>
            </div>
          )}

          {isSubmitting && selectedResume && (
            <div className="mt-3 space-y-2">
              <div className="flex justify-between text-xs">
                <span>Uploading resume...</span>
                <span>{uploadProgress}%</span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {submitError && (
          <p
            className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
            role="alert"
          >
            {submitError}
          </p>
        )}

        {successMessage && (
          <p
            className="rounded-lg bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400"
            role="status"
          >
            {successMessage}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : 'Add Application'}
        </Button>
      </form>
    </section>
  );
}

ApplicationForm.propTypes = {
  onSuccess: PropTypes.func,
  initialData: PropTypes.shape({
    company: PropTypes.string,
    role: PropTypes.string,
    status: PropTypes.string,
    date: PropTypes.string,
    notes: PropTypes.string,
  }),
};

ApplicationForm.defaultProps = {
  onSuccess: undefined,
  initialData: null,
};