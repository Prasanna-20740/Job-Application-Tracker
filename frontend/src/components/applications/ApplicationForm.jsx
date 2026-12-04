
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { applicationSchema } from '../../schemas/applicationSchema';
import { useApplicationStore } from '../../store/applicationStore';

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function ApplicationForm() {
  const [company, setCompany] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Zustand store action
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

      // Add application through Zustand store
      const result = await addApplication(applicationData);

      setSuccessMessage(
        result.message || 'Application created successfully!',
      );

      reset({
        company: '',
        role: '',
        status: 'APPLIED',
        date: getLocalDate(),
        notes: '',
      });

      setCompany('');
    } catch (error) {
      setSubmitError(
        error.response?.data?.error ||
          error.message ||
          'Failed to create application',
      );
    }
  }

  return (
    <section className="application-form">
      <h2>Add New Application</h2>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-group">
          <label htmlFor="company">Company Name</label>
          <input
            id="company"
            type="text"
            placeholder="Enter company name"
            {...companyRegistration}
            value={company}
            onChange={(event) => {
              setCompany(event.target.value);
              companyRegistration.onChange(event);
            }}
          />
          {errors.company && (
            <p className="field-error">{errors.company.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="role">Job Role</label>
          <input
            id="role"
            type="text"
            placeholder="Enter job role"
            {...register('role')}
          />
          {errors.role && (
            <p className="field-error">{errors.role.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="status">Application Status</label>
          <select id="status" {...register('status')}>
            <option value="APPLIED">Applied</option>
            <option value="PHONE_SCREEN">Phone Screen</option>
            <option value="INTERVIEW">Interview</option>
            <option value="OFFER">Offer</option>
            <option value="REJECTED">Rejected</option>
          </select>
          {errors.status && (
            <p className="field-error">{errors.status.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="date">Application Date</label>
          <input id="date" type="date" {...register('date')} />
          {errors.date && (
            <p className="field-error">{errors.date.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            rows="4"
            placeholder="Enter additional notes (optional)"
            {...register('notes')}
          />
          {errors.notes && (
            <p className="field-error">{errors.notes.message}</p>
          )}
        </div>

        {submitError && (
          <p className="form-error" role="alert">
            {submitError}
          </p>
        )}

        {successMessage && (
          <p className="form-success" role="status">
            {successMessage}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Submitting...' : 'Add Application'}
        </button>
      </form>
    </section>
  );
}
