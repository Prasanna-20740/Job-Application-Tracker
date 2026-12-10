
import { useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { applicationSchema } from '../../schemas/applicationSchema';
import { useApplicationStore } from '../../store/applicationStore';
import { Button } from '@/components/ui/button';

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30';

const labelClass = 'mb-1.5 block text-sm font-medium text-foreground';

export default function ApplicationForm({ onSuccess }) {
  const [company, setCompany] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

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

  async function onSubmit(formData) {
    setSubmitError('');
    setSuccessMessage('');

    try {
      const applicationData = {
        company: formData.company,
        role: formData.role,
        status: formData.status,
        applied_date: formData.date,
        notes: formData.notes,
      };

      const result = await addApplication(applicationData);

      reset({
        company: '',
        role: '',
        status: 'APPLIED',
        date: getLocalDate(),
        notes: '',
      });

      setCompany('');

      if (onSuccess) {
        onSuccess(result);
      } else {
        setSuccessMessage(
          result.message || 'Application created successfully!',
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
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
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
};

ApplicationForm.defaultProps = {
  onSuccess: undefined,
};
